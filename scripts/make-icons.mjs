// Makes every app icon from public/icon.svg. Run: node scripts/make-icons.mjs   (needs Chromium; CHROMIUM=/path if it has another name)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PUBLIC = path.resolve(import.meta.dirname, '../public');
const icon = readFileSync(path.join(PUBLIC, 'icon.svg'), 'utf8');

/** The whole square filled (the phone cuts its own shape) and the mark smaller, so that nothing of it is cut off. */
const fullBleed = (scale) => icon.replace(/rx="[\d.]+"/, 'rx="0"').replace(/scale\([\d.]+\)/, `scale(${scale})`);
/** Android shows the small picture in the status bar in one colour, on no background. */
const oneColour = icon
  .replace(/<rect id="tile"[^>]*>/, '')
  .replace(/scale\([\d.]+\)/, 'scale(1.06)')
  .replace(/#(ffc21f|00e676|f2f7f5)/g, '#ffffff');

const ICONS = [
  ['pwa-192x192.png', 192, icon],
  ['pwa-512x512.png', 512, icon],
  ['pwa-maskable-512x512.png', 512, fullBleed(0.64)],
  ['apple-touch-icon.png', 180, fullBleed(0.74)],
  ['pwa-badge-96x96.png', 96, oneColour],
];

const dir = mkdtempSync(path.join(tmpdir(), 'kabmeet-icons-'));
for (const [name, size, svg] of ICONS) {
  const page = path.join(dir, 'icon.html');
  writeFileSync(page, `<style>html,body{margin:0;overflow:hidden}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  execFileSync(process.env.CHROMIUM ?? 'chromium', [
    '--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--default-background-color=00000000',
    `--user-data-dir=${path.join(dir, 'profile')}`, `--window-size=${size},${size}`, `--screenshot=${path.join(PUBLIC, name)}`, `file://${page}`,
  ], { stdio: 'ignore', timeout: 30_000 });
  console.log(`${name}  ${size} px`);
}
rmSync(dir, { recursive: true, force: true });
