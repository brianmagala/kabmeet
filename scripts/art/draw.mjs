// The pencils: colours, outlined shapes, shading, lines and letters. Everything returns a piece of SVG as text.
import { readFileSync } from 'node:fs';
import { boundsOf, edge, shapesOf } from './cut.mjs';
import { joinNumbers, shortPath } from './path.mjs';

export const C = {
  ink: '#0a1f1a', paper: '#fff', mist: '#f2f7f5',
  neon: '#00e676', neonDark: '#00a35a', neonLight: '#8dffc4',
  green: '#065a4b', greenDark: '#04403a', greenLight: '#1b8a70',
  blue: '#2a9df4', blueDark: '#0b62b0', blueLight: '#a5dcff',
  yellow: '#ffd23f', yellowDark: '#f39a16', yellowLight: '#fff0a0',
  orange: '#ff8a2a', orangeDark: '#d95a10',
  red: '#f0464f', redDark: '#b3202f', pink: '#ff7f94', pinkLight: '#ffc2cc',
  purple: '#8d5bf0', purpleDark: '#5a2fbd', purpleLight: '#c4a6ff',
  steel: '#9fb4bf', steelDark: '#6d8592', steelLight: '#d6e2e6',
  night: '#16302b', nightLight: '#28524a', wood: '#b9783e', woodDark: '#8a5226', cream: '#fff1d6', creamDark: '#e3c79c',
};

/* ---- Names inside one picture. Two pictures on one page must not share them. ---- */
let prefix = '';
let count = 0;
/** Call this before you draw a new picture. */
export function begin(id) {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  prefix = `k${(h % 36 ** 4).toString(36).padStart(4, '0')}`;
  count = 0;
}
export function newId() {
  if (!prefix) throw new Error('call begin(id) first; a piece of a drawing that is made only once must be a function');
  return `${prefix}${(count++).toString(36)}`;
}

/* ---- Shapes ---- */
const attrs = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${typeof v === 'number' ? joinNumbers([v], 2) : v}"`).join('');

/** A shape with the outline that the whole picture uses. */
export const shape = (d, fill, more = {}) => `<path d="${d}" fill="${fill}"${attrs(more)}/>`;
/** A shape without an outline: shading, light, small marks. */
export const flat = (d, fill, more = {}) => `<path d="${d}" fill="${fill}" stroke="none"${attrs(more)}/>`;
/** An open line in one colour. */
export const line = (d, stroke = C.ink, width = 5, more = {}) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"${attrs(more)}/>`;
/** A tube: an outlined line, for arms, cables, noodles. */
export const tube = (d, fill, width, ink = 5, light = '') =>
  line(d, C.ink, width + 2 * ink) + line(d, fill, width) + (light ? line(d, light, Math.max(2, width * 0.22), { transform: `translate(${joinNumbers([-width * 0.18, -width * 0.2])})`.replace(/(\d)-/, '$1 -') }) : '');
export const dot = (x, y, r, fill, more = {}) => `<circle cx="${joinNumbers([x])}" cy="${joinNumbers([y])}" r="${joinNumbers([r])}" fill="${fill}"${attrs(more)}/>`;
export const oval = (x, y, rx, ry, fill, more = {}) => `<ellipse cx="${joinNumbers([x])}" cy="${joinNumbers([y])}" rx="${joinNumbers([rx])}" ry="${joinNumbers([ry])}" fill="${fill}"${attrs(more)}/>`;
export const off = { stroke: 'none' };

/** Path data for simple forms. */
export const box = (x, y, w, h, r = 0) => (r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`);
export const ring = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 1 ${2 * rx} 0a${rx} ${ry} 0 1 1 ${-2 * rx} 0z`;

/**
 * A shape with shading: `inner` is drawn inside it and cannot leave it, the outline lies on top.
 * shade: a second tone on the lower right, made from the shape itself.
 */
export function solid(d, fill, inner = '', { shade = '', dx = 6, dy = 6, outline = true } = {}) {
  const [clip, name] = [newId(), newId()];
  const body = shade ? `<use href="#${name}" fill="${fill}" x="${-dx}" y="${-dy}"/>` : '';
  return (
    `<clipPath id="${clip}"><path id="${name}" d="${d}"/></clipPath>` +
    `<use href="#${name}" fill="${shade || fill}"${outline ? '' : ' stroke="none"'}/>` +
    `<g clip-path="url(#${clip})" stroke="none">${body}${inner}</g>` +
    (outline ? `<use href="#${name}" fill="none"/>` : '')
  );
}

/** Moves, turns and sizes a drawing. flip: looks the other way. */
export function put(art, { x = 0, y = 0, size = 1, turn = 0, flip = false, skew = 0, more = '' } = {}) {
  const t = [];
  if (x || y) t.push(`translate(${joinNumbers([x])} ${joinNumbers([y])})`);
  if (turn) t.push(`rotate(${joinNumbers([turn])})`);
  if (skew) t.push(`skewX(${joinNumbers([skew])})`);
  if (size !== 1 || flip) t.push(flip ? `scale(${joinNumbers([-size], 3)} ${joinNumbers([size], 3)})` : `scale(${joinNumbers([size], 3)})`);
  return t.length || more ? `<g${t.length ? ` transform="${t.join('')}"` : ''}${more}>${art}</g>` : art;
}

/* ---- Letters as drawn shapes (pictures in <img> cannot load the site's fonts) ---- */
const LETTERS = JSON.parse(readFileSync(new URL('./letters.json', import.meta.url), 'utf8'));

/** Path data of a word, and its width, in the units of letters.json. */
function wordPath(text, font, spacing) {
  let x = 0;
  let d = '';
  for (const c of text) {
    const glyph = LETTERS[font][c];
    if (!glyph) throw new Error(`the letter "${c}" is not in letters.json (${font}): add it in letters.py`);
    for (const [gx, gy, rest] of glyph[1]) d += `M${x + gx} ${gy}${rest}`;
    x += glyph[0] + spacing;
  }
  return { d, w: x - spacing };
}

/**
 * A word. x, y: the middle of the base line; h: height of the capitals; w: the widest it may get.
 * font: 'sign' (Oswald) or 'code' (JetBrains Mono); edge: colour and width of a line around it.
 */
export function words(text, { x = 0, y = 0, h = 24, w = Infinity, fill = C.ink, font = 'sign', spacing = font === 'sign' ? 6 : 0, turn = 0, align = 'middle', rim = '', rimWidth = 8, bold = 0 } = {}) {
  const p = wordPath(text, font, spacing);
  const k = Math.min(h / LETTERS[font].height, w / p.w);
  const left = align === 'middle' ? -p.w / 2 : align === 'end' ? -p.w : 0;
  const t = `translate(${joinNumbers([x])} ${joinNumbers([y])})${turn ? `rotate(${turn})` : ''}scale(${joinNumbers([k], 3)})translate(${Math.round(left)} 0)`;
  const stroke = rim ? ` stroke="${rim}" stroke-width="${joinNumbers([rimWidth / k])}" paint-order="stroke"` : bold ? ` stroke="${fill}" stroke-width="${joinNumbers([bold / k])}"` : ' stroke="none"';
  return `<path transform="${t}" fill="${fill}"${stroke} d="${p.d}"/>`;
}

/* ---- The finished sticker ---- */

const INK = `stroke="${C.ink}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
/** For pictures without a paper edge (moving pictures, emotes): the same outline for everything inside. */
export const inked = (art, width = 5) => `<g ${width === 5 ? INK : INK.replace('width="5"', `width="${width}"`)}>${art}</g>`;

/** Moves and sizes a drawing so that it fills the picture, with room for the paper edge and the shadow. */
function fit(art, size, edgeWidth, most) {
  const [x0, y0, x1, y1] = boundsOf(shapesOf(inked(art)));
  const room = size - 2 * edgeWidth - 4;
  const k = Math.min(most, room / (x1 - x0), (room - 4) / (y1 - y0));
  return put(art, { x: size / 2 - (k * (x0 + x1)) / 2, y: size / 2 - 2 - (k * (y0 + y1)) / 2, size: Math.round(k * 1000) / 1000 });
}

/** A die-cut sticker: soft shadow, white paper edge, a strong line around the whole figure, then the figure. */
export function sticker(art, { size = 256, border = 8, halo = 2, close = 13, most = 1.12 } = {}) {
  const placed = fit(art, size, border + halo, most);
  const shapes = shapesOf(inked(placed));
  const id = newId();
  const ink = edge(shapes, { grow: halo, close: 2.5, size, digits: 0, tolerance: 0.65 });
  const paper = edge(shapes, { grow: halo + border, close, size, digits: 0, tolerance: 0.75 });
  return tidy(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">` +
      `<g fill="${C.ink}" opacity=".16"><use href="#${id}" y="5"/></g><g fill="${C.ink}" opacity=".2"><use href="#${id}" y="2.5"/></g>` +
      `<g fill="${C.paper}"><path id="${id}" d="${paper}"/></g>` +
      `<path d="${ink}" fill="${C.ink}"/>${inked(placed)}</svg>`,
  );
}

/**
 * An emote: the drawing alone, cut out with a strong line and a thin light edge, to be read at 24 px beside words.
 */
export function emote(art, { size = 128, border = 3.5, halo = 2, width = 8 } = {}) {
  const placed = fit(art, size, border + halo - 2, 9);
  const shapes = shapesOf(inked(placed, width));
  const ink = edge(shapes, { grow: halo, close: 2.5, size, digits: 0, tolerance: 0.6 });
  const rim = edge(shapes, { grow: halo + border, close: 6, size, digits: 0, tolerance: 0.7 });
  return tidy(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><path d="${rim}" fill="${C.paper}"/><path d="${ink}" fill="${C.ink}"/>${inked(placed, width)}</svg>`);
}

/** "#00e676" as "#0e7": nobody sees the difference, and a picture names about seventy colours. The outline keeps its own. */
const shortColour = (v) => (v === C.ink ? v : v.replace(/^#([0-9a-f]{6})$/, (_, h) => `#${[0, 2, 4].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) / 17).toString(16)).join('')}`));

/** The same picture in fewer bytes: short numbers, and no attribute that the parent already gives. */
export function tidy(svg) {
  const HANDED_DOWN = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'];
  const stack = [{}];
  return svg
    .replace(/<(\/?)([a-zA-Z]+)((?:\s[^<>]*?)?)(\/?)>/g, (_, end, tag, text, closed) => {
      if (end) {
        stack.pop();
        return `</${tag}>`;
      }
      const up = stack.at(-1);
      const own = { ...up };
      let out = '';
      for (const [, k, v] of text.matchAll(/([\w:-]+)="([^"]*)"/g)) {
        if (HANDED_DOWN.includes(k)) {
          if (up[k] === v) continue;
          own[k] = v;
          if (tag === 'clipPath') continue;
        }
        out += ` ${k}="${k === 'd' ? shortPath(v) : shortColour(v)}"`;
      }
      if (!closed) stack.push(own);
      return `<${tag}${out}${closed}>`;
    })
    .replace(/<g>((?:<(?!\/?g[\s>])[^>]*>)*)<\/g>/g, '$1');
}
