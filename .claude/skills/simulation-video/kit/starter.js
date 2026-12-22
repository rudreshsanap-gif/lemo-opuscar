// The film: one item after another. Run "node kit/sim.mjs check" after every change.
import { shape, country, symbol } from './kit/outlines.js';
import { orbit, fn, track, motion, solve } from './kit/motions.js';

export default {
  title: 'My simulation film',
  gap: 3,                                   // seconds between two items
  items: [
    shape('reuleaux', {
      title: 'Reuleaux triangle', given: ['not a circle', 'the same width every way'],
      answer: 'Once around is still π × its width',
      proof: [['perimeter for width 1', shape('reuleaux').size.length, Math.PI, 1e-4]],
    }),
  ],
};
