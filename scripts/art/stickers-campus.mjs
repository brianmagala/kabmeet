// Pack "Campus": the first twelve ids, drawn again. Old messages point to them, so they stay.
import { C, MITT, bit, box, crane, dot, face, flat, fx, holding, line, oval, put, shape, solid, things, words } from './kit.mjs';

const hill = (d, fill) => shape(d, fill, { stroke: C.ink, 'stroke-width': 5 });

export default {
  'great-talk': () =>
    crane({ x: 112, y: 154, size: 0.98, mood: 'happy', head: { tilt: -7 }, left: { to: [-56, 86], via: [-98, 60], hand: 'fist', turn: -50 }, right: { to: [66, 34], via: [90, 86], hand: 'none', size: 1.2 } }) +
    things.mic({ x: 196, y: 136, size: 0.74, turn: 24 }) + put(solid('M-16-4C-20-14-14-24-4-24H10C20-22 22-10 18 0C14 10-10 10-16-4Z', '#b4c4cc', flat('M22-14C10 2-4 4-18 0L-10 14H22Z', '#8799a4')) + line('M-8-22L-6-10M2-24V-12M11-22L10-12', C.ink, 4), { x: 184, y: 186, turn: -12, size: 1.2 }) +
    fx.star({ x: 32, y: 52, r: 18, turn: -12 }) + fx.star({ x: 222, y: 44, r: 21, turn: 12 }) + fx.star({ x: 178, y: 22, r: 13 }),
  'mind-blown': () =>
    put(fx.burst({ r1: 84, r2: 54, n: 11, inner: C.orange }), { x: 128, y: 62 }) +
    crane({ x: 128, y: 162, size: 0.94, mood: 'blown', crown: 'none', brows: 'up', left: { to: [-64, 6], via: [-96, 66], hand: 'open', turn: -14 }, right: { to: [70, 6], via: [98, 66], hand: 'open', turn: 14, mirror: true } }) +
    put(solid('M-36 14C-46-6-26-26-8-20C2-34 30-28 34-12C48-6 46 16 32 18C16 26-24 26-36 14Z', '#ff9fb2', flat('M50-10C36 10 0 16-40 8V30H50Z', '#e2667f') + line('M-22-4C-16-12-6-10-4-2M8-14C4-6 10 2 18-2M-14 12C-6 6 4 8 8 12', '#b8405c', 4)), { x: 130, y: 44, size: 0.95 }) +
    [[62, 28, 'M-7-9L5 0L-7 9'], [196, 24, 'M7-9L-5 0L7 9']].map(([x, y, d]) => put(line(d, C.ink, 14) + line(d, C.neon, 6), { x, y })).join(''),
  'slides-please': () =>
    solid(box(78, 26, 164, 112, 10), '#fff', flat('M70 124H250V146H70Z', '#dfe9ec') + line('M98 58H150M98 78H136M98 98H146', '#a9bcc5', 8) + line('M168 108V88M190 108V68M212 108V52', C.blue, 13, { 'stroke-linecap': 'butt' }) + line('M166 74L186 56L200 60L220 38', C.red, 5)) +
    solid(box(70, 16, 180, 16, 7), '#4b6b78') + line('M160 138V160M134 172L160 150L186 172', C.ink, 9) +
    crane({ x: 82, y: 164, size: 0.86, mood: 'hopeful', eyes: 'open', look: [0.8, -0.5], brows: 'up', beak: 'talk', head: { tilt: 8 }, right: { to: [86, 14], via: [84, 70], hand: 'open', turn: 10, mirror: true }, left: { to: [-34, 84], via: [-86, 66], hand: 'mitt' } }),
  'louder-please': () =>
    crane({ x: 104, y: 158, size: 0.97, mood: 'thinking', look: [0.9, 0], brows: ['worry', 'up'], beak: 'talk', head: { tilt: 13, x: 4 }, left: { to: [-34, 86], via: [-88, 66], hand: 'mitt' }, right: { to: [72, -14], via: [104, 60], hand: 'open', turn: -20, size: 1.3, mirror: true } }) +
    fx.waves({ x: 246, y: 82, size: 1.25, turn: 180, n: 3, fill: C.yellow }),
  'need-a-break': () =>
    crane({ x: 126, y: 146, size: 0.96, mood: 'tired', beak: 'smile', brows: 'worry', head: { tilt: 8 }, print: 'none' }) +
    things.mug({ x: 124, y: 202, size: 0.74, drink: '#b9783e' }) + holding([[70, 232, 48, 192, 84, 204, 66], [206, 232, 222, 192, 178, 208, -66]]) +
    fx.bubble({ x: 222, y: 46, w: 60, h: 50, tail: [-26, 40], art: line('M-9-11V11M9-11V11', C.neonDark, 10) }),
  'thank-you': () =>
    crane({ x: 128, y: 158, size: 0.96, mood: 'happy', beak: 'smile', fx: ['blush'], head: { tilt: 11, y: 4 }, print: 'none', left: { to: [-14, 62], via: [-94, 88], hand: 'none' }, right: { to: [18, 62], via: [94, 88], hand: 'none' } }) +
    put(solid('M0 34C-50 0-44-38-22-38C-8-38 0-28 0-20C0-28 8-38 22-38C44-38 50 0 0 34Z', C.red, flat('M56-30C46 4 10 26-20 24L0 44L60 10Z', C.redDark) + oval(-22, -22, 8, 6, C.pinkLight)), { x: 130, y: 210, size: 1.05, turn: -4 }) +
    [[82, 214, 60, false], [178, 212, -60, true]].map(([x, y, turn, flip]) => put(MITT, { x, y, turn, flip, size: 1.1 })).join('') + fx.sparks([[38, 58, 13], [220, 60, 15]]),
  'ship-it': () =>
    put(things.rocket({ size: 1.15, mood: 'excited' }), { x: 124, y: 118, turn: 34 }) + fx.puff({ x: 30, y: 216, size: 1.2 }) + fx.puff({ x: 84, y: 244, size: 0.9 }) + fx.puff({ x: 14, y: 176, size: 0.75 }) + fx.sparks([[60, 52, 15], [106, 24, 10], [206, 196, 12]]),
  'kabale-hills': () =>
    solid('M10 214C10 110 60 24 128 24C196 24 246 110 246 214C246 226 238 232 228 232H28C18 232 10 226 10 214Z', '#8fd8ff',
      dot(184, 72, 25, C.yellow, { stroke: C.yellowDark, 'stroke-width': 5 }) + hill('M-10 190C20 120 60 96 92 104C128 112 150 176 180 220H-10Z', '#5fcf8c') + hill('M96 236C120 150 170 116 206 126C240 134 260 180 266 236Z', '#27a567') +
      line('M168 162C188 150 212 150 232 160M158 184C184 170 216 170 244 180', '#8be8b4', 5) + line('M36 140C52 126 74 122 94 128', '#b6f3cc', 5) +
      `<g stroke="${C.ink}">${crane({ x: 134, y: 180, size: 0.68, mood: 'happy', head: { tilt: -6 }, right: { to: [86, -22], via: [92, 40], hand: 'wave', mirror: true } })}</g>` +
      hill('M-10 240C10 190 60 176 104 188C160 200 220 206 266 250Z', '#0f7f55') + line('M22 214C50 200 86 200 126 208', '#5fcf8c', 5)) +
    things.cloud({ x: 74, y: 70, size: 0.4 }),
  indabax: () =>
    bit({ x: 128, y: 132, size: 0.98, face: 'joy', head: { tilt: -6 } }) + fx.board({ x: 128, y: 206, w: 212, h: 66, text: 'INDABAX', fill: C.green, rim: C.neon, size: 0.6, turn: -3, r: 14 }) +
    [[36, 184, 20], [218, 178, -20]].map(([x, y, turn]) => put(shape('M-13-9C-13-18-6-23 1-23C9-23 14-17 14-9C14-1 8 4 0 4C-8 4-13-1-13-9Z', '#74c7f7'), { x, y, turn, size: 1.15 })).join('') + fx.sparks([[34, 52, 14], [224, 44, 16]]),
  'kab-ai': () =>
    things.chip({ x: 128, y: 132, size: 1.24, label: ' ' }) + face('excited', { x: 128, y: 102, size: 1.5, skin: '#3d7a6d', line: C.neonLight, cheeks: '' }) + words('KAB AI', { x: 128, y: 192, h: 27, fill: C.neon }) + fx.sparks([[34, 34, 14], [224, 40, 16], [226, 222, 12]]),
  cheers: () =>
    things.mug({ x: 78, y: 140, size: 0.98, turn: -16, flip: true, mood: 'glad', drink: '#b9783e' }) + things.mug({ x: 182, y: 140, size: 0.98, turn: 16, mood: 'laughing', fill: '#ffe08a', shade: '#f3b93c', drink: '#8a4b22', band: C.green }) +
    fx.rays({ x: 130, y: 92, n: 5, a: -140, b: -40, r1: 26, r2: 52, fill: C.yellow, w: 7 }) + [[106, 56, -20], [152, 50, 14], [130, 78, 0]].map(([x, y, turn]) => fx.drop({ x, y, turn, size: 0.7 })).join(''),
  'well-done': () =>
    crane({ x: 104, y: 156, size: 0.95, mood: 'happy', brows: 'up', head: { tilt: -6 }, left: { to: [-52, 86], via: [-98, 62], hand: 'fist', turn: -50 }, right: { to: [70, 22], via: [92, 82], hand: 'none' } }) +
    put(solid('M-24-60L-6-14L14-22L-2-64Z', C.red, '') + solid('M24-60L6-14L-14-22L2-64Z', '#ff7f8a', '') + dot(0, 12, 34, C.yellow) + flat('M24-12A34 34 0 0 1-26 34A36 36 0 0 0 24-12Z', C.yellowDark) + line('M-14 12L-3 23L16 0', C.ink, 9), { x: 196, y: 108, turn: 6, size: 1.15 }) +
    put(solid('M-16-4C-20-14-14-24-4-24H10C20-22 22-10 18 0C14 10-10 10-16-4Z', '#b4c4cc', flat('M22-14C10 2-4 4-18 0L-10 14H22Z', '#8799a4')) + line('M-8-22L-6-10M2-24V-12M11-22L10-12', C.ink, 4), { x: 178, y: 178, turn: -14, size: 1.1 }) + fx.sparks([[30, 60, 14], [238, 34, 13]]),
};
