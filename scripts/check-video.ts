// Self-check for the video server (LiveKit). Run: npm run check:video
// Prints one plain-words line per check and ends with "Video is ready" or "Video is NOT ready: N problem(s)".
// It never prints the API secret.
import { AccessToken } from 'livekit-server-sdk';

export type CheckStatus = 'PASS' | 'FAIL' | 'WARN';

export interface CheckLine {
  status: CheckStatus;
  text: string;
}

export interface CheckReport {
  lines: CheckLine[];
  problems: number;
  ready: boolean;
}

/** The only parts that touch the network or the clock, so a test can replace them. */
export interface CheckNetwork {
  /** Ask the LiveKit address for any answer. Resolves with the HTTP status, rejects on no answer. */
  reach(url: string, timeoutMs: number): Promise<{ status: number }>;
  /** Make a join token the way Kabmeet does. Resolves with the token text (never printed). */
  makeToken(key: string, secret: string): Promise<string>;
}

export const REACH_TIMEOUT_MS = 5000;
const PLACEHOLDER_KEY = 'REPLACE_API_KEY';
const MIN_SECRET_LENGTH = 32;

export const realNetwork: CheckNetwork = {
  async reach(url, timeoutMs) {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'manual' });
    return { status: res.status };
  },
  async makeToken(key, secret) {
    const token = new AccessToken(key, secret, { identity: 'check-video', ttl: 60 });
    token.addGrant({ roomJoin: true, room: 'kabmeet-check-video', canSubscribe: true });
    return token.toJwt();
  },
};

function isLocalDev(url: URL): boolean {
  return url.protocol === 'ws:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
}

/** Turn a network failure into words an administrator can act on. */
export function explainNetworkError(err: unknown): string {
  const e = err as { name?: string; code?: string; cause?: { code?: string; message?: string }; message?: string };
  const code = e?.cause?.code ?? e?.code ?? '';
  if (e?.name === 'TimeoutError' || e?.name === 'AbortError' || code === 'UND_ERR_CONNECT_TIMEOUT' || code === 'ETIMEDOUT') {
    return 'no answer within 5 seconds. Check the firewall, the DNS name and that the proxy and LiveKit are running.';
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'the DNS name was not found. Check the name in .env and in DNS.';
  if (code === 'ECONNREFUSED') return 'nothing is listening there. Start LiveKit (docker compose up -d) or check the proxy.';
  if (/CERT|SSL|TLS|SELF_SIGNED|UNABLE_TO_VERIFY/i.test(code) || /certificate/i.test(e?.cause?.message ?? e?.message ?? '')) {
    return 'the https certificate was refused. Check that the certificate covers this name and has not expired.';
  }
  return `it could not be reached (${code || e?.name || 'unknown error'}).`;
}

function clean(value: string | undefined): string {
  return (value ?? '').trim();
}

export async function runChecks(env: Record<string, string | undefined>, net: CheckNetwork = realNetwork): Promise<CheckReport> {
  const lines: CheckLine[] = [];
  const add = (status: CheckStatus, text: string) => lines.push({ status, text });

  const url = clean(env.LIVEKIT_URL);
  const key = clean(env.LIVEKIT_API_KEY);
  const secret = clean(env.LIVEKIT_API_SECRET);

  // (a) all three values set
  const missing = [
    !url && 'LIVEKIT_URL',
    !key && 'LIVEKIT_API_KEY',
    !secret && 'LIVEKIT_API_SECRET',
  ].filter(Boolean) as string[];
  if (missing.length === 0) add('PASS', 'The three LIVEKIT values are set in .env.');
  else add('FAIL', `Not set: ${missing.join(', ')}. Add them to .env (see section 5 of the checklist) and run this again.`);

  // (b) address form
  let parsed: URL | null = null;
  if (!url) {
    add('FAIL', 'LIVEKIT_URL is empty, so the address cannot be checked. Set it to the wss:// address browsers use, for example wss://video.kab.ac.ug.');
  } else {
    try {
      parsed = new URL(url);
    } catch {
      parsed = null;
    }
    if (!parsed) add('FAIL', 'LIVEKIT_URL is not a valid address. It should look like wss://video.kab.ac.ug.');
    else if (parsed.protocol === 'wss:') add('PASS', `LIVEKIT_URL starts with wss:// (${parsed.host}).`);
    else if (isLocalDev(parsed)) add('WARN', 'LIVEKIT_URL is a local ws:// address. That is fine for testing on this machine, but real users need wss://.');
    else add('FAIL', 'LIVEKIT_URL must start with wss://. Browsers refuse camera and microphone without https.');
  }

  // (c) key and secret are real
  if (!key || !secret) {
    add('FAIL', 'The key and secret are not both set, so they cannot be checked. Make them with: docker run --rm livekit/livekit-server generate-keys');
  } else if (/^REPLACE/i.test(key) || key === PLACEHOLDER_KEY || /^REPLACE/i.test(secret)) {
    add('FAIL', 'The key or secret is still the placeholder from the config file. Make a real pair with: docker run --rm livekit/livekit-server generate-keys');
  } else if (secret.length < MIN_SECRET_LENGTH) {
    add('FAIL', `LIVEKIT_API_SECRET is too short (${secret.length} characters; it needs at least ${MIN_SECRET_LENGTH}). Use the secret that generate-keys printed.`);
  } else {
    add('PASS', 'The key is not the placeholder and the secret is long enough.');
  }

  // (d) the Kabmeet server can reach LiveKit
  const apiOverride = clean(env.LIVEKIT_API_URL);
  const apiUrl = apiOverride || (url ? url.replace(/^ws/i, 'http') : '');
  if (!apiUrl || (!apiOverride && !parsed)) {
    add('FAIL', 'Cannot test the connection yet because there is no valid address. Fix LIVEKIT_URL first.');
  } else {
    try {
      const { status } = await net.reach(apiUrl, REACH_TIMEOUT_MS);
      if (status >= 500) add('FAIL', `${apiUrl} answered with error ${status}. The proxy is up but LiveKit is not answering behind it; check docker ps.`);
      else add('PASS', `The Kabmeet server can reach LiveKit at ${apiUrl}.`);
    } catch (err) {
      add('FAIL', `The Kabmeet server cannot reach ${apiUrl}: ${explainNetworkError(err)}`);
    }
  }

  // (e) a join token can be made
  if (!key || !secret) {
    add('FAIL', 'Cannot make a join token yet because the key or secret is missing.');
  } else {
    try {
      const token = await net.makeToken(key, secret);
      if (token && token.split('.').length === 3) add('PASS', 'A join token can be created.');
      else add('FAIL', 'A join token could not be created. Check that the key and secret are copied exactly.');
    } catch {
      add('FAIL', 'A join token could not be created. Check that the key and secret are copied exactly.');
    }
  }

  const problems = lines.filter((l) => l.status === 'FAIL').length;
  return { lines, problems, ready: problems === 0 };
}

export function formatReport(report: CheckReport): string {
  const out = report.lines.map((l) => `${l.status}  ${l.text}`);
  out.push('Note: this does not test the video ports or TURN. Do the browser tests in section 6 of the checklist.');
  out.push(report.ready ? 'Video is ready' : `Video is NOT ready: ${report.problems} problem(s)`);
  return out.join('\n');
}

async function main() {
  const { config } = await import('dotenv');
  config({ quiet: true });
  const report = await runChecks(process.env);
  console.log(formatReport(report));
  process.exit(report.ready ? 0 : 1);
}

const entry = process.argv[1] ?? '';
if (entry.endsWith('check-video.ts') || entry.endsWith('check-video.js')) {
  main().catch((err) => {
    console.error('The check itself failed:', err instanceof Error ? err.message : String(err));
    process.exit(2);
  });
}
