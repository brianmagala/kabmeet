// Things. With a mood they get a face; without one they are props to hold or to stand beside.
// 0,0 is the middle. Sizes are for standing alone (about 150); make them smaller with size when somebody holds them.
import { C, box, dot, flat, line, oval, off, put, shape, solid, tube, words } from './draw.mjs';
import { SHAPES, face } from './face.mjs';

const make = (draw) => (o = {}) => put(draw(o), { x: o.x, y: o.y, size: o.size, turn: o.turn, flip: o.flip });
const S = { base: '#dfe9ec', dark: '#a9bcc5', deep: '#6d8592', screen: '#0f2b26', pad: '#4b6b78', padDark: '#31474d' };
export const codeLines = (x, y, w, rows = 4, step = 13, width = 5) => [C.neon, C.blueLight, C.yellow, C.pink].slice(0, rows).map((c, i) => line(`M${x + (i % 3) * 7} ${y + i * step}h${w * [0.5, 0.75, 0.35, 0.6][i]}`, c, width)).join('');

/* ---- Computers ---- */
export const laptop = make(({ mood, art = '', screen = S.screen, ink = C.neon, look }) =>
  solid(box(-78, -66, 156, 106, 12), S.pad, flat('M90-70V46H-80L-70 34C20 30 66 0 74-70Z', S.padDark)) +
  solid(box(-66, -55, 132, 84, 6), screen, flat('M30-60H62L14 34H-18Z', '#fff', { opacity: 0.08 }) + (mood ? '' : art)) + (mood ? face(mood, { y: -20, size: 1.35, skin: '#2b5a50', line: ink, look, cheeks: '' }) : '') +
  solid('M-78 38H78L96 60C98 66 94 70 88 70H-88C-94 70-98 66-96 60Z', S.base, flat('M-100 60H100V74H-100Z', S.dark) + flat('M-68 43H68L74 52H-74Z', S.deep) + flat('M-20 56H20L22 62H-22Z', S.dark)));
/** A laptop seen from behind, for somebody who sits at it. */
export const lid = make(({ logo = 'M-9-11L5 0L-9 11M8 12H20', fill = '#3f5d69', glow = C.neon }) =>
  solid(box(-64, -44, 128, 84, 11), fill, flat('M74-50C70 10 20 34-70 34V46H74Z', '#2b424b') + line('M-54-22C-54-32-50-35-42-35', '#6f909c', 6)) + line(logo, glow, 7) + solid('M-76 38H76C78 48 74 52 68 52H-68C-74 52-78 48-76 38Z', S.dark, flat('M-80 46H80V56H-80Z', S.deep)));
export const terminal = make(({ mood, art = '', w = 164, h = 124, look, bar = '#d6e2e6' }) =>
  solid(box(-w / 2, -h / 2, w, h, 14), S.screen, flat(`M${-w / 2} ${-h / 2}h${w}v26h${-w}z`, bar) + flat(`M${w / 2 - 40} ${-h / 2 + 26}h26l-50 ${h}h-26z`, '#fff', { opacity: 0.08 }) + (mood ? '' : art)) +
  line(`M${-w / 2} ${-h / 2 + 26}h${w}`, C.ink, 5) + dot(-w / 2 + 18, -h / 2 + 13, 5.5, C.red, off) + dot(-w / 2 + 34, -h / 2 + 13, 5.5, C.yellow, off) + dot(-w / 2 + 50, -h / 2 + 13, 5.5, C.neonDark, off) +
  (mood ? face(mood, { y: 2, size: 1.45, skin: '#2b5a50', line: C.neon, look, cheeks: '' }) : ''));
export const server = make(({ mood, lights = [C.neon, C.neon, C.neon], fill = '#5b7c8d', look }) =>
  solid(box(-56, -84, 112, 168, 14), fill, flat('M66-90C62 20 30 72-70 74V90H66Z', '#3b5563') + flat('M-60-90H-34C-46-70-48-40-47 0L-60 10Z', '#8fb0c0')) +
  [-72, 32, 57].map((y, i) => shape(box(-45, y, 90, i ? 19 : 22, 6), '#1c3239') + dot(-33, y + (i ? 9.5 : 11), 4.5, lights[i], off) + line(`M-4 ${y + (i ? 9.5 : 11)}H34`, S.pad, 5)).join('') +
  (mood ? face(mood, { y: -20, size: 1.3, skin: '#8fb0c0', look }) : ''));
export const chip = make(({ mood, fill = '#1f4a42', label = '', look }) =>
  line('M-34-78V78M-12-78V78M12-78V78M34-78V78M-78-34H78M-78-12H78M-78 12H78M-78 34H78', C.ink, 15) + line('M-34-76V76M-12-76V76M12-76V76M34-76V76M-76-34H76M-76-12H76M-76 12H76M-76 34H76', C.yellow, 6) +
  solid(box(-58, -58, 116, 116, 14), fill, flat('M66-60C62 20 20 48-64 48V66H66Z', '#12302b') + line('M-48-28C-48-42-42-48-30-48', '#3d7a6d', 6)) + (mood ? face(mood, { y: -8, size: 1.35, skin: '#3d7a6d', line: C.neonLight, look, cheeks: '' }) : words(label, { y: 14, h: 28, w: 92, fill: C.neon })));
export const phone = make(({ mood, art = '', fill = '#24404a', screen = S.screen, look }) =>
  shape(box(-44, -80, 88, 160, 16), fill) + solid(box(-35, -66, 70, 124, 6), screen, (mood ? '' : art) + flat('M8-70H26L-10 62H-28Z', '#fff', { opacity: 0.08 })) + line('M-8 68H8', '#6f909c', 5) + (mood ? face(mood, { y: -12, size: 1, skin: '#2b5a50', line: C.neon, look, cheeks: '' }) : ''));
export const floppy = make(({ mood, fill = C.blue, look }) =>
  solid('M-70-60C-70-68-66-72-58-72H50L72-50V58C72 66 68 72 60 72H-58C-66 72-70 68-70 60Z', fill, flat('M80-70C76 30 30 60-80 60V80H80Z', C.blueDark)) + solid(box(-40, -72, 74, 42, 4), S.base, flat('M8-66H24V-38H8Z', S.deep)) + solid(box(-50, -14, 100, 78, 6), '#fff', flat('M-54 56H54V70H-54Z', S.base)) + (mood ? face(mood, { y: 16, size: 1.15, look }) : line('M-36 6H36M-36 24H36M-36 42H10', S.dark, 6)));
export const battery = make(({ mood, level = 1, look }) =>
  shape(box(82, -20, 16, 40, 6), S.deep) + solid(box(-84, -50, 170, 100, 20), '#e9f2f0', flat(box(-74, -40, Math.round(150 * level), 80, 12), level < 0.25 ? C.red : level < 0.6 ? C.yellowDark : C.neon) + flat('M90 30H-90V56H90Z', C.ink, { opacity: 0.13 }) + line('M-66-34H60', '#fff', 7, { opacity: 0.6 })) + (mood ? face(mood, { y: -8, size: 1.3, look, skin: S.base }) : ''));
export const keyCap = make(({ label = '', fill = '#fff', shade = '#b9cbd2', ink = C.ink, w = 84, mood, look }) =>
  shape(box(-w / 2, -40, w, 86, 15), shade) + solid(box(-w / 2 + 8, -40, w - 16, 66, 12), fill) + (mood ? face(mood, { y: 2, size: 0.8, look, skin: fill }) + words(label, { y: -16, h: 16, w: w - 30, fill: ink }) : words(label, { y: 8, h: 32, w: w - 28, fill: ink })));
export const keyboard = make(({ w = 150, fill = S.padDark }) => solid(`M${-w / 2 + 8}-16H${w / 2 - 8}L${w / 2} 14C${w / 2} 20 ${w / 2 - 4} 22 ${w / 2 - 8} 22H${-w / 2 + 8}C${-w / 2 + 4} 22 ${-w / 2} 20 ${-w / 2} 14Z`, fill, flat(`M${-w / 2 - 2} 12H${w / 2 + 2}V26H${-w / 2 - 2}Z`, '#1d2f35')) + line(`M${-w / 2 + 18}-7H${w / 2 - 18}M${-w / 2 + 16} 4H${w / 2 - 16}`, S.base, 7, { 'stroke-dasharray': '6 9.5' }));
export const cable = make(({ mood, d = 'M0 40C0 84-52 60-58 92', fill = '#ffb03a', look }) =>
  tube(d, '#e8762c', 13) + line('M-15-52V-72M15-52V-72', C.ink, 21) + line('M-15-52V-73M15-52V-73', S.base, 11) +
  solid('M-36-54H36C42-54 44-50 44-44V-4C44 22 26 44 0 44C-26 44-44 22-44-4V-44C-44-50-42-54-36-54Z', fill, flat('M54-60C50 6 20 32-46 22V50H54Z', '#e8762c') + line('M-34-26C-34-40-30-44-22-44', '#ffe1a8', 6)) + (mood ? face(mood, { y: -18, size: 1.05, skin: '#ffd591', look }) : ''));
export const socket = make(({ mood, look }) => solid(box(-46, -52, 92, 104, 16), '#fff', flat('M52-56C50 20 20 40-52 40V58H52Z', S.base)) + shape(box(-30, -34, 60, 66, 14), S.base) + (mood ? face(mood, { y: -8, size: 0.8, look }) : line('M-12-8V8M12-8V8', C.ink, 9)));
const blades = (x) => line([0, 60, 120].map((a) => [Math.cos((a * Math.PI) / 180) * 25, Math.sin((a * Math.PI) / 180) * 25].map(Math.round)).map(([u, v]) => `M${x + u} ${v}L${x - u} ${-v}`).join(''), '#8ba0d0', 8) + dot(x, 0, 8, '#1b2742', off);
export const gpu = make(({ mood, look }) => solid(box(-92, -46, 184, 92, 12), '#2c3e63', flat('M100-50C96 20 40 34-100 34V50H100Z', '#1b2742')) + tube('M-92-54V58', S.deep, 6) + line('M-70 50V60M-50 50V60M-30 50V60M-10 50V60', C.yellow, 9) + dot(-42, 0, 33, '#4a5f8f') + blades(-42) + dot(48, 0, 33, '#4a5f8f') + (mood ? face(mood, { x: 48, y: -6, size: 0.8, look, skin: '#8ba0d0' }) : blades(48)));

/* ---- Locks, keys, papers ---- */
export const padlock = make(({ mood, open = false, fill = C.yellow, dark = C.yellowDark, look, light = C.yellowLight }) => {
  const bow = open ? 'M-30-18V-46C-30-86 32-86 32-48' : 'M-30-14V-42C-30-84 30-84 30-42V-14';
  return (
    line(bow, C.ink, 27) + line(bow, S.dark, 16) + line('M-33-20V-44C-32-62-20-73-6-74', '#fff', 5) +
    solid('M-60-18C-60-26-54-30-46-30H46C54-30 60-26 60-18V40C60 62 44 74 22 74H-22C-44 74-60 62-60 40Z', fill, flat('M70-30C68 30 20 58-64 54V80H70Z', dark) + line('M-48 0C-48-14-44-19-34-19', light, 7)) + (mood ? face(mood, { y: 10, size: 1.25, look, skin: light }) : dot(0, 14, 12, C.ink, off) + flat('M-6 16H6L10 44H-10Z', C.ink))
  );
});
export const key = make(({ fill = C.yellow, dark = C.yellowDark }) => solid('M-34-26C-14-26-2-16 2-6H62L72 4L62 14H52V24H40V14H30V28H18V14H0C-6 24-18 30-34 30C-52 30-64 18-64 2C-64-14-52-26-34-26Z', fill, flat('M-70 10H80V34H-70Z', dark)) + dot(-38, 2, 10, C.paper));
export const shield = make(({ mood, fill = C.neon, dark = C.neonDark, art = '', look }) => solid('M0-78C22-64 46-58 66-60C70 0 54 52 0 80C-54 52-70 0-66-60C-46-58-22-64 0-78Z', fill, flat('M0-90V90H80V-70Z', dark) + line('M-54-46C-56-20-52 6-42 26', '#c9ffe4', 7) + art) + (mood ? face(mood, { y: -10, size: 1.35, look, skin: C.neonLight }) : ''));
export const paper = make(({ mood, lines = true, w = 96, h = 124, art = '', fill = '#fff', look }) => {
  const [r, b] = [w / 2, h / 2];
  return (
    solid(`M${6 - r} ${-b}H${r - 24}L${r} ${24 - b}V${b - 6}Q${r} ${b} ${r - 6} ${b}H${6 - r}Q${-r} ${b} ${-r} ${b - 6}V${6 - b}Q${-r} ${-b} ${6 - r} ${-b}Z`, fill, flat(`M${-r} ${b - 12}H${r}V${b}H${-r}Z`, '#cfdfe4') + art) + shape(`M${r - 24} ${-b}V${24 - b}H${r}Z`, '#cfdfe4') +
    (mood ? face(mood, { y: 2, size: 1.05, look }) : lines ? line([0, 1, 2, 3].map((i) => `M${16 - r} ${36 - b + i * 20}h${(w - 32) * [1, 0.8, 1, 0.5][i]}`).join(''), '#9fb4bf', 6) : '')
  );
});
export const folder = make(({ mood, fill = '#ffc65c', look, open = false }) => shape('M-78-46C-78-54-74-58-66-58H-24L-10-42H66C74-42 78-38 78-30V50H-78Z', '#d98f1f') + solid(open ? 'M-78 58L-58-16C-56-22-52-24-46-24H92C98-24 100-20 98-14L80 52C78 56 76 58 70 58Z' : 'M-78-22C-78-28-74-30-68-30H68C74-30 78-28 78-22V50C78 56 74 60 68 60H-68C-74 60-78 56-78 50Z', fill, flat('M100-30C90 20 40 46-90 44V66H100Z', '#f0a63a')) + (mood ? face(mood, { x: open ? 8 : 0, y: 8, size: 1.2, look, skin: '#ffe0a0' }) : ''));
export const envelope = make(({ mood, fill = '#fff', look }) => solid(box(-70, -46, 140, 94, 10), fill, flat('M-76 34H76V54H-76Z', S.base)) + line('M-66-40L0 14L66-40', C.ink, 5) + (mood ? face(mood, { y: 14, size: 1, look }) : ''));
export const book = make(({ mood, fill = C.red, dark = C.redDark, label = '', look }) =>
  solid('M-62-62C-62-72-58-78-48-78H52C60-78 64-74 64-66V54H-46C-56 54-62 58-62 66Z', fill, flat('M70-80C66 10 30 40-66 40V70H70Z', dark) + flat('M-66-90H-46V80H-66Z', dark)) + solid('M-46 54H64V78H-46C-66 78-66 54-46 54Z', '#fff6e0', line('M-44 62H64M-44 70H64', '#d8c49a', 3)) + (label ? words(label, { x: 8, y: mood ? -44 : 4, h: mood ? 18 : 30, w: 92, fill: '#fff6e0' }) : '') + (mood ? face(mood, { x: 9, y: -8, size: 1.15, look, skin: '#ffb3a8' }) : ''));
export const parcel = make(({ mood, fill = '#d9a066', look, tape = true }) => solid(box(-62, -52, 124, 108, 8), fill, flat('M70-60C66 20 30 40-70 40V60H70Z', '#b67b40') + (tape ? flat('M-14-56H14V-22L7-28L0-22L-7-28L-14-22Z', '#f3d9a8') : '')) + (mood ? face(mood, { y: 6, size: 1.2, look, skin: '#f0c894' }) : ''));
export const calendar = make(({ mood, top = C.red, label = '', look }) => solid(box(-60, -58, 120, 122, 12), '#fff', flat('M-64-60H64V-24H-64Z', top) + flat('M-64 54H64V70H-64Z', S.base)) + line('M-60-24H60', C.ink, 5) + line('M-28-68V-50M28-68V-50', C.ink, 13) + line('M-28-68V-50M28-68V-50', S.base, 5) + (label ? words(label, { y: -31, h: 20, w: 100, fill: '#fff' }) : '') + (mood ? face(mood, { y: 10, size: 1.2, look }) : ''));

/* ---- Everyday things ---- */
export const mug = make(({ mood, fill = '#fff', shade = '#cfdfe4', drink = '#8a4b22', look, art = '', band = C.neon }) =>
  line('M48-22C88-30 88 34 44 28', C.ink, 25) + line('M48-22C88-30 88 34 44 28', fill, 14) +
  solid('M-58-48H54L48 46C46 60 38 66 26 66H-30C-42 66-50 60-52 46Z', fill, flat('M64-50C62 20 30 52-60 50V72H64Z', shade) + (band ? flat('M-60 36L52 36L48 48L-54 48Z', band) : '') + art) + oval(-2, -48, 56, 13, shade) + oval(-2, -46, 45, 8, drink, off) + (mood ? face(mood, { x: -2, y: -6, size: 1.2, look }) : ''));
export const cloud = make(({ mood, fill = '#eaf6ff', shade = '#a9cfe8', look }) => solid('M-58 44C-92 44-96-2-62-6C-66-46-12-62 6-34C26-56 70-42 64-8C98-6 96 44 60 44Z', fill, flat('M100-20C80 20 20 28-100 20V50H100Z', shade) + line('M-50-14C-50-30-38-38-26-38', '#fff', 7)) + (mood ? face(mood, { y: -2, size: 1.3, look }) : ''));
const hour = (h, r) => `M0 0L${Math.round(r * Math.sin((h * Math.PI) / 6))} ${Math.round(-r * Math.cos((h * Math.PI) / 6))}`;
export const clock = make(({ mood, time = [10, 2], fill = C.red, dark = C.redDark, look, digits = '' }) =>
  line('M-34 52L-46 72M34 52L46 72', C.ink, 17) + line('M-34 52L-46 72M34 52L46 72', S.deep, 7) +
  solid('M-56-38C-72-52-58-78-36-72C-28-70-24-66-22-60ZM56-38C72-52 58-78 36-72C28-70 24-66 22-60Z', C.yellow, flat('M-60-40L-24-58L-20-50L-50-30ZM76-60C70-50 50-44 40-60L20-56L56-30Z', C.yellowDark)) + line('M0-62V-78M-9-79H9', C.ink, 8) +
  dot(0, 0, 63, fill) + flat('M44-45A63 63 0 0 1-50 38A66 66 0 0 0 44-45Z', dark) + dot(0, 0, 48, '#fff') + (digits || mood ? '' : line('M0-42V-37M0 42V37M-42 0H-37M42 0H37', S.deep, 5)) +
  (mood ? face(mood, { y: digits ? -18 : -8, size: digits ? 0.95 : 1.1, look }) : digits ? '' : line(hour(time[0], 24) + hour(time[1], 33), C.ink, 6)) +
  (digits ? shape(box(-46, 16, 92, 34, 8), C.ink) + words(digits, { y: 42, h: 20, w: 78, font: 'code', fill: '#ff6b6b', bold: 2.5 }) : ''));
export const semicolon = make(({ mood, fill = C.neon, dark = C.neonDark, look }) => solid('M-6 40C26 40 40 58 32 80C26 98 6 108-20 110C-8 100-2 92-2 84C-26 84-36 42-6 40Z', fill, flat('M50 40C44 90 0 92-30 90V120H50Z', dark)) + solid('M0-68C32-68 50-48 50-20C50 10 32 28 0 28C-32 28-50 10-50-20C-50-48-32-68 0-68Z', fill, flat('M60-50C56 0 20 16-54 4V34H60Z', dark) + line('M-38-30C-36-46-28-54-16-57', '#c9ffe4', 7)) + (mood ? face(mood, { y: -26, size: 1.2, look, skin: C.neonLight }) : ''));
export const kernel = make(({ mood, popped = false, look }) => solid('M0-70C18-70 56-10 56 24C56 58 32 74 0 74C-32 74-56 58-56 24C-56-10-18-70 0-70Z', '#ffc531', flat('M66-20C62 40 20 60-60 50V80H66Z', '#ee8a16') + flat('M-34 78C-26 52 26 52 34 78Z', '#fff4d6') + line('M-34 0C-32-18-24-34-14-46', '#fff0a0', 8)) + (popped ? solid('M-30-44C-54-46-54-76-32-78C-32-100-2-106 6-90C24-102 48-86 38-68C54-58 42-34 24-40C14-26-18-26-30-44Z', '#fffaf0', flat('M60-80C40-50 0-44-50-56V-20H60Z', '#ecd9b0') + line('M-14-66C-8-74 2-74 6-66M10-52C16-56 24-54 26-50', '#ecd9b0', 5)) : '') + (mood ? face(mood, { y: 12, size: 1.25, look, skin: '#ffe28a' }) : ''));
export const bulb = make(({ mood, on = true, art = '', look }) => solid('M0-76C34-76 54-52 54-24C54 0 36 12 28 32H-28C-36 12-54 0-54-24C-54-52-34-76 0-76Z', on ? C.yellow : S.base, flat('M64-60C60 10 20 24-60 16V40H64Z', on ? C.yellowDark : S.dark) + line('M-40-30C-38-48-28-58-16-62', '#fff', 7)) + solid('M-26 32H26V48C26 60 14 68 0 68C-14 68-26 60-26 48Z', S.dark, flat('M-30 40H30V46H-30ZM-30 54H30V60H-30Z', S.deep)) + (mood ? face(mood, { y: -28, size: 1.2, look, skin: C.yellowLight }) : art));
export const rocket = make(({ mood, fill = '#fff', look, flames = true }) =>
  (flames ? solid('M-20 70C-26 92-10 100 0 122C10 100 26 92 20 70Z', '#ff7a1f', flat('M-11 70C-12 86-4 90 0 104C4 90 12 86 11 70Z', C.yellow)) : '') +
  solid('M-34 26C-62 34-62 60-56 76C-46 66-34 62-24 62ZM34 26C62 34 62 60 56 76C46 66 34 62 24 62Z', C.red, flat('M70 20C60 40 40 40 20 70H70Z', C.redDark)) +
  solid('M0-96C30-70 42-30 38 20C36 46 30 60 24 70H-24C-30 60-36 46-38 20C-42-30-30-70 0-96Z', fill, flat('M0-100V0C20 30 10 60-30 60V80H60V-60Z', S.base) + flat('M-34-60H34L30-100H-30Z', C.red) + flat('M6-60H40V-100H0Z', C.redDark) + flat('M-44 54H44V62H-44Z', C.neon)) + line('M-28-59H28', C.ink, 4.5) +
  (mood ? face(mood, { y: -20, size: 0.95, look }) : dot(0, -18, 17, S.pad) + dot(0, -18, 10, C.blueLight, off)));
const EARS = 'M-44-52C-84-58-78 0-34 2M44-52C84-58 78 0 34 2';
export const trophy = make(({ mood, look }) => line(EARS, C.ink, 19) + line(EARS, C.yellowDark, 9) + solid('M-48-66H48C50-14 34 20 0 24C-34 20-50-14-48-66Z', C.yellow, flat('M60-70C54-10 20 14-40 6V30H60Z', C.yellowDark) + line('M-36-50C-36-28-30-12-22-4', '#fff', 7)) + shape('M-9 22H9L12 44H-12Z', C.yellowDark) + solid(box(-34, 42, 68, 26, 7), S.pad, flat('M-40 58H40V72H-40Z', S.padDark)) + (mood ? face(mood, { y: -34, size: 1.05, look, skin: C.yellowLight }) : shape(SHAPES.star(5, 17, 8), '#fff', { transform: 'translate(0 -26)', 'stroke-width': 4 })));
export const candle = make(() => solid(box(-14, -20, 28, 56, 5), '#fff6e0', flat('M4-24H20V40H4Z', '#e3c79c') + flat('M-14-20H-4V4C-4 8-10 8-10 4V-4H-14Z', '#fff')) + line('M0-20V-28', C.ink, 4) + solid('M0-64C4-54 14-48 14-38C14-30 8-25 0-25C-8-25-14-30-14-38C-14-48-4-54 0-64Z', C.orange, flat('M0-50C3-44 8-42 8-36C8-28-8-28-8-36C-8-42-3-44 0-50Z', C.yellow)) + shape('M-28 34H28C28 46 20 48 0 48C-20 48-28 46-28 34Z', S.dark));
export const magnifier = make(({ art = '' }) => line('M30 30L62 62', C.ink, 27) + line('M34 34L62 62', C.wood, 16) + dot(0, 0, 40, S.deep) + solid('M-31 0a31 31 0 1 1 62 0a31 31 0 1 1-62 0z', '#d5f1ff', art) + line('M-20-4C-19-14-13-20-5-21', '#fff', 6));
export const pencil = make(() => solid('M-12-60H12V36L0 62L-12 36Z', C.yellow, flat('M3-70H14V70H3Z', C.yellowDark) + flat('M-14 36H14V64H-14Z', '#ffe3b8') + flat('M-6 50H6V66H-6Z', C.ink) + flat('M-14-64H14V-46H-14Z', C.pink) + flat('M-14-48H14V-40H-14Z', S.dark)));
export const pen = make(({ fill = C.blue }) => solid('M-10-60H10V34L0 58L-10 34Z', fill, flat('M2-70H12V60H2Z', C.blueDark) + flat('M-12 34H12V60H-12Z', S.base)) + line('M10-46V-14', C.ink, 6));
export const flag = make(({ fill = C.neon, dark = C.neonDark, art = '' }) => tube('M-40-72V84', '#8ba0a8', 7) + solid('M-38-68C-14-84 8-52 52-70V-4C10 12-12-18-38-4Z', fill, flat('M-40-14C-12-30 14 0 60-20V20H-40Z', dark) + art));
export const mic = make(({ mood, look }) => shape('M-14 34H14L8 84H-8Z', S.padDark) + solid('M0-70C28-70 40-52 40-28V0C40 24 28 38 0 38C-28 38-40 24-40 0V-28C-40-52-28-70 0-70Z', '#c9d8de', flat('M50-60C46 10 20 24-44 20V44H50Z', S.deep) + line('M-50-40L50-40M-50-14L50-14M-50 12L50 12M-14-80V50M14-80V50', '#8ea5af', 3)) + (mood ? face(mood, { y: -22, size: 1, look, skin: S.base }) : ''));
export const wifi = make(({ mood, fill = C.neon, look, bars = 3 }) => {
  const arcs = ['M-26-6C-10-20 10-20 26-6', 'M-48-28C-20-54 20-54 48-28', 'M-70-50C-32-86 32-86 70-50'];
  return arcs.map((d, i) => line(d, C.ink, 27) + line(d, i < bars ? fill : S.deep, 16)).join('') + (mood ? dot(0, 32, 34, fill) + face(mood, { y: 28, size: 0.85, look, skin: C.neonLight }) : dot(0, 22, 15, fill));
});
export const tree = make(({ fill = C.neonDark }) => solid('M-12 20H12L16 84H-16Z', C.wood, flat('M2 10H20V90H4Z', C.woodDark)) + solid('M-20 32C-60 36-74-4-46-22C-52-56-8-78 10-56C40-70 68-36 48-14C70 8 44 42 16 30C6 42-12 42-20 32Z', fill, flat('M80-40C60 10 0 20-70 4V50H80Z', C.green) + line('M-38-24C-36-40-26-48-14-50', '#5cf0a6', 7)));
export const chapati = make(() => solid('M-60 0C-60-30 60-30 60 0C60 30-60 30-60 0Z', '#f1c27a', flat('M66-10C60 14 0 18-66 8V32H66Z', '#d99a4a') + oval(-24, -6, 9, 5, '#c17f35') + oval(8, -12, 7, 4, '#c17f35') + oval(26, 2, 10, 5, '#c17f35') + oval(-6, 6, 6, 3, '#c17f35')));
export const table = make(({ w = 200, fill = C.wood, dark = C.woodDark, legs = 30 }) => (legs ? tube(`M${-w / 2 + 22} 8V${legs}M${w / 2 - 22} 8V${legs}`, dark, 9) : '') + solid(box(-w / 2, -8, w, 20, 7), fill, flat(`M${-w / 2 - 2} 3h${w + 4}v12h${-w - 4}z`, dark)));

/* ---- Things to wear. 0,0 is where the hat touches the head. ---- */
export const gradCap = make(() => shape('M-34-6V14C-34 26 34 26 34 14V-6Z', '#1d2f45') + solid('M0-34L62-10L0 14L-62-10Z', '#2f4a6b', flat('M0-34L62-10L0 14Z', '#22374f')) + line('M0-10L44 0V24', C.ink, 9) + line('M0-10L44 0V24', C.yellow, 4) + shape('M38 22H50L52 38H36Z', C.yellow, { 'stroke-width': 4 }));
export const partyHat = make(() => solid('M-28 24L4-44L32 20C14 30-12 32-28 24Z', C.pink, flat('M-20 0L10-20L30-4L-26 20ZM-6-34L10-38L4-46Z', C.blueLight)) + dot(4, -45, 9, C.yellow));
export const hardHat = make(() => solid('M-44 10C-46-46 46-46 44 10Z', C.yellow, flat('M50-40C44-10 10 0-50 0V14H50Z', C.yellowDark) + flat('M-9-40H9V10H-9Z', '#fff2ab')) + solid('M-56 8H56C60 8 60 20 54 20H-54C-60 20-60 8-56 8Z', C.yellow, flat('M-60 15H60V22H-60Z', C.yellowDark)));
export const kingCrown = make(() => solid('M-38 20L-46-24L-22-6L0-36L22-6L46-24L38 20Z', C.yellow, flat('M50-30C40 0 10 10-40 8V24H50Z', C.yellowDark)) + dot(0, 6, 6, C.red, { 'stroke-width': 3.5 }) + dot(-22, 8, 4.5, C.blue, { 'stroke-width': 3 }) + dot(22, 8, 4.5, C.blue, { 'stroke-width': 3 }));
export const nightCap = make(() => solid('M-44 12C-44-30-8-54 34-40C56-32 70-8 68 14C58-8 44-14 40 12Z', C.blue, flat('M-44 0C-10-20 20-10 40-20L68 20H-44Z', C.blueDark) + dot(-14, -16, 5, '#fff') + dot(14, -28, 5, '#fff')) + shape('M-50 8H46C52 8 52 24 46 24H-50C-56 24-56 8-50 8Z', '#fff') + dot(68, 20, 11, '#fff'));
