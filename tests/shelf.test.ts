// Tests for the shelf (server/shelf.ts) through the shelf of a class: who may read, who may add, and which files are refused.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { call, firstAdmin, signUp, staff, startServer, type Person, type Server } from './helpers/server';

const PDF = Buffer.from('%PDF-1.4\n% a very small book\n%%EOF');

describe('the shelf of a class', () => {
  let server: Server;
  let lecturer: Person;
  let student: Person;
  let stranger: Person;
  let shelf = '';

  const api = (method: string, url: string, body?: unknown, who?: Person) => call(server.base, method, url, body, who?.token);
  const send = async (name: string, data: Buffer, who: Person | null, title = 'Week 1 slides') => {
    const res = await fetch(`${server.base}${shelf}/files?${new URLSearchParams({ title, group: 'Week 1', name })}`, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream', ...(who ? { authorization: `Bearer ${who.token}` } : {}) },
      body: new Uint8Array(data),
    });
    return { status: res.status, json: (await res.json()) as any };
  };
  const open = (id: string, who: Person | null) =>
    fetch(`${server.base}${shelf}/${id}/open`, { redirect: 'manual', headers: who ? { cookie: `kab_session=${who.token}` } : {} });
  const filesOnDisk = () => {
    const dir = path.join(server.dataDir, 'files');
    return existsSync(dir) ? readdirSync(dir) : [];
  };

  before(async () => {
    server = await startServer();
    const admin = await firstAdmin(server);
    lecturer = await staff(server, admin, 'Lena Lecturer', 'LECTURER');
    student = await signUp(server, 'Sam Student', { universityId: '2025/A/KCS/0001/F' });
    stranger = await signUp(server, 'Not Enrolled', { universityId: '2025/A/BBA/0002/F' });
    const made = await api(
      'POST',
      '/api/classes',
      { courseCode: 'BCS 1201', title: 'Programming', description: 'For enrolled students.', allowedStudents: ['2025/A/KCS/0001/F'] },
      lecturer,
    );
    assert.equal(made.status, 201, JSON.stringify(made.json));
    shelf = `/api/classrooms/${made.json.classSession.id}/shelf`;
  });
  after(async () => {
    await server?.stop();
  });

  test('the lecturer adds a book, an enrolled student opens it, and the lecturer sees that', async () => {
    const added = await send('Intro to C.pdf', PDF, lecturer);
    assert.equal(added.status, 201, JSON.stringify(added.json));

    const before = await api('GET', shelf, undefined, student);
    assert.deepEqual([before.json.canAdd, before.json.items[0].opened, 'openedCount' in before.json.items[0]], [false, false, false]);
    assert.ok(!JSON.stringify(before.json).includes('openedBy'), 'a student must not see who opened what');

    const res = await open(added.json.item.id, student);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.match(res.headers.get('content-disposition')!, /^inline; filename\*=UTF-8''Intro%20to%20C\.pdf$/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), PDF);

    assert.equal((await api('GET', shelf, undefined, student)).json.items[0].opened, true);
    const seen = await api('GET', shelf, undefined, lecturer);
    assert.deepEqual([seen.json.canAdd, seen.json.items[0].openedCount], [true, 1]);
  });

  test('people outside the class cannot look, open or add, and a student cannot add', async () => {
    const added = await send('secret notes.txt', Buffer.from('for the class only'), lecturer);
    for (const who of [stranger, null]) {
      assert.equal((await api('GET', shelf, undefined, who ?? undefined)).status, 403);
      assert.equal((await open(added.json.item.id, who)).status, 403);
    }
    assert.equal((await send('mine.pdf', PDF, null)).status, 401);
    const files = filesOnDisk().length;
    for (const who of [student, stranger]) {
      assert.equal((await send('mine.pdf', PDF, who)).status, 403);
      assert.equal((await api('POST', `${shelf}/links`, { title: 'My site', url: 'https://example.com' }, who)).status, 403);
      assert.equal((await api('PATCH', `${shelf}/${added.json.item.id}`, { title: 'Changed', group: '' }, who)).status, 403);
      assert.equal((await api('DELETE', `${shelf}/${added.json.item.id}`, undefined, who)).status, 403);
    }
    assert.equal(filesOnDisk().length, files, 'nothing may be saved for people who cannot add');
    assert.equal((await api('GET', '/api/classrooms/nowhere/shelf', undefined, lecturer)).status, 404);
  });

  test('files that could run code, or are not what their name says, are refused', async () => {
    const page = Buffer.from('<!doctype html><script>alert(1)</script>');
    const files = filesOnDisk().length;
    for (const name of ['page.html', 'drawing.svg', 'program.exe', 'no-ending', 'notes.pdf.html']) assert.equal((await send(name, page, lecturer)).status, 415, name);
    for (const name of ['notes.pdf', 'photo.png', 'slides.pptx', 'old.doc']) assert.equal((await send(name, page, lecturer)).status, 415, name);
    assert.equal((await send('empty.pdf', Buffer.alloc(0), lecturer)).status, 415);
    assert.equal(filesOnDisk().length, files);

    // A web page saved as code is shown as text, never run.
    const code = await send('page.js', page, lecturer);
    const shown = await open(code.json.item.id, student);
    assert.equal(shown.headers.get('content-type'), 'text/plain; charset=utf-8');
    assert.equal(shown.headers.get('x-content-type-options'), 'nosniff');
  });

  test('a file that is too large gets a clear answer', async () => {
    const r = await send('big.pdf', Buffer.concat([PDF, Buffer.alloc(25 * 1024 * 1024)]), lecturer);
    assert.equal(r.status, 413);
    assert.match(r.json.message, /25 MB/);
  });

  test('a file name cannot point to another place on the server', async () => {
    const r = await send('../../kabmeet-store.txt', Buffer.from('x'), lecturer);
    assert.equal(r.status, 201);
    assert.equal(r.json.item.fileName, '.._.._kabmeet-store.txt');
    assert.ok(filesOnDisk().includes(r.json.item.id));
    assert.equal((await open('..%2F..%2Fkabmeet-store.json', student)).status, 404);
  });

  test('links open the page, and only http addresses are taken', async () => {
    const link = await api('POST', `${shelf}/links`, { title: 'Course site', group: 'Week 2', url: 'https://example.com/c' }, lecturer);
    assert.equal(link.status, 201);
    const res = await open(link.json.item.id, student);
    assert.deepEqual([res.status, res.headers.get('location')], [302, 'https://example.com/c']);
    for (const url of ['javascript:alert(1)', 'data:text/html,hi', 'ftp://example.com', 'example.com', '']) {
      assert.equal((await api('POST', `${shelf}/links`, { title: 'Bad', url }, lecturer)).status, 400, url);
    }
  });

  test('taking something off the shelf removes the file too', async () => {
    const added = await send('old.pdf', PDF, lecturer);
    const { id } = added.json.item;
    assert.ok(filesOnDisk().includes(id));
    assert.equal((await api('DELETE', `${shelf}/${id}`, undefined, lecturer)).status, 200);
    assert.ok(!filesOnDisk().includes(id));
    assert.equal((await open(id, student)).status, 404);
  });

  test('the shelf is still there after a restart', async () => {
    const before = (await api('GET', shelf, undefined, student)).json.items;
    await server.stop();
    server = await startServer(server.dataDir);
    const now = (await api('GET', shelf, undefined, student)).json.items;
    assert.deepEqual(now, before);
    assert.ok(now.length >= 4);
  });

  test('unknown addresses and unreadable requests answer in plain words', async () => {
    assert.deepEqual(await api('GET', '/api/nothing/here'), { status: 404, json: { message: 'This address does not exist.' } });
    const res = await fetch(`${server.base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":' });
    assert.deepEqual([res.status, await res.json()], [400, { message: 'The server could not read this request.' }]);
  });
});
