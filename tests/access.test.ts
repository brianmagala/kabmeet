// Tests for who may come into a session (server/access.ts): anyone, people the organizer accepts, or a class list.
// They look at what each person's connection really receives, because hiding something on the page is not enough.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { isStudentEntry, parseStudentList, studentKey } from '../src/shared/students';

const PASSWORD = 'longpassword1';

interface Server {
  base: string;
  dataDir: string;
  setupCode: string;
  stop: () => Promise<void>;
}

async function startServer(dataDir = mkdtempSync(path.join(tmpdir(), 'kabmeet-access-test-'))): Promise<Server> {
  const port = 4300 + Math.floor(Math.random() * 900);
  const child: ChildProcess = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      KABMEET_DATA_DIR: dataDir,
      ADMIN_PASSCODE: '',
      ADMIN_SETUP_CODE: '',
      // Video is set up but no media server is running: tokens are signed locally, the rest fails quietly.
      LIVEKIT_URL: 'ws://127.0.0.1:7880',
      LIVEKIT_API_KEY: 'testkey',
      LIVEKIT_API_SECRET: 'test-secret-that-is-long-enough-for-hs256',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const exited = new Promise<void>((resolve) => child.on('exit', () => resolve()));
  const base = `http://127.0.0.1:${port}`;
  let output = '';
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start in 30 s')), 30_000);
    child.stdout!.on('data', (chunk: Buffer) => {
      output += chunk.toString();
      if (!output.includes('server running')) return;
      clearTimeout(timer);
      resolve();
    });
    child.on('exit', () => reject(new Error('server exited early')));
  });
  await fetch(`${base}/api/health`); // by now the setup code, if there is one, has been printed too
  return {
    base,
    dataDir,
    setupCode: output.match(/setup code: ([a-f0-9]+)/)?.[1] ?? '',
    stop: async () => {
      child.kill();
      await exited;
    },
  };
}

async function call(base: string, method: string, url: string, body?: unknown, token?: string) {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json().catch(() => null)) as any };
}

interface Person {
  token: string;
  user: { id: string; email: string; fullName: string; universityId: string | null };
}

/** One open page. `state` is what the page would show; `inbox` is everything the server sent to it. */
class Page {
  state: any = null;
  clientId = '';
  inbox: Array<{ event: string; payload: any }> = [];
  closed: { code: number } | null = null;
  readonly ws: WebSocket;

  constructor(base: string, sessionId: string, person: Person | null, monitor = false) {
    this.ws = new WebSocket(`${base.replace('http', 'ws')}/ws?sessionId=${sessionId}${monitor ? '&monitor=1' : ''}`, {
      headers: person ? { cookie: `kab_session=${person.token}`, origin: base } : {},
    });
    this.ws.on('message', (data) => {
      const msg = JSON.parse(data.toString());
      this.inbox.push(msg);
      if (msg.event === 'session:init') {
        this.clientId = msg.payload.clientId;
        this.state = msg.payload.snapshot;
      }
      if (msg.event === 'room:state') this.state = { ...this.state, ...msg.payload };
    });
    this.ws.on('close', (code) => (this.closed = { code }));
    this.ws.on('error', () => {});
  }

  send(event: string, payload: Record<string, unknown> = {}): void {
    this.ws.send(JSON.stringify({ event, payload }));
  }

  async until(what: string, check: (page: this) => boolean): Promise<void> {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      if ((this.state || this.closed) && check(this)) return;
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error(`timed out waiting for: ${what}`);
  }

  /** After this, everything sent before has been handled, and everything it caused has arrived here. */
  async settled(): Promise<void> {
    await new Promise<void>((resolve) => {
      this.ws.once('pong', () => resolve());
      this.ws.ping();
    });
  }

  received(text: string): boolean {
    return JSON.stringify(this.inbox).includes(text);
  }

  seated(person: Person): boolean {
    return this.state.participants.some((p: any) => p.userId === person.user.id);
  }

  request(person: Person): any {
    return this.state.waitingRoom.find((w: any) => w.userId === person.user.id);
  }

  close(): void {
    this.ws.close();
  }
}

describe('who can come into a session', () => {
  let server: Server;
  let admin: Person;
  let host: Person;
  let lecturer: Person;
  const pages: Page[] = [];
  let count = 0;

  const api = (method: string, url: string, body?: unknown, who?: Person) => call(server.base, method, url, body, who?.token);

  async function signUp(name: string, extra: Record<string, unknown> = {}): Promise<Person> {
    const email = `${name.toLowerCase().replace(/\W+/g, '.')}.${++count}@example.com`;
    const r = await api('POST', '/api/auth/register', { email, fullName: name, password: PASSWORD, ...extra });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    return { token: r.json.accessToken, user: r.json.user };
  }

  async function staff(name: string, role: string): Promise<Person> {
    const person = await signUp(name);
    assert.equal((await api('PATCH', `/api/admin/users/${person.user.id}/role`, { role }, admin)).status, 200);
    return person;
  }

  async function makeSession(requireApproval: boolean, owner = host, mode = 'ROOM'): Promise<string> {
    const r = await api(
      'POST',
      '/api/sessions',
      { title: 'Club meeting', description: 'A meeting of the club.', communitySlug: 'kab-ai', mode, startNow: true, requireApproval },
      owner,
    );
    assert.equal(r.status, 201, JSON.stringify(r.json));
    return r.json.session.id;
  }

  async function makeClass(allowedStudents: string[], owner = lecturer): Promise<string> {
    const r = await api(
      'POST',
      '/api/classes',
      { courseCode: 'BCS 3104', title: 'Machine learning', description: 'For enrolled students.', allowedStudents },
      owner,
    );
    assert.equal(r.status, 201, JSON.stringify(r.json));
    return r.json.classSession.id;
  }

  async function open(sessionId: string, person: Person | null, join = true, monitor = false): Promise<Page> {
    const page = new Page(server.base, sessionId, person, monitor);
    pages.push(page);
    await page.until('the page to open', () => true);
    if (join && page.state) page.send('room:join');
    return page;
  }

  /** The organizer's page of a session where people are accepted one by one. */
  async function openAsOrganizer(sessionId: string, organizer = host): Promise<Page> {
    const page = await open(sessionId, organizer);
    await page.until('the organizer to be in', (p) => p.seated(organizer));
    return page;
  }

  before(async () => {
    server = await startServer();
    const claimed = await api('POST', '/api/auth/claim-admin', { password: PASSWORD, setupCode: server.setupCode });
    assert.equal(claimed.status, 201, JSON.stringify(claimed.json));
    admin = { token: claimed.json.accessToken, user: claimed.json.user };
    [host, lecturer] = await Promise.all([staff('Hana Host', 'HOST'), staff('Lena Lecturer', 'LECTURER')]);
  });

  after(async () => {
    pages.forEach((p) => p.close());
    await server?.stop();
    if (server) rmSync(server.dataDir, { recursive: true, force: true });
  });

  test('anyone: people walk straight in, and visitors without an account can watch', async () => {
    const id = await makeSession(false);
    const student = await signUp('Open Student');
    const page = await open(id, student);
    await page.until('the student to be in the room', (p) => p.seated(student));
    assert.equal(page.state.entry, 'in');
    assert.equal((await api('POST', `/api/sessions/${id}/video-token`, undefined, student)).status, 200);

    page.send('chat:send', { text: 'hello everyone' });
    const visitor = await open(id, null, false);
    assert.equal(visitor.state.entry, 'in');
    await visitor.until('the visitor to receive the chat', (p) => p.received('hello everyone'));
  });

  test('people I accept: at the door nothing from inside arrives, and nothing can be changed', async () => {
    const id = await makeSession(true);
    const organizer = await openAsOrganizer(id);
    organizer.send('chat:send', { text: 'SECRET-BEFORE' });
    organizer.send('workspace:update_notes', { notes: 'SECRET-NOTES' });
    await organizer.until('the notes to be saved', (p) => p.received('SECRET-NOTES'));

    const [student, other] = await Promise.all([signUp('Waiting Student'), signUp('Other Student')]);
    const page = await open(id, student, false);
    page.send('room:join', { requireWaitingRoom: false }); // the browser does not decide this
    const visitor = await open(id, null, false);
    await open(id, other);
    await organizer.until('both requests', (p) => Boolean(p.request(student) && p.request(other)));

    organizer.send('chat:send', { text: 'SECRET-DURING' });
    for (const [event, payload] of [
      ['chat:send', { text: 'FROM-THE-DOOR' }],
      ['workspace:update_notes', { notes: 'FROM-THE-DOOR' }],
      ['workspace:add_task', { title: 'FROM-THE-DOOR' }],
      ['qa:ask', { text: 'FROM-THE-DOOR' }],
      ['room:set_approval', { requireApproval: false }],
      ['room:admit_guest', { clientId: page.clientId }],
    ] as const) page.send(event, payload);
    await page.settled();
    await organizer.until('the chat to be sent', (p) => p.received('SECRET-DURING'));
    await Promise.all([page.settled(), visitor.settled(), organizer.settled()]);

    assert.equal(page.state.entry, 'ask');
    assert.equal(visitor.state.entry, 'sign-in');
    for (const outside of [page, visitor]) {
      assert.ok(!outside.received('SECRET'), 'chat and notes must stay inside');
      assert.ok(!outside.received(other.user.fullName), 'nobody at the door learns who else is there');
      assert.deepEqual(outside.state.participants, []);
    }
    assert.equal(page.state.waitingRoom.length, 1, 'the person sees their own request');
    assert.equal(page.state.waitingCount, 2);
    assert.ok(!organizer.received('FROM-THE-DOOR'));
    assert.ok(organizer.request(student), 'still waiting');
    const token = await api('POST', `/api/sessions/${id}/video-token`, undefined, student);
    assert.deepEqual([token.status, token.json.code], [403, 'WAITING']);
  });

  test('only the organizer sees who is waiting, with the full name and not a nickname', async () => {
    const id = await makeSession(true);
    const organizer = await openAsOrganizer(id);
    const [inside, waiting] = await Promise.all([signUp('Inside Student'), signUp('Real Name')]);
    await api('PATCH', '/api/profile', { fullName: 'Real Name', nickname: 'Dean Of Students' }, waiting);
    const insidePage = await open(id, inside);
    await organizer.until('the first request', (p) => Boolean(p.request(inside)));
    organizer.send('room:admit_guest', { clientId: insidePage.clientId });
    await insidePage.until('to be let in', (p) => p.seated(inside));
    await open(id, waiting);
    await organizer.until('the second request', (p) => Boolean(p.request(waiting)));
    await insidePage.settled();
    assert.equal(organizer.request(waiting).fullName, 'Real Name');
    assert.ok(!insidePage.received('Real Name'));
    assert.ok(!insidePage.received(waiting.user.id));

    // Nor can someone who is inside let their friends in.
    const friend = organizer.request(waiting);
    insidePage.send('room:admit_guest', { clientId: friend.clientId });
    await insidePage.until('an error', (p) => p.inbox.some((m) => m.event === 'error'));
    assert.ok(organizer.request(waiting));
  });

  test('accepting opens every tab at once, and lasts after a lost connection', async () => {
    const id = await makeSession(true);
    const organizer = await openAsOrganizer(id);
    organizer.send('chat:send', { text: 'welcome' });
    const student = await signUp('Accepted Student');
    const [first, second] = [await open(id, student), await open(id, student)];
    await organizer.until('one request for two tabs', (p) => p.state.waitingRoom.length === 1);
    organizer.send('room:admit_guest', { clientId: organizer.request(student).clientId });
    for (const page of [first, second]) {
      await page.until('to be let in', (p) => p.state.entry === 'in' && p.seated(student));
      assert.ok(page.received('welcome'), 'the page now has what is inside');
    }
    await organizer.until('the request to be gone', (p) => p.state.waitingRoom.length === 0);

    first.close();
    second.close();
    await organizer.until('the student to be gone', (p) => !p.seated(student));
    const again = await open(id, student);
    assert.equal(again.state.entry, 'in');
    await organizer.until('the student to be back without asking', (p) => p.seated(student));
    assert.equal(organizer.state.waitingRoom.length, 0);
  });

  test('declining keeps someone out until they ask again themselves', async () => {
    const id = await makeSession(true);
    const organizer = await openAsOrganizer(id);
    const student = await signUp('Declined Student');
    const page = await open(id, student);
    await organizer.until('the request', (p) => Boolean(p.request(student)));
    organizer.send('room:deny_guest', { clientId: page.clientId });
    await page.until('to be told', (p) => p.state.entry === 'declined' && p.inbox.some((m) => m.event === 'room:declined'));

    // A reload, or a page that joins by itself, does not bother the organizer again.
    const reloaded = await open(id, student);
    await reloaded.settled();
    assert.equal(reloaded.state.entry, 'declined');
    const token = await api('POST', `/api/sessions/${id}/video-token`, undefined, student);
    assert.equal(token.json.code, 'NOT_IN_ROOM', 'they are not waiting either');

    reloaded.send('room:join', { forceRequest: true });
    await organizer.until('the second request', (p) => Boolean(p.request(student)));
    assert.equal(organizer.request(student).before, 'declined');
    organizer.send('room:admit_guest', { clientId: reloaded.clientId });
    await reloaded.until('to be let in', (p) => p.seated(student));
  });

  test('"accept all" lets in everyone who asks for the first time, not someone who was declined before', async () => {
    const id = await makeSession(true);
    const organizer = await openAsOrganizer(id);
    const people = await Promise.all(['Ann', 'Ben', 'Cat', 'Dan'].map((n) => signUp(`${n} Student`)));
    const opened = await Promise.all(people.map((p) => open(id, p)));
    await organizer.until('four requests', (p) => p.state.waitingRoom.length === 4);
    organizer.send('room:deny_guest', { clientId: opened[3].clientId });
    await opened[3].until('to be declined', (p) => p.state.entry === 'declined');
    opened[3].send('room:join', { forceRequest: true });
    await organizer.until('the declined person to ask again', (p) => p.request(people[3])?.before === 'declined');

    opened[0].send('room:admit_all'); // from the door it does nothing
    await opened[0].settled();
    assert.equal(opened[0].state.entry, 'ask');
    organizer.send('room:admit_all');
    await Promise.all(opened.slice(0, 3).map((page, i) => page.until('to be let in', (p) => p.seated(people[i]))));
    await organizer.until('three to be gone', (p) => p.state.waitingRoom.length === 1);
    assert.equal(organizer.state.waitingRoom[0].fullName, 'Dan Student');
  });

  test('someone who was removed stays out in every tab, even when anyone may come in', async () => {
    const id = await makeSession(false);
    const organizer = await openAsOrganizer(id);
    const student = await signUp('Removed Student');
    const [first, second] = [await open(id, student), await open(id, student)];
    await organizer.until('the student in two tabs', (p) => p.state.participants.length === 3);
    organizer.send('room:remove_peer', { clientId: first.clientId });
    for (const page of [first, second]) await page.until('to be out', (p) => p.state.entry === 'removed' && p.state.participants.length === 0);
    await organizer.until('both seats to be free', (p) => !p.seated(student));

    const back = await open(id, student);
    await back.until('to be told why', (p) => p.inbox.some((m) => m.event === 'room:declined'));
    organizer.send('chat:send', { text: 'AFTER-REMOVAL' });
    await organizer.until('the chat', (p) => p.received('AFTER-REMOVAL'));
    await Promise.all([first, second, back].map((p) => p.settled()));
    for (const page of [first, second, back]) assert.ok(!page.received('AFTER-REMOVAL'));
    assert.ok(!organizer.seated(student));
    assert.equal((await api('POST', `/api/sessions/${id}/video-token`, undefined, student)).status, 403);

    // They may ask to come back. A "no" leaves them removed, a "yes" lets them in.
    back.send('room:join', { forceRequest: true });
    await organizer.until('the request to come back', (p) => p.request(student)?.before === 'removed');
    await back.until('their own request', (p) => p.state.waitingRoom.length === 1);
    organizer.send('room:deny_guest', { clientId: back.clientId });
    for (const page of [back, organizer]) await page.until('the answer', (p) => p.state.waitingRoom.length === 0);
    assert.equal(back.state.entry, 'removed');
    back.send('room:join', { forceRequest: true });
    await organizer.until('the second request', (p) => Boolean(p.request(student)));
    organizer.send('room:admit_guest', { clientId: back.clientId });
    await back.until('to be let in', (p) => p.state.entry === 'in' && p.seated(student));
  });

  test('the organizer and admins cannot be removed', async () => {
    const id = await makeSession(false);
    const organizer = await openAsOrganizer(id);
    const adminPage = await openAsOrganizer(id, admin);
    organizer.send('room:remove_peer', { clientId: adminPage.clientId });
    await organizer.until('an error', (p) => p.inbox.some((m) => m.event === 'error'));
    assert.ok(organizer.seated(admin));
  });

  test('switching to "people I accept" sends nobody out, switching to "anyone" lets everyone in who was not removed', async () => {
    const id = await makeSession(false);
    const organizer = await openAsOrganizer(id);
    const [inside, waiting, declined, removed] = await Promise.all(
      ['Inside Person', 'Waiting Person', 'Declined Person', 'Removed Person'].map((n) => signUp(n)),
    );
    const visitor = await open(id, null, false);
    const insidePage = await open(id, inside);
    const removedPage = await open(id, removed);
    await organizer.until('both in the room', (p) => p.seated(inside) && p.seated(removed));
    organizer.send('room:remove_peer', { clientId: removedPage.clientId });

    // Only the organizer can switch.
    assert.equal((await api('PATCH', `/api/sessions/${id}/admission`, { requireApproval: true }, lecturer)).status, 403);
    assert.equal((await api('PATCH', `/api/sessions/${id}/admission`, { requireApproval: 'yes' }, host)).status, 400);
    organizer.send('room:set_approval', { requireApproval: true });
    await visitor.until('the visitor to be asked to sign in', (p) => p.state.entry === 'sign-in');
    await insidePage.settled();
    assert.equal(insidePage.state.entry, 'in');
    assert.ok(organizer.seated(inside));

    const waitingPage = await open(id, waiting);
    const declinedPage = await open(id, declined);
    await organizer.until('two requests', (p) => p.state.waitingRoom.length === 2);
    organizer.send('room:deny_guest', { clientId: declinedPage.clientId });
    await declinedPage.until('to be declined', (p) => p.state.entry === 'declined');

    const switched = await api('PATCH', `/api/sessions/${id}/admission`, { requireApproval: false }, host);
    assert.equal(switched.status, 200);
    await waitingPage.until('to come in without a click', (p) => p.seated(waiting));
    await declinedPage.until('to be welcome again', (p) => p.state.entry === 'in');
    await visitor.until('the visitor to be back', (p) => p.state.entry === 'in');
    await removedPage.settled();
    assert.equal(removedPage.state.entry, 'removed');
  });

  test('someone else with a HOST role is a guest here: they ask like everyone, and may not send video', async () => {
    const [closed, free] = [await makeSession(true), await makeSession(false)];
    const other = await staff('Other Host', 'HOST');
    const organizer = await openAsOrganizer(closed);
    await open(closed, other);
    await organizer.until('a request', (p) => Boolean(p.request(other)));

    const token = await api('POST', `/api/sessions/${free}/video-token`, undefined, other);
    assert.equal(token.status, 200);
    assert.equal(token.json.canPublish, false);
    assert.equal((await api('POST', `/api/sessions/${free}/video-token`, undefined, host)).json.canPublish, true);
  });

  test('people at the door are not counted as viewers', async () => {
    const id = await makeSession(true);
    const organizer = await openAsOrganizer(id);
    const student = await signUp('Uncounted Student');
    const page = await open(id, student);
    await organizer.until('the request', (p) => Boolean(p.request(student)));
    const detail = await api('GET', `/api/sessions/${id}`, undefined, student);
    assert.equal(detail.json.session.viewerCount, 1);
    assert.equal(detail.json.session.entry, 'ask');
    organizer.send('room:admit_guest', { clientId: page.clientId });
    await page.until('to be let in', (p) => p.seated(student));
    assert.equal((await api('GET', `/api/sessions/${id}`, undefined, student)).json.session.viewerCount, 2);
  });

  test('the organizer gets a notification for a request only when they are not there, and not one for each person', async () => {
    const owner = await staff('Absent Host', 'HOST');
    const id = await makeSession(true, owner);
    const requests = async () =>
      (await api('GET', '/api/notifications', undefined, owner)).json.items.filter((n: any) => n.kind === 'join-request');
    const [first, second] = await Promise.all([signUp('Early Student'), signUp('Second Student')]);
    const page = await open(id, first);
    await page.until('the request to be sent', (p) => p.state.waitingRoom.length === 1);
    assert.equal(page.state.organizerHere, false);
    const page2 = await open(id, second);
    await page2.until('the second request', (p) => p.state.waitingCount === 2);
    const got = await requests();
    assert.equal(got.length, 1);
    assert.match(got[0].title, /Early Student/);
    assert.equal(got[0].href, `/room/${id}`);
    assert.ok(!JSON.stringify(got).includes(first.user.email));

    // The Host Panel counts as being there, and shows both.
    const panel = await open(id, owner, false, true);
    assert.equal(panel.state.waitingRoom.length, 2);
    await page.until('the page to say the organizer is here', (p) => p.state.organizerHere === true);

    const other = await makeSession(true, owner);
    await openAsOrganizer(other, owner);
    const third = await open(other, first);
    await third.until('the request', (p) => p.state.waitingRoom.length === 1);
    assert.equal((await requests()).length, 1);
  });

  describe('classes', () => {
    test('students on the list walk straight in, by email or by number however it is written', async () => {
      const byNumber = await signUp('Number Student', { universityId: '2026 / bcs / 104' });
      const byEmail = await signUp('Email Student');
      const id = await makeClass(['2026-BCS-104', byEmail.user.email.toUpperCase()]);
      const teacher = await openAsOrganizer(id, lecturer);
      for (const student of [byNumber, byEmail]) {
        const page = await open(id, student);
        assert.equal(page.state.entry, 'in');
        await teacher.until('the student to be in class', (p) => p.seated(student));
        assert.equal((await api('POST', `/api/classes/${id}/attendance/ping`, undefined, student)).status, 200);
      }
      assert.equal(teacher.state.waitingRoom.length, 0);
    });

    test('nobody else can open it or ask, and the refusal says what to do', async () => {
      const id = await makeClass(['2024/BIT/001']);
      const outsider = await signUp('Outside Student', { universityId: '2024/BIT/002' });
      const refused = await api('GET', `/api/sessions/${id}`, undefined, outsider);
      assert.equal(refused.status, 403);
      assert.match(refused.json.message, /2024\/BIT\/002/);
      assert.match(refused.json.message, /Lena Lecturer/);
      assert.equal((await api('GET', `/api/sessions/${id}`)).status, 403);
      for (const url of [`/api/sessions/${id}/video-token`, `/api/sessions/${id}/remind`, `/api/classes/${id}/attendance/ping`]) {
        assert.equal((await api('POST', url, undefined, outsider)).status, 403, url);
      }
      const page = await open(id, outsider);
      await page.until('to be refused', (p) => p.closed !== null);
      assert.equal(page.closed!.code, 1008);
      assert.ok(page.received('2024/BIT/002'), 'the page is told why');
      assert.equal(page.state, null);
      assert.equal((await api('PATCH', `/api/sessions/${id}/admission`, { requireApproval: false }, lecturer)).status, 400);
    });

    test("nobody can use a classmate's number or email", async () => {
      const real = await signUp('Real Student', { universityId: '2023/BCS/900' });
      const take = (universityId: string) =>
        api('POST', '/api/auth/register', { email: `thief${++count}@example.com`, fullName: 'Someone Else', password: PASSWORD, universityId });
      for (const same of ['2023/BCS/900', '2023/bcs/900', '2023-BCS-900', ' 2023 / BCS / 900 ']) {
        assert.equal((await take(same)).status, 409, same);
      }
      assert.equal((await take(real.user.email)).status, 400);
      assert.equal((await take('my number')).status, 400);
    });

    test('the student list goes to the lecturer only', async () => {
      const student = await signUp('Curious Student');
      const id = await makeClass([student.user.email, 'classmate@example.com']);
      assert.equal((await api('POST', `/api/sessions/${id}/remind`, undefined, student)).status, 200);
      for (const url of ['/api/classes', `/api/sessions/${id}`, '/api/profile/dashboard', '/api/sessions']) {
        const mine = await api('GET', url, undefined, student);
        assert.equal(mine.status, 200, url);
        assert.ok(!JSON.stringify(mine.json).includes('classmate@example.com'), url);
      }
      assert.ok(JSON.stringify((await api('GET', '/api/classes', undefined, lecturer)).json).includes('classmate@example.com'));
    });

    test('the lecturer can change the list: new students come in, students taken off go out', async () => {
      const [stays, leaves, joins] = await Promise.all([signUp('Stays'), signUp('Leaves'), signUp('Joins')]);
      const id = await makeClass([stays.user.email, leaves.user.email]);
      const url = `/api/classes/${id}/students`;
      const [staysPage, leavesPage] = [await open(id, stays), await open(id, leaves)];
      await staysPage.until('both in class', (p) => p.seated(stays) && p.seated(leaves));
      assert.equal((await api('GET', `/api/sessions/${id}`, undefined, joins)).status, 403);

      const otherLecturer = await staff('Other Lecturer', 'LECTURER');
      const list = [stays.user.email, joins.user.email, 'Name', stays.user.email.toUpperCase()];
      assert.equal((await api('PATCH', url, { allowedStudents: list }, otherLecturer)).status, 403);
      assert.equal((await api('PATCH', url, { allowedStudents: list }, stays)).status, 403);
      assert.equal((await api('PATCH', url, { allowedStudents: ['Name'] }, lecturer)).status, 400);
      assert.equal((await api('PATCH', url, { allowedStudents: Array.from({ length: 1001 }, (_, i) => `a${i}@example.com`) }, lecturer)).status, 400);
      const saved = await api('PATCH', url, { allowedStudents: list }, lecturer);
      assert.equal(saved.status, 200);
      assert.equal(saved.json.classSession.allowedStudents.length, 2, 'no headings, and each student once');

      await leavesPage.until('to be sent out', (p) => p.closed !== null);
      await staysPage.until('the others to see it', (p) => !p.seated(leaves));
      assert.equal((await api('GET', `/api/sessions/${id}`, undefined, leaves)).status, 403);
      const joinsPage = await open(id, joins);
      await joinsPage.until('to be in class', (p) => p.seated(joins));
    });

    test('a removed student stays out of the class until the lecturer lets them back in', async () => {
      const student = await signUp('Noisy Student');
      const id = await makeClass([student.user.email]);
      const teacher = await openAsOrganizer(id, lecturer);
      const page = await open(id, student);
      await teacher.until('the student in class', (p) => p.seated(student));
      teacher.send('room:remove_peer', { clientId: page.clientId });
      await page.until('to be out', (p) => p.state.entry === 'removed');
      const again = await open(id, student);
      await again.until('to be told', (p) => p.inbox.some((m) => m.event === 'room:declined'));
      assert.ok(!teacher.seated(student));
      assert.equal((await api('POST', `/api/classes/${id}/attendance/ping`, undefined, student)).status, 403);
      assert.equal((await api('POST', `/api/sessions/${id}/video-token`, undefined, student)).status, 403);
      again.send('room:join', { forceRequest: true });
      await teacher.until('the request', (p) => Boolean(p.request(student)));
      teacher.send('room:admit_guest', { clientId: again.clientId });
      await again.until('to be back', (p) => p.seated(student));
    });

    test('a missing registration number can be added once', async () => {
      const [student, classmate] = [await signUp('Late Number'), await signUp('Has Number', { universityId: '2025/BIT/050' })];
      const id = await makeClass(['2025/BIT/051']);
      const save = (universityId: string) => api('PATCH', '/api/profile', { fullName: 'Late Number', universityId }, student);
      assert.equal((await api('GET', `/api/sessions/${id}`, undefined, student)).status, 403);
      assert.equal((await save(classmate.user.universityId!.toLowerCase())).status, 409);
      assert.equal((await save(classmate.user.email)).status, 400);
      const added = await save('2025/bit/051');
      assert.equal(added.status, 200);
      assert.equal(added.json.user.universityId, '2025/bit/051');
      assert.equal((await api('GET', `/api/sessions/${id}`, undefined, student)).status, 200);
      assert.equal((await save('2025/BIT/051')).status, 200, 'saving the same number again is fine');
      assert.equal((await save('2025/BIT/052')).status, 409);
    });
  });

  test('decisions are still there after the server restarts', async () => {
    const [closed, free] = [await makeSession(true), await makeSession(false)];
    const [accepted, declined, removed] = await Promise.all(['Kept In', 'Kept Out', 'Kept Removed'].map((n) => signUp(n)));
    const [closedPage, freePage] = [await openAsOrganizer(closed), await openAsOrganizer(free)];
    const [a, d, r] = [await open(closed, accepted), await open(closed, declined), await open(free, removed)];
    await closedPage.until('two requests', (p) => p.state.waitingRoom.length === 2);
    await freePage.until('the student', (p) => p.seated(removed));
    closedPage.send('room:admit_guest', { clientId: a.clientId });
    closedPage.send('room:deny_guest', { clientId: d.clientId });
    freePage.send('room:remove_peer', { clientId: r.clientId });
    await a.until('to be in', (p) => p.state.entry === 'in');
    await d.until('to be declined', (p) => p.state.entry === 'declined');
    await r.until('to be removed', (p) => p.state.entry === 'removed');

    await server.stop();
    server = await startServer(server.dataDir);
    assert.equal((await open(closed, accepted, false)).state.entry, 'in');
    assert.equal((await open(closed, declined, false)).state.entry, 'declined');
    assert.equal((await open(free, removed, false)).state.entry, 'removed');
  });
});

describe('first start and older data', () => {
  test('the sample sessions are open to anyone, also in data saved before that', async () => {
    let server = await startServer();
    const requireApproval = async () => {
      const { sessions } = (await call(server.base, 'GET', '/api/sessions')).json;
      return Object.fromEntries(sessions.map((s: any) => [s.id, s.requireApproval]));
    };
    try {
      const fresh = await requireApproval();
      assert.ok(Object.keys(fresh).length >= 7);
      assert.ok(Object.values(fresh).every((v) => v === false), JSON.stringify(fresh));
      await server.stop();

      // As it was saved before: no choice for the samples. One of them was set to "people I accept" by its organizer.
      const file = path.join(server.dataDir, 'kabmeet-store.json');
      const data = JSON.parse(readFileSync(file, 'utf8'));
      delete data.entry;
      for (const s of data.sessions) delete s.requireApproval;
      data.sessions.find((s: any) => s.id === 'sess-cloud-jam').requireApproval = true;
      data.sessions.push({ ...data.sessions.find((s: any) => s.id === 'sess-ml-python'), id: 'sess-own' });
      writeFileSync(file, JSON.stringify(data));

      server = await startServer(server.dataDir);
      const older = await requireApproval();
      assert.equal(older['sess-ml-python'], false);
      assert.equal(older['sess-cloud-jam'], true, 'a choice someone made is kept');
      assert.equal(older['sess-own'], true, "someone's own session still asks");
    } finally {
      await server.stop();
      rmSync(server.dataDir, { recursive: true, force: true });
    }
  });

  test('the data file is whole at every moment, and a damaged one is kept instead of written over', async () => {
    let server = await startServer();
    const file = path.join(server.dataDir, 'kabmeet-store.json');
    try {
      const me = await call(server.base, 'POST', '/api/auth/register', { email: 'saver@example.com', fullName: 'Saver', password: PASSWORD });
      let saving = true;
      const saves = (async () => {
        for (let i = 0; i < 200; i++) {
          const r = await call(server.base, 'PATCH', '/api/profile', { fullName: `Saver ${i}` }, me.json.accessToken);
          assert.equal(r.status, 200);
        }
      })().finally(() => (saving = false));
      // Look again and again at what a restart would find right now.
      let looks = 0;
      let broken = 0;
      chmodSync(file, 0o600);
      while (saving) {
        looks++;
        try {
          JSON.parse(readFileSync(file, 'utf8'));
        } catch {
          broken++;
        }
        await new Promise((r) => setImmediate(r));
      }
      await saves;
      assert.ok(looks > 50, `only looked ${looks} times`);
      assert.equal(broken, 0, `${broken} of ${looks} looks found half a file`);
      assert.equal(statSync(file).mode & 0o777, 0o600); // the permissions someone set are kept
      await server.stop();

      const half = readFileSync(file, 'utf8').slice(0, 5000);
      writeFileSync(file, half);
      server = await startServer(server.dataDir);
      const kept = readdirSync(server.dataDir).filter((name) => name.includes('damaged'));
      assert.equal(kept.length, 1);
      assert.equal(readFileSync(path.join(server.dataDir, kept[0]), 'utf8'), half);
    } finally {
      await server.stop();
      rmSync(server.dataDir, { recursive: true, force: true });
    }
  });

  test('setting up the admin with an email that has an account makes that account the admin', async () => {
    const server = await startServer();
    try {
      const email = 'owner@example.com';
      const mine = await call(server.base, 'POST', '/api/auth/register', { email, fullName: 'Site Owner', password: PASSWORD });
      const claim = (password: string) =>
        call(server.base, 'POST', '/api/auth/claim-admin', { email, password, setupCode: server.setupCode });
      const wrong = await claim('anotherpassword');
      assert.equal(wrong.status, 409);
      const right = await claim(PASSWORD);
      assert.equal(right.status, 201, JSON.stringify(right.json));
      assert.equal(right.json.user.id, mine.json.user.id);
      assert.equal(right.json.user.role, 'ADMIN');
      const signedIn = await call(server.base, 'POST', '/api/auth/login', { email, password: PASSWORD });
      assert.equal(signedIn.json.user.role, 'ADMIN');
    } finally {
      await server.stop();
      rmSync(server.dataDir, { recursive: true, force: true });
    }
  });
});

describe('reading a list of students', () => {
  test('one number has one key, however it is written', () => {
    for (const same of ['2025/BCS/104', '2025/bcs/104', ' 2025 / BCS / 104 ', '2025-BCS-104', '2025\\BCS\\104', '2025–BCS–104', '2025//BCS/104/']) {
      assert.equal(studentKey(same), '2025/BCS/104', same);
    }
    assert.equal(studentKey(' Sarah.K@Kab.ac.ug '), 'sarah.k@kab.ac.ug');
    assert.notEqual(studentKey('2025/BCS/104'), studentKey('2025/BCS/1040'));
  });

  test('names, headings and row numbers are not students', () => {
    for (const yes of ['2025/BCS/104', '20/U/1234', '2100712345', 'a.b@kab.ac.ug']) assert.ok(isStudentEntry(yes), yes);
    for (const no of ['Name', 'Registration Number', '12', '104', 'a@b', '@', '', 'Sarah Katushabe']) assert.ok(!isStudentEntry(no), no);
  });

  test('a list pasted from a document, a spreadsheet or a message', () => {
    const pasted = [
      'No\tName\tReg Number',
      '1\tSarah Katushabe\t2023/BCS/045',
      '2. 2025 / BCS / 104',
      'daniel@kab.ac.ug, grace@kab.ac.ug; 2024/BIT/038',
      '2023-bcs-045',
      '2024/BIT/001 2024/BIT/002',
    ].join('\r\n');
    const { students, skipped } = parseStudentList(pasted);
    assert.deepEqual(students, [
      '2023/BCS/045',
      '2025 / BCS / 104',
      'daniel@kab.ac.ug',
      'grace@kab.ac.ug',
      '2024/BIT/038',
      '2024/BIT/001',
      '2024/BIT/002',
    ]);
    assert.ok(skipped.includes('Sarah Katushabe') && skipped.includes('Reg Number'));
  });
});
