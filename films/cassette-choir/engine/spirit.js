// Round 4: caped ghosts whose heads are made of fire, ghost-light, water, lightning, leaves, ice or candle wax.
// Design units: ground y = 0, up is negative, head radius 100. Pure function of the pose and o.t.
import { clamp, lerp, TAU } from './pen.js';
const SHEET = { sheet: '#FFFFFF', sheetD: '#D3D2F2', sline: '#241B47' };
export const EL = {
  wisp: { ...SHEET, out: '#FFFFFF', in1: '#A9BCFF', in2: '#6A78F0', hi: '#E3E8FF', line: '#2A2170', eye: '#FFFBD6', ring: '#2A2170', cape: '#3A2C94', capeD: '#241A66', cowl: '#4C3BB8', cowlH: '#6A57DC', cline: '#150E3D', belt: '#3A2C94', gem: '#8DF0FF' },
  fire: { sheet: '#FFF4E4', sheetD: '#F3CFA8', sline: '#4A1512', out: '#FFCB3D', in1: '#FB9A33', in2: '#EC5E22', hi: '#FFEC86', line: '#A62A14', eye: '#FFF3A6', ring: '#8E1F10', cape: '#B3212C', capeD: '#741322', cowl: '#CF2F30', cowlH: '#EC5644', cline: '#38070F', belt: '#7A3420', gem: '#FFB52E' },
  ember: { sheet: '#5A2C2A', sheetD: '#3B191C', sline: '#22090D', out: '#FFCB3D', in1: '#FB9A33', in2: '#E8521F', hi: '#FFEC86', line: '#A62A14', eye: '#FFF3A6', ring: '#8E1F10', cape: '#B3212C', capeD: '#741322', cowl: '#CF2F30', cowlH: '#EC5644', cline: '#22060B', belt: '#A8562C', gem: '#FFB52E' },
  bolt: { sheet: '#FFFBE2', sheetD: '#E7D9A2', sline: '#2E1A52', out: '#FFE83F', in1: '#FFC928', in2: '#F79A12', hi: '#FFFBC4', line: '#8A4A00', eye: '#FFFFFF', ring: '#6B3500', cape: '#5A35B0', capeD: '#3A1F7C', cowl: '#7146D0', cowlH: '#9670EE', cline: '#1D0D45', belt: '#5A35B0', gem: '#FFF27A' },
  leaf: { sheet: '#F4FBE4', sheetD: '#CFE2AE', sline: '#12382A', out: '#94DE55', in1: '#54B84C', in2: '#2A8C4B', hi: '#CDF58E', line: '#12553A', eye: '#F8FFC4', ring: '#0F4631', cape: '#8A5427', capeD: '#5B3417', cowl: '#A96A30', cowlH: '#C98A4A', cline: '#2C1608', belt: '#7A4A22', gem: '#9BEA5E' },
  water: { sheet: '#EDF8FF', sheetD: '#B9DDF6', sline: '#0C2C5E', out: '#73D6FF', in1: '#3E9DF5', in2: '#1C62D6', hi: '#E2FAFF', line: '#0F3C8C', eye: '#EFFFFF', ring: '#0C2F73', cape: '#F0603F', capeD: '#B23A25', cowl: '#FF7A52', cowlH: '#FFA07C', cline: '#4A130C', belt: '#C24A2E', gem: '#8AF0FF' },
  ice: { sheet: '#F6FDFF', sheetD: '#C3E4EF', sline: '#17364F', out: '#E9FCFF', in1: '#A6E4F2', in2: '#6CBFE3', hi: '#FFFFFF', line: '#23597F', eye: '#FFFFFF', ring: '#1C4A6C', cape: '#3B5674', capeD: '#26394F', cowl: '#4E6F92', cowlH: '#7397BA', cline: '#0F1C2B', belt: '#3B5674', gem: '#B9F4FF' },
  hood: { sheet: '#FFFFFF', sheetD: '#CFD6F0', sline: '#141A3C', out: '#33459A', in1: '#1C1438', in2: '#0E0A20', hi: '#4F66C8', line: '#0E1230', eye: '#C9FFF6', ring: '#19B8B0', lid: '#1C1438', cape: '#2A3A86', capeD: '#192455', cowl: '#33459A', cowlH: '#5068CC', cline: '#0E1230', belt: '#7A3420', gem: '#7DFBEA', f1: '#D8FFF8', f2: '#4FE6D6', f3: '#1FA9B8' },
  candle: { ...SHEET, sheet: '#FFFDF4', sheetD: '#E3D8C2', sline: '#2B1A3A', out: '#FFFDF4', in1: '#FFF1D2', in2: '#F2DDB4', hi: '#FFFFFF', line: '#2B1A3A', eye: '#FFD54A', ring: '#2B1A3A', cape: '#C4263A', capeD: '#7F1428', cowl: '#DE3B4B', cowlH: '#F66D74', cline: '#35060F', belt: '#7A3420', gem: '#FFD54A' },
};
const GOLD = '#FFC23A', GOLDH = '#FFEB9A', GOLDD = '#C97A12';
const V = 1; // cusp flag
const FIREH = {
  out: [[-58, 88, V], [-92, 56], [-109, 8], [-104, -44], [-124, -78], [-134, -118, V], [-106, -106], [-80, -98], [-58, -116], [-52, -152], [-66, -190], [-100, -216, V], [-56, -228], [-6, -212], [22, -176], [30, -136], [40, -112, V], [58, -132], [58, -166], [48, -190, V], [84, -172], [102, -138], [106, -100], [112, -76, V], [124, -92], [138, -116, V], [136, -76], [122, -36], [114, 8], [94, 54], [58, 88, V]],
  inn: [[-56, 88, V], [-82, 50], [-95, 6], [-92, -34], [-106, -70, V], [-74, -58], [-44, -76], [-28, -112], [-34, -162, V], [-4, -134], [10, -98], [14, -70, V], [38, -84], [54, -104], [62, -128, V], [76, -98], [80, -64], [96, -34], [98, 4], [86, 48], [56, 88, V]],
  hi: [[[-46, -212, V], [-14, -196], [8, -160], [10, -128, V], [-6, -158], [-24, -184]], [[74, -160, V], [92, -130], [94, -96, V], [84, -122]]],
};
const HEADS = {
  fire: FIREH, ember: FIREH,
  wisp: {
    out: [[-58, 88, V], [-93, 52], [-108, 2], [-102, -50], [-78, -96], [-60, -138], [-76, -174], [-118, -186, V], [-84, -212], [-34, -206], [4, -168], [22, -128], [32, -100, V], [42, -128], [74, -156, V], [70, -124], [78, -94], [88, -72, V], [100, -84], [124, -96, V], [114, -64], [114, -12], [97, 44], [58, 88, V]],
    inn: [[-56, 88, V], [-82, 48], [-93, 4], [-86, -36], [-60, -72], [-40, -108], [-54, -148, V], [-20, -134], [2, -98], [12, -60, V], [28, -76], [50, -102, V], [54, -68], [68, -42, V], [80, -46], [94, -58, V], [97, -12], [88, 44], [56, 88, V]],
    hi: [[[-28, -190, V], [-2, -166], [10, -136, V], [-10, -152]]],
  },
  water: {
    out: [[-58, 88, V], [-95, 52], [-110, 2], [-105, -54], [-84, -110], [-44, -164], [22, -190], [84, -170], [118, -126], [112, -80, V], [96, -112], [66, -126], [38, -108], [34, -74, V], [82, -60], [110, -10], [98, 44], [58, 88, V]],
    inn: [[-56, 88, V], [-84, 48], [-95, 4], [-88, -44], [-62, -92], [-22, -136], [30, -154], [70, -146, V], [26, -126], [6, -88], [14, -50], [60, -42], [93, -6], [86, 44], [56, 88, V]],
    hi: [[[-66, -122, V], [-28, -160], [24, -178], [66, -164, V], [24, -164], [-20, -146]], [[-92, -44, V], [-98, -6], [-88, 14, V], [-84, -14]]],
  },
  bolt: {
    out: [[-58, 88, V], [-90, 56], [-105, 14], [-98, -34, V], [-140, -56, V], [-98, -74, V], [-126, -126, V], [-66, -108, V], [-72, -170, V], [-24, -128, V], [2, -180, V], [-16, -184, V], [34, -248, V], [24, -196, V], [44, -192, V], [32, -134, V], [80, -174, V], [72, -112, V], [126, -122, V], [98, -70, V], [138, -46, V], [100, -28, V], [107, 14], [92, 56], [58, 88, V]],
    inn: [[-56, 88, V], [-82, 50], [-93, 12], [-86, -22, V], [-62, -40, V], [-72, -78, V], [-34, -60, V], [2, -122, V], [18, -60, V], [58, -86, V], [56, -44, V], [90, -20, V], [94, 14], [84, 50], [56, 88, V]],
    hi: [[[-92, -72, V], [-112, -112, V], [-66, -92, V]], [[70, -106, V], [110, -110, V], [84, -78, V]], [[-6, -188, V], [24, -226, V], [14, -188, V]]],
  },
  ice: {
    out: [[-58, 88, V], [-98, 46, V], [-110, -12, V], [-128, -92, V], [-104, -122, V], [-78, -94, V], [-76, -158, V], [-38, -208, V], [-2, -172, V], [4, -112, V], [22, -158, V], [58, -172, V], [76, -112, V], [104, -132, V], [126, -92, V], [110, -8, V], [98, 46, V], [58, 88, V]],
    inn: [[-56, 88, V], [-86, 44, V], [-96, -8, V], [-88, -52, V], [-44, -72, V], [0, -58, V], [48, -74, V], [90, -50, V], [96, -8, V], [86, 44, V], [56, 88, V]],
    hi: [[[-104, -114, V], [-120, -90, V], [-106, -30, V], [-92, -86, V]], [[-38, -200, V], [-68, -156, V], [-66, -80, V], [-40, -92, V]], [[56, -164, V], [30, -150, V], [14, -72, V], [48, -84, V]], [[-80, 40, V], [-88, 0, V], [-70, 26, V]]],
  },
  leaf: {
    out: [[-58, 88, V], [-92, 54], [-107, 6], [-100, -44], [-68, -86], [0, -102], [68, -86], [100, -44], [107, 6], [92, 54], [58, 88, V]],
    inn: [[-56, 88, V], [-82, 50], [-94, 6], [-90, -34], [0, -60], [90, -34], [94, 6], [82, 50], [56, 88, V]], hi: [],
  },
  hood: {
    out: [[-60, 88, V], [-104, 54], [-122, 0], [-116, -58], [-86, -110], [-30, -142], [34, -156], [92, -148], [138, -108, V], [118, -112], [104, -100], [114, -56], [122, 0], [104, 54], [60, 88, V]],
    inn: [[-52, 88, V], [-82, 52], [-92, 6], [-80, -46], [-46, -76], [0, -84], [46, -76], [80, -46], [92, 6], [82, 52], [52, 88, V]], hi: [],
  },
  candle: {
    out: [[-58, 88, V], [-98, 58], [-108, 14], [-102, -30], [-92, -76], [-86, -116], [-62, -138], [-26, -132], [4, -120], [36, -112], [66, -114], [86, -94], [92, -58], [102, -22], [108, 16], [98, 58], [58, 88, V]],
    inn: [[-56, 88, V], [-88, 56], [-97, 14], [-90, -34], [-80, -90], [0, -100], [80, -90], [90, -34], [97, 14], [88, 56], [56, 88, V]], hi: [],
  },
};
export function spirit(c, kind, o = {}) {
  const E = { ...EL[kind], ...(o.pal || {}) }, H = HEADS[kind], s = (o.R || 88) / 116, t = o.t || 0, sd = o.seed || 0, lw = o.lw || 2.6;
  const k = o.k ?? 1, wx = o.wx ?? 1 / Math.pow(k, .55), lean = o.lean || 0, rot = o.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot), spin = o.spin || 0, cs = Math.cos(spin), ss = Math.sin(spin), yaw = o.yaw || 0, open = o.open || 0, lid = o.lid || 0, sway = o.sway || 0, hop = o.hop || 0;
  const HC = -180, rigid = kind === 'ice' ? .25 : kind === 'bolt' ? .5 : kind === 'candle' ? 0 : 1;
  const at = (x, y) => { let X = x * wx, h = (-y + hop) * k; X += lean * (h / 100) ** 2 * 22; const f = Math.max(0, (-y - 212) / 150); if (f) { const g = Math.pow(f, 1.3) * rigid; X += g * (sway * 60 + 11 * Math.sin(t * 7 - y * .022 + sd)); h += g * 7 * Math.sin(t * 9 + x * .05 + sd * 2); } const U = X * cr + h * sr, H = h * cr - X * sr - 150; return [o.x + s * (U * cs + H * ss), o.y - s * (H * cs - U * ss + 150)]; };
  const path = (pts, dy = 0, dx = 0, closed = true) => { // Catmull-Rom between cusps
    const p = new Path2D(), n = pts.length, q = pts.map(a => at(a[0] + dx, a[1] + dy)), cusp = i => !!pts[i][2]; p.moveTo(...q[0]);
    for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n, a = q[i], b = q[j], pa = cusp(i) || (!closed && i === 0) ? a : q[(i - 1 + n) % n], nb = cusp(j) || (!closed && j === n - 1) ? b : q[(j + 1) % n]; p.bezierCurveTo(a[0] + (b[0] - pa[0]) / 6, a[1] + (b[1] - pa[1]) / 6, b[0] - (nb[0] - a[0]) / 6, b[1] - (nb[1] - a[1]) / 6, b[0], b[1]); }
    if (closed) p.closePath(); return p; };
  const ell = (x, y, rx, ry, a = 0) => path(Array.from({ length: 16 }, (_, i) => { const u = i / 16 * TAU, X = Math.cos(u) * rx, Y = Math.sin(u) * ry; return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)]; }));
  const ink = (p, col, w = lw) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }, fill = (p, f) => { c.fillStyle = f; c.fill(p); };
  const solid = (p, f, col, w = lw) => { ink(p, col, 2 * w); fill(p, f); }, within = (p, fn) => { c.save(); c.clip(p); fn(); c.restore(); };
  const fh = o.fh ?? 1, faceOn = Math.cos(yaw) > .12;
  // flame height: 1 as drawn, 0 = a bald round head, above 1 = roaring
  const HP = (pts, dx = 0, inn = 0) => { const r = inn ? 92 : 108, L = fh < 1 && pts.filter(z => z[1] < -38).length ? pts : null, up = L ? pts.map((z, i) => z[1] < -38 ? i : -1).filter(i => i >= 0) : []; return path(pts.map(([x, y, v], i) => { if (y < -38) { if (fh < 1) { const u = up.length > 1 ? up.indexOf(i) / (up.length - 1) : .5, a = Math.PI * (1 - .115 - .77 * u), bx = Math.cos(a) * r, by = -Math.sin(a) * r * (inn ? .93 : .98), f = Math.max(0, fh); x = lerp(bx, x, f); y = lerp(by, y, f); } else y = -38 + (y + 38) * fh; } return [x, y, fh < .08 ? 0 : v]; }), headY, dx); };
  const grad = (y0, y1, a, b) => { const g = c.createLinearGradient(...at(0, y0), ...at(0, y1)); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  const headY = HC - open * 10; if (o.dry) return { at, s, headY };
  const sy = Math.sin(yaw), wd = (o.wind || 0) * 40, fl = o.flare ?? .2, wv = a => 4 * Math.sin(t * 5 + a + sd);

  // ---- cape behind
  const cw = 88 + fl * 40, ct = -112, cape = path([[-46, ct, V], [-72, -78], [-cw + wv(0) + wd, -16 - fl * 20, V], [-cw * .76 + wd, -22], [-cw * .54 + wv(1) + wd, -6, V], [-cw * .26 + wd, -17], [wd, -9 + wv(2) * .4, V], [cw * .26 + wd, -17], [cw * .54 + wv(1) + wd, -6, V], [cw * .76 + wd, -22], [cw + wv(0) + wd, -16 - fl * 20, V], [72 + wd * .3, -78], [46, ct, V]]);
  solid(cape, E.capeD, E.cline); within(cape, () => [-1, 1].forEach(q => fill(path([[q * 46, ct, V], [q * 72, -78], [q * (cw + 6) + wd, -14 - fl * 20, V], [q * cw * .8 + wd, -14, V], [q * 66, -60], [q * 40, ct, V]]), E.cape)));

  // ---- shoes, or a smoke tail
  [-1, 1].forEach(q => { const x = q * 24 + sy * 9, d = Math.abs(yaw) < .12 ? q : Math.sign(yaw), sh = path([[x - 13, -30, V], [x + 13, -30, V], [x + 15 + (d > 0 ? 11 : 0), -7], [x + 14 + (d > 0 ? 13 : 0), 0, V], [x - 14 - (d < 0 ? 13 : 0), 0, V], [x - 15 - (d < 0 ? 11 : 0), -5]]); solid(sh, o.boot || '#17131f', E.sline); within(sh, () => fill(path([[x - 40, -5, V], [x + 40, -5, V], [x + 40, 3, V], [x - 40, 3, V]]), o.sole || '#fff')); ink(path([[x - 40, -5], [x + 40, -5]].map(([a, b]) => [clamp(a, x - 15 - (d < 0 ? 12 : 0), x + 15 + (d > 0 ? 12 : 0)), b]), 0, 0, false), E.sline, lw * .7); });

  // ---- sheet body, belt, buckle
  const w2 = wv(2) * .5, body = path([[-42, -112, V], [-52, -72], [-66, -21 + w2, V], [-54, -13], [-43, -23 - w2, V], [-29, -12], [-14, -23 + w2, V], [0, -12], [14, -23 - w2, V], [29, -12], [43, -23 + w2, V], [54, -13], [66, -21 - w2, V], [52, -72], [42, -112, V]]);
  solid(body, E.sheet, E.sline);
  within(body, () => { fill(path([[28, -112, V], [36, -60], [42, -6, V], [90, -6, V], [90, -112, V]]), E.sheetD); fill(path([[-60, -82, V], [0, -68], [60, -82, V], [60, -100, V], [-60, -100, V]]), E.sheetD);
    const b = path([[-70, -63, V], [-30, -55], [0, -53], [30, -55], [70, -63, V], [70, -45, V], [30, -37], [0, -35], [-30, -37], [-70, -45, V]]); solid(b, E.belt, E.sline, lw * .9); [-34, 34].forEach(x => { const X = x + sy * 10; solid(path([[X - 4, -60, V], [X + 4, -60, V], [X + 4, -33, V], [X - 4, -33, V]]), E.belt, E.sline, lw * .7); }); });
  const bx = sy * 20, rrct = (x0, y0, x1, y1, r) => path([[x0 + r, y0, V], [x1 - r, y0, V], [x1 - r * .29, y0 + r * .29], [x1, y0 + r, V], [x1, y1 - r, V], [x1 - r * .29, y1 - r * .29], [x1 - r, y1, V], [x0 + r, y1, V], [x0 + r * .29, y1 - r * .29], [x0, y1 - r, V], [x0, y0 + r, V], [x0 + r * .29, y0 + r * .29]]);
  if (faceOn) { const dia = (r, v = 0) => path([[bx, -45 - r, v], [bx + r * 1.12, -45, v], [bx, -45 + r, v], [bx - r * 1.12, -45, v]]); solid(dia(19), GOLD, E.sline); fill(path([[bx - 15, -46, V], [bx, -60, V], [bx + 5, -55, V], [bx - 10, -42, V]]), GOLDH); solid(dia(8), E.belt, E.sline, lw * .7); }

  // ---- arms: two sheet mittens
  [-1, 1].forEach(q => { let m = q < 0 ? o.armL : o.armR; if (m === 'up') m = 1; if (m === 'out') m = .5; if (m == null) m = 0; const L = (a, b, u) => a.map((z, i) => lerp(z, b[i], u)), T = Array.isArray(m) ? m : m <= .5 ? L([q * 68, -50], [q * 112, -92], m * 2) : L([q * 112, -92], [q * 124, -142], m * 2 - 1), a = Array.isArray(m) ? .5 : clamp(m * 2), S = [q * 46, -90], M = [lerp(S[0], T[0], .5) + q * 7 * (1 - a), lerp(S[1], T[1], .5) + 8 * a], p = path([S, M, T], 0, 0, false), wd = 25 * s; ink(p, E.sline, wd + 2 * lw); ink(p, E.sheet, wd); });

  // ---- head
  const out = HP(H.out);
  if (kind === 'leaf') leaves(1); if (kind === 'candle') flame(8, headY - 116, .66);
  solid(out, E.out, E.line, lw * 1.1);
  within(out, () => { if (kind !== 'hood') fill(HP(H.inn, sy * 7, 1), grad(headY - 120, headY + 70, o.in1 || E.in1, o.in2 || E.in2)); else fill(path([[-60, 100, V], [-116, 54], [-122, -10], [-100, -80], [-40, -130], [30, -146], [80, -140, V], [20, -120], [-60, -90], [-90, -20], [-80, 60], [-40, 100, V]], headY), E.hi); if (fh > .55) H.hi.forEach(z => fill(HP(z), E.hi)); if (kind === 'ice') { const f = new Path2D(); [[[-88, -52], [-104, -122]], [[-44, -72], [-38, -208]], [[48, -74], [58, -172]], [[90, -50], [104, -132]], [[0, -58], [4, -112]]].forEach(l => f.addPath(path(l.map(z => [...z, V]), headY, 0, false))); ink(f, E.line, lw * .7); } if (kind === 'candle') { fill(path([[60, -140, V], [72, -40], [80, 40], [44, 100, V], [140, 100, V], [140, -140, V]], headY), E.in2);
      const dr = [[-120, -170, V], [-120, 8, V], [-100, 16], [-86, 0], [-84, -46], [-72, -62], [-60, -50], [-56, -34], [-44, -28], [-34, -40], [-32, -72], [-18, -84], [-4, -76], [0, -56], [12, -48], [22, -58], [24, -78], [40, -86], [56, -74], [60, -30], [72, -16], [84, -28], [92, -50], [120, -54, V], [120, -170, V]]; solid(path(dr, headY), '#FFFFFF', '#CDB58A', lw * .6); }
    if (kind === 'hood') { ink(path(H.inn, headY, sy * 14), E.line, 34 * s); ink(path(H.inn, headY, sy * 14), E.hi, 34 * s - 2 * lw); fill(path(H.inn, headY, sy * 14), grad(headY - 80, headY + 80, E.in1, E.in2)); ink(path(H.inn, headY, sy * 14), E.line, lw); ink(path([[112, -104], [92, -98], [66, -104]], headY, 0, false), E.line, lw); }
  });
  if (kind === 'hood') { const w = q => 7 * Math.sin(t * 8 + q + sd), F = path([[-78, -44, V], [-84, -76], [-104 + w(0), -112, V], [-66, -98], [-50, -86, V], [-46, -116], [-22 + w(1), -152, V], [-10, -122], [8, -96, V], [20, -118], [48 + w(2), -138, V], [44, -108], [54, -84, V], [66, -92], [90 + w(3), -100, V], [80, -72], [76, -44, V], [54, -56], [38, -36, V], [22, -54], [2, -30, V], [-18, -54], [-38, -34, V], [-54, -54]], headY, sy * 14); solid(F, E.f2, E.line); within(F, () => { fill(path([[-90, -30, V], [-70, -72], [-50, -52, V], [-22, -112], [8, -58, V], [36, -96], [52, -50, V], [74, -74], [90, -30, V]], headY, sy * 14), E.f1); fill(path([[-90, -50, V], [-60, -62], [-38, -46, V], [-18, -64], [2, -42, V], [22, -64], [38, -48, V], [54, -66], [90, -50, V], [90, 0, V], [-90, 0, V]], headY, sy * 14), E.f3); }); }
  if (kind === 'leaf') leaves(0);
  if (kind === 'water') [[-62, -204, 7], [140, -150, 7], [128, -178, 5]].forEach(([x, y, r]) => { const b = 5 * Math.sin(t * 4 + x); solid(path([[x, y - r * 2 + b, V], [x + r, y + b], [x, y + r + b], [x - r, y + b]], headY), E.out, E.line); });
  if (/fire|ember|wisp/.test(kind) && fh > .7) [[kind === 'wisp' ? 62 : 24, kind === 'wisp' ? -196 : -236, 9], [kind === 'wisp' ? 104 : 104, kind === 'wisp' ? -168 : -204, 6]].forEach(([x, y, r], i) => { const b = 8 * Math.sin(t * 5 + i * 2 + sd); y = -38 + (y + 38) * fh; solid(path([[x + 3, y - r * 2.2 + b, V], [x + r, y - 1 + b], [x, y + r + b], [x - r, y + b]], headY), E.out, E.line, lw * .9); });
  if (kind === 'bolt') [[-134, -150], [136, -160]].forEach(([x, y]) => solid(path([[x + 4, y - 18, V], [x - 9, y + 3, V], [x, y + 2, V], [x - 4, y + 18, V], [x + 10, y - 4, V], [x + 1, y - 3, V]], headY), E.out, E.line, lw * .9));

  // ---- face
  const ey = headY + 14 - open * 20, er = 34 - open * 3;
  [-1, 1].forEach(q => { const a = yaw + q * .455, d = Math.cos(a); if (d < .12) return; const f = Math.min(1, Math.pow(d / .905, .8)), x = Math.sin(a) * 90, rx = er * f, ry = er * Math.max(.09, o.wide ?? 1);
    if (lid > .94) { ink(path([[x - rx, ey + 2], [x - rx * .55, ey + 15], [x, ey + 19], [x + rx * .55, ey + 15], [x + rx, ey + 2]], 0, 0, false), E.ring, 7.5 * s); return; }
    if (o.happy) { const p = path([[x - rx, ey + 10], [x - rx * .6, ey - 14], [x, ey - 22], [x + rx * .6, ey - 14], [x + rx, ey + 10]], 0, 0, false); ink(p, E.ring, 15 * s + 2 * lw); ink(p, E.eye, 13 * s); return; }
    const p = ell(x, ey, rx, ry); solid(p, E.eye, E.ring, 3.6 * s + lw * .55);
    within(p, () => { if (lid) { const y = ey - ry + lid * 2 * ry, tl = q * (o.slant || 0) * 14; fill(path([[x - 60, ey - 60, V], [x + 60, ey - 60, V], [x + 60, y - tl, V], [x - 60, y + tl, V]]), E.lid || E.in2); ink(path([[x - 60, y + tl], [x + 60, y - tl]], 0, 0, false), E.ring, lw * 2.1); } });
  });
  if (o.shades && Math.cos(yaw) > .1) { const X = th => Math.sin(clamp(yaw + th, -1.4, 1.4)) * 100, sho = o.shY || 0, g = (th, y) => [X(th), ey + y + sho]; ink(path([g(-1.3, -30), g(-.86, -32), g(.86, -32), g(1.3, -30)], 0, 0, false), '#120e18', 8 * s); [-1, 1].forEach(q => { const p = path([[...g(q * .03, -36), V], [...g(q * 1.02, -36), V], g(q * .98, 12), g(q * .54, 40), g(q * .12, 20)]); solid(p, '#120e18', '#120e18', lw * .6); ink(path([g(q * .5 - .24, 14), g(q * .5 + .02, -20)], 0, 0, false), '#fff', 5 * s); }); }
  if (open > .04 && faceOn) { const mx = Math.sin(yaw) * 86, my = headY + 58, mw = (15 + open * 11) * (.55 + .45 * Math.cos(yaw)), mh = 5 + open * 19, p = path([[mx - mw, my - mh * .8, V], [mx, my - mh * .98], [mx + mw, my - mh * .8, V], [mx + mw * .82, my + mh * .45], [mx, my + mh], [mx - mw * .82, my + mh * .45]]); solid(p, E.eye, E.ring, 3 * s + lw * .55); }

  // ---- cowl and clasp
  const cowl = path([[-78, -118, V], [-44, -110], [0, -106], [44, -110], [80, -120, V], [70, -100], [86, -82, V], [46, -70], [2, -65], [-44, -70], [-84, -80, V], [-68, -98]]);
  solid(cowl, E.cowl, E.cline, lw * 1.1);
  within(cowl, () => { fill(path([[-90, -76, V], [-40, -80], [10, -76], [96, -96, V], [96, -50, V], [-90, -50, V]]), E.cape); fill(path([[-66, -110, V], [-30, -103], [14, -100], [54, -106, V], [16, -93], [-30, -95]]), E.cowlH); ink(path([[-70, -96], [-24, -84], [26, -84], [74, -100]], 0, 0, false), E.cline, lw * .8); ink(path([[-52, -78], [-26, -76], [2, -72]], 0, 0, false), E.cline, lw * .7); });
  if (faceOn) { const gx = sy * 40, gy = -85; solid(ell(gx, gy, 16, 17), GOLD, E.cline, lw * 1.1); within(ell(gx, gy, 16, 17), () => fill(ell(gx + 4, gy + 5, 16, 17), GOLDD)); fill(ell(gx - .5, gy - .5, 12.5, 13.5), GOLD); solid(ell(gx, gy, 8, 9), E.gem, GOLDD, lw * .5); fill(ell(gx - 3, gy - 3.5, 2.6, 3), '#fff'); }
  return { at, s, headY };

  function leaf(x, y, a, L, W, rib = 1) { const u = (d, w) => [x + Math.sin(a) * d + Math.cos(a) * w, y - Math.cos(a) * d + Math.sin(a) * w], p = path([[...u(0, 0), V], u(L * .3, -W * .8), u(L * .62, -W * .8), [...u(L, 0), V], u(L * .62, W * .8), u(L * .3, W * .8)], headY); solid(p, E.out, E.line, lw * 1.1); within(p, () => fill(path([[...u(0, 0), V], u(L * .4, W * .16), [...u(L, 0), V], u(L * .62, W * 1.2), u(L * .3, W * 1.2)], headY), E.in1)); if (rib) ink(path([u(L * .08, 0), u(L * .72, 0)], headY, 0, false), E.line, lw * .8); }
  function leaves(back) { const w = Math.sin(t * 3 + sd) * .05; if (back) { leaf(-46, -78, -1.0 + w, 86, 25); leaf(52, -78, 1.02 + w, 84, 25); leaf(-6, -84, -.34 + w, 112, 30); leaf(20, -84, .36 + w * 1.4, 128, 32); } else [[-70, -76, 3.5, 46, 18], [68, -78, 2.78, 46, 18], [-36, -94, 3.3, 54, 20], [36, -94, 2.96, 52, 20], [0, -100, 3.14, 58, 21]].forEach(z => leaf(...z)); }
  function flame(x, y, z) { ink(path([[x, y + 14], [x + 2, y - 10]], 0, 0, false), E.line, 7 * s); const m = pts => pts.map(a => [x + a[0] * z, y + a[1] * z, a[2]]), F = EL.fire, wb = 6 * Math.sin(t * 8 + sd), o1 = m([[0, -4], [-34, -26], [-42, -62], [-24, -98], [-16, -130], [14 + wb, -172, V], [22, -134], [42, -92], [44, -56], [32, -22]]); solid(path(o1), F.out, F.line, lw * 1.1); within(path(o1), () => { fill(path(m([[0, -4], [-24, -24], [-28, -52], [-10, -84], [2 + wb * .5, -112, V], [16, -82], [30, -52], [24, -20]])), grad(y - 70, y, F.in1, F.in2)); fill(path(m([[0, -8], [-12, -24], [-8, -44], [2, -60, V], [12, -42], [12, -22]])), F.hi); }); }
}
