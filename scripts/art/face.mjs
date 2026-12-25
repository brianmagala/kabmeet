// Eyes and small feelings that every character shares, so the whole cast feels like one family.
import { C, dot, flat, line, oval, off, put, shape, solid } from './draw.mjs';

const heart = 'M0 10C-16-2-15-15-7-15C-3-15 0-12 0-9C0-12 3-15 7-15C15-15 16-2 0 10Z';
const star = (n, r1, r2, turn = -90) => {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = ((turn + (180 / n) * i) * Math.PI) / 180;
    const r = i % 2 ? r2 : r1;
    return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
};
export const SHAPES = { heart, star, spark: (r) => `M0 ${-r}C${r * 0.14} ${-r * 0.3} ${r * 0.3} ${-r * 0.14} ${r} 0C${r * 0.3} ${r * 0.14} ${r * 0.14} ${r * 0.3} 0 ${r}C${-r * 0.14} ${r * 0.3} ${-r * 0.3} ${r * 0.14} ${-r} 0C${-r * 0.3} ${-r * 0.14} ${-r * 0.14} ${-r * 0.3} 0 ${-r}Z` };

/**
 * One eye. x, y: the middle; rx, ry: the size of the open eye; s: 1 for the left one, -1 for the right one.
 * kind: open, wide, wet, half, angry, sad, sly, up (^), down (closed), squeeze (> <), heart, star, spiral, cross, dizzy
 * look: [x, y] from -1 to 1. skin: the colour of the eyelid.
 */
export function eye(kind, { x = 0, y = 0, rx = 15, ry = 19, s = 1, look = [0, 0], skin = C.paper, white = '#fff', iris = C.ink, ink = C.ink } = {}) {
  const w = 6.5;
  const at = (d) => put(d, { x, y });
  if (kind === 'up') return at(line(`M${-rx * 0.95} ${ry * 0.3}C${-rx * 0.6} ${-ry * 0.62} ${rx * 0.6} ${-ry * 0.62} ${rx * 0.95} ${ry * 0.3}`, ink, w));
  if (kind === 'down') return at(line(`M${-rx * 0.95} ${-ry * 0.08}C${-rx * 0.6} ${ry * 0.62} ${rx * 0.6} ${ry * 0.62} ${rx * 0.95} ${-ry * 0.08}`, ink, w));
  if (kind === 'squeeze') return at(line(`M${-s * rx * 0.72} ${-ry * 0.6}L${s * rx * 0.66} 0L${-s * rx * 0.72} ${ry * 0.6}`, ink, w));
  if (kind === 'cross') return at(line(`M${-rx * 0.62} ${-rx * 0.62}L${rx * 0.62} ${rx * 0.62}M${rx * 0.62} ${-rx * 0.62}L${-rx * 0.62} ${rx * 0.62}`, ink, w));
  if (kind === 'heart') return at(put(solid(heart, C.red, flat('M-9-11C-12-8-11-5-9-2', '#ffb3bd') + oval(-7, -9, 3, 2.4, '#fff'), { shade: C.redDark, dx: 2, dy: 2 }), { y: ry * 0.12, size: rx / 11 }));
  if (kind === 'star') return at(put(shape(star(5, 15, 7), C.yellow) + dot(-3, -3, 3, '#fff', off), { size: rx / 12.5, turn: s * 8 }));
  if (kind === 'spiral') {
    const r = rx * 0.95;
    return at(oval(0, 0, rx * 1.08, rx * 1.08, white) + line(`M0 0C${r * 0.3} ${-r * 0.3} ${r * 0.55} ${r * 0.2} ${r * 0.1} ${r * 0.42}C${-r * 0.5} ${r * 0.62} ${-r * 0.75} ${-r * 0.25} ${-r * 0.2} ${-r * 0.55}C${r * 0.3} ${-r * 0.8} ${r * 0.85} ${-r * 0.3} ${r * 0.74} ${r * 0.18}`, C.ink, 4));
  }
  const wide = kind === 'wide';
  const [ex, ey] = wide ? [rx * 1.12, ry * 1.1] : [rx, ry];
  const pr = wide ? rx * 0.3 : kind === 'wet' ? rx * 0.8 : rx * 0.68;
  const px = look[0] * (ex - pr) * 0.75;
  const py = look[1] * (ey - pr) * 0.75;
  let inside = dot(px, py, pr, iris);
  if (wide) inside += dot(px - pr * 0.3, py - pr * 0.3, pr * 0.3, '#fff');
  else inside += dot(px - pr * 0.34, py - pr * 0.42, pr * (kind === 'wet' ? 0.42 : 0.36), '#fff') + dot(px + pr * 0.4, py + pr * 0.4, pr * (kind === 'wet' ? 0.26 : 0.18), '#fff');
  if (kind === 'wet') inside += flat(`M${-ex - 2} ${ey * 0.52}C${-ex * 0.4} ${ey * 0.34} ${ex * 0.4} ${ey * 0.72} ${ex + 2} ${ey * 0.44}V${ey + 4}H${-ex - 2}Z`, '#8fd8ff');
  // Eyelids: [height at the outer corner, height at the inner corner], from -1 (open) to 1 (shut).
  const lids = { half: [-0.12, -0.12], angry: [-0.62, -0.02], sad: [-0.02, -0.62], sly: [-0.2, -0.05], tired: [0.12, -0.02] }[kind];
  if (lids) {
    const [l, r] = s > 0 ? lids : [lids[1], lids[0]];
    inside += shape(`M${-ex - 6} ${-ey - 6}V${l * ey}L${ex + 6} ${r * ey}V${-ey - 6}Z`, skin, { stroke: C.ink, 'stroke-width': 5 });
  }
  if (kind === 'sly' || kind === 'tired') inside += shape(`M${-ex - 6} ${ey + 6}V${ey * 0.62}C${-ex * 0.4} ${ey * 0.42} ${ex * 0.4} ${ey * 0.42} ${ex + 6} ${ey * 0.62}V${ey + 6}Z`, skin, { stroke: C.ink, 'stroke-width': 4 });
  return at(solid(`M${-ex} 0C${-ex} ${-ey * 0.6} ${-ex * 0.55} ${-ey} 0 ${-ey}C${ex * 0.55} ${-ey} ${ex} ${-ey * 0.6} ${ex} 0C${ex} ${ey * 0.6} ${ex * 0.55} ${ey} 0 ${ey}C${-ex * 0.55} ${ey} ${-ex} ${ey * 0.6} ${-ex} 0Z`, white, inside));
}

/* ---- A small face for things: a laptop, a mug, a padlock. 0,0 is between the eyes, about 60 wide. ---- */
const MOUTHS = {
  smile: (c) => line('M-10 15C-6 24 6 24 10 15', c, 5),
  grin: (c, inside) => solid('M-14 13H14C14 28 7 33 0 33C-7 33-14 28-14 13Z', inside, oval(0, 32, 9, 7, '#ff7886'), {}),
  big: (c, inside) => solid('M-18 11H18C19 30 10 38 0 38C-10 38-19 30-18 11Z', inside, oval(0, 37, 12, 9, '#ff7886') + flat('M-14 8H14V16H-14Z', '#fff'), {}),
  frown: (c) => line('M-10 23C-6 14 6 14 10 23', c, 5),
  flat: (c) => line('M-9 19H9', c, 5),
  smirk: (c) => line('M-9 18C-2 22 6 20 11 12', c, 5),
  wave: (c) => line('M-14 20C-10 14-7 14-4 19C-1 24 2 24 5 19C8 14 11 14 14 20', c, 5),
  o: (c, inside) => oval(0, 21, 7, 9, inside),
  shout: (c, inside) => solid('M-16 32C-19 16-8 10 0 10C8 10 19 16 16 32C8 27-8 27-16 32Z', inside, oval(0, 30, 9, 6, '#ff7886'), {}),
  teeth: () => shape('M-16 13C-6 16 6 16 16 13C18 26 12 29 0 29C-12 29-18 26-16 13Z', '#fff') + line('M-15 21H15M-6 15V28M6 15V28', C.ink, 3),
  tongue: (c, inside) => solid('M-13 13H13C13 25 7 28 0 28C-7 28-13 25-13 13Z', inside, '', {}) + solid('M-3 20H9C11 34 9 39 3 39C-3 39-5 34-3 20Z', '#ff7886', '', {}),
  cat: (c) => line('M-11 14C-10 22-2 22 0 15C2 22 10 22 11 14', c, 5),
  none: () => '',
};
export const THING_MOODS = {
  happy: ['open', 'smile', [0.2, 0.1]], glad: ['up', 'grin'], excited: ['star', 'big'], laughing: ['squeeze', 'big', 0, 'up', 'laugh'], love: ['heart', 'grin'], calm: ['down', 'smile'], proud: ['down', 'smirk', 0, 'up'],
  wink: [['open', 'up'], 'smirk'], sad: ['wet', 'frown', 0, 'worry'], crying: ['down', 'shout', 0, 'worry', 'tears'], angry: ['angry', 'teeth', 0, 'angry'], furious: ['angry', 'shout', 0, 'angry'], nervous: ['open', 'wave', [-0.9, 0.2], 'worry', 'sweat'],
  shocked: ['wide', 'o', 0, 'up'], panic: ['wide', 'shout', 0, 'worry', 'sweat'], tired: ['tired', 'flat', [0, 0.4]], asleep: ['down', 'o'], dead: ['cross', 'tongue'], sick: ['spiral', 'wave', 0, 'worry'], smug: ['half', 'smirk', [0.6, 0]], bored: ['half', 'flat', [0.5, 0.2]], stern: ['angry', 'flat', 0, 'angry'],
  suspicious: ['half', 'frown', [0.8, 0]], begging: ['wet', 'wave', [0, -0.3], 'worry'], effort: ['squeeze', 'teeth', 0, 'angry'],
};
const MINI_BROWS = { up: 'M-24-24C-20-29-14-29-10-26M10-26C14-29 20-29 24-24', worry: 'M-25-20C-20-22-14-26-10-29M10-29C14-26 20-22 25-20', angry: 'M-26-28C-20-26-13-22-8-17M8-17C13-22 20-26 26-28' };
const TEAR = 'M0-12C6-3 9 1 9 6C9 12 5 15 0 15C-5 15-9 12-9 6C-9 1-6-3 0-12Z';
export const tearDrop = (o = {}) => put(shape(TEAR, '#7fd3ff') + oval(-3, 5, 2.4, 4, '#fff', off), o);

/** mood: see THING_MOODS. skin: the colour of the thing (eyelids). ink: 'light' for dark things. gap: between the eyes. */
export function face(mood, { x = 0, y = 0, size = 1, skin = C.paper, gap = 17, look, turn = 0, cheeks = C.pink, line: c = C.ink } = {}) {
  const [eyes, mouth, gaze = [0, 0], brows, extra] = THING_MOODS[mood];
  const [e1, e2] = [eyes].flat().length > 1 ? eyes : [eyes, eyes];
  const o = { rx: 10.5, ry: 13, skin, look: look ?? (gaze || [0, 0]) };
  const art =
    (cheeks ? oval(-gap - 11, 14, 7, 4.5, cheeks, { ...off, opacity: 0.8 }) + oval(gap + 11, 14, 7, 4.5, cheeks, { ...off, opacity: 0.8 }) : '') +
    eye(e1, { ...o, x: -gap, s: 1, ink: c }) + eye(e2, { ...o, x: gap, s: -1, ink: c }) +
    MOUTHS[mouth](c, '#7c1b2b') +
    (brows ? line(MINI_BROWS[brows], c, 5.5) : '') +
    (extra === 'tears' ? shape(`M${-gap - 8} 6C${-gap - 16} 18 ${-gap - 20} 28 ${-gap - 16} 40L${-gap + 2} 40C${-gap - 2} 28 ${-gap + 2} 18 ${-gap + 6} 7Z`, '#7fd3ff') + shape(`M${gap + 8} 6C${gap + 16} 18 ${gap + 20} 28 ${gap + 16} 40L${gap - 2} 40C${gap + 2} 28 ${gap - 2} 18 ${gap - 6} 7Z`, '#7fd3ff') : '') +
    (extra === 'sweat' ? tearDrop({ x: gap + 22, y: -16, size: 0.75, turn: -10 }) : '') +
    (extra === 'laugh' ? tearDrop({ x: -gap - 18, y: 2, size: 0.7, turn: 60 }) + tearDrop({ x: gap + 18, y: 2, size: 0.7, turn: -60 }) : '');
  return put(art, { x, y, size, turn });
}
