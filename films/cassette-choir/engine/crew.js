// Simple-shape characters. One soft body, grown as a single smooth outline (smooth union of round forms), big eyes, almost no inner lines.
import { INK, LW, PAL, clamp, lerp, TAU, spline } from './pen.js';
const CORAL = '#F2553D', CORAL_D = '#C23A28';
// shape: r2 = top radius, hh = distance between the two circles (bottom radius is 1); R = half width in px
const SH = { skip: { R: 88, r2: .9, hh: .42 }, pip: { R: 64, r2: .96, hh: .12 }, moss: { R: 84, r2: .8, hh: .42 }, dewey: { R: 62, r2: .93, hh: 1.35 }, bo: { R: 118, r2: .74, hh: .42 } };
export const KINDS = {
  frog: { shape: {}, col: { skip: ['#B4F06A', '#83CC3E'], pip: ['#DDF7B0', '#AFDB74'], moss: ['#7FE0A0', '#4DBB78'], dewey: ['#9BEBD4', '#5EC7AE'], bo: ['#3FAE78', '#2A875A'] }, belly: ['#FFFDEB', '#E6E3BE'], er: .4, eth: .56, eye: 'ring', bump: 1 },
  penguin: { shape: { skip: { r2: .84, hh: .62 }, pip: { r2: .92, hh: .3 }, moss: { r2: .78, hh: .55 }, dewey: { r2: .9, hh: 1.4 }, bo: { r2: .68, hh: .62 } }, col: { skip: ['#CFE1F0', '#9DBAD3'], pip: ['#EEF5FA', '#BFD2E1'], moss: ['#B9CFE4', '#88A6C4'], dewey: ['#C6D6F2', '#93A9D3'], bo: ['#8FA9C6', '#6783A5'] }, belly: ['#FFFFFF', '#D5E0EA'], er: .2, eth: .42, eye: 'bead' },
  bun: { shape: { skip: { r2: .74, hh: .4 }, pip: { r2: .8, hh: .24 }, moss: { r2: .7, hh: .4 }, dewey: { r2: .8, hh: 1.2 }, bo: { r2: .62, hh: .45 } }, col: { skip: ['#FFFDF4', '#E4D3CB'], pip: ['#FFD0DA', '#EFA3B5'], moss: ['#D3F0BE', '#A5CF8C'], dewey: ['#DDD0FA', '#B4A0E2'], bo: ['#FFF6E0', '#E3CDAA'] }, er: .2, eth: .5, eye: 'bead' },
  bird: { shape: { skip: { r2: .92, hh: .22 }, pip: { r2: .97, hh: .06 }, moss: { r2: .86, hh: .3 }, dewey: { r2: .92, hh: 1.3 }, bo: { r2: .82, hh: .3 } }, col: { skip: ['#69C4FF', '#3B97DB'], pip: ['#FFFFFF', '#CFDDEA'], moss: ['#C3AEFF', '#947CE0'], dewey: ['#55D9C6', '#2BAB9B'], bo: ['#4467B8', '#2F4A8F'] }, belly: ['#FFF9EA', '#E3D8C4'], er: .3, eth: .5, eye: 'ring' },
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const smax = (a, b, k) => -smin(-a, -b, k);
const cap = (x, y, r1, r2, h) => { x = Math.abs(x); const b = (r1 - r2) / h, a = Math.sqrt(Math.max(0, 1 - b * b)), k = -b * x + a * y; if (k < 0) return Math.hypot(x, y) - r1; if (k > a * h) return Math.hypot(x, y - h) - r2; return a * x + b * y - r1; };
const FL = .8, cache = {};
const body = s => (x, u) => smax(cap(x, u - FL, 1, s.r2, s.hh), -u, .34);
function widths(id, s) { if (cache[id]) return cache[id]; const F = body(s), top = FL + s.hh + s.r2, w = []; for (let i = 0; i <= 60; i++) { const u = top * i / 60; let a = 0, b = 1.4; if (F(0, u) > 0) { w.push(0); continue; } for (let j = 0; j < 18; j++) { const m = (a + b) / 2; F(m, u) > 0 ? b = m : a = m; } w.push(a); } return cache[id] = { w, top }; }

export const sizeOf = (kind, who) => ({ ...SH[who], ...(KINDS[kind].shape[who] || {}) });
export function critter(c, kind, who, o = {}) {
  const K = KINDS[kind], s = sizeOf(kind, who), R = s.R * (o.scale || 1), { w, top } = widths(kind + who, s), [skin, shade] = K.col[who], lw = o.lw || LW;
  const k = o.k ?? 1, wx = o.wx ?? 1 / Math.pow(k, .62), lean = o.lean || 0, rot = o.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot), piv = o.pivot || 0, yaw = o.yaw || 0, pitch = o.pitch || 0, lift = kind === 'bun' ? .14 : 0;
  const P = (lx, up) => { let x = lx * wx, y = (up + lift) * k; x += lean * y * y * .3; y -= piv; return [o.x + R * (x * cr + y * sr), o.y - R * (y * cr - x * sr + piv)]; };
  const hw = u => { const f = clamp(u / top, 0, 1) * 60, i = Math.min(59, Math.floor(f)); return lerp(w[i], w[i + 1], f - i); };
  const S = (th, up, m = 1) => { const a = yaw + th, d = Math.cos(a); return P(Math.sin(a) * hw(up) * m, up - (.07 - pitch * .14) * d * m); };
  if (o.dry) return { P, S, R, top };
  const eyeU = FL + s.hh + (kind === 'frog' ? s.r2 * .82 : kind === 'penguin' ? s.r2 * .3 : kind === 'bun' ? -.02 : s.r2 * .12) + pitch * .04, headR = hw(eyeU);
  const ink = (p, W = lw) => { c.strokeStyle = INK; c.lineWidth = W; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }, fill = (p, f) => { c.fillStyle = f; c.fill(p); };
  const ell = (cx, cu, rx, ry, ang = 0, n = 22) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, u = Math.cos(t) * rx, v = Math.sin(t) * ry; a.push(P(cx + u * Math.cos(ang) - v * Math.sin(ang), cu + u * Math.sin(ang) + v * Math.cos(ang))); } return spline(new Path2D(), a); };
  const at = (th, up, m = 1) => { const a = yaw + th, d = Math.cos(a); return { x: Math.sin(a) * hw(up) * m, u: up - (.07 - pitch * .14) * d * m, d }; };
  const eye = { open: 1, lookX: 0, lookY: 0, wide: 1, pupil: 1, ...(o.eye || {}) }, m = { w: .4, open: 0, smile: .5, ...(o.mouth || {}) };

  // eyes sit on the skin; the frog's push the outline up
  const E = [-1, 1].map(q => { const a = yaw + q * K.eth, d = Math.cos(a), hr = K.bump ? .98 : headR; return { q, a, d, x: Math.sin(a) * hr * (K.bump ? .92 : .94), u: eyeU - (.07 - pitch * .12) * d }; }).sort((a, b) => a.d - b.d);
  const F0 = body(s), bumps = [];
  if (K.bump) E.forEach(e => bumps.push([e.x, e.u, K.er + .075, .3]));
  if (kind === 'bun') bumps.push([.05 + (o.tipX || 0), top + .1 + (o.tipY || 0), .1, .62]);
  if (kind === 'frog' || kind === 'bird' || kind === 'penguin') { }
  const F = (x, u) => bumps.reduce((d, b) => smin(d, Math.hypot(x - b[0], u - b[1]) - b[2], b[3]), F0(x, u));
  const uc = top * .46, out = [], N = 84; for (let i = 0; i < N; i++) { const a = i / N * TAU, dx = Math.cos(a), dy = Math.sin(a); let r = 3.4; while (r > .05 && F(dx * r, uc + dy * r) > 0) r -= .05; let lo = r, hi = r + .05; for (let j = 0; j < 9; j++) { const q = (lo + hi) / 2; F(dx * q, uc + dy * q) > 0 ? hi = q : lo = q; } out.push(P(dx * lo, uc + dy * lo)); }
  const U = spline(new Path2D(), out);

  // --- arms: a target can be a name ('up', 'out', 'belly', 'cheek') or a point
  const aU = FL + s.hh * .35 + (kind === 'penguin' ? -.02 : .02), NAMES = q => ({ up: [q * 1.24, aU + (kind === 'frog' ? .8 : .72)], out: [q * 1.62, aU + .3], belly: [Math.sin(yaw + q * .42) * .9, aU - .28], cheek: kind === 'bird' || kind === 'penguin' ? [Math.sin(yaw + q * .8) * 1.02, eyeU - .3] : [Math.sin(yaw + q * .6) * .92, aU - .2], down: kind === 'bird' || kind === 'penguin' ? [Math.sin(yaw + q * 1.12) * 1.06, aU - .42] : [Math.sin(yaw + q * .84) * .98, aU - .52] });
  const arm = q => { const d = Math.cos(yaw + q * 1.18), t = (q < 0 ? o.armL : o.armR) || 'down', T = typeof t === 'string' ? NAMES(q)[t] : t; const wg = kind === 'penguin' || kind === 'bird', sh = wg ? at(q * 1.18, aU, .97) : at(q * 1.08, aU - .12, .9); return { q, d, sx: sh.x, su: sh.u, tx: T[0], tu: T[1], rest: t === 'down' }; };
  const drawArm = A => {
    const wing = kind === 'penguin' || kind === 'bird', dx = A.tx - A.sx, du = A.tu - A.su, L = Math.hypot(dx, du) || 1, nx = -du / L, nu = dx / L;
    if (wing) {
      const W = kind === 'bird' ? .24 : .17, col = kind === 'penguin' ? (A.rest ? shade : shade) : shade, p = new Path2D(), g = -A.q * .1, B = (t, off) => P(A.sx + dx * t + nx * (off + g * Math.sin(Math.PI * t)), A.su + du * t + nu * (off + g * Math.sin(Math.PI * t)));
      spline(p, [B(-.05, 0), B(.22, W * .85), B(.62, W), B(.95, W * .45), B(1.06, 0), B(.95, -W * .45), B(.62, -W), B(.22, -W * .85)]); fill(p, col); ink(p); return;
    }
    const wd = R * .21, a = P(A.sx, A.su), b = P(A.tx, A.tu), mid = P(A.sx + dx * .5 + nx * -A.q * .07, A.su + du * .5 + nu * -A.q * .07), T = spline(new Path2D(), [a, mid, b], false), dot = r => { c.beginPath(); c.arc(b[0], b[1], r, 0, TAU); c.fill(); };
    c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = INK; c.lineWidth = wd + 2 * lw; c.stroke(T); dot(wd / 2 + lw); c.strokeStyle = c.fillStyle = skin; c.lineWidth = wd; c.stroke(T); dot(wd / 2);
    if (o.y !== undefined) { c.save(); c.clip(U); c.lineCap = 'round'; c.lineWidth = wd - 1; c.beginPath(); c.moveTo(...a); c.lineTo(a[0] + .01, a[1]); c.stroke(); c.restore(); }
  };
  const arms = [-1, 1].map(arm);

  // --- behind the body
  if (kind === 'bird' && Math.cos(yaw + Math.PI) < .2) tail();
  if (kind === 'bun') [-1, 1].forEach(q => { const x = Math.sin(yaw + q * .5) * .72, p = new Path2D(), a = P(x - .13, .12), b = P(x + .13, .12), d = P(x + .15, -.15), e = P(x - .15, -.15); p.moveTo(...a); p.lineTo(...b); p.lineTo(...d); p.quadraticCurveTo(...P(x, -.2), ...e); p.closePath(); fill(p, shade); ink(p); });
  if (who === 'skip' && kind === 'penguin') scarfTail();
  arms.filter(a => a.d < -.12).forEach(drawArm);
  ink(U, 2 * lw);
  // --- skin in two flat tones
  const layer = (lit) => {
    fill(U, lit ? skin : shade); const f = Math.cos(yaw) > -.35;
    if (kind === 'penguin') { // dark hood, white face
      const nk = FL + s.hh * .55 + .1, hood = []; for (let i = 0; i <= 12; i++) { const x = i / 12 * 2.6 - 1.3; hood.push(P(x, nk - .16 * (1 - x * x * .6))); } const h = new Path2D(); hood.forEach((q, i) => i ? h.lineTo(...q) : h.moveTo(...q)); h.lineTo(...P(1.5, 4)); h.lineTo(...P(-1.5, 4)); h.closePath(); fill(h, lit ? '#39344A' : '#262233');
      if (f) { E.forEach(e => { if (e.d > .02) fill(ell(e.x * .98, e.u - .02, .37 * Math.pow(e.d, .6), .4), lit ? '#FFFFFF' : '#D5E0EA'); }); const b = at(0, eyeU - .26); if (b.d > 0) fill(ell(b.x * .95, b.u, .42 * Math.pow(b.d, .5), .24), lit ? '#FFFFFF' : '#D5E0EA'); }
    } else if (K.belly && f) { const tU = FL + s.hh * (kind === 'frog' ? .75 : .6), d = Math.max(.05, Math.cos(yaw)); fill(ell(Math.sin(yaw) * .62, tU * .4 - .05 * d, .74 * Math.pow(d, .5), tU * .62, 0, 26), K.belly[lit ? 0 : 1]); }
  };
  c.save(); c.clip(U); layer(false); const sh = R * .13; c.save(); c.translate(-sh, -sh * .4); c.clip(U); c.translate(sh, sh * .4); layer(true); c.restore(); c.restore();
  if (kind === 'bun') pleats();
  if (who === 'skip') mark();

  // --- face
  const showFace = Math.cos(yaw) > -.2;
  if (kind !== 'penguin' && kind !== 'frog' && showFace) [-1, 1].forEach(q => { const a = at(q * (K.eth + (kind === 'bird' ? .36 : .3)), eyeU - (kind === 'bird' ? .36 : .27)); if (a.d > .15) fill(ell(a.x, a.u, .15 * Math.sqrt(a.d), .09), kind === 'bird' ? 'rgba(255,120,120,.55)' : 'rgba(255,125,125,.6)'); });
  if (kind === 'frog' && showFace) [-1, 1].forEach(q => { const a = at(q * .98, FL + s.hh + .06); if (a.d > .15) fill(ell(a.x, a.u, .13 * Math.sqrt(a.d), .085), 'rgba(255,120,110,.6)'); });
  E.forEach(e => {
    if (e.d < .1) return; const f = Math.pow(e.d, .62), er = K.er * eye.wide * (who === 'pip' ? 1.1 : who === 'bo' ? .92 : 1);
    if (eye.happy) { const h = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; h.push(P(e.x - Math.cos(a) * er * .82 * f, e.u - er * .3 + Math.sin(a) * er * .75)); } ink(spline(new Path2D(), h, false), lw * 2); return; }
    const op = clamp(eye.open * (who === 'bo' && eye.pupil >= .7 ? .62 : 1)), lx = eye.lookX, lu = eye.lookY;
    if (K.eye === 'ring' || eye.pupil < .7) {
      const r = K.eye === 'ring' ? er : er * 1.5, W = ell(e.x, e.u, r * f, r); fill(W, '#FFFFFF'); c.save(); c.clip(W); const pr = r * .7 * eye.pupil; fill(ell(e.x + (lx * .24 + Math.sin(e.a) * .1) * r, e.u + lu * r * .24, pr * f, pr), INK); fill(ell(e.x + (lx * .24 - .24 + Math.sin(e.a) * .1) * r * f, e.u + lu * r * .24 + pr * .42, pr * .24 * f, pr * .24, 0, 10), '#FFFFFF');
      if (op < .98) { const y = e.u + r - (1 - op) * 2 * r, L = new Path2D(); L.moveTo(...P(e.x - .7, e.u + .8)); L.lineTo(...P(e.x - .7, y)); L.lineTo(...P(e.x + .7, y)); L.lineTo(...P(e.x + .7, e.u + .8)); L.closePath(); fill(L, skin); const l = new Path2D(); l.moveTo(...P(e.x - .7, y)); l.lineTo(...P(e.x + .7, y)); ink(l); } c.restore(); ink(W);
    } else {
      const ex = e.x + lx * .05, eu = e.u + lu * .05, B = ell(ex, eu, er * .82 * f, er * 1.08); c.save(); if (op < .98) { const y = eu + er * 1.08 - (1 - op) * 2.16 * er, L = new Path2D(); L.moveTo(...P(ex - .6, y)); L.lineTo(...P(ex + .6, y)); L.lineTo(...P(ex + .6, eu - .8)); L.lineTo(...P(ex - .6, eu - .8)); L.closePath(); c.clip(L); }
      fill(B, INK); fill(ell(ex - er * .22 * f + lx * .04, eu + er * (op < .98 ? .02 : .42), er * .3 * f, er * .3, 0, 12), '#FFFFFF'); fill(ell(ex + er * .26 * f, eu - er * .4, er * .14 * f, er * .14, 0, 8), '#FFFFFF'); c.restore();
      if (op < .98) { const y = eu + er * 1.08 - (1 - op) * 2.16 * er, l = new Path2D(); l.moveTo(...P(ex - er * 1.05 * f, y)); l.lineTo(...P(ex + er * 1.05 * f, y)); ink(l, lw * 1.4); }
    }
  });
  if (showFace) (kind === 'penguin' || kind === 'bird') ? beak() : mouth();

  // --- in front
  feet();
  arms.filter(a => a.d >= -.12).forEach(drawArm);
  if (kind === 'bird') tuft();
  return { P, S, R, top };

  function mouth() {
    const um = kind === 'frog' ? FL + s.hh + .1 : eyeU - .24, W = m.w * (kind === 'frog' ? 1.25 : .62) + (m.open ? .06 : 0), T = [], B = [], n = 16, t0 = Math.max(-1, (-1.45 - yaw) / W), t1 = Math.min(1, (1.45 - yaw) / W); if (t1 <= t0) return;
    const sc = kind === 'frog' ? 1 : .82;
    for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n), e = Math.sqrt(Math.max(0, 1 - t * t)), y = um + m.smile * t * t * .13; T.push(S(t * W, y + m.open * .16 * sc * e)); B.push(S(t * W, y - m.open * .5 * sc * e)); }
    if (m.open > .03) { const p = new Path2D(); T.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); B.reverse().forEach(q => p.lineTo(...q)); p.closePath(); fill(p, '#4A141C'); c.save(); c.clip(p); const g = at(0, um - m.open * .5 * sc - .03); fill(ell(g.x, g.u, Math.max(.1, W * .7), m.open * .22 * sc + .03), '#FF7F7A'); c.restore(); ink(p); } else ink(spline(new Path2D(), T, false), lw * 1.15);
  }
  function beak() {
    const um = eyeU - (kind === 'bird' ? .2 : .17), z = kind === 'bird' ? 1.15 : .85, op = m.open, Q = (th, u, mm) => { const a = yaw + th * z, d = Math.cos(a); return [Math.sin(a) * headR * mm, um + u * z - .1 * d * mm]; };
    const L = Q(-.24 - op * .05, 0, 1.0), Rr = Q(.24 + op * .05, 0, 1.0), Tp = Q(0, .1 + op * .2, 1.04), Bt = Q(0, -.05 - op * .42, 1.04), tip = Q(0, -.1 + op * .2, 1.3), cx = (L[0] + Rr[0]) / 2;
    if (op < .06) { const p = new Path2D(); const t = Q(0, .1, 1.02), b = Q(0, -.12, 1.32); p.moveTo(...P(...L)); p.quadraticCurveTo(...P(L[0], t[1]), ...P(...t)); p.quadraticCurveTo(...P(Rr[0], t[1]), ...P(...Rr)); p.quadraticCurveTo(...P((Rr[0] + b[0]) / 2 + .02, b[1] + .01), ...P(...b)); p.quadraticCurveTo(...P((L[0] + b[0]) / 2 - .02, b[1] + .01), ...P(...L)); p.closePath(); fill(p, CORAL); ink(p); const l = new Path2D(); l.moveTo(...P(...L)); l.quadraticCurveTo(...P((L[0] + Rr[0]) / 2 + Math.sin(yaw) * .1, L[1] - .05), ...P(...Rr)); ink(l, lw * .8); return; }
    const sft = Math.sin(yaw) * .1 * op, dia = (g, col, inkw) => { const mx = cx + sft, my = (Tp[1] + Bt[1]) / 2, z2 = (p) => P(mx + (p[0] - mx) * g, my + (p[1] - my) * g), p = new Path2D(), pts = [L, [Tp[0] + sft, Tp[1]], Rr, [Bt[0] + sft, Bt[1]]].map(z2), n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], q = [lerp(a[0], b[0], .2), lerp(a[1], b[1], .2)], r = [lerp(a[0], b[0], .8), lerp(a[1], b[1], .8)]; i ? p.lineTo(...q) : p.moveTo(...q); p.lineTo(...r); p.quadraticCurveTo(...b, ...[lerp(b[0], pts[(i + 2) % n][0], .2), lerp(b[1], pts[(i + 2) % n][1], .2)]); } p.closePath(); fill(p, col); if (inkw) ink(p, inkw); return p; };
    dia(1.18, CORAL, lw); const inn = dia(.8, '#4A141C', lw * .8); c.save(); c.clip(inn); fill(ell(Bt[0] + sft, Bt[1] + .1, .2 * z, .13 * z), '#FF7F7A'); c.restore();
  }
  function feet() {
    [-1, 1].forEach(q => { if (kind === 'bun') return; const a = yaw + q * .52, d = Math.cos(a); if (d < -.1) return; const x = Math.sin(a) * .78, u = .0 - .06 * d, tk = kind === 'frog' ? skin : CORAL;
      if (kind === 'frog') { const p = ell(x, u, .23, .1); ink(p, 2 * lw); fill(p, tk); const t = new Path2D(); [-.07, .07].forEach(v => { t.moveTo(...P(x + v, u - .06)); t.lineTo(...P(x + v, u - .0)); }); ink(t, lw * .8); }
      else { const p = new Path2D(); [-1, 0, 1].forEach(i => p.addPath(ell(x + i * .1, u - (i ? .02 : .05), .075, .105, i * .3, 12))); ink(p, 2 * lw); fill(p, tk); } });
  }
  function mark() { // Skip carries the one red thing
    if (kind === 'penguin') { const nk = FL + s.hh * .55 + .02, a = [], b = []; for (let i = 0; i <= 14; i++) { const x = i / 14 * 2 - 1, e = Math.sqrt(1 - x * x), h = hw(nk); a.push(P(x * h * 1.03, nk + .06 - .17 * e)); b.push(P(x * h * 1.07, nk - .16 - .19 * e)); } const p = new Path2D(); a.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); b.reverse().forEach(q => p.lineTo(...q)); p.closePath(); fill(p, CORAL); ink(p); }
    if (kind === 'bun') { const d = Math.cos(yaw); if (d > 0) fill(ell(Math.sin(yaw) * hw(eyeU + .52) * .9, eyeU + .5 - .05 * d, .12 * Math.sqrt(d), .1), CORAL); }
  }
  function scarfTail() { const q = P(Math.sin(yaw + 2.4) * .8, FL + s.hh * .5), [tx, ty] = o.tail || [.9, .4], p = new Path2D(), e = [q[0] + tx * R, q[1] - ty * R], n = [-(e[1] - q[1]), e[0] - q[0]], l = Math.hypot(...n), z = R * .15, nx = n[0] / l * z, ny = n[1] / l * z; p.moveTo(q[0] + nx * .6, q[1] + ny * .6); p.quadraticCurveTo((q[0] + e[0]) / 2 + nx * 2, (q[1] + e[1]) / 2 + ny * 2, e[0] + nx, e[1] + ny); p.lineTo(e[0] - nx, e[1] - ny); p.quadraticCurveTo((q[0] + e[0]) / 2, (q[1] + e[1]) / 2, q[0] - nx * .6, q[1] - ny * .6); p.closePath(); fill(p, CORAL_D); ink(p); }
  function pleats() { const t = new Path2D(); [-1.15, -.6, 0, .6, 1.15].forEach(q => { const a = P(.05 + (o.tipX || 0) + Math.sin(q) * .07, top - .02), b = P(Math.sin(q) * hw(top - .34) * .8, top - .3 - .07 * Math.cos(q)), md = P(Math.sin(q) * hw(top - .2) * .42 + .02, top - .16); t.moveTo(...a); t.quadraticCurveTo(...md, ...b); }); ink(t, lw * .85); }
  function tail() { const x = Math.sin(yaw + Math.PI) * 1.0, sg = x < 0 ? -1 : 1; if (Math.abs(Math.sin(yaw)) < .12) return; const p = new Path2D(), a = P(x * .82, .62), b = P(x * 1.02 + sg * .52, .5), d = P(x * 1.02 + sg * .46, .22), e = P(x * .82, .22); p.moveTo(...a); p.lineTo(...b); p.lineTo(...P(x * 1.02 + sg * .34, .37)); p.lineTo(...d); p.lineTo(...e); p.closePath(); fill(p, shade); ink(p); }
  function tuft() { const L = o.tuft ?? 0, T = { skip: [[-.1, .34, -.5], [.05, .46, 0], [.2, .32, .5]], pip: [[.04, .3, .35]], moss: [[-.05, .3, -.9], [.1, .3, .9]], dewey: [[0, .55, .5], [.05, .42, 1.0]], bo: [[-.12, .16, -.4], [.08, .18, .3]] }[who]; const x0 = Math.sin(yaw) * .16; T.forEach(([x, l, a]) => { const ang = a + L, b = [x0 + x, top - .04], e = [b[0] + Math.sin(ang) * l, b[1] + Math.cos(ang) * l], n = [Math.cos(ang) * .085, -Math.sin(ang) * .085], p = new Path2D(); p.moveTo(...P(b[0] - n[0], b[1] - n[1])); p.quadraticCurveTo(...P((b[0] + e[0]) / 2 - n[0] * 1.6, (b[1] + e[1]) / 2 - n[1] * 1.6), ...P(...e)); p.quadraticCurveTo(...P((b[0] + e[0]) / 2 + n[0] * 1.6, (b[1] + e[1]) / 2 + n[1] * 1.6), ...P(b[0] + n[0], b[1] + n[1])); fill(p, skin); ink(p); }); }
}
