// The cassette player: 12 x 8.4 x 2.3 world units, keys along the front left edge, carrying handle raised at the back.
import { INK, LW, PAL, World, rbox, recess, paint, rr, lerp, clamp, TAU, spline, tube } from './pen.js';
export const M = { L: 12, D: 8.4, H: 2.3, step: 6.5, low: 1.5, bar: 7.7, by: .4, lit: .6 };
export const KEYS = ['rec', 'play', 'rew', 'ff', 'stop', 'pause'];
const KW = 1.86, KX = i => .42 + i * KW;
export const keyTop = (i, press = 0) => [KX(i) + KW / 2 - .04, 7.5, lerp(2.5, 1.86, press)];
// height of the bar at x: sag pulls it down, most under Bo
export const barZ = (x, sag = 0) => { const u = clamp(x / M.L), g = Math.sin(Math.PI * Math.pow(u, 1.35)); return M.bar - sag * g; };
const barPts = (W, sag, z = barZ) => { const p = []; const x0 = .35, x1 = M.L - .35, r = .9; p.push([x0, M.by, M.H]); p.push([x0, M.by, M.bar - r - .5]); p.push([x0 + .04, M.by, M.bar - .62]); p.push([x0 + .32, M.by, M.bar - .16 - sag * .05]); for (let i = 0; i <= 14; i++) { const x = lerp(x0 + 1, x1 - 1, i / 14); p.push([x, M.by, barZ(x, sag)]); } p.push([x1 - .32, M.by, M.bar - .16 - sag * .05]); p.push([x1 - .04, M.by, M.bar - .62]); p.push([x1, M.by, M.bar - r - .5]); p.push([x1, M.by, M.H]); return p; };

export const onGround = (W, x, y, z) => W.p(x, y - z * M.lit, 0);
export function shadows(W, st, col = PAL.shadow) {
  const c = W.c; c.fillStyle = c.strokeStyle = col; const h = M.H * M.lit;
  W.poly([[0, M.D, 0], [0, -h, 0], [M.L, -h, 0], [M.L, M.D - h * .4, 0], [M.L, M.D, 0]]); c.lineJoin = 'round'; c.lineWidth = 16; c.fill(); c.stroke();
  const p = spline(new Path2D(), barPts(W, st.sag || 0).map(q => onGround(W, ...q)), false); c.lineWidth = W.s * .5; c.stroke(p);
}
export const groundBlob = (W, x, y, z, R, k = 1, col = PAL.shadow) => { const c = W.c, [X, Y] = onGround(W, x, y, z + R / W.s * .7); c.fillStyle = col; c.beginPath(); c.ellipse(X, Y, R * 1.1, R * .66 * k, .32, 0, TAU); c.fill(); };

export function machine(W, st = {}) {
  const c = W.c, { L, D, H, step, low } = M, press = st.press || {};
  // shell: dark base, cream body, a low shelf for the keys
  rbox(W, { x0: .12, y0: .12, x1: L - .12, y1: D - .12, z0: 0, z1: .5, r: .4, top: PAL.dark, left: PAL.dark, right: PAL.darkR });
  rbox(W, { x0: 0, y0: 0, x1: L, y1: D, z0: .5, z1: low, r: .5, top: PAL.dark, left: PAL.left, right: PAL.right, edge: '#EBD2AA' });
  // front left wall: name plate and a row of slots
  W.on('left', D, k => { k.textAlign = 'left'; k.font = '700 .62px "Lilita One"'; k.textBaseline = 'middle'; k.fillStyle = INK; const nm = st.brand || 'RIBBIT', nw = k.measureText(nm).width; k.fillText(nm, .95, -.98); k.font = '400 .4px "Lilita One"'; k.fillStyle = '#8A6643'; k.fillText('RC-5', 1.2 + nw, -.94); });
  for (let i = 0; i < 16; i++) W.shape('left', D, k => rr(k, 6.2 + i * .32, -1.22, .13, .5, .06), { fill: PAL.darkL, lw: LW * .55 });
  // right wall: volume wheel, sockets
  const f = W.p;
  W.shape('right', L, k => rr(k, -3.9, -1.24, 1.5, .52, .12), { fill: PAL.hole });
  for (let i = 0; i < 9; i++) W.shape('right', L, k => rr(k, -3.82 + i * .16, -1.17, .09, .38, .03), { fill: PAL.top, lw: LW * .5 });
  [[-5.0, .19], [-5.7, .19]].forEach(([u, r]) => { W.shape('right', L, k => k.arc(u, -.98, r + .08, 0, TAU), { fill: PAL.darkL }); W.shape('right', L, k => k.arc(u, -.98, r * .6, 0, TAU), { fill: PAL.hole, lw: 0 }); });
  // upper body
  rbox(W, { x0: 0, y0: 0, x1: L, y1: step, z0: low, z1: H, r: .5, top: PAL.top, left: '#8A6A50', right: PAL.right, bevel: .2, bevelInk: PAL.topHi });
  speaker(W); bay(W, st); trims(W, st);
  for (let i = 0; i < 6; i++) key(W, i, press[KEYS[i]] || 0);
  bar(W, st);
}
function key(W, i, pr) {
  const n = KEYS[i], x = KX(i), z1 = lerp(2.5, 1.86, pr), red = n === 'rec';
  rbox(W, { x0: x, y0: 6.72, x1: x + KW - .1, y1: 8.28, z0: M.low, z1, r: .16, top: red ? PAL.red : PAL.white, left: red ? PAL.redD : '#E3CFAE', right: red ? '#8E2417' : '#B99B78', bevel: .13, bevelInk: red ? '#FF8A70' : '#EADBBF' });
  const cx = x + KW / 2 - .05, cy = 7.5, col = red ? PAL.white : INK;
  W.on('top', z1, k => { k.fillStyle = col; const tri = (u, d, s = .34) => { k.beginPath(); k.moveTo(u - d * s * 1.05, cy - s * .8); k.lineTo(u + d * s * 1.55, cy); k.lineTo(u - d * s * 1.05, cy + s * .8); k.closePath(); k.fill(); };
    if (n === 'rec') { k.beginPath(); k.arc(cx, cy, .3, 0, TAU); k.fill(); }
    if (n === 'play') tri(cx - .06, 1, .42);
    if (n === 'rew') { tri(cx - .2, -1, .28); tri(cx + .5, -1, .28); }
    if (n === 'ff') { tri(cx - .5, 1, .28); tri(cx + .2, 1, .28); }
    if (n === 'stop') k.fillRect(cx - .28, cy - .28, .56, .56);
    if (n === 'pause') { k.fillRect(cx - .3, cy - .32, .2, .64); k.fillRect(cx + .1, cy - .32, .2, .64); } });
}
function speaker(W) {
  const z = M.H; W.shape('top', z, k => rr(k, .7, 1.35, 3.75, 4.5, .4), { fill: PAL.left });
  W.c.save(); W.c.beginPath(); W.on('top', z, k => rr(k, .7, 1.35, 3.75, 4.5, .4)); W.c.clip();
  for (let j = 0; j < 11; j++) for (let i = 0; i < 9; i++) { const u = 1.0 + i * .394, v = 1.62 + j * .396; W.shape('top', z, k => k.arc(u, v, .125, 0, TAU), { fill: PAL.darkR, lw: 0 }); }
  W.c.restore(); W.shape('top', z, k => rr(k, .7, 1.35, 3.75, 4.5, .4), {});
}
function trims(W, st) {
  const z = M.H;
  // tape counter
  W.shape('top', z, k => rr(k, 5.2, .52, 1.9, .72, .1), { fill: PAL.hole });
  String(st.count ?? 42).padStart(3, '0').slice(-3).split('').forEach((d, i) => { W.shape('top', z, k => rr(k, 5.3 + i * .58, .6, .52, .56, .05), { fill: PAL.white, lw: LW * .5 }); W.on('top', z, k => { k.font = '700 .5px "Lilita One"'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = INK; k.fillText(d, 5.56 + i * .58, .9); }); });
  W.shape('top', z, k => k.arc(7.55, .88, .15, 0, TAU), { fill: PAL.darkL, lw: LW * .7 });
  // level meter
  W.shape('top', z, k => rr(k, 8.2, .48, 2.3, .8, .12), { fill: PAL.white }); const a = lerp(-1.0, 1.0, st.level ?? .7);
  W.c.save(); W.c.beginPath(); W.on('top', z, k => rr(k, 8.2, .48, 2.3, .8, .12)); W.c.clip(); W.shape('top', z, k => { k.moveTo(9.9, .48); k.lineTo(10.5, .48); k.lineTo(10.5, 1.28); k.lineTo(9.62, 1.28); }, { fill: '#FFC0AE', lw: 0 });
  W.shape('top', z, k => { k.moveTo(9.35, 1.7); k.lineTo(9.35 + Math.sin(a) * 1.15, 1.7 - Math.cos(a) * 1.05); }, { ink: PAL.red, lw: LW * 1.1 });
  for (let i = 0; i < 7; i++) { const b = lerp(-1.05, 1.05, i / 6); W.shape('top', z, k => { k.moveTo(9.35 + Math.sin(b) * 1.0, 1.72 - Math.cos(b) * 1.0); k.lineTo(9.35 + Math.sin(b) * 1.12, 1.72 - Math.cos(b) * 1.14); }, { lw: LW * .6 }); } W.c.restore(); W.shape('top', z, k => rr(k, 8.2, .48, 2.3, .8, .12), {});
  W.shape('top', z, k => k.arc(11.1, .88, .17, 0, TAU), { fill: st.on === false ? '#8d5b4b' : PAL.red });
  // microphone slots and screws
  for (let i = 0; i < 5; i++) W.shape('top', z, k => rr(k, 1.0 + i * .26, .62, .12, .42, .06), { fill: PAL.darkR, lw: 0 });
}
function bay(W, st) {
  const z = M.H, x0 = 4.95, y0 = 1.65, x1 = 11.45, y1 = 5.95, d = .42;
  recess(W, x0, y0, x1, y1, z, d, .28, { floor: PAL.hole, wallY: PAL.dark, wallX: PAL.darkR }, () => {
    if (st.cassette !== false) cassette(W, x0 + .42, y0 + .4, z - d, st);
    if (st.glass !== false) { const c = W.c; c.save(); W.shape('top', z, k => { k.moveTo(8.7, y0); k.lineTo(9.7, y0); k.lineTo(7.5, y1); k.lineTo(6.5, y1); k.closePath(); k.moveTo(10.05, y0); k.lineTo(10.35, y0); k.lineTo(8.15, y1); k.lineTo(7.85, y1); k.closePath(); }, { fill: 'rgba(255,255,255,.2)', lw: 0 }); c.restore(); }
  });
}
export function cassette(W, x, y, z, st = {}) {
  const w = 5.66, h = 3.5, t = .3, zt = z + t, ph = st.reel || 0, q = st.progress ?? .3;
  rbox(W, { x0: x, y0: y, x1: x + w, y1: y + h, z0: z, z1: zt, r: .2, top: '#5C463E', left: PAL.dark, right: PAL.darkR, bevel: .1, bevelInk: '#8A6E62' });
  W.shape('top', zt, k => rr(k, x + .34, y + .26, w - .68, 2.28, .14), { fill: PAL.white });
  [[PAL.red, 1.18, .3], ['#FF9C6E', 1.48, .2], ['#FFD08A', 1.68, .2]].forEach(([f, v, g]) => W.shape('top', zt, k => k.rect(x + .34, y + v, w - .68, g), { fill: f, lw: 0 }));
  W.shape('top', zt, k => rr(k, x + .34, y + .26, w - .68, 2.28, .14), {});
  W.on('top', zt, k => { k.fillStyle = INK; k.textAlign = 'left'; k.textBaseline = 'middle'; k.font = '400 .62px "Lilita One"'; k.fillText('CHOIR MIX', x + .62, y + .74); k.font = '400 .56px "Lilita One"'; k.fillStyle = PAL.red; k.fillText('A', x + 4.72, y + .74); });
  // window with the two tape packs
  const wx = x + 1.18, wy = y + 1.12, ww = 3.3, wh = 1.16, hy = wy + wh / 2, hx = [x + 1.72, x + 3.94];
  W.shape('top', zt, k => rr(k, wx, wy, ww, wh, .56), { fill: '#3B2A25' });
  W.c.save(); W.c.beginPath(); W.on('top', zt, k => rr(k, wx, wy, ww, wh, .56)); W.c.clip(); [lerp(1.35, .62, q), lerp(.62, 1.35, q)].forEach((r, i) => W.shape('top', zt, k => k.arc(hx[i], hy, r, 0, TAU), { fill: PAL.tape, ink: '#2b1a14', lw: LW * .7 })); W.c.restore(); W.shape('top', zt, k => rr(k, wx, wy, ww, wh, .56), {});
  hx.forEach((u, i) => { W.shape('top', zt, k => k.arc(u, hy, .46, 0, TAU), { fill: PAL.white }); W.shape('top', zt, k => k.arc(u, hy, .31, 0, TAU), { fill: PAL.hole, lw: LW * .7 }); if (st.spin) { W.shape('top', zt, k => k.arc(u, hy, .22, 0, TAU), { ink: PAL.white, lw: 3 }); } else for (let j = 0; j < 6; j++) { const a = ph * (i ? 1 : .85) + j / 6 * TAU; W.shape('top', zt, k => { k.moveTo(u + Math.cos(a) * .33, hy + Math.sin(a) * .33); k.lineTo(u + Math.cos(a) * .18, hy + Math.sin(a) * .18); }, { ink: PAL.white, lw: 5 }); } });
  // foot of the shell
  W.shape('top', zt, k => { k.moveTo(x + 1.0, y + h); k.lineTo(x + 1.2, y + 2.76); k.lineTo(x + w - 1.2, y + 2.76); k.lineTo(x + w - 1.0, y + h); }, { fill: '#6E564C', lw: LW * .8 });
  [1.55, 2.3, 3.36, 4.1].forEach((u, i) => W.shape('top', zt, k => k.arc(x + u, y + 3.12, i % 3 ? .1 : .13, 0, TAU), { fill: PAL.hole, lw: 0 }));
  [[.17, .17], [w - .17, .17], [.17, h - .17], [w - .17, h - .17]].forEach(([u, v]) => W.shape('top', zt, k => k.arc(x + u, y + v, .07, 0, TAU), { fill: '#C9A982', lw: 0 }));
}
function bar(W, st) {
  const c = W.c, sag = st.sag || 0, P = barPts(W, sag).map(q => W.p(...q));
  [[.35], [M.L - .35]].forEach(([x]) => rbox(W, { x0: x - .34, y0: M.by - .3, x1: x + .34, y1: M.by + .34, z0: M.H, z1: M.H + .42, r: .14, top: PAL.darkL, left: PAL.dark, right: PAL.darkR }));
  tube(c, P, W.s * .34, PAL.dark, { hi: PAL.darkL });
  const g = []; for (let i = 0; i <= 12; i++) { const x = lerp(1.35, 10.7, i / 12); g.push(W.p(x, M.by, barZ(x, sag))); }
  tube(c, g, W.s * .56, PAL.dark, { hi: '#8A6E62' });
  c.strokeStyle = PAL.darkR; c.lineWidth = LW * .8; for (let i = 1; i < 44; i++) { const x = lerp(1.35, 10.7, i / 44), [X, Y] = W.p(x, M.by, barZ(x, sag)); c.beginPath(); c.moveTo(X + 3, Y - W.s * .1); c.lineTo(X + 3, Y + W.s * .25); c.stroke(); }
}
