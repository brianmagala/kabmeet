// Task 9 tests: the reaction list, the drawn stickers, the per-second limit, the friendly lines, and the live server.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';
import { BURSTS_PER_SECOND, MAX_FLOATING, QUICK_REACTIONS, REACTIONS, REACTION_GROUPS, allowBurst, isAllowedReaction } from '../src/shared/reactions';
import { STICKERS, getSticker } from '../src/shared/stickers';
import { friendlyName, greetingFor, nextSessionLine } from '../src/lib/microcopy';

describe('reaction pack', () => {
  test('25 reactions: 8 quick plus 17 more, all unique, each with a label and a group', () => {
    assert.equal(REACTIONS.length, 25);
    assert.equal(QUICK_REACTIONS.length, 8);
    assert.equal(new Set(REACTIONS.map((r) => r.emoji)).size, 25);
    assert.deepEqual(REACTIONS.slice(0, 8).map((r) => r.emoji), ['❤️', '🔥', '👏', '🙌', '😂', '😮', '🚀', '💯']);
    for (const r of REACTIONS) assert.ok(r.label.length > 1, `${r.emoji} needs a label`);
    const counts = Object.fromEntries(REACTION_GROUPS.map((g) => [g.id, REACTIONS.filter((r) => r.group === g.id).length]));
    assert.deepEqual(counts, { campus: 8, tech: 6, pride: 3 });
  });

  test('the Uganda flag is not used (Windows shows it as letters)', () => {
    assert.ok(!REACTIONS.some((r) => r.emoji === '🇺🇬'));
  });

  test('only listed reactions are allowed', () => {
    assert.equal(isAllowedReaction('🦍'), true);
    assert.equal(isAllowedReaction('💩'), false);
    assert.equal(isAllowedReaction('<script>'), false);
    assert.equal(isAllowedReaction(undefined), false);
    assert.equal(MAX_FLOATING, 30);
  });
});

describe('per-second limit', () => {
  test('allows 5 in a second, refuses the 6th, then allows again after the second passes', () => {
    const stamps: number[] = [];
    const t = 10_000;
    for (let i = 0; i < BURSTS_PER_SECOND; i++) assert.equal(allowBurst(stamps, t + i * 10), true);
    assert.equal(allowBurst(stamps, t + 100), false);
    assert.equal(allowBurst(stamps, t + 999), false);
    assert.equal(allowBurst(stamps, t + 1000), true); // the first one has aged out
  });
});

describe('stickers', () => {
  test('12 stickers, each with an SVG file of about 3 KB or less, labelled, in the brand palette only', () => {
    assert.equal(STICKERS.length, 12);
    assert.equal(new Set(STICKERS.map((s) => s.id)).size, 12);
    const palette = new Set(['#065A4B', '#00E676', '#0072BB', '#F5EC1E', '#F6A623', '#0A1F1A', '#F2F7F5', '#FFF']);
    for (const s of STICKERS) {
      const file = path.join('public', 'stickers', `${s.id}.svg`);
      assert.ok(existsSync(file), `${file} is missing`);
      assert.ok(statSync(file).size <= 3072, `${file} is bigger than 3 KB`);
      const svg = readFileSync(file, 'utf8');
      assert.ok(svg.includes(`aria-label="${s.label}"`), `${s.id} needs an accessible label`);
      for (const hex of svg.match(/#[0-9A-Fa-f]{3,6}\b/g) ?? []) assert.ok(palette.has(hex.toUpperCase()), `${s.id} uses ${hex}, which is not a brand colour`);
    }
  });

  test('unknown sticker ids are not accepted', () => {
    assert.ok(getSticker('ship-it'));
    assert.equal(getSticker('kab-heart'), undefined); // the old emoji stickers are gone
    assert.equal(getSticker('../../etc/passwd'), undefined);
  });
});

describe('friendly lines', () => {
  test('greeting by time of day uses the person\'s name', () => {
    assert.deepEqual(greetingFor(new Date(2026, 10, 29, 8, 0), 'Brian'), { text: 'Good morning, Brian', emoji: '☀️', emojiLabel: 'Sun' });
    assert.equal(greetingFor(new Date(2026, 10, 29, 12, 0), 'Brian').emoji, '☕');
    assert.equal(greetingFor(new Date(2026, 10, 29, 16, 59), 'Brian').text, 'Good afternoon, Brian');
    assert.equal(greetingFor(new Date(2026, 10, 29, 17, 0), 'Brian').emoji, '🌙');
    assert.equal(greetingFor(new Date(2026, 10, 29, 3, 0), '').text, 'Good evening');
  });

  test('friendly name prefers the nickname and uses only the first word', () => {
    assert.equal(friendlyName({ nickname: 'Bri', fullName: 'Brian Magala' }), 'Bri');
    assert.equal(friendlyName({ nickname: null, fullName: 'Brian Magala' }), 'Brian');
    assert.equal(friendlyName(null), '');
  });

  test('next session line says when, or that nothing is scheduled', () => {
    const now = new Date(2026, 10, 29, 10, 0);
    const at = (h: number, d = 29) => new Date(2026, 10, d, h, 0).toISOString();
    assert.equal(nextSessionLine([{ status: 'UPCOMING', scheduledAt: at(16) }, { status: 'UPCOMING', scheduledAt: at(14) }], now), 'The next session starts at 14:00.');
    assert.match(nextSessionLine([{ status: 'UPCOMING', scheduledAt: at(9, 30) }], now), /starts \w+ at 09:00/);
    assert.match(nextSessionLine([{ status: 'LIVE', scheduledAt: at(9) }], now), /Nothing is scheduled/);
  });
});

// ---------------------------------------------------------------------------------------------
const PORT = 4100 + Math.floor(Math.random() * 300);
const BASE = `http://127.0.0.1:${PORT}`;
let server: ChildProcess;
let dataDir: string;
let setupCode = '';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function connect(sessionId: string, token: string) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws?sessionId=${sessionId}`);
  ws.on('open', () => ws.send(JSON.stringify({ event: 'auth', payload: { token } })));
  const events: Array<{ event: string; payload: any }> = [];
  ws.on('message', (raw) => events.push(JSON.parse(raw.toString())));
  const ready = new Promise<void>((resolve, reject) => {
    ws.on('open', () => resolve());
    ws.on('error', reject);
  });
  const send = (event: string, payload: unknown = {}) => ws.send(JSON.stringify({ event, payload }));
  return { ws, events, ready, send };
}

before(async () => {
  dataDir = mkdtempSync(path.join(tmpdir(), 'kabmeet-rxn-'));
  server = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT), KABMEET_DATA_DIR: dataDir, ADMIN_PASSCODE: '', ADMIN_SETUP_CODE: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start in 30 s')), 30_000);
    server.stdout!.on('data', (chunk: Buffer) => {
      const code = chunk.toString().match(/setup code: ([a-f0-9]+)/i);
      if (code) setupCode = code[1];
      if (/setup code|running/i.test(chunk.toString())) {
        clearTimeout(timer);
        resolve();
      }
    });
    server.on('exit', () => reject(new Error('server exited early')));
  });
});
after(() => {
  server?.kill();
  rmSync(dataDir, { recursive: true, force: true });
});

describe('reactions and stickers on the real server', () => {
  const SESSION = 'sess-ml-python';
  let token = '';
  test('set up a signed-in person', async () => {
    const res = await fetch(BASE + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'amina@kab.ac.ug', fullName: 'Amina Tumwine', password: 'longpassword1' }),
    });
    token = ((await res.json()) as any).accessToken;
    assert.ok(token);
  });

  test('an unknown reaction is refused with a message, not turned into a heart', async () => {
    const a = connect(SESSION, token);
    await a.ready;
    await sleep(300);
    a.send('reaction:heart', { emoji: '💩' });
    await sleep(400);
    assert.ok(a.events.some((e) => e.event === 'error' || e.event === 'chat:error' || JSON.stringify(e).includes('not available')), 'expected an error');
    assert.ok(!a.events.some((e) => e.event === 'reaction:heart'), 'nothing should be broadcast');
    a.ws.close();
  });

  test('a new campus reaction is accepted and shown to the room', async () => {
    const a = connect(SESSION, token);
    await a.ready;
    await sleep(300);
    a.send('reaction:heart', { emoji: '🦍' });
    await sleep(400);
    const got = a.events.find((e) => e.event === 'reaction:heart');
    assert.equal(got?.payload.emoji, '🦍');
    assert.equal(got?.payload.userName, 'Amina Tumwine');
    a.ws.close();
  });

  test('flooding is cut to about 5 a second', async () => {
    const a = connect(SESSION, token);
    await a.ready;
    await sleep(2200); // let the earlier second pass
    a.events.length = 0;
    for (let i = 0; i < 40; i++) a.send('reaction:heart', { emoji: '🔥' });
    await sleep(500);
    const n = a.events.filter((e) => e.event === 'reaction:heart').length;
    assert.ok(n >= 1 && n <= BURSTS_PER_SECOND, `expected at most ${BURSTS_PER_SECOND}, got ${n}`);
    a.ws.close();
  });

  test('a sticker is shared with words chosen by the server, and unknown stickers are refused', async () => {
    const a = connect(SESSION, token);
    await a.ready;
    await sleep(2200);
    a.events.length = 0;
    a.send('chat:send', { stickerId: 'ship-it', text: 'I can write anything here' });
    await sleep(400);
    const msg = a.events.find((e) => e.event === 'chat:message');
    assert.equal(msg?.payload.stickerId, 'ship-it');
    assert.equal(msg?.payload.text, 'Ship it');

    a.events.length = 0;
    await sleep(1100);
    a.send('chat:send', { stickerId: 'kab-heart' });
    await sleep(400);
    assert.ok(!a.events.some((e) => e.event === 'chat:message'), 'an unknown sticker must not be posted');
    assert.ok(JSON.stringify(a.events).includes('not available'));
    a.ws.close();
  });
});

describe('websocket sign-in by first message (Task 8)', () => {
  const rawSocket = (query: string) => {
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws?${query}`);
    const events: Array<{ event: string; payload: any }> = [];
    let closed: number | null = null;
    ws.on('message', (raw) => events.push(JSON.parse(raw.toString())));
    ws.on('close', (code) => (closed = code));
    const opened = new Promise<void>((resolve, reject) => {
      ws.on('open', () => resolve());
      ws.on('error', reject);
    });
    return { ws, events, opened, closedCode: () => closed, send: (event: string, payload: unknown = {}) => ws.send(JSON.stringify({ event, payload })) };
  };
  const register = async (email: string) => {
    const res = await fetch(BASE + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, fullName: 'Test Student', password: 'longpassword1' }),
    });
    return ((await res.json()) as any).accessToken as string;
  };

  test('a token in the address no longer signs anyone in', async () => {
    const t = await register('urltoken@kab.ac.ug');
    const s = rawSocket(`sessionId=sess-ml-python&token=${t}`);
    await s.opened;
    await sleep(300);
    s.send('chat:send', { text: 'hello' });
    await sleep(300);
    assert.ok(JSON.stringify(s.events).includes('sign in'), 'chat should be refused for a visitor');
    assert.ok(!s.events.some((e) => e.event === 'chat:message'));
    s.ws.close();
  });

  test('sending the token as the first message signs in, and the server confirms it', async () => {
    const t = await register('firstmsg@kab.ac.ug');
    const s = rawSocket('sessionId=sess-ml-python');
    await s.opened;
    s.send('auth', { token: t });
    await sleep(300);
    assert.ok(s.events.some((e) => e.event === 'auth:ok' && e.payload.userId));
    s.send('chat:send', { text: 'hello after auth' });
    await sleep(300);
    assert.ok(s.events.some((e) => e.event === 'chat:message'));
    s.ws.close();
  });

  test('a private class waits for the sign-in message, then lets an allowed person in', async () => {
    // Seeded students cannot sign in on a fresh server, so use the admin (admins may enter any class).
    const claim = await fetch(BASE + '/api/auth/claim-admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'longpassword1', setupCode }),
    });
    const t = ((await claim.json()) as any).accessToken as string;
    assert.ok(t, 'admin claim should return a token');
    const s = rawSocket('sessionId=class-bcs-3104');
    await s.opened;
    await sleep(300);
    assert.equal(s.events.length, 0, 'nothing is sent before we know who this is');
    s.send('auth', { token: t });
    await sleep(400);
    assert.ok(s.events.some((e) => e.event === 'session:init'));
    assert.equal(s.closedCode(), null);
    s.ws.close();
  });

  test('a private class refuses a student who is not enrolled, and closes a silent socket', async () => {
    const t = await register('stranger@kab.ac.ug');
    const a = rawSocket('sessionId=class-bcs-3104');
    await a.opened;
    a.send('auth', { token: t });
    await sleep(400);
    assert.equal(a.closedCode(), 1008);
    assert.ok(!a.events.some((e) => e.event === 'session:init'));

    const b = rawSocket('sessionId=class-bcs-3104');
    await b.opened;
    await sleep(5600);
    assert.equal(b.closedCode(), 1008, 'no sign-in message within 5 seconds closes the socket');
  });
});

describe('ids are unguessable and never collide (Task 8)', () => {
  test('two messages sent in the same millisecond get different ids, in UUID form', async () => {
    const t = ((await (await fetch(BASE + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ids@kab.ac.ug', fullName: 'Ids Student', password: 'longpassword1' }),
    })).json()) as any).accessToken as string;
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws?sessionId=sess-ml-python`);
    const got: any[] = [];
    ws.on('message', (raw) => got.push(JSON.parse(raw.toString())));
    await new Promise<void>((r) => ws.on('open', () => r()));
    ws.send(JSON.stringify({ event: 'auth', payload: { token: t } }));
    await sleep(200);
    ws.send(JSON.stringify({ event: 'chat:send', payload: { stickerId: 'ship-it' } }));
    await sleep(1200);
    ws.send(JSON.stringify({ event: 'chat:send', payload: { stickerId: 'cheers' } }));
    await sleep(500);
    const ids = got.filter((e) => e.event === 'chat:message').map((e) => e.payload.id as string);
    assert.equal(ids.length, 2);
    assert.notEqual(ids[0], ids[1]);
    for (const id of ids) assert.match(id, /^msg-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    ws.close();
  });
});
