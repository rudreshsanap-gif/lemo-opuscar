// Cassette Choir: one function of time. The choir is posed from the tape position p(t); Skip lives in real time.
import { PAL, World, lerp, clamp, TAU, spline } from './pen.js';
import { scene, makeWorld, SR, ORDER } from './scene.js';
import { keyTop, KEYS, M, barZ } from './machine.js';
import { ribbon, curl, pencil } from './props.js';
import { tape, SONG, PRESS, BG, RATCHET, DUR } from './timeline.js';
const W0 = makeWorld(null), SEATS = { pip: .92, moss: 3.8, dewey: 6.6, bo: 9.75 }, IX = { pip: 0, moss: 1, dewey: 2, bo: 3 };
const io = x => (x = clamp(x)) * x * (3 - 2 * x), out3 = x => 1 - Math.pow(1 - clamp(x), 3), in2 = x => clamp(x) ** 2, back = x => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
const EASE = { s: io, o: out3, i: in2, b: back, l: clamp, h: x => (x >= 1 ? 1 : 0) };
// keyframes [time, value, ease into it]
const K = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const a = k[i - 1], b = k[i]; return lerp(a[1], b[1], EASE[b[2] || 's']((t - a[0]) / (b[0] - a[0]))); } return k[k.length - 1][1]; };
const win = (t, a, b, r = .12) => io((t - a) / r + .5) * io((b - t) / r + .5), hit = (t, a, d = .12) => t < a ? 0 : Math.exp(-(t - a) / d), spring = (t, a, f = 5, d = .16) => t < a ? 0 : Math.exp(-(t - a) / d) * Math.cos((t - a) * f * TAU);
const env = (n, p) => { let e = 0; const b = p * 2; for (const [s, d, , , v] of SONG[n]) { if (b < s - .05 || b > s + d + .25) continue; e = Math.max(e, v * clamp((b - s + .05) / .14) * clamp((s + d + .2 - b) / .25)); } return Math.min(1.1, e); };
// a clock for the flames that is seamless across the loop (every wave in the rig has a whole-number frequency)
const P0 = tape(.5), P1 = tape(21.5), LEN = Math.round((36 - 21.5 + P1 - P0 + .5) / TAU) * TAU, RATE = (LEN - .5 - (P1 - P0)) / (36 - 21.5);
const flameClock = t => t < .5 ? t - .5 : t < 21.5 ? tape(t) - P0 : P1 - P0 + (t - 21.5) * RATE;
const skipClock = t => t * 6 * TAU / 36;

// ---- choir
const JOIN = { pip: 0, moss: 1, dewey: 2, bo: 3 };
const WRAP = { pip: [21.6, 25.35], moss: [21.85, 25.05], dewey: [22.1, 24.75], bo: [22.35, 24.45] };
// no pose ever switches in one frame: arms, mouth, flame and lean are blended over five frames
const SOFT = ['armL', 'armR', 'open', 'sway', 'fh', 'flare', 'wind', 'dz', 'lid', 'shY'], TAP = [[-2, .12], [-1, .23], [0, .3], [1, .23], [2, .12]];
const soften = (f, t) => { const o = f(t), q = TAP.map(([j]) => j ? f((t + j / 60 + DUR) % DUR) : o); for (const k of SOFT) if (q.every(x => typeof x[k] === 'number')) o[k] = q.reduce((a, x, i) => a + x[k] * TAP[i][1], 0); return o; };
export const choir = (n, t) => soften(x => choir0(n, x), t), skip = t => soften(skip0, t);
function choir0(n, t) {
  const i = IX[n], T = t >= 16 && t < 20 ? 16 : t, p = tape(T), b = p * 2, R = SR[n], big = n === 'bo';
  const fast = win(T, 8, 11, .1), slow = K(T, [[10.95, 0], [11.4, .35], [13.8, 1], [14.12, 0]]), rew = win(T, 14.05, 15.99, .1) * (T < 16 ? 1 : 0), chor = win(T, 26, 34.02, .06), tied = win(t, 21, 25.95, .08);
  const asleep = Math.max(1 - out3((t - .52 - i * .06) / .22), K(t, [[34.08 + i * .08, 0], [34.36 + i * .08, 1, 'o']])), on = T >= .5 && T < 21.3 || chor > 0;
  const e = on ? env(n, p) * (1 - asleep) : 0, wob = Math.abs(Math.sin(Math.PI * b)), joined = p >= JOIN[n] - .3 ? 1 : .35;
  const lively = on ? (1 - asleep) * joined : 0, dirn = Math.sin(Math.PI * b * .5 + i * .5);
  const o = { yaw: { pip: .05, moss: -.2, dewey: -.28, bo: -.4 }[n] - .12 * dirn * lively, k: 1 + (.075 * wob - .035) * lively + .09 * e, wx: undefined, rot: .05 * dirn * lively, lean: 0, sway: .22 * Math.sin(Math.PI * b * .5 + .4 + i * .5) * lively, fh: .92 + .1 * wob * lively + .3 * e, open: Math.min(1, e * (big ? .85 : .95)), lid: big ? .42 - .3 * Math.min(1, e) : 0, wide: 1 + .05 * e, armL: clamp((.22 + .3 * dirn) * lively + (e > 0 ? .3 * e : 0)), armR: clamp((.22 - .3 * dirn) * lively + .25 * e), flare: .2 + .3 * wob * lively, dz: 0, px: 0, py: 0, happy: n === 'moss' && e > .25 && !tied ? 1 : 0, shades: n === 'dewey', t: flameClock(T), wind: 0 };
  // waking up: a jump on the first stomp
  const wk = t - .55 - i * .05; if (wk > 0 && wk < .5 && t < 2) { o.dz += .55 * Math.sin(Math.PI * wk / .5) ** 1; o.k += .16 * Math.sin(Math.PI * wk / .5); o.wide = 1.15; o.fh += .5 * Math.sin(Math.PI * wk / .5); }
  // the loud chord at p = 8 (and the frozen picture of it)
  const ch = b > 15.9 && b < 17.6 ? clamp((b - 15.9) / .3) * clamp((17.6 - b) / .4) : 0; if (ch) { o.armL = lerp(o.armL, 1, ch); o.armR = lerp(o.armR, 1, ch); o.k += .08 * ch; o.fh += .15 * ch; o.dz += .25 * ch; if (big) o.lid *= 1 - ch; }
  if (fast) { o.k += .2 * fast; o.wx = lerp(1 / Math.pow(o.k, .55), .8, fast); o.px += fast * 4 * Math.sin(t * 97 + i * 2); o.wide += .1 * fast; o.fh += .28 * fast; o.lid *= 1 - fast; o.happy = 0; o.armL = lerp(o.armL, .5 + .5 * Math.sin(b * Math.PI * 2 + i), fast * .8); o.armR = lerp(o.armR, .5 - .5 * Math.sin(b * Math.PI * 2 + i), fast * .8); }
  if (slow) { o.k = lerp(o.k, .7 + .04 * Math.sin(t * 2 + i), slow); o.wx = lerp(1 / Math.pow(o.k, .55), 1.24, slow); o.sway = lerp(o.sway, [1.1, .85, 1.2, .8][i] + .25 * Math.sin(t * 2.4 + i), slow); o.fh = lerp(o.fh, .82, slow); o.lid = lerp(o.lid, .52, slow); o.rot += .09 * slow * Math.sin(t * 1.8 + i * .8); o.open = lerp(o.open, .55 + .35 * Math.sin(t * 2.6 + i) ** 2, slow * .9); o.armL *= 1 - slow; o.armR *= 1 - slow; o.happy = 0; o.wide = 1; }
  if (rew) { o.sway = lerp(o.sway, -1.15, rew); o.rot -= .12 * rew; o.px -= rew * (10 + 4 * Math.sin(t * 80 + i)); o.wide = lerp(o.wide, 1.12, rew); o.lid *= 1 - rew; o.wind = -1.1 * rew; o.happy = 0; o.k = lerp(o.k, .96, rew * .6); }
  if (chor) { const wave = Math.max(0, Math.sin(Math.PI * (b - i * .25))); o.dz += .5 * wave * chor; o.fh += .28 * chor; const sq = clamp(2.2 * Math.sin(Math.PI * b), -1, 1); o.armL = lerp(o.armL, .72 + .28 * sq, chor * .85); o.armR = lerp(o.armR, .72 - .28 * sq, chor * .85); o.flare += .3; o.lid *= 1 - chor * .8; const end = io((t - 33) / .2); if (end) { o.armL = lerp(o.armL, 1, end); o.armR = lerp(o.armR, 1, end); o.k += .08 * end; o.dz *= 1 - end * .7; } }
  // Bo: poked twice, blown out like a candle, lit again on the last chorus, then the platform
  if (big) {
    const po = spring(t, 17.76, 6, .14) + spring(t, 18.06, 6, .16) * 1.4; o.px -= 12 * po; o.rot -= .05 * po; o.wx = (o.wx || 1 / Math.pow(o.k, .55)) * (1 - .07 * po);
    if (t > 18.55 && t < 26) { const blow = K(t, [[18.55, 0], [18.62, 1], [18.76, 1.25], [18.84, 0, 'i']]); o.sway = lerp(o.sway, -1.5, Math.min(1, blow)); o.fh = K(t, [[18.6, o.fh], [18.74, .7], [18.82, 0, 'i']]); }
    if (t >= 26 && t < 34) o.fh = K(t, [[26, 0], [26.09, 2.1, 'o'], [26.45, 1.05], [26.6, 1.25]]) + (t > 26.6 ? o.fh - 1.25 : 0);
    if (t > 29.9 && t < 34.06) { const ride = K(t, [[29.98, 0], [30.05, 1]]); o.fh = lerp(o.fh, 1.3 + .5 * io((t - 31.6) / .5) - .5 * spring(t, 30, 2.6, .3) + .06 * wob, ride); o.dz *= 1 - ride; o.sway = lerp(o.sway, .12 * Math.sin(b * Math.PI * .5), ride); o.k = lerp(o.k, 1 - .12 * spring(t, 30, 3, .2) + .03 * wob, ride); }
    o.k *= 1 - .34 * hit(t, 34.75, .07) + .1 * spring(t, 34.8, 5, .12) * (t > 34.8);
  }
  if (tied) { const jolt = hit(t, 21, .5), st = t > 21 ? 1 : 0; const w0 = WRAP[n][0], w1 = WRAP[n][1], sq = hit(t, w0, .1); o.k = lerp(o.k, .98 - .12 * sq + .1 * jolt, tied); o.wx = lerp(o.wx || 1 / Math.pow(o.k, .55), 1 + .02 * Math.sin(t * 3 + i), tied * .7); o.armL *= 1 - st; o.armR *= 1 - st; o.lid = 0; o.happy = 0; o.wide = 1.12; o.open = t < w0 + .1 ? .9 * out3((t - 21.05) / .1) : 0; o.fh = big ? 0 : lerp(o.fh, .8 + .5 * jolt, tied); o.sway = .5 * Math.sin(t * 9 + i) * jolt; o.rot += .1 * Math.sin(t * 13 + i * 1.7) * jolt + .04 * [1, -1, 1, -1][i] * tied; o.px += 7 * Math.sin(t * 46 + i) * jolt; o.dz += .5 * Math.max(0, Math.sin((t - 21) * 8 + i)) * jolt;
    o.yaw = K(t, [[21, o.yaw], [21.2, .1 * (i - 1.5)], [22.9, .1 * (i - 1.5)], [23, -.35 + .03 * i], [23.55, -.35], [23.75, -.25]]); [23.05, 23.2, 23.35, 23.5].forEach((q, j) => { if (j === i && t > q && t < q + .12) o.wide = .09; }); if (t > 24.15 && t < 24.28 && i < 2) o.wide = .09;
    const un = clamp((t - (w1 - .42)) / .42); if (un > 0 && un < 1) { o.yaw += TAU * 2 * io(un); o.dz += .35 * Math.sin(Math.PI * un); o.wind = 1.2 * Math.sin(Math.PI * un); o.flare = .9; } if (t > w1) { const u = clamp((t - w1) / .4); o.open = .5 * Math.sin(Math.PI * u); o.armL = o.armR = .8 * Math.sin(Math.PI * u); o.wide = 1.05; if (big) o.lid = .25; } }
  if (n === 'dewey') { o.shY = K(t, [[21, 0], [21.12, -84, 'o'], [21.3, -66], [26, -66], [26.12, 0, 'i']]); o.shades = 1; if (t > 21 && t < 26) o.happy = 0; }
  if (asleep) { const br = Math.sin((t < 1 ? t + 36 : t) * TAU / 2 + i * .7); o.lid = lerp(o.lid, 1, asleep); o.happy = 0; o.fh = lerp(o.fh, .46 + .035 * br, asleep); o.k = lerp(o.k, .93 + .02 * br, asleep) * (big ? 1 - .3 * hit(t, 34.75, .07) : 1); o.rot = lerp(o.rot, [.07, -.06, .06, -.05][i], asleep); o.open = lerp(o.open, 0, asleep); o.sway *= 1 - asleep; o.armL *= 1 - asleep; o.armR *= 1 - asleep; o.dz *= 1 - asleep; o.yaw = lerp(o.yaw, [.1, .15, -.1, -.15][i], asleep); o.wide = 1; if (big) o.wx = 1 / Math.pow(o.k, .55); }
  const drop = hit(t, 34.02 + i * .08, .12) * (t > 34); o.k -= .1 * drop;
  // the whole bar shakes on a stomp
  o.py = (o.py || 0) - 0; return o;
}
const boSeat = () => W0.p(SEATS.bo, M.by, barZ(SEATS.bo, .4));

// ---- keys
const pressed = (k, t) => { let v = 0; for (const [n, a, b, s] of PRESS) { if (n !== k) continue; const d = s ? K(t, [[a - .02, 0], [a + .04, .22], [b - .5, .92, 'l'], [b - .06, 1]]) : clamp((t - a + .015) / .035), u = t > b ? 1 - out3((t - b) / .09) - .12 * spring(t, b + .06, 7, .06) : 1; v = Math.max(v, Math.min(1.05, d * u)); } return v; };
// ---- Skip: where his feet are
const keyAt = (k, t, dx = 0) => { const [x, y, z] = keyTop(KEYS.indexOf(k), pressed(k, t)), q = W0.p(x + dx, y, z); return [q[0], q[1] + 6]; };
const hub = i => W0.p(4.95 + .42 + (i ? 3.94 : 1.72), 1.65 + .4 + 1.12 + .58, 2.18);
const nearBo = t => { const [x, y] = boSeat(); return [x + 232 - 8 * spring(t, 17.75, 6, .1) + 5 * Math.sin(t * 2.2), y - 6 + 7 * Math.sin(t * 3)]; };
const flameTop = t => { const o = choir('bo', t), [x, y] = boSeat(), k = o.k; return [x - 36 + 30 * o.sway, y - 12 - (.862 * (216 + 160 * Math.max(0, o.fh))) * k + 42]; };
const wind = t => { const h = hub(1); return [h[0] - 118, h[1] + 34]; };
const HOP = [ // [from, to, t0, t1, height]
  [t => [keyAt('play', .5)[0], keyAt('play', .5)[1] - 1500], t => keyAt('play', t), 0, .5, 0, 'fall'],
  [t => keyAt('play', t), t => keyAt('ff', t), 7.6, 8, 150], [t => keyAt('ff', t), t => keyAt('stop', t), 10.6, 11, 130], [t => keyAt('stop', t), t => keyAt('rew', t), 13.6, 14, 170], [t => keyAt('rew', t), t => keyAt('pause', t), 15.6, 16, 190],
  [t => keyAt('pause', t), nearBo, 17.02, 17.66, 60, 'float'], [nearBo, t => keyAt('play', t), 19.7, 20, 90], [t => keyAt('play', t), t => keyAt('ff', t), 20.06, 20.25, 80], [t => keyAt('ff', t), t => keyAt('rew', t), 20.31, 20.5, 90], [t => keyAt('rew', t), t => keyAt('play', t), 20.56, 20.75, 110],
  [t => keyAt('play', t), t => keyAt('rec', t, .05), 21, 21.5, 260, 'tumble'], [t => keyAt('rec', t, .05), wind, 23.72, 24, 120], [wind, t => keyAt('play', t), 25.6, 26, 330], [t => keyAt('play', t), t => flameTop(Math.min(t, 34)), 29.55, 30, 300],
  [() => flameTop(34), t => { const [x, y] = boSeat(); return [x - 10, y - 12 - 245]; }, 34.52, 34.75, 0, 'drop'], [t => { const [x, y] = boSeat(); return [x - 10, y - 12 - 245]; }, t => [560, -420], 34.75, 35.2, 0, 'launch'],
];
const restAt = t => { let g = HOP[0][1]; for (const h of HOP) if (t >= h[3]) g = h[1]; return g(t); };
function skip0(t) {
  let X, Y, air = 0, vk = 0, mode = '';
  const hop = HOP.find(h => t >= h[2] && t < h[3]);
  if (hop) { const [f, g, a, b, h, m] = hop, u = (t - a) / (b - a), A = f(t), B = g(t); mode = m || 'hop'; const e = m === 'fall' || m === 'drop' ? u * u : m === 'float' ? io(u) : m === 'launch' ? 1 - (1 - u) ** 2 : u; X = lerp(A[0], B[0], m === 'fall' ? 1 : e); Y = lerp(A[1], B[1], e) - h * 4 * u * (1 - u); air = 1; vk = m === 'float' ? .03 : m === 'fall' ? .3 : m === 'drop' ? .18 : .22 * Math.abs(1 - 2 * u); }
  else [X, Y] = restAt(t);
  const o = { X, Y, k: 1 + vk, yaw: .4, open: 0, wide: 1, armL: 0, armR: 0, fh: 1, sway: 0, rot: 0, wind: 0, flare: .25, lid: 0, t: skipClock(t), seed: 3, contact: !air, cs: 1, embers: 1 };
  for (const h of HOP) { const [, , a, b, , m] = h; if (m !== 'float' && m !== 'drop' && m !== 'launch' && m !== 'fall') o.k -= .2 * io((t - a + .14) / .12) * (t < a ? 1 : 0) * (t > a - .14 ? 1 : 0); if (t >= b && t < b + .7 && m !== 'float' && m !== 'launch' && m !== 'drop') { const tau = t - b; o.k -= .36 * Math.exp(-tau / .09) * Math.cos(tau * 26); } }
  const bt = t * 2, wob = Math.abs(Math.sin(Math.PI * bt)), dirn = Math.sin(Math.PI * bt * .5);
  if (air) { o.armL = o.armR = 1; o.flare = .9; o.sway = clamp((hop[0](t)[0] - hop[1](t)[0]) / 260, -1, 1) * .7; o.wind = o.sway; if (mode === 'fall') { o.fh = 1.35; o.open = .9; o.wide = 1.1; } }
  // conducting on PLAY
  const song = win(t, .7, 7.5, .2) + win(t, 26.1, 29.45, .15); if (song) { const g = t > 20 ? 1.3 : 1; o.k += .1 * wob * song * g; const h = Math.max(0, Math.sin(Math.PI * bt)) * 16 * song * g * (t > 2 ? 1 : 0); o.Y -= h; o.rot = .07 * dirn * song * g; o.sway = .3 * dirn * song; o.armL = lerp(o.armL, clamp(.6 + .45 * dirn), song); o.armR = lerp(o.armR, clamp(.6 - .45 * dirn), song); o.yaw = lerp(.4, .5 + .1 * dirn, song); o.open = t > 26 ? .5 + .4 * wob : .25 + .2 * wob; o.fh = 1 + .15 * wob * g; }
  o.yaw = K(t, [[0, .3], [.5, .3], [.7, .5], [1.35, .5], [1.5, 0], [1.75, 0], [1.9, .5], [7.4, .5], [7.6, .85], [8.1, .35], [10.5, .3], [10.65, .7], [11.1, .25], [13.5, .25], [13.65, -.6], [14.1, .2], [15.55, .3], [15.7, .8], [16.1, .55], [16.55, .55], [16.68, 0], [16.95, 0], [17.1, .7], [17.6, -.35], [17.7, -.8], [18.88, -.8], [19.02, -.02], [19.6, .02], [19.7, -.9], [20.05, .15], [21, .15], [21.1, -.4], [21.5, .5], [22.9, .6], [23, .6], [23.5, .1], [23.7, .8], [24.05, .55], [25.5, .55], [25.7, -.4], [26.05, .45], [29.4, .5], [29.6, .85], [30.1, -.1], [33.9, -.2], [34.05, 0], [34.5, 0], [35.1, 0], [36, .3]]) + (song ? .08 * dirn : 0);
  if (t > .5 && t < .75) { o.open = .3; }
  if (t > 1.45 && t < 1.8) { o.happy = 1; }
  // loves the fast tape
  const ff = win(t, 8.1, 10.55, .15); if (ff) { const q = Math.abs(Math.sin(Math.PI * bt * 2)); o.Y -= 34 * q * ff; o.k += .1 * q * ff; o.happy = 1; o.open = .8; o.armL = o.armR = lerp(.5, 1, q); o.fh = 1.25; o.contact = q < .4; o.rot = .1 * Math.sin(Math.PI * bt); }
  // leaning on STOP
  const st = win(t, 11.1, 13.45, .15); if (st) { const pr = pressed('stop', t); o.k = lerp(o.k, .86 - .06 * Math.sin(t * 9) ** 2, st); o.X += 2.5 * Math.sin(t * 70) * st; o.fh = 1.2 + .1 * Math.sin(t * 21); o.lid = .34 * st; o.open = .22; o.armL = o.armR = .12; o.rot = .05 * Math.sin(t * 9) * st; o.sway = .2 * Math.sin(t * 8); if (t > 12.6 && t < 12.72) o.wide = .09; }
  // blown about by the rewind
  const rw = win(t, 14.1, 15.5, .12); if (rw) { o.sway = lerp(o.sway, -1.4, rw); o.wind = -1.3 * rw; o.rot = -.2 * rw + .03 * Math.sin(t * 60); o.X += 3 * Math.sin(t * 77) * rw; o.open = .75; o.wide = 1.14; o.armL = lerp(o.armL, 1, rw); o.armR = lerp(o.armR, .8, rw); o.fh = 1.1; }
  // alone in the silence
  if (t > 16.1 && t < 17) { o.armL = o.armR = 0; if (t > 16.42 && t < 16.52) o.wide = .09; o.rot = .1 * io((t - 16.6) / .12) * io((17 - t) / .1); }
  if (t > 17.02 && t < 19.7) { o.armL = o.armR = .35; o.flare = .5; o.contact = false; o.wind = .25 * Math.sin(t * 3); o.fh = 1; const pk = Math.max(win(t, 17.7, 17.84, .08), win(t, 18.0, 18.14, .08)); if (t > 17.6 && t < 18.3) { const reach = K(t, [[17.6, 0], [17.76, 1, 'o'], [17.9, .35], [18.05, 1.1, 'o'], [18.25, 0]]); o.armL = [lerp(-68, -170, reach), lerp(-60, -112, reach)]; o.rot = -.1 * reach; } if (t >= 18.2 && t < 18.95) { const br = K(t, [[18.2, 0], [18.52, 1], [18.6, -.5, 'o'], [18.85, -.35], [18.95, 0]]); o.k = 1 + .14 * br; o.wx = 1 + .13 * Math.max(0, br); o.rot = .1 * br; o.open = t > 18.55 && t < 18.86 ? .42 : 0; o.lid = t > 18.5 && t < 18.86 ? .3 : 0; o.armL = o.armR = .2; } if (t > 18.95) { o.wide = K(t, [[18.95, 1], [19.05, 1.22, 'o'], [19.6, 1.18]]); o.fh = K(t, [[18.95, 1], [19.05, 1.35, 'o'], [19.3, .8]]); if (t > 19.3 && t < 19.4) o.wide = .09; o.open = t > 19.42 ? .22 : 0; o.armL = o.armR = K(t, [[19, .3], [19.1, .75, 'o'], [19.6, .75]]); o.k = 1 + .1 * spring(t, 19, 5, .15); o.X += t > 19.42 ? 2.5 * Math.sin(t * 60) : 0; } }
  if (t > 19.95 && t < 21) { o.wide = 1.18; o.open = .8; o.armL = o.armR = 1; o.fh = 1.35; o.contact = !air; }
  if (t > 21 && t < 21.5) { o.rot = -TAU * io((t - 21) / .5); o.pivot = 1; o.open = 1; o.wide = 1.2; }
  if (t >= 21.5 && t < 23.72) { o.armL = o.armR = K(t, [[21.5, .9], [22.5, .5], [23, 0]]); o.wide = K(t, [[21.5, 1.2], [23, 1.12], [23.55, 1]]); o.open = K(t, [[21.5, .8], [22.7, .45], [22.95, 0]]); o.fh = K(t, [[21.5, 1.2], [23, .8], [23.6, .8], [23.68, 1.3]]); if (t > 23.52 && t < 23.6) o.wide = .09; if (t > 23.6) { o.armR = [lerp(68, 108, out3((t - 23.6) / .08)), lerp(-50, -190, out3((t - 23.6) / .08))]; o.happy = 1; } }
  if (t >= 23.6 && t < 24) { o.armR = [108, -190]; o.armL = .4; o.happy = 1; }
  // winding the tape back
  if (t >= 24 && t < 25.6) { const a = crank(t), pp = pencilAt(t), s = SR.skip / 116; o.k = .98 + .05 * Math.sin(a) + .05 * Math.sin(t * 9) * .3; o.rot = .1 * Math.cos(a); o.X += 12 * Math.cos(a); const G = [(pp.grip[0] - o.X) / s, (pp.grip[1] - o.Y) / s]; o.armR = G; o.armL = .3 + .3 * Math.sin(a); o.lid = .22; o.open = .25 + .25 * io((t - 24.8) / .5); o.fh = 1 + .4 * io((t - 24.4) / 1); o.sway = -.4 * Math.cos(a); o.contact = true; }
  // on top of Bo's flame: the top note
  if (t >= 30 && t < 34.52) { const s1 = env('skip', tape(t)); o.contact = false; o.k = 1 - .28 * hit(t, 30, .1) + .06 * wob * (t < 34 ? 1 : 0) + .1 * s1; o.open = t < 34 ? Math.min(1, s1 * .95) : 0; o.fh = 1.1 + .4 * s1; o.armL = o.armR = t < 34 ? .75 + .25 * s1 : K(t, [[34, 1], [34.25, .5]]); o.rot = t < 34 ? .06 * dirn : 0; o.wide = t < 34 ? 1.05 : K(t, [[34, 1], [34.08, 1.2, 'o'], [34.5, 1.16]]); if (t > 34.3 && t < 34.4) o.wide = .09; o.flare = .8; o.happy = t < 32 && s1 < .2 ? 1 : 0; if (t > 34) { o.fh = .8; o.X += t > 34.42 ? 4 * Math.sin((t - 34.42) * 90) : 0; } }
  if (mode === 'drop') { o.wide = 1.2; o.open = .5; o.armL = o.armR = 1; } if (mode === 'launch') { o.wide = 1.2; o.open = 1; o.armL = o.armR = .1; }
  if (o.pivot) { o.pivotSpin = o.rot; }
  if (t > 35.2) o.off = 1;
  return o;
}
// ---- the pencil: one turn per ratchet pair, faster and faster
const crank = t => { let n = 0; for (const r of RATCHET) if (r <= t) n++; const a = RATCHET[n - 1] ?? 24, b = RATCHET[n] ?? 25.6; return t < 24 ? 0 : (n + clamp((t - a) / (b - a))) * 1.05; };
function pencilAt(t) { const h = hub(1), a = crank(t), top = [Math.cos(a) * 34, Math.sin(a) * 14], ang = Math.atan2(top[0], 300), in_ = K(t, [[23.98, 0], [24.02, 1]]); return { x: h[0], y: h[1] + 5, ang, grip: [h[0] + top[0] * .42, h[1] - 118 + top[1] * .42], in_ }; }
const held = (o) => { const s = SR.skip / 116; return [o.X + 108 * s, o.Y - 190 * s]; };

// ---- tape everywhere
const sub = (pts, a, b) => { const n = pts.length - 1, i = Math.max(0, Math.floor(a * n)), j = Math.min(n, Math.ceil(b * n)); return j - i < 2 ? null : pts.slice(i, j + 1); };
const grow = (t, a, b, c, d) => t < c ? out3((t - a) / (b - a)) : 1 - io((t - c) / (d - c));
function tapeBack(W, t) { const g = grow(t, 21.05, 22.2, 24.1, 25.45); if (g <= .02) return; const q = (x, y, z) => W.p(x, y, z), k = hit(t, 21.1, .7), wv = 18 * Math.sin(t * 11) * k; const P = curl([q(9.3, 3.7, 2.4), q(11.6, .2, 3.6), q(11.2, -.4, 5.2), q(8.4, 0, 4.7 + wv * .01), q(4.6, 0, 5.4), q(.7, 0, 5.9), q(-.4, 0, 7.6)], 6.4, 40 + wv, 1 + t * .4 * k); const s = sub(P, 0, g); s && ribbon(W.c, s); }
function tapeFront(W, t) { const g = grow(t, 21, 21.7, 24.05, 25.5); if (g <= .02) return; const k = hit(t, 21, .7), [ax, ay] = hub(1), [bx, by] = hub(0), w = 16 * Math.sin(t * 13) * k, c = W.c;
  const R = sub(curl([[ax, ay], [ax + 60, ay - 90 - 260 * k], [ax + 170, ay - 40 - 120 * k], [ax + 215, ay + 90], [ax + 160, ay + 230], [ax + 40, ay + 360]], 4.4, u => 62 - 20 * u + w, 2.6 + t * .5 * k), 0, g), L = sub(curl([[bx, by], [bx - 40, by - 60 - 340 * k], [bx - 170, by + 10 - 180 * k], [bx - 240, by + 190], [bx - 130, by + 330], [bx + 20, by + 380]], 5.2, u => 58 - 18 * u + w, .4 - t * .5 * k), 0, g); L && ribbon(c, L); R && ribbon(c, R); }
const BANDS = { pip: [[-70, 74, 11, -5], [-118, 104, 13, 7], [-236, 104, 12, -8]], moss: [[-62, 78, 11, 6], [-100, 92, 12, -7], [-124, 106, 13, 5]], dewey: [[-66, 76, 11, -6], [-112, 104, 13, 6], [-230, 106, 12, 9]], bo: [[-58, 78, 12, 5], [-86, 88, 12, -6], [-118, 106, 14, 6]] };
function bands(c, f, n, t, front) { const [a, b] = WRAP[n], g = t < b - .42 ? clamp((t - a) / .35) : 1 - clamp((t - b + .42) / .42); if (g <= 0) return; BANDS[n].forEach(([y, rx, ry, tilt], i) => { const u = clamp(g * 3 - i); if (u <= 0) return; const pts = []; for (let j = 0; j <= 14; j++) { const q = (front ? 0 : Math.PI) + (1 - j / 14 * u) * Math.PI, x = Math.cos(q) * rx; pts.push(f.at(x, y + Math.sin(q) * ry + tilt * x / rx)); } ribbon(c, pts, { w: 17, flat: 1 }); }); }

// ---- little ghost flames rising behind the last chorus
function embers(c, t) { if (t > 26 && t < 34.7) for (let i = 0; i < 20; i++) { const life = 2.2 + rnd(i) * 1.4, t0 = 26 + rnd(i + 40) * 1.4, a = (t - t0) / life; if (a < 0) continue; const born = t0 + Math.floor(a) * life; if (born > 33.2) continue; const u = a - Math.floor(a), x = -40 + rnd(i * 3 + 9 + Math.floor(a) * 7) * 1160 + 34 * Math.sin(u * 7 + i), y = 1500 - u * 1750; drop(c, x, y, (10 + rnd(i + 3) * 15) * Math.sin(Math.PI * u) ** .5 * (t > 34 ? clamp((34.7 - t) / .5) : 1) + .3, .3 * Math.sin(u * 14 + i)); } }

// ---- background: key colour, its symbol, rings
const bgAt = t => { let i = 0; for (let j = 0; j < BG.length; j++) if (t >= BG[j][0]) i = j; return i; };
const mixc = (a, b, u) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return `rgb(${A.map((x, i) => Math.round(lerp(x, B[i], u))).join(',')})`; };
function icon(c, k, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = col; c.lineJoin = 'round'; c.lineWidth = 34; const tri = (u, d, z = 1) => { c.beginPath(); c.moveTo(u - d * 88 * z, -112 * z); c.lineTo(u + d * 100 * z, 0); c.lineTo(u - d * 88 * z, 112 * z); c.closePath(); c.fill(); c.stroke(); }, bar = (x0, w) => { c.beginPath(); c.rect(x0, -112, w, 224); c.fill(); c.stroke(); }; if (k === 'play') tri(12, 1, 1.15); if (k === 'ff') { tri(-100, 1); tri(108, 1); } if (k === 'rew') { tri(100, -1); tri(-108, -1); } if (k === 'stop') bar(-112, 224); if (k === 'pause') { bar(-112, 66); bar(46, 66); } c.restore(); }
function backdrop(c, t, bg) { const [t0, col, sh, , , ic] = bg, beat = (t % .5) / .5;
  if (t >= 26 && t < 34) for (let i = 0; i < 4; i++) { const r = ((t - 26) / 1 + i) % 4 / 4; c.strokeStyle = mixc(col, '#FFFFFF', .3 * (1 - r)); c.lineWidth = 60 * (1 - r) + 4; c.beginPath(); c.arc(560, 700, 120 + r * 1500, 0, TAU); c.stroke(); }
  if (ic) { const s = 1.75 * back((t - t0) / .22) * (1 + (ic === 'pause' ? 0 : .05 * (1 - beat) ** 2)); s > .01 && icon(c, ic, 540 + (ic === 'ff' ? 6 : ic === 'rew' ? -6 : 0) * Math.sin(t * 60) * 1, 385, s, mixc(col, sh, .34)); } embers(c, t); }

// ---- loose bits: smoke, breath, embers, dust
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function puff(c, x, y, r, a = 1) { c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#2A2170'; c.lineWidth = 2.6; c.stroke(); c.globalAlpha = 1; }
function cloud(c, L) { c.fillStyle = '#fff'; c.strokeStyle = '#2A2170'; c.lineWidth = 5.2; L = L.filter(q => q[2] > .6); L.forEach(q => { c.beginPath(); c.arc(...q, 0, TAU); c.stroke(); }); L.forEach(q => { c.beginPath(); c.arc(...q, 0, TAU); c.fill(); }); }
function smoke(c, x, y, h, t, a = 1) { const P = []; for (let i = 0; i <= 12; i++) { const u = i / 12; P.push([x + Math.sin(u * 7.5 - t * 4) * 15 * u + 6 * u, y - h * u]); } for (const [w, col] of [[5.2, '#2A2170'], [0, '#fff']]) for (let i = 0; i < 12; i++) { const u = i / 12; c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = (12 * (1 - u) + 1.5) * a + w * a; c.beginPath(); c.moveTo(...P[i]); c.lineTo(...P[i + 1]); c.stroke(); } }
function drop(c, x, y, r, a = 0) { if (r < 2) return; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r * 2.1); c.bezierCurveTo(r * .5, -r, r, -r * .5, r, 0); c.bezierCurveTo(r, r * 1.3, -r, r * 1.3, -r, 0); c.bezierCurveTo(-r, -r * .5, -r * .5, -r, 0, -r * 2.1); c.fillStyle = '#fff'; c.strokeStyle = '#2A2170'; c.lineWidth = 5.2; c.lineJoin = 'round'; c.stroke(); c.fill(); if (r > 9) { c.beginPath(); c.moveTo(0, -r * 1.05); c.bezierCurveTo(r * .3, -r * .4, r * .58, -r * .2, r * .56, r * .16); c.bezierCurveTo(r * .5, r * .82, -r * .5, r * .82, -r * .56, r * .16); c.bezierCurveTo(-r * .58, -r * .2, -r * .3, -r * .4, 0, -r * 1.05); c.fillStyle = '#8697F6'; c.fill(); } c.restore(); }
function fx(c, t, S) {
  const [bx, by] = boSeat();
  if (t > 18.52 && t < 19) { const sk = S.skip, m = [sk.X - 76, sk.Y - 128], q = [bx - 20, by - 300], L = []; for (let i = 0; i < 9; i++) { const u = clamp((t - 18.53 - i * .022) / .26); if (u <= 0 || u >= 1) continue; const e = out3(u) * .5 + u * .5; L.push([lerp(m[0], q[0], e) + 6 * Math.sin(i * 2.4), lerp(m[1], q[1], e) - 100 * Math.sin(Math.PI * e * .85) + (i % 3 - 1) * 24 * e, (7 + 17 * e) * Math.min(1, (1 - u) * 3)]); } cloud(c, L); }
  // Bo's smoke: a puff, then a thin curl that stays until he is lit again
  const bo = S.choir.bo, topY = by - 12 - (bo.dz || 0) * 54 - .862 * (bo.k || 1) * 288 + 4, tx = bx + (bo.px || 0) - 8; if (t > 18.8 && t < 19.7) { const L = []; for (let i = 0; i < 8; i++) { const u = clamp((t - 18.8 - (i % 3) * .03) / .85), g = out3(u); L.push([tx + (i - 3.5) * 13 * (.4 + g) + 8 * Math.sin(u * 5 + i), topY - 30 - 120 * g - (i % 2) * 22, (20 + 9 * (i % 3)) * Math.sin(Math.PI * Math.min(1, u * .93 + .07)) ** .7]); } cloud(c, L); }
  const sm = clamp((t - 19.2) / .5) * clamp((26 - t) / .06) * (t < 21 || t > 22.4 ? 1 : 0) * (t > 22.4 && t < 23 ? clamp((t - 22.4) / .4) : 1); if (sm > .02) smoke(c, tx, topY + 6, 96 * sm, t, sm);
  // sleepers' last wisps, and the snore
  if (t > 34.1 && t < 35.2) ORDER.forEach((n, i) => { if (n === 'bo') return; const u = (t - 34.12 - i * .08) / .7; if (u <= 0 || u >= 1) return; const [x, y] = W0.p(SEATS[n], M.by, barZ(SEATS[n], .4)); cloud(c, [0, 1, 2, 3].map(j => [x - 8 + (j - 1.5) * 15 * (.5 + .5 * u) * (1 - .5 * u * u), y - SR[n] * 2.72 - 74 * out3(u) - (j % 2) * 12, (13 + 4 * (j % 2)) * Math.sin(Math.PI * Math.min(1, u + .12)) ** .8])); });
  // impact dust at each stomp
  for (const [k, a, b] of PRESS) { if (t < a || t > a + .32) continue; const u = (t - a) / .32, [x, y] = keyAt(k, a); for (let i = 0; i < 6; i++) { const an = Math.PI * (i + .5) / 6 + (i > 2 ? .2 : -.2), d = 70 + 90 * out3(u); puff(c, x + Math.cos(an) * d * 1.15, y - 8 + Math.sin(an) * d * .32 - 16 * u, 12 * (1 - u) * (i % 2 ? .8 : 1.1) + .5); } }
}

// ---- camera: [time, x, y, zoom, ease]
const CAM = [[0, 540, 900, 1], [1.45, 540, 900, 1], [2.05, 582, 455, 1.9], [2.9, 588, 460, 1.95, 'l'], [3.12, 650, 540, 1.9], [3.9, 660, 548, 1.95, 'l'], [4.12, 745, 605, 1.85], [4.9, 755, 613, 1.9, 'l'], [5.12, 860, 690, 1.7], [5.72, 860, 692, 1.74, 'l'], [6.02, 540, 880, 1.03], [7.6, 540, 890, 1.0], [8.0, 540, 900, 1.06], [10.9, 540, 890, 1.1, 'l'], [11.3, 590, 850, 1.1], [13.7, 640, 740, 1.4, 'l'], [14.12, 540, 900, 1.0, 'o'], [15.9, 520, 900, 1.05, 'l'], [16.02, 540, 900, 1.0], [16.95, 540, 900, 1.0], [17.7, 1000, 690, 1.7], [18.5, 1000, 685, 1.78, 'l'], [18.9, 1010, 680, 1.72], [19.62, 1030, 690, 1.95, 'l'], [19.97, 430, 1010, 1.3, 'o'], [20.95, 430, 1040, 1.38, 'l'], [21.12, 540, 900, .84, 'o'], [22.95, 540, 890, .98], [23.4, 470, 930, 1.06], [23.66, 330, 960, 1.5, 'o'], [24.0, 590, 1040, 1.5], [24.55, 640, 1055, 1.6, 'l'], [25.45, 590, 900, 1.08], [25.6, 580, 890, 1.05], [26.0, 540, 900, .97], [27.9, 540, 860, 1.05, 'l'], [28.1, 570, 800, 1.14], [29.5, 560, 790, 1.1, 'l'], [30.0, 640, 640, 1.18], [31.8, 690, 590, 1.24, 'l'], [32.3, 740, 520, 1.36], [33.95, 735, 500, 1.42, 'l'], [34.45, 740, 500, 1.46, 'l'], [34.75, 760, 540, 1.3], [35.15, 600, 780, 1.05], [35.6, 540, 900, 1]];
const ch = (t, j) => K(t, CAM.map(k => [k[0], k[j], k[4]]));
const beat = (u, a) => u / a * Math.exp(1 - u / a);
export function camera(t) {
  let x = ch(t, 1), y = ch(t, 2), z = Math.exp(K(t, CAM.map(k => [k[0], Math.log(k[3]), k[4]]))), r = 0;
  for (const [k, a] of PRESS) { const h = spring(t, a, 9, .07) * (a > 25 ? 1.5 : a > 20 && a < 20.8 ? .8 : 1); y -= 16 * h; z *= 1 + .012 * h; }
  const bu = hit(t, 21, .32); x += 34 * bu * Math.sin(t * 71); y += 30 * bu * Math.sin(t * 83 + 1); r += .03 * bu * Math.sin(t * 57);
  const ff = win(t, 8.05, 10.95, .1); r += .012 * ff * Math.sin(Math.PI * t * 4); z *= 1 + .02 * ff * beat(t % .25, .035);
  r -= K(t, [[11, 0], [13.7, .07], [14.1, 0, 'o']]); const rw = win(t, 14.1, 15.95, .08); r += .02 * rw * Math.sin(t * 17); x += 5 * rw * Math.sin(t * 63);
  if (t > 6 && t < 7.7 || t > 26 && t < 34) z *= 1 + .022 * beat(t % .5, .06); if (t > 34) y -= 14 * spring(t, 34, 8, .07);
  return { x, y, z, r };
}

// ---- one frame
export function frame(c, t, w = 1080, h = 1920) {
  t = ((t % DUR) + DUR) % DUR; const i = bgAt(t), cam = camera(t), p = tape(t), press = {}; KEYS.forEach(k => press[k] = pressed(k, t));
  const v = (tape(t + .02) - tape(t - .02)) / .04, V = Math.abs(v) > 9 ? 1 : v, rec = t > 23.9 && t < 25.6;
  const reelA = t < 21.5 ? p * 3.2 : rec ? crank(t) : t > 26 ? p * 3.2 : 0, level = clamp(ORDER.reduce((a, n) => a + (t > .5 && t < 21.2 || t > 26 && t < 34 ? env(n, p) : 0), 0) / 3.4 * Math.min(1, Math.abs(V)) + (press.play > .5 ? .1 : 0));
  const prog = t < 21.5 ? clamp(.1 + p * .045) : t < 24 ? .74 : t < 26 ? lerp(.74, .3, io((t - 24) / 1.5)) : clamp(.3 + (p - 20) * .07, 0, .97), count = Math.max(0, Math.round(t < .5 || t > 34.2 ? K(t, [[34.2, 0], [34.3, 0]]) : t < 21.5 ? 40 + p * 9 : t < 24 ? 124 : t < 26 ? lerp(124, 60, io((t - 24) / 1.5)) : 60 + (p - 20) * 9));
  const sagHit = PRESS.reduce((a, [, s]) => a + spring(t, s, 6, .12), 0), sag = .4 + .05 * sagHit + .28 * K(t, [[11, 0], [13.8, 1], [14.1, 0]]) + .3 * hit(t, 34.75, .1) + .2 * spring(t, 30, 4, .2) - .02;
  const S = { spirit: 'wisp', seat: SEATS, choir: Object.fromEntries(ORDER.map(n => [n, choir(n, t)])), skip: skip(t),
    machine: { press, sag, reel: reelA, spin: Math.abs(V) > 1.7 && t < 21 ? 1 : 0, progress: prog, level, count, on: t > .5 && t < 21 || t > 26 && t < 34, glass: !(t > 21 && t < 25.55), brand: 'BOO' },
    behind: W => tapeBack(W, t), under: Object.fromEntries(ORDER.map(n => [n, (W, X, Y, f) => bands(W.c, f, n, t, false)])), wrap: Object.fromEntries(ORDER.map(n => [n, (W, f) => bands(W.c, f, n, t, true)])),
    mid: W => tapeFront(W, t), preSkip: (W) => { if (t >= 23.98 && t < 25.6) { const q = pencilAt(t); pencil(W.c, q.x, q.y, 330, q.ang, 30); } },
    over: W => { if (t >= 23.6 && t < 23.98) { const o = S.skip, [x, y] = held(o), u = back((t - 23.6) / .14); W.c.save(); pencil(W.c, x + 10, y + 150 * u, 330 * u + 1, .16 + (t > 23.72 ? (t - 23.72) * -.5 : 0), 30); W.c.restore(); } } };
  const fall = t > 21 && t < 21.5; if (fall) { S.skip.spin = S.skip.rot; S.skip.rot = 0; }
  const paint = b => { S.bg = [b[1], b[2]]; S.back = () => backdrop(c, t, b); return scene(c, S, w, h); };
  c.save(); c.fillStyle = BG[i][1]; c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
  const du = i ? clamp((t - BG[i][0]) / .2) : 1;
  if (du < 1 && BG[i][1] !== BG[i - 1][1]) { paint(BG[i - 1]); c.save(); c.beginPath(); c.ellipse(BG[i][3], BG[i][4], 60 + 1750 * out3(du) ** 1.2, 40 + 1500 * out3(du) ** 1.2, 0, 0, TAU); c.clip(); paint(BG[i]); c.restore(); c.beginPath(); c.ellipse(BG[i][3], BG[i][4], 60 + 1750 * out3(du) ** 1.2, 40 + 1500 * out3(du) ** 1.2, 0, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = 26 * (1 - du); c.stroke(); } else paint(BG[i]);
  fx(c, t, S); c.restore();
}
