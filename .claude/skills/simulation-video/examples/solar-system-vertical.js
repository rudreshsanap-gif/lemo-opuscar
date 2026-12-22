// The solar system in 9:16 (1080x1920). Copy it over film.js in a new folder.
import { vertical } from './kit/timeline.js';
import { orbit, seenFrom, planetAt, crossing, PLANETS } from './kit/motions.js';
vertical();

const JPL = 'orbits: JPL mean elements', FACT = 'length of the year: NASA planetary fact sheet';
// Pluto and Neptune: when is Pluto the one closer to the Sun?
const r = (p, y) => Math.hypot(...planetAt(p, (y - 2000) * 365.25)), nearer = y => r('neptune', y) - r('pluto', y);
const from = crossing(t => nearer(1960 + 10 * t), 0, 3, true) * 10 + 1960, to = crossing(t => nearer(1989 + 10 * t), 0, 3) * 10 + 1989;
const pluto = orbit('pluto', { others: ['neptune'] }), drawPluto = pluto.draw;
const arc = Array.from({ length: 41 }, (_, i) => { const b = pluto.body, M = ((from + (to - from) * i / 40) - (from + to) / 2) * 365.25 / b.days * Math.PI * 2; let E = M; for (let j = 0; j < 30; j++) E -= (E - b.e * Math.sin(E) - M) / (1 - b.e * Math.cos(E)); return pluto.toScreen([-b.au * Math.sqrt(1 - b.e ** 2) * Math.sin(E), b.au * (Math.cos(E) - b.e)]); });
const venus = seenFrom('venus', 'earth', { years: 8 }), jupiter = seenFrom('jupiter', 'earth', { years: 12 });

export default {
  title: 'Solar system you can hear',
  gap: 3,
  items: [
    orbit('mars', { others: ['earth', 'venus', 'mercury'], title: 'The inner planets', given: ['the light is Mars', '1 second here = 149 days'],
      answer: 'Mars needs 687 days, Earth 365', source: [JPL, FACT + ': 686.98 and 365.26 days'], proof: [['days in one second', 686.98 / 4.6, 149, 3e-3]] }),
    orbit('mercury', { sweep: 8, title: 'Mercury, the fastest', given: ['1 second here = 19.1 days', 'every slice takes 11 days'],
      answer: 'Once around the Sun in 88 days', source: [JPL, FACT + ': 87.969 days'], proof: [['one slice of eight, days', 87.969 / 8, 11, 1e-2], ['days in one second', 87.969 / 4.6, 19.1, 2e-3]] }),
    seenFrom('venus', 'earth', { years: 8, title: 'Venus seen from Earth', answer: 'Eight years draw five loops', source: JPL,
      proof: [['closest meetings in 8 years', venus.closest.length, 5, 0], ['one is the Venus transit of 8 June 2004', venus.closest[2], 2004.436, 1e-5]] }),
    { ...pluto, title: 'Pluto and Neptune', given: ['the light is Pluto', 'white: closer than Neptune'], answer: 'Closer to the Sun for 20 years', source: [JPL, 'NASA StarChild: Pluto was closer than Neptune from 7 Feb 1979 to 11 Feb 1999'],
      proof: [...pluto.proof, ['Pluto gets closer in the year', from, 1979.1, 3e-4], ['Neptune is closer again in the year', to, 1999.1, 3e-4], ['years between the two', to - from, 20, 1e-2]],
      draw(K) { drawPluto(K); K.path(arc, '#fff', 7, .85 * K.show(2.4)); } },
    seenFrom('jupiter', 'earth', { years: 12, title: 'Jupiter seen from Earth', answer: 'Twelve years draw eleven curls', source: JPL, proof: [['closest meetings in 12 years', jupiter.closest.length, 11, 0], ['years between two of them (398.9 days)', (jupiter.closest[10] - jupiter.closest[0]) / 10, 398.9 / 365.25, 2e-3]] }),
    orbit({ name: 'Halley’s Comet', au: 17.737, e: .96658 }, { given: ['1 second here = 16 years', 'last near the Sun: 1986'], answer: 'Next near the Sun: July 2061',
      source: ['Wikipedia, Halley’s Comet: a 17.737 au, e 0.96658, perihelion 9 Feb 1986 and 28 July 2061', 'NASA: period between 74.4 and 79.3 years'], proof: [['years in one second', 74.7 / 4.6, 16, 2e-2]] }),
  ],
};
