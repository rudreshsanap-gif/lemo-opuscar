// Loose props: the tape ribbon, the pencil, impact ticks
import { INK, LW, PAL, World, spline, TAU, lerp } from './pen.js';
// flat tape: its width and visible side follow the direction, so curls read as a twisting ribbon; later parts cover earlier ones
export function ribbon(c, pts, { w = 21, flat = 0, phase = .5 } = {}) {
  const S = [], g = i => pts[Math.max(0, Math.min(pts.length - 1, i))], q = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  for (let i = 0; i < pts.length - 1; i++) { const [A, B, D, E] = [g(i - 1), g(i), g(i + 1), g(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(D[0] - B[0], D[1] - B[1]) / 5)); for (let j = 0; j < n; j++) S.push([q(A[0], B[0], D[0], E[0], j / n), q(A[1], B[1], D[1], E[1], j / n)]); }
  S.push(pts[pts.length - 1]);
  const E = S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], th = Math.atan2(b[1] - a[1], b[0] - a[0]), k = Math.cos(th - phase), hw = flat ? w / 2 : w / 2 * (.24 + .76 * Math.abs(k)); return { p, nx: -Math.sin(th) * hw, ny: Math.cos(th) * hw, side: flat || k > 0 }; });
  c.lineCap = c.lineJoin = 'round';
  const at = (e, s, m = 1) => [e.p[0] + e.nx * s * m, e.p[1] + e.ny * s * m];
  for (let i = 0; i < E.length - 1; i++) {
    const a = E[i], b = E[i + 1], z = E[Math.max(0, i - 1)]; c.fillStyle = a.side ? PAL.tape : PAL.tapeHi;
    c.beginPath(); c.moveTo(...at(z, 1)); c.lineTo(...at(b, 1)); c.lineTo(...at(b, -1)); c.lineTo(...at(z, -1)); c.fill();
    c.strokeStyle = INK; c.lineWidth = LW; c.beginPath(); c.moveTo(...at(z, 1)); c.lineTo(...at(a, 1)); c.lineTo(...at(b, 1)); c.moveTo(...at(z, -1)); c.lineTo(...at(a, -1)); c.lineTo(...at(b, -1)); c.stroke();
    if (a.side) { c.strokeStyle = PAL.tapeHi; c.lineWidth = LW * .8; c.beginPath(); c.lineCap = 'butt'; c.moveTo(...at(z, -.35)); c.lineTo(...at(a, -.35)); c.lineTo(...at(b, -.35)); c.stroke(); c.lineCap = 'round'; }
  }
  [E[0], E[E.length - 1]].forEach(e => { c.strokeStyle = INK; c.lineWidth = LW; c.beginPath(); c.moveTo(...at(e, 1)); c.lineTo(...at(e, -1)); c.stroke(); });
}
// loose curls along a path: points circle around it
export const curl = (path, turns, r, ph = 0) => { const n = Math.ceil(turns * 16), out = []; for (let i = 0; i <= n; i++) { const u = i / n, f = u * (path.length - 1), j = Math.min(path.length - 2, Math.floor(f)), t = f - j, e = Math.min(1, u * 4, (1 - u) * 5), a = ph + u * turns * TAU, R = typeof r === 'function' ? r(u) : r; out.push([lerp(path[j][0], path[j + 1][0], t) + Math.cos(a) * R * e, lerp(path[j][1], path[j + 1][1], t) + Math.sin(a) * R * .8 * e]); } return out; };
// half a loop round a frog: front = the visible half
export const loop = (c, f, up, rx, ry, tilt, front, w = 15) => { const a = []; for (let i = 0; i <= 14; i++) { const t = (front ? 0 : Math.PI) + i / 14 * Math.PI, x = Math.cos(t) * rx, y = -Math.sin(t) * ry; a.push(f.P(x, up + y + x * tilt)); } ribbon(c, a, { w, flat: 1 }); };
export function pencil(c, x, y, len, ang, w = 26) {
  c.save(); c.translate(x, y); c.rotate(ang); c.lineJoin = 'round';
  const st = (f, fn, lw = LW) => { c.beginPath(); fn(); c.closePath(); c.fillStyle = f; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } };
  const tip = 44, h = w / 2;
  st('#F3D9A8', () => { c.moveTo(0, 0); c.lineTo(-h, -tip); c.lineTo(h, -tip); }); st(INK, () => { c.moveTo(0, 0); c.lineTo(-h * .34, -tip * .34); c.lineTo(h * .34, -tip * .34); }, 0);
  st(PAL.red, () => c.rect(-h, -len + 40, w, len - 40 - tip)); st('#FF7A5C', () => c.rect(-h, -len + 40, w * .3, len - 40 - tip), 0); st(PAL.redD, () => c.rect(h - w * .3, -len + 40, w * .3, len - 40 - tip), 0);
  c.beginPath(); c.rect(-h, -len + 40, w, len - 40 - tip); c.strokeStyle = INK; c.lineWidth = LW; c.stroke();
  st('#E9C46A', () => c.rect(-h - 1, -len + 22, w + 2, 20)); c.beginPath(); c.moveTo(-h, -len + 29); c.lineTo(h, -len + 29); c.moveTo(-h, -len + 35); c.lineTo(h, -len + 35); c.lineWidth = LW * .7; c.stroke();
  st('#FF9FB0', () => c.roundRect(-h, -len, w, 23, [9, 9, 2, 2])); c.restore();
}
export function ticks(c, x, y, list, { r0 = 60, col = PAL.white, w = 6, ky = .6 } = {}) { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = w; list.forEach(([a, l, r = r0]) => { c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * ky); c.lineTo(x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l) * ky); c.stroke(); }); }
