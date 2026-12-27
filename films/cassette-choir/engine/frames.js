// Style frames, as states of the scene
import { INK, LW, PAL, spline, lerp, TAU } from './pen.js';
import { frog, CAST } from './frog.js';
import { M, barZ, keyTop } from './machine.js';
import { ribbon, curl, loop, pencil, ticks } from './props.js';
export const song = () => ({ // 1. the song: Skip has just hit PLAY
  machine: { press: { play: 1 }, sag: .5, reel: .4, progress: .28, level: .75, count: 42 },
  choir: {
    pip: { yaw: .1, k: 1.2, mouth: { w: .36, open: .8, smile: 0 }, sac: .3, eye: { lookY: .6, lookX: .2 }, armL: [-1.25, 1.2], armR: [1.2, 1.25] },
    moss: { yaw: -.12, k: 1.02, lean: -.1, rot: -.06, mouth: { w: .72, open: .8, smile: .5 }, sac: .12, eye: { happy: 1 }, armL: [-.5, .42], armR: [.45, .42] },
    dewey: { yaw: -.32, k: 1.1, lean: -.1, hatLift: .34, hatTilt: -.2, mouth: { w: .46, open: 1, smile: .05 }, sac: .42, eye: { lookY: .5, lookX: -.4 }, armL: [-1.35, .95] },
    bo: { yaw: -.3, k: .94, mouth: { w: .8, open: 0, smile: .35 }, sac: 1, eye: { open: .6, lookX: -.3 } },
  },
  skip: { key: 1, keyName: 'play', dz: 1.7, yaw: .62, pitch: .5, k: 1.1, rot: -.1, tail: [-1.15, .35], footY: -.08, mouth: { w: .72, open: .7, smile: .8 }, eye: { lookX: .5, lookY: .7 }, armL: [-1.15, 1.35], armR: [1.2, 1.35] },
});
export const fast = () => { // 2. fast-forward: tall, thin, shaking
  const F = { k: 1.62, wx: .74, mouth: { w: .24, open: .5, smile: 0 }, eye: { wide: 1.06, pupil: .5 } }, sag = -.22;
  const choir = { pip: { ...F, k: 1.8, yaw: .1, hatLift: .3, armL: [-.95, 1.5], armR: [.95, 1.5] }, moss: { ...F, yaw: -.15, hatLift: .3, hatTilt: .16, mouth: { w: .5, open: .28, smile: 0 }, armL: [-1.0, 1.0], armR: [1.0, 1.0] }, dewey: { ...F, k: 1.74, yaw: .12, hatLift: .75, hatTilt: .3, armL: [-1.05, 1.35], armR: [1.05, 1.35] }, bo: { ...F, k: 1.42, wx: .8, yaw: -.25, sac: .3, mouth: { w: .3, open: .34, smile: 0 }, eye: { wide: 1.04, pupil: .55, open: 1.01 } } };
  const ghost = {}; ['pip', 'moss', 'dewey', 'bo'].forEach(n => { ghost[n] = (W, X, Y) => { [[-17, 5], [17, -5]].forEach(([dx, dy]) => { W.c.save(); W.c.globalAlpha = .3; frog(W.c, n, { x: X + dx, y: Y - 12 + dy, ...choir[n] }); W.c.restore(); }); }; });
  return { machine: { press: { ff: 1, play: 1 }, sag, spin: 1, progress: .55, level: 1, count: 188 }, choir, under: ghost,
    skip: { key: 3, keyName: 'ff', yaw: .55, pitch: .75, k: .88, rot: -.04, tail: [-1.25, .3], eye: { wide: 1.08, pupil: .85, lookX: .35, lookY: .8 }, mouth: { w: .62, open: .9, smile: .7 }, armL: [-.98, .98], armR: [.99, .98] },
    behind: (W) => { const c = W.c; c.strokeStyle = PAL.white; c.lineCap = 'round'; [[-.55, 3.4, 130, 7], [2.35, 4.7, 80, 7], [5.1, 5.6, 90, 7], [8.15, 4.6, 120, 7], [11.75, 3.9, 150, 7]].forEach(([x, dz, l, w]) => { const [X, Y] = W.p(x, M.by, barZ(x, 0) + dz); c.lineWidth = w * .8; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y - l); c.stroke(); }); } };
};
export const jam = () => { // 3. the tape bursts out; Skip winds it back with a pencil
  const sag = .7, hub = W => W.p(7.09, 3.75, 2.2);
  return { machine: { press: {}, sag, reel: .9, progress: .8, level: 0, count: 311, glass: false },
    choir: {
      pip: { yaw: .25, k: 1.12, rot: Math.PI - .16, py: 34, pivot: 0, hatLift: 0, eye: { pupil: .6, lookY: .3 }, mouth: { w: .5, open: 0, smile: -.7 }, armL: [-.95, 1.25], armR: [.9, 1.35] },
      moss: { yaw: .3, k: 1, hatTilt: .3, hatLift: .02, eye: { lookX: .5, lookY: -.7, pupil: .8 }, mouth: { w: .5, open: 0, smile: -.5 }, armL: [-.3, .5], armR: [.4, .5] },
      dewey: { yaw: -.1, k: 1.12, wx: .84, hatTilt: -.35, hatLift: .05, eye: { pupil: .55, wide: 1.1 }, mouth: { w: .3, open: .25, smile: -.3 }, armL: [-.3, .3], armR: [.3, .3] },
      bo: { yaw: -.35, k: .92, eye: { open: .5, brow: -1, lookX: -.6, lookY: -.4 }, mouth: { w: .7, open: 0, smile: -.7 }, sac: .5 },
    },
    behind: W => { const q = (x, y, z) => W.p(x, y, z); ribbon(W.c, curl([q(.9, 0, 5.6), q(4.6, 0, 5.2), q(8.8, 0, 4.7), q(11.1, -1.0, 5.2)], 5, 46, 1)); },
    under: { moss: (W, X, Y, f) => { loop(W.c, f, .62, 1.05, .16, .1, false); loop(W.c, f, .34, 1.08, .16, -.12, false); }, dewey: (W, X, Y, f) => { [[.74, 1.0, .13, -.1], [.52, 1.05, .14, .06], [.3, 1.05, .14, -.05]].forEach(a => loop(W.c, f, ...a, false)); }, bo: (W, X, Y, f) => { loop(W.c, f, .34, 1.07, .2, .06, false); } },
    wrap: { moss: (W, f) => { loop(W.c, f, .62, 1.05, .16, .1, true); loop(W.c, f, .34, 1.08, .16, -.12, true); }, dewey: (W, f) => { [[.74, 1.0, .13, -.1], [.52, 1.05, .14, .06], [.3, 1.05, .14, -.05]].forEach(a => loop(W.c, f, ...a, true)); }, bo: (W, f) => { loop(W.c, f, .34, 1.07, .2, .06, true); } },
    mid: (W, f) => { const c = W.c, q = (x, y, z) => W.p(x, y, z), [hx, hy] = hub(W), [gx, gy] = q(9.31, 3.75, 2.2);
      ribbon(c, curl([[gx, gy], [gx + 60, gy - 90], [gx + 170, gy - 40], [gx + 215, gy + 90], [gx + 170, gy + 250], [gx + 60, gy + 420]], 4.6, u => 66 - 22 * u, 2.6));
      ribbon(c, curl([[hx, hy], [hx - 60, hy + 70], [hx - 190, hy + 60], [hx - 330, hy + 10], [hx - 440, hy + 60], [hx - 470, hy + 240], [hx - 390, hy + 440], [hx - 250, hy + 500]], 6.4, u => 70 - 26 * u, .4));
      pencil(c, hx, hy + 6, 340, .13, 32);
    },
    skip: { at: [5.05, 4.75, 2.3], yaw: .62, pitch: -.05, k: .97, rot: .13, tail: [-1.2, .3], eye: { lookX: .5, lookY: .1, open: .8, brow: 1 }, mouth: { w: .5, open: .24, smile: .1 }, armL: [1.36, .62], armR: [1.5, 1.05] },
  };
};
export const song2 = kind => () => ({ kind, seat: { pip: 1.35, moss: 3.95, dewey: 6.35, bo: 9.55 }, // the song with one of the simple-shape crews
  machine: { press: { play: 1 }, sag: .5, reel: .4, progress: .28, level: .75, count: 42, brand: { bird: 'CHIRP', bun: 'STEAMY', penguin: 'WADDLE' }[kind] },
  choir: {
    pip: { yaw: .15, k: 1.12, mouth: { w: .34, open: .9, smile: .1 }, eye: { lookY: .5, lookX: .1 }, armL: 'up', armR: 'up' },
    moss: { yaw: -.12, k: 1.02, rot: -.07, mouth: { w: .5, open: .85, smile: .6 }, eye: { happy: 1 }, armL: 'cheek', armR: 'cheek' },
    dewey: { yaw: -.3, k: 1.12, rot: .05, mouth: { w: .34, open: 1, smile: 0 }, eye: { lookY: .5, lookX: -.3 }, armL: 'up' },
    bo: { yaw: -.32, k: .95, mouth: { w: .42, open: .3, smile: .2 }, eye: { lookX: -.3 } },
  },
  skip: { key: 1, keyName: 'play', dz: 1.5, yaw: .55, pitch: .35, k: 1.1, rot: -.1, tail: [-1, .35], mouth: { w: .5, open: .75, smile: .7 }, eye: { lookX: .4, lookY: .5 }, armL: 'up', armR: 'up' },
});
export const song3 = hero => () => ({ hero, seat: { pip: 1.15, moss: 3.85, dewey: 6.55, bo: 9.55 }, // the song with one repeated character
  machine: { press: { play: 1 }, sag: .4, reel: .4, progress: .28, level: .75, count: 42, brand: { sheep: 'BAAA', duck: 'QUACK', panda: 'BAMBOO', cat: 'MEOW', ghost: 'BOO', devil: 'HOWL' }[hero] },
  choir: {
    pip: { yaw: .1, k: 1.2, open: 1, wide: 1.05, armL: 'up' },
    moss: { yaw: -.25, k: 1.0 },
    dewey: { yaw: -.3, k: 1.06, open: .8, shades: true, rot: -.05 },
    bo: { yaw: -.42, k: .92, lid: hero === 'devil' ? .12 : .45, open: hero === 'duck' ? 0 : .25 },
  },
  skip: { key: 1, keyName: 'play', dz: 1.4, yaw: .5, k: 1.14, rot: -.08, open: .8, wide: 1.06, lookU: .6, look: .4, armL: 'up', armR: 'up' },
});
export const song4 = spirit => () => ({ spirit, t: 1, seat: { pip: .92, moss: 3.8, dewey: 6.6, bo: 9.75 }, // the song with the caped ghosts
  machine: { press: { play: 1 }, sag: .4, reel: .4, progress: .28, level: .75, count: 42, brand: { elements: 'SPIRIT', wisp: 'BOO', hood: 'SPOOKY', candle: 'WICK' }[spirit] },
  choir: {
    pip: { yaw: .1, k: 1.08, open: 1, armL: 'up', armR: 'up' },
    moss: { yaw: -.22, k: 1, happy: 1, open: .75 },
    dewey: { yaw: -.3, k: 1.08, open: .8, shades: true, rot: -.05, armL: 'out' },
    bo: { yaw: -.42, k: .92, lid: .46, open: .2 },
  },
  skip: { key: 1, keyName: 'play', dz: 1.4, yaw: .42, k: 1.06, rot: -.07, open: .9, flare: 1, sway: -.3, armL: 'up', armR: 'up' },
});
export const FRAMES = [song, fast, jam, song2('bird'), song2('bun'), song2('penguin'), song2('frog'), ...['sheep', 'duck', 'panda', 'cat', 'ghost', 'devil'].map(song3), ...['elements', 'wisp', 'hood', 'candle'].map(song4)];
