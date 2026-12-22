// Six kinds of simulation, one after another. Copy to film.js.
import { shape, country, symbol } from './kit/outlines.js';
import { orbit, seenFrom, fn } from './kit/motions.js';

const italy = country('ITA');
export default {
  title: 'Six lines you can hear',
  gap: 3,
  items: [
    shape('reuleaux', {
      title: 'Reuleaux triangle', given: ['not a circle, but the same', 'width in every direction'],
      answer: 'Once around is π × its width',
      proof: [['perimeter for width 1', shape('reuleaux').size.length, Math.PI, 1e-4]],
    }),
    country('ITA', {
      title: 'The border of Italy', given: ['mainland outline', 'islands shown dim'], answer: 'Italy covers about 302,000 km²', lap: 5.2,
      source: 'Istat, Italy in figures: territorial area 302,071 km2', proof: [['area measured from this outline, km2', italy.geo.km2, 302071, .01]],
    }),
    symbol('π', { title: 'The symbol π', given: ['a Greek letter p'], answer: 'First used for 3.14159… in 1706', source: 'William Jones, Synopsis Palmariorum Matheseos, 1706, p. 243 (Pi: A Source Book)', proof: [['π', 3.14159, Math.PI, 1e-6]] }),
    orbit('mercury', { sweep: 8, title: 'Mercury around the Sun', given: ['1 second here = 19.1 days', 'every slice takes 11 days'], source: 'orbit: JPL mean elements; year: NASA planetary fact sheet, 87.969 days', proof: [['one slice of eight, days', 87.969 / 8, 11, 1e-2], ['days in one second', 87.969 / 4.6, 19.1, 2e-3]] }),
    seenFrom('venus', 'earth', { years: 8, answer: 'Eight years draw five loops', source: 'positions: JPL mean elements', proof: [['closest meetings in 8 years', seenFrom('venus', 'earth', { years: 8 }).closest.length, 5, 0], ['one of them is the Venus transit of 8 June 2004', seenFrom('venus', 'earth', { years: 8 }).closest[2], 2004.436, 1e-5]] }),
    fn(x => x ? Math.sin(x) / x : 1, { from: -20, to: 20, title: 'sin x ÷ x', given: ['0 ÷ 0 in the middle'], answer: 'Yet at 0 it closes in on exactly 1', proof: [['sin x ÷ x just beside 0', Math.sin(1e-4) / 1e-4, 1, 1e-6]] }),
  ],
};
