// Guards the IT checklist (docs/IT-CHECKLIST.md) and the self-check command (scripts/check-video.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatReport, runChecks, type CheckNetwork } from '../scripts/check-video.ts';
import { PDFDocument } from 'pdf-lib';
import { markdownToHtml, sourceFingerprint } from '../scripts/build-it-checklist.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

const checklist = read('docs/IT-CHECKLIST.md');
const livekitYaml = read('infra/livekit/livekit.yaml');
const compose = read('infra/livekit/docker-compose.yml');
const deployment = read('docs/DEPLOYMENT.md');
const envExample = read('.env.example');

/** Port numbers written in livekit.yaml as live settings (comments ignored). */
function yamlPorts(): number[] {
  const wanted = ['port', 'tcp_port', 'port_range_start', 'port_range_end', 'tls_port', 'udp_port'];
  const ports: number[] = [];
  for (const raw of livekitYaml.split('\n')) {
    const line = raw.replace(/#.*$/, '');
    const m = /^\s*([a-z_]+):\s*(\d+)\s*$/.exec(line);
    if (m && wanted.includes(m[1])) ports.push(Number(m[2]));
  }
  return ports;
}

/** First-column entries of the DEPLOYMENT.md "Ports to open" table, such as "7880" or "50000-50200". */
function deploymentPortCells(): string[] {
  const start = deployment.indexOf('### Ports to open');
  const block = deployment.slice(start, deployment.indexOf('###', start + 5));
  return block
    .split('\n')
    .map((l) => /^\|\s*([0-9][0-9-]*)\s*\|/.exec(l)?.[1])
    .filter((x): x is string => Boolean(x));
}

test('the checklist fits one page by line count', () => {
  const lines = checklist.split('\n').length;
  assert.ok(lines < 90, `IT-CHECKLIST.md has ${lines} lines, the limit is 89`);
});

test('every port in livekit.yaml appears in the checklist', () => {
  const ports = yamlPorts();
  assert.ok(ports.length >= 6, `expected to find at least 6 ports in livekit.yaml, found ${ports.length}`);
  for (const port of ports) assert.ok(checklist.includes(String(port)), `port ${port} from livekit.yaml is missing from the checklist`);
});

test('every port in the DEPLOYMENT.md table appears in the checklist exactly as written', () => {
  const cells = deploymentPortCells();
  assert.ok(cells.length >= 5, `expected at least 5 ports in DEPLOYMENT.md, found ${cells.length}`);
  for (const cell of cells) assert.ok(checklist.includes(cell), `DEPLOYMENT.md port ${cell} is missing from the checklist`);
});

test('the checklist names the same LiveKit image version as docker-compose.yml', () => {
  const version = /livekit-server:(v[\d.]+)/.exec(compose)?.[1];
  assert.ok(version, 'no pinned version found in docker-compose.yml');
  assert.ok(checklist.includes(`livekit/livekit-server:${version}`), `checklist should say livekit/livekit-server:${version}`);
});

test('every LIVEKIT_ name the checklist mentions exists in .env.example', () => {
  const mentioned = new Set(checklist.match(/LIVEKIT_[A-Z_]+/g) ?? []);
  assert.ok(mentioned.has('LIVEKIT_URL') && mentioned.has('LIVEKIT_API_KEY') && mentioned.has('LIVEKIT_API_SECRET'));
  for (const name of mentioned) assert.match(envExample, new RegExp(`^${name}=`, 'm'), `${name} is not in .env.example`);
});

test('the checklist has all eight sections in order and keeps the house rules', () => {
  const headings = [...checklist.matchAll(/^## (\d)\. /gm)].map((m) => Number(m[1]));
  assert.deepEqual(headings, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.match(checklist, /docker run --rm livekit\/livekit-server generate-keys/);
  assert.match(checklist, /docker compose -f infra\/livekit\/docker-compose\.yml up -d/);
  assert.match(checklist, /Upgrade/);
  assert.match(checklist, /npm run check:video/);
  assert.ok(!/google\s*meet|zoom/i.test(checklist), 'no third-party meeting service may be named');
  assert.ok(!/[\u{1F300}-\u{1FAFF}☀-➿]/u.test(checklist), 'no emoji in the checklist');
});

test('the PDF exists, is one A4 page and was built from the current markdown', async () => {
  const pdfPath = path.join(root, 'docs/IT-CHECKLIST.pdf');
  assert.ok(existsSync(pdfPath), 'docs/IT-CHECKLIST.pdf is missing; run: npx tsx scripts/build-it-checklist.ts');
  const doc = await PDFDocument.load(readFileSync(pdfPath));
  assert.equal(doc.getPageCount(), 1, 'the PDF must be exactly one page');
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 595) < 2 && Math.abs(height - 842) < 2, `the page must be A4, it is ${width} x ${height} pt`);
  assert.equal(doc.getSubject(), sourceFingerprint(checklist), 'the PDF is out of date; run: npx tsx scripts/build-it-checklist.ts');
});

test('the markdown converter keeps tick boxes, tables and code', () => {
  const html = markdownToHtml('## T\n- [ ] one\n| a | b |\n|---|---|\n| 1 | 2 |\n```\nx < y\n```');
  assert.match(html, /class="tick"/);
  assert.match(html, /<th>a<\/th>/);
  assert.match(html, /<pre>x &lt; y<\/pre>/);
});

// ---- check-video logic, with a fake network ----

const GOOD_SECRET = 'S'.repeat(40);
const goodEnv = { LIVEKIT_URL: 'wss://video.kab.ac.ug', LIVEKIT_API_KEY: 'APIgoodkey', LIVEKIT_API_SECRET: GOOD_SECRET };
const okNet: CheckNetwork = {
  reach: async () => ({ status: 200 }),
  makeToken: async () => 'aaa.bbb.ccc',
};
const statuses = (r: Awaited<ReturnType<typeof runChecks>>) => r.lines.map((l) => l.status);

test('check-video: a good set passes every check and says ready', async () => {
  const r = await runChecks(goodEnv, okNet);
  assert.deepEqual(statuses(r), ['PASS', 'PASS', 'PASS', 'PASS', 'PASS']);
  assert.equal(r.ready, true);
  assert.equal(formatReport(r).split('\n').pop(), 'Video is ready');
});

test('check-video: empty values fail with the problem count', async () => {
  const r = await runChecks({}, okNet);
  assert.equal(r.ready, false);
  assert.equal(r.lines[0].status, 'FAIL');
  assert.match(r.lines[0].text, /LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET/);
  assert.equal(r.problems, r.lines.filter((l) => l.status === 'FAIL').length);
  assert.match(formatReport(r).split('\n').pop()!, /^Video is NOT ready: \d+ problem\(s\)$/);
});

test('check-video: the placeholder key fails, even with a long secret', async () => {
  const r = await runChecks({ ...goodEnv, LIVEKIT_API_KEY: 'REPLACE_API_KEY' }, okNet);
  assert.equal(r.lines[2].status, 'FAIL');
  assert.match(r.lines[2].text, /placeholder/);
  assert.equal(r.ready, false);
});

test('check-video: the placeholder secret from livekit.yaml fails', async () => {
  const r = await runChecks({ ...goodEnv, LIVEKIT_API_SECRET: 'REPLACE_WITH_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS' }, okNet);
  assert.equal(r.lines[2].status, 'FAIL');
});

test('check-video: a short secret fails and the secret is never printed', async () => {
  const short = 'tooshort-secret-value';
  const r = await runChecks({ ...goodEnv, LIVEKIT_API_SECRET: short }, okNet);
  assert.equal(r.lines[2].status, 'FAIL');
  assert.match(r.lines[2].text, /too short/);
  const all = formatReport(r);
  assert.ok(!all.includes(short), 'the secret must not appear in the output');
  const good = formatReport(await runChecks(goodEnv, okNet));
  assert.ok(!good.includes(GOOD_SECRET), 'the secret must not appear in the output');
});

test('check-video: ws:// is a warning on localhost and a failure anywhere else', async () => {
  const local = await runChecks({ ...goodEnv, LIVEKIT_URL: 'ws://127.0.0.1:7880' }, okNet);
  assert.equal(local.lines[1].status, 'WARN');
  assert.equal(local.ready, true, 'a warning is not a problem');
  const localhost = await runChecks({ ...goodEnv, LIVEKIT_URL: 'ws://localhost:7880' }, okNet);
  assert.equal(localhost.lines[1].status, 'WARN');
  const remote = await runChecks({ ...goodEnv, LIVEKIT_URL: 'ws://video.kab.ac.ug' }, okNet);
  assert.equal(remote.lines[1].status, 'FAIL');
  const junk = await runChecks({ ...goodEnv, LIVEKIT_URL: 'not a url' }, okNet);
  assert.equal(junk.lines[1].status, 'FAIL');
});

test('check-video: the server address is LIVEKIT_URL with ws turned into http, unless LIVEKIT_API_URL is set', async () => {
  const seen: string[] = [];
  const net: CheckNetwork = { ...okNet, reach: async (url) => (seen.push(url), { status: 200 }) };
  await runChecks(goodEnv, net);
  await runChecks({ ...goodEnv, LIVEKIT_API_URL: 'http://localhost:7880' }, net);
  assert.deepEqual(seen, ['https://video.kab.ac.ug', 'http://localhost:7880']);
});

test('check-video: unreachable and error answers fail with plain words', async () => {
  const refused: CheckNetwork = { ...okNet, reach: async () => { throw Object.assign(new Error('fetch failed'), { cause: { code: 'ECONNREFUSED' } }); } };
  const r1 = await runChecks(goodEnv, refused);
  assert.equal(r1.lines[3].status, 'FAIL');
  assert.match(r1.lines[3].text, /nothing is listening/);
  const timeout: CheckNetwork = { ...okNet, reach: async () => { throw Object.assign(new Error('x'), { name: 'TimeoutError' }); } };
  assert.match((await runChecks(goodEnv, timeout)).lines[3].text, /5 seconds/);
  const dns: CheckNetwork = { ...okNet, reach: async () => { throw Object.assign(new Error('x'), { cause: { code: 'ENOTFOUND' } }); } };
  assert.match((await runChecks(goodEnv, dns)).lines[3].text, /DNS/);
  const bad: CheckNetwork = { ...okNet, reach: async () => ({ status: 502 }) };
  assert.equal((await runChecks(goodEnv, bad)).lines[3].status, 'FAIL');
});

test('check-video: a failing token maker fails the last check', async () => {
  const net: CheckNetwork = { ...okNet, makeToken: async () => { throw new Error('boom'); } };
  const r = await runChecks(goodEnv, net);
  assert.equal(r.lines[4].status, 'FAIL');
  assert.equal(r.ready, false);
});

test('check-video: the real token maker makes a three-part token', async () => {
  const { realNetwork } = await import('../scripts/check-video.ts');
  const token = await realNetwork.makeToken('APIkey', GOOD_SECRET);
  assert.equal(token.split('.').length, 3);
});

test('npm run check:video: empty values exit 1 and print the closing line', () => {
  const run = spawnSync('npx', ['tsx', 'scripts/check-video.ts'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, LIVEKIT_URL: '', LIVEKIT_API_KEY: '', LIVEKIT_API_SECRET: '', LIVEKIT_API_URL: '' },
  });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /^Video is NOT ready: \d+ problem\(s\)$/m);
});
