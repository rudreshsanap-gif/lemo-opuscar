// An item that is not in the kit: a crank turning a piston. It shows every part of a custom item. Copy to film.js.
import { gentle } from './kit/motions.js'; import { V } from './kit/timeline.js';                    // V: true when the film is made in 9:16
const TAU = Math.PI * 2, r = 1, rod = 2.5, T = 2.6, k = V ? 150 : 110, cx = V ? 850 : 1580, base = V ? 270 : 835;                 // crank 1, rod 2.5 cranks long, one turn in 2.6 s; k: pixels per crank length
const a = t => TAU / T * gentle(t), up = q => r * Math.cos(q) + Math.sqrt(rod ** 2 - (r * Math.sin(q)) ** 2), place = (across, along) => V ? [base + along, cx + across] : [cx + across, base - along], px = q => place(k * Math.sin(q), k * Math.cos(q));      // place: upright in 16:9, lying on its side in 9:16
const light = t => place(0, k * up(a(t)));                                                         // where the piston, and so the light, is on screen
let best = 0, at = 0; for (let q = 0; q < Math.PI; q += 1e-5) { const v = up(q) - up(q + 1e-5); if (v > best) { best = v; at = q; } }        // where the piston is fastest
const deg = at * 360 / TAU, exact = (() => { let lo = 1, hi = 1.57; for (let i = 0; i < 60; i++) { const q = (lo + hi) / 2, s = Math.sqrt(rod ** 2 - Math.sin(q) ** 2), acc = Math.cos(q) + Math.cos(2 * q) / s + (Math.sin(2 * q) / 2) ** 2 / s ** 3; acc > 0 ? lo = q : hi = q; } return lo * 360 / TAU; })();
const crank = {
  id: 'crank', title: 'Crank and piston', given: ['the rod is 2.5 cranks long', 'the crank turns evenly'], answer: `Fastest at ${deg.toFixed(0)}°, not at 90°`, at: 4.2, run: 10, axis: [V ? base + k * rod : base - k * rod], vertical: true,
  ox: t => light(t)[0], y: t => light(t)[1],                                                       // where the light is over time
  draw(K) { const p = px(a(K.s)), o = place(0, 0), w = V ? 45 : 60, h = V ? 60 : 45, { x, y } = K; K.ring(...o, k, K.INK, 2, .3); K.ring(...o, 8); K.path([o, p], K.INK, 5, .9); K.path([p, [x, y]], K.INK, 3, .8); K.ring(...p, 9); K.path([[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h], [x - w, y - h]], K.color, 4); },
  marks(K) { for (let i = 0; i < 4; i++) { const t = (i + at / TAU) * T + .5; if (t < 10) K.moment(t, deg.toFixed(0) + '°'); } },
  proof: [['angle of highest piston speed: searched against solved', deg, exact, 1e-4]],
};
export default { title: 'Crank and piston', items: [crank] };
