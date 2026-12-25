// Draws every sticker into public/stickers/<id>.svg and every emote into public/emotes/<code>.svg.
// Run: node scripts/make-stickers.mjs          (running it twice changes nothing)
// The drawings are in scripts/art/stickers-*.mjs and scripts/art/emotes.mjs; names and search words in src/shared.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { begin, sticker } from './art/kit.mjs';
import emotes from './art/emotes.mjs';

const art = new URL('./art/', import.meta.url);
const stickers = {};
for (const file of readdirSync(art).filter((f) => /^stickers-.*\.mjs$/.test(f)).sort()) {
  for (const [id, draw] of Object.entries((await import(new URL(file, art))).default)) {
    if (stickers[id]) throw new Error(`the sticker "${id}" is drawn twice (${file})`);
    stickers[id] = draw;
  }
}

function write(folder, drawings, finish) {
  const dir = new URL(`../public/${folder}/`, import.meta.url);
  let bytes = 0;
  let changed = 0;
  for (const [id, draw] of Object.entries(drawings)) {
    begin(id);
    const svg = finish(draw());
    const file = new URL(`${id}.svg`, dir);
    bytes += Buffer.byteLength(svg);
    if (existsSync(file) && readFileSync(file, 'utf8') === svg) continue;
    writeFileSync(file, svg);
    changed++;
  }
  console.log(`${folder}: ${Object.keys(drawings).length} drawn, ${changed} changed, ${Math.round(bytes / 1024)} KB`);
}

write('stickers', stickers, sticker);
write('emotes', emotes, (svg) => svg);
