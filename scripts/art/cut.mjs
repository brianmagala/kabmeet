// The paper edge of a sticker: measures how far each point is from the drawing and draws a smooth line around it.
import { flatten, smoothRing } from './path.mjs';

const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];

function matrix(text) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, name, body] of (text ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const n = (body.match(/-?(?:\d*\.\d+|\d+)/g) ?? []).map(Number);
    if (name === 'translate') m = mul(m, [1, 0, 0, 1, n[0], n[1] ?? 0]);
    else if (name === 'scale') m = mul(m, [n[0], 0, 0, n[1] ?? n[0], 0, 0]);
    else if (name === 'skewX') m = mul(m, [1, 0, Math.tan((n[0] * Math.PI) / 180), 1, 0, 0]);
    else if (name === 'matrix') m = mul(m, n);
    else if (name === 'rotate') {
      const a = (n[0] * Math.PI) / 180;
      const [c, s, x, y] = [Math.cos(a), Math.sin(a), n[1] ?? 0, n[2] ?? 0];
      m = mul(m, [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]);
    } else throw new Error(`transform "${name}" is not known`);
  }
  return m;
}

const ellipse = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 1 ${2 * rx} 0a${rx} ${ry} 0 1 1 ${-2 * rx} 0z`;
const shapeData = (tag, a) => {
  const n = (k) => Number(a[k] ?? 0);
  if (tag === 'path') return a.d;
  if (tag === 'circle') return ellipse(n('cx'), n('cy'), n('r'), n('r'));
  if (tag === 'ellipse') return ellipse(n('cx'), n('cy'), n('rx'), n('ry'));
  if (tag === 'rect') return `M${n('x')} ${n('y')}h${n('width')}v${n('height')}h${-n('width')}z`;
  return null;
};

/** Every visible outline in a piece of SVG that our own helpers wrote. Shading that is clipped to a shape is left out. */
export function shapesOf(svg) {
  const shapes = [];
  const named = new Map();
  const stack = [{ m: [1, 0, 0, 1, 0, 0], fill: '#000', stroke: 'none', width: 1, hidden: false }];
  for (const [, end, tag, attrText, selfClosed] of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:\s[^<>]*?)?)(\/?)>/g)) {
    if (end) {
      stack.pop();
      continue;
    }
    const a = Object.fromEntries([...attrText.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
    const up = stack.at(-1);
    const own = {
      m: a.transform ? mul(up.m, matrix(a.transform)) : up.m,
      fill: a.fill ?? up.fill,
      stroke: a.stroke ?? up.stroke,
      width: Number(a['stroke-width'] ?? up.width),
      hidden: up.hidden || Boolean(a['clip-path']) || a['data-cut'] === 'no' || tag === 'clipPath' || tag === 'defs',
    };
    if (!selfClosed) stack.push(own);
    let data = shapeData(tag, a);
    if (data && a.id) named.set(a.id, data);
    if (tag === 'use') {
      data = named.get(a.href.slice(1));
      if (a.x || a.y) own.m = mul(own.m, [1, 0, 0, 1, Number(a.x ?? 0), Number(a.y ?? 0)]);
    }
    if (!data || own.hidden) continue;
    const scale = Math.sqrt(Math.abs(own.m[0] * own.m[3] - own.m[1] * own.m[2]));
    const half = own.stroke === 'none' ? 0 : (own.width * scale) / 2;
    if (own.fill !== 'none' || half) shapes.push({ filled: own.fill !== 'none', half, lines: flatten(data, own.m) });
  }
  return shapes;
}

/** The box around shapes, with their lines: [left, top, right, bottom]. */
export function boundsOf(shapes) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { half, lines } of shapes) {
    for (const { pts } of lines) {
      for (const [x, y] of pts) {
        b[0] = Math.min(b[0], x - half);
        b[1] = Math.min(b[1], y - half);
        b[2] = Math.max(b[2], x + half);
        b[3] = Math.max(b[3], y + half);
      }
    }
  }
  return b;
}

/** A grid with the distance from each point to the nearest ink. */
function distances(shapes, box, reach) {
  const { x0, y0, w, h } = box;
  const far = reach + 8;
  const field = new Float32Array(w * h).fill(far);
  for (const { filled, half, lines } of shapes) {
    if (filled) fillInside(field, box, lines);
    for (const { pts, closed } of lines) {
      const n = pts.length;
      for (let i = 0; i < (closed || filled ? n : n - 1); i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % n];
        const isGap = !closed && i === n - 1;
        const r = half && !isGap ? half : 0;
        const [dx, dy] = [bx - ax, by - ay];
        const len2 = dx * dx + dy * dy;
        const reachHere = far + r;
        const [gx0, gx1] = [Math.max(0, Math.ceil(Math.min(ax, bx) - reachHere - x0)), Math.min(w - 1, Math.floor(Math.max(ax, bx) + reachHere - x0))];
        const [gy0, gy1] = [Math.max(0, Math.ceil(Math.min(ay, by) - reachHere - y0)), Math.min(h - 1, Math.floor(Math.max(ay, by) + reachHere - y0))];
        for (let gy = gy0; gy <= gy1; gy++) {
          for (let gx = gx0; gx <= gx1; gx++) {
            const [px, py] = [gx + x0 - ax, gy + y0 - ay];
            const t = len2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / len2)) : 0;
            const v = Math.hypot(px - t * dx, py - t * dy) - r;
            const at = gy * w + gx;
            if (v < field[at]) field[at] = v < 0 ? 0 : v;
          }
        }
      }
    }
  }
  return field;
}

function fillInside(field, { x0, y0, w, h }, lines) {
  for (let gy = 0; gy < h; gy++) {
    const y = gy + y0 + 0.01;
    const cross = [];
    for (const { pts } of lines) {
      for (let i = 0; i < pts.length; i++) {
        const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
        if (a[1] <= y !== b[1] <= y) cross.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]);
      }
    }
    cross.sort((p, q) => p[0] - q[0]);
    let wind = 0;
    for (let i = 0; i + 1 < cross.length; i++) {
      wind += cross[i][1];
      if (!wind) continue;
      const from = Math.max(0, Math.ceil(cross[i][0] - x0));
      const to = Math.min(w - 1, Math.floor(cross[i + 1][0] - x0));
      for (let gx = from; gx <= to; gx++) field[gy * w + gx] = 0;
    }
  }
}

/** Closed lines around the area where the field is below the level (marching squares). Holes are left out. */
function rings(field, { x0, y0, w, h }, level) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && field[y * w + x] < level;
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? field[y * w + x] : level + 1);
  const next = new Map();
  const cut = (ax, ay, bx, by) => {
    const [va, vb] = [at(ax, ay), at(bx, by)];
    const t = Math.max(0.02, Math.min(0.98, (level - va) / (vb - va)));
    return [ax + t * (bx - ax) + x0, ay + t * (by - ay) + y0];
  };
  const key = (ax, ay, bx, by) => (ay === by ? `h${Math.min(ax, bx)},${ay}` : `v${ax},${Math.min(ay, by)}`);
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      const s = c.map(([p, q]) => inside(p, q));
      const starts = [];
      const ends = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if (s[i] === s[j]) continue;
        const e = { k: key(...c[i], ...c[j]), p: cut(...c[i], ...c[j]) };
        (s[i] ? starts : ends).push({ ...e, i });
      }
      for (const a of starts) {
        const b = ends.length > 1 ? ends.find((e) => e.i === (a.i + 3) % 4) : ends[0];
        next.set(a.k, { to: b.k, p: a.p });
      }
    }
  }
  const out = [];
  while (next.size) {
    const first = next.keys().next().value;
    const ring = [];
    for (let k = first; next.has(k); ) {
      const { to, p } = next.get(k);
      next.delete(k);
      ring.push(p);
      k = to;
    }
    const area = ring.reduce((sum, p, i) => sum + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0) / 2;
    if (area > 12) out.push(ring);
  }
  return out;
}

/** Points along a ring at even steps, slightly softened. */
function even(ring, step) {
  const n = ring.length;
  const soft = ring.map((p, i) => {
    const near = [-2, -1, 1, 2].map((k) => ring[(i + k + n) % n]);
    return [0, 1].map((k) => (p[k] * 2 + near[0][k] * 0.5 + near[1][k] + near[2][k] + near[3][k] * 0.5) / 5);
  });
  const out = [];
  let walked = step;
  for (let i = 0; i < n; i++) {
    const [a, b] = [soft[i], soft[(i + 1) % n]];
    walked += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (walked >= step) {
      out.push(b);
      walked = 0;
    }
  }
  return out;
}

/**
 * Smooth lines around shapes. grow: how far outside; close: how much narrow gaps and inner corners are filled.
 * Returns one path with a ring for each separate piece.
 */
export function edge(shapes, { grow, close, size = 256, digits = 1, tolerance = 0.35 }) {
  const reach = grow + close;
  const pad = Math.ceil(reach) + 6;
  const box = { x0: -pad, y0: -pad, w: size + 2 * pad, h: size + 2 * pad };
  const wide = rings(distances(shapes, box, reach), box, reach);
  if (!close) return wide.map((r) => smoothRing(even(r, 2), tolerance, digits)).join('');
  // Back again by `close`: measured from the wide edge, inwards.
  const lines = wide.map((pts) => ({ closed: true, pts }));
  const back = distances([{ filled: false, half: 0, lines }], box, close);
  const inner = new Float32Array(box.w * box.h).fill(close + 8);
  fillInside(inner, box, lines);
  for (let i = 0; i < inner.length; i++) inner[i] = inner[i] === 0 ? 2 * close - back[i] : close + back[i];
  return rings(inner, box, close)
    .map((r) => smoothRing(even(r, 2), tolerance, digits))
    .join('');
}
