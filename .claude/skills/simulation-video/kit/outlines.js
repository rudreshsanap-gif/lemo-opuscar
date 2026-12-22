// Items whose light runs around a closed outline: any shape, any country, any symbol. Height of the light -> graph -> pitch.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import opentype from 'opentype.js'; import { V, CY, MID, PEN, TAU, seg } from './timeline.js';
const here = f => new URL(f, import.meta.url);
const len = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0), signed = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const box = ps => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of ps) for (const [x, y] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; };
function resample(p, n) { const L = len(p), o = []; let i = 0, acc = 0, a = p[0], b = p[1 % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < n; k++) { const s = L * k / n; while (acc + d < s && i < p.length) { acc += d; i++; a = p[i % p.length]; b = p[(i + 1) % p.length]; d = Math.hypot(b[0] - a[0], b[1] - a[1]); } const u = d ? (s - acc) / d : 0; o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } return o; }
const soften = (p, r) => { if (!r) return p; const n = p.length, w = []; let W = 0; for (let k = -3 * r; k <= 3 * r; k++) { const v = Math.exp(-k * k / 2 / r / r); w.push([k, v]); W += v; } return p.map((_, i) => { let x = 0, y = 0; for (const [k, v] of w) { const q = p[(i + k + 3 * n) % n]; x += q[0] * v; y += q[1] * v; } return [x / W, y / W]; }); };

// main: the outline the light follows, y up, any unit. rest: other outlines, drawn dim. Everything else is optional.
export function outline({ main, rest = [], frame, soft = 0, lap = 4.6, ease = 1, laps = 2, start = V ? 'right' : 'top', clockwise = true, width = 640, height = V ? 640 : 470, right = 1830, lapLabel = 'once around', ...o }) {
  if (signed(main) > 0 === clockwise) main = main.slice().reverse();
  const [a, b, c, d] = frame || box([main, ...rest]), k = Math.min(width / (b - a), height / (d - c)), w = (b - a) * k, cx = V ? MID : right - Math.max(w, 420) / 2, to = ([x, y]) => [cx + (x - (a + b) / 2) * k, CY - (y - (c + d) / 2) * k];
  let P = main.map(to); const N = Math.max(600, Math.round(len(P) / 1.2)); P = soften(resample(P, N), soft);
  let i0 = 0; if (start === 'top') P.forEach((p, i) => { if (p[1] < P[i0][1] - .01) i0 = i; }); else if (start === 'right') P.forEach((p, i) => { if (p[0] > P[i0][0] + .01) i0 = i; }); P = P.slice(i0).concat(P.slice(0, i0));
  const R = rest.map(r => r.map(to)), turns = t => t <= 0 ? 0 : t < ease ? t * t / 2 / ease / lap : (t - ease / 2) / lap, at = t => { const u = (turns(t) % 1) * N, i = Math.floor(u) % N, f = u - Math.floor(u), p = P[i], q = P[(i + 1) % N]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }, T = n => n * lap + ease / 2;
  const run = o.run ?? T(laps) + .35, pen = V ? PEN : Math.round(cx - w / 2 - 95);
  return { type: 'outline', pen, run, at: T(1) + .15, axis: [MID], grid: Array.from({ length: laps * 4 + 1 }, (_, i) => [i ? T(i / 4) : 0, '']), ox: t => at(t)[0], y: t => at(t)[1], outlinePx: P,
    draw(K) { for (const r of R) K.path([...r, r[0]], K.INK, 2, .3); K.fill(P, K.INK, .045); K.path([...P, P[0]], K.INK, 2.5, .38); const n = Math.min(N, Math.floor(turns(K.s) * N)); if (n > 1) K.path([...P.slice(0, n), n === N ? P[0] : at(K.s)], 'height', 4.5, .9); },
    marks(K) { for (let i = 1; i <= laps; i++) K.bracket(i > 1 ? T(i - 1) : 0, T(i), 852, lapLabel, 14, 902); }, ...o };
}

// ---- shapes ----
const poly = (n, r = 1, a0 = Math.PI / 2) => Array.from({ length: n }, (_, i) => [r * Math.cos(a0 + i * TAU / n), r * Math.sin(a0 + i * TAU / n)]);
export const curves = {                                                                                                  // u from 0 to 1 -> [x, y]; the lists are corners
  circle: u => [Math.cos(u * TAU), Math.sin(u * TAU)], ellipse: (u, a = 1.6, b = 1) => [a * Math.cos(u * TAU), b * Math.sin(u * TAU)],
  cardioid: u => { const t = u * TAU, r = 1 - Math.sin(t); return [r * Math.cos(t), r * Math.sin(t)]; }, astroid: u => [Math.cos(u * TAU) ** 3, Math.sin(u * TAU) ** 3], deltoid: u => { const t = u * TAU; return [Math.sin(2 * t) - 2 * Math.sin(t), 2 * Math.cos(t) + Math.cos(2 * t)]; },
  heart: u => { const t = u * TAU; return [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]; }, infinity: u => { const t = u * TAU, d = 1 + Math.sin(t) ** 2; return [Math.SQRT2 * Math.cos(t) / d, Math.SQRT2 * Math.sin(t) * Math.cos(t) / d]; },
  reuleaux: u => { const s = u * 3, k = Math.floor(s) % 3, V = poly(3, 1 / Math.sqrt(3)), c = V[k], a = Math.PI / 2 + k * TAU / 3 + Math.PI - Math.PI / 6 + (s - Math.floor(s)) * Math.PI / 3; return [c[0] + Math.cos(a), c[1] + Math.sin(a)]; },         // width 1
  rose: (u, n = 5) => { const t = u * (n % 2 ? Math.PI : TAU), r = Math.cos(n * t); return [r * Math.cos(t + Math.PI / 2), r * Math.sin(t + Math.PI / 2)]; }, lissajous: (u, p = 3, q = 2) => [Math.sin(q * u * TAU), Math.sin(p * u * TAU + Math.PI / 2)], superellipse: (u, n = 4) => { const c = Math.cos(u * TAU), s = Math.sin(u * TAU); return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)]; },
};
export const corners = { triangle: poly(3), square: poly(4, 1, Math.PI / 4), pentagon: poly(5), hexagon: poly(6), octagon: poly(8, 1, Math.PI / 8), star: Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? (3 - Math.sqrt(5)) / 2 : 1, a = Math.PI / 2 + i * Math.PI / 5; return [r * Math.cos(a), r * Math.sin(a)]; }) };
// shape('heart', {...}), shape('polygon', { n: 7 }), shape(u => [x, y], {...}) or shape([[x, y], ...], {...}). item.size holds the true length and area in the curve's own units
export function shape(what, { n, args = [], ...o } = {}) {
  let f = typeof what === 'function' ? what : curves[what], p = Array.isArray(what) ? what : what === 'polygon' ? poly(n) : corners[what]; if (!f && !p) throw Error(`no shape "${what}". Ready: ${[...Object.keys(curves), ...Object.keys(corners), 'polygon'].join(', ')}`);
  if (f) p = Array.from({ length: 24000 }, (_, i) => f(i / 24000, ...args)); const it = outline({ main: p, type: 'shape', ...o }); it.type = 'shape'; it.size = { length: len(p), area: Math.abs(signed(p)) }; return it;
}

// ---- countries (Natural Earth 1:50m, public domain) ----
let C; const load = () => C ??= JSON.parse(fs.readFileSync(here('./data/countries.json'))).countries;
export const findCountry = q => { const s = String(q).toLowerCase(); return Object.entries(load()).filter(([k, c]) => k.toLowerCase() === s || c.a2.toLowerCase() === s || c.name.toLowerCase() === s).concat(Object.entries(load()).filter(([, c]) => c.name.toLowerCase().includes(s))).filter((e, i, l) => l.findIndex(x => x[0] === e[0]) === i); };
const RAD = Math.PI / 180, R = 6371.0072, auth = d => (d - .1282 * Math.sin(2 * d * RAD)) * RAD;                            // equal-area sphere and latitude, so areas come out in true km2
export function geo(id, view) {                                                                                           // rings in km around the country's own centre, equal-area projection
  const f = view && here(`./data/${id}-${view}.json`); if (view && !fs.existsSync(f)) throw Error(`run: node kit/sim.mjs mapview ${id} ${view}`); const c = view ? JSON.parse(fs.readFileSync(f)) : load()[id]; if (!c) throw Error(`no country ${id}`); const unit = c.unit || 100;
  const rings = c.rings.map(r => { let x = 0, y = 0; const p = []; for (let i = 1; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; p.push([x / unit * RAD, auth(y / unit)]); } return { hole: r[0] === 1, p }; });
  const project = (l0, f0) => rings.map(r => ({ hole: r.hole, p: r.p.map(([l, f]) => { const k = R * Math.sqrt(2 / (1 + Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l - l0))); return [k * Math.cos(f) * Math.sin(l - l0), k * (Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l - l0))]; }) }));
  const mid = p => { let x = 0, y = 0, z = 0; for (const [l, f] of p) { x += Math.cos(f) * Math.cos(l); y += Math.cos(f) * Math.sin(l); z += Math.sin(f); } return [Math.atan2(y, x), Math.atan2(z, Math.hypot(x, y))]; };
  const big = rings.reduce((m, r, i) => r.p.length > rings[m].p.length ? i : m, 0); let Q = project(...mid(rings[big].p)), A = Q.map(r => Math.abs(signed(r.p))); const m = A.reduce((b, v, i) => !Q[i].hole && v > A[b] ? i : b, 0); Q = project(...mid(rings[m].p)); A = Q.map(r => Math.abs(signed(r.p)));
  return { name: c.name, main: Q[m].p, others: Q.filter((r, i) => i !== m), km2: Q.reduce((s, r, i) => s + (r.hole ? -1 : 1) * A[i], 0), mainKm2: A[m], km: len(Q[m].p) };
}
// country('ISL', {...}); near: how far from the main part other islands are still drawn (in sizes of the main part). item.geo.km2 is the measured area
export function country(id, { view, near = .2, title, ...o } = {}) {
  const G = geo(id, view), [a, b, c, d] = box([G.main]), m = near * Math.max(b - a, d - c), beside = (p, k, [x0, x1, y0, y1]) => { const [e, f, g, h] = box([p]); return e > x0 - k && f < x1 + k && g > y0 - k && h < y1 + k; }, touch = G.others.map(r => r.p).filter(p => beside(p, m + Math.max(b - a, d - c) * near, [a, b, c, d]) && (([e, f, g, h]) => e < b + m && f > a - m && g < d + m && h > c - m)(box([p])));
  const frame = box([G.main, ...touch.filter(p => Math.abs(signed(p)) > .004 * G.mainKm2)]), rest = touch.filter(p => beside(p, .01 * (b - a), frame)), it = outline({ main: G.main, rest, frame, soft: 1, title: title ?? G.name, ...o }); it.type = 'country'; it.geo = G; return it;       // big islands widen the picture, stray specks outside it are left out
}

// ---- symbols ----
let F; const font = f => { if (f) return opentype.loadSync(f); return F ??= opentype.loadSync(fileURLToPath(here('./fonts/symbols.ttf'))); };
export function glyph(ch, file) { const ft = font(file), g = ft.charToGlyph(ch); if (!g || g.index === 0) throw Error(`the symbol font has no "${ch}": pass { font: 'path/to/font.ttf' }`); const S = [], q = 24; let p = [], x = 0, y = 0;
  for (const c of g.getPath(0, 0, 1000).commands) { if (c.type === 'M') { p = [[c.x, -c.y]]; S.push(p); } else if (c.type === 'L') p.push([c.x, -c.y]); else if (c.type === 'Q') for (let i = 1; i <= q; i++) { const u = i / q, v = 1 - u; p.push([v * v * x + 2 * v * u * c.x1 + u * u * c.x, -(v * v * y + 2 * v * u * c.y1 + u * u * c.y)]); } else if (c.type === 'C') for (let i = 1; i <= q; i++) { const u = i / q, v = 1 - u; p.push([v ** 3 * x + 3 * v * v * u * c.x1 + 3 * v * u * u * c.x2 + u ** 3 * c.x, -(v ** 3 * y + 3 * v * v * u * c.y1 + 3 * v * u * u * c.y2 + u ** 3 * c.y)]); } if (c.type !== 'Z') { x = c.x; y = c.y; } }
  return S.filter(s => s.length > 2).sort((a, b) => len(b) - len(a)); }
// symbol('π', {...}): the light follows the longest outline of the glyph; part: 1, 2... picks another one
export function symbol(ch, { font: file, part = 0, ...o } = {}) { const S = glyph(ch, file), it = outline({ main: S[part], rest: S.filter((_, i) => i !== part), title: ch, ...o }); it.type = 'symbol'; return it; }
