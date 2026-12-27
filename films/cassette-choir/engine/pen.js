// Drawing primitives: one ink, one line weight, one isometric world -> screen function.
export const INK = '#1f1512';
export const PAL = {
  bg: '#FFB45C', shadow: '#E08E3A',
  top: '#F7E6C8', topHi: '#FFF6E2', left: '#D9B98C', right: '#A98260',
  dark: '#4A3630', darkL: '#6A5046', darkR: '#33241F', hole: '#241814',
  body2: '#8A6A50', edge: '#EBD2AA', keyL: '#E3CFAE', keyR: '#B99B78', keyB: '#EADBBF', recR: '#8E2417', recB: '#FF8A70', shell: '#5C463E', shellB: '#8A6E62', foot: '#6E564C', dot: '#C9A982', s1: '#E8472F', s2: '#FF9C6E', s3: '#FFD08A', meter: '#FFC0AE', sub: '#8A6643', needle: '#E8472F', led: '#E8472F',
  red: '#E8472F', redD: '#B22F1E', white: '#FFFDF6', tape: '#5A3A2C', tapeHi: '#9A6B50',
};
export const LW = 2.6;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const TAU = Math.PI * 2;
const C30 = Math.cos(Math.PI / 6);

export class World {
  constructor(ctx, ox, oy, s) { this.c = ctx; this.ox = ox; this.oy = oy; this.s = s; }
  p(x, y, z = 0) { return [this.ox + (x - y) * C30 * this.s, this.oy + ((x + y) * .5 - z) * this.s]; }
  poly(pts, close = true) { const c = this.c; c.beginPath(); pts.forEach((q, i) => { const [X, Y] = this.p(...q); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); if (close) c.closePath(); }
  // run fn with canvas units = world units lying on a face; paths stay in screen space afterwards
  on(face, at, fn) {
    const c = this.c, s = this.s, k = C30 * s;
    c.save();
    if (face === 'top') { const [e, f] = this.p(0, 0, at); c.transform(k, .5 * s, -k, .5 * s, e, f); }        // u = x, v = y
    if (face === 'left') { const [e, f] = this.p(0, at, 0); c.transform(k, .5 * s, 0, s, e, f); }               // u = x, v = -z
    if (face === 'right') { const [e, f] = this.p(at, 0, 0); c.transform(k, -.5 * s, 0, s, e, f); }             // u = -y, v = -z
    fn(c); c.restore();
  }
  // path built on a face, then filled and stroked at constant screen weight
  shape(face, at, fn, st) { this.c.beginPath(); this.on(face, at, fn); paint(this.c, st); }
}
export function paint(c, { fill, ink = INK, lw = LW, rule } = {}) {
  if (fill) { c.fillStyle = fill; rule ? c.fill(rule) : c.fill(); }
  if (lw) { c.strokeStyle = ink; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
}
export const rr = (c, x, y, w, h, r) => { c.roundRect(x, y, w, h, r); };

// rounded box: right wall, left wall, a lit corner between them, top with an inner bevel line
export function rbox(W, { x0, y0, x1, y1, z0, z1, r = .3, top, left, right, edge, bevel = 0, bevelInk = '#ffffff', lw = LW }) {
  const c = W.c, pts = [], N = 8;
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), a]); } };
  const q = Math.PI / 4;
  arc(x1 - r, y0 + r, -q, 0); const s1 = pts.length;
  arc(x1 - r, y1 - r, 0, 2 * q); const s2 = pts.length;
  arc(x0 + r, y1 - r, 2 * q, 3 * q);
  const wall = (a, b) => [...pts.slice(a, b).map(p => [p[0], p[1], z1]), ...pts.slice(a, b).reverse().map(p => [p[0], p[1], z0])];
  W.poly(wall(0, pts.length)); paint(c, { fill: left, lw: 0 });
  W.poly(wall(0, s1 + 4)); paint(c, { fill: right, lw: 0 });
  if (edge) { W.poly(wall(s1 + 2, s1 + 7)); paint(c, { fill: edge, lw: 0 }); }
  W.poly(wall(0, pts.length)); paint(c, { lw });
  W.shape('top', z1, k => rr(k, x0, y0, x1 - x0, y1 - y0, r), { fill: top, lw });
  if (bevel) W.shape('top', z1, k => rr(k, x0 + bevel, y0 + bevel, x1 - x0 - 2 * bevel, y1 - y0 - 2 * bevel, Math.max(.02, r - bevel * .6)), { lw: LW * .7, ink: bevelInk });
}
// recess cut into a top face
export function recess(W, x0, y0, x1, y1, z, d, r, { floor, wallY, wallX }, inside) {
  const c = W.c; c.save(); c.beginPath(); W.on('top', z, k => rr(k, x0, y0, x1 - x0, y1 - y0, r)); c.clip();
  W.poly([[x0, y0, z - d], [x1, y0, z - d], [x1, y1, z - d], [x0, y1, z - d]]); paint(c, { fill: floor, lw: 0 });
  W.poly([[x0, y0, z], [x1, y0, z], [x1, y0, z - d], [x0, y0, z - d]]); paint(c, { fill: wallY, lw: LW * .7 });
  W.poly([[x0, y0, z], [x0, y1, z], [x0, y1, z - d], [x0, y0, z - d]]); paint(c, { fill: wallX, lw: LW * .7 });
  inside && inside(); c.restore();
  W.shape('top', z, k => rr(k, x0, y0, x1 - x0, y1 - y0, r), {});
}
// closed / open Catmull-Rom through screen points, added to a Path2D
export function spline(path, p, closed = true, T = 1) {
  const n = p.length, g = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  path.moveTo(...p[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2);
    path.bezierCurveTo(b[0] + (d[0] - a[0]) / 6 * T, b[1] + (d[1] - a[1]) / 6 * T, d[0] - (e[0] - b[0]) / 6 * T, d[1] - (e[1] - b[1]) / 6 * T, d[0], d[1]);
  }
  if (closed) path.closePath();
  return path;
}
// a tube with an even outline
export function tube(c, pts, w, col, { hi, lw = LW, cap = 'round', closed = false } = {}) {
  const P = spline(new Path2D(), pts, closed); c.lineJoin = 'round'; c.lineCap = cap;
  c.strokeStyle = INK; c.lineWidth = w + 2 * lw; c.stroke(P);
  c.strokeStyle = col; c.lineWidth = w; c.stroke(P);
  if (hi) { c.save(); c.translate(-w * .2, -w * .22); c.strokeStyle = hi; c.lineWidth = w * .2; c.stroke(P); c.restore(); }
}

// tint every part of the machine from the background's own hue
export function theme(bg, sh) {
  const n = parseInt(bg.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1;
  const H = ((mx === r ? (g - b) / d + 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360, h = (s, l) => { s /= 100; l /= 100; const f = q => { const k = (q + H / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  Object.assign(PAL, { bg, shadow: sh, top: h(32, 86), topHi: h(40, 95), left: h(20, 68), right: h(18, 49), dark: h(16, 24), darkL: h(14, 38), darkR: h(18, 15), hole: h(20, 9), body2: h(18, 40), edge: h(26, 78), keyL: h(18, 76), keyR: h(16, 56), keyB: h(24, 86), red: '#141216', redD: '#0a090b', recR: '#000000', recB: '#5a5660', shell: h(14, 32), shellB: h(14, 48), foot: h(14, 42), dot: h(20, 70), s1: '#141216', s2: h(60, 58), s3: h(60, 78), meter: h(50, 80), sub: h(20, 36), needle: '#141216', led: '#ffffff', white: '#ffffff' });
}
