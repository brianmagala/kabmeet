// Tests for Task 1 (video). They check the rules the server must enforce, not the picture itself:
// who may get a video token, who may send video, and what happens when no media server is set up.
// Each test group starts the real server on a spare port with a throwaway data folder.
// No LiveKit server is needed: tokens are signed locally, and calls to the media server fail quietly.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import type { Room } from 'livekit-client';
import { createTrackSender, type LocalTracks } from '../src/video/trackSender';

interface RunningServer {
  base: string;
  setupCode: string;
  stop: () => void;
}

async function startServer(extraEnv: Record<string, string>): Promise<RunningServer> {
  const port = 3700 + Math.floor(Math.random() * 600);
  const dataDir = mkdtempSync(path.join(tmpdir(), 'kabmeet-video-test-'));
  const child: ChildProcess = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      KABMEET_DATA_DIR: dataDir,
      ADMIN_PASSCODE: '',
      ADMIN_SETUP_CODE: '',
      LIVEKIT_URL: '',
      LIVEKIT_API_KEY: '',
      LIVEKIT_API_SECRET: '',
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let setupCode = '';
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start in 30 s')), 30_000);
    child.stdout!.on('data', (chunk: Buffer) => {
      const match = chunk.toString().match(/setup code: ([a-f0-9]+)/);
      if (match) {
        setupCode = match[1];
        clearTimeout(timer);
        resolve();
      }
    });
    child.on('exit', () => reject(new Error('server exited early')));
  });
  return {
    base: `http://127.0.0.1:${port}`,
    setupCode,
    stop: () => {
      child.kill();
      rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

async function call(base: string, method: string, url: string, body?: unknown, token?: string) {
  const res = await fetch(base + url, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: res.status, json };
}

async function register(base: string, email: string) {
  const r = await call(base, 'POST', '/api/auth/register', {
    email,
    fullName: 'Test Student',
    password: 'longpassword1',
  });
  assert.equal(r.status, 201, `register ${email} failed: ${JSON.stringify(r.json)}`);
  return { token: r.json.accessToken as string, user: r.json.user };
}

/** Reads the claims out of a signed token without checking the signature (the server signed it). */
function decodeToken(jwt: string): any {
  return JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'));
}

/** A tiny websocket client that keeps every message so tests can wait for what they need. */
class RoomSocket {
  readonly inbox: Array<{ event: string; payload: any }> = [];
  clientId = '';
  authed = false;
  /** The room as a browser sees it: room:state replaces the list, room:peer changes one person. */
  room: { participants: any[]; waitingRoom: any[] } | null = null;
  private slides = new Map<string, string | null | undefined>();
  private readonly ws: WebSocket;

  constructor(base: string, sessionId: string, token: string) {
    this.ws = new WebSocket(`${base.replace('http', 'ws')}/ws?sessionId=${sessionId}`);
    this.ws.on('open', () => this.ws.send(JSON.stringify({ event: 'auth', payload: { token } })));
    this.ws.on('message', (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.event === 'session:init') this.clientId = msg.payload.clientId;
      if (msg.event === 'auth:ok') this.authed = true;
      this.inbox.push(msg);
      this.followRoom(msg);
    });
  }

  private followRoom({ event, payload }: { event: string; payload: any }): void {
    if (event === 'session:init') this.slides = new Map(payload.snapshot.participants.map((p: any) => [p.clientId, p.sharedSlideUrl]));
    if (event === 'room:state') {
      // A person without sharedSlideUrl still has the slide that was sent before.
      const participants = payload.participants.map((p: any) => ('sharedSlideUrl' in p ? p : { ...p, sharedSlideUrl: this.slides.get(p.clientId) }));
      this.room = { participants, waitingRoom: payload.waitingRoom };
    }
    if (event === 'room:peer' && this.room) {
      const participants = this.room.participants.map((p) => (p.clientId === payload.clientId ? { ...p, ...payload.change } : p));
      this.room = { ...this.room, participants };
    }
    if (this.room && event.startsWith('room:')) this.slides = new Map(this.room.participants.map((p) => [p.clientId, p.sharedSlideUrl]));
  }

  get open(): boolean {
    return this.ws.readyState === WebSocket.OPEN;
  }

  send(event: string, payload: Record<string, unknown> = {}): void {
    this.ws.send(JSON.stringify({ event, payload }));
  }

  /** Waits until the room, as this person sees it, satisfies the check. */
  async waitForRoom(check: (room: { participants: any[]; waitingRoom: any[] }) => boolean): Promise<void> {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      if (this.room && check(this.room)) return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error('timed out waiting for the room state');
  }

  async ready(): Promise<void> {
    const deadline = Date.now() + 5000;
    while ((!this.clientId || !this.authed) && Date.now() < deadline) await new Promise((r) => setTimeout(r, 25));
    assert.ok(this.clientId && this.authed, 'websocket should be connected and authenticated');
  }

  close(): void {
    this.ws.close();
  }
}

const LIVEKIT_ENV = {
  LIVEKIT_URL: 'ws://127.0.0.1:7880',
  LIVEKIT_API_KEY: 'testkey',
  LIVEKIT_API_SECRET: 'test-secret-that-is-long-enough-for-hs256',
};

describe('video tokens (video configured)', () => {
  let server: RunningServer;
  let adminToken = '';
  let adminId = '';
  let roomId = '';
  let classId = '';
  const sockets: RoomSocket[] = [];

  before(async () => {
    server = await startServer(LIVEKIT_ENV);
    const claimed = await call(server.base, 'POST', '/api/auth/claim-admin', {
      password: 'longpassword1',
      setupCode: server.setupCode,
    });
    assert.equal(claimed.status, 201);
    adminToken = claimed.json.accessToken;
    adminId = claimed.json.user.id;

    const room = await call(
      server.base,
      'POST',
      '/api/sessions',
      {
        title: 'Git workshop for beginners',
        description: 'Hands-on session for first-year students.',
        communitySlug: 'kab-ai',
        mode: 'ROOM',
        startNow: true,
      },
      adminToken,
    );
    assert.equal(room.status, 201, JSON.stringify(room.json));
    roomId = room.json.session.id;

    const cls = await call(
      server.base,
      'POST',
      '/api/classes',
      {
        courseCode: 'BCS3104',
        title: 'Distributed systems',
        description: 'Private class for enrolled students',
        allowedStudents: ['enrolled@kab.ac.ug'],
      },
      adminToken,
    );
    assert.equal(cls.status, 201, JSON.stringify(cls.json));
    classId = cls.json.classSession.id;
  });

  after(() => {
    sockets.forEach((s) => s.close());
    server?.stop();
  });

  async function joinRoom(sessionId: string, token: string, requireWaitingRoom = true): Promise<RoomSocket> {
    const socket = new RoomSocket(server.base, sessionId, token);
    sockets.push(socket);
    await socket.ready();
    socket.send('room:join', { requireWaitingRoom });
    return socket;
  }

  const tokenFor = (sessionId: string, token?: string) =>
    call(server.base, 'POST', `/api/sessions/${sessionId}/video-token`, undefined, token);

  test('someone who is not signed in gets nothing', async () => {
    assert.equal((await tokenFor(roomId)).status, 401);
  });

  test('an unknown session is a 404', async () => {
    const member = await register(server.base, 'lost@kab.ac.ug');
    assert.equal((await tokenFor('no-such-session', member.token)).status, 404);
  });

  test('people outside a private class are refused, enrolled students get a view-only token', async () => {
    const outsider = await register(server.base, 'outsider@kab.ac.ug');
    assert.equal((await tokenFor(classId, outsider.token)).status, 403);

    const enrolled = await register(server.base, 'enrolled@kab.ac.ug');
    await joinRoom(classId, enrolled.token);
    const ok = await tokenFor(classId, enrolled.token);
    assert.equal(ok.status, 200, JSON.stringify(ok.json));
    assert.equal(ok.json.configured, true);
    assert.equal(ok.json.canPublish, false);
    const claims = decodeToken(ok.json.token);
    assert.equal(claims.video.canPublish, false);
    assert.equal(claims.video.room, `kabmeet-${classId}`);
    assert.equal(claims.sub, enrolled.user.id);
  });

  test('a member who has not joined an open room yet gets no token', async () => {
    const member = await register(server.base, 'notjoined@kab.ac.ug');
    const r = await tokenFor(roomId, member.token);
    assert.equal(r.status, 403);
    assert.equal(r.json.code, 'NOT_IN_ROOM');
  });

  test('tokens are short-lived (10 minutes)', async () => {
    const claims = decodeToken((await tokenFor(roomId, adminToken)).json.token);
    assert.equal(claims.exp - claims.nbf, 600);
  });

  test('waiting room, approval, mute and demotion decide who may publish', async () => {
    const hostSocket = await joinRoom(roomId, adminToken);
    await hostSocket.waitForRoom((r) => r.participants.some((p) => p.userId === adminId));

    // The host (admin) may publish everything.
    const host = await tokenFor(roomId, adminToken);
    assert.equal(host.status, 200);
    assert.equal(host.json.canPublish, true);
    assert.deepEqual(
      [...decodeToken(host.json.token).video.canPublishSources].sort(),
      ['camera', 'microphone', 'screen_share', 'screen_share_audio'],
    );

    // A member waits outside until the host lets them in: no token yet.
    const member = await register(server.base, 'waiting@kab.ac.ug');
    const memberSocket = await joinRoom(roomId, member.token);
    await hostSocket.waitForRoom((r) => r.waitingRoom.some((w) => w.userId === member.user.id));
    const waiting = await tokenFor(roomId, member.token);
    assert.equal(waiting.status, 403);
    assert.equal(waiting.json.code, 'WAITING');

    // Admitted, but not a speaker: may watch and listen, may not publish.
    hostSocket.send('room:admit_guest', { clientId: memberSocket.clientId });
    await memberSocket.waitForRoom((r) => r.participants.some((p) => p.userId === member.user.id));
    const viewer = await tokenFor(roomId, member.token);
    assert.equal(viewer.status, 200);
    assert.equal(viewer.json.canPublish, false);
    assert.equal(decodeToken(viewer.json.token).video.canPublish, false);
    assert.deepEqual(decodeToken(viewer.json.token).video.canPublishSources ?? [], []);

    // Host approves the raised hand: now the member may publish.
    hostSocket.send('room:approve_speaker', { clientId: memberSocket.clientId });
    await memberSocket.waitForRoom((r) => r.participants.some((p) => p.userId === member.user.id && p.isSpeaker));
    const speaker = await tokenFor(roomId, member.token);
    assert.equal(speaker.json.canPublish, true);
    assert.ok(decodeToken(speaker.json.token).video.canPublishSources.includes('microphone'));

    // Host mutes them: camera and screen stay, the microphone permission is gone.
    hostSocket.send('room:mute_peer', { clientId: memberSocket.clientId });
    await memberSocket.waitForRoom((r) => r.participants.some((p) => p.userId === member.user.id && p.mutedByHost));
    const muted = decodeToken((await tokenFor(roomId, member.token)).json.token);
    assert.equal(muted.video.canPublish, true);
    assert.ok(!muted.video.canPublishSources.includes('microphone'));
    assert.ok(muted.video.canPublishSources.includes('camera'));

    // Host sends them back to the audience: no publishing again.
    hostSocket.send('room:demote_speaker', { clientId: memberSocket.clientId });
    await memberSocket.waitForRoom((r) => r.participants.some((p) => p.userId === member.user.id && !p.isSpeaker));
    const demoted = await tokenFor(roomId, member.token);
    assert.equal(demoted.json.canPublish, false);
  });

  test('a member cannot approve themselves as a speaker', async () => {
    const member = await register(server.base, 'selfapprove@kab.ac.ug');
    const hostSocket = await joinRoom(roomId, adminToken);
    const memberSocket = await joinRoom(roomId, member.token);
    await hostSocket.waitForRoom((r) => r.waitingRoom.some((w) => w.userId === member.user.id));
    hostSocket.send('room:admit_guest', { clientId: memberSocket.clientId });
    await memberSocket.waitForRoom((r) => r.participants.some((p) => p.userId === member.user.id));

    memberSocket.send('room:approve_speaker', { clientId: memberSocket.clientId });
    await new Promise((r) => setTimeout(r, 300));
    assert.ok(memberSocket.inbox.some((m) => m.event === 'error'), 'server should answer with an error');
    assert.equal((await tokenFor(roomId, member.token)).json.canPublish, false);
  });

  test('a shared slide (about 300 KB) travels over the websocket without dropping the connection', async () => {
    const hostSocket = await joinRoom(roomId, adminToken);
    await hostSocket.waitForRoom((r) => r.participants.some((p) => p.userId === adminId));
    const slide = `data:image/jpeg;base64,${'A'.repeat(300_000)}`;
    hostSocket.send('room:media_state', { sharedSlideUrl: slide });
    await hostSocket.waitForRoom((r) => r.participants.some((p) => p.userId === adminId && p.sharedSlideUrl === slide));
    assert.ok(hostSocket.open, 'connection should still be open');
  });

  test('talking, raised hands and new people never resend the slide, and everyone still sees it', async () => {
    const slide = `data:image/jpeg;base64,${'B'.repeat(300_000)}`;
    const hostSocket = await joinRoom(roomId, adminToken);
    const isHost = (p: any) => p.clientId === hostSocket.clientId;
    await hostSocket.waitForRoom((r) => r.participants.some(isHost));
    const viewer = await register(server.base, 'viewer@kab.ac.ug');
    const viewerSocket = await joinRoom(roomId, viewer.token);
    await hostSocket.waitForRoom((r) => r.waitingRoom.some((w) => w.userId === viewer.user.id));
    hostSocket.send('room:admit_guest', { clientId: viewerSocket.clientId });
    await viewerSocket.waitForRoom((r) => r.participants.some((p) => p.userId === viewer.user.id));
    hostSocket.send('room:media_state', { micOn: true, sharedSlideUrl: slide });
    await viewerSocket.waitForRoom((r) => r.participants.some((p) => isHost(p) && p.sharedSlideUrl === slide));

    // From here on the viewer already has the slide.
    const from = viewerSocket.inbox.length;
    for (const speaking of [true, false, true]) hostSocket.send('room:media_state', { speaking });
    viewerSocket.send('room:raise_hand', { raised: true });
    const late = await register(server.base, 'late@kab.ac.ug');
    const lateSocket = await joinRoom(roomId, late.token);
    await hostSocket.waitForRoom((r) => r.waitingRoom.some((w) => w.userId === late.user.id));
    hostSocket.send('room:admit_guest', { clientId: lateSocket.clientId });
    await viewerSocket.waitForRoom(
      (r) =>
        r.participants.some((p) => isHost(p) && p.speaking && p.sharedSlideUrl === slide) &&
        r.participants.some((p) => p.userId === viewer.user.id && p.handRaised) &&
        r.participants.some((p) => p.userId === late.user.id),
    );
    const roomMessages = viewerSocket.inbox.slice(from).filter((m) => m.event.startsWith('room:'));
    assert.ok(roomMessages.length >= 5, `expected the changes to arrive, got ${roomMessages.length}`);
    const largest = Math.max(...roomMessages.map((m) => JSON.stringify(m).length));
    assert.ok(largest < 20_000, `a room update was ${largest} characters, the slide must not be sent again`);

    // Someone who arrives later sees the slide too, and it disappears for everyone when the host stops.
    await lateSocket.waitForRoom((r) => r.participants.some((p) => isHost(p) && p.sharedSlideUrl === slide));
    hostSocket.send('room:media_state', { sharedSlideUrl: null });
    for (const s of [viewerSocket, lateSocket]) await s.waitForRoom((r) => r.participants.some((p) => isHost(p) && !p.sharedSlideUrl));
    [hostSocket, viewerSocket, lateSocket].forEach((s) => s.close());
  });

  test('a class that arrives together gets a few lists, not one for each person, and a slide shared meanwhile', async () => {
    const student = await register(server.base, 'arrives@kab.ac.ug');
    const open = { title: 'Everyone at once', description: 'A whole class arrives.', communitySlug: 'kab-ai', mode: 'ROOM', startNow: true, requireApproval: false };
    const id = (await call(server.base, 'POST', '/api/sessions', open, adminToken)).json.session.id;
    const tabs = Array.from({ length: 20 }, () => new RoomSocket(server.base, id, student.token));
    const hostSocket = new RoomSocket(server.base, id, adminToken);
    const everyone = [...tabs, hostSocket];
    sockets.push(...everyone);
    await Promise.all(everyone.map((s) => s.ready()));
    const from = tabs[0].inbox.length;

    // The host comes back in the middle of it and is still sharing a slide.
    const slide = `data:image/jpeg;base64,${'C'.repeat(1000)}`;
    tabs.slice(0, 10).forEach((s) => s.send('room:join'));
    hostSocket.send('room:join');
    hostSocket.send('room:media_state', { sharedSlideUrl: slide });
    tabs.slice(10).forEach((s) => s.send('room:join'));
    for (const s of everyone) {
      await s.waitForRoom((r) => everyone.every((x) => r.participants.some((p) => p.clientId === x.clientId)));
      await s.waitForRoom((r) => r.participants.some((p) => p.clientId === hostSocket.clientId && p.sharedSlideUrl === slide));
    }
    const lists = tabs[0].inbox.slice(from).filter((m) => m.event === 'room:state').length;
    assert.ok(lists < 10, `21 people joined together and each of them got ${lists} lists`);

    // The same when they leave: the ones who stay end up with the right list.
    tabs.slice(0, 15).forEach((s) => s.close());
    await hostSocket.waitForRoom((r) => r.participants.length === 6);
    everyone.forEach((s) => s.close());
  });

  test('only the session organizer can accept or decline viewers, and declined viewers stay out', async () => {
    const otherHost = await register(server.base, 'otherhost@kab.ac.ug');
    const promote = await call(
      server.base,
      'PATCH',
      `/api/admin/users/${otherHost.user.id}/role`,
      { role: 'HOST' },
      adminToken,
    );
    assert.equal(promote.status, 200);

    // Another HOST who did not organize roomId still waits for permission there
    const otherOnAdminRoom = await joinRoom(roomId, otherHost.token);
    await otherOnAdminRoom.waitForRoom((r) => r.waitingRoom.some((w) => w.userId === otherHost.user.id));

    // Waiter cannot admit themselves even with HOST role on someone else's session
    otherOnAdminRoom.send('room:admit_guest', { clientId: otherOnAdminRoom.clientId });
    await new Promise((r) => setTimeout(r, 250));
    assert.ok(otherOnAdminRoom.inbox.some((m) => m.event === 'error'));

    // On their own organized session, otherHost enters directly and can decline a viewer
    const ownSession = await call(
      server.base,
      'POST',
      '/api/sessions',
      {
        title: 'Organizer permission session',
        description: 'Only accepted viewers may join or watch.',
        communitySlug: 'kab-ai',
        mode: 'WATCH',
        startNow: true,
        requireApproval: true,
      },
      otherHost.token,
    );
    assert.equal(ownSession.status, 201);
    const ownId = ownSession.json.session.id as string;

    const organizerSocket = await joinRoom(ownId, otherHost.token);
    await organizerSocket.waitForRoom((r) => r.participants.some((p) => p.userId === otherHost.user.id));

    const viewer = await register(server.base, 'declinedviewer@kab.ac.ug');
    const viewerSocket = await joinRoom(ownId, viewer.token);
    await organizerSocket.waitForRoom((r) => r.waitingRoom.some((w) => w.userId === viewer.user.id));

    organizerSocket.send('room:deny_guest', { clientId: viewerSocket.clientId });
    await organizerSocket.waitForRoom((r) => !r.waitingRoom.some((w) => w.userId === viewer.user.id));
    await new Promise((r) => setTimeout(r, 200));
    assert.ok(viewerSocket.inbox.some((m) => m.event === 'room:declined'));

    // Reconnecting/re-joining without forceRequest keeps them declined, and no video token is issued
    viewerSocket.send('room:join', { requireWaitingRoom: true });
    await new Promise((r) => setTimeout(r, 200));
    const tok = await tokenFor(ownId, viewer.token);
    assert.equal(tok.status, 403);
    assert.equal(tok.json.code, 'NOT_IN_ROOM');
  });

  test('direct WebRTC signals relay between admitted participants only', async () => {
    const peerA = await register(server.base, 'peera@kab.ac.ug');
    const peerB = await register(server.base, 'peerb@kab.ac.ug');
    const hostSocket = await joinRoom(roomId, adminToken);
    await hostSocket.waitForRoom((r) => r.participants.some((p) => p.userId === adminId));

    const sockA = await joinRoom(roomId, peerA.token);
    const sockB = await joinRoom(roomId, peerB.token);
    await hostSocket.waitForRoom(
      (r) =>
        r.waitingRoom.some((w) => w.userId === peerA.user.id) &&
        r.waitingRoom.some((w) => w.userId === peerB.user.id),
    );

    // Waiting guest cannot signal host before admission
    sockA.send('rtc:signal', {
      targetClientId: hostSocket.clientId,
      description: { type: 'offer', sdp: 'v=0' },
    });
    await new Promise((r) => setTimeout(r, 150));
    assert.ok(!hostSocket.inbox.some((m) => m.event === 'rtc:signal'));

    // Admit peerA -> signal relays cleanly to hostSocket
    hostSocket.send('room:admit_guest', { clientId: sockA.clientId });
    await sockA.waitForRoom((r) => r.participants.some((p) => p.userId === peerA.user.id));

    sockA.send('rtc:signal', {
      targetClientId: hostSocket.clientId,
      description: { type: 'offer', sdp: 'v=0' },
    });
    await new Promise((r) => setTimeout(r, 200));
    assert.ok(
      hostSocket.inbox.some(
        (m) => m.event === 'rtc:signal' && m.payload.fromClientId === sockA.clientId,
      ),
    );
  });

  test('after the host ends the session, no new tokens are issued', async () => {
    const hostSocket = await joinRoom(roomId, adminToken);
    await hostSocket.waitForRoom((r) => r.participants.some((p) => p.userId === adminId));
    hostSocket.send('room:end_for_all', {});
    await new Promise((r) => setTimeout(r, 300));
    assert.equal((await tokenFor(roomId, adminToken)).status, 409);
  });
});

describe('video tokens (no media server configured)', () => {
  let server: RunningServer;

  before(async () => {
    server = await startServer({});
  });

  after(() => server?.stop());

  test('the app runs, and the token route says video is not configured instead of failing', async () => {
    const health = await fetch(`${server.base}/api/health`);
    assert.equal(health.status, 200);

    const claimed = await call(server.base, 'POST', '/api/auth/claim-admin', {
      password: 'longpassword1',
      setupCode: server.setupCode,
    });
    const r = await call(server.base, 'POST', '/api/sessions/sess-ml-python/video-token', undefined, claimed.json.accessToken);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.configured, false);
    assert.match(r.json.message, /not configured/i);
    assert.equal(r.json.token, undefined);
  });

  test('access rules still apply first: signed-out people get a 401', async () => {
    const r = await call(server.base, 'POST', '/api/sessions/sess-ml-python/video-token');
    assert.equal(r.status, 401);
  });
});

/** Stands in for a connected LiveKit room: remembers what is published, and can be slow or say no. */
function fakeRoom() {
  const published = new Map<string, { mediaStreamTrack: MediaStreamTrack }>();
  const room = {
    state: 'connected',
    sent: 0,
    refuse: null as Error | null,
    arrive: Promise.resolve(),
    onAir: () => [...published.keys()].sort().join('+'),
    localParticipant: {
      getTrackPublication: (source: string) => (published.has(source) ? { track: published.get(source) } : undefined),
      async publishTrack(track: MediaStreamTrack, options: { source: string }) {
        room.sent++;
        await room.arrive;
        if (room.refuse) throw room.refuse;
        published.set(options.source, { mediaStreamTrack: track });
      },
      async unpublishTrack(track: MediaStreamTrack | { mediaStreamTrack: MediaStreamTrack }) {
        for (const [source, p] of published) if (p === track || p.mediaStreamTrack === track) published.delete(source);
      },
    },
  };
  return room;
}

const liveTrack = (id: string) => ({ id, readyState: 'live' }) as MediaStreamTrack;

describe('sending our own camera, microphone and screen', () => {
  const setup = (tracks: LocalTracks) => {
    const room = fakeRoom();
    return { room, sender: createTrackSender(room as unknown as Room, tracks) };
  };

  test('what was switched on before the room was ready is sent once it is, and only once', async () => {
    const { room, sender } = setup({ camera: liveTrack('cam'), microphone: liveTrack('mic') });
    assert.deepEqual(await Promise.all([sender.sync(), sender.send('camera')]), [null, null]);
    assert.equal(await sender.sync(), null);
    assert.equal(room.onAir(), 'camera+microphone');
    assert.equal(room.sent, 2);
  });

  test('after a lost connection everything still on is sent again', async () => {
    const tracks: LocalTracks = { camera: liveTrack('cam'), screen: liveTrack('screen') };
    await setup(tracks).sender.sync();
    delete tracks.screen; // switched off while we were away
    const next = setup(tracks);
    await next.sender.sync();
    assert.equal(next.room.onAir(), 'camera');
  });

  test('a camera switched off while it is still being sent does not stay visible', async () => {
    const tracks: LocalTracks = { camera: liveTrack('cam') };
    const { room, sender } = setup(tracks);
    let arrive = () => {};
    room.arrive = new Promise((resolve) => (arrive = resolve));
    const sending = sender.send('camera');
    delete tracks.camera;
    await sender.takeBack('camera');
    arrive();
    assert.equal(await sending, null);
    assert.equal(room.onAir(), '');
  });

  test('something switched off while the room was reconnecting is taken back afterwards', async () => {
    const tracks: LocalTracks = { camera: liveTrack('cam') };
    const { room, sender } = setup(tracks);
    await sender.sync();
    delete tracks.camera;
    await sender.sync();
    assert.equal(room.onAir(), '');
  });

  test('a refusal is reported and not tried again, but a lost connection is not a refusal', async () => {
    const tracks: LocalTracks = { camera: liveTrack('cam') };
    const { room, sender } = setup(tracks);
    room.refuse = new Error('not allowed');
    room.state = 'disconnected';
    assert.equal(await sender.send('camera'), null);
    assert.ok(tracks.camera, 'kept, to be sent when we are back');
    room.state = 'connected';
    assert.equal(await sender.sync(), 'not allowed');
    assert.equal(tracks.camera, undefined);
    assert.equal(await sender.sync(), null);
    assert.equal(room.sent, 2);
  });
});
