// Marks around a figure: sparkles, sweat, steam, flames, bubbles. All are placed with { x, y, size, turn }.
import { C, box, dot, flat, line, oval, off, put, shape, solid, words } from './draw.mjs';
import { SHAPES, tearDrop } from './face.mjs';

const make = (draw) => (o = {}) => put(draw(o), o);
const thin = { 'stroke-width': 4 };
/** A line in a colour with a dark edge. */
const outlined = (d, fill, w) => line(d, C.ink, w + 9) + line(d, fill, w);

export const spark = make(({ r = 12, fill = C.yellow }) => shape(SHAPES.spark(r), fill, thin));
export const sparks = (list, fill) => list.map(([x, y, r = 12]) => spark({ x, y, r, fill })).join('');
export const heart = make(({ fill = C.red }) => shape(SHAPES.heart, fill, thin) + oval(-7, -9, 3, 2.4, '#fff', off));
export const star = make(({ r = 14, fill = C.yellow }) => shape(SHAPES.star(5, r, r * 0.48), fill, thin));
export const drop = tearDrop;
export const zzz = make(({ fill = C.blueLight }) => {
  const letters = [[0, 0, 26], [24, -24, 20], [42, -42, 14]].map(([x, y, h]) => [`M${x} ${y - h}h${h * 0.86}l${-h * 0.86} ${h}h${h * 0.86}`, Math.round(h * 0.24)]);
  return letters.map(([d, w]) => line(d, C.ink, w + 9)).join('') + letters.map(([d, w]) => line(d, fill, w)).join('');
});
export const question = make(({ fill = C.yellow }) => outlined('M-10-22C-9-36 13-36 12-20C11-9 0-9 0 3M0 17V17.5', fill, 9));
export const exclaim = make(({ fill = C.red }) => outlined('M0-26L0 2M0 17V17.5', fill, 10));
/** The mark for anger that comics draw on a forehead. */
export const anger = make(({ fill = C.red }) => outlined('M-4-14C-4-7-7-4-14-4M4-14C4-7 7-4 14-4M-4 14C-4 7-7 4-14 4M4 14C4 7 7 4 14 4', fill, 6));
export const puff = make(({ fill = '#fff', shade = '#cfdfe4' }) => solid('M-22 8C-34 6-32-12-20-12C-18-26 4-28 8-16C22-22 32-6 22 4C20 14 6 16 0 9C-6 16-18 16-22 8Z', fill, flat('M30-10C24 4 0 8-28 2V20H30Z', shade)));
export const steam = make(({ fill = '#fff', n = 3 }) => outlined(Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 18).map((x, i) => `M${x} 0C${x - 9}-9 ${x + 9}-17 ${x} ${i % 2 ? -32 : -26}`).join(''), fill, 5.5));
/** Short lines that show a shake, a shine or a bump: n lines from angle a to b, from r1 to r2 away from the middle. */
export const rays = make(({ n = 5, a = -140, b = -40, r1 = 30, r2 = 46, fill = C.yellow, w = 5 }) => {
  const d = Array.from({ length: n }, (_, i) => {
    const t = ((a + ((b - a) * i) / Math.max(1, n - 1)) * Math.PI) / 180;
    return `M${[r1, r2].map((r) => `${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`).join('L')}`;
  }).join('');
  return outlined(d, fill, w);
});
export const speed = make(({ fill = '#fff', list = [[0, 0, 34], [8, 14, 24], [-4, 28, 30]] }) => outlined(list.map(([x, y, l]) => `M${x} ${y}h${-l}`).join(''), fill, 5));
export const waves = make(({ fill = C.neon, n = 3, w = 6 }) => outlined(Array.from({ length: n }, (_, i) => `M${6 + i * 13} ${-9 - i * 8}q${8 + i * 3} ${9 + i * 8} 0 ${18 + i * 16}`).join(''), fill, w));
export const burst = make(({ r1 = 60, r2 = 40, n = 11, fill = C.yellow, inner = C.orange }) => shape(SHAPES.star(n, r1, r2), fill) + (inner ? flat(SHAPES.star(n, r1 * 0.68, r2 * 0.68), inner) : ''));
export const flame = make(() => solid('M0-46C6-30 26-24 26 0C26 18 14 28 0 28C-14 28-26 18-26 0C-26-10-20-16-16-24C-12-16-8-16-6-20C-2-28-4-38 0-46Z', '#ff7a1f', flat('M2-20C6-8 16-6 16 8C16 20 8 28 0 28C-8 28-16 20-16 10C-16 2-10-2-8-8C-4-4-2-6 0-10C1-13 1-16 2-20Z', C.yellow) + flat('M0 4C4 10 8 12 8 18C8 26-8 26-8 18C-8 12-4 10 0 4Z', '#fff8d0')));
export const smoke = make(({ fill = '#5c6f78', shade = '#3c4d55' }) => solid('M-6 30C-24 32-30 12-16 6C-30-6-18-26-4-20C0-38 26-34 24-18C40-14 36 8 24 10C28 26 8 36-6 30Z', fill, flat('M44-20C34 4 0 12-26 10V40H44Z', shade)));
/** Stars that turn around a dizzy head. */
export const dizzy = make(() => outlined('M-52 0C-52-16 52-16 52 0C52 14-52 14-52 0Z', C.yellow, 4) + [[-48, 2, 12], [2, 11, 13], [46, -4, 11]].map(([x, y, r]) => star({ x, y, r })).join(''));
const PARTY = [C.neon, C.red, C.blue, C.yellow, C.pink, C.purpleLight];
export const confetti = (list) =>
  list.map(([x, y, turn = 0], i) => put([shape(box(-5, -8, 10, 16, 2), PARTY[i % 6], { 'stroke-width': 3.5 }), dot(0, 0, 6, PARTY[(i + 2) % 6], { 'stroke-width': 3.5 }), line('M-9-4C-4-12 0 4 9-4', C.ink, 11) + line('M-9-4C-4-12 0 4 9-4', PARTY[(i + 3) % 6], 4.5)][i % 3], { x, y, turn })).join('');
export const note = make(({ fill = C.neon }) => outlined('M-8 14V-16L14-22V8', fill, 5) + oval(-13, 14, 8, 6, fill, thin) + oval(9, 8, 8, 6, fill, thin));

/** A speech bubble, w wide and h high around 0,0. tail: [x, y] of its point, below or above. */
export function bubble({ x = 0, y = 0, w = 90, h = 56, tail = [-20, 46], fill = '#fff', art = '', turn = 0, r = 20 } = {}) {
  const [l, t, right, b] = [-w / 2, -h / 2, w / 2, h / 2];
  const tx = Math.max(l + r + 10, Math.min(right - r - 10, tail[0] * 0.45));
  const up = tail[1] < 0;
  const point = (x1, x2, yy) => `L${x1} ${yy}L${tail.join(' ')}L${x2} ${yy}`;
  const d = `M${l + r} ${t}${up ? point(tx - 10, tx + 10, t) : ''}H${right - r}Q${right} ${t} ${right} ${t + r}V${b - r}Q${right} ${b} ${right - r} ${b}${up ? '' : point(tx + 10, tx - 10, b)}H${l + r}Q${l} ${b} ${l} ${b - r}V${t + r}Q${l} ${t} ${l + r} ${t}Z`;
  return put(shape(d, fill) + art, { x, y, turn });
}
/** A cloud of thought with two small circles towards [x, y]. */
export function thought({ x = 0, y = 0, size = 1, to = [-40, 50], fill = '#fff', art = '' } = {}) {
  const [a, b] = to;
  return put(dot(a * 0.72, b * 0.72, 9, fill) + dot(a, b, 6, fill) + shape('M-44 14C-62 10-58-18-38-18C-34-40-4-42 4-28C20-40 44-28 40-12C58-8 56 18 38 18C30 32 6 32 0 22C-10 34-38 32-44 14Z', fill) + art, { x, y, size });
}
/** A board with letters. */
export function board({ x = 0, y = 0, w = 110, h = 44, text = '', fill = C.night, ink = C.neon, turn = 0, font = 'sign', r = 9, size = 0.52, rim = '' } = {}) {
  return put(solid(box(-w / 2, -h / 2, w, h, r), fill, rim ? line(box(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, r - 3), rim, 3) : '') + words(text, { y: (h * size) / 2, h: h * size, w: w - 18, fill: ink, font }), { x, y, turn });
}
