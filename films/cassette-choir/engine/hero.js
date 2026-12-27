// Round 3: one character repeated. One body colour + white + solid black, a blank stare, one bold black part.
import { LW, clamp, lerp, TAU, spline } from './pen.js';
const K0 = '#0d0b0e', W0 = '#ffffff';
export const HERO = {
  sheep: { bg: '#35B56A', sh: '#23924F', skin: W0, shade: '#CBEBD7', r2: .9, hh: .5 },
  duck: { bg: '#4B7BFF', sh: '#345CD0', skin: '#FFE14A', shade: '#F2B92C', r2: .74, hh: .82 },
  panda: { bg: '#FF5B45', sh: '#D43C2A', skin: W0, shade: '#FFD2C8', r2: .9, hh: .5 },
  cat: { bg: '#FFC928', sh: '#E5A30C', skin: K0, shade: K0, r2: .8, hh: .56, line: '#6d6a78' },
  ghost: { bg: '#8A5CF6', sh: '#6B3FD6', skin: W0, shade: '#DCCEFF', r2: .8, hh: .8 },
  devil: { bg: '#8FE3CF', sh: '#62C2AB', skin: '#F2402F', shade: '#C42A1E', r2: .86, hh: .5 },
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const cap = (x, y, r1, r2, h) => { x = Math.abs(x); const b = (r1 - r2) / h, a = Math.sqrt(Math.max(0, 1 - b * b)), k = -b * x + a * y; if (k < 0) return Math.hypot(x, y) - r1; if (k > a * h) return Math.hypot(x, y - h) - r2; return a * x + b * y - r1; };
const FL = .8;
export function hero(c, kind, o = {}) {
  const H = HERO[kind], R = o.R || 100, lw = o.lw || LW, skin = o.skin || H.skin, INK = K0, LINE = H.line || K0;
  const k = o.k ?? 1, wx = o.wx ?? 1 / Math.pow(k, .6), lean = o.lean || 0, rot = o.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot), yaw = o.yaw || 0, open = o.open || 0, lid = o.lid || 0, piv = o.pivot || 0;
  const legs = kind === 'sheep' ? .26 : kind === 'ghost' ? .3 : 0;
  const P = (x, u) => { let X = x * wx, y = (u + legs) * k; X += lean * y * y * .3; y -= piv; return [o.x + R * (X * cr + y * sr), o.y - R * (y * cr - X * sr + piv)]; };
  const top = FL + H.hh + H.r2, bodyF = (x, u) => -smin(-cap(x, u - FL, 1, H.r2, H.hh), u, .34);
  const hw = u => { u = clamp(u, .02, top - .02); let a = 0, b = 1.5; for (let j = 0; j < 14; j++) { const m = (a + b) / 2; bodyF(m, u) > 0 ? b = m : a = m; } return a; };
  const at = (th, u, m = 1) => { const a = yaw + th, d = Math.cos(a); return { x: Math.sin(a) * hw(u) * m, u: u - .07 * d * m, d, a }; };
  const ink = (p, w = lw, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }, fill = (p, f) => { c.fillStyle = f; c.fill(p); };
  const ell = (x, u, rx, ry, ang = 0, n = 24) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, p = Math.cos(t) * rx, q = Math.sin(t) * ry; a.push(P(x + p * Math.cos(ang) - q * Math.sin(ang), u + p * Math.sin(ang) + q * Math.cos(ang))); } return spline(new Path2D(), a); };
  const poly = (pts, r = 0) => { const p = new Path2D(), q = pts.map(z => P(...z)), n = q.length; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n], d = q[(i + 2) % n], m = r / 2; const s = [lerp(a[0], b[0], m), lerp(a[1], b[1], m)], e = [lerp(a[0], b[0], 1 - m), lerp(a[1], b[1], 1 - m)]; i ? p.lineTo(...s) : p.moveTo(...s); p.lineTo(...e); p.quadraticCurveTo(...b, lerp(b[0], d[0], m), lerp(b[1], d[1], m)); } p.closePath(); return p; };
  const curve = (pts) => spline(new Path2D(), pts.map(z => P(...z)), false);

  // outline
  const extra = [];
  if (kind === 'sheep') for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + .24 + (o.wob || 0), rx = .84, ry = top * .5 - .12; extra.push([Math.cos(a) * rx, top * .5 + Math.sin(a) * ry, .31, .05]); }
  const F = (x, u) => extra.reduce((d, b) => smin(d, Math.hypot(x - b[0], u - b[1]) - b[2], b[3]), kind === 'sheep' ? Math.hypot(x / .95, (u - top * .5) / (top * .48)) - 1 : bodyF(x, u));
  const uc = top * .48, pts = [], N = kind === 'sheep' ? 200 : 96; for (let i = 0; i < N; i++) { const a = i / N * TAU, dx = Math.cos(a), dy = Math.sin(a); let r = 2.6; while (r > .05 && F(dx * r, uc + dy * r) > 0) r -= .04; let lo = r, hi = r + .04; for (let j = 0; j < 8; j++) { const m = (lo + hi) / 2; F(dx * m, uc + dy * m) > 0 ? hi = m : lo = m; } pts.push([dx * lo, uc + dy * lo]); }
  let U;
  if (kind === 'ghost') { // a sheet with a wavy hem
    const up = pts.filter(q => q[1] > .34), R0 = up.filter(q => q[0] >= 0).sort((a, b) => a[1] - b[1]), L0 = up.filter(q => q[0] < 0).sort((a, b) => b[1] - a[1]), hem = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = lerp(-1.0, 1.0, t); hem.push([x, .1 + .1 * Math.cos(t * TAU * 3.5 + (o.hem || 0)) - .1 * (1 - x * x)]); }
    U = spline(new Path2D(), [...R0, ...L0, ...hem].map(z => P(...z)), true, .9);
  } else U = spline(new Path2D(), pts.map(z => P(...z)));
  const front = Math.cos(yaw) > -.15;

  // limbs
  const armCol = kind === 'panda' || kind === 'sheep' ? K0 : skin, aU = FL + H.hh * .3 - (kind === 'panda' ? .24 : 0);
  const arm = q => { const d = Math.cos(yaw + q * 1.1), t = q < 0 ? o.armL : o.armR, sh = at(q * 1.1, aU, kind === 'sheep' ? .92 : .86), T = { up: [q * 1.36, aU + .68], out: [q * 1.62, aU + .12], in: [Math.sin(yaw + q * .4) * .8, aU - .1] }[t] || t; return { q, d, sh, T }; };
  const drawArm = A => {
    const wd = R * (kind === 'panda' ? .3 : .22);
    if (!A.T) { // resting: a drooping U
      if (A.d < .02) return; const x = A.sh.x * 1.05, h = .46, w = .125 * (.6 + .4 * A.d), u = A.sh.u + .06; const p = curve([[x - w, u], [x - w * 1.05, u - h * .6], [x - w * .1, u - h], [x + w * .95, u - h * .62], [x + w, u]]);
      if (armCol === K0 && skin !== K0) { fill(ell(x, u - h * .3, w * 1.7, h * .74, -A.q * .14), K0); } else { fill(p, skin); ink(p, lw, LINE); } return;
    }
    const a = P(A.sh.x, A.sh.u), b = P(...A.T), dx = A.T[0] - A.sh.x, du = A.T[1] - A.sh.u, m = P(A.sh.x + dx * .5 + du * .1 * A.q, A.sh.u + du * .5 - dx * .1 * A.q), t = spline(new Path2D(), [a, m, b], false), dot = r => { c.beginPath(); c.arc(...b, r, 0, TAU); c.fill(); };
    c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = kind === 'cat' ? LINE : INK; if (kind === 'cat' || kind === 'sheep') { c.lineCap = 'round'; c.lineWidth = wd; c.strokeStyle = c.fillStyle = K0; c.stroke(t); dot(wd / 2); return; } c.lineWidth = wd + 2 * lw; c.stroke(t); dot(wd / 2 + lw); c.strokeStyle = c.fillStyle = armCol; c.lineWidth = wd; c.stroke(t); dot(wd / 2);
    c.save(); if (armCol === skin) c.clip(U); else if (kind === 'sheep') { c.restore(); c.save(); } const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; c.beginPath(); c.arc(a[0] - (b[0] - a[0]) / l * wd * .1, a[1] - (b[1] - a[1]) / l * wd * .1, wd / 2 + (armCol === skin ? lw * .6 : 0), 0, TAU); c.fill(); c.restore();
  };
  const A = [arm(-1), arm(1)];

  // ---- behind
  if (kind === 'sheep') [-1, 1].forEach(q => { const x = Math.sin(yaw + q * .55) * .7; fill(poly([[x - .13, .2], [x + .13, .2], [x + .15, -.26], [x - .15, -.26]], .3), K0); });
  if (kind === 'ghost') [-1, 1].forEach(q => shoe(Math.sin(yaw + q * .5) * .74, q));
  if (kind === 'cat') { const s = Math.sin(yaw) > .1 ? -1 : 1, w = o.tail || 0; c.lineCap = 'round'; c.strokeStyle = K0; c.lineWidth = R * .2; c.stroke(curve([[s * .7, .25], [s * 1.25, .2], [s * 1.5, .62 + w], [s * 1.3, 1.02 + w], [s * 1.52, 1.4 + w]])); }
  if (kind === 'devil') { const s = Math.sin(yaw) > .1 ? -1 : 1, t = curve([[s * .7, .3], [s * 1.2, .16], [s * 1.46, .5], [s * 1.42, .92]]); ink(t, R * .1 + 2 * lw); ink(t, R * .1, skin); fill(poly([[s * 1.42 - .24, .88], [s * 1.42 + .24, .88], [s * 1.44, 1.32]], .12), K0); [-1, 1].forEach(q => { const a = at(q * 2.0, 1.0); const g = Math.sin(yaw + q * 2.0) * .8, sg = q; fill(poly([[g, 1.12], [g + sg * .5, 1.5], [g + sg * .62, 1.12], [g + sg * .46, .98], [g + sg * .44, .76], [g + sg * .26, .82], [g, .7]], .1), K0); }); }
  if (kind === 'duck') { const s = Math.sin(yaw) > .05 ? -1 : 1, p = poly([[s * .66, .74], [s * 1.12, .98], [s * 1.36, .92], [s * 1.2, .56], [s * .72, .24]], .3); ink(p, 2 * lw); fill(p, skin); }
  const ears = [-1, 1].map(q => { const th = q * (kind === 'devil' ? .62 : .8), a = yaw + th; return { q, d: Math.cos(a), x: Math.sin(a) * hw(top - .34) * (kind === 'cat' ? .74 : 1.0), a }; });
  const ear = e => {
    if (kind === 'panda') { const p = ell(e.x * 1.04, top - .2, .3 * (.62 + .38 * Math.abs(e.d)), .3); fill(p, K0); }
    if (kind === 'cat') { const w = .27, p = poly([[e.x - w, top - .42], [e.x + e.q * .12 + (e.a > 0 ? .06 : -.06), top + .3], [e.x + w, top - .42]], .1); if (!e.root) ink(p, 2.4 * lw, H.bg); fill(p, K0); }
    if (kind === 'devil') { const s = Math.sin(e.a) >= 0 ? 1 : -1, x = e.x * .92, p = new Path2D(); p.moveTo(...P(x - .19, top - .2)); p.quadraticCurveTo(...P(x - .1 + s * .1, top + .22), ...P(x + s * .34, top + .42)); p.quadraticCurveTo(...P(x + .24 + s * .1, top + .08), ...P(x + .19, top - .26)); p.closePath(); fill(p, K0); }
  };
  ears.filter(e => e.d < .55 || kind === 'cat').forEach(ear);
  A.filter(a => a.d < 0 && a.T).forEach(drawArm);
  if (['panda', 'cat', 'devil'].includes(kind)) { const col = kind === 'devil' ? skin : K0; [-1, 1].forEach(q => { const p = ell(Math.sin(yaw + q * .5) * .74, .0, .34, .15); if (kind === 'devil') ink(p, 2 * lw); fill(p, col); }); }

  // ---- body
  if (skin !== K0) ink(U, 2 * lw); else ink(U, 2.4 * lw, H.bg); fill(U, H.shade);
  c.save(); c.clip(U); const s = R * (kind === 'sheep' ? .1 : .12); c.translate(-s, -s * .5); fill(U, skin); c.restore();
  c.save(); c.clip(U);
  if (kind === 'duck' && front) { const d = Math.max(.08, Math.cos(yaw)); fill(ell(Math.sin(yaw) * .66, .32, .72 * Math.sqrt(d), .6), W0); }
  if (kind === 'devil' && front) { const d = Math.max(.08, Math.cos(yaw)); fill(ell(Math.sin(yaw) * .66, .28, .66 * Math.sqrt(d), .5), W0); }
  if (kind === 'panda') { const b = []; for (let i = 0; i <= 12; i++) { const x = lerp(-1.3, 1.3, i / 12); b.push([x, aU + .16 - .14 * (1 - x * x)]); } for (let i = 12; i >= 0; i--) { const x = lerp(-1.3, 1.3, i / 12); b.push([x, aU - .14 - .14 * (1 - x * x)]); } const p = new Path2D(); b.forEach((z, i) => i ? p.lineTo(...P(...z)) : p.moveTo(...P(...z))); p.closePath(); fill(p, K0); }
  c.restore();
  if (kind === 'sheep') { const t = new Path2D(); [[-.42, .42], [.38, .34], [.62, .86], [-.7, .92], [-.02, .22]].forEach(([x, u]) => { const X = x - yaw * .3; t.moveTo(...P(X - .1, u)); t.quadraticCurveTo(...P(X, u - .13), ...P(X + .1, u)); }); ink(t, lw * .9); }
  ears.filter(e => e.d >= .55 && kind !== 'cat').forEach(ear); if (kind === 'cat') ears.forEach(e => ear({ ...e, root: 1 }));

  // ---- face
  if (front) ({ sheep, duck, panda, cat, ghost, devil })[kind]();
  if (kind === 'duck') { [-1, 1].forEach(q => { const a = { x: Math.sin(yaw + q * .62) * .66 }; fill(poly([[a.x - .1, .1], [a.x + .1, .1], [a.x + .3, -.1], [a.x + .1, -.07], [a.x, -.14], [a.x - .1, -.07], [a.x - .3, -.1]], .16), K0); }); }
  A.filter(a => !(a.d < 0 && a.T)).forEach(drawArm);
  if (o.cap && kind === 'ghost') capHat(); if (o.shades) shades();
  return { P, R, top };

  function disc(x, u, rx, ry, pupil, sty = {}) { const p = ell(x, u, rx, ry); fill(p, W0); c.save(); c.clip(p); fill(pupil, K0); if (lid) { const y = u + ry - lid * 2 * ry, L = poly([[x - 1, u + 1], [x + 1, u + 1], [x + 1, y + (sty.slant || 0)], [x - 1, y - (sty.slant || 0)]]); fill(L, sty.lid || skin); } c.restore(); if (lid) { c.save(); c.clip(p); const y = u + ry - lid * 2 * ry; ink(curve([[x - 1, y - (sty.slant || 0)], [x + 1, y + (sty.slant || 0)]]), lw * 1.2, sty.ink || INK); c.restore(); } if (sty.ring !== 0) ink(p, lw, sty.ink || INK); }
  function shout(x, u, w, h, col = K0, teeth = 0, lineCol) { const p = new Path2D(); p.moveTo(...P(x - w, u)); p.bezierCurveTo(...P(x - w * .5, u + .06), ...P(x + w * .5, u + .06), ...P(x + w, u)); p.bezierCurveTo(...P(x + w * 1.04, u - h * .95), ...P(x + w * .5, u - h * 1.1), ...P(x, u - h * 1.1)); p.bezierCurveTo(...P(x - w * .5, u - h * 1.1), ...P(x - w * 1.04, u - h * .95), ...P(x - w, u)); p.closePath(); fill(p, col); if (teeth) { c.save(); c.clip(p); fill(poly(teeth === 1 ? [[x - w, u + .2], [x + w, u + .2], [x + w, u - h * .16], [x - w, u - h * .16]] : [[x - .12, u + .2], [x + .12, u + .2], [x + .12, u - h * .32], [x - .12, u - h * .32]]), W0); if (teeth === 2) ink(curve([[x, u + .1], [x, u - h * .32]]), lw); c.restore(); } if (lineCol) ink(p, lw, lineCol); return p; }

  function sheep() {
    const u0 = 1.12, X = Math.sin(yaw) * .7, f = .5 + .5 * Math.cos(yaw), st = open * .4;
    [-1, 1].forEach(q => { const ex = X + q * .46 * f + Math.sin(yaw) * -.12; fill(ell(ex + q * .2, u0 + .22 - (o.earDrop || 0), .3, .115, q * -.32), K0); });
    const lo = u0 - .56 - st, p = spline(new Path2D(), [[0, .46], [.36, .36], [.46, .08], [.36, -.2]].map(([x, v]) => P(X + x, u0 + v)).concat([P(X + .27, lo + .16), P(X, lo), P(X - .27, lo + .16)], [[-.36, -.2], [-.46, .08], [-.36, .36]].map(([x, v]) => P(X + x, u0 + v)))); fill(p, K0);
    const tu = u0 + .47, cl = new Path2D(); [[-.3, 0, .17], [-.08, .1, .21], [.18, .08, .2], [.36, -.03, .15]].forEach(([x, y, r]) => cl.addPath(ell(X * .92 + x * (.7 + .3 * f), tu + y, r, r))); ink(cl, 2 * lw); fill(cl, W0);
    [-1, 1].sort((a, b) => a * Math.sin(yaw) - b * Math.sin(yaw)).forEach(q => { const ff = clamp(Math.cos(yaw + q * .5) * 1.12, .4, 1), x = X + q * .225 * (.8 + .2 * f) + Math.sin(yaw) * .07, y = u0 + .1; const pw = .115 * ff, ph = .052 + (o.wide ? .02 : 0); disc(x, y, .185 * ff, .2 * (o.wide || 1), poly([[x - pw, y - ph], [x + pw, y - ph], [x + pw, y + ph], [x - pw, y + ph]], .5), { ring: 0, lid: K0, ink: '#77717c' }); });
    const mx = X + Math.sin(yaw) * .06, mu = u0 - .3; if (open > .05) { const mh = .08 + open * .2, mw = .13 + open * .04, mp = ell(mx, mu + .06 - mh, mw, mh); fill(mp, '#FF8FA3'); c.save(); c.clip(mp); fill(poly([[mx - .1, mu + .3], [mx + .1, mu + .3], [mx + .09, mu - .06], [mx - .09, mu - .06]], .12), W0); ink(curve([[mx, mu + .2], [mx, mu - .06]]), lw * .8); c.restore(); ink(mp, lw, W0); } else ink(curve([[mx - .11, mu - .04], [mx, mu - .075], [mx + .11, mu - .04]]), lw * 1.2, W0);
  }
  function duck() {
    const eu = FL + H.hh + .2, hr = hw(eu);
    [-1, 1].sort((a, b) => Math.cos(yaw + a * .42) - Math.cos(yaw + b * .42)).forEach(q => { const a = yaw + q * .44, d = Math.cos(a); if (d < .1) return; const f = Math.pow(d, .6), x = Math.sin(a) * hr * 1.0; disc(x, eu - .05 * d, .3 * f, .31 * (o.wide || 1), ell(x + (o.look || 0) * .1, eu - .05 * d + (o.lookU || 0) * .1, .1 * f, .1), {}); });
    const b = at(0, eu - .34, 1), X = Math.sin(yaw) * (hr + .16), f = .55 + .45 * Math.cos(yaw), u = eu - .3, w = .42 * f;
    if (open > .05) { const h = .16 + open * .5, lx = X - Math.sin(yaw) * .04, m = new Path2D(); m.moveTo(...P(X - w * .86, u)); m.quadraticCurveTo(...P(lx - w * 1.0, u - h * .6), ...P(lx - w * .62, u - h)); m.lineTo(...P(lx + w * .62, u - h)); m.quadraticCurveTo(...P(lx + w * 1.0, u - h * .6), ...P(X + w * .86, u)); m.closePath(); fill(m, '#E4552D'); c.save(); c.clip(m); fill(ell(lx, u - h + .02, w * .5, h * .42), '#FFB9A3'); c.restore(); ink(m, lw * 1.1); fill(ell(lx, u - h, w * .74, .1), K0); fill(ell(X, u + .05, w * 1.02, .15), K0); ink(curve([[X - w * .8, u + .0], [X, u - .035], [X + w * .8, u + .0]]), lw * .9, '#77717c'); }
    else { fill(ell(X, u, w, .15), K0); fill(ell(X + Math.sin(yaw) * .06, u - .1, w * .74, .1), K0); ink(curve([[X - w * .86, u - .05], [X, u - .09], [X + w * .86, u - .05]]), lw * .9, '#77717c'); }
    [-.06, .06].forEach(z => fill(ell(X + z * f, u + .07, .016, .03, 0, 8), '#77717c'));
  }
  function panda() {
    const eu = FL + H.hh + .1, hr = hw(eu);
    [-1, 1].forEach(q => { const a = yaw + q * .52, d = Math.cos(a); if (d < .1) return; const f = Math.pow(d, .6), x = Math.sin(a) * hr * .97; c.save(); c.clip(U); fill(ell(x + q * .03, eu - .1, .3 * f, .37, -q * .42 * f), K0); c.restore(); const y = eu - .06; disc(x, y, .175 * f, .19 * (o.wide || 1), ell(x + (o.look || 0) * .05, y + (o.lookU || 0) * .05, .105 * f, .115), { ring: 0, lid: K0, ink: K0 }); });
    const n = at(0, eu - .22, 1.03); fill(ell(n.x, n.u, .1 * (.6 + .4 * n.d), .06), K0); const mu = n.u - .15; if (open > .05) { const p = shout(n.x * .99, mu + .05, .17 + open * .12, .1 + open * .3, K0, 1); ink(p, lw, W0); } else ink(curve([[n.x - .09, mu], [n.x, mu + .012], [n.x + .09, mu]]), lw * 1.2);
  }
  function cat() {
    const eu = FL + H.hh + .1, hr = hw(eu);
    [-1, 1].forEach(q => { const a = yaw + q * .54, d = Math.cos(a); if (d < .1) return; const f = Math.pow(d, .6), x = Math.sin(a) * hr * .96, y = eu - .05 * d; disc(x, y, .32 * f, .33 * (o.wide || 1), ell(x + (o.look || 0) * .08, y + (o.lookU || 0) * .06, (o.slit ?? .075) * f, .25), { ring: 0, ink: K0 }); });
    const n = at(0, eu - .36, 1.02), mu = n.u; if (open > .05) { shout(n.x, mu + .05, .2 + open * .18, .14 + open * .44, W0); fill(ell(n.x, mu - .04 - open * .2, .15 + open * .13, .05 + open * .19), K0); [-1, 1].forEach(q => fill(poly([[n.x + q * (.1 + open * .08) - .05, mu + .02], [n.x + q * (.1 + open * .08) + .05, mu + .02], [n.x + q * (.1 + open * .08), mu - .16]]), W0)); }
    else ink(curve([[n.x - .15, mu + .02], [n.x - .08, mu - .045], [n.x, mu + .02], [n.x + .08, mu - .045], [n.x + .15, mu + .02]]), lw * 1.3, W0);
    const w = new Path2D(); [-1, 1].forEach(q => { const a = at(q * 1.05, eu - .3, 1); if (a.d < .1) return; [.05, -.06].forEach(z => { w.moveTo(...P(a.x, a.u + z)); w.lineTo(...P(a.x + q * .34, a.u + z * 2.2)); }); }); ink(w, lw * .9, K0);
  }
  function ghost() {
    const eu = FL + H.hh + .0, hr = hw(eu);
    [-1, 1].forEach(q => { const a = yaw + q * .4, d = Math.cos(a); if (d < .1) return; const f = Math.pow(d, .6), x = Math.sin(a) * hr * .95, y = eu, h = .27 * (o.wide || 1) * (1 - lid); c.save(); c.clip(U); fill(ell(x, y, .165 * f, h), K0); if (lid) { fill(poly([[x - .3, y + .6], [x + .3, y + .6], [x + .3, y + .08], [x - .3, y + .08]]), W0); ink(curve([[x - .19 * f, y + .08], [x + .19 * f, y + .08]]), lw * 1.3); } c.restore(); });
    const n = at(0, eu - .44, 1); if (open > .05) shout(n.x, n.u + .1, .13 + open * .16, .1 + open * .55, K0); else ink(curve([[n.x - .08, n.u], [n.x + .08, n.u]]), lw * 1.4);
  }
  function devil() {
    const eu = FL + H.hh + .08, hr = hw(eu), sl = o.slant ?? .16;
    [-1, 1].forEach(q => { const a = yaw + q * .5, d = Math.cos(a); if (d < .1) return; const f = Math.pow(d, .6), x = Math.sin(a) * hr * .97, y = eu - .05 * d, r = .31, p = ell(x, y, r * f, r * (o.wide || 1)); fill(p, W0); c.save(); c.clip(p); fill(ell(x + (o.look || 0) * .1 - q * .03, y - .05 + (o.lookU || 0) * .08, .13 * f, .15), K0); const yy = y + r * (.42 - lid); fill(poly([[x - .6, y + .9], [x + .6, y + .9], [x + .6, yy + q * sl * 2], [x - .6, yy - q * sl * 2]]), skin); ink(curve([[x - .6, yy - q * sl * 2], [x + .6, yy + q * sl * 2]]), lw * 1.6); c.restore(); ink(p); });
    const n = at(0, eu - .42, 1); if (open > .05) { const p = shout(n.x, n.u + .08, .24 + open * .2, .12 + open * .42, K0); c.save(); c.clip(p); [-1, 1].forEach(q => { const x = n.x + q * (.15 + open * .12); fill(poly([[x - .07, n.u + .16], [x + .07, n.u + .16], [x, n.u - .1]]), W0); }); c.restore(); }
    else { ink(curve([[n.x - .3, n.u + .06], [n.x - .12, n.u - .015], [n.x + .12, n.u - .015], [n.x + .3, n.u + .06]]), lw * 1.3); [-1, 1].forEach(q => { const p = poly([[n.x + q * .19 - .045, n.u + .02], [n.x + q * .19 + .045, n.u + .02], [n.x + q * .19, n.u - .09]]); fill(p, W0); ink(p, lw * .9); }); }
  }
  function shoe(x, q) { const s = Math.sin(yaw) >= 0 ? 1 : -1, d = Math.abs(yaw) < .12 ? q : s; const b = poly([[x - .15, .22], [x + .15, .22], [x + .15 + (d > 0 ? .16 : 0), -.18], [x + .17 + (d > 0 ? .17 : 0), -.29], [x - .17 - (d < 0 ? .17 : 0), -.29], [x - .15 - (d < 0 ? .16 : 0), -.18]], .22); ink(b, 2 * lw); fill(b, K0); const so = poly([[x + .17 + (d > 0 ? .19 : 0), -.21], [x + .17 + (d > 0 ? .19 : 0), -.31], [x - .17 - (d < 0 ? .19 : 0), -.31], [x - .17 - (d < 0 ? .19 : 0), -.21]], .2); fill(so, W0); ink(so, lw * .9); ink(curve([[x - .06, .02], [x + .1, .04]]), lw, W0); ink(curve([[x - .06, -.07], [x + .12, -.05]]), lw, W0); }
  function capHat() { const y = top - .3, w = hw(y) * 1.04, p = new Path2D(), n = Math.sin(yaw); p.moveTo(...P(-w, y)); p.bezierCurveTo(...P(-w * .95, y + .55), ...P(w * .95, y + .55), ...P(w, y)); p.quadraticCurveTo(...P(0, y - .16), ...P(-w, y)); p.closePath(); fill(p, K0); const s = n >= 0 ? -1 : 1; fill(poly([[s * w * .6, y + .1], [s * (w + .5), y - .1], [s * (w + .46), y - .19], [s * w * .5, y - .08]], .3), K0); fill(ell(0, y + .43, .07, .045), K0); }
  function shades() { const eu = FL + H.hh + (kind === 'sheep' ? -.08 : .14) - (kind === 'duck' ? -.06 : 0), hr = kind === 'sheep' ? .5 : hw(eu), X = kind === 'sheep' ? Math.sin(yaw) * .7 : 0; const pt = (th, du) => [X + Math.sin(clamp(yaw + th, -1.45, 1.45)) * hr * 1.03, eu + du - .05 * Math.cos(yaw + th)]; const col = kind === 'cat' || kind === 'sheep' ? W0 : K0; [-1, 1].forEach(q => { const p = poly([pt(q * .1, .16), pt(q * .92, .2), pt(q * .82, -.2), pt(q * .24, -.22)], .3); fill(p, K0); if (col === W0) ink(p, lw, W0); const g = pt(q * .5 - .16, .08), h = pt(q * .5 - .02, -.1); ink(curve([g, h]), lw * 1.6, W0); }); ink(curve([pt(-.14, .13), pt(.14, .13)]), R * .06, col); [-1, 1].forEach(q => { if (Math.cos(yaw + q * 1.2) > 0) ink(curve([pt(q * .9, .16), pt(q * 1.5, .12)]), R * .055, col); }); }
}
