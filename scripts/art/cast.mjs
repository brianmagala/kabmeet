// The rest of the cast: Bit the robot, the duck, the bug, the goat and the hood.
import { C, box, dot, flat, line, oval, off, put, shape, solid, tube, words } from './draw.mjs';
import { SHAPES, eye, face, tearDrop } from './face.mjs';

const at = (a, b, t) => a + (b - a) * t;
/** Thin arms of the small ones: a tube with a hand at the end. */
function limb({ from, via, to, hand = '', turn = 0, mirror = false, size = 1 }, colour, width = 9) {
  const mid = via ?? [at(from[0], to[0], 0.5), at(from[1], to[1], 0.5)];
  const dir = (Math.atan2(to[1] - mid[1], to[0] - mid[0]) * 180) / Math.PI + 90;
  return tube(`M${from.join(' ')}Q${mid.join(' ')} ${to.join(' ')}`, colour, width) + put(hand, { x: to[0], y: to[1], turn: dir + turn, flip: mirror, size });
}
const arms = (list, draw) => list.filter(Boolean).map(draw).join('');

/* ---- Bit: its face is a screen ---- */
const B = { shell: '#74c7f7', dark: '#2f86c8', light: '#d3f0ff', screen: '#0d2622', joint: '#4b6b78' };
const G = C.neon;
const px = (d, colour = G, w = 7.5) => line(d, colour, w);
const pills = (h = 17, colour = G) => px(`M-20 ${-h / 2}V${h / 2}M20 ${-h / 2}V${h / 2}`, colour, 11);
export const SCREENS = {
  happy: () => px('M-29 0C-26-13-14-13-11 0M11 0C14-13 26-13 29 0') + px('M-9 12C-5 19 5 19 9 12', G, 6),
  hello: () => pills(18) + px('M-10 13C-5 21 5 21 10 13', G, 6),
  joy: () => px('M-30-1C-27-15-14-15-11-1M11-1C14-15 27-15 30-1') + shape('M-12 8H12C12 20 6 24 0 24C-6 24-12 20-12 8Z', G, off),
  love: () => put(flat(SHAPES.heart, '#ff5d78'), { x: -20, y: -1, size: 1.15 }) + put(flat(SHAPES.heart, '#ff5d78'), { x: 20, y: -1, size: 1.15 }) + px('M-8 15C-4 20 4 20 8 15', '#ff5d78', 6),
  dead: () => px('M-28-12L-13 3M-13-12L-28 3M13-12L28 3M28-12L13 3', '#ff6b6b') + px('M-9 17H9', '#ff6b6b', 6),
  squeeze: () => px('M-28-12L-13-3L-28 6M28-12L13-3L28 6') + px('M-12 17C-8 12-4 12 0 17C4 22 8 22 12 17', G, 6),
  loading: () => pills(12) + line(box(-28, 11, 56, 11, 5), G, 3.5) + px('M-22 16.5H4', G, 6),
  full: () => px('M-30-8L-22 0L-8-14M8-6H30', G, 7) + line(box(-28, 11, 56, 11, 5), G, 3.5) + px('M-22 16.5H22', G, 6),
  missing: () => words('404', { x: 0, y: 12, h: 30, font: 'code', fill: '#ffb03a', bold: 3 }),
  sleep: () => px('M-29-2C-26 6-14 6-11-2M11-2C14 6 26 6 29-2') + oval(0, 16, 4, 5, G),
  angry: () => px('M-30-14L-11-4M30-14L11-4', '#ff8a3a') + px('M-20 2V4M20 2V4', '#ff8a3a', 10) + px('M-14 20L-7 13L0 20L7 13L14 20', '#ff8a3a', 5.5),
  cry: () => px('M-31-9H-10M10-9H31', '#7fd3ff') + px('M-20-6V18M20-6V18', '#7fd3ff', 7) + px('M-7 20C-4 13 4 13 7 20', '#7fd3ff', 5.5),
  sad: () => px('M-30-6L-13-12M30-6L13-12', G, 6) + px('M-20 0V6M20 0V6', G, 10) + px('M-8 21C-4 14 4 14 8 21', G, 6),
  wow: () => px('M-20-4V-4M20-4V-4', G, 19) + oval(0, 16, 6, 7, G),
  wink: () => px('M-20-11V5', G, 11) + px('M11-1C14-12 26-12 29-1') + px('M-9 12C-4 20 5 19 10 11', G, 6),
  smug: () => px('M-30-6H-11M11-6H30', G, 6) + px('M-17 1V4M23 1V4', G, 10) + px('M-6 17C2 19 8 16 12 10', G, 6),
  dizzy: () => px('M-20-4m-9 0a9 9 0 1 1 9 9a5 5 0 1 1 4-8M20-4m-9 0a9 9 0 1 1 9 9a5 5 0 1 1 4-8', '#ffb03a', 5) + px('M-12 18C-8 13-4 13 0 18C4 23 8 23 12 18', '#ffb03a', 5.5),
  yes: () => px('M-20 2L-5 17L22-13', G, 11),
  no: () => px('M-16-16L16 16M16-16L-16 16', '#ff6b6b', 11),
  ask: () => words('?', { x: 0, y: 21, h: 42, font: 'code', fill: '#ffb03a', bold: 5 }),
  spin: () => px('M14-14A20 20 0 1 0 20 4', G, 8) + flat('M20-24L22-6L5-10Z', G),
  flat: () => pills(10) + px('M-9 16H9', G, 6),
  heartbeat: () => px('M-36 2H-18L-10-14L2 18L10-4L15 2H36', G, 6),
  battery: () => line(box(-24, -13, 44, 27, 6), '#ff6b6b', 5) + px('M27-3V4', '#ff6b6b', 6) + px('M-15-4V5', '#ff6b6b', 8),
  code: () => px('M-16-13L-30 0L-16 13M16-13L30 0L16 13M5-15L-5 15', G, 6.5),
  off: () => '',
};
const claw = shape('M-7 2C-16-2-19-12-14-21C-12-25-6-24-6-19C-7-15-6-12-3-11H3C6-12 7-15 6-19C6-24 12-25 14-21C19-12 16-2 7 2Z', B.shell) + flat('M3-5C9-5 13-11 12-19C17-12 14-3 7-1Z', B.dark);
const ball = shape('M-13-9C-13-18-6-23 1-23C9-23 14-17 14-9C14-1 8 4 0 4C-8 4-13-1-13-9Z', B.shell) + flat('M11-15C12-7 6-1-3-1C1 2 10 0 12-7Z', B.dark);
const bitThumb = line('M-6-12V-30', C.ink, 20) + ball + line('M-6-12V-30', B.shell, 10);
const BIT_HANDS = { claw, ball, thumb: bitThumb, none: '' };

/** Bit. 0,0 is the neck; about 210 high with legs. face: see SCREENS; antenna: up, droop, zap. left, right: arms { to, via, hand: claw|ball|thumb } */
export function bitParts({ face: show = 'hello', head = {}, body = true, legs = true, antenna = 'up', left, right, glare = true } = {}) {
  const wires = { up: ['M6-90C6-102 12-106 16-112', 18, -118], droop: ['M6-90C8-112 34-116 42-98', 43, -92], zap: ['M4-90L14-100L2-106L12-116', 14, -122] };
  const [wire, ax, ay] = wires[antenna];
  const bulb = antenna === 'droop' ? '#ff6b6b' : C.neon;
  const place = (art) => put(art, { x: head.x ?? 0, y: head.y ?? 0, turn: head.tilt ?? 0, size: head.size ?? 1 });
  const hold = (a) => limb({ from: [a.to[0] < 0 ? -40 : 40, 20], ...a, hand: BIT_HANDS[a.hand ?? 'claw'] }, B.joint, 10);
  const all = [left, right].filter(Boolean);
  return {
    behind: arms(all.filter((a) => a.behind), hold),
    legs: legs ? tube('M-17 60V80M17 60V80', B.joint, 11) + solid('M-36 92C-36 80-28 76-19 76C-9 76-3 82-3 92ZM36 92C36 80 28 76 19 76C9 76 3 82 3 92Z', B.shell, flat('M-40 87H40V96H-40Z', B.dark)) : '',
    body: body ? solid('M-28-4H28C40-4 45 6 45 18V42C45 56 36 64 24 64H-24C-36 64-45 56-45 42V18C-45 6-40-4-28-4Z', B.shell, flat('M50-6C48 34 20 54-50 52V70H50Z', B.dark) + flat('M-44-6H-30C-37 8-38 20-37 34L-44 36Z', B.light)) + solid(box(-20, 14, 40, 26, 8), B.screen, line('M-12 27H-6L-2 20L4 33L8 27H12', C.neon, 3.5)) : '',
    antenna: place(line(wire, C.ink, 14) + line(wire, B.joint, 5) + dot(ax, ay, 9.5, bulb) + dot(ax - 3, ay - 3, 3, '#fff', off)),
    head: place(
      solid(box(-73, -62, 146, 34, 9), B.joint, flat('M-80-40H80V-20H-80Z', '#2f4a55')) +
      solid(box(-60, -92, 120, 92, 28), B.shell, flat('M70-90C64-30 30-8-70-14V10H70Z', B.dark) + line('M-49-62C-48-76-40-82-28-83', B.light, 8) + line('M-14-83H-8', B.light, 8)) +
      solid(box(-48, -78, 96, 64, 19), B.screen, (glare ? flat('M14-84H40L8-8H-18Z', '#1a3d37') : ''))),
    face: place(put(SCREENS[show](), { x: 0, y: -47 })),
    front: arms(all.filter((a) => !a.behind), hold),
  };
}
export const bit = (o = {}) => put(Object.values(bitParts(o)).join(''), { x: o.x, y: o.y, size: o.size, turn: o.tilt, flip: o.flip });

/* ---- The duck: calm, wise, listens to every bug ---- */
const D = { base: C.yellow, dark: '#f0a01e', light: '#fff2ab', beak: '#ff7f27', beakDark: '#d6530d' };
const DUCK = {
  // eyes, look, beak (smile, open, flat, tight), brows
  calm: ['half', [0.2, 0], 'smile'], wise: ['down', 0, 'smile', 'up'], happy: ['up', 0, 'open'], listening: ['open', [0.6, -0.3], 'smile', 'up'], stern: ['half', [0.4, 0], 'flat', 'flat'], shocked: ['wide', [0, 0], 'open', 'up'],
  asleep: ['down', 0, 'flat'], proud: ['down', 0, 'smile', 'up'], love: ['heart', 0, 'open'], sad: ['wet', [0, 0], 'flat', 'worry'], angry: ['angry', [0, 0], 'flat', 'angry'], sly: ['sly', [0.6, 0.2], 'smile', 'angry'], cool: ['none', 0, 'smile'],
};
const DUCK_BROWS = { up: 'M-26-66C-22-73-13-74-8-70M22-70C27-75 36-74 40-68', flat: 'M-28-62H-6M20-62H42', worry: 'M-28-62C-22-65-14-70-10-73M22-73C28-70 36-65 40-63', angry: 'M-28-70C-22-68-12-63-6-58M20-58C26-63 36-68 42-70' };
const DUCK_BEAKS = {
  smile: () => solid('M-16-20C-14-31 0-34 9-34C20-34 34-30 36-20C38-9 24-4 10-4C-4-4-18-9-16-20Z', D.beak, flat('M-20-16C-6-10 26-10 40-17L38 0H-18Z', D.beakDark) + line('M-6-26C0-29 8-30 14-29', '#ffb985', 4)) + line('M-15-19C-4-12 24-12 35-19', C.ink, 4),
  flat: () => solid('M-15-20C-14-31 0-34 9-34C20-34 33-30 35-20C36-10 24-7 10-7C-4-7-16-10-15-20Z', D.beak, flat('M-20-17H40L38 0H-18Z', D.beakDark) + line('M-6-26C0-29 8-30 14-29', '#ffb985', 4)) + line('M-14-18H34', C.ink, 4),
  open: () => solid('M-13-20C-12-4 0 6 10 6C22 6 32-4 33-20Z', '#7c1b2b', oval(10, 2, 13, 9, '#ff7886')) + solid('M-16-19C-14-31 0-35 9-35C20-35 34-31 36-19C24-13-4-13-16-19Z', D.beak, line('M-6-27C0-30 8-31 14-30', '#ffb985', 4)),
};
/** The rubber duck. 0,0 is its middle; about 150 wide and 160 high. */
export function duckParts({ mood = 'calm', eyes, look, head = {}, wear = '', extra = '' } = {}) {
  const [e, gaze, mouth, brows] = DUCK[mood];
  const kind = eyes ?? e;
  const place = (art) => put(art, { x: head.x ?? 0, y: head.y ?? 0, turn: head.tilt ?? 0 });
  const o = { rx: 11.5, ry: 14, skin: '#ffe27a', look: look ?? (gaze || [0, 0]) };
  return {
    body: solid('M-78 6C-72 10-60 12-48 6C-36-2-30-10-20-16H48C66-4 76 14 74 36C72 62 46 74 6 74C-42 74-68 58-76 34C-79 24-82 12-78 6Z', D.base,
      flat('M84 10C70 48 20 62-84 46V80H84Z', D.dark) + flat('M-74 12C-70 16-62 18-54 16C-62 24-64 32-62 42C-70 34-74 22-74 12Z', D.light)) +
      solid('M-44 28C-40 14-14 10 6 20C16 26 14 40 2 46C-16 54-46 52-44 28Z', D.base, flat('M20 20C18 40-14 48-50 42V60H20Z', D.dark) + line('M-34 28C-30 22-22 20-14 20', D.light, 5)),
    head: place(
      solid('M-44-46C-44-76-20-94 6-94C34-94 58-76 58-46C58-16 34 2 6 2C-22 2-44-16-44-46Z', D.base, flat('M64-60C58-20 20-4-50-20V10H64Z', D.dark) + line('M-32-58C-29-72-18-81-6-83', D.light, 8) + flat('M-4-92C-8-104 4-110 12-104L8-90Z', D.base)) +
      (kind === 'none' ? '' : eye(kind, { ...o, x: -16, y: -46, s: 1 }) + eye(kind, { ...o, x: 30, y: -46, s: -1 })) +
      oval(-32, -26, 8, 5, '#ff9d5c', { ...off, opacity: 0.7 }) + oval(48, -26, 6, 5, '#ff9d5c', { ...off, opacity: 0.7 }) +
      (brows ? line(DUCK_BROWS[brows], C.ink, 5.5) : '') + DUCK_BEAKS[mouth]() + wear),
    extra,
  };
}
export const duck = (o = {}) => put(Object.values(duckParts(o)).join(''), { x: o.x, y: o.y, size: o.size, turn: o.tilt, flip: o.flip });

/* ---- The bug: always where it should not be ---- */
const U = { base: C.purple, dark: C.purpleDark, light: C.purpleLight, skin: '#cdb4ff', skinDark: '#9f7fe8', spot: '#ff86d6', leg: '#6a45c4' };
const BUG_LEGS = { stand: 'M-40 20L-66 14L-74 28M-42 38L-66 42L-70 58M-32 54L-48 66L-46 78M40 20L66 14L74 28M42 38L66 42L70 58M32 54L48 66L46 78', run: 'M-40 20L-68 8L-80 16M-42 38L-68 36L-82 46M-32 54L-52 68L-66 66M40 20L66 26L70 42M42 38L62 48L60 66M32 54L44 70L34 82', wild: 'M-40 20L-62-2L-82-6M-42 38L-72 34L-88 42M-32 54L-52 70L-50 86M40 20L62-2L82-6M42 38L72 34L88 42M32 54L52 70L50 86', up: 'M-40 20L-64 4L-58-16M-42 38L-68 40L-78 28M-32 54L-46 68L-42 80M40 20L64 4L58-16M42 38L68 40L78 28M32 54L46 68L42 80' };
/** The bug. 0,0 is its middle; about 150 wide and 170 high. mood: see THING_MOODS. */
export function bugParts({ mood = 'smug', legs = 'stand', look, head = {}, antennae = 'up', extra = '' } = {}) {
  const feelers = antennae === 'up' ? 'M-16-64C-20-82-34-88-44-84M16-64C20-84 36-90 46-84' : 'M-16-64C-26-78-44-74-50-60M16-64C26-78 44-74 50-60';
  const [l, r] = antennae === 'up' ? [[-45, -84], [47, -84]] : [[-50, -59], [50, -59]];
  const place = (art) => put(art, { x: head.x ?? 0, y: head.y ?? 0, turn: head.tilt ?? 0 });
  return {
    legs: tube(BUG_LEGS[legs], U.leg, 7.5, 4.5),
    body: solid('M0-20C34-20 56 6 56 36C56 66 32 84 0 84C-32 84-56 66-56 36C-56 6-34-20 0-20Z', U.base,
      flat('M62 0C58 50 30 72-60 66V90H62Z', U.dark) + line('M-44 26C-42 14-36 6-28 0', U.light, 7) + oval(-28, 44, 9, 10, U.spot) + oval(28, 44, 9, 10, U.spot) + oval(-14, 68, 6, 5, U.spot) + oval(16, 68, 6, 5, U.spot)) + line('M0 10V84', C.ink, 4.5),
    feelers: place(line(feelers, C.ink, 13) + line(feelers, U.skinDark, 4.5) + dot(...l, 7.5, U.spot) + dot(...r, 7.5, U.spot)),
    head: place(
      solid('M0-72C32-72 50-56 50-32C50-8 30 8 0 8C-30 8-50-8-50-32C-50-56-32-72 0-72Z', U.skin, flat('M56-50C52-12 20-2-54-14V14H56Z', U.skinDark) + line('M-39-42C-36-54-27-60-17-62', '#efe5ff', 6)) +
      face(mood, { y: -38, size: 1.05, skin: '#e3d4ff', look, cheeks: '#ff86d6' }) +
      (['smug', 'happy'].includes(mood) ? shape('M2-19L10-21L8-11Z', '#fff', { 'stroke-width': 3 }) : '')),
    extra,
  };
}
export const bug = (o = {}) => put(Object.values(bugParts(o)).join(''), { x: o.x, y: o.y, size: o.size, turn: o.tilt, flip: o.flip });

/* ---- The goat: very sure of itself ---- */
const T = { base: '#fff4e0', dark: '#e2c8a2', horn: '#a98a68', hornDark: '#735741', inner: '#ffb7a8', muzzle: '#f7d9b8', coat: '#2f63c9', coatDark: '#1c3f8c', coatLight: '#6a97ee' };
const GOAT = { sure: ['half', [0.3, 0], 'smirk'], happy: ['up', 0, 'open'], stern: ['angry', [0.2, 0.2], 'flat'], shocked: ['wide', [0, 0], 'open'], chewing: ['half', [0.6, -0.2], 'chew'], teaching: ['open', [0.6, 0.1], 'open'], calm: ['down', 0, 'smirk'], sad: ['wet', [0, 0], 'flat'], love: ['heart', 0, 'smirk'], cool: ['none', 0, 'smirk'] };
const GOAT_MOUTH = {
  smirk: () => line('M-12-14C-4-7 8-8 15-18M0-25V-14', C.ink, 4.5), flat: () => line('M-12-11H12M0-25V-12', C.ink, 4.5),
  open: () => solid('M-13-15H13C13-2 7 4 0 4C-7 4-13-2-13-15Z', '#7c1b2b', oval(0, 2, 8, 6, '#ff7886')) + line('M0-25V-15', C.ink, 4.5),
  chew: () => line('M-14-12C-6-4 0-14 6-10C12-6 16-10 18-14M0-25V-12', C.ink, 4.5),
};
const sleeve = { base: T.coat, dark: T.coatDark, light: T.coatLight };
/** The goat. 0,0 is the neck; about 230 high. left, right: arms { to, via, hand }, hooves by default. */
export function goatParts({ mood = 'sure', head = {}, body = true, glasses = true, medal = false, look, left, right, wear = '', cloth = sleeve } = {}) {
  const [kind, gaze, mouth] = GOAT[mood];
  const place = (art) => put(art, { x: head.x ?? 0, y: (head.y ?? 0) + 4, turn: head.tilt ?? 0, size: head.size ?? 1.2 });
  const o = { rx: 11.5, ry: 13.5, skin: T.base, look: look ?? (gaze || [0, 0]) };
  const hoof = shape('M-11 3C-14-8-12-18-8-22L-1-17L6-22C11-18 13-8 11 3Z', '#5d4b40') + flat('M4-14L6-18C9-14 10-6 8 1H2Z', '#3e3029');
  const hold = (a) => {
    const f = a.from ?? [a.to[0] < 0 ? -38 : 38, 30];
    const m = a.via ?? [at(f[0], a.to[0], 0.5), at(f[1], a.to[1], 0.5)];
    const dir = (Math.atan2(a.to[1] - m[1], a.to[0] - m[0]) * 180) / Math.PI + 90;
    const d = `M${f.join(' ')}Q${m.join(' ')} ${a.to.join(' ')}`;
    return put(a.hold ?? '', { x: a.to[0], y: a.to[1] }) + put(hoof, { x: a.to[0], y: a.to[1], turn: dir + (a.turn ?? 0), size: 1.1 }) + `<g fill="none">${line(d, C.ink, 33) + line(d, cloth.dark, 23) + line(d, cloth.base, 16, { transform: 'translate(-3 -3)' })}</g>`;
  };
  const all = [left, right].filter(Boolean);
  const horns = 'M-16-88C-22-112-42-124-58-116C-48-114-42-104-42-94C-40-84-30-78-24-78ZM16-88C22-112 42-124 58-116C48-114 42-104 42-94C40-84 30-78 24-78Z';
  return {
    behind: arms(all.filter((a) => a.behind), hold),
    body: body ? solid('M-26 0C-46 8-56 24-57 46L-60 80C-60 90-54 94-44 94H44C54 94 60 90 60 80L57 46C56 24 46 8 26 0Z', cloth.base, flat('M70 0C54 50 40 78-70 82V100H74Z', cloth.dark) + line('M-49 44C-47 32-43 24-36 18', cloth.light, 6)) + solid('M-24-8C-28 4-26 14-22 18C-8 26 10 26 24 18C28 12 28 2 24-8Z', cloth.light, flat('M-30 10C-10 20 14 20 30 8V30H-30Z', cloth.base)) + (medal ? line('M-20 16L0 52L20 16', C.red, 9) + dot(0, 62, 17, C.yellow) + line('M0 52L3 59L11 60L5 65L7 73L0 69L-7 73L-5 65L-11 60L-3 59Z', C.yellowDark, 3) : '') : '',
    head: place(
      solid(horns, T.horn, line('M-50-112L-38-108M-42-102L-32-97M50-112L38-108M42-102L32-97', T.hornDark, 4.5) + flat('M60-120C46-112 44-92 46-82L30-70L36-90C40-104 48-112 60-120Z', T.hornDark)) +
      solid('M-30-70C-48-82-72-80-84-66C-76-52-52-46-32-54ZM30-70C48-82 72-80 84-66C76-52 52-46 32-54Z', T.base, flat('M-36-62C-50-70-64-70-74-65C-64-56-48-54-36-58ZM36-62C50-70 64-70 74-65C64-56 48-54 36-58Z', T.inner)) +
      solid('M-10 0C-12 14-8 26 2 34C10 26 14 14 11 0Z', T.base, flat('M2 0L14 0C14 16 10 28 2 36Z', T.dark)) +
      solid('M0-98C24-98 38-86 38-66C38-48 34-34 30-22C26-4 14 6 0 6C-14 6-26-4-30-22C-34-34-38-48-38-66C-38-86-24-98 0-98Z', T.base, flat('M44-90C40-30 20-6-20 8L44 14Z', T.dark) + oval(0, -13, 27, 21, T.muzzle) + oval(-8, -27, 3.4, 2.6, C.ink) + oval(8, -27, 3.4, 2.6, C.ink)) +
      solid('M-18-92C-22-104-8-112 0-106C8-112 22-104 18-92C14-80 6-86 2-78C-4-86-14-80-18-92Z', T.base, flat('M4-104C16-108 22-100 18-92C14-82 8-86 4-80Z', T.dark)) +
      (kind === 'none' ? '' : eye(kind, { ...o, x: -17, y: -57, s: 1 }) + eye(kind, { ...o, x: 17, y: -57, s: -1 })) +
      (glasses ? line('M-34-57a17 17 0 1 0 34 0a17 17 0 1 0-34 0M0-57a17 17 0 1 0 34 0a17 17 0 1 0-34 0', C.ink, 5.5) : '') + GOAT_MOUTH[mouth]() + wear),
    front: arms(all.filter((a) => !a.behind), hold),
  };
}
export const goat = (o = {}) => put(Object.values(goatParts(o)).join(''), { x: o.x, y: o.y, size: o.size, turn: o.tilt, flip: o.flip });

/* ---- The hood: nobody knows who it is. It is friendly. ---- */
const H = { base: '#34488a', dark: '#1e2a58', light: '#6780cf', void: '#0a1226', glove: '#1b2347', gloveLight: '#3a4a86' };
const EYES = {
  open: 'M-19-12V2M19-12V2', happy: 'M-29 0C-25-13-13-13-9 0M9 0C13-13 25-13 29 0', sly: 'M-28-10L-11-2M28-10L11-2', wide: 'M-19-5V-4M19-5V-4', sad: 'M-28-1L-12-9M28-1L12-9', wink: 'M-19-12V2M9-1C13-12 25-12 29-1', closed: 'M-29-6C-25 5-13 5-9-6M9-6C13 5 25 5 29-6', squeeze: 'M-28-12L-13-4L-28 4M28-12L13-4L28 4',
};
const WIDTH = { open: 12, wide: 20 };
/** The hood. 0,0 is the neck; about 220 high. eyes: see EYES, or heart. left, right: arms { to, via, hand: mitt|point|open|thumb } */
export function hoodParts({ eyes = 'open', look = [0, 0], colour = C.neon, head = {}, body = true, left, right, mark = '', tip = 1 } = {}) {
  const place = (art) => put(art, { x: head.x ?? 0, y: head.y ?? 0, turn: head.tilt ?? 0 });
  const GLOVES = {
    mitt: shape('M-13 3C-20-9-18-25-8-30C0-34 12-32 15-21C18-11 15 0 10 5Z', H.glove) + line('M-10-15C-9-20-6-23-2-24', H.gloveLight, 4.5),
    point: line('M-4-18V-44', C.ink, 21) + shape('M-13 3C-20-9-18-25-8-28C0-32 12-30 15-21C18-11 15 0 10 5Z', H.glove) + line('M-4-16V-44', H.glove, 11) + line('M-5-28V-42', H.gloveLight, 4),
    open: line('M-1-8V-13', C.ink, 35) + line('M-8-14L-16-37M0-16L1-43M8-14L18-36M-8-6L-24-17', C.ink, 21) + line('M-1-8V-13', H.glove, 25) + line('M-8-14L-16-37M0-16L1-43M8-14L18-36M-8-6L-24-17', H.glove, 11) + line('M-9-20L-15-36M-1-22L0-40M7-20L15-34', H.gloveLight, 3.5),
    thumb: line('M-8-16C-11-26-10-34-6-41', C.ink, 22) + shape('M-16 3C-21-8-19-22-9-24H12C20-24 22-15 18-11C23-7 21 1 16 2C17 8 12 11 8 11H-6C-12 11-14 8-16 3Z', H.glove) + line('M-8-14C-11-26-10-34-6-41', H.glove, 12) + line('M4-12H18M4 1H16', H.gloveLight, 3.5),
  };
  const hold = (a) => {
    const f = a.from ?? [a.to[0] < 0 ? -40 : 40, 32];
    const m = a.via ?? [at(f[0], a.to[0], 0.5), at(f[1], a.to[1], 0.5)];
    const dir = (Math.atan2(a.to[1] - m[1], a.to[0] - m[0]) * 180) / Math.PI + 90;
    const d = `M${f.join(' ')}Q${m.join(' ')} ${a.to.join(' ')}`;
    return put(GLOVES[a.hand ?? 'mitt'], { x: a.to[0], y: a.to[1], turn: dir + (a.turn ?? 0), flip: a.mirror, size: a.size ?? 1.05 }) + `<g fill="none">${line(d, C.ink, 38) + line(d, H.dark, 28) + line(d, H.base, 20, { transform: 'translate(-3 -3)' })}</g>`;
  };
  const all = [left, right].filter(Boolean);
  const [lx, ly] = [look[0] * 9, look[1] * 9];
  const glow = eyes === 'heart'
    ? put(flat(SHAPES.heart, colour), { x: -19, y: -4, size: 1.2 }) + put(flat(SHAPES.heart, colour), { x: 19, y: -4, size: 1.2 })
    : line(EYES[eyes], colour, (WIDTH[eyes] ?? 8.5) + 9, { opacity: 0.25 }) + line(EYES[eyes], colour, WIDTH[eyes] ?? 8.5) + (WIDTH[eyes] ? dot(-17, -11, 2.6, '#fff', off) + dot(21, -11, 2.6, '#fff', off) : '');
  return {
    behind: arms(all.filter((a) => a.behind), hold),
    body: body ? solid('M-30-4C-52 6-62 30-64 60L-66 84C-64 96-50 98-42 90C-32 98-20 98-12 90C-4 98 8 98 16 90C24 98 38 98 46 90C54 98 66 94 66 82L63 58C60 28 50 6 30-4Z', H.base, flat('M72-6C58 44 40 72-72 70V104H74Z', H.dark) + line('M-54 58C-52 38-46 24-38 16', H.light, 6)) + line('M-14 12C-13 24-18 32-16 44M14 12C16 24 12 34 16 46', H.light, 5) + mark : '',
    head: place(
      solid(`M${6 * tip}-122C40-112 66-80 68-40C69-12 58 8 40 16H-40C-58 8-69-12-68-40C-66-84-34-110 ${6 * tip}-122Z`, H.base, flat('M78-90C74-20 40 6-70 8V30H80Z', H.dark) + line('M-55-46C-52-70-40-86-24-97', H.light, 7)) +
      solid('M2-92C30-88 48-64 48-36C48-8 28 10 0 10C-28 10-48-8-48-36C-48-64-26-88 2-92Z', H.void, line('M46-52C52-26 40 8 0 8', C.neon, 7, { opacity: 0.55 }))),
    eyes: place(put(glow, { x: lx, y: -40 + ly })),
    front: arms(all.filter((a) => !a.behind), hold),
  };
}
export const hood = (o = {}) => put(Object.values(hoodParts(o)).join(''), { x: o.x, y: o.y, size: o.size, turn: o.tilt, flip: o.flip });
