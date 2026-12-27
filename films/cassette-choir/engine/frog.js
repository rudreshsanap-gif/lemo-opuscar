// The frog rig. Features sit on a round body by angle, so the head really turns; every point goes through one squash/lean/roll map.
import { INK, LW, PAL, clamp, lerp, TAU, spline, tube } from './pen.js';

export const CAST = {
  pip:   { R: 74,  skin: '#CFF7DD', shade: '#9DDFBC', belly: '#FFFFFF', bellyS: '#DDF3E6', spot: '#A9E6C4', hat: 'flower', sac: '#FFF3C9' },
  moss:  { R: 92,  skin: '#9BEDBE', shade: '#66C795', belly: '#F8FFF0', bellyS: '#CFEBD2', spot: '#6FD3A0', hat: 'pad', sac: '#FFF3C9' },
  dewey: { R: 88,  skin: '#A8F0DA', shade: '#70CDB4', belly: '#F8FFF6', bellyS: '#CDEBE0', spot: '#7FDAC2', hat: 'tophat', sac: '#FFF3C9' },
  bo:    { R: 120, skin: '#62CF97', shade: '#3FA676', belly: '#EFFBE2', bellyS: '#C2E3BE', spot: '#46B380', hat: null, lid: .42, sac: '#FFEDB5' },
  skip:  { R: 96,  skin: '#A6F2B4', shade: '#6FCF86', belly: '#FBFFF0', bellyS: '#D3EFC9', spot: '#7ADC92', hat: null, scarf: true, sac: '#FFF3C9' },
};
const PROF = [[-.02, .5], [.04, .74], [.16, .92], [.5, 1], [.9, .93], [1.2, .71], [1.38, .36], [1.42, 0]];
const hw = u => { u = clamp(u, -.02, 1.42); let i = 0; while (i < PROF.length - 2 && u > PROF[i + 1][0]) i++; const [a, b] = [PROF[i], PROF[i + 1]]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])); };
const OUT = [[0, -.03], [.5, -.03], [.88, .13], [1, .5], [.93, .9], [.7, 1.21], [.36, 1.38], [0, 1.42]];

export function frog(c, who, o = {}) {
  const K = { ...CAST[who], ...(o.skinset || {}) }, R = (o.R || K.R) * (o.scale || 1);
  const k = o.k ?? 1, wx = o.wx ?? 1 / Math.pow(k, .62), lean = o.lean || 0, rot = o.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot);
  const yaw = o.yaw || 0, pitch = o.pitch || 0, lw = o.lw || LW, X0 = o.x, Y0 = o.y;
  const piv = o.pivot || 0;                                       // roll about this height
  const P = (lx, up) => { let x = lx * wx, y = up * k; x += lean * y * y * .3; y -= piv; return [X0 + R * (x * cr + y * sr), Y0 - R * (y * cr - x * sr + piv)]; };
  const S = (th, up, m = 1) => { const a = clamp(yaw + th, -Math.PI / 2, Math.PI / 2), d = Math.cos(a); return P(Math.sin(a) * hw(up) * m, up - .06 * d + pitch * .14 * d); };   // point on the skin
  const ring = (cx, cy, rx, ry, n = 20, fn = P, ang = 0) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, u = Math.cos(t) * rx, v = Math.sin(t) * ry; a.push(fn(cx + u * Math.cos(ang) - v * Math.sin(ang), cy + u * Math.sin(ang) + v * Math.cos(ang))); } return a; };
  const add = (...sets) => { const p = new Path2D(); sets.forEach(s => spline(p, s)); return p; };
  const inkP = (p, w = lw) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); };
  const fillP = (p, f) => { c.fillStyle = f; c.fill(p); };
  const eye = { open: 1, lookX: 0, lookY: 0, wide: 1, pupil: 1, brow: 0, ...(o.eye || {}) }, m = { w: .8, open: 0, smile: .5, dy: 0, ...(o.mouth || {}) };
  const front = Math.abs(yaw) < 1.6;

  if (o.dry) return { P, S, R };
  // --- lay out
  const bodyPts = [...OUT.map(([x, u]) => P(x, u)), ...OUT.slice(1, -1).reverse().map(([x, u]) => P(-x, u))];
  const domes = [-1, 1].map(s => { const th = s * .7, d = Math.cos(yaw + th); return { s, d, x: Math.sin(yaw + th) * .8, u: 1.36 - .13 * d + pitch * .1 * d, a: yaw + s * .3 }; }).sort((a, b) => a.d - b.d);
  const DR = .4;
  const arms = [-1, 1].map(s => ({ s, d: Math.cos(yaw + s * 1.15), sh: P(Math.sin(yaw + s * 1.15) * .86, .66), to: (s < 0 ? o.armL : o.armR) }));
  const legs = [-1, 1].map(s => ({ s, d: Math.cos(yaw + s * 1.25), x: Math.sin(yaw + s * 1.25) * .86 }));

  const drawArm = A => {
    const def = P(Math.sin(yaw + A.s * .62) * .74, .16), h = A.to ? (A.to.abs ? A.to.abs : P(...A.to)) : def;
    const mid = [(A.sh[0] + h[0]) / 2 + (A.to?.bend ?? .12 * A.s) * R, (A.sh[1] + h[1]) / 2 + .1 * R], w = R * .15;
    const dx = h[0] - mid[0], dy = h[1] - mid[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const pads = [-1, 0, 1].map(i => { const a = i * .72, f = R * (i ? .13 : .17); return [h[0] + (ux * Math.cos(a) - uy * Math.sin(a)) * f, h[1] + (ux * Math.sin(a) + uy * Math.cos(a)) * f]; });
    const T = spline(new Path2D(), [A.sh, mid, h], false), pr = R * .072, PD = new Path2D(); pads.forEach(q => { PD.moveTo(q[0] + pr, q[1]); PD.arc(q[0], q[1], pr, 0, TAU); });
    PD.moveTo(h[0] + ux * R * .07 + pr, h[1] + uy * R * .07); PD.arc(h[0] + ux * R * .07, h[1] + uy * R * .07, pr, 0, TAU);
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = w + 2 * lw; c.stroke(T); c.lineWidth = 2 * lw; c.stroke(PD);
    c.strokeStyle = K.skin; c.lineWidth = w; c.stroke(T); fillP(PD, K.skin);
  };
  const drawLeg = G => {
    const q = add(ring(G.x, .3, .3 + .06 * G.d, .33)); fillP(q, K.shade); c.save(); c.clip(q); c.translate(-R * .1, -R * .06); fillP(q, K.skin); c.restore(); inkP(q);
  };
  const drawFoot = s => {
    const th = s * .72, d = Math.cos(yaw + th); if (d < -.25) return; const x = Math.sin(yaw + th) * .74, y = -.02 - .05 * d + (o.footY || 0), sets = [-1, 0, 1].map(i => ring(x + i * .125, y - (i ? 0 : .05), .085, .1, 10));
    const f = add(ring(x, y + .06, .2, .11, 12), ...sets); inkP(f, 2 * lw); fillP(f, K.skin);
  };

  // --- back to front
  const nape = Math.cos(yaw + 2.5), sc = { P, S, R, lw, yaw, inkP, fillP, tail: o.tail || [.9, .5] };
  if (K.scarf && nape < 0) scarfTails(c, sc);
  arms.filter(a => a.d < -.1).forEach(drawArm);
  legs.filter(a => a.d < -.1).forEach(drawLeg);
  const U = add(bodyPts, ...domes.map(d => ring(d.x, d.u, DR, DR * .96)));
  inkP(U, 2 * lw);
  const skinLayer = (skin, spot, belly) => {
    fillP(U, skin);
    if (front) { const B = []; for (let i = 0; i <= 10; i++) B.push(S(-.82, i / 10 * .5 - .02)); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; B.push(S(-.82 * Math.cos(a), .48 + .16 * Math.sin(a))); } for (let i = 10; i >= 0; i--) B.push(S(.82, i / 10 * .5 - .02)); const b = new Path2D(); B.forEach((q, i) => i ? b.lineTo(...q) : b.moveTo(...q)); b.closePath(); fillP(b, belly); }
    [[-1.7, .95, .13], [-2.3, .62, .17], [2.2, .8, .16], [2.8, 1.1, .13], [3.14, .62, .12], [1.75, 1.02, .09]].forEach(([th, u, r]) => { const d = Math.cos(yaw + th); if (d < .12) return; const x = Math.sin(yaw + th) * hw(u) * .95; fillP(add(ring(x, u, r * Math.sqrt(d), r, 12)), spot); });
  };
  c.save(); c.clip(U); skinLayer(K.shade, K.shade, K.bellyS);
  c.save(); const sh = R * .15; c.translate(-sh, -sh * .45); c.clip(U); c.translate(sh, sh * .45); skinLayer(K.skin, K.spot, K.belly); c.restore(); c.restore();

  // eyes
  domes.forEach(d => {
    const ca = Math.cos(d.a); if (d.d < -.55) return;
    if (ca < .1) return;
    if (eye.happy) { const h = [], e = Math.pow(ca, .7) * .25, hx = d.x + Math.sin(d.a) * .12; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; h.push(P(hx - Math.cos(a) * e, d.u - .1 + pitch * .06 + Math.sin(a) * .2 * (eye.happy < 0 ? -1 : 1) + (eye.happy < 0 ? .1 : 0))); } inkP(spline(new Path2D(), h, false), lw * 1.9); return; }
    const er = .315 * eye.wide, fw = Math.pow(ca, .7), ex = d.x + Math.sin(d.a) * .13, eu = d.u - .02 + pitch * .06, W = add(ring(ex, eu, er * fw, er)); fillP(W, PAL.white);
    c.save(); c.clip(W);
    const pr = .205 * eye.pupil, px = ex + eye.lookX * .12 * fw, pu = eu + eye.lookY * .1;
    fillP(add(ring(px, pu, pr * fw, pr)), INK); fillP(add(ring(px - .07 * fw, pu + .08, .055 * fw, .055, 10)), PAL.white);
    const lid = clamp(Math.max(1 - eye.open, K.lid && eye.open <= 1 ? K.lid * (o.lidk ?? 1) : 0));
    if (lid > .01) { const y = eu + er - lid * 2 * er, sl = (eye.brow || 0) * .14 * d.s, L = new Path2D(); const q = [P(ex - .5, y - sl), P(ex, y - .03), P(ex + .5, y + sl)]; L.moveTo(...P(ex - .5, eu + .6)); q.forEach(z => L.lineTo(...z)); L.lineTo(...P(ex + .5, eu + .6)); L.closePath(); fillP(L, K.skin); inkP(spline(new Path2D(), q, false)); }
    c.restore(); inkP(W);
  });

  if (K.scarf) { scarf(c, sc); if (nape >= 0) scarfTails(c, sc); }
  if (front) {
    const um = .8 + m.dy, N = 14, topL = [], botL = [];
    [-.1, .1].forEach(th => { const q = S(th, .97 + m.dy * .5); c.fillStyle = INK; c.beginPath(); c.arc(q[0], q[1], Math.max(1.6, R * .022), 0, TAU); c.fill(); });
    const t0 = Math.max(-1, (-1.5 - yaw) / m.w), t1 = Math.min(1, (1.5 - yaw) / m.w);
    for (let i = 0; i <= N; i++) { const t = lerp(t0, t1, i / N), e = Math.sqrt(Math.max(0, 1 - t * t)), y = um + m.smile * t * t * .17; topL.push(S(t * m.w, y + m.open * .08 * e)); botL.push(S(t * m.w, y - m.open * .52 * e - (m.open ? .0 : 0))); }
    // throat balloon
    const s = o.sac || 0;
    if (s > .02) {
      const r = lerp(.24, .7, s), sx = Math.sin(yaw) * (.62 + r * .5), su = um - .1 - m.open * .46 - r * .78 + pitch * .05, b = add(ring(sx, su, r * 1.06, r * .95, 24)); fillP(b, '#EFD08C');
      c.save(); c.clip(b); c.translate(-r * R * .16, -r * R * .1); fillP(b, K.sac); c.restore();
      const hi = []; for (let i = 0; i <= 6; i++) { const a = Math.PI * lerp(.62, .88, i / 6); hi.push(P(sx + Math.cos(a) * r * .8, su + Math.sin(a) * r * .72)); } c.lineCap = 'round'; c.strokeStyle = PAL.white; c.lineWidth = R * .055; c.stroke(spline(new Path2D(), hi, false));
      inkP(b);
    }
    if (m.open > .03) {
      const M = new Path2D(); topL.forEach((q, i) => i ? M.lineTo(...q) : M.moveTo(...q)); botL.reverse().forEach(q => M.lineTo(...q)); M.closePath(); fillP(M, '#3A1218');
      c.save(); c.clip(M); const tq = S(0, um - m.open * .5), tr = P(Math.sin(yaw), um); c.fillStyle = '#F2706B'; const tg = add(ring(Math.sin(yaw) * .9, um - m.open * .52 - .06, Math.max(.12, m.w * .62), .1 + m.open * .16, 16)); c.fill(tg); inkP(tg, lw * .8); c.restore(); inkP(M);
    } else inkP(spline(new Path2D(), topL, false));
    if (m.smile > .15 && m.w > .5) [-1, 1].forEach(q => { const a = S(q * (m.w - .02), um + m.smile * .17 + .05), b = S(q * (m.w + .05), um + m.smile * .17 - .035); if (Math.abs(yaw + q * m.w) < 1.3) { const t = new Path2D(); t.moveTo(...a); t.quadraticCurveTo(...S(q * (m.w + .06), um + m.smile * .17 + .03), ...b); inkP(t, lw * .9); } });
  }
  legs.filter(a => a.d >= -.1).forEach(drawLeg);
  [-1, 1].forEach(drawFoot);
  arms.filter(a => a.d >= -.1).forEach(drawArm);
  if (K.hat) HATS[K.hat](c, { P, R, lw, yaw, k, inkP, fillP, ring, add, lift: o.hatLift || 0, tilt: o.hatTilt || 0 });
  return { P, S, R };
}

function scarf(c, { P, lw, inkP, fillP }) {
  const a = [], b = []; for (let i = 0; i <= 14; i++) { const x = i / 14 * 2 - 1, e = Math.sqrt(1 - x * x); a.push(P(x * 1.0, .62 - .16 * e)); b.push(P(x * 1.03, .42 - .18 * e)); }
  const p = new Path2D(); a.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); b.reverse().forEach(q => p.lineTo(...q)); p.closePath(); fillP(p, PAL.red); inkP(p);
  const f = new Path2D(); [[-.35, .1], [.3, -.05]].forEach(([x, d]) => { f.moveTo(...P(x, .45)); f.quadraticCurveTo(...P(x + d, .38), ...P(x + d * 1.4, .3)); }); inkP(f, lw * .7);
}
function scarfTails(c, { P, R, lw, yaw, inkP, fillP, tail }) {
  const s = P(Math.sin(yaw + 2.5) * .96, .52), [tx, ty] = tail, L = Math.hypot(tx, ty) || 1, nx = ty / L, ny = tx / L;
  [[.72, -.16, PAL.redD], [1, .12, PAL.red]].forEach(([l, off, col]) => {
    const at = (u, w) => { const wob = Math.sin(u * 4.2 + off * 6) * .12 * u; return [s[0] + R * (tx * l * u + nx * (w + wob + off * u)), s[1] - R * (ty * l * u - ny * (w + wob + off * u))]; };
    const w = u => lerp(.07, .17, u), A = [], B = []; for (let i = 0; i <= 10; i++) { const u = i / 10; A.push(at(u, w(u))); B.push(at(u, -w(u))); }
    const p = new Path2D(); A.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.lineTo(...at(.84, 0)); B.reverse().forEach(q => p.lineTo(...q)); p.closePath(); fillP(p, col); inkP(p);
  });
  c.beginPath(); c.arc(...s, R * .12, 0, TAU); c.fillStyle = PAL.red; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
}
const HATS = {
  flower(c, { P, R, lw, yaw, inkP, fillP, ring, add, lift }) {
    const x = Math.sin(yaw + .98) * .72, u = 1.66 + lift, f = add(...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU + .3; return ring(x + Math.cos(a) * .19, u + Math.sin(a) * .19, .15, .15, 10); })); inkP(f, 2 * lw); fillP(f, '#FF8FA8'); const m = add(ring(x, u, .11, .11, 10)); fillP(m, '#FFE27A'); inkP(m, lw * .9);
  },
  pad(c, { P, R, lw, yaw, inkP, fillP, lift, tilt }) {
    const cx = Math.sin(yaw) * .1 + .06, cu = 1.74 + lift, rx = .74, ry = .27, t = .1 + tilt, mk = dy => { const p = new Path2D(), pt = (a, r = 1) => { const u = Math.cos(a) * rx * r, v = Math.sin(a) * ry * r; return P(cx + u * Math.cos(t) - v * Math.sin(t), cu + dy + u * Math.sin(t) + v * Math.cos(t)); }; p.moveTo(...pt(0, .08)); for (let i = 0; i <= 30; i++) p.lineTo(...pt(-.62 - .24 + -(i / 30) * (TAU - .48))); p.closePath(); return { p, pt }; };
    const lo = mk(-.07), hi = mk(0); inkP(lo.p, 2 * lw); fillP(lo.p, '#2C7A55'); inkP(hi.p, lw); fillP(hi.p, '#46A673'); inkP(hi.p);
    c.strokeStyle = '#2C7A55'; c.lineWidth = lw * .8; [.3, 1.05, 1.8, 2.6, 3.4, 4.2].forEach(a => { c.beginPath(); c.moveTo(...hi.pt(a, .16)); c.lineTo(...hi.pt(a, .8)); c.stroke(); });
  },
  tophat(c, { P, R, lw, yaw, inkP, fillP, ring, lift, tilt }) {
    const x0 = Math.sin(yaw) * .06, u0 = 1.42 + lift, t = -.12 + tilt, Q = (x, u) => P(x0 + x * Math.cos(t) + u * Math.sin(t), u0 + u * Math.cos(t) - x * Math.sin(t));
    const br = new Path2D(); spline(br, ring(0, 0, .42, .12, 18, Q)); fillP(br, '#2A2023'); inkP(br);
    const cy = new Path2D(); cy.moveTo(...Q(-.25, .02)); cy.quadraticCurveTo(...Q(0, -.09), ...Q(.25, .02)); cy.lineTo(...Q(.29, .55)); cy.lineTo(...Q(-.29, .55)); cy.closePath(); fillP(cy, '#2A2023'); inkP(cy);
    const bd = new Path2D(); bd.moveTo(...Q(-.255, .06)); bd.quadraticCurveTo(...Q(0, -.05), ...Q(.255, .06)); bd.lineTo(...Q(.265, .18)); bd.quadraticCurveTo(...Q(0, .07), ...Q(-.265, .18)); bd.closePath(); fillP(bd, PAL.red);
    const tp = new Path2D(); spline(tp, ring(0, .55, .29, .08, 16, Q)); fillP(tp, '#574649'); inkP(tp);
    c.strokeStyle = '#8b777a'; c.lineWidth = R * .035; c.beginPath(); c.moveTo(...Q(-.19, .22)); c.lineTo(...Q(-.21, .43)); c.stroke();
  },
};
