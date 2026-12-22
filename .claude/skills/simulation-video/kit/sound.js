// One clean hollow tone: odd overtones only, dry, steady. Its pitch is the height of the light (9:16: how far right it is), also while the light glides to the next item.
import fs from 'node:fs'; import { TAU, pitch, level, seg, ss, END } from './timeline.js';
export const SR = 48000;
export function makeSound(TL, file) {
  const R = 2000, F = Array.from({ length: Math.ceil(TL.DUR * R) + 2 }, (_, k) => pitch(level(TL.light(k / R)))), N = Math.floor(SR * TL.DUR), y = new Float32Array(N), last = TL.items.length - 1; let ph = 0;
  // the tone fades in while the light rests, fades out while it leaves. item.stop: the motion ends earlier than the item (a ball that has come to rest)
  const E = TL.items.map((it, i) => ({ a: it.t0 - .32, b: it.t0 + (it.stop ?? it.run), f: it.stop ? .25 : i === last ? END : Math.min(1.2, TL.TR * .4) })), env = x => { let e = 0; for (const q of E) if (x > q.a && x < q.b + q.f) e = Math.max(e, ss(seg(x, q.a, q.a + .35)) * ss(seg(q.b + q.f - x, 0, q.f))); return e; };
  for (let i = 0; i < N; i++) { const x = i / SR, u = x * R, k = u | 0, f = F[k] + (F[k + 1] - F[k]) * (u - k); ph += TAU * f / SR; if (ph > TAU * 64) ph -= TAU * 64; const e = env(x); y[i] = e ? (Math.sin(ph) + .15 * Math.sin(3 * ph) + .055 * Math.sin(5 * ph) + .02 * Math.sin(7 * ph)) * (f / 370) ** (f > 370 ? -.22 : -.1) * e * .25 : 0; }
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + N * 4, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(N * 4, 40); fs.writeFileSync(file, Buffer.concat([h, Buffer.from(y.buffer)])); let lo = 1e9, hi = 0; for (const f of F) { lo = Math.min(lo, f); hi = Math.max(hi, f); } return { lo, hi };
}
