// The one timeline: tape speed, song notes, key presses, colours and sound events. Picture and sound both read it.
export const DUR = 36, HZ = 480; // 120 BPM: one beat = 0.5 s, one bar = 2 s

// ---- tape speed v(t) -> tape position p(t), in song seconds. The choir and the music are both read at p.
const seg = (kn, t) => { if (t <= kn[0][0]) return kn[0][1]; for (let i = 1; i < kn.length; i++) if (t <= kn[i][0]) { const [a, x] = kn[i - 1], [b, y] = kn[i]; return b === a ? y : x + (y - x) * (t - a) / (b - a); } return kn[kn.length - 1][1]; };
const build = rw => { const kn = [[.5, 0], [1, 1], [7.97, 1], [8.03, 2], [10.97, 2], [11.25, .95], [12.2, .6], [13.4, .34], [13.97, .27], [14.06, -.6], [14.35, -rw], [15.94, -rw], [16, 0], [20, 0], [20.03, 1], [20.24, 1], [20.27, 2.4], [20.49, 2.4], [20.52, -2.4], [20.74, -2.4], [20.77, 1.6], [21, 1.6], [21.5, 0]];
  const N = Math.round(DUR * HZ), P = new Float64Array(N + 1); let p = -1.25; P[0] = p; for (let i = 1; i <= N; i++) { const t = (i - .5) / HZ; if (t < 26) p += seg(kn, t) / HZ; else { const v = t < 34 ? 1 : Math.max(0, 1 - (t - 34) / .16); if (t < 26 + 1 / HZ) p = 20; p += v / HZ; } P[i] = p; } return P; };
let lo = 1, hi = 6; for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2, P = build(m); P[16 * HZ] > 8.25 ? lo = m : hi = m; } // the rewind stops exactly on the loud chord
export const P = build((lo + hi) / 2);
export const tape = t => { const x = Math.max(0, Math.min(DUR, t)) * HZ, i = Math.min(P.length - 2, Math.floor(x)); return Math.abs(P[i + 1] - P[i]) > 1 ? P[i] : P[i] + (P[i + 1] - P[i]) * (x - i); };

// ---- the song, in beats from p = 0: [beat, length, midi, syllable, loudness]
const at = (b0, l) => l.map(n => [n[0] + b0, ...n.slice(1)]);
const MEL = [[0, .5, 69, 'woo', .8], [.5, .5, 72, 'oo', .8], [1, 1, 76, 'woo', 1], [2, .5, 74, 'oo', .8], [2.5, .5, 72, 'oo', .8], [3, .9, 71, 'woo', .9], [4, .5, 69, 'woo', .8], [4.5, .5, 72, 'oo', .8], [5, 1, 77, 'woo', 1], [6, .5, 76, 'oo', .8], [6.5, .5, 74, 'oo', .8], [7, .9, 72, 'woo', .9], [8, .5, 67, 'woo', .8], [8.5, .5, 72, 'oo', .8], [9, 1, 76, 'woo', 1], [10, .5, 74, 'oo', .8], [10.5, .5, 76, 'oo', .8], [11, .9, 79, 'woo', 1], [12, 1.4, 80, 'woo', 1], [13.5, .5, 77, 'oo', .8], [14, .9, 76, 'woo', .9], [15, .4, 74, 'oo', .8], [15.5, .4, 71, 'oo', .8]];
const CH = [[64, 69], [65, 69], [64, 67], [64, 68]], TEN = [[60, 64], [57, 60], [60, 64], [59, 62]], BASS = [[45, 52], [41, 48], [48, 43], [40, 47]];
const doo = b => [0, 1, 2, 3].map(i => [b * 4 + i + .5, .38, CH[b % 4][i % 2], 'doo', .8]);
const wah = b => [[b * 4 + 1.5, .5, TEN[b % 4][0], 'wah', .8], [b * 4 + 3, .8, TEN[b % 4][1], 'wah', .9]];
const bom = b => [[b * 4, .9, BASS[b % 4][0], 'bom', 1], [b * 4 + 1.5, .4, BASS[b % 4][1], 'bom', .8], [b * 4 + 2, .9, BASS[b % 4][0], 'bom', 1], [b * 4 + 3.5, .4, BASS[b % 4][1], 'bom', .8]];
const HIT = { pip: 81, moss: 76, dewey: 69, bo: 45 }, notHit = n => n[0] < 16 || n[0] >= 17.5, B7 = [0, 1, 2, 3, 4, 5, 6, 7];
export const SONG = {
  pip: [...MEL, [16, 1.5, HIT.pip, 'wah', 1.1], ...at(16, MEL).filter(notHit)],
  moss: [...B7.flatMap(doo).filter(n => n[0] >= 2 && notHit(n)), [16, 1.5, HIT.moss, 'wah', 1.1]],
  dewey: [...B7.flatMap(wah).filter(n => n[0] >= 4 && notHit(n)), [16, 1.5, HIT.dewey, 'wah', 1.1]],
  bo: [[6, .4, 45, 'bom', 1], [6.5, .4, 45, 'bom', .9], [7, .4, 43, 'bom', 1], [7.5, .4, 47, 'bom', 1], ...B7.flatMap(bom).filter(n => n[0] >= 8 && notHit(n)), [16, 1.5, HIT.bo, 'wah', 1.1]],
  skip: [],
};
// the last chorus: bars of Am, F, C, E7 to A major
const C0 = 40;
SONG.pip.push(...at(C0, [[0, .5, 76, 'wah', 1], [.5, .5, 76, 'oo', .9], [1, 1, 81, 'wah', 1.1], [2, .5, 79, 'oo', .9], [2.5, .5, 76, 'oo', .9], [3, .9, 72, 'wah', 1], [4, .5, 77, 'wah', 1], [4.5, .5, 77, 'oo', .9], [5, 1, 81, 'wah', 1.1], [6, .5, 79, 'oo', .9], [6.5, .5, 77, 'oo', .9], [7, .9, 76, 'wah', 1], [8, .5, 76, 'wah', 1], [8.5, .5, 79, 'oo', .9], [9, 1, 84, 'wah', 1.1], [10, .5, 83, 'oo', .9], [10.5, .5, 79, 'oo', .9], [11, .9, 76, 'wah', 1], [12, .9, 80, 'wah', 1], [13, .9, 83, 'wah', 1.1], [14, 1.85, 81, 'wah', 1.1]]));
SONG.moss.push(...at(C0, [[0, .5, 72, 'wah', 1], [.5, .5, 72, 'oo', .9], [1, 1, 76, 'wah', 1], [2, .5, 74, 'oo', .9], [2.5, .5, 72, 'oo', .9], [3, .9, 69, 'wah', 1], [4, .5, 72, 'wah', 1], [4.5, .5, 72, 'oo', .9], [5, 1, 77, 'wah', 1], [6, .5, 76, 'oo', .9], [6.5, .5, 74, 'oo', .9], [7, .9, 72, 'wah', 1], [8, .5, 72, 'wah', 1], [8.5, .5, 76, 'oo', .9], [9, 1, 79, 'wah', 1], [10, .5, 79, 'oo', .9], [10.5, .5, 76, 'oo', .9], [11, .9, 72, 'wah', 1], [12, .9, 76, 'wah', 1], [13, .9, 80, 'wah', 1], [14, 1.85, 76, 'wah', 1.1]]));
SONG.dewey.push(...at(C0, [[0, 1.9, 64, 'wah', 1], [2, 1.9, 69, 'wah', 1], [4, 1.9, 65, 'wah', 1], [6, 1.9, 69, 'wah', 1], [8, 1.9, 67, 'wah', 1], [10, 1.9, 71, 'wah', 1], [12, 1.9, 68, 'wah', 1], [14, 1.85, 73, 'wah', 1.1]]));
SONG.bo.push(...at(C0, [[45, 52], [41, 48], [48, 43], [40, 47]].flatMap(([r, f], b) => b < 3 ? [[b * 4, .45, r, 'bom', 1], [b * 4 + .75, .22, r, 'bom', .8], [b * 4 + 1, .45, f, 'bom', .9], [b * 4 + 2, .45, r, 'bom', 1], [b * 4 + 2.75, .22, r, 'bom', .8], [b * 4 + 3, .45, f, 'bom', .9], [b * 4 + 3.5, .4, f, 'bom', .8]] : [[12, .9, 40, 'bom', 1], [13, .9, 44, 'bom', 1], [14, 1.85, 45, 'wah', 1.1]])));
SONG.skip.push(...at(C0, [[8, .45, 84, 'woo', .7], [8.5, .45, 86, 'woo', .7], [9, .9, 88, 'woo', .8], [11, .9, 84, 'woo', .8], [12, 1.95, 88, 'woo', 1.1], [14, 1.85, 93, 'woo', 1.2]]));

// ---- keys: [key, down, up]; Skip's stomps
export const PRESS = [['play', .5, 8], ['ff', 8, 11], ['stop', 11, 14, 'slow'], ['rew', 14, 16], ['pause', 16, 20], ['play', 20, 20.25], ['ff', 20.25, 20.5], ['rew', 20.5, 20.75], ['play', 20.75, 21.02], ['play', 26, 34]];
// ---- background: [time, colour, shadow, x, y of the wipe's centre, icon]
const PINK = ['#FF8FB4', '#D96A92'], YEL = ['#FFC638', '#DE9E12'], TEAL = ['#38C2B4', '#1F958B'], ORG = ['#FF9C58', '#D97434'], GREY = ['#D9D4E7', '#B3ACC9'], RED = ['#FF6166', '#CF3F4A'];
export const BG = [[-9, ...PINK, 255, 1130, ''], [.5, ...PINK, 255, 1130, 'play'], [8, ...YEL, 430, 1230, 'ff'], [11, ...TEAL, 517, 1280, 'stop'], [14, ...ORG, 342, 1180, 'rew'], [16, ...GREY, 604, 1330, 'pause'], [20, ...PINK, 255, 1130, 'play'], [20.25, ...YEL, 430, 1230, 'ff'], [20.5, ...ORG, 342, 1180, 'rew'], [20.75, ...PINK, 255, 1130, 'play'], [21, ...RED, 640, 1140, ''], [26, ...PINK, 255, 1130, 'play'], [28, ...YEL, 700, 700, 'play'], [30, ...TEAL, 893, 700, 'play'], [32, ...PINK, 893, 420, 'play'], [34, ...PINK, 893, 420, '']];

// ---- everything that makes a sound outside the tape: [time, type, extra]
const E = [[.02, 'fall'], [.5, 'stomp', 1.2], [.5, 'motor', 1.5], [.55, 'ignite', 1], [.62, 'wake'], [7.5, 'hop'], [8, 'stomp', 1], [8.25, 'squeak', 1.3], [8.75, 'hee'], [9.75, 'hee'], [10.5, 'hop'], [11, 'stomp', .7], [11.3, 'strain', 2.5], [13.5, 'hop'], [14, 'stomp', 1], [14.05, 'whirr', 1.9], [15.5, 'hop'], [16, 'stomp', 1.3],
  [16.6, 'hm'], [17.05, 'float', .7], [17.75, 'boop', 1], [18.05, 'boop', 1.25], [18.2, 'inhale', .33], [18.55, 'blow', .3], [18.75, 'snuff'], [19.05, 'uhoh'], [19.66, 'whip', .34], [20, 'stomp', 1], [20.25, 'stomp', 1.1], [20.5, 'stomp', 1.2], [20.75, 'stomp', 1.4], [21, 'burst'], [21.05, 'flutter', 1.55], [21.12, 'yelp'], [21.6, 'wrap', 1], [21.85, 'wrap', 1.15], [22.1, 'wrap', 1.3], [22.35, 'wrap', .8], [22.6, 'snap'],
  [23.05, 'blink', 1.3], [23.2, 'blink', 1.15], [23.35, 'blink', 1], [23.5, 'blink', .75], [23.62, 'ting'], [23.75, 'hop'], [24, 'poke'], [24.05, 'slurp', 1.5], [25.55, 'snapin'], [25.62, 'leap'], [26, 'stomp', 1.5], [26, 'ignite', 1.5], [26, 'cymbal'], [29.5, 'hop'], [30, 'boing', 1], [32, 'ignite', .8],
  [34, 'clack'], [34.1, 'puff', 1.3], [34.18, 'puff', 1.1], [34.26, 'puff', 1], [34.34, 'puff', .7], [34.3, 'blink', 1.5], [34.52, 'drop'], [34.75, 'boing', 1.3], [34.8, 'slideup'], [35.35, 'snore']];
for (let i = 0, t = 24.05; t < 25.5; i++) { E.push([+t.toFixed(3), 'ratchet', 1 + i * .02]); t += Math.max(.04, .16 - i * .011); }
export const RATCHET = E.filter(e => e[1] === 'ratchet').map(e => e[0]);
export const EV = [...E.sort((a, b) => a[0] - b[0]).map(([t, type, v]) => ({ t, type, v })), { t: 0, type: 'tape', hz: HZ, p: Array.from(P, x => +x.toFixed(6)) }, { t: 0, type: 'song', notes: SONG }];
