// The crane: a grey crowned crane in a dark hoodie. The mascot.
// Its own space: 0,0 is the neck. The head is about 120 wide above it, the body about 90 high below it.
import { C, dot, flat, line, oval, off, put, shape, solid, tube, words } from './draw.mjs';
import { eye } from './face.mjs';

const F = { slate: '#26383f', slateDark: '#15252b', slateLight: '#4d6872', shade: '#cfdfe4', grey: '#b4c4cc', greyDark: '#8799a4', beak: '#8b9da6', beakDark: '#63767f', beakLight: '#c9d6db', mouth: '#7c1b2b', tongue: '#ff7886' };
const CLOTH = { base: '#23504a', dark: '#14342f', light: '#3d7a6d' };

/* ---- The crown shows the feeling too. Each feather: [angle, length, bend]. ---- */
const CROWNS = {
  up: [[-78, 44], [-57, 55], [-37, 62], [-17, 66], [3, 65], [23, 60], [43, 51], [62, 40]],
  wide: [[-96, 50], [-72, 62], [-48, 70], [-25, 75], [0, 76], [24, 72], [47, 64], [70, 52]],
  droop: [[-104, 46, -22], [-82, 52, -24], [-55, 52, -20], [-24, 46, -12], [22, 46, 12], [50, 52, 20], [76, 50, 24]],
  messy: [[-98, 40, 10], [-74, 56, -14], [-50, 46, 14], [-34, 64, -8], [-4, 50, 14], [10, 66, -10], [40, 46, -14], [54, 58, 12], [80, 36, 8]],
  back: [[-104, 46, -8], [-92, 56, -10], [-78, 64, -10], [-63, 66, -10], [-47, 62, -8], [-31, 54, -6], [-15, 44, -4]],
  few: [[-52, 50, -14], [-8, 62, 8], [48, 44, 14]],
};
const feather = ([a, l, b = 0], w = 14) => {
  const rad = (a * Math.PI) / 180;
  const at = (x, y) => `${Math.round(x * Math.cos(rad) - y * Math.sin(rad))} ${Math.round(x * Math.sin(rad) + y * Math.cos(rad))}`;
  return {
    full: `M${at(-3, 8)}C${at(-5, -l * 0.3)} ${at(-w * 0.64 + b * 0.5, -l * 0.6)} ${at(-w * 0.52 + b, -l * 0.86)}C${at(-w * 0.34 + b, -l * 1.05)} ${at(w * 0.34 + b, -l * 1.05)} ${at(w * 0.52 + b, -l * 0.86)}C${at(w * 0.64 + b * 0.5, -l * 0.6)} ${at(5, -l * 0.3)} ${at(3, 8)}Z`,
    half: `M${at(0, 8)}Q${at(b * 0.4, -l * 0.5)} ${at(b + 0.5, -l + 3)}Q${at(w * 0.6 + b, -l * 0.86)} ${at(w * 0.3 + b * 0.8, -l * 0.62)}Z`,
  };
};
export function crown(kind = 'up', { colours = [C.yellow, C.yellowDark], length = 1 } = {}) {
  const f = CROWNS[kind].map(([a, l, b]) => feather([a, l * length, b]));
  return put(shape(f.map((v) => v.full).join(''), colours[0]) + flat(f.map((v) => v.half).join(''), colours[1]), { x: -4, y: -36 });
}

/* ---- Beak. The corner of the mouth is the hinge. ---- */
const HINGE = [-7, 31];
const turnBy = (deg, [x, y]) => {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [x - HINGE[0], y - HINGE[1]];
  return [HINGE[0] + dx * Math.cos(a) - dy * Math.sin(a), HINGE[1] + dx * Math.sin(a) + dy * Math.cos(a)].map((v) => Math.round(v * 10) / 10);
};
// how: [upper up, lower down, corner of the mouth (up = smile, down = frown), what is inside]
const BEAKS = {
  smile: [0, 0, 'up'], calm: [0, 0, ''], frown: [2, 0, 'down'], wavy: [0, 0, 'wave'], smirk: [-3, 0, 'smirk'],
  talk: [-5, 15, 'up', 'tongue'], open: [-8, 27, 'up', 'tongue'], laugh: [-13, 40, 'up', 'tongue'],
  gasp: [-7, 32, '', 'tongue'], shout: [-13, 40, 'down', 'tongue'], cry: [-6, 29, 'down', 'tongue'], grit: [-4, 13, 'down', 'teeth'], grin: [-5, 16, 'up', 'teeth'],
  tongue: [-3, 16, 'down', 'out'],
};
export function beak(kind = 'smile') {
  const [up, down, corner, inside] = BEAKS[kind];
  const upper = solid('M-11 26C-8 13 5 8 18 11C36 15 53 25 62 39C46 42 20 45 0 39C-8 37-12 32-11 26Z', F.beak,
    flat('M-14 31C8 38 38 37 66 38L60 54L-14 54Z', F.beakDark) + line('M0 20C8 15 21 16 33 23', F.beakLight, 5) + oval(16, 25, 3.4, 2, C.ink, { transform: 'rotate(16 16 25)' }));
  const lower = shape('M-7 31C8 38 32 41 53 40C45 52 24 58 7 52C-2 49-8 41-7 31Z', F.beakDark);
  let art = '';
  if (inside) {
    const [ut, lt, lm] = [turnBy(up, [50, 38]), turnBy(down, [48, 42]), turnBy(down, [20, 42])];
    const hole = `M${HINGE.join(' ')}L${ut.join(' ')}L${lt.join(' ')}L${lm.join(' ')}Z`;
    art += put(lower, { x: 0, y: 0, more: down ? ` transform="rotate(${down} ${HINGE.join(' ')})"` : '' });
    if (inside === 'teeth') {
      const cuts = [0.3, 0.52, 0.74].map((t) => {
        const a = [HINGE[0] + (ut[0] - HINGE[0]) * t, HINGE[1] + (ut[1] - HINGE[1]) * t];
        const b = [HINGE[0] + (lt[0] - HINGE[0]) * t, HINGE[1] + (lt[1] - HINGE[1]) * t];
        return `M${a.map(Math.round).join(' ')}L${b.map(Math.round).join(' ')}`;
      });
      art += shape(hole, '#fff') + line(cuts.join(''), C.ink, 3);
    } else {
      art += solid(hole, F.mouth, put(oval(6, 0, 22, 9, F.tongue), { x: turnBy(down, [12, 38])[0], y: turnBy(down, [12, 38])[1], turn: down }));
      if (inside === 'out') art += solid('M8 40C16 38 26 40 32 44C36 58 34 72 26 74C16 76 10 62 8 40Z', F.tongue, flat('M22 40L34 40L34 80L24 76C30 66 28 52 22 40Z', '#e2566a')) + line('M20 46C22 53 23 58 23 62', '#c23a50', 3);
    }
  }
  art += up ? `<g transform="rotate(${up} ${HINGE.join(' ')})">${upper}</g>` : upper;
  if (!inside && corner !== 'wave') art += line('M-8 35C6 41 34 42 55 40', C.ink, 4);
  if (corner === 'wave') art += line('M-10 37C-4 31 2 32 7 37C12 42 18 42 23 37C28 32 34 33 39 38C43 42 48 42 54 40', C.ink, 4.5);
  if (corner === 'up') art += line('M-8 32C-14 30-18 26-20 20', C.ink, 5);
  if (corner === 'smirk') art += line('M-8 33C-17 32-23 26-25 17M-30 18C-27 14-23 14-20 17', C.ink, 4.5);
  if (corner === 'down') art += line('M-7 33C-13 34-17 38-18 44', C.ink, 5);
  return art;
}

/* ---- Brows: gold, like the crown. Points for the left one; the right one is its mirror. ---- */
const BROWS = {
  none: '', calm: 'M-13 0C-8-5 6-6 12-2', up: 'M-13-6C-7-13 6-14 12-9', worry: 'M-14 2C-8-2 4-9 11-12', sad: 'M-14 5C-6 1 5-7 10-12', angry: 'M-14-10C-5-7 6-1 12 5', rage: 'M-15-12C-6-8 6 2 13 9', flat: 'M-14-2L12-1',
};
const browAt = (kind, x, y, s) => {
  if (!BROWS[kind]) return '';
  const n = BROWS[kind].match(/-?\d+/g).map((v, i) => (i % 2 ? Number(v) + y : Number(v) * s + x));
  return n.length > 4 ? `M${n[0]} ${n[1]}C${n.slice(2).join(' ')}` : `M${n[0]} ${n[1]}L${n[2]} ${n[3]}`;
};
const browPair = (left, right) => {
  const d = browAt(left, -27, -31, 1) + browAt(right, 39, -31, -0.92);
  return d ? tube(d, C.yellow, 7, 4) : '';
};

/* ---- Feelings: eyes, brows, beak, crown and what else belongs to them. ---- */
export const MOODS = {
  calm: { eyes: 'open', brows: 'calm', beak: 'smile', crown: 'up' },
  happy: { eyes: 'up', brows: 'up', beak: 'open', crown: 'up' },
  excited: { eyes: 'star', brows: 'up', beak: 'laugh', crown: 'wide' },
  laughing: { eyes: 'squeeze', brows: 'worry', beak: 'laugh', crown: 'wide', fx: ['laughTears'] },
  proud: { eyes: 'down', brows: 'up', beak: 'smirk', crown: 'wide' },
  love: { eyes: 'heart', brows: 'up', beak: 'open', crown: 'wide', fx: ['blush'] },
  cool: { eyes: 'none', brows: 'none', beak: 'smirk', crown: 'up', wear: ['shades'] },
  wink: { eyes: ['open', 'up'], brows: ['up', 'calm'], beak: 'talk', crown: 'up' },
  thinking: { eyes: 'open', look: [0.5, -0.9], brows: ['calm', 'up'], beak: 'calm', crown: 'up' },
  confused: { eyes: ['wide', 'half'], brows: ['up', 'worry'], beak: 'wavy', crown: 'messy' },
  nervous: { eyes: 'open', look: [-1, 0.1], brows: 'sad', beak: 'grin', crown: 'droop', fx: ['sweat'] },
  scared: { eyes: 'wide', brows: 'sad', beak: 'grit', crown: 'wide', fx: ['chill', 'sweat'] },
  shocked: { eyes: 'wide', brows: 'up', beak: 'gasp', crown: 'wide', fx: ['chill'] },
  crying: { eyes: 'squeeze', brows: 'sad', beak: 'shout', crown: 'droop', fx: ['tears'] },
  sad: { eyes: 'wet', brows: 'sad', beak: 'frown', crown: 'droop', fx: ['tear'] },
  furious: { eyes: 'angry', brows: 'rage', beak: 'shout', crown: 'wide', fx: ['heat'] },
  frustrated: { eyes: 'squeeze', brows: 'rage', beak: 'grit', crown: 'messy', fx: ['heat'] },
  annoyed: { eyes: 'half', brows: 'flat', beak: 'frown', crown: 'up' },
  exhausted: { eyes: 'tired', brows: 'sad', beak: 'tongue', crown: 'messy', fx: ['bags'] },
  tired: { eyes: 'tired', brows: 'worry', beak: 'frown', crown: 'droop', fx: ['bags'] },
  asleep: { eyes: 'down', brows: 'none', beak: 'calm', crown: 'droop', fx: ['drool'] },
  sick: { eyes: 'spiral', brows: 'sad', beak: 'wavy', crown: 'droop', fx: ['green'] },
  blown: { eyes: 'wide', brows: 'none', beak: 'gasp', crown: 'wide' },
  praying: { eyes: 'squeeze', brows: 'sad', beak: 'grit', crown: 'up', fx: ['sweat'] },
  hopeful: { eyes: 'wet', brows: 'worry', beak: 'smile', crown: 'up' },
  evil: { eyes: 'sly', look: [0.4, 0.2], brows: 'angry', beak: 'grin', crown: 'up' },
  facepalm: { eyes: 'down', brows: 'worry', beak: 'frown', crown: 'droop' },
  focused: { eyes: 'angry', look: [0.3, 0.3], brows: 'angry', beak: 'calm', crown: 'up' },
  suspicious: { eyes: 'half', look: [0.7, 0], brows: ['flat', 'up'], beak: 'frown', crown: 'up' },
  dead: { eyes: 'cross', brows: 'none', beak: 'tongue', crown: 'messy' },
};

const HEAD = 'M-55 0C-57-34-34-55 2-55C38-55 58-34 58 0C61 6 66 16 63 30C58 48 32 55 3 55C-28 55-55 48-61 30C-65 16-59 6-55 0Z';
const drop = 'M0-12C6-3 9 1 9 6C9 12 5 15 0 15C-5 15-9 12-9 6C-9 1-6-3 0-12Z';

const FX = {
  // under the face
  blush: oval(-36, 27, 11, 6, C.pink, { ...off, opacity: 0.75 }),
  green: flat('M-70 10C-40 24 30-6 70 8V60H-70Z', '#8fd694', { opacity: 0.85 }) + line('M-40 26L-36 34M-32 25L-28 33', '#4b9d5c', 4),
  heat: flat('M-70-60H70V8C40-12-30-14-70 14Z', '#ff8b7a', { opacity: 0.8 }),
  chill: flat('M-70-60H70V-6C40 8-30-10-70 4Z', '#a9d3f2', { opacity: 0.9 }),
  bags: line('M-33 27C-28 31-18 31-13 27M27 25C31 28 39 28 43 24', '#9b87b5', 4.5),
};
const FX_OVER = {
  sweat: () => put(solid(drop, '#7fd3ff', flat('M-4 4C-4 8-2 10 0 11', '#fff') + oval(-3, 4, 2.4, 4, '#fff')), { x: -58, y: -22, turn: 14, size: 1.05 }),
  tear: () => put(solid(drop, '#7fd3ff', oval(-3, 5, 2.4, 4, '#fff')), { x: -30, y: 34, size: 0.9 }),
  laughTears: () => put(solid(drop, '#7fd3ff', oval(-3, 5, 2.4, 4, '#fff')), { x: -53, y: 12, turn: 58, size: 1.15 }) + put(solid(drop, '#7fd3ff', oval(-3, 5, 2.4, 4, '#fff')), { x: 66, y: 6, turn: -58, size: 1 }),
  tears: () => solid('M-36 9C-44 26-60 36-58 58L-32 60C-30 40-14 24-12 12Z', '#7fd3ff', line('M-26 16C-32 30-44 38-46 58', '#d9f3ff', 5)) + solid('M28 8C36 18 60 30 62 52L78 48C80 26 58 14 48 6Z', '#7fd3ff', line('M40 10C50 20 68 28 71 48', '#d9f3ff', 5)),
  drool: () => solid('M50 42C56 42 60 46 60 54C60 60 56 63 53 63C49 63 47 59 48 54Z', '#a9e2ff', ''),
};

const WEAR = {
  shades: () => solid('M-46-14C-30-18-8-18 6-10C20-18 38-18 56-12C58 2 52 20 38 20C24 20 16 12 12 0C8-2 4-2 1 0C-3 14-12 22-26 22C-42 22-48 4-46-14Z', '#14221f', flat('M-36-10L-22-11L-36 14C-41 8-42-2-41-10Z', '#3f6b62') + flat('M24-11L36-11L24 12C19 6 19-2 19-8Z', '#3f6b62') + flat('M-17-11L-12-11L-26 16L-31 16Z', '#3f6b62') + flat('M41-11L45-11L34 14L30 13Z', '#3f6b62')) + line('M-46-8L-56-12', C.ink, 7),
  glasses: () => line('M-40 4a18 18 0 1 0 36 0a18 18 0 1 0-36 0M18 3a17 17 0 1 0 34 0a17 17 0 1 0-34 0M-4 0C2-6 12-6 18-1M-40 0L-56-6', C.ink, 6),
  band: () => solid('M-57-22C-30-36 30-38 59-22L59-6C30-22-30-22-57-4Z', C.red, flat('M-60-12C-30-26 30-28 62-12L62 0L-60 0Z', C.redDark)),
  phones: () => line('M-58 4C-66-72 66-74 61 4', C.ink, 17) + line('M-58 4C-66-72 66-74 61 4', '#31474d', 8) + solid('M-74-8C-74-18-52-20-52-8V24C-52 34-74 34-74 24Z', C.neon, flat('M-62-20H-50V40H-62Z', C.neonDark)) + solid('M55-8C55-18 73-18 73-8V20C73 30 55 30 55 20Z', C.neon, flat('M64-20H76V40H64Z', C.neonDark)),
};

/** The head alone, 0,0 is its middle. Parts in drawing order, so that moving pictures can move each one. */
export function headParts({ mood = 'calm', eyes, look, brows, beak: mouth, crown: hair, fx, wear, feathers } = {}) {
  const m = { look: [0.25, 0.1], fx: [], wear: [], ...MOODS[mood], ...clean({ eyes, look, brows, beak: mouth, crown: hair, fx, wear }) };
  const [e1, e2] = [m.eyes].flat().length > 1 ? m.eyes : [m.eyes, m.eyes];
  const [b1, b2] = [m.brows].flat().length > 1 ? m.brows : [m.brows, m.brows];
  const under = m.fx.map((f) => FX[f] ?? '').join('');
  const skull = solid(HEAD, C.paper,
    flat('M70-14C66 22 40 43 0 45C-30 46-50 41-66 28L-70 70H80Z', F.shade) + under +
    flat('M-35-32C-34-68 44-72 47-34C47-19 25-17 16 2C12 11 8 11 4 2C-5-16-34-17-35-32Z', F.slate) +
    flat('M4-60C46-70 52-40 46-29C39-17 23-14 16 2C13 9 9 10 6 6C11-16 34-22 31-41C29-53 16-57 4-60Z', F.slateDark) +
    line('M-22-34C-20-45-10-49-1-49', F.slateLight, 5.5) +
    oval(-47, 24, 11, 7, C.red, { transform: 'rotate(-28 -47 24)' }) + oval(59, 20, 7, 6, C.red, { transform: 'rotate(28 59 20)' }));
  const skin = m.fx.includes('chill') ? '#bfe0f5' : m.fx.includes('heat') ? '#ffb1a5' : '#e3ecef';
  return {
    crown: m.crown === 'none' ? '' : crown(m.crown, feathers),
    skull,
    eyes: e1 === 'none' ? '' : eye(e1, { x: -25, y: 1, rx: 18, ry: 22, s: 1, look: m.look, skin }) + eye(e2, { x: 36, y: 0, rx: 16, ry: 21, s: -1, look: m.look, skin }),
    brows: browPair(b1, b2),
    beak: beak(m.beak),
    over: m.fx.map((f) => FX_OVER[f]?.() ?? '').join('') + m.wear.map((w) => WEAR[w]()).join(''),
  };
}

/* ---- Hands: feather fingers. 0,0 is the wrist, they point up. ---- */
const fingers = (palm, list, w = 11.5) =>
  line(palm, C.ink, 35) + line(list, C.ink, w + 10) + line(palm, F.greyDark, 25) + line(list, F.grey, w) + line(palm, F.grey, 19, { transform: 'translate(-2 -2.5)' });
const FIST = 'M-14 3C-21-5-22-18-17-23C-15-31-6-32-2-28C2-33 11-32 13-27C20-28 23-20 20-14C22-6 17 3 10 5Z';
const HANDS = {
  open: () => fingers('M-1-9L1-14', 'M-8-14L-17-37M0-16L1-43M8-14L19-36M-8-6L-25-17'),
  wave: () => fingers('M-1-9L1-14', 'M-7-14L-13-39M1-16L5-43M9-13L23-33M-8-6L-26-14'),
  flat: () => fingers('M0-8L0-14', 'M-8-14L-9-29M0-16L0-32M8-14L9-29', 11),
  fist: () => solid(FIST, F.grey, flat('M22-20C10-4-4 0-18-2L-10 10H22Z', F.greyDark)) + line('M-3-27C-4-23-4-20-3-17M12-26C11-22 11-20 12-17M-17-10C-9-13-2-10 1-4', C.ink, 4),
  thumb: () => line('M-9-16C-12-26-11-34-6-42', C.ink, 23) + solid('M-17 3C-22-8-20-22-9-24H13C21-24 23-15 19-11C24-7 22 1 17 2C18 8 13 11 8 11H-6C-12 11-15 8-17 3Z', F.grey, flat('M26-14C16-2 2 6-16 4L-6 16H26Z', F.greyDark)) + line('M-9-14C-12-26-11-34-6-42', F.grey, 13) + line('M4-12H19M4 1H17', C.ink, 4),
  point: () => line('M-5-18L-7-46', C.ink, 21) + solid(FIST, F.grey, flat('M22-20C10-4-4 0-18-2L-10 10H22Z', F.greyDark)) + line('M-5-16L-7-46', F.grey, 11) + line('M12-26C11-22 11-20 12-17M-17-9C-9-12-2-10 1-4', C.ink, 4),
  grip: () => solid('M-17 0C-21-12-18-24-8-25H10C20-24 21-12 17 0C14 8-13 8-17 0Z', F.grey, flat('M22-14C12 0-4 4-18 2L-10 12H22Z', F.greyDark)) + line('M-6-24L-6-10M3-25L3-10M11-23L11-10', C.ink, 4),
  mitt: () => solid('M-14 2C-20-10-19-26-8-31C0-35 12-33 16-22C19-12 16 0 11 4Z', F.grey, flat('M22-24C14-6-2 0-18-2L-10 10H22Z', F.greyDark)),
  peace: () => fingers('M0-8L1-13', 'M-6-14L-13-40M5-14L14-39', 12) + line('M-10-9C-4-2 6-3 10-8', C.ink, 4),
  none: () => '',
};
export const hand = (kind, o = {}) => put(HANDS[kind](), o);

/**
 * An arm. from: shoulder, via: where the elbow pulls, to: wrist. hand: see HANDS; turn: turns the hand; mirror: thumb on the other side.
 */
export function arm({ from, via, to, hand: kind = 'mitt', turn = 0, mirror = false, size = 1.15, sleeve = CLOTH } = {}) {
  const mid = via ?? [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const dir = (Math.atan2(to[1] - mid[1], to[0] - mid[0]) * 180) / Math.PI + 90;
  const on = (t) => [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * mid[k] + t * t * to[k]);
  const n = (p) => p.map((v) => Math.round(v * 10) / 10).join(' ');
  const d = `M${n(from)}Q${n(mid)} ${n(to)}`;
  const cuff = `M${n(on(0.88))}L${n(to)}`;
  return (
    hand(kind, { x: to[0], y: to[1], turn: dir + turn, flip: mirror, size }) +
    `<g fill="none">${line(d, C.ink, 36) + line(d, sleeve.dark, 26) + line(d, sleeve.base, 18, { transform: 'translate(-3 -3)' })}<g stroke-linecap="butt">${line(cuff, C.ink, 38) + line(cuff, sleeve.light, 28)}</g></g>`
  );
}

/** One plain hand, and the end of an arm that comes from below to hold something: [shoulder x, y, elbow x, y, wrist x, y, turn of the hand]. */
export const MITT = shape('M-13 4C-20-10-18-26-8-30C2-34 13-31 16-21C19-11 15 0 10 5Z', F.grey) + flat('M12-22C10-8-2 0-14 0L-10 4H9C13 0 17-10 12-22Z', F.greyDark);
export const holding = (list) =>
  list.map(([x1, y1, x2, y2, x3, y3, turn]) => {
    const d = `M${x1} ${y1}Q${x2} ${y2} ${x3} ${y3}`;
    return put(MITT, { x: x3, y: y3, turn, flip: x1 > x3, size: 1.1 }) + `<g fill="none">${line(d, C.ink, 34) + line(d, CLOTH.dark, 24) + line(d, CLOTH.base, 17, { transform: 'translate(-3 -3)' })}</g>`;
  }).join('');

/* ---- Hoodie ---- */
const cords = line('M-15 21C-14 31-19 37-17 46M15 21C16 31 12 39 17 48', C.neon, 5) + line('M-17 45L-16 51M17 47L18 53', C.neonLight, 8);
export const PRINTS = {
  prompt: line('M-14 63L-5 71L-14 79M2 81H15', C.neon, 5),
  braces: line('M-9 56C-16 56-10 66-17 66C-10 66-16 76-9 76M9 56C16 56 10 66 17 66C10 66 16 76 9 76', C.neon, 5),
  none: '',
};
const TORSO = {
  bust: 'M-28 2C-48 7-59 24-60 48L-62 78C-62 90-56 95-45 95H47C58 95 64 90 63 78L60 48C58 24 48 7 28 2Z',
  small: 'M-26 2C-42 6-48 20-49 38L-50 60C-50 69-44 72-36 72H37C46 72 51 68 51 60L49 38C48 20 42 6 26 2Z',
};
function torso(kind, print, cloth) {
  const h = kind === 'bust' ? 95 : 72;
  return (
    solid('M-44 18C-64 6-60-22-38-24H40C62-22 66 6 46 18C30 30-28 30-44 18Z', cloth.base, flat('M-32 14C-44 4-40-10-26-12H28C44-10 46 4 34 14C20 24-18 24-32 14Z', cloth.dark) + flat('M66-24C64 0 54 16 34 24L70 30Z', cloth.dark)) +
    solid(TORSO[kind], cloth.base,
      flat(`M70 0C52 50 40 ${h - 16}-70 ${h - 12}V${h + 8}H74Z`, cloth.dark) + flat('M-60 50C-58 26-50 14-36 8L-40 18C-48 26-52 38-53 52Z', cloth.light) +
      line(`M-60 ${h - 9}H62`, cloth.light, 4)) +
    line('M-36 9C-22 27 24 27 37 9', C.ink, 5) + (kind === 'bust' ? cords : put(cords, { y: 0, size: 0.8 })) + (kind === 'bust' ? PRINTS[print] : put(PRINTS[print], { y: -4, size: 0.85 }))
  );
}

/* ---- Legs with trainers, for standing, sitting and jumping. ---- */
const shoe = 'M-9-6C-10-14 6-16 9-8C12-4 22-4 25 3C26 8 24 9 20 9H-6C-11 9-11 2-9-6Z';
export const leg = (points, turn = 0, mirror = false) => {
  const d = `M${points.map((p) => p.join(' ')).join('L')}`;
  const [x, y] = points.at(-1);
  return line(d, C.ink, 17) + line(d, '#4d6872', 8) + put(solid(shoe, C.neon, flat('M-14 3H30V12H-14Z', '#fff') + flat('M-14-16H-2L-4 3H-14Z', C.neonDark)) + line('M4-9L1-4', C.ink, 3), { x, y, turn, flip: mirror });
};
const LEGS = {
  stand: () => leg([[-18, 66], [-20, 104]], 0, true) + leg([[18, 66], [20, 104]]),
  sit: () => leg([[-26, 64], [-56, 84]], -14, true) + leg([[26, 64], [56, 84]], 14),
  jump: () => leg([[-18, 66], [-34, 82], [-20, 98]], 24, true) + leg([[18, 66], [38, 80], [32, 100]], 34),
  run: () => leg([[-10, 66], [-34, 80], [-56, 72]], 74) + leg([[14, 66], [36, 80], [42, 104]], -16),
};

/**
 * The whole crane. 0,0 is the neck; it is about 240 high as a bust (crown to belt).
 * mood: see MOODS (each part can be set on its own: eyes, look, brows, beak, crown, fx, wear)
 * head: { tilt, x, y }; body: bust, small or none; legs: stand, sit, jump, run; lean: skews the body
 * left, right: arms (see arm); an arm with behind: true lies behind the body, with over: 'body' behind the head
 */
export function craneParts({ head = {}, body = 'bust', legs = '', lean = 0, left, right, print = 'prompt', cloth = CLOTH, ...face } = {}) {
  const arms = [left && { from: [-42, 32], ...left }, right && { from: [42, 32], ...right }].filter(Boolean);
  const draw = (test) => arms.filter(test).map((a) => arm({ sleeve: cloth, ...a })).join('');
  const h = headParts(face);
  const place = (art) => put(art, { x: head.x ?? 0, y: (head.y ?? 0) - 55, turn: head.tilt ?? 0, size: head.size ?? 1.1 });
  return {
    legs: legs ? LEGS[legs]() : '',
    behind: draw((a) => a.behind),
    crown: place(h.crown),
    body: body === 'none' ? '' : put(torso(body, print, cloth), { skew: lean }),
    middle: draw((a) => a.over === 'body'),
    head: place(h.skull + h.eyes + h.brows + h.beak + h.over),
    front: draw((a) => !a.behind && a.over !== 'body'),
  };
}
export const crane = (o = {}) => put(Object.values(craneParts(o)).join(''), { x: o.x, y: o.y, size: o.size, turn: o.tilt, flip: o.flip });

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
export const craneHead = (o = {}) => put(Object.values(headParts(o)).join(''), o);
