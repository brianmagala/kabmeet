// Pack "Moods": the crane and everything it can feel.
import { C, crane, dot, flat, fx, line, oval, put, shape, solid, things, words } from './kit.mjs';

const keysFlying = (list) => list.map(([x, y, label, turn, size = 0.42]) => things.keyCap({ x, y, turn, size, label })).join('');

export default {
  'so-happy': () =>
    crane({ x: 128, y: 134, size: 0.86, tilt: 7, body: 'small', legs: 'jump', mood: 'happy', crown: 'wide', left: { from: [-36, 24], to: [-80, -24], via: [-88, 24], hand: 'open' }, right: { from: [36, 24], to: [82, -26], via: [86, 24], hand: 'open', mirror: true } }) +
    fx.sparks([[30, 40, 13], [226, 34, 15], [214, 214, 10]]),
  laughing: () =>
    crane({ x: 126, y: 148, size: 0.96, tilt: -9, mood: 'laughing', head: { tilt: -8 }, left: { to: [-8, 74], via: [-86, 78], hand: 'mitt', turn: 10 }, right: { to: [40, 78], via: [92, 76], hand: 'mitt', turn: -8 } }) +
    words('HA', { x: 218, y: 58, h: 28, turn: 12, fill: C.yellow, rim: C.ink, rimWidth: 11 }) + words('HA', { x: 228, y: 104, h: 20, turn: 20, fill: C.yellow, rim: C.ink, rimWidth: 11 }),
  proud: () =>
    crane({ x: 128, y: 154, size: 0.98, tilt: 4, mood: 'proud', head: { tilt: -10 }, print: 'none', left: { to: [-52, 84], via: [-104, 62], hand: 'fist', turn: -50 }, right: { to: [54, 84], via: [104, 62], hand: 'fist', turn: 50, mirror: true } }) +
    put(line('M-12-24L0 0L12-24', C.neon, 9) + dot(0, 10, 17, C.yellow) + shape('M0-1L3 7L11 8L5 13L7 21L0 17L-7 21L-5 13L-11 8L-3 7Z', C.yellowDark, { stroke: 'none' }), { x: 124, y: 206 }) + fx.sparks([[34, 52, 15], [222, 60, 12], [232, 110, 8]]),
  'in-love': () =>
    crane({ x: 128, y: 154, size: 0.98, mood: 'love', head: { tilt: 8 }, left: { to: [-56, 12], via: [-92, 64], hand: 'flat', turn: 18 }, right: { to: [62, 12], via: [92, 64], hand: 'flat', turn: -18 } }) +
    fx.heart({ x: 34, y: 58, size: 1.25, turn: -16 }) + fx.heart({ x: 226, y: 48, size: 1.5, turn: 14 }) + fx.heart({ x: 212, y: 92, size: 0.8, turn: 24, fill: C.pink }),
  'too-cool': () =>
    crane({ x: 126, y: 154, size: 0.98, tilt: -4, mood: 'cool', head: { tilt: 6 }, print: 'none', left: { to: [30, 64], via: [-72, 78], hand: 'none' }, right: { to: [-20, 78], via: [70, 84], hand: 'mitt', turn: -20 } }) + fx.spark({ x: 88, y: 92, r: 11, fill: '#fff' }) + fx.spark({ x: 226, y: 62, r: 13 }),
  'got-you': () =>
    crane({ x: 118, y: 154, size: 0.98, mood: 'wink', head: { tilt: -9 }, left: { to: [-52, 84], via: [-98, 62], hand: 'fist', turn: -50 }, right: { to: [76, 44], via: [70, 92], hand: 'thumb', turn: -8, size: 1.5 } }) + fx.spark({ x: 206, y: 66, r: 14 }) + fx.spark({ x: 38, y: 60, r: 10 }),
  'let-me-think': () =>
    crane({ x: 116, y: 154, size: 0.97, mood: 'thinking', head: { tilt: 7 }, left: { to: [22, 66], via: [-60, 96], hand: 'mitt' }, right: { to: [32, 24], via: [80, 84], hand: 'point', turn: -14, size: 1.2 } }) +
    fx.thought({ x: 204, y: 48, size: 0.86, to: [-34, 46], art: [-22, 0, 22].map((x) => dot(x, -4, 6.5, C.neonDark, { stroke: 'none' })).join('') }),
  'so-confused': () =>
    crane({ x: 128, y: 156, size: 0.96, mood: 'confused', head: { tilt: 15 }, left: { to: [-88, 46], via: [-70, 88], hand: 'open', turn: -30 }, right: { to: [90, 40], via: [74, 86], hand: 'open', turn: 30, mirror: true } }) +
    fx.question({ x: 46, y: 60, size: 1.35, turn: -16 }) + fx.question({ x: 214, y: 44, size: 1.05, turn: 14, fill: C.neon }),
  'nervous-sweat': () =>
    crane({ x: 126, y: 154, size: 0.98, mood: 'nervous', head: { tilt: 5, x: 4 }, left: { to: [-14, 22], via: [-92, 82], hand: 'mitt', turn: 10 }, right: { to: [40, 26], via: [96, 84], hand: 'mitt', turn: -16, mirror: true } }) +
    fx.drop({ x: 214, y: 66, size: 1.2, turn: -14 }) + fx.drop({ x: 230, y: 102, size: 0.85, turn: -20 }) + fx.drop({ x: 38, y: 116, size: 0.8, turn: 20 }),
  shocked: () =>
    crane({ x: 128, y: 156, size: 0.98, mood: 'shocked', head: { y: -4 }, left: { to: [-60, 8], via: [-92, 66], hand: 'flat', turn: 16 }, right: { to: [66, 8], via: [94, 66], hand: 'flat', turn: -16 } }) +
    fx.rays({ x: 128, y: 104, n: 3, a: 188, b: 214, r1: 86, r2: 106, fill: '#fff' }) + fx.rays({ x: 128, y: 104, n: 3, a: -34, b: -8, r1: 88, r2: 108, fill: '#fff' }),
  crying: () =>
    solid('M30 236C22 216 60 206 128 206C196 206 236 214 226 236C218 250 40 250 30 236Z', '#7fd3ff', flat('M50 232C80 222 120 222 150 226C120 232 80 236 60 240Z', '#d9f3ff')) +
    crane({ x: 126, y: 148, size: 0.96, mood: 'crying', head: { tilt: -4 }, left: { to: [-30, 66], via: [-86, 80], hand: 'fist', turn: 20 }, right: { to: [34, 66], via: [86, 80], hand: 'fist', turn: -20, mirror: true } }),
  furious: () =>
    crane({ x: 128, y: 158, size: 0.94, mood: 'furious', crown: 'none', left: { to: [-70, 34], via: [-96, 86], hand: 'fist', turn: 16, size: 1.35 }, right: { to: [76, 34], via: [98, 86], hand: 'fist', turn: -16, size: 1.35, mirror: true } }).replace(/^/, [[86, 62, 1.0, -24], [172, 60, 0.95, 26], [108, 42, 1.25, -8], [148, 40, 1.2, 10], [128, 30, 1.45, 0]].map(([x, y, size, turn]) => fx.flame({ x, y, size, turn })).join('')) +
    fx.anger({ x: 224, y: 84, size: 1.2, turn: 8 }) + fx.puff({ x: 32, y: 106, size: 0.75 }),
  'pulling-feathers': () =>
    crane({ x: 128, y: 160, size: 0.96, mood: 'frustrated', crown: 'few', left: { to: [-46, -76], via: [-112, -4], hand: 'grip', size: 1.25 }, right: { to: [50, -78], via: [114, -4], hand: 'grip', size: 1.25 } }) +
    [[26, 70, -40], [230, 64, 38], [40, 150, 20], [222, 158, -28]].map(([x, y, turn]) => put(solid('M-3 18C-8 0-10-12 0-24C10-12 8 0 3 18Z', C.yellow, flat('M0-24C10-12 8 0 3 18H0Z', C.yellowDark)), { x, y, turn, size: 0.95 })).join(''),
  'head-on-keyboard': () =>
    crane({ x: 204, y: 194, size: 0.98, body: 'none', mood: 'dead', head: { tilt: -76 }, crown: 'messy' }) +
    line('M22 214Q60 176 84 204M250 214Q226 172 200 200', C.ink, 36) + line('M22 214Q60 176 84 204M250 214Q226 172 200 200', '#23504a', 26) +
    things.keyboard({ x: 136, y: 224, w: 232, size: 1.05 }) + keysFlying([[52, 84, 'A', -24, 0.46], [212, 44, 'S', 18, 0.56], [104, 38, 'D', 12, 0.4], [162, 74, 'F', -16, 0.4]]) +
    fx.rays({ x: 58, y: 178, n: 3, a: 186, b: 240, r1: 10, r2: 30, fill: C.red }),
  'table-flip': () =>
    put(things.table({ w: 178, legs: 52 }), { x: 172, y: 66, turn: -152 }) + things.laptop({ x: 236, y: 118, size: 0.46, turn: 34, mood: 'shocked' }) + things.mug({ x: 30, y: 46, size: 0.42, turn: -56 }) +
    crane({ x: 104, y: 206, size: 0.88, tilt: 6, mood: 'furious', head: { tilt: -6 }, left: { to: [-76, -44], via: [-100, 34], hand: 'open', turn: -8 }, right: { to: [94, -48], via: [104, 34], hand: 'open', turn: 8, mirror: true } }) + fx.anger({ x: 212, y: 196, size: 1.15 }),
  exhausted: () =>
    crane({ x: 122, y: 160, size: 0.96, mood: 'exhausted', head: { tilt: 16, y: 10, x: 6 }, left: { to: [-62, 92], via: [-76, 60], hand: 'mitt', turn: 0 }, right: { to: [64, 94], via: [78, 60], hand: 'mitt' } }) +
    things.battery({ x: 212, y: 52, size: 0.42, level: 0.14, turn: -90 }) + fx.puff({ x: 38, y: 150, size: 0.6 }),
  'fast-asleep': () =>
    crane({ x: 108, y: 166, size: 0.94, mood: 'asleep', head: { tilt: 20, y: 12, x: 12 }, wear: [], left: { to: [-14, 80], via: [-80, 84], hand: 'mitt' }, right: { to: [56, 78], via: [86, 60], hand: 'mitt', turn: 40 } }) +
    put(things.nightCap(), { x: 122, y: 66, turn: 16, size: 1.02 }) + fx.zzz({ x: 186, y: 88, size: 1.05 }),
  'feeling-sick': () =>
    crane({ x: 122, y: 158, size: 0.96, mood: 'sick', head: { tilt: -8 }, left: { to: [-16, 76], via: [-84, 84], hand: 'mitt' }, right: { to: [40, 80], via: [86, 84], hand: 'mitt' } }) +
    put(solid('M-9-34C-9-46 9-46 9-34V14C18 20 18 38 0 38C-18 38-18 20-9 14Z', '#fff', flat('M-4 4H4V20H10V32H-10V20H-4Z', C.red)) + line('M9-24H3M9-12H3', C.ink, 3.5), { x: 176, y: 132, turn: -62, size: 0.9 }) + solid('M70 72C66 44 84 34 110 34C138 34 152 46 148 70C140 84 82 88 70 72Z', C.blueLight, flat('M150 40C146 68 100 76 66 66V90H156Z', C.blue)) + dot(110, 36, 8, C.blue) +
    [[210, 60], [226, 92], [36, 92]].map(([x, y], i) => put(line('M0 0C10-10 18 0 12 8C6 16-8 14-8 0C-8-14 14-20 24-6', '#4b9d5c', 5), { x, y, size: 0.7, turn: i * 60 })).join(''),
  'please-work': () =>
    crane({ x: 126, y: 154, size: 0.97, mood: 'praying', head: { tilt: -4 }, print: 'none' }) +
    put(solid('M-3 40C-22 34-20 4-10-34C-8-42 0-42 0-34V40Z', '#b4c4cc', flat('M-14 30C-10 36-4 38 0 38V44H-16Z', '#8799a4')) + solid('M3 40C22 34 20 4 10-34C8-42 0-42 0-34V40Z', '#b4c4cc', flat('M12-20C16 10 14 30 2 40H24V-20Z', '#8799a4')), { x: 128, y: 196, size: 1.05 }) +
    line('M70 236Q84 222 108 232M188 236Q172 222 150 232', C.ink, 38) + line('M66 238Q84 222 108 232M190 238Q172 222 150 232', '#23504a', 27) + line('M100 228L108 232M158 228L150 232', '#3d7a6d', 28, { 'stroke-linecap': 'butt' }) + fx.rays({ x: 128, y: 170, n: 3, a: 196, b: 226, r1: 84, r2: 100, fill: C.yellow }) + fx.rays({ x: 128, y: 170, n: 3, a: -46, b: -16, r1: 86, r2: 102, fill: C.yellow }),
  'party-time': () =>
    crane({ x: 124, y: 158, size: 0.94, tilt: -5, mood: 'excited', eyes: 'up', head: { tilt: 7 }, left: { to: [-84, -20], via: [-98, 44], hand: 'fist' }, right: { to: [84, 4], via: [96, 60], hand: 'fist', mirror: true } }) +
    put(things.partyHat(), { x: 132, y: 40, turn: 8, size: 1.05 }) +
    put(solid('M-5 34L-20-14H20L5 34Z', C.blue, flat('M2-30H30V40H2Z', C.blueDark)) + oval(0, -14, 21, 7, C.yellow) + line('M-8-24C-16-34-4-42-12-54M8-24C16-34 4-44 14-54', C.ink, 13) + line('M-8-24C-16-34-4-42-12-54', C.neon, 5) + line('M8-24C16-34 4-44 14-54', C.pink, 5), { x: 214, y: 128, turn: 16 }) +
    fx.confetti([[36, 34, 20], [72, 18, -30], [192, 30, 40], [246, 60, 10], [18, 92, -20], [240, 176, 30], [186, 60, 60], [26, 206, 10]]),
  'evil-plan': () =>
    crane({ x: 128, y: 156, size: 0.97, mood: 'evil', head: { tilt: 6, y: 6 }, print: 'none', left: { to: [-20, 52], via: [-92, 92], hand: 'flat', turn: -14, size: 1.1 }, right: { to: [24, 52], via: [94, 92], hand: 'flat', turn: 14, size: 1.1 } }) +
    fx.bubble({ x: 208, y: 40, w: 78, h: 48, tail: [-34, 40], turn: 6, art: words('HE HE', { y: 9, h: 18, w: 58, fill: C.greenDark }) }),
  facepalm: () =>
    crane({ x: 126, y: 156, size: 0.98, mood: 'facepalm', head: { tilt: 10, y: 6 }, left: { to: [22, 70], via: [-66, 92], hand: 'mitt' }, right: { to: [22, -16], via: [104, 60], hand: 'open', turn: -26, size: 1.5, mirror: true } }) +
    fx.puff({ x: 40, y: 66, size: 0.7 }) + fx.drop({ x: 206, y: 66, size: 0.9, turn: -12 }),
  'puppy-eyes': () =>
    crane({ x: 128, y: 158, size: 0.98, mood: 'hopeful', head: { tilt: -9, size: 1.04 }, left: { to: [-22, 44], via: [-86, 86], hand: 'mitt', turn: 6 }, right: { to: [26, 44], via: [88, 86], hand: 'mitt', turn: -6, mirror: true } }) + fx.sparks([[36, 62, 12], [224, 50, 14], [216, 88, 8]]),
  'not-amused': () =>
    crane({ x: 128, y: 154, size: 0.98, mood: 'annoyed', head: { tilt: 3 }, print: 'none', left: { to: [34, 64], via: [-70, 80], hand: 'none' }, right: { to: [-24, 78], via: [72, 86], hand: 'mitt', turn: -20 } }) +
    [0, 1, 2].map((i) => dot(188 + i * 20, 54, 6.5, '#fff')).join(''),
};
