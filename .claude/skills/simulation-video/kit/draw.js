// The look: black, thin glowing lines, one light. Colour = height = pitch. Items only draw their own object and marks through K (see references/custom.md).
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { W, H, CY, HALF, LX, TAU, END, clamp, lerp, seg, ss, eo } from './timeline.js';
const FD = fileURLToPath(new URL('./fonts/', import.meta.url)), extra = []; for (const f of fs.readdirSync(FD)) if (/\.(ttf|otf)$/i.test(f)) { const n = { 'outfit.ttf': 'Outfit', 'mono.ttf': 'Mono', 'symbols.ttf': 'Symbols' }[f] || `Extra${extra.push(f)}`; GlobalFonts.registerFromPath(FD + f, n); }
const more = ['Mono', 'Symbols', ...extra.map((_, i) => `Extra${i + 1}`)].join(', '), SANS = (z, w = 600) => `${w} ${z}px Outfit, ${more}`, MONO = (z, w = 400) => `${w} ${z}px Mono, ${more}`;
const STOPS = [[0, [70, 175, 255]], [.38, [150, 120, 255]], [.66, [255, 92, 140]], [1, [255, 160, 40]]];
export const INK = [205, 214, 236], rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export function hue(y) { const u = clamp((y - CY + HALF) / (2 * HALF)); for (let i = 1; i < STOPS.length; i++) if (u <= STOPS[i][0]) { const [a, p] = STOPS[i - 1], [b, q] = STOPS[i], k = (u - a) / (b - a); return p.map((v, j) => lerp(v, q[j], k)); } return STOPS[3][1]; }

export function painter(TL, scale = 1) {
  const { items, now, light, GL } = TL, mk = () => { const c = createCanvas(W * scale, H * scale).getContext('2d'); c.scale(scale, scale); return c; };
  const out = mk(), main = mk(), LP = mk(), LO = mk(), b1 = createCanvas(480, 270).getContext('2d'), b2 = createCanvas(240, 135).getContext('2d'); let g = main, late = [], texts = [];
  const GR = main.createLinearGradient(0, CY - HALF, 0, CY + HALF); STOPS.forEach(([p, c]) => GR.addColorStop(p, `rgb(${c})`));
  const path = (pts, c = INK, w = 3, a = 1) => { if (pts.length < 2) return; g.globalAlpha = a; g.strokeStyle = c === 'height' ? GR : Array.isArray(c) ? rgb(c) : c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.globalAlpha = 1; };
  const ring = (x, y, r, c = INK, w = 3, a = 1) => { g.globalAlpha = a; g.strokeStyle = Array.isArray(c) ? rgb(c) : c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1; };
  const dot = (x, y, r, c = INK, a = 1) => { if (a <= .003) return; g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, y, 0, x, y, r * 5); q.addColorStop(0, rgb(c, .8 * a)); q.addColorStop(.25, rgb(c, .25 * a)); q.addColorStop(1, rgb(c, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 5, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; };
  const fill = (pts, c = INK, a = .05) => { g.globalAlpha = a; g.fillStyle = rgb(c); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.globalAlpha = 1; };
  const spring = (x, y0, y1, n = 9, r = 34, a = .8, w = 3) => { const p = [[x, y0], [x, y0 + 14]]; for (let i = 0; i <= n * 24; i++) { const u = i / (n * 24); p.push([x + r * Math.sin(u * n * TAU), lerp(y0 + 14, y1 - 14, u) - 5 * Math.cos(u * n * TAU)]); } p.push([x, y1 - 14], [x, y1]); path(p, INK, w, a); };
  const wall = (x, y, side = -1, w = 90) => { path([[x - w, y], [x + w, y]], INK, 4, .8); for (let i = -4; i <= 4; i++) path([[x + i * w / 4.5, y], [x + i * w / 4.5 + 12, y + side * 14]], INK, 2, .4); };
  function txt(id, s, x, y, font, c, al, o = {}) { if (al < .01) return; out.fontVariationSettings = `'wght' ${parseInt(font)}`; out.font = font; out.globalAlpha = al; out.fillStyle = c; const w = out.measureText(s).width, z = +font.match(/([\d.]+)px/)[1], X = o.c ? x - w / 2 : x; if (o.edge) { out.globalAlpha = al * ss(seg(X, LX - 30, LX + 40)); if (X < LX - 30 || out.globalAlpha < .01) { out.globalAlpha = 1; return; } } out.fillText(s, X, y); out.globalAlpha = 1; texts.push({ id, text: s, al, x0: X, y0: y - z * .78, x1: X + w, y1: y + z * .22, moving: !!o.moving }); }

  function scene(it, t, { pa, pdx, oa, odx, ta }) {
    const s = Math.max(0, t), e = Math.min(s, it.run), id = it.id, px = it.pen, d0 = it.dist(t), X = u => px - d0 + it.dist(u) + pdx, y = it.y(s), DIM = 'rgba(205,214,236,.8)';
    const show = u => eo(seg(e, u + .05, u + .45)), paper = f => { const k = g; g = LP; g.save(); g.beginPath(); g.rect(LX, 0, W, H); g.clip(); f(); g.restore(); g = k; };
    const K = { it, t, s, e, X, x: it.ox(s), y, color: hue(y), pen: px, show, paper, path, ring, dot, fill, spring, wall, INK, canvas: () => g,
      note: (k, x, y, a = 1, size = 34, c = '#F4F6FB') => late.push(() => txt(id + k, k, x, y, MONO(size, 500), c, a * pa, { c: true, edge: true, moving: true })),                              // words that ride on the paper
      label: (k, x, y, size = 30, o = {}) => late.push(() => txt(id + 'o' + k, k, x + odx, y, MONO(size, o.weight || 400), o.color || DIM, oa * (o.alpha ?? 1), { c: o.center, moving: o.moving })),   // words that stay with the object
      bracket: (a, b, y, k, h0 = 14, ky = y - 20) => { const n = show(b); if (!n || X(b) < LX) return; paper(() => { const m = (X(a) + X(b)) / 2, h = (X(b) - X(a)) / 2 * n; for (const q of [-h, h]) path([[m + q, y - h0], [m + q, y + h0]], '#fff', 3, .8 * n); path([[m - h, y], [m + h, y]], '#fff', 3, .8 * n); }); if (k) K.note(k, (X(a) + X(b)) / 2, ky, n); },     // measures a stretch of the graph, appears when it is complete
      moment: (u, k, y0 = 304, y1 = 820, ky = 290) => { const n = show(u); if (!n) return; paper(() => path([[X(u), y0], [X(u), lerp(y0, y1, n)]], '#fff', 3, .6 * n)); K.note(k, X(u), ky, n); } };                                                         // marks one moment on the graph
    for (const l of [LP, LO]) { l.globalAlpha = 1; l.globalCompositeOperation = 'source-over'; l.fillStyle = '#000'; l.fillRect(0, 0, W, H); }
    g = LP; const R = px + pdx; it.axis.forEach(a => path([[LX, a], [R, a]], INK, 2, .2));
    const grid = it.grid === null ? [] : it.grid ? it.grid : Array.from({ length: Math.floor(it.run) + 1 }, (_, k) => [k, k + ' s']);                                                                    // [local time, label]
    for (const [u, k] of grid) { const x = X(u); if (u > e || x < LX) continue; const a = ss(seg(x, LX, LX + 90)) * ss(seg(e, u, u + .25)); path([[x, CY - HALF - 20], [x, CY + HALF + 20]], INK, 2, .13 * a); if (k) late.push(() => txt(id + 'g' + k, k, x, 884, MONO(28), 'rgba(205,214,236,.75)', a * pa, { c: true, edge: true, moving: true })); }
    const trace = (fy, a, w, col) => { const b = Math.min(t, it.run), a0 = it.v ? Math.max(-.4, t - (px + pdx - LX) / it.v - .05) : 0, n = Math.max(2, Math.ceil((b - a0) * 420)), p = []; if (b <= a0) return; for (let i = 0; i <= n; i++) { const u = a0 + (b - a0) * i / n; p.push([X(u) + (it.penIsObject ? it.ox(Math.max(0, u)) - px : 0), fy(Math.max(0, u))]); } path(p, col, w, a); };
    if (it.under) it.under({ ...K, R }); if (it.y2) trace(it.y2, it.y2Alpha ?? .55, 3.5, '#fff'); trace(it.y, 1, 6, 'height');
    const f = g.createLinearGradient(LX - 6, 0, LX + 170, 0); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 262, LX + 170, 580);
    g = LO; it.draw?.(K); it.marks?.(K);
    g = main; g.globalCompositeOperation = 'lighter'; if (pa > .003) { g.globalAlpha = pa; g.drawImage(LP.canvas, 0, 0, W, H); } if (oa > .003) { g.globalAlpha = oa; g.drawImage(LO.canvas, odx, 0, W, H); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    late.push(() => { txt(id + 'T', it.title, LX, 128, SANS(62), '#F4F6FB', ta); it.given.forEach((s, i) => txt(id + 'G' + i, s, LX + 2, 184 + i * 46, MONO(34), 'rgba(205,214,236,.9)', ta)); const u = seg(t, it.at, it.at + .5); if (it.answer) txt(id + 'A', it.answer, LX, 990 + 14 * (1 - eo(u)), SANS(60), '#FFFFFF', ta * ss(u)); });
  }
  function render(T) {
    texts = []; late = []; g = main; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#010204'; g.fillRect(0, 0, W, H);
    const { it, old, u } = now(T), q = GL / 2.1, last = items[items.length - 1], z = last.t0 + last.run, open = ss(seg(T, .1, .7)) * (1 - ss(seg(T, z, z + END))), S = (a, b) => ss(seg(u, a * q, b * q));   // q: the change-over keeps its shape when the gap is shorter
    if (old && u < 2.4 * q) scene(old, T - old.t0, { pa: 1 - S(.4, 1.7), pdx: -1250 * S(0, 2.2), oa: 1 - S(0, 1.1), odx: -110 * S(0, 1.6), ta: 1 - S(.1, .9) });
    scene(it, T - it.t0, { pa: S(1.5, 2.3) * open, pdx: 0, oa: S(.8, 1.9) * open, odx: 110 * (1 - S(.5, 2.2)), ta: S(1, 1.7) * open });
    const L = light(T), hc = hue(L.y); if (old) { const k = Math.sin(Math.PI * clamp(u / (GL + .1))); for (let j = 0; j < 26; j++) { const a = light(T - j * .011), b = light(T - (j + 1) * .011); path([[a.x, a.y], [b.x, b.y]], hue(a.y), 5 * (1 - j / 26) + 1, .55 * k * (1 - j / 26) ** 1.5); } }
    const far = clamp((Math.abs(L.x - L.px) - 4) / 60); path([[L.x, L.y], [L.px, L.y]], hc, 2.5, .45 * far * open); dot(L.px, L.y, 8, hc, far * open); dot(L.x, L.y, 11, hc, open);
    b1.filter = 'blur(3px)'; b1.drawImage(main.canvas, 0, 0, 480, 270); b2.filter = 'blur(7px)'; b2.drawImage(b1.canvas, 0, 0, 240, 135);
    out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1; out.drawImage(main.canvas, 0, 0, W, H); out.globalCompositeOperation = 'lighter'; out.imageSmoothingQuality = 'high'; out.globalAlpha = .55; out.drawImage(b1.canvas, 0, 0, W, H); out.globalAlpha = .42; out.drawImage(b2.canvas, 0, 0, W, H); out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1; late.forEach(f => f()); return texts;
  }
  return { canvas: out.canvas, render };
}
