// For the server tests: a real Kabmeet server on a free port with its own data folder, and pages connected to it.
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

export const PASSWORD = 'longpassword1';

export interface Server {
  base: string;
  dataDir: string;
  /** The code for the first admin account, printed when there is no admin yet. */
  setupCode: string;
  stop: () => Promise<void>;
}

export const newDataDir = (): string => mkdtempSync(path.join(tmpdir(), 'kabmeet-test-'));

/** A port that nothing uses right now. */
async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const { port } = probe.address() as AddressInfo;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

/** Starts a real Kabmeet server. Without `dataDir` it begins with a new, empty data folder. */
export async function startServer(dataDir = newDataDir(), env: Record<string, string> = {}): Promise<Server> {
  const port = await freePort();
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
      ...env,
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

export async function call(base: string, method: string, url: string, body?: unknown, token?: string) {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json().catch(() => null)) as any };
}

export interface Person {
  token: string;
  user: { id: string; email: string; fullName: string; universityId: string | null };
}

/** One open page. `state` is what the page would show; `inbox` is everything the server sent to it. */
export class Page {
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

let people = 0;

/** Makes an account. `extra` can hold `universityId` and other fields of the sign-up form. */
export async function signUp(server: Server, name: string, extra: Record<string, unknown> = {}): Promise<Person> {
  const email = `${name.toLowerCase().replace(/\W+/g, '.')}.${++people}@example.com`;
  const r = await call(server.base, 'POST', '/api/auth/register', { email, fullName: name, password: PASSWORD, ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  return { token: r.json.accessToken, user: r.json.user };
}

/** The first admin of a new server. */
export async function firstAdmin(server: Server): Promise<Person> {
  const r = await call(server.base, 'POST', '/api/auth/claim-admin', { password: PASSWORD, setupCode: server.setupCode });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  return { token: r.json.accessToken, user: r.json.user };
}

/** An account with another role: 'HOST', 'LECTURER', 'MODERATOR'… */
export async function staff(server: Server, admin: Person, name: string, role: string): Promise<Person> {
  const person = await signUp(server, name);
  const r = await call(server.base, 'PATCH', `/api/admin/users/${person.user.id}/role`, { role }, admin.token);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return person;
}
