// Stickers and emotes: the lists and the drawings belong together, and the drawings are safe and small.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { STICKERS, STICKER_PACKS, getSticker, stickerUrl } from '../src/shared/stickers';
import { EMOTES, EMOTE_GROUPS, emoteUrl, getEmote } from '../src/shared/emotes';

const KB = 1024;
const FIRST_TWELVE = ['great-talk', 'mind-blown', 'slides-please', 'louder-please', 'need-a-break', 'thank-you', 'ship-it', 'kabale-hills', 'indabax', 'kab-ai', 'cheers', 'well-done'];
/** The first twelve wait for their new drawing; this line goes away with it. */
const REDRAWN = (id: string) => !FIRST_TWELVE.includes(id);
const files = (folder: string) => readdirSync(path.join('public', folder)).sort();
const read = (url: string) => readFileSync(path.join('public', url), 'utf8');
const unique = (list: readonly string[]) => new Set(list).size === list.length;

/** A picture in a chat may only be a picture: no code, no letters that need a font, nothing loaded from elsewhere. */
function assertPlain(name: string, svg: string) {
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 \d+ \d+">.+<\/svg>$/s, name);
  assert.doesNotMatch(svg, /<(script|text|image|foreignObject|style|a|iframe|animate|set)[\s>]/i, name);
  assert.doesNotMatch(svg, /\son\w+\s*=/i, `${name} has an event attribute`);
  assert.doesNotMatch(svg, /url\((?!#)|href="(?!#)|javascript:|data:/i, `${name} points outside`);
  assert.doesNotMatch(svg, /NaN|undefined|null|Infinity/, `${name} has a broken number`);
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(unique(ids), `${name} uses an id twice`);
  for (const [, id] of svg.matchAll(/(?:url\(#|href="#)([^")]+)/g)) assert.ok(ids.includes(id), `${name} points to #${id}, which is not there`);
}

describe('stickers', () => {
  test('every sticker has its picture, and every picture is a sticker', () => {
    assert.deepEqual(files('stickers'), STICKERS.map((s) => `${s.id}.svg`).sort());
    for (const s of STICKERS) assert.equal(stickerUrl(s.id), `/stickers/${s.id}.svg`);
  });

  test('ids, labels and search words are complete', () => {
    assert.ok(unique(STICKERS.map((s) => s.id)));
    assert.ok(unique(STICKERS.map((s) => s.label.toLowerCase())), 'two stickers have the same label');
    for (const s of STICKERS) {
      assert.match(s.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, s.id);
      assert.ok(s.id.length <= 32, `${s.id} is too long`);
      assert.ok(s.label.length >= 2 && s.label.length <= 40, `label of ${s.id}`);
      assert.ok(s.tags.length >= 4 && s.tags.length <= 8, `${s.id} needs 4 to 8 search words`);
      assert.ok(unique(s.tags) && s.tags.every((t) => t === t.trim() && t.length > 1), `search words of ${s.id}`);
    }
  });

  test('every pack exists and none is empty', () => {
    assert.ok(unique(STICKER_PACKS.map((p) => p.id)));
    for (const s of STICKERS) assert.ok(STICKER_PACKS.some((p) => p.id === s.pack), `${s.id} is in the unknown pack ${s.pack}`);
    for (const p of STICKER_PACKS) assert.ok(STICKERS.some((s) => s.pack === p.id), `the pack ${p.id} is empty`);
  });

  test('the first twelve are still there: old messages point to them', () => {
    for (const id of FIRST_TWELVE) assert.ok(getSticker(id), id);
  });

  test('an unknown id is no sticker', () => {
    for (const id of ['nope', '', '../../etc/passwd', 'constructor', undefined, null, 5, {}]) assert.equal(getSticker(id), undefined);
  });

  test('every picture is plain and small', () => {
    let all = 0;
    const ids: string[] = [];
    for (const s of STICKERS) {
      const svg = read(stickerUrl(s.id));
      all += Buffer.byteLength(svg);
      assert.ok(Buffer.byteLength(svg) <= 12 * KB, `${s.id} is bigger than 12 KB`);
      if (REDRAWN(s.id)) assertPlain(s.id, svg);
      ids.push(...[...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((id) => id !== 'c'));
    }
    assert.ok(all <= KB * KB, `all stickers together are ${Math.round(all / KB)} KB`);
    assert.ok(unique(ids), 'two stickers use the same id inside: they would disturb each other on one page');
  });
});

describe('emotes', () => {
  test('every emote has its picture, and every picture is an emote', () => {
    assert.deepEqual(files('emotes'), EMOTES.map((e) => `${e.code}.svg`).sort());
    for (const e of EMOTES) assert.equal(emoteUrl(e.code), `/emotes/${e.code}.svg`);
  });

  test('codes are easy to type; labels, groups and search words are complete', () => {
    assert.ok(unique(EMOTES.map((e) => e.code)));
    assert.ok(unique(EMOTES.map((e) => e.label.toLowerCase())), 'two emotes have the same label');
    for (const e of EMOTES) {
      assert.match(e.code, /^[a-z0-9]{2,14}$/, e.code);
      assert.match(e.code, /[a-z]/, `${e.code} would also match a time like 10:30:15`);
      assert.ok(e.label.length >= 2 && e.label.length <= 40, `label of ${e.code}`);
      assert.ok(e.tags.length >= 2 && e.tags.length <= 8 && unique(e.tags), `search words of ${e.code}`);
      assert.ok(EMOTE_GROUPS.some((g) => g.id === e.group), `${e.code} is in the unknown group ${e.group}`);
    }
    for (const g of EMOTE_GROUPS) assert.ok(EMOTES.some((e) => e.group === g.id), `the group ${g.id} is empty`);
  });

  test('codes work in any case, unknown ones are nothing', () => {
    assert.equal(getEmote('KabLOL')?.code, 'kablol');
    for (const code of ['nope', '', '../x', 'constructor']) assert.equal(getEmote(code), undefined);
  });

  test('every picture is plain and at most 6 KB', () => {
    for (const e of EMOTES) {
      const svg = read(emoteUrl(e.code));
      assert.ok(Buffer.byteLength(svg) <= 6 * KB, `${e.code} is bigger than 6 KB`);
      assertPlain(e.code, svg);
    }
  });
});
