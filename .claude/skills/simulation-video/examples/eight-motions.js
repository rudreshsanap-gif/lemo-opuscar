// The eight ready physics motions in one film (about 1 min 45 s). Copy to film.js.
import { motion } from './kit/motions.js';
export default { title: 'Eight motions you can hear', gap: 3, items: ['spring', 'pendulum', 'ball', 'wheel', 'resonance', 'coupled', 'fourier', 'doublePendulum'].map(n => motion(n)) };
