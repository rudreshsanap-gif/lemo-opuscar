// Draws any frame of the film from its time alone. 1080 × 1920; every text and hit sits on the plan's timeline.
import fs from 'fs'; import path from 'path';
import { canvasLib, ROOT, TAU, clamp, lerp, seg, ss, eio, eo, ei, back, rnd, mix, chars, isEmoji, isFlagEmoji, flagCode, emojiKey, EMOJI, GLYPHS, FLAGS, scriptFont, fontFiles } from './util.mjs';
import { KINDS } from './plan.mjs';
export const W = 1080, H = 1920;

export async function makeFilm(P) {
  const { createCanvas, GlobalFonts, loadImage, Path2D } = canvasLib();
  const { C, theme: Z, qs, T, N, layout, labels } = P, { B, BAR } = T, last = qs[N - 1], stage = layout === 'stage';
  const INK = Z.ink, YEL = Z.word, GRN = Z.right, WHT = Z.text, LV = Z.levels, OL = +(C.outline ?? Z.outline);        // OL: outline weight, 1 = thin
  const cv = createCanvas(W, H), g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const audit = [];

  // ── type ──
  const reg = (f, n) => { if (!GlobalFonts.registerFromPath(f, n)) throw new Error('cannot read font ' + f); };
  reg(path.join(ROOT, 'assets/fonts/Outfit-800.ttf'), 'Quiz8'); reg(path.join(ROOT, 'assets/fonts/Outfit-900.ttf'), 'Quiz9'); const own = { 8: '', 9: '' }, more = { 8: '', 9: '' };
  const addFont = (id, to) => { const F = /\.(ttf|otf|woff2?)$/i.test(id) ? { 8: [path.resolve(P.dir, id)], 9: [path.resolve(P.dir, id)] } : fontFiles(id); for (const w of [8, 9]) F[w].forEach((f, i) => { const n = `Q${w}${id.replace(/\W/g, '')}${i}`; reg(f, n); to[w] += `${n}, `; }); };
  if (C.font) addFont(C.font, own); for (const id of scriptFont(JSON.stringify(C))) if (id !== C.font) addFont(id, more);
  const font = (s, w = 9) => `400 ${s}px ${own[w]}Quiz${w}, ${more[w]}sans-serif`;
  const mem = new Map(), meas = (s, w = 9) => { const k = w + s; let v = mem.get(k); if (v === undefined) { g.save(); g.font = font(100, w); v = g.measureText(s).width / 100; g.restore(); mem.set(k, v); } return v; };
  const runMem = new Map(), runs = s => { let r = runMem.get(s); if (r) return r; r = []; for (const c of chars(s)) if (isEmoji(c)) r.push({ e: c }); else if (r.at(-1)?.s !== undefined) r.at(-1).s += c; else r.push({ s: c }); runMem.set(s, r); return r; };
  const EW = 1.16, wide = (s, w = 9) => runs(s).reduce((a, r) => a + (r.e ? EW : meas(r.s, w)), 0);

  // ── pictures: bundled emoji and flags, the user's own files ──
  const svg = async (body, w, h, vb) => { const im = await loadImage(Buffer.from(vb ? `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>` : body)); const c = createCanvas(w, h), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(im, 0, 0, w, h); return c; };
  const pics = new Map();
  const useEmoji = async c => { if (pics.has(c)) return; if (isFlagEmoji(c)) { pics.set(c, { lg: await useFlag(flagCode(c)) }); return; } const e = EMOJI()[emojiKey(c)]; if (e) pics.set(c, { lg: await svg(e[2], 640, 640, `0 0 ${e[0]} ${e[1]}`), sm: await svg(e[2], 160, 160, `0 0 ${e[0]} ${e[1]}`) }); };
  const useFlag = async code => { const k = 'flag:' + code; if (!pics.has(k)) { const s = FLAGS()[code].replace(/<svg /, '<svg width="1200" height="900" '), a = await svg(s, 1200, 900), o = createCanvas(300, 225), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, 300, 225); pics.set(k, a); pics.set(k + ':s', o); } return pics.get(k); };
  const useFile = async f => { if (pics.has(f)) return; const im = await loadImage(f), k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = createCanvas(Math.max(1, im.width * k | 0), Math.max(1, im.height * k | 0)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); pics.set(f, c); };
  const useIcon = async i => { if (i?.emoji) await useEmoji(i.emoji); if (i?.flag) await useFlag(i.flag); if (i?.image) await useFile(i.image); };
  for (const c of new Set(chars(JSON.stringify(C)).filter(isEmoji))) await useEmoji(c);
  for (const q of [...qs, P.bonus].filter(Boolean)) { await useIcon(q.icon); await useIcon(q.pic); await useIcon(q.picture); if (q.kind === 'flag') await useFlag(q.flag); }
  const emo = (c, x, y, s) => { const p = pics.get(c); if (p) { const im = s <= 150 && p.sm ? p.sm : p.lg, h = isFlagEmoji(c) ? s * .75 : s; g.drawImage(im, x - s / 2, y - h / 2, s, h); } };

  // ── drawing kit ──
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
  const at = (x, y, sx, sy, rot, f) => { if (Math.abs(sx) < .002 || Math.abs(sy) < .002) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); f(); g.restore(); };
  function text(s, x, y, size, { fill = WHT, align = 'center', w = 9, lw = .085, drop = .03, skew = 0, plain = false } = {}) {     // y = middle of the capitals
    const total = wide(s, w) * size; let px = align === 'center' ? -total / 2 : align === 'right' ? -total : 0;
    g.save(); g.translate(x, y + size * .35); if (skew) g.transform(1, 0, -skew, 1, 0, 0); g.font = font(size, w); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = size * lw * OL; g.strokeStyle = INK;
    const R = runs(s); if (!plain && OL > 0) for (const dy of [size * drop, 0]) { let p = px; for (const r of R) { if (r.s !== undefined) g.strokeText(r.s, p, dy); p += (r.e ? EW : meas(r.s, w)) * size; } }
    g.fillStyle = fill; for (const r of R) { if (r.e) { emo(r.e, px + EW * size / 2, -size * .34, size * 1.06); px += EW * size; } else { g.fillText(r.s, px, 0); px += meas(r.s, w) * size; } } g.restore();
  }
  const blkMem = new Map();
  function block(s, { maxW, maxH = 1e9, lines = 3, size, min = 34, w = 9, lh = 1.16, where } ) {                                    // the biggest size at which the text fits
    const key = [s, maxW, maxH, lines, size, w].join('|'); if (blkMem.has(key)) return blkMem.get(key);
    const cjk = !/\s/.test(s.trim()) && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s), tok = cjk ? chars(s) : s.trim().split(/\s+/), J = cjk ? '' : ' ';
    const wrap = (z, mw) => { const o = []; let cur = ''; for (const k of tok) { const n = cur ? cur + J + k : k; if (cur && wide(n, w) * z > mw) { o.push(cur); cur = k; } else cur = n; } o.push(cur); return o; };
    const ok = (z, mw) => { const L = wrap(z, mw); return L.length <= lines && L.length * z * lh <= maxH && L.every(l => wide(l, w) * z <= mw) ? L : null; };
    let z = size, L = null; for (; z >= min; z -= 2) if ((L = ok(z, maxW))) break; if (!L) { if (where) audit.push(`${where}: "${s.length > 42 ? s.slice(0, 40) + '…' : s}" is too long to read at a good size, ${/in the list/.test(where) ? 'add a shorter "name" for the list' : 'shorten it'}`); z = min; L = lines === 1 ? [s.trim()] : wrap(z, maxW).slice(0, lines); const over = Math.max(...L.map(l => wide(l, w) * z)); if (over > maxW) z *= maxW / over; }
    if (L.length > 1) { let mw = maxW; while (mw > maxW * .45) { const M = ok(z, mw - 12); if (!M || M.length > L.length) break; L = M; mw -= 12; } }                                        // even line lengths
    const b = { size: z, lines: L, lh, h: L.length * z * lh, w: Math.max(...L.map(l => wide(l, w) * z)), wt: w }; blkMem.set(key, b); return b;
  }
  const drawBlock = (b, x, y, o = {}) => b.lines.forEach((l, i) => text(l, x, y + (i - (b.lines.length - 1) / 2) * b.size * b.lh, b.size, { w: b.wt, ...o }));
  const wob = (dt, a = .22) => dt < 0 || dt > .6 ? 0 : a * Math.exp(-dt * 9) * Math.cos(dt * 32), pop = (t, t0, d = .2, s = 2.2) => t < t0 ? 0 : back(seg(t, t0, t0 + d), s), beatHop = (t, a) => a * Math.abs(Math.sin(Math.PI * t / B));
  const line = 3 * Math.max(.4, OL), panel = (x, y, w, h, r, fill, { edge = INK, lw = line, drop = 4 } = {}) => { if (drop) { rr(x, y + drop, w, h, r); g.fillStyle = INK; g.fill(); } rr(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw && OL) { g.lineWidth = lw; g.strokeStyle = edge; g.stroke(); } };
  const tick = (x, y, r, good = true) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = good ? '#2FC871' : '#FF4A5C'; g.fill(); g.lineWidth = line; g.strokeStyle = INK; g.stroke(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = r * .28; g.strokeStyle = '#fff'; g.beginPath(); if (good) { g.moveTo(x - r * .45, y + r * .02); g.lineTo(x - r * .1, y + r * .38); g.lineTo(x + r * .48, y - r * .32); } else { g.moveTo(x - r * .36, y - r * .36); g.lineTo(x + r * .36, y + r * .36); g.moveTo(x + r * .36, y - r * .36); g.lineTo(x - r * .36, y + r * .36); } g.stroke(); };

  // ── layout ──
  const TOP = 375, listGeo = ph => { const bar = TOP + ph + 75, y0 = bar + 78, pitch = Math.min(88, (1604 - y0) / N); return { box: { x: 540, y: TOP + ph / 2, w: 800, h: ph }, bar: { x0: 190, x1: 890, y: bar, h: 56 }, row: i => y0 + pitch / 2 + i * pitch, k: pitch / 88, pitch }; };
  const PH = Math.max(...qs.map(q => KINDS[q.kind].list || 190), P.demo ? 190 : 0, P.bonus ? KINDS[P.bonus.kind].list : 0), LL = listGeo(stage ? (P.bonus ? KINDS[P.bonus.kind].list : 190) : PH);
  const ST = { top: 480, bottom: 1424, box: { x: 540, y: 950, w: 860, h: 940 }, bar: { x0: 190, x1: 890, y: 1512, h: 56 } }, L = stage ? { box: ST.box, bar: ST.bar } : LL;
  const NUMX = 208, IX = 236, IW = 92 * LL.k, IH = 69 * LL.k, NX = IX + IW + 26, NAME = 60 * LL.k;
  const caps = qs.filter(q => ['letters', 'scramble'].includes(q.kind)).every(q => { const a = String(C.questions[q.i].answer ?? ''); return a === a.toUpperCase(); });                 // typed in capitals throughout: the list turns them into names
  const nameOf = q => { const s = String(q.name || (q.kind === 'truefalse' ? q.answer : C.questions[q.i]?.answer ?? q.answer)); return s.length > (caps ? 1 : 3) && s === s.toUpperCase() && /[A-Z]/.test(s) && ['letters', 'scramble'].includes(q.kind) ? s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, m => m.toUpperCase()) : s; };
  const RW = clamp(Math.max(...qs.map(q => wide(nameOf(q), 8) * NAME)) + NX - IX + 22, stage ? 640 : 480, T.runs.length && !stage ? 604 : 700);
  const rowName = qs.map((q, i) => block(nameOf(q), { maxW: RW - (NX - IX) - 14, lines: 1, size: NAME, min: NAME * .52, w: 8, where: `question ${i + 1}, answer in the list` }));
  const levelAt = []; qs.forEach((q, i) => { if (i && qs[i - 1].level !== q.level) levelAt.push({ t: q.t0, from: qs[i - 1].level, to: q.level, i }); });
  const varied = levelAt.length > 0, qAt = t => t < T.recap ? qs.find(q => t >= q.t0 && t < q.t1) : null;

  // ── camera: one world → screen function ──
  const hits = [...qs.map(q => [q.rev, q.fin ? .05 : .026]), ...qs.map(q => [q.land, .008]), [T.intro.pull + .2, .018], ...qs.filter(q => q.hint).map(q => [q.hintAt, .018]), [T.bonus, .022], ...T.intro.gaps.map(x => [x, .012])].map(([a, b]) => [a, stage ? b * .6 : b]);
  const F0 = stage ? 950 : (L.box.y + L.bar.y) / 2;
  function camera(t) {
    let z = 1, cx = 540, fy = 960, sy = 960, sh = 0; const kI = 1 - eio(seg(t, T.intro.pull, T.intro.pull + .3));
    if (kI > 0) { z = lerp(1, stage ? 1.05 : 1.2, kI); fy = lerp(960, F0, kI); sy = lerp(960, stage ? 950 : 690, kI); }
    const q = qAt(t);
    if (q && (q.level > 0 || q.fin)) {
      const k = (q.fin ? eio(seg(t, q.t0, q.rev - 2 * B)) * .9 + .1 * seg(t, q.t0, q.rev) : ss(seg(t, q.t0, q.rev))) * (1 - eio(seg(t, q.rev + (q.fin ? .35 : .05), q.rev + (q.fin ? .8 : .4))));
      const to = stage ? (q.fin ? [1.07, 0] : [1.03, 0]) : q.fin ? [1.18, 220] : q.level === 2 ? [1.12, 80] : [1.05, 30]; z = lerp(1, to[0], k); fy = F0; sy = F0 + to[1] * k;
    }
    if (!stage) { const kR = eio(seg(t, last.land + .1, T.recap + .02)) * (1 - eio(seg(t, T.recap + BAR * .8, T.bonus))), y0 = LL.row(0), y1 = LL.row(N - 1), a = y1 - y0 > 560 ? [y0 + 130, y1 - 330] : [(y0 + y1) / 2 - 60, (y0 + y1) / 2 - 20]; if (kR > 0) { z = lerp(1, RW > 500 ? 1.16 : 1.34, kR); cx = lerp(540, RW > 500 ? 500 : 456, kR); fy = lerp(960, lerp(a[0], a[1], ss(seg(t, T.recap - .05, T.recap + BAR * .8))), kR); sy = 960; } }
    if (t > T.bonus) z += .02 * ss(seg(t, T.bonus, T.dur));
    for (const [h, a] of hits) if (t >= h && t < h + .6) z += a * Math.exp(-(t - h) / .07);
    const s = t - last.rev; if (last.fin && s >= 0 && s < 1) sh = 15 * Math.exp(-s * 6);
    return { z, cx, cy: fy - (sy - 960) / z, dx: sh * Math.sin(s * 71), dy: sh * Math.cos(s * 57) };
  }
  const toScreen = (c, x, y) => [540 + (x - c.cx) * c.z + c.dx, 960 + (y - c.cy) * c.z + c.dy];

  // ── ground ──
  const TILE = 1200, tile = createCanvas(TILE, TILE);
  {
    const c = tile.getContext('2d'), r = rnd(41), n = 7, cell = TILE / n, G = []; c.imageSmoothingQuality = 'high';
    for (const p of P.pattern) { const e = GLYPHS()[emojiKey(p)]; if (e) G.push(await svg(e[2].replaceAll('currentColor', '#fff'), 192, 192, `0 0 ${e[0]} ${e[1]}`)); }
    if (G.length) for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const s = 74 + r() * 40, a = (r() - .5) * .8, x = (i + .5 + (j % 2 ? .25 : -.25) + (r() - .5) * .3) * cell, y = (j + .5 + (r() - .5) * .35) * cell, im = G[(k * 5 + j * 3) % G.length]; for (const ox of [-TILE, 0, TILE]) for (const oy of [-TILE, 0, TILE]) { c.save(); c.translate(x + ox, y + oy); c.rotate(a); c.drawImage(im, -s / 2, -s / 2, s, s); c.restore(); } }
  }
  const paint = [0, 1, 2].map(l => { const [a, b, m] = Z.ground[l], c = createCanvas(W, H), x = c.getContext('2d'), gr = x.createRadialGradient(540, 800, 60, 540, 900, 1250); gr.addColorStop(0, a); gr.addColorStop(1, b); x.fillStyle = gr; x.fillRect(0, 0, W, H); const gl = x.createRadialGradient(1080, 1900, 0, 1080, 1900, 1000); gl.addColorStop(0, m); gl.addColorStop(1, m + '00'); x.globalAlpha = .75; x.fillStyle = gl; x.fillRect(0, 0, W, H); return c; });
  function ground(l, t, c) {
    g.drawImage(paint[l], 0, 0); const z = 1 + (c.z - 1) * .55, px = (c.cx - 540) * .55, py = (c.cy - 960) * .55, dr = t * 26, mod = v => ((v % TILE) + TILE) % TILE, ox = mod(dr), oy = mod(-dr * .7);
    g.save(); g.translate(540 + c.dx * .5, 960 + c.dy * .5); g.scale(z, z); g.translate(-px, -py); g.globalAlpha = .1; g.imageSmoothingQuality = 'low'; for (let i = -2; i <= 1; i++) for (let j = -2; j <= 1; j++) g.drawImage(tile, ox + i * TILE, oy + j * TILE); g.restore();
  }
  function drawGround(t, c) {
    let e = null; for (const x of levelAt) if (t >= x.t) e = x; if (!e) return ground(varied ? qs[0].level : 0, t, c);
    const u = seg(t, e.t, e.t + .55); if (u >= 1) return ground(e.to, t, c);
    const run = T.runs.find(r => r.a.i === e.i), [x, y] = stage || !run ? toScreen(c, dotX(e.i), 418) : toScreen(c, 872, (LL.row(run.a.i) + LL.row(run.b.i)) / 2);
    ground(e.from, t, c); g.save(); g.beginPath(); g.arc(x, y, 1950 * eo(u), 0, TAU); g.clip(); ground(e.to, t, c); g.restore(); g.beginPath(); g.arc(x, y, 1950 * eo(u), 0, TAU); g.lineWidth = 26 * (1 - u); g.strokeStyle = LV[e.to]; g.stroke();
  }

  // ── title plate ──
  const flipAt = stage ? T.recap + .5 * B : T.bonus, swapAt = flipAt - .5 * B, plates = [[C.title, C.subtitle], P.title2].map(([a, b], i) => i === 0 && b ? [block(a, { maxW: 740, lines: 1, size: 82, min: 46, where: 'title' }), block(b, { maxW: 740, lines: 1, size: 50, min: 34, w: 8, where: 'subtitle' })] : b ? [block(a, { maxW: 740, lines: 1, size: 72, min: 40 }), block(b, { maxW: 740, lines: 1, size: 72, min: 40 })] : [block(a, { maxW: 740, maxH: 160, lines: 2, size: 96, min: 46, where: 'title' })]);
  function banner(t) {
    const out = t >= swapAt, u = seg(t, swapAt - .12, swapAt + .16), sy = t < swapAt - .12 ? 1 : Math.max(.02, Math.abs(Math.cos(Math.PI * u))), s = 1 + wob(t - flipAt, .06), [a, b] = plates[+out];
    at(540, 270, s, sy * s, 0, () => { panel(-410, -90, 820, 170, 30, Z.plate, { drop: 6 }); rr(-396, -77, 792, 40, 20); g.fillStyle = 'rgba(255,255,255,.1)'; g.fill(); if (!b) return drawBlock(a, 0, -5, { skew: .14, lw: .07 }); drawBlock(a, 0, out ? -40 : -30, { skew: .14, lw: .07 }); drawBlock(b, 0, out ? 38 : 42, { skew: .14, lw: .08, fill: out ? YEL : WHT }); });
  }

  // ── answer list, level tabs ──
  const icon = (i, w, h, truth) => { if (i.tick) return tick(0, 0, h * .46, truth !== false); if (i.emoji && !isFlagEmoji(i.emoji)) return emo(i.emoji, 0, 0, h * 1.08); const im = i.flag ? pics.get('flag:' + i.flag + ':s') : pics.get(i.image); if (!im) return; const r = im.width / im.height, a = w / h, sw = r > a ? im.height * a : im.width, sh = r > a ? im.height : im.width / a; g.save(); rr(-w / 2, -h / 2, w, h, 12); g.clip(); g.fillStyle = '#F6F1FF'; g.fillRect(-w / 2, -h / 2, w, h); g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -w / 2, -h / 2, w, h); g.restore(); rr(-w / 2, -h / 2, w, h, 12); g.lineWidth = line; g.strokeStyle = INK; g.stroke(); };
  function list(t, cur) {
    qs.forEach((q, i) => {
      const y = LL.row(i), pip = t - T.pips[i], born = stage ? T.pips[i] - .06 : T.intro.nums[i], s = pop(t, born, .18); if (s <= 0) return;
      const isCur = cur === q && t < q.land, done = stage || t >= q.land, hitAt = stage ? T.pips[i] : q.land, jump = !stage && pip > 0 && pip < .3 ? -34 * Math.sin(Math.PI * pip / .3) : 0, hot = pip > 0 && pip < .3, hh = 78 * LL.k;
      g.save(); g.globalAlpha = clamp(s); rr(IX - 8, y - hh / 2, RW, hh, 18); g.fillStyle = isCur ? 'rgba(255,238,50,.17)' : done ? 'rgba(10,4,34,.30)' : 'rgba(10,4,34,.22)'; g.fill();
      if (isCur) { g.lineWidth = 4; g.strokeStyle = YEL; g.globalAlpha = .55 + .45 * Math.abs(Math.cos(Math.PI * t / B)); g.setLineDash([22, 14]); g.lineDashOffset = -t * 60; g.stroke(); } if (pip > 0 && pip < .5) { g.setLineDash([]); g.globalAlpha = .55 * (1 - pip / .5); g.fillStyle = YEL; g.fill(); } g.restore();
      const ns = s * (1 + (isCur ? .12 * Math.abs(Math.cos(Math.PI * t / B)) : 0) + wob(t - hitAt, .2)); at(NUMX - 40, y, ns, ns, 0, () => text(`${i + 1})`, 40, 0, NAME, { align: 'right', w: 8, fill: isCur ? YEL : WHT })); if (!done) return;
      const w = wob(t - hitAt, .3), fs = pop(t, hitAt - .02, .16) + (stage ? 0 : wob(pip, .2)); at(IX + IW / 2, y + jump, fs * (1 + w), fs * (1 - w), 0, () => icon(q.icon, IW, IH, q.kind === 'truefalse' ? q.truth : true));
      at(NX, y + jump, 1 + w * .8, 1 - w * .8, 0, () => text(rowName[i].lines[0], 0, 0, rowName[i].size, { align: 'left', w: 8, fill: hot ? YEL : WHT }));
    });
  }
  function tabs(t) {
    for (const r of T.runs) { const s = pop(t, r.pop, .2); if (s <= 0) continue; const y0 = LL.row(r.a.i) - 39 * LL.k, y1 = LL.row(r.b.i) + 39 * LL.k, live = t >= r.a.t0, on = live && t < r.b.t1, w = wob(t - r.a.t0, .25), h = y1 - y0, nm = [labels.easy, labels.medium, labels.hard][r.l], sz = Math.min(40, (h - 18) / wide(nm)); at(872, (y0 + y1) / 2, s * (1 + w), s * (1 - w * .3), 0, () => { g.globalAlpha = live ? 1 : .78; panel(-30, -h / 2, 60, h, 20, live ? LV[r.l] : mix(LV[r.l], '#3a2a7a', .55), { drop: 3 }); if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(nm)) { const c = chars(nm), z = Math.min(40, (h - 12) / c.length); return c.forEach((x, i) => text(x, 0, (i - (c.length - 1) / 2) * z, z * .95, { w: 8, lw: .08, drop: 0, fill: on ? YEL : WHT })); } g.rotate(Math.PI / 2); sz < 21 ? (g.rotate(-Math.PI / 2), text(chars(nm)[0], 0, 0, 40, { w: 8, lw: .08, drop: 0, fill: on ? YEL : WHT })) : text(nm, 0, 0, sz, { w: 8, lw: .08, drop: 0, fill: on ? YEL : WHT }); }); }
  }

  // ── stage furniture: progress dots, level pill ──
  const hasPill = T.runs.length > 0, D0 = hasPill ? 392 : 540 - (N - 1) * 29, DP = hasPill ? Math.min(58, 500 / Math.max(1, N - 1)) : 58, dotX = i => D0 + i * DP;
  function dots(t, cur) {
    const gone = 1 - ei(seg(t, last.t1 - .1, T.recap + .08)); if (gone <= 0) return;
    qs.forEach((q, i) => { const s = pop(t, T.intro.nums[i], .16) * gone; if (s <= 0) return; const done = t >= q.land, c = cur === q && !done, k = s * (1 + (c ? .16 * Math.abs(Math.cos(Math.PI * t / B)) : 0) + wob(t - q.land, .4)); at(dotX(i), 418, k, k, 0, () => { if (done) return tick(0, 0, 21); g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.fillStyle = c ? YEL : 'rgba(10,4,34,.38)'; g.fill(); g.lineWidth = 3; g.strokeStyle = c ? INK : 'rgba(255,255,255,.35)'; g.stroke(); text(String(i + 1), 0, 0, 23, { w: 8, plain: true, fill: c ? INK : 'rgba(255,255,255,.75)' }); }); });
    if (hasPill) { const l = (cur || (t < T.recap && t > T.intro.end ? last : qs[0])).level, at0 = levelAt.filter(e => e.t <= t).at(-1)?.t ?? T.intro.pull, s = pop(t, T.intro.pull, .2) * gone, w = wob(t - at0, .25), nm = [labels.easy, labels.medium, labels.hard][l]; if (s > 0) at(236, 418, s * (1 + w), s * (1 - w), 0, () => { panel(-96, -28, 192, 56, 28, LV[l], { drop: 3 }); text(nm, 0, 0, Math.min(34, 164 / wide(nm)), { w: 8, lw: .08, drop: 0 }); }); }
  }

  // ── mascot: a face on a ball or a toy globe, or any emoji that rolls ──
  const LAND = [[-.3, .35, .55, .34], [.35, .1, .32, .4], [1.5, -.35, .5, .3], [1.9, .1, .28, .3], [2.7, .4, .5, .28], [3.4, -.1, .42, .46], [4.4, .3, .4, .3], [4.9, -.45, .55, .24], [5.6, -.6, .3, .2]], who = C.mascot || 'buddy';
  const ROLL = new Set(chars('⚽🏀🏐🎾🎱🥎🏉🎃🍩🍪🍊🍎🍅🥝🌕🌝🌑🌞🌍🌎🌏🪙🧿🔮🪩⏰🧭🐡🦔🍪🧆🥯🥚🌐☀️⚾🙂😀😃😄😁😎🤩😂🤣'));                      // round things roll along the bar, the rest hop and lean
  function mascot(x, y, r, { spin = 0, mood = 'look', sq = 0, t = 0, lean = 0 } = {}) {
    at(x, y, 1 + sq, 1 - sq, who === 'buddy' || who === 'globe' ? lean : ROLL.has(who) ? lean + spin : lean + (spin ? .16 * Math.sin(Math.PI * t / B) : 0), () => {
      if (who !== 'buddy' && who !== 'globe') return emo(who, 0, 0, r * 2.15);
      g.beginPath(); g.arc(0, 3, r + 1.5, 0, TAU); g.fillStyle = INK; g.fill(); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = who === 'globe' ? '#35B9FF' : Z.buddy; g.fill(); g.clip();
      for (const [lo, la, a, b] of who === 'globe' ? LAND : [[0, 1.05, .6, .12], [2.1, 1.05, .6, .12], [4.2, 1.05, .6, .12]]) { const A = lo + spin, z = Math.cos(A); if (z < -.15) continue; g.beginPath(); g.ellipse(Math.sin(A) * Math.cos(la) * r, -Math.sin(la) * r, Math.max(.05, a * Math.max(.12, z)) * r, b * r, 0, 0, TAU); g.fillStyle = who === 'globe' ? '#4FD66A' : 'rgba(255,255,255,.4)'; g.fill(); }
      g.beginPath(); g.arc(-r * .28, -r * .28, r * 1.18, 0, TAU); g.rect(r * 2, -r * 2, -r * 4, r * 4); g.fillStyle = 'rgba(18,10,80,.2)'; g.fill('evenodd'); g.restore();
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.lineWidth = r * .07; g.strokeStyle = INK; g.stroke(); if (who === 'globe') { g.beginPath(); g.ellipse(-r * .48, -r * .58, r * .2, r * .1, -.7, 0, TAU); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); } g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
      const ex = r * .34, ey = -r * .02, joy = mood === 'cheer' || mood === 'wink';
      for (const sd of [-1, 1]) {
        if (mood === 'cheer' || (mood === 'wink' && sd === 1)) { g.beginPath(); g.arc(sd * ex, ey + r * .1, r * .2, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = r * .13; g.stroke(); continue; }
        const bl = (t * .37 + .2) % 1 > .95 ? .15 : 1; g.beginPath(); g.ellipse(sd * ex, ey, r * .22, r * .28 * bl, 0, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.lineWidth = r * .07; g.stroke();
        if (bl === 1) { g.beginPath(); g.arc(sd * ex, ey - r * (mood === 'worry' ? .06 : stage ? .08 : .1), r * .125, 0, TAU); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(sd * ex + r * .05, ey - r * .15, r * .045, 0, TAU); g.fillStyle = '#fff'; g.fill(); }
        if (mood === 'worry') { g.beginPath(); g.moveTo(sd * (ex + r * .2), ey - r * .36); g.lineTo(sd * (ex - r * .16), ey - r * .5); g.lineWidth = r * .1; g.stroke(); }
      }
      g.beginPath(); if (joy) { g.arc(0, r * .3, r * .3, 0, Math.PI); g.closePath(); g.fillStyle = '#B3173B'; g.fill(); g.lineWidth = r * .08; g.stroke(); } else if (mood === 'worry') { g.ellipse(0, r * .5, r * .12, r * .15, 0, 0, TAU); g.fillStyle = INK; g.fill(); } else { g.arc(0, r * .28, r * .2, .15 * Math.PI, .85 * Math.PI); g.lineWidth = r * .09; g.stroke(); }
      if (mood === 'worry') { const u = (t * 1.6) % 1, dx = r * .98, dy = lerp(-r * .7, r * .2, u); g.globalAlpha = 1 - u; g.beginPath(); g.moveTo(dx, dy - r * .26); g.quadraticCurveTo(dx + r * .2, dy + r * .1, dx, dy + r * .12); g.quadraticCurveTo(dx - r * .2, dy + r * .1, dx, dy - r * .26); g.fillStyle = '#BDEBFF'; g.fill(); g.lineWidth = r * .05; g.stroke(); }
    });
  }

  // ── countdown bar, and the comment pill it becomes ──
  const ctaB = block(P.cta, { maxW: 640, lines: 1, size: 58, min: 34, w: 8, where: 'outro cta' });
  function timer(t, cur) {
    const S = stage && t >= T.recap, { x0, x1, h } = L.bar, y = S ? LL.bar.y : L.bar.y; let p = 0, mood = 'look', yOff = 0, xOff = 0, lean = 0, sq = 0, big = 50;
    if (stage && t >= last.t1 - .1 && t < T.recap + .08) { const k = 1 - ei(seg(t, last.t1 - .1, T.recap)); if (k <= 0 || S) return; }
    if (stage && S && t < T.bonus) return;
    if (t < T.intro.end) { if (stage) { const u = eio(seg(t, T.intro.pull - .05, T.intro.pull + .32)); big = lerp(190, 50, u); yOff = lerp(1130 - y, 0, u) - (1 - u) * beatHop(t, 60); xOff = lerp(540 - x0 - h * .5, 0, u); sq = (1 - u) * .045 * Math.cos(TAU * t / B); mood = u < .5 ? 'cheer' : 'look'; } else { const a = T.intro.pull - 1.9 * B, u = seg(t, a, T.intro.pull - B); yOff = t < a ? -3000 : -900 * (1 - u * u); sq = wob(t - T.intro.pull + B, .3); } }
    if (cur) {
      const q = cur; p = t < q.rev ? seg(t, q.t0, q.rev) : 1 - eio(seg(t, q.land, q.t1 - .02));
      if (t < q.rev) { mood = q.rev - t < 2 * B ? 'worry' : 'look'; lean = .1; if (mood === 'worry') lean += .05 * Math.sin(t * 60); } else { const d = t - q.rev; mood = 'cheer'; if (d < 1.4 * B) { yOff = -40 * Math.sin(Math.PI * d / (1.4 * B)); lean = .5 * Math.sin(TAU * d / (1.4 * B)); } sq = wob(d, .2) + wob(d - 1.4 * B, .25); if (t > q.land) lean = -.15; }
    }
    const m = t < T.bonus ? 0 : eio(seg(t, T.bonus + .1, T.bonus + .42)), a = lerp(x0, 116, m), b = lerp(x1, 964, m), hh = lerp(h, 106, m), yy = y, s = (1 + wob(t - T.bonus - .42, .07)) * (S ? pop(t, T.bonus - .02, .2) : 1);
    g.save(); g.translate(540, yy); g.scale(s, s); g.translate(-540, -yy); const show = stage && t < T.intro.end ? seg(t, T.intro.pull - .1, T.intro.pull + .2) : 1;
    if (m > 0) { g.beginPath(); g.moveTo(745, yy + hh / 2 - 6); g.lineTo(802, yy + hh / 2 + 32 * m); g.lineTo(815, yy + hh / 2 - 6); g.closePath(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fill(); }
    g.globalAlpha = show; panel(a - 9, yy - hh / 2 - 9, b - a + 18, hh + 18, hh, '#fff'); if (m < 1) { g.globalAlpha = show * (1 - m); rr(a, yy - hh / 2, b - a, hh, hh / 2); g.fillStyle = '#D9DCE8'; g.fill(); } g.globalAlpha = 1;
    const gx = lerp(a + h * .5, b - h * .5, p);
    if (p > .001 && m === 0) { const col = p < .5 ? mix('#35D07A', '#FFC92E', p * 2) : mix('#FFC92E', '#FF3B3B', p * 2 - 1); g.save(); rr(a, yy - hh / 2, gx - a + h * .3, hh, hh / 2); g.clip(); g.fillStyle = col; g.fillRect(a, yy - hh, b - a, hh * 2); g.fillStyle = 'rgba(255,255,255,.28)'; const st = 44, off = (t * 90) % st; for (let x = a - st * 2 + off; x < gx + st; x += st) { g.beginPath(); g.moveTo(x, yy - hh / 2); g.lineTo(x + 18, yy - hh / 2); g.lineTo(x + 40, yy); g.lineTo(x + 18, yy + hh / 2); g.lineTo(x, yy + hh / 2); g.lineTo(x + 22, yy); g.closePath(); g.fill(); } g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(a, yy - hh / 2, b - a, hh * .24); g.restore(); }
    if (m > 0) { g.save(); g.globalAlpha = m; text(ctaB.lines[0], 602, yy, ctaB.size, { w: 8, plain: true, fill: INK }); g.restore(); }
    if (yOff > -2500) mascot(m > 0 ? lerp(gx, 186, m) : gx + xOff, yy + yOff - (m > 0 ? beatHop(t, 10) * m : 0), lerp(big, 58, m), { spin: p * (x1 - x0) / 50 + (m > 0 && who === 'globe' ? m * 1.2 : 0), mood: m > .5 ? 'wink' : mood, sq, t, lean }); g.restore();
  }

  // ── prompts ──
  const GAP = .56, cellMem = new Map();
  function cells(q, o) {                              // letters of a word, broken into two lines when it is long
    const key = q.answer + (q.mask || q.scrambled) + o.w + o.h; if (cellMem.has(key)) return cellMem.get(key);
    const A = chars(q.answer), M = q.mask ? chars(q.mask) : null, tiles = !!q.scrambled, wd = [[]]; A.forEach((c, i) => c === ' ' ? wd.push([]) : wd.at(-1).push(i)); const unit = i => tiles ? 1.02 : Math.max(M[i] === '_' ? GAP : 0, meas(A[i])) + .075, ww = w => w.reduce((a, i) => a + unit(i), 0);
    let best = null; for (let k = 1; k <= Math.min(3, wd.length); k++) { const L = []; if (k === 1) L.push(wd); else { const tot = wd.reduce((a, w) => a + ww(w), 0); let cur = [], acc = 0; for (const w of wd) { if (cur.length && acc + ww(w) / 2 > tot / k && L.length < k - 1) { L.push(cur); cur = []; acc = 0; } cur.push(w); acc += ww(w); } L.push(cur); } const mw = Math.max(...L.map(l => l.reduce((a, w) => a + ww(w), 0) + (l.length - 1) * .36)), z = Math.min(o.size, o.w / mw, o.h / (L.length * 1.02)); if (!best || z > best.z * 1.06) best = { z, L }; }
    const out = []; best.L.forEach((l, li) => l.forEach((w, wi) => { if (wi) out.push({ sp: 1, li }); w.forEach(i => out.push({ i, ch: A[i], gap: M ? M[i] === '_' : false, li })); })); let gi = 0; out.forEach(c => { if (c.gap) c.gi = gi++; });
    const r = { S: best.z, list: out, n: best.L.length, gaps: gi }; if (best.z < 62) audit.push(`${q.i === undefined ? 'intro' : 'question ' + (q.i + 1)}: ${q.answer} is too long for this layout, use a shorter word`); cellMem.set(key, r); return r;
  }
  const lay = (K, adv) => { const rows = Array.from({ length: K.n }, () => 0); K.list.forEach(c => { c.w = c.sp ? .36 : adv(c); rows[c.li] += c.w; }); const x = rows.map(r => -r / 2); K.list.forEach(c => { c.x = x[c.li] + c.w / 2; x[c.li] += c.w; c.y = (c.li - (K.n - 1) / 2) * 1.02; }); };
  function letters(q, t, t0, rev, o) {               // rev: when the missing letters land (a time, or one time per gap)
    const K = cells(q, o), S = K.S, R = c => Array.isArray(rev) ? rev[c.gi] : rev; lay(K, c => { const a = meas(c.ch); return (c.gap ? lerp(Math.max(GAP, a), a + .02, eo(seg(t, R(c), R(c) + .15))) : a) + .075; });
    K.list.filter(c => !c.sp).forEach((c, j) => {
      const s = pop(t, t0 + j * .022, .2, 2.4) * (o.shrink ?? 1), x = o.x + c.x * S, y = o.y + c.y * S; if (s <= 0) return;
      if (!c.gap) { const w = Array.isArray(rev) ? 0 : wob(t - rev, .1); return at(x, y, s * (1 + w), s * (1 - w), 0, () => text(c.ch, 0, 0, S, { fill: YEL, lw: .07, drop: .025 })); }
      const r = R(c), bt = Math.floor((t - t0) / B + 1e-6), ph = (t - t0) / B - bt, hy = t < r && ((bt % K.gaps) + K.gaps) % K.gaps === c.gi ? -.1 * S * Math.sin(Math.PI * clamp(ph / .8)) : 0, gone = seg(t, r - .01, r + .1);
      if (gone < 1) at(x, y + S * .35 + hy, s, s * (1 - gone), 0, () => { const bw = S * GAP * .92, bh = S * .125; g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = INK; g.lineWidth = S * .07 * OL; rr(-bw / 2, -bh + S * .025, bw, bh, 5); if (OL) g.stroke(); rr(-bw / 2, -bh, bw, bh, 5); if (OL) g.stroke(); g.fillStyle = YEL; g.fill(); });
      const u = seg(t, r - .12, r); if (u > 0) { const w = wob(t - r, .32), k = lerp(1.25, 1, u); at(x, y - 210 * (1 - u * u), s * (1 + w) * k, s * (1 - w) * k, 0, () => text(c.ch, 0, 0, S, { fill: GRN, lw: .07, drop: .025 })); }
    });
  }
  const permOf = q => q.perm ??= (() => { const a = chars(q.answer), s = chars(q.scrambled), used = new Set(); return a.map(c => { const k = s.findIndex((x, i) => x === c && !used.has(i)); used.add(k); return k; }); })();   // answer slot → where its tile starts
  function scramble(q, t, o) {
    const K = cells(q, o), S = K.S, pm = permOf(q); lay(K, () => 1.02); const pos = {}; K.list.forEach(c => { if (!c.sp) pos[c.i] = [c.x, c.y]; });
    K.list.filter(c => !c.sp).forEach((c, j) => {
      const u = eio(seg(t, q.rev - .1 + j * .012, q.rev + .24 + j * .012)), from = pos[pm[c.i]] || pos[c.i], order = pm[c.i], s = pop(t, q.t0 + order * .03, .2, 2.2), x = o.x + lerp(from[0], c.x, u) * S, lift = Math.sin(Math.PI * u) * (j % 2 ? -.75 : .75), bt = (t - q.t0) / B + order * .5, y = o.y + (lerp(from[1], c.y, u) + (from[0] === c.x ? 0 : lift)) * S - (t < q.rev ? .035 * S * Math.sin(bt * Math.PI) : 0), w = wob(t - q.rev - .24, .22), dn = t > q.rev + .16;
      if (s > 0) at(x, y, s * (1 + w), s * (1 - w), t < q.rev ? .05 * Math.sin(order * 2.3 + 1) * (1 - u) : 0, () => { const z = S * .92; panel(-z / 2, -z / 2, z, z, z * .18, dn ? GRN : '#FFF3D6', { drop: 5 }); text(c.ch, 0, 0, Math.min(z * .78, z * .84 / meas(c.ch)), { plain: true, fill: INK }); });
    });
  }
  function emojis(q, t, o) {
    const E = chars(q.emoji).filter(c => !/\s/.test(c)), wd = E.map(c => isEmoji(c) ? 1.12 : .7), tot = wd.reduce((a, b) => a + b, 0), S = Math.min(o.h * .95, o.w / tot, 300); let x = o.x - tot * S / 2; const ex = 1 - ei(seg(t, q.rev - .02, q.rev + .1)) * (o.stay ? 0 : 1);
    E.forEach((c, i) => { const cx = x + wd[i] * S / 2, s = pop(t, q.t0 + i * .07, .22, 2.4) * ex, bt = Math.floor((t - q.t0) / B + 1e-6), ph = (t - q.t0) / B - bt, hp = bt % E.length === i && t < q.rev ? -.09 * S * Math.sin(Math.PI * clamp(ph / .8)) : 0; x += wd[i] * S; if (s > 0) at(cx, o.y + hp, s, s, 0, () => isEmoji(c) ? emo(c, 0, 0, S) : text(c, 0, 0, S * .62, { fill: YEL })); });
  }
  const mosaic = new Map();
  function card(q, src, t, x, y, w, h, fx) {           // a framed picture with its hiding effect; opens at q.rev
    const open = seg(t, q.rev - .02, q.rev + .16), u = seg(t, q.t0, q.rev), im = src.emoji && !isFlagEmoji(src.emoji) ? pics.get(src.emoji).lg : src.flag ? pics.get('flag:' + src.flag) : src.emoji ? pics.get(src.emoji).lg : pics.get(src.image), cut = !!(src.emoji && !isFlagEmoji(src.emoji)) || fx === 'shadow', ir = im.width / im.height;
    const s = pop(t, q.t0, .24, 1.6) * (1 + wob(t - q.rev, .05)); at(x, y, s, s, 0, () => {
      panel(-w / 2, -h / 2, w, h, 34, cut ? '#FFF3D6' : src.flag ? '#ECE7F7' : '#20183f', { drop: 7 }); g.save(); rr(-w / 2, -h / 2, w, h, 34); g.clip();
      let dw, dh; if (cut) { const k = Math.min(w * .84 / im.width, h * .84 / im.height); dw = im.width * k; dh = im.height * k; } else { const k = Math.max(w / im.width, h / im.height); dw = im.width * k; dh = im.height * k; }
      const put = m => g.drawImage(m, -dw / 2, -dh / 2, dw, dh);
      if (fx === 'shadow') { if (!mosaic.has(im)) { const c = createCanvas(im.width, im.height), k = c.getContext('2d'); k.drawImage(im, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#241A4A'; k.fillRect(0, 0, c.width, c.height); mosaic.set(im, c); } if (open > 0) put(im); g.globalAlpha = 1 - open; if (open < 1) put(mosaic.get(im)); }
      else if (fx === 'zoom') { const [fxp, fyp] = q.focus || [.5, .45], z = lerp(lerp(q.zoom || 5, (q.zoom || 5) * .55, ss(u)), 1, eio(seg(t, q.rev - .08, q.rev + .26))), k = (z - 1) / z * (z / ((q.zoom || 5) * .55) > 1 ? 1 : 1); g.scale(z, z); g.translate(-(fxp - .5) * dw * k, -(fyp - .5) * dh * k); put(im); }
      else if (fx === 'pixel') { const n = Math.round(lerp(7, 24, u ** 1.3) / 3) * 3 + 1; if (open < 1) { const key = src.image + '|' + (src.emoji || src.flag) + n; if (!mosaic.has(key)) { const cw = n, chh = Math.max(3, Math.round(n * h / w)), a = createCanvas(cw * 8, chh * 8), b = a.getContext('2d'); b.imageSmoothingQuality = 'high'; b.fillStyle = cut ? '#FFF3D6' : '#20183f'; b.fillRect(0, 0, a.width, a.height); b.drawImage(im, a.width / 2 - dw / w * a.width / 2, a.height / 2 - dh / h * a.height / 2, dw / w * a.width, dh / h * a.height); const c = createCanvas(cw, chh), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(a, 0, 0, cw, chh); mosaic.set(key, c); } g.imageSmoothingEnabled = false; g.drawImage(mosaic.get(key), -w / 2, -h / 2, w, h); g.imageSmoothingEnabled = true; } g.globalAlpha = open; if (open > 0) put(im); }
      else put(im);
      if (fx === 'tiles') { const n = 4, od = (() => { const r = rnd(q.i * 77 + 3), a = [...Array(n * n).keys()]; for (let i = a.length - 1; i; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; })(), steps = q.think || q.beats - 2, max = 9; for (let k = 0; k < n * n; k++) { const ord = od.indexOf(k), off = ord < max ? q.t0 + (1 + ord * (steps - 2) / max) * B : q.rev + (ord - max) * .02, v = 1 - eo(seg(t, off, off + .16)); if (v <= 0) continue; const cw = w / n, chh = h / n; at(-w / 2 + (k % n + .5) * cw, -h / 2 + ((k / n | 0) + .5) * chh, v, v, 0, () => { g.fillStyle = (k + (k / n | 0)) % 2 ? mix(Z.plate, '#ffffff', .12) : Z.plate; g.fillRect(-cw / 2 - 1, -chh / 2 - 1, cw + 2, chh + 2); text('?', 0, 0, chh * .5, { plain: true, fill: 'rgba(255,255,255,.5)' }); }); } }
      g.restore(); rr(-w / 2, -h / 2, w, h, 34); g.lineWidth = line + 1; g.strokeStyle = INK; g.stroke();
    });
  }

  // ── the answer: drops in, then (list) flies to its row ──
  const ansOf = q => { const h = PH, o = stage ? { x: 540, y: 0, w: 800, h: 200 } : LL.box, ov = q.kind === 'flag' || q.kind === 'picture'; return { ov, b: block(nameOf(q), { maxW: ov ? 700 : o.w, maxH: ov ? 150 : Math.min(o.h, 230), lines: 2, size: ov ? 104 : 168, min: 44, lh: 1.02, where: `question ${q.i + 1}, answer` }), x: 540, y: stage ? 0 : ov ? LL.box.y + h * .5 - 62 : LL.box.y }; };
  function answer(b, x, y, t, q, plate) { const u = seg(t, q.rev - .11, q.rev); if (u <= 0) return; const w = wob(t - q.rev, .28), k = lerp(1.3, 1, u); at(x, y - 190 * (1 - u * u), k * (1 + w), k * (1 - w), 0, () => { if (plate) { rr(-b.w / 2 - 34, -b.h / 2 - 12, b.w + 68, b.h + 24, 26); g.fillStyle = INK + 'E8'; g.fill(); } drawBlock(b, 0, 0, { fill: GRN, lw: .07 }); }); }
  function flying(q, t) {
    const A = q.kind === 'letters' || q.kind === 'scramble' ? { b: block(nameOf(q).toLocaleUpperCase(), { maxW: 800, maxH: LL.box.h, lines: 2, size: 190, min: 44, lh: 1.02 }), x: 540, y: LL.box.y } : ansOf(q), u = eio(seg(t, q.fly, q.land)), R = rowName[q.i], k = lerp(1, R.size / A.b.size, u), ex = NX + R.w / 2, x = lerp(A.x, ex, u) + 90 * Math.sin(Math.PI * u), y = lerp(A.y, LL.row(q.i), u) - 40 * Math.sin(Math.PI * u), st = 1 + .18 * Math.sin(Math.PI * u);
    if (A.ov) { const w0 = PH * (q.kind === 'flag' ? 4 / 3 : 1.35), v = lerp(1, IW / w0, u); at(lerp(540, IX + IW / 2, u), lerp(LL.box.y, LL.row(q.i), u) - 60 * Math.sin(Math.PI * u), v, v, 0, () => { const src = q.pic || { flag: q.flag }; card({ ...q, t0: -9, rev: -5 }, src, 0, 0, 0, w0, PH, 'none'); }); }
    g.save(); g.globalAlpha = A.b.lines.length > 1 ? 1 - seg(u, .6, 1) : 1; at(x, y, k / st, k * st, 0, () => drawBlock(A.b, 0, 0, { fill: mix(GRN, '#FFFFFF', u), lw: .07 })); g.restore();
  }

  // ── stage prompts: a question owns the middle of the screen ──
  const OPT = ['#FF5C8A', '#3FA9FF', '#FFB02E', '#A66BFF'], stMem = new Map();
  const slot = (q, t, y, h = 150, w = 760) => { const b = block(nameOf(q), { maxW: w - 70, maxH: h - 20, lines: 2, size: 100, min: 40, lh: 1.05, where: `question ${q.i + 1}, answer` }), s = pop(t, q.t0 + .18, .2), dn = t >= q.rev, k = s * (1 + (dn ? wob(t - q.rev, .08) : 0)); at(540, y, k, k, 0, () => { rr(-w / 2, -h / 2, w, h, 34); g.fillStyle = dn ? 'rgba(10,4,34,.62)' : 'rgba(255,238,50,.14)'; g.fill(); g.lineWidth = dn ? line + 1 : 5; g.strokeStyle = dn ? GRN : YEL; if (!dn) { g.setLineDash([24, 16]); g.lineDashOffset = -t * 60; } g.stroke(); g.setLineDash([]); if (!dn) text('?', 0, 0, h * .56, { fill: YEL, w: 9 }); }); if (t > q.rev - .11) answer(b, 540, y, t, q, false); };
  const say = (q, t, b, y, o = {}) => { const s = pop(t, q.t0 + (o.d || 0), .22, 1.5); at(540, y, s, s, 0, () => { rr(-(o.w || 880) / 2, -b.h / 2 - 26, o.w || 880, b.h + 52, 34); g.fillStyle = 'rgba(10,4,34,.34)'; g.fill(); drawBlock(b, 0, 0, { lw: .06, fill: o.fill || WHT }); }); };
  const fact = (q, t, y, h) => { if (!q.fact) return; const b = block(q.fact, { maxW: 820, maxH: h, lines: 3, size: 54, min: 34, w: 8, where: `question ${q.i + 1}, fact` }), s = pop(t, q.rev + .12, .2, 1.5); at(540, y, s, s, 0, () => drawBlock(b, 0, 0, { fill: YEL, lw: .08 })); };
  function stagePrompt(q, t) {
    const inX = 1150 * (1 - eo(seg(t, q.t0 - .02, q.t0 + .26))), outX = q.fin ? 0 : -1150 * ei(seg(t, q.t1 - .2, q.t1 - .01)), scl = q.fin ? 1 - ei(seg(t, q.t1 - .16, q.t1)) : 1; if (scl <= 0) return;
    g.save(); g.translate(540 + inX + outX, 950); g.scale(scl, scl); g.translate(-540, -950); const top = ST.top, bot = ST.bottom, area = bot - top, k = q.kind;
    if (k === 'choice' || k === 'truefalse') {
      const many = k === 'choice' && q.options.length > 2, pic = q.picture ? (many || q.fact ? 250 : 320) : 0, tight = pic && many, snug = pic && (many || q.fact), padQ = snug ? 34 : 60, padP = pic ? (snug ? 24 : 40) : 0, fh = q.fact ? 170 : 0, n = q.options.length, tf = k === 'truefalse', oh = tf ? 190 : clamp((area - fh - pic - 330) / n - 24, 96, 128), gapO = tight ? 14 : 24, optsH = tf ? oh : n * oh + (n - 1) * gapO, room = area - fh - pic - optsH - padP - padQ - 52, b = block(q.question, { maxW: 810, maxH: room, lines: tf ? 5 : 4, size: tf ? 96 : 84, min: 42, where: `question ${q.i + 1}` });
      const used = pic + padP + b.h + 52 + padQ + optsH + fh; if (used > area + 12) audit.push(`question ${q.i + 1}: too much for one screen, ${pic ? 'drop the picture or the fact' : 'shorten the question or the fact'}`); let y = top + (area - used) / 2; if (pic) { const im = q.picture; card({ ...q }, im, t, 540, y + pic / 2, im.emoji && !im.flag ? pic : pic * (im.flag ? 4 / 3 : 1.5), pic, 'none'); y += pic + padP; } say(q, t, b, y + b.h / 2 + 26); y += b.h + 52 + padQ;
      q.options.forEach((o, i) => {
        const right = i === q.correct, d = t - q.rev, s0 = pop(t, q.t0 + .12 + i * .07, .2, 1.7), dn = d >= 0, bt = Math.floor((t - q.t0) / B + 1e-6), ph = (t - q.t0) / B - bt, hp = !dn && bt % n === i ? -8 * Math.sin(Math.PI * clamp(ph / .8)) : 0, s = s0 * (dn ? (right ? 1 + .05 * eo(d / .15) + wob(d, .07) : 1 - .08 * eo(d / .2)) : 1); g.save(); if (dn && !right) g.globalAlpha = lerp(1, .34, eo(d / .2));
        if (tf) at(540 + (i ? 203 : -203), y + oh / 2 + hp, s, s, 0, () => { panel(-186, -oh / 2, 372, oh, 40, i ? '#FF4A5C' : '#2FC871', { drop: 7 }); text(o, 0, 0, Math.min(84, 320 / wide(o)), { lw: .06 }); if (dn && right) tick(160, -oh / 2 + 14, 38 * eo(d / .12), true); });
        else at(540, y + i * (oh + gapO) + oh / 2 + hp, s, s, 0, () => { panel(-390, -oh / 2, 780, oh, 36, dn && right ? '#46DC7C' : '#FFFFFF', { drop: 6 }); rr(-390 + 14, -oh / 2 + 14, oh - 28, oh - 28, 24); g.fillStyle = dn && right ? '#1C9A50' : OPT[i]; g.fill(); text('ABCD'[i], -390 + oh / 2, 0, oh * .46, { plain: true, fill: '#fff' }); const ob = block(o, { maxW: 780 - oh - (oh * .5) - 36, maxH: oh - 14, lines: 2, size: 58, min: 32, w: 8, lh: 1.02, where: `question ${q.i + 1}, option ${'ABCD'[i]}` }); drawBlock(ob, -390 + oh + 14, 0, { plain: true, fill: INK, align: 'left' }); if (dn && right) tick(340, 0, oh * .27 * eo(d / .12), true); }); g.restore();
      }); fact(q, t, y + optsH + 28 + fh / 2, fh - 20);
    } else if (k === 'picture' || k === 'flag') {
      const b = q.question ? block(q.question, { maxW: 820, maxH: 130, lines: 2, size: 72, min: 42, where: `question ${q.i + 1}` }) : null, src = q.pic || { flag: q.flag }, fh = q.fact ? 160 : 0, y0 = top + (b ? b.h + 70 : 0), hh = Math.min(k === 'flag' ? 570 : 760, bot - y0 - fh - 90), im = src.image && pics.get(src.image), ww = k === 'flag' || src.flag ? hh * 4 / 3 : im && q.effect !== 'shadow' ? clamp(hh * im.width / im.height, hh * .75, 840) : hh, y1 = y0 + (bot - y0 - fh - hh) / 2; if (b) say(q, t, b, top + b.h / 2 + 26);
      card(q, src, t, 540, y1 + hh / 2 - 20, ww, hh, k === 'flag' ? 'none' : q.effect); answer(block(nameOf(q), { maxW: 760, maxH: 170, lines: 2, size: 116, min: 44, lh: 1.02, where: `question ${q.i + 1}, answer` }), 540, y1 + hh - 30, t, q, true); fact(q, t, bot - fh / 2 + 10, fh - 20);
    } else if (k === 'oddone') {
      const oddE = (x, y, z) => at(x, y, q.odd === 'flip' ? -1 : 1, q.odd === 'turn' ? -1 : 1, 0, () => emo(chars(/^(flip|turn)$/.test(q.odd) ? q.emoji : q.odd)[0], 0, 0, z)), [c, r] = q.grid, b = block(q.question || 'Find the odd one out!', { maxW: 820, lines: 2, size: 72, min: 42, where: `question ${q.i + 1}` }), y0 = top + b.h + 80, cs = Math.min(820 / c, (bot - y0 - 40) / r), gw = cs * c, gh = cs * r, y1 = y0 + (bot - y0 - gh) / 2; say(q, t, b, top + b.h / 2 + 26); const s = pop(t, q.t0 + .08, .24, 1.4), d = t - q.rev;
      at(540, y1 + gh / 2, s, s, 0, () => { panel(-gw / 2 - 20, -gh / 2 - 20, gw + 40, gh + 40, 36, '#FFF3D6', { drop: 7 }); for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const od = i === q.at[0] - 1 && j === q.at[1] - 1, x = -gw / 2 + (i + .5) * cs, y = -gh / 2 + (j + .5) * cs; if (od && d >= 0) continue; g.globalAlpha = d >= 0 ? lerp(1, .25, eo(d / .2)) : 1; od ? oddE(x, y, cs * .8) : emo(chars(q.emoji)[0], x, y, cs * .8); } g.globalAlpha = 1; if (d >= 0) { const x = -gw / 2 + (q.at[0] - .5) * cs, y = -gh / 2 + (q.at[1] - .5) * cs, z = 1.35 + wob(d, .25); oddE(x, y, cs * .8 * z); g.beginPath(); g.arc(x, y, cs * .74 * (1 + .6 * (1 - eo(d / .18))), 0, TAU); g.lineWidth = 12; g.strokeStyle = '#FF2F55'; g.stroke(); } });
    } else if (k === 'clues') {
      const n = q.clues.length, b0 = q.question ? block(q.question, { maxW: 820, maxH: 110, lines: 1, size: 72, min: 42 }) : null, hd = b0 ? b0.h + 80 : 0, sh = 160, ch = Math.min(210, (area - hd - sh - 40) / n - 22), y0 = top + hd + (area - hd - sh - 40 - n * (ch + 22)) / 2; if (b0) say(q, t, b0, top + b0.h / 2 + 26);
      q.clues.forEach((c, i) => { const s = pop(t, q.clueAt[i], .22, 1.8), y = y0 + i * (ch + 22) + ch / 2, b = block(c, { maxW: 660, maxH: ch - 20, lines: 2, size: 62, min: 34, w: 8, where: `question ${q.i + 1}, clue ${i + 1}` }); if (s > 0) at(540, y, s, s, 0, () => { panel(-410, -ch / 2, 820, ch, 34, '#FFFFFF', { drop: 6 }); g.beginPath(); g.arc(-340, 0, 40, 0, TAU); g.fillStyle = OPT[i]; g.fill(); text(String(i + 1), -340, 0, 48, { plain: true, fill: '#fff' }); drawBlock(b, 50, 0, { plain: true, fill: INK }); }); }); slot(q, t, bot - sh / 2 - 4, sh - 10);
    } else if (k === 'letters' || k === 'scramble') { const o = { x: 540, y: 880, w: 860, h: 420, size: 230 }; if (q.question) say(q, t, block(q.question, { maxW: 820, maxH: 200, lines: 3, size: 66, min: 40, where: `question ${q.i + 1}` }), 610); k === 'letters' ? letters(q, t, q.t0, q.rev, o) : scramble(q, t, o); fact(q, t, 1290, 180); }
    else { const fh = q.fact ? 160 : 0, sy = bot - fh - 100, mid = (top + sy - 90) / 2 + 10; if (k === 'emoji') { if (q.question) say(q, t, block(q.question, { maxW: 820, maxH: 120, lines: 2, size: 66, min: 40, where: `question ${q.i + 1}` }), top + 80); emojis(q, t, { x: 540, y: mid + (q.question ? 60 : 0), w: 860, h: 320, stay: 1 }); } else say(q, t, block(q.question, { maxW: 800, maxH: sy - top - 160, lines: 6, size: 104, min: 44, where: `question ${q.i + 1}` }), mid); slot(q, t, sy); fact(q, t, bot - fh / 2 + 20, fh - 20); }
    g.restore();
  }
  function listPrompt(q, t, o = LL.box, isBonus) {
    const k = q.kind; if (k === 'letters') return letters(q, t, q.t0, q.rev, { ...o, size: 200, h: Math.min(o.h, 210) }); if (k === 'scramble') return scramble(q, t, { ...o, size: 150 });
    if (k === 'emoji') emojis(q, t, o); else if (k === 'flag') card(q, { flag: q.flag }, t, o.x, o.y, o.h * 4 / 3, o.h, 'none'); else if (k === 'picture') card(q, q.pic, t, o.x, o.y, o.h * 1.35, o.h, q.effect);
    else { const b = block(q.question, { maxW: 860, maxH: o.h, lines: 3, size: 144, min: 46, where: isBonus ? 'bonus' : `question ${q.i + 1}` }), s = pop(t, q.t0, .22, 1.8) * (1 - ei(seg(t, q.rev - .1, q.rev + .02))); at(o.x, o.y, s, s, 0, () => drawBlock(b, 0, 0, { fill: YEL, lw: .065 })); }
    if (!isBonus) { const A = ansOf(q); answer(A.b, A.x, A.y, t, q, A.ov); }
  }

  // ── hits ──
  function burst(t, h, big, y) {
    const d = t - h; if (d < 0 || d > .5) return; const u = d / .5, k = eo(u), n = big ? 22 : 14, R = stage ? 470 : 400; g.save(); g.translate(540, y); g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, v = (Math.floor(i / 2) / (n / 2 - 1) - .5) * 1.15, r0 = 40 + 190 * k, r1 = r0 + 100 * (1 - u), x0 = sd * R; g.beginPath(); g.moveTo(x0 + sd * Math.cos(v) * r0 * .55, Math.sin(v) * (r0 + 60)); g.lineTo(x0 + sd * Math.cos(v) * r1, Math.sin(v) * (r1 + 60)); g.lineWidth = 15 * (1 - u); g.strokeStyle = i % 4 < 2 ? WHT : YEL; g.stroke(); }
    if (!stage) for (const [x, yy, s, dl] of [[-300, -118, 34, 0], [330, -106, 44, .05], [210, 122, 30, .1], [-390, 96, 38, .07]]) { const v = seg(d, dl, dl + .34), q = s * Math.sin(Math.PI * v); if (q <= 0) continue; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, r = j % 2 ? q * .3 : q * 1.25; g.lineTo(x + Math.cos(a) * r, yy + Math.sin(a) * r); } g.closePath(); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = WHT; g.fill(); } g.restore();
  }
  function rays(t, h, y) { const a = seg(t, h, h + .12) * (1 - seg(t, h + 1.1, h + 1.7)); if (a <= 0) return; g.save(); g.translate(540, y); g.rotate(t * .5); g.globalAlpha = a * .32; g.fillStyle = YEL; for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); g.beginPath(); g.moveTo(0, 0); g.lineTo(1900, -210); g.lineTo(1900, 210); g.fill(); } g.restore(); }
  const conf = (() => { const r = rnd(9); return Array.from({ length: 170 }, (_, i) => ({ sd: i % 2 ? 1 : -1, a: -Math.PI / 2 + (i % 2 ? -1 : 1) * (.05 + r() * .62), v: 2600 + r() * 2900, s: 14 + r() * 16, c: [YEL, GRN, '#FF5C8A', '#4CC9FF', WHT, '#FF9F2E'][r() * 6 | 0], w: r() * 9 - 4.5, p: r() * TAU, dx: r() * 60 })); })();
  function confetti(t, h) { const d = t - h; if (d < 0 || d > 3.2) return; for (const c of conf) { const dr = (1 - Math.exp(-d * 2.4)) / 2.4, x = 540 + c.sd * 560 + Math.cos(c.a) * c.v * dr + c.dx * Math.sin(d * 3 + c.p), y = 1500 + Math.sin(c.a) * c.v * dr + 300 * d * d; at(x, y, 1, Math.cos(d * 8 + c.p), c.p + c.w * d, () => { g.globalAlpha = 1 - seg(d, 2.5, 3.2); g.fillStyle = c.c; g.fillRect(-c.s / 2, -c.s / 3, c.s, c.s * .66); }); } }
  function sticker(s, x, y, size, rot, t, t0, t1, fill, col) { if (t < t0 - .1 || t > t1 + .15) return; const u = seg(t, t0 - .1, t0), k = lerp(2.4, 1, u * u) * (1 - ei(seg(t, t1, t1 + .15))), w = wob(t - t0, .12); size = Math.min(size, 800 / (wide(s, 8) + 1.1)); const tw = wide(s, 8) * size + size * 1.1; if (k > 0) at(x, y, k * (1 + w), k * (1 - w), rot, () => { g.globalAlpha = clamp(u * 2); panel(-tw / 2, -size * .82, tw, size * 1.64, size * .36, fill, { drop: 5 }); text(s, 0, 0, size, { w: 8, plain: true, fill: col }); }); }

  const hookB = block(P.hook, { maxW: 860, maxH: stage ? 330 : LL.box.h, lines: 2, size: stage ? 170 : 150, min: 60, lh: 1.05, where: 'intro hook' }), scoreB = block(`?/${N}`, { maxW: 600, lines: 1, size: 200, min: 60 });
  function render(t) {
    const c = camera(t), cur = qAt(t); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; drawGround(t, c); g.setTransform(c.z, 0, 0, c.z, 540 - c.cx * c.z + c.dx, 960 - c.cy * c.z + c.dy);
    const hy = stage ? 950 : LL.box.y; if (last.fin) { rays(t, last.rev, hy); confetti(t, last.rev); } banner(t); if (stage) { dots(t, cur); if (t >= T.recap - .1) list(t, null); } else { list(t, cur); tabs(t); }
    let dim = 0; if (cur && (cur.level === 2 || cur.fin)) dim = (cur.fin ? .72 : .4) * (stage ? .75 : 1) * ss(seg(t, cur.t0 + .3, cur.rev - 3 * B)) * (1 - seg(t, cur.rev, cur.rev + .2));
    if (dim > 0) { const gr = g.createRadialGradient(540, F0, 250, 540, F0, 1100), h = Math.round(dim * 255).toString(16).padStart(2, '0'); gr.addColorStop(0, INK + Math.round(dim * 140).toString(16).padStart(2, '0')); gr.addColorStop(.55, INK + h); gr.addColorStop(1, INK + h); g.fillStyle = gr; g.fillRect(-400, -400, 1900, 2900); }
    timer(t, cur);
    if (t < T.intro.end) { const sh = 1 - ei(seg(t, T.intro.out, T.intro.out + .15)); if (sh > 0) P.demo && !stage ? letters(P.demo, t, -.35, T.intro.gaps, { ...LL.box, h: 200, size: 200, shrink: sh }) : at(540, stage ? 690 : LL.box.y, sh * (1 + .03 * Math.cos(TAU * t / B)), sh * (1 + .03 * Math.cos(TAU * t / B)), 0, () => drawBlock(hookB, 0, 0, { fill: YEL, lw: .06 })); }
    if (cur) {
      if (stage) { stagePrompt(cur, t); burst(t, cur.rev, cur.fin, hy); }
      else { burst(t, cur.rev, cur.fin, hy); if (t < cur.fly) listPrompt(cur, t); else if (t < cur.land) flying(cur, t); else { const d = t - cur.land; if (d < .3) { g.save(); g.translate(IX - 8 + RW / 2, LL.row(cur.i)); g.globalAlpha = 1 - d / .3; g.lineWidth = 8 * (1 - d / .3); g.strokeStyle = YEL; const w = RW / 2 + 10 + d * 100, h = 45 * LL.k + d * 100; rr(-w, -h, w * 2, h * 2, 40); g.stroke(); g.restore(); } } }
      if (cur.hint) sticker(cur.hint, 540, stage ? 1618 : LL.row(0) + 38, stage ? 60 : 74, stage ? -.03 : -.05, t, cur.hintAt, cur.rev - .02, YEL, '#B3142A');
    }
    if (t >= (stage ? T.recap : T.bonus)) { if (P.bonus && t >= T.bonus) { listPrompt({ ...P.bonus, t0: T.bonus, rev: 1e9, t1: 1e9, think: 99, beats: 99 }, t, LL.box, true); sticker(labels.bonus, 176, 352, 46, -.13, t, T.bonus + .5 * B, 1e9, LV[1], INK); } else { const s = pop(t, stage ? T.recap + .1 : T.bonus, .24, 2.2) * (1 + .025 * Math.cos(TAU * t / B)); at(540, LL.box.y, s, s, 0, () => drawBlock(scoreB, 0, 0, { fill: YEL, lw: .06 })); } }
    if (C.handle && !(stage && cur?.hint && t > cur.hintAt - .1 && t < cur.rev + .15)) { g.globalAlpha = .92; text(C.handle, 540, 1656, 42, { w: 8, lw: .08 }); g.globalAlpha = 1; }
  }
  return { render, canvas: cv, audit, createCanvas };
}
