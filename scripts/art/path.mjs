// Small tools for SVG path data: read it, turn it into straight pieces, fit smooth curves, write it short.

const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** "M0 0c1 2 3 4 5 6z" as [['M',0,0],['c',1,2,...],['z']]. */
export function readPath(d) {
  const out = [];
  for (const [, cmd, body] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const kind = cmd.toLowerCase();
    const size = ARGS[kind];
    if (size === undefined) throw new Error(`unknown path command "${cmd}" in ${d.slice(0, 60)}`);
    const nums = kind === 'a' ? arcNumbers(body) : (body.match(/-?(?:\d*\.\d+|\d+\.?)(?:e-?\d+)?/g) ?? []).map(Number);
    if (size === 0) out.push([cmd]);
    else if (nums.length === 0 || nums.length % size) throw new Error(`wrong count of numbers after "${cmd}" in ${d.slice(0, 80)}`);
    for (let i = 0; size && i < nums.length; i += size) {
      const again = i > 0 && kind === 'm' ? (cmd === 'm' ? 'l' : 'L') : cmd;
      out.push([again, ...nums.slice(i, i + size)]);
    }
  }
  return out;
}

/** The two flags of an arc may be written without a space ("a5 5 0 014 4"). */
function arcNumbers(body) {
  const out = [];
  const rest = { s: body };
  const take = (re) => {
    const m = re.exec(rest.s);
    if (!m) return null;
    rest.s = rest.s.slice(m[0].length);
    return Number(m[1]);
  };
  const num = /^[\s,]*(-?(?:\d*\.\d+|\d+\.?))/;
  const flag = /^[\s,]*([01])/;
  while (/\d/.test(rest.s)) out.push(take(num), take(num), take(num), take(flag), take(flag), take(num), take(num));
  return out;
}

/** The same path with only absolute M, L, C and Z. */
export function toCubics(d) {
  const out = [];
  let [x, y, sx, sy, px, py, last] = [0, 0, 0, 0, 0, 0, ''];
  for (const [cmd, ...a] of readPath(d)) {
    const kind = cmd.toLowerCase();
    const rel = cmd === kind;
    const X = (v) => (rel ? v + x : v);
    const Y = (v) => (rel ? v + y : v);
    let ctrl = null;
    if (kind === 'm') {
      [x, y] = [X(a[0]), Y(a[1])];
      [sx, sy] = [x, y];
      out.push(['M', x, y]);
    } else if (kind === 'z') {
      out.push(['Z']);
      [x, y] = [sx, sy];
    } else if (kind === 'l' || kind === 'h' || kind === 'v') {
      const nx = kind === 'v' ? x : X(a[0]);
      const ny = kind === 'h' ? y : Y(kind === 'v' ? a[0] : a[1]);
      [x, y] = [nx, ny];
      out.push(['L', x, y]);
    } else if (kind === 'c' || kind === 's') {
      const [x1, y1] = kind === 'c' ? [X(a[0]), Y(a[1])] : 'cs'.includes(last) && last ? [2 * x - px, 2 * y - py] : [x, y];
      const o = kind === 'c' ? 2 : 0;
      ctrl = [X(a[o]), Y(a[o + 1])];
      const end = [X(a[o + 2]), Y(a[o + 3])];
      out.push(['C', x1, y1, ...ctrl, ...end]);
      [x, y] = end;
    } else if (kind === 'q' || kind === 't') {
      ctrl = kind === 'q' ? [X(a[0]), Y(a[1])] : 'qt'.includes(last) && last ? [2 * x - px, 2 * y - py] : [x, y];
      const end = kind === 'q' ? [X(a[2]), Y(a[3])] : [X(a[0]), Y(a[1])];
      out.push(['C', x + (2 / 3) * (ctrl[0] - x), y + (2 / 3) * (ctrl[1] - y), end[0] + (2 / 3) * (ctrl[0] - end[0]), end[1] + (2 / 3) * (ctrl[1] - end[1]), ...end]);
      [x, y] = end;
    } else {
      const end = [X(a[5]), Y(a[6])];
      out.push(...arcToCubics(x, y, ...a.slice(0, 5), ...end));
      [x, y] = end;
    }
    if (ctrl) [px, py] = ctrl;
    last = kind;
  }
  return out;
}

function arcToCubics(x1, y1, rx, ry, turn, large, sweep, x2, y2) {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [['L', x2, y2]];
  const phi = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const [ax, ay] = [cos * dx + sin * dy, -sin * dx + cos * dy];
  [rx, ry] = [Math.abs(rx), Math.abs(ry)];
  const grow = Math.sqrt(Math.max(1, (ax / rx) ** 2 + (ay / ry) ** 2));
  [rx, ry] = [rx * grow, ry * grow];
  const under = (rx * ry) ** 2 - (rx * ay) ** 2 - (ry * ax) ** 2;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, under / ((rx * ay) ** 2 + (ry * ax) ** 2)));
  const [cxp, cyp] = [(k * rx * ay) / ry, (-k * ry * ax) / rx];
  const [cx, cy] = [cos * cxp - sin * cyp + (x1 + x2) / 2, sin * cxp + cos * cyp + (y1 + y2) / 2];
  const from = Math.atan2((ay - cyp) / ry, (ax - cxp) / rx);
  let sweepBy = Math.atan2((-ay - cyp) / ry, (-ax - cxp) / rx) - from;
  if (sweep && sweepBy < 0) sweepBy += 2 * Math.PI;
  if (!sweep && sweepBy > 0) sweepBy -= 2 * Math.PI;
  const n = Math.ceil(Math.abs(sweepBy) / (Math.PI / 2) - 1e-6);
  const step = sweepBy / n;
  const t = (4 / 3) * Math.tan(step / 4);
  const at = (u, v) => [cx + cos * rx * u - sin * ry * v, cy + sin * rx * u + cos * ry * v];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = from + i * step;
    const b = a + step;
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    out.push(['C', ...at(ca - t * sa, sa + t * ca), ...at(cb + t * sb, sb - t * cb), ...(i === n - 1 ? [x2, y2] : at(cb, sb))]);
  }
  return out;
}

/** Straight pieces of a path after a transform: [{ closed, pts: [[x, y], ...] }]. */
export function flatten(d, m = [1, 0, 0, 1, 0, 0]) {
  const put = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const lines = [];
  let line = null;
  for (const [cmd, ...a] of toCubics(d)) {
    if (cmd === 'M') lines.push((line = { closed: false, pts: [put(a[0], a[1])] }));
    else if (cmd === 'Z') {
      line.closed = true;
      line = null;
    } else {
      if (!line) lines.push((line = { closed: false, pts: [lines.at(-1).pts[0]] }));
      const p0 = line.pts.at(-1);
      if (cmd === 'L') line.pts.push(put(a[0], a[1]));
      else {
        const [p1, p2, p3] = [put(a[0], a[1]), put(a[2], a[3]), put(a[4], a[5])];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
        const n = Math.max(2, Math.min(24, Math.ceil(len / 3.5)));
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const u = 1 - t;
          line.pts.push([0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]));
        }
      }
    }
  }
  return lines;
}

/* ---- Writing ---- */

const round = (v, digits) => {
  const k = 10 ** digits;
  return Math.round(v * k) / k;
};

/** Numbers with as few signs as possible: "0.5 -3" becomes ".5-3". */
export function joinNumbers(nums, digits = 1) {
  let s = '';
  for (const v of nums) {
    const n = round(v, digits);
    const t = String(n === 0 ? 0 : n).replace(/^(-?)0\./, '$1.');
    const glue = s === '' || t[0] === '-' || (t[0] === '.' && /\.\d+$/.test(s)) ? '' : ' ';
    s += glue + t;
  }
  return s;
}

/** The same drawing in fewer bytes: relative commands and rounded numbers, without adding up rounding errors. */
export function shortPath(d, digits = 1) {
  let out = '';
  let last = '';
  let [x, y, sx, sy, fx, fy, fsx, fsy] = [0, 0, 0, 0, 0, 0, 0, 0]; // where we are: rounded, and exactly
  const add = (cmd, nums) => {
    const body = joinNumbers(nums, digits);
    const glue = body[0] === '-' || (body[0] === '.' && /\.\d+$/.test(out)) ? '' : ' ';
    out += cmd === last && cmd !== 'M' ? glue + body : cmd + body;
    last = cmd;
  };
  for (const [cmd, ...a] of readPath(d)) {
    const kind = cmd.toLowerCase();
    if (kind === 'z') {
      out += 'z';
      last = 'z';
      [x, y, fx, fy] = [sx, sy, fsx, fsy];
      continue;
    }
    const rel = cmd === kind;
    const end = [kind === 'v' ? fx : (rel ? fx : 0) + (kind === 'h' ? a[0] : a.at(-2)), kind === 'h' ? fy : (rel ? fy : 0) + a.at(-1)];
    const [ex, ey] = end.map((v) => round(v, digits));
    if (kind === 'm') {
      add('M', [ex, ey]);
      [sx, sy, fsx, fsy] = [ex, ey, ...end];
    } else if (kind === 'l' || kind === 'h' || kind === 'v') {
      if (ex !== x && ey !== y) add('l', [ex - x, ey - y]);
      else if (ex !== x) add('h', [ex - x]);
      else if (ey !== y) add('v', [ey - y]);
    } else if (kind === 'a') add('a', [...a.slice(0, 5), ex - x, ey - y]);
    else add(kind, a.map((v, i) => (rel ? v + (i % 2 ? fy : fx) : v)).map((v, i) => round(v, digits) - (i % 2 ? y : x)));
    [x, y, fx, fy] = [ex, ey, ...end];
  }
  return out;
}

/* ---- Fitting a smooth curve through points (Schneider, "Graphics Gems") ---- */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l];
};
const bez = (c, t) => {
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]);
};

/** A smooth closed path through a ring of points. */
export function smoothRing(pts, tolerance = 0.35, digits = 1) {
  const n = pts.length;
  const ring = [...pts, pts[0]];
  const tangent = (i) => unit(sub(pts[(i + 2) % n], pts[(i - 2 + n) % n]));
  const curves = [];
  const fit = (from, to, t1, t2, depth) => {
    const part = ring.slice(from, to + 1);
    if (part.length === 2) {
      const l = Math.hypot(...sub(part[1], part[0])) / 3;
      curves.push([part[0], [part[0][0] + t1[0] * l, part[0][1] + t1[1] * l], [part[1][0] + t2[0] * l, part[1][1] + t2[1] * l], part[1]]);
      return;
    }
    let u = [0];
    for (let i = 1; i < part.length; i++) u.push(u[i - 1] + Math.hypot(...sub(part[i], part[i - 1])));
    u = u.map((v) => v / u.at(-1));
    let worst = Infinity;
    let split = part.length >> 1;
    for (let round_ = 0; round_ < 5; round_++) {
      const c = fitOne(part, u, t1, t2);
      worst = 0;
      part.forEach((p, i) => {
        const e = sub(bez(c, u[i]), p);
        const d2 = dot(e, e);
        if (d2 > worst) [worst, split] = [d2, i];
      });
      if (worst < tolerance * tolerance) {
        curves.push(c);
        return;
      }
      if (worst > 40 * tolerance * tolerance) break;
      u = u.map((t, i) => improve(c, part[i], t));
    }
    split = Math.max(1, Math.min(part.length - 2, split));
    const mid = depth > 30 ? unit(sub(part[split + 1], part[split - 1])) : tangent((from + split) % n);
    fit(from, from + split, t1, [-mid[0], -mid[1]], depth + 1);
    fit(from + split, to, mid, t2, depth + 1);
  };
  const start = tangent(0);
  fit(0, n, start, [-start[0], -start[1]], 0);
  return shortPath(`M${curves[0][0].join(' ')}` + curves.map((c) => `C${c[1].join(' ')} ${c[2].join(' ')} ${c[3].join(' ')}`).join('') + 'Z', digits);
}

function fitOne(part, u, t1, t2) {
  const [first, last] = [part[0], part.at(-1)];
  let [c00, c01, c11, x0, x1] = [0, 0, 0, 0, 0];
  part.forEach((p, i) => {
    const t = u[i];
    const v = 1 - t;
    const [b0, b1, b2, b3] = [v * v * v, 3 * v * v * t, 3 * v * t * t, t * t * t];
    const a1 = [t1[0] * b1, t1[1] * b1];
    const a2 = [t2[0] * b2, t2[1] * b2];
    c00 += dot(a1, a1);
    c01 += dot(a1, a2);
    c11 += dot(a2, a2);
    const rest = [p[0] - first[0] * (b0 + b1) - last[0] * (b2 + b3), p[1] - first[1] * (b0 + b1) - last[1] * (b2 + b3)];
    x0 += dot(a1, rest);
    x1 += dot(a2, rest);
  });
  const det = c00 * c11 - c01 * c01;
  const chord = Math.hypot(...sub(last, first));
  let l1 = det ? (x0 * c11 - x1 * c01) / det : 0;
  let l2 = det ? (c00 * x1 - c01 * x0) / det : 0;
  if (l1 < chord * 1e-3 || l2 < chord * 1e-3 || l1 > chord * 3 || l2 > chord * 3) l1 = l2 = chord / 3;
  return [first, [first[0] + t1[0] * l1, first[1] + t1[1] * l1], [last[0] + t2[0] * l2, last[1] + t2[1] * l2], last];
}

function improve(c, p, t) {
  const d1 = [0, 1, 2].map((i) => [3 * (c[i + 1][0] - c[i][0]), 3 * (c[i + 1][1] - c[i][1])]);
  const d2 = [0, 1].map((i) => [2 * (d1[i + 1][0] - d1[i][0]), 2 * (d1[i + 1][1] - d1[i][1])]);
  const u = 1 - t;
  const e = sub(bez(c, t), p);
  const q1 = [0, 1].map((k) => u * u * d1[0][k] + 2 * u * t * d1[1][k] + t * t * d1[2][k]);
  const q2 = [0, 1].map((k) => u * d2[0][k] + t * d2[1][k]);
  const under = dot(q1, q1) + dot(e, q2);
  return under ? Math.min(1, Math.max(0, t - dot(e, q1) / under)) : t;
}
