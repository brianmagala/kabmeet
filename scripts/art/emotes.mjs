// Emotes: pictures to be read at 24 px inside a line of words. Fat lines, few shapes, big eyes.
import { C, MOODS, beak, dot, emote, eye, flat, line, oval, put, shape, solid } from './kit.mjs';

const FAT = 8; // the outline: about 1.5 px when the emote is 24 px high

/* ---- The crane for small sizes: five fat feathers, a small cap, eyes half as big as the face ---- */
const TUFTS = {
  up: [[-66, 40], [-34, 52], [0, 56], [33, 52], [64, 40]], wide: [[-80, 46], [-42, 58], [0, 62], [40, 58], [76, 46]],
  droop: [[-92, 42], [-58, 38], [54, 38], [88, 42]], messy: [[-84, 34], [-46, 52], [-14, 40], [22, 56], [70, 38]], few: [[-50, 48], [44, 48]],
};
const tuft = ([a, l]) => {
  const rad = (a * Math.PI) / 180;
  const at = (x, y) => `${Math.round(x * Math.cos(rad) - y * Math.sin(rad))} ${Math.round(x * Math.sin(rad) + y * Math.cos(rad))}`;
  return `M${at(-5, 0)}C${at(-16, -l * 0.6)} ${at(-13, -l)} ${at(0, -l)}C${at(13, -l)} ${at(16, -l * 0.6)} ${at(5, 0)}Z`;
};
const BROW = { up: 'M-15-3C-8-10 6-11 14-6', worry: 'M-16 4C-8 0 5-8 13-12', sad: 'M-16 4C-8 0 5-8 13-12', angry: 'M-17-11C-8-8 6 0 14 7', rage: 'M-17-11C-8-8 6 0 14 7', flat: 'M-16-2H14' };
const HEAD = 'M-57 0C-58-36-34-56 2-56C40-56 60-36 60 0C64 8 66 18 62 30C57 48 32 55 3 55C-28 55-54 48-60 30C-64 18-61 8-57 0Z';

/** mood: see MOODS of the crane. extra: anything on top; back: anything behind; tilt turns the head. */
export function tinyCrane(mood, { tilt = 0, extra = '', back = '', tint = '', tufts, ...change } = {}) {
  const m = { look: [0.2, 0.1], fx: [], ...MOODS[mood], ...change };
  const two = (v) => (Array.isArray(v) && v.length > 1 ? v : [v, v]);
  const [e1, e2] = two(m.eyes);
  const [b1, b2] = two(m.brows);
  const brow = (kind, x, s) => (BROW[kind] ? put(line(BROW[kind], C.ink, 18) + line(BROW[kind], C.yellow, 8), { x, y: -31, flip: s < 0 }) : '');
  const feathers = (tufts ?? TUFTS[m.crown] ?? TUFTS.up).map(tuft).join('');
  const face = tint || (m.fx.includes('heat') ? '#ff9a8a' : m.fx.includes('green') ? '#a9dc9f' : m.fx.includes('chill') ? '#cfe6f7' : C.paper);
  const skin = face === C.paper ? '#dfe9ec' : face;
  return put(
    back + (feathers ? put(shape(feathers, C.yellow), { x: 0, y: -32 }) : '') +
      solid(HEAD, face, flat('M70 8C50 44-20 50-70 24V70H80Z', C.ink, { opacity: 0.13 }) + flat('M-46-28C-44-66 52-68 54-30C44-20 26-18 13 4C2-16-36-16-46-28Z', '#26383f')) +
      (e1 === 'none' ? shape('M-54-20H2C2 14-10 26-26 26C-46 26-54 8-54-20ZM12-20H60C60 10 52 26 38 26C22 26 12 12 12-20Z', C.neonDark) + flat('M-44-10H-24L-40 12ZM22-10H40L26 12Z', C.neon) + line('M-58-20H62', C.ink, 11) : put(eye(e1, { rx: 18, ry: 21, s: 1, look: m.look, skin }), { x: -27, y: 2, size: 1.24 }) + put(eye(e2, { rx: 16, ry: 20, s: -1, look: m.look, skin }), { x: 36, y: 1, size: 1.24 })) +
      brow(b1, -28, 1) + brow(b2, 38, -1) + put(beak(m.beak), { x: 4, y: 7, size: 0.9 }) + extra,
    { turn: tilt },
  );
}

const crane = (mood, more) => () => emote(tinyCrane(mood, more), { width: FAT });
const bigDrop = (x, y, size, turn = 0) => put(shape('M0-14C8-3 11 1 11 8C11 15 6 19 0 19C-6 19-11 15-11 8C-11 1-8-3 0-14Z', '#5cc8ff'), { x, y, size, turn });
const river = shape('M-44 14C-52 28-60 40-56 58H-28C-30 40-22 28-18 16Z', '#5cc8ff') + shape('M26 15C34 26 38 40 40 56H66C68 38 60 26 52 13Z', '#5cc8ff');

/* ---- Things for small sizes ---- */
const small = (art) => () => emote(art(), { width: FAT });
const rocket = () =>
  put(solid('M-14 44C-18 62-6 70 0 86C6 70 18 62 14 44Z', '#ff7a1f', flat('M-6 44C-6 56 0 60 0 70C0 60 6 56 6 44Z', C.yellow)) + shape('M-26 10C-52 18-52 38-46 54C-38 46-28 42-18 42ZM26 10C52 18 52 38 46 54C38 46 28 42 18 42Z', C.red) +
    solid('M0-70C26-46 34-14 30 24C28 38 24 44 18 50H-18C-24 44-28 38-30 24C-34-14-26-46 0-70Z', C.paper, flat('M0-80H40V60H4C16 20 12-40 0-80Z', '#cfdfe4') + flat('M-40-34H40V-80H-40Z', C.red)) + line('M-26-34H26', C.ink, 7) + dot(0, -4, 14, C.blueLight), { turn: 38 });
const beetle = () =>
  line('M-40 22L-62 14M-42 42L-64 48M40 22L62 14M42 42L64 48', C.ink, 20) + line('M-40 22L-62 14M-42 42L-64 48M40 22L62 14M42 42L64 48', '#6a45c4', 8) + line('M-16-50C-20-66-30-70-40-70M16-50C20-66 30-70 40-70', C.ink, 9) + dot(-42, -69, 9, '#ff86d6') + dot(42, -69, 9, '#ff86d6') +
  solid('M0-10C32-10 48 10 48 34C48 58 28 70 0 70C-28 70-48 58-48 34C-48 10-32-10 0-10Z', C.purple, flat('M60 0C50 50 20 60-50 56V80H60Z', C.purpleDark) + oval(-26, 42, 9, 10, '#ff86d6') + oval(26, 42, 9, 10, '#ff86d6')) + line('M0 20V70', C.ink, 7) +
  solid('M0-58C36-58 52-42 52-18C52 8 32 20 0 20C-32 20-52 8-52-18C-52-42-36-58 0-58Z', '#cdb4ff', flat('M60-30C52 0 10 14-54 4V26H60Z', '#9f7fe8')) +
  eye('half', { x: -21, y: -20, rx: 15, ry: 17, look: [0.6, 0.1], skin: '#e3d4ff' }) + eye('half', { x: 21, y: -20, rx: 15, ry: 17, s: -1, look: [0.6, 0.1], skin: '#e3d4ff' }) + line('M-14 6C-4 12 8 10 16 2', C.ink, 7);

export default {
  kabhi: crane('calm', { tilt: -5 }),
  kabsmile: crane('happy'),
  kablol: crane('laughing', { tilt: -10, beak: 'laugh', extra: bigDrop(-56, 12, 1.1, 58) + bigDrop(66, 0, 1.1, -58) }),
  kablove: crane('love', { beak: 'open' }),
  kabwink: crane('wink', { tilt: 6 }),
  kabcool: crane('cool'),
  kabhype: crane('excited', { beak: 'laugh', tilt: -6 }),
  kabproud: crane('proud', { tilt: -8, beak: 'smile' }),
  kabthink: crane('thinking', { tilt: 6, look: [0.6, -0.9] }),
  kabhuh: crane('confused', { tilt: 12 }),
  kabwow: crane('shocked'),
  kabsweat: crane('nervous', { extra: bigDrop(58, -30, 1.25, -14) }),
  kabmeh: crane('annoyed'),
  kabsad: crane('sad', { extra: bigDrop(-36, 38, 1.1) }),
  kabcry: crane('crying', { extra: river, beak: 'shout' }),
  kabmad: crane('focused', { beak: 'frown' }),
  kabrage: crane('furious', { beak: 'shout', tufts: [], back: put(shape('M-46 0C-64-30-46-44-44-64C-34-56-30-50-28-42C-26-62-14-76 2-88C0-70 14-64 18-48C22-54 26-60 28-70C46-52 66-30 50 0Z', '#ff7a1f') + flat('M-30 0C-40-20-32-28-28-34C-24-30-20-28-18-24C-14-40-6-48 0-56C2-40 14-36 16-22C20-26 24-30 26-36C36-24 42-14 34 0Z', C.yellow), { y: -26 }) }),
  kabtired: crane('exhausted', { tilt: 8 }),
  kabsleep: crane('asleep', { tilt: 10, extra: put(line('M0-24H22L0 0H22', C.ink, 19) + line('M0-24H22L0 0H22', '#8fd8ff', 9), { x: 44, y: -40 }) }),
  kabsick: crane('sick'),
  kabdead: crane('dead', { tilt: 14 }),
  kabevil: crane('evil', { tilt: 5 }),
  kabplease: crane('hopeful', { tilt: -7, look: [0.1, -0.5] }),
  kabparty: () =>
    emote(tinyCrane('happy', { tilt: -6, beak: 'laugh', tufts: [[-74, 42], [-44, 50], [40, 50], [70, 42]], extra: put(solid('M-26 18L6-52L32 14C14 24-10 24-26 18Z', C.pink, flat('M-22 0L16-24L22-8L-22 18Z', C.blue)) + dot(6, -52, 10, C.yellow), { x: 6, y: -50 }) }), { width: FAT }),
  shipit: small(rocket),
  bug: small(beetle),
};
