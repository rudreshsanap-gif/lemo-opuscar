// When everything happens, and where the one light is. Picture, sound and checks all read this file, so they cannot drift apart.
export const TAU = Math.PI * 2;
// 16:9: the object stands on the right, the paper flows left, height is the pitch. MID +- HALF: the band in which height becomes colour and pitch
export let V = false, W = 1920, H = 1080, CY = 560, MID = 560, HALF = 260, LX = 110, PEN = 1290, FAR = 110;
// 9:16, for phones: "--vertical" on any command switches to it before film.js is read. The object stands on top, the paper flows down, and left to right is the pitch, right is high, like a piano
export function vertical() { V = true; W = 1080; H = 1920; CY = 850; MID = 540; HALF = 354; LX = 64; PEN = 1235; FAR = 1870; }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u, seg = (t, a, b) => clamp((t - a) / (b - a)), ss = u => u * u * (3 - 2 * u), eo = u => 1 - (1 - u) ** 3;
const smoother = u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };
export const level = p => V ? (p.x - MID) / HALF : (MID - p.y) / HALF;                      // where the light is in the band, -1 low to 1 high
export const pitch = v => 370 * 2 ** (1.7 * clamp(v, -1.2, 1.2));                          // equal steps on screen = equal musical steps, about 3.4 octaves over the band
export const LEAD = 1.6, END = 1.5;                                                        // seconds of rest before the first motion, and the last fade

export function timeline(film) {
  const TR = film.gap ?? 3, GL = Math.min(2.1, TR * .7); let t0 = .1 + LEAD;               // TR: from the end of one motion to the start of the next; GL: the part of it in which the light glides over
  const items = film.items.map((raw, i) => {
    const it = { pen: PEN, run: 10, axis: [MID], given: [], ...raw }; it.id ??= `${i + 1}-${it.type || 'item'}`; it.v ??= it.dist ? 0 : Math.abs(it.pen - FAR) / (it.run + .15); it.dist ??= t => it.v * t;
    if (typeof it.ox !== 'function') { const x = it.ox ?? (V ? MID : 1580); it.ox = () => x; } if (typeof it.y !== 'function') { const y = it.y ?? CY; it.y = () => y; } it.at ??= it.run * .5; it.t0 = t0; t0 += it.run + TR; return it;
  });
  const DUR = Math.round((t0 - TR + END + .15) * 60) / 60;
  // which item is on, which one is leaving, how far into the gap we are
  const now = T => { let i = 0; while (i < items.length - 1 && T >= items[i].t0 + items[i].run) i++; const it = items[i], old = i && T < it.t0 ? items[i - 1] : null; return { i, it, old, u: old ? T - old.t0 - old.run : TR }; };
  // the light (x, y) and its pen (px, py), always level with it (9:16: straight below it). It leaves a moving object and lands on the next one; it never jumps and never goes out
  const light = T => { const { it, old, u } = now(T), at = (o, t) => { const x = o.ox(t), y = o.y(t); return V ? { x, y, px: x, py: o.penIsObject ? y : o.pen } : { x, y, px: o.penIsObject ? x : o.pen, py: y }; }, b = at(it, T - it.t0); if (!old) return b; const a = at(old, T - old.t0), e = smoother(u / GL); return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), px: lerp(a.px, b.px, e), py: lerp(a.py, b.py, e) }; };
  return { items, DUR, TR, GL, now, light };
}
