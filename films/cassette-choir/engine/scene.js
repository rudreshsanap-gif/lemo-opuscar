// Puts the machine and the cast together for one state of the film.
import { World, PAL, theme } from './pen.js';
import { frog, CAST } from './frog.js';
import { critter, sizeOf } from './crew.js';
import { hero, HERO } from './hero.js';
import { spirit } from './spirit.js';
export const SR = { skip: 90, pip: 72, moss: 82, dewey: 84, bo: 100 }; // caped ghosts
export const TEAM = { elements: { skip: 'fire', pip: 'bolt', moss: 'leaf', dewey: 'water', bo: 'ice' } };
export const SPIRIT_BG = { elements: ['#B9A0FF', '#947BDC'], wisp: ['#FF8FB4', '#D96A92'], hood: ['#FFC42E', '#DE9A10'], candle: ['#5B7CFA', '#3F5CD0'] };
export const HR = { skip: 88, pip: 72, moss: 80, dewey: 80, bo: 98 };
import { machine, shadows, groundBlob, barZ, keyTop, M } from './machine.js';
export const SEAT = { pip: .85, moss: 3.65, dewey: 6.5, bo: 9.9 };
export const ORDER = ['pip', 'moss', 'dewey', 'bo'];
export const makeWorld = (c, w = 1080, h = 1920) => new World(c, 456, 962, 54);
export function scene(c, S, w = 1080, h = 1920) {
  if (S.spirit) theme(...(S.bg || SPIRIT_BG[S.spirit]));
  if (S.hero) theme(HERO[S.hero].bg, HERO[S.hero].sh);
  c.fillStyle = PAL.bg; c.fillRect(-w, -h, w * 3, h * 3);
  const D = S.spirit ? (c, n, o) => spirit(c, TEAM[S.spirit]?.[n] || S.spirit, { R: SR[n], t: S.t || 0, seed: n.charCodeAt(0), ...o }) : S.hero ? (c, n, o) => hero(c, S.hero, { R: HR[n], ...o }) : S.kind ? (c, n, o) => critter(c, S.kind, n, o) : frog, RR = n => S.spirit ? SR[n] : S.hero ? HR[n] : S.kind ? sizeOf(S.kind, n).R : CAST[n].R, SEATS = S.seat || SEAT;
  S.back && S.back(c);
  const W = makeWorld(c), st = S.machine || {}, sag = st.sag ?? .25;
  shadows(W, { sag });
  ORDER.forEach(n => { const f = S.choir[n]; if (f) groundBlob(W, SEATS[n] + (f.dx || 0), M.by, barZ(SEATS[n], sag) + (f.dz || 0), RR(n), f.k || 1); });
  S.behind && S.behind(W);
  machine(W, { ...st, sag });
  const out = {};
  ORDER.forEach(n => { const f = S.choir[n]; if (!f) return; const x = SEATS[n] + (f.dx || 0), [X, Y] = W.p(x, M.by, barZ(x, sag) + (f.dz || 0)); S.under && S.under[n] && S.under[n](W, X, Y, D(c, n, { x: X + (f.px || 0), y: Y - 12 + (f.py || 0), ...f, dry: 1 })); out[n] = D(c, n, { x: X + (f.px || 0), y: Y - 12 + (f.py || 0), ...f }); S.wrap && S.wrap[n] && S.wrap[n](W, out[n], RR(n)); });
  S.mid && S.mid(W, out);
  if (S.skip && !S.skip.off) { const f = S.skip, [kx, ky, kz] = f.at || keyTop(f.key ?? 1, st.press?.[f.keyName] ?? 0), [X, Y] = f.X !== undefined ? [f.X, f.Y] : W.p(kx, ky, kz + (f.dz || 0)); S.preSkip && S.preSkip(W, out); if (f.contact !== false) { c.fillStyle = S.hero || S.spirit ? 'rgba(0,0,0,.3)' : 'rgba(70,38,20,.28)'; c.beginPath(); const [gx, gy] = f.X !== undefined ? [X + 6, Y - 5] : W.p(kx + .1, ky - .15, kz); const gs = f.cs ?? 1; c.ellipse(gx + 12, gy, 84 * gs, 34 * gs, .1, 0, 7); c.fill(); } out.skip = D(c, 'skip', { x: X, y: Y + 6, ...f }); }
  S.over && S.over(W, out);
  return out;
}
