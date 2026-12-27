// Puts the machine and the cast together for one state of the film.
import { World, PAL } from './pen.js';
import { frog, CAST } from './frog.js';
import { machine, shadows, groundBlob, barZ, keyTop, M } from './machine.js';
export const SEAT = { pip: .85, moss: 3.65, dewey: 6.5, bo: 9.9 };
export const ORDER = ['pip', 'moss', 'dewey', 'bo'];
export const makeWorld = (c, w = 1080, h = 1920) => new World(c, 456, 962, 54);
export function scene(c, S, w = 1080, h = 1920) {
  c.fillStyle = PAL.bg; c.fillRect(0, 0, w, h);
  const W = makeWorld(c), st = S.machine || {}, sag = st.sag ?? .25;
  shadows(W, { sag });
  ORDER.forEach(n => { const f = S.choir[n]; if (f) groundBlob(W, SEAT[n] + (f.dx || 0), M.by, barZ(SEAT[n], sag) + (f.dz || 0), CAST[n].R, f.k || 1); });
  S.behind && S.behind(W);
  machine(W, { ...st, sag });
  const out = {};
  ORDER.forEach(n => { const f = S.choir[n]; if (!f) return; const x = SEAT[n] + (f.dx || 0), [X, Y] = W.p(x, M.by, barZ(x, sag) + (f.dz || 0)); S.under && S.under[n] && S.under[n](W, X, Y, frog(c, n, { x: X + (f.px || 0), y: Y - 12 + (f.py || 0), ...f, dry: 1 })); out[n] = frog(c, n, { x: X + (f.px || 0), y: Y - 12 + (f.py || 0), ...f }); S.wrap && S.wrap[n] && S.wrap[n](W, out[n], CAST[n].R); });
  S.mid && S.mid(W, out);
  if (S.skip && !S.skip.off) { const f = S.skip, [kx, ky, kz] = f.at || keyTop(f.key ?? 1, st.press?.[f.keyName] ?? 0), [X, Y] = W.p(kx, ky, kz + (f.dz || 0)); if (f.contact !== false) { c.fillStyle = 'rgba(70,38,20,.28)'; c.beginPath(); const [gx, gy] = W.p(kx + .1, ky - .15, kz); c.ellipse(gx + 12, gy, 84, 34, .1, 0, 7); c.fill(); } out.skip = frog(c, 'skip', { x: X, y: Y + 6, ...f }); }
  S.over && S.over(W, out);
  return out;
}
