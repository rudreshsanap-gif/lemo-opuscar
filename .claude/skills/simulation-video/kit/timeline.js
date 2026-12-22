// When everything happens, and where the one light is. Picture, sound and checks all read this file, so they cannot drift apart.
export const W = 1920, H = 1080, CY = 560, HALF = 260, LX = 110, TAU = Math.PI * 2;      // CY +- HALF: the band in which height becomes colour and pitch
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u, seg = (t, a, b) => clamp((t - a) / (b - a)), ss = u => u * u * (3 - 2 * u), eo = u => 1 - (1 - u) ** 3;
const smoother = u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };
export const pitch = y => 370 * 2 ** (1.7 * clamp((CY - y) / HALF, -1.2, 1.2));           // equal steps in height = equal musical steps, about 3.4 octaves over the band
export const LEAD = 1.6, END = 1.5;                                                        // seconds of rest before the first motion, and the last fade

export function timeline(film) {
  const TR = film.gap ?? 3, GL = Math.min(2.1, TR * .7); let t0 = .1 + LEAD;               // TR: from the end of one motion to the start of the next; GL: the part of it in which the light glides over
  const items = film.items.map((raw, i) => {
    const it = { pen: 1290, run: 10, axis: [CY], given: [], ...raw }; it.id ??= `${i + 1}-${it.type || 'item'}`; it.v ??= it.dist ? 0 : (it.pen - LX) / (it.run + .15); it.dist ??= t => it.v * t;
    if (typeof it.ox !== 'function') { const x = it.ox ?? 1580; it.ox = () => x; } it.at ??= it.run * .5; it.t0 = t0; t0 += it.run + TR; return it;
  });
  const DUR = Math.round((t0 - TR + END + .15) * 60) / 60;
  // which item is on, which one is leaving, how far into the gap we are
  const now = T => { let i = 0; while (i < items.length - 1 && T >= items[i].t0 + items[i].run) i++; const it = items[i], old = i && T < it.t0 ? items[i - 1] : null; return { i, it, old, u: old ? T - old.t0 - old.run : TR }; };
  // the light (x, y) and its pen (px, same y). It leaves a moving object and lands on the next one; it never jumps and never goes out
  const light = T => { const { it, old, u } = now(T), at = (o, t) => { const x = o.ox(t); return { x, y: o.y(t), px: o.penIsObject ? x : o.pen }; }, b = at(it, T - it.t0); if (!old) return b; const a = at(old, T - old.t0), e = smoother(u / GL); return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), px: lerp(a.px, b.px, e) }; };
  return { items, DUR, TR, GL, now, light };
}
