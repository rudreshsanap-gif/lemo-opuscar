"""Cassette Choir: the ghost choir (sung by formant synthesis), the band, the tape machine and every sound effect.
Everything is made here with numpy: no samples, no recordings. Reads events.json (exported from engine/timeline.js)."""
import json, os, sys
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.signal import fftconvolve, butter, sosfilt
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.join(HERE, '..', '..')); sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx
from sfx import SR, add, bp, lp, hp, noise, norm, t_, env_exp
J = json.load(open(os.path.join(HERE, 'events.json'))); DUR = J['dur']; EV = J['ev']
TAPE = next(e for e in EV if e['type'] == 'tape'); SONG = next(e for e in EV if e['type'] == 'song')['notes']
R = np.random.default_rng(3); hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- voices: harmonics shaped by moving vowels
VOW = {'u': (340, 760, 2500, 1, .35, .05), 'o': (460, 880, 2600, 1, .5, .07), 'a': (820, 1250, 2800, 1, .75, .22), 'i': (300, 2300, 3100, 1, .5, .35), 'd': (300, 1750, 2700, .7, .4, .1), 'm': (260, 900, 2200, .8, .06, .02), 'e': (520, 1850, 2600, 1, .5, .2)}
SYL = {'woo': [(0, 'u'), (.07, 'u'), (.2, 'o'), (.45, 'u')], 'oo': [(0, 'u'), (.1, 'o'), (.4, 'u')], 'wah': [(0, 'u'), (.045, 'u'), (.13, 'a')], 'doo': [(0, 'd'), (.05, 'u')], 'bom': [(0, 'o'), (.12, 'o'), (.24, 'm')], 'hee': [(0, 'i')], 'uh': [(0, 'o'), (.05, 'a')], 'mm': [(0, 'm')], 'waa': [(0, 'u'), (.05, 'a')]}
TR = {'pip': 1.26, 'moss': 1.12, 'dewey': .97, 'bo': .86, 'skip': 1.4}
def sing(m, d, syl, tract=1., vel=1., scoop=None, vib=.28, breath=.05, bend=None, detune=0., rel=.07):
    n = int((d + rel) * SR); t = np.arange(n) / SR; sc = {'woo': -2.6, 'wah': -1.8, 'oo': -.6, 'doo': -.5, 'bom': 1.2}.get(syl, 0) if scoop is None else scoop
    mc = m + detune / 100 + sc * np.exp(-t / .045) + vib * np.clip((t - .16) / .25, 0, 1) * np.sin(2 * np.pi * 5.7 * t + R.random() * 6)
    if bend is not None: mc = mc + np.interp(t, *zip(*bend))
    f0 = hz(mc); ph = 2 * np.pi * np.cumsum(f0) / SR; step = 96; tc = t[::step]; fc = f0[::step]
    tr = SYL[syl]; ks = [a for a, _ in tr]; F = [np.interp(tc, ks, [VOW[v][j] for _, v in tr]) for j in range(6)]
    F1 = np.maximum(F[0] * tract, fc * 1.02); F2 = np.maximum(F[1] * tract, F1 * 1.3); F3 = F[2] * tract; out = np.zeros(n)
    for h in range(1, int(min(64, 9000 / f0.min())) + 1):
        f = h * fc; g = F[3] / np.sqrt(1 + ((f - F1) / 75) ** 2) + F[4] / np.sqrt(1 + ((f - F2) / 95) ** 2) + F[5] / np.sqrt(1 + ((f - F3) / 160) ** 2) + .012
        g = g * h ** -.75 * np.clip((11000 - f) / 3000, 0, 1); out += np.interp(t, tc, g) * np.sin(h * ph + h * h * .37)
    out /= np.sqrt(np.mean(out ** 2)) + 1e-9; nb = noise(n / SR)[:n]; nb = bp(np.pad(nb, (0, n - len(nb))), 1200 * tract, 4200 * tract); out += nb / (nb.std() + 1e-9) * breath * 1.6
    at = {'doo': .008, 'bom': .008, 'hee': .012}.get(syl, .028); e = np.clip(t / at, 0, 1) * np.clip((d + rel - t) / rel, 0, 1) * (.82 + .18 * np.exp(-t / .12))
    out *= e
    if syl in ('doo', 'bom'): k = int(.02 * SR); out[:k] += lp(noise(.02), 1400)[:k] * np.linspace(1, 0, k) * (1.2 if syl == 'bom' else .6)
    return out * vel * .1

# ---------- the band on the tape
def kick(v=1): d = .3; t = t_(d); return (np.sin(2 * np.pi * np.cumsum(48 + 130 * np.exp(-t / .028)) / SR) * env_exp(d, .1) + hp(noise(d), 2000) * env_exp(d, .003) * .25) * v
def snap(v=1): d = .12; return norm(bp(noise(d), 1500, 4200) * env_exp(d, .016) + np.sin(2 * np.pi * 1900 * t_(d)) * env_exp(d, .01) * .5) * v
def clap(v=1):
    o = np.zeros(int(.26 * SR))
    for a in (0, .011, .023): x = bp(noise(.2), 900, 5200) * env_exp(.2, .012 if a < .02 else .06); s = int(a * SR); o[s:s + len(x)] += x
    return norm(o) * v
def hat(v=1, d=.05): return norm(hp(noise(d * 3), 7000) * env_exp(d * 3, d * .5)) * v
def shaker(v=1): d = .07; t = t_(d); return norm(bp(noise(d), 4500, 10500) * np.sin(np.pi * t / d) ** 1.5) * v
def cym(v=1, d=1.8): t = t_(d); return norm(hp(noise(d), 4200) * env_exp(d, .45) + sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate((3170, 4230, 5410, 6890))) * env_exp(d, .3) * .12) * v
def tom(f, v=1): d = .3; t = t_(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t / .03))) / SR) * env_exp(d, .1) * v
def ep(m, d, v=1): t = t_(d + .25); f = hz(m); return np.sin(2 * np.pi * f * t + 1.7 * np.exp(-t / .22) * np.sin(2 * np.pi * f * t) + .5 * np.exp(-t / .04) * np.sin(2 * np.pi * f * 7 * t)) * np.exp(-t / .5) * np.clip((d + .25 - t) / .2, 0, 1) * np.clip(t / .003, 0, 1) * v
def organ(m, d, v=1): t = t_(d + .06); f = hz(m); return sum(a * np.sin(2 * np.pi * f * h * t + h) for h, a in ((.5, .5), (1, 1), (2, .7), (3, .5), (4, .3), (6, .16))) * (1 + .16 * np.sin(2 * np.pi * 6.4 * t)) * np.clip(t / .008, 0, 1) * np.clip((d + .06 - t) / .06, 0, 1) * v * .3
def bell(m, v=1): d = 1.1; t = t_(d); f = hz(m); return (np.sin(2 * np.pi * f * t + 1.2 * np.exp(-t / .12) * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t / .3) + .3 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t / .12)) * v
def bass(m, d, v=1): t = t_(d + .04); f = hz(m); x = sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, 14)); return np.tanh(lp(x, 850) * 1.4) * np.clip(t / .006, 0, 1) * np.clip((d + .04 - t) / .04, 0, 1) * (.6 + .4 * np.exp(-t / .12)) * v
def reverb(x, sec=1.1, lo=350, hi=5500, seed=5):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR; ir = np.stack([sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), r.standard_normal(n) * np.exp(-t / (sec / 5.5))) for _ in range(2)], 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0)); return np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)

P0 = 2.0; TOTAL = 32; V = np.zeros((int(TOTAL * SR), 2)); B = np.zeros_like(V); at = lambda b: P0 + b * .5
PAN = {'pip': -.38, 'moss': -.14, 'dewey': .16, 'bo': .34, 'skip': .3}; LV = {'pip': 1.0, 'moss': .62, 'dewey': .74, 'bo': 1.05, 'skip': .95}
for who, notes in SONG.items():
    for b, d, m, syl, v in notes:
        ch = b >= 40; big = 16 <= b < 17.5; dd = d * .5 * (.96 if syl in ('woo', 'oo', 'wah') else .85)
        for k, (dt, pn) in enumerate(((0, 0), (7, .22), (-8, -.22)) if (ch or big) else ((0, 0), (6, .12))): add(V, sing(m, dd, syl, TR[who] * (1 + .012 * k), v, detune=dt), at(b) + .006 * k, LV[who] * (.62 if k else 1) * (.9 if ch else 1), np.clip(PAN[who] + pn, -1, 1))
CHD = [(57, 60, 64), (57, 60, 65), (55, 60, 64), (56, 59, 62, 64)]; BS = [(33, 40), (29, 36), (36, 31), (28, 35)]
for b in range(-3, 32):  # verse
    if b < 0: add(B, snap(.5), at(b), .5, -.2); add(B, hat(.4), at(b + .5), .35, .3); continue
    bar = b // 4 % 4; full = b >= 8; accent = 16 <= b < 17.5
    if b % 2 == 1: add(B, snap(), at(b), .34, -.15); full and add(B, clap(), at(b), .30, .1)
    if b >= 4 and (b % 2 == 0 or full): add(B, kick(), at(b), .62 if full else .42)
    if b >= 2: [add(B, shaker(), at(b + j * .25), (.10, .05, .13, .05)[j] * (1.3 if full else 1), .35) for j in range(4)]
    if full: add(B, hat(), at(b + .5), .13, .25); [add(B, ep(n + 12, .16), at(b + .5), .075, -.3 + .2 * i) for i, n in enumerate(CHD[bar])]; b % 2 == 0 and add(B, bass(BS[bar][0] + 12, .3), at(b), .22); b % 4 == 3 and add(B, bass(BS[bar][1] + 12, .2), at(b + .5), .2)
    if b == 16: add(B, cym(), at(b), .34); [add(B, organ(n, .8), at(b), .3, -.2 + .15 * i) for i, n in enumerate((57, 64, 69, 72))]
    if b == 7: [add(B, tom(f), at(b + j * .25), .3, -.3 + .2 * j) for j, f in enumerate((210, 180, 150, 120))]
MEL = [n for n in SONG['pip'] if n[0] >= 40]
for b in range(40, 56):  # the last chorus
    k = b - 40; bar = k // 4; last = b >= 54; ch = CHD[bar] if not last else (57, 61, 64, 69)
    if b < 54 or b == 54: add(B, kick(), at(b), .74)
    if k % 2 == 1 and not last: add(B, clap(), at(b), .42, .08); add(B, snap(), at(b), .3, -.2)
    if not last:
        for j in range(4): add(B, shaker(), at(b + j * .25), (.15, .08, .18, .08)[j], .35)
        add(B, hat(d=.12), at(b + .5), .2, .22); [add(B, bass((BS[bar][0] if j < 3 else BS[bar][1]) + 12 + (12 if j % 2 else 0), .2), at(b + j * .5), .3) for j in (0, 1)]
        [add(B, ep(n + 12, .14), at(b + .5), .10, -.35 + .22 * i) for i, n in enumerate(ch)]
    if k % 4 == 0 and k < 12: [add(B, organ(n, 1.9), at(b), .15, -.3 + .2 * i) for i, n in enumerate(ch)]
    if k == 12: [add(B, organ(n, .95), at(b), .16, -.3 + .2 * i) for i, n in enumerate(ch)]
    if k in (0, 8, 14): add(B, cym(), at(b), .36, .1)
    if k in (7, 13): [add(B, tom(f), at(b + j * .25), .36, -.4 + .25 * j) for j, f in enumerate((240, 200, 160, 120))]
    if k == 14: [add(B, organ(n, .92), at(b), .22, -.3 + .2 * i) for i, n in enumerate(ch)]; add(B, bass(45, .92), at(b), .36); [add(B, bell(m), at(b + i * .125), .12, -.4 + .1 * i) for i, m in enumerate((81, 85, 88, 93, 97, 100))]
for b, d, m, s, v in MEL: add(B, bell(m + 12), at(b), .085, .3)
V += reverb(V, 1.3) * .30; B += reverb(B, .7, 500, 6500, 9) * .10
M = V * 1.15 + B; M = np.stack([lp(hp(M[:, c], 45), 11500) for c in (0, 1)], 1); M = np.tanh(M * 1.25) / 1.25  # a warm cassette
M += np.stack([bp(noise(TOTAL), 2500, 9000) for _ in (0, 1)], 1) * .0035

# ---------- play the tape: read M at p(t), so speed, pitch and direction are one thing
N = int(DUR * SR); T = np.arange(N) / SR; p = np.array(TAPE['p']); h = TAPE['hz']; tk = np.arange(len(p)) / h; J26 = int(26 * h)
pos = np.empty(N); a = T < 26; pos[a] = PchipInterpolator(tk[:J26 + 1], p[:J26 + 1])(T[a]); q = p[J26:].copy(); q[0] = q[1] - (q[2] - q[1]); pos[~a] = PchipInterpolator(tk[J26:], q)(T[~a])
vel = np.gradient(pos) * SR; vel[int(26 * SR) - 3:int(26 * SR) + 3] = 1; pos += .0009 * np.sin(2 * np.pi * .9 * T) + .00012 * np.sin(2 * np.pi * 7.3 * T)
x = np.clip((pos + P0) * SR, 0, len(M) - 2); i = x.astype(int); fr = (x - i)[:, None]; out = M[i] * (1 - fr) + M[i + 1] * fr
g = np.clip(np.abs(vel) * 5, 0, 1); g = np.where(vel < -.5, g * .5, g); g = np.where(vel > 1.5, g * .82, g); g = sosfilt(butter(1, 60, fs=SR, output='sos'), g); out *= g[:, None]
sl = np.clip((.9 - np.abs(vel)) / .5, 0, 1) * (T > 11) * (T < 14); out *= (1 - .30 * sl)[:, None]
SFX = np.zeros((N, 2)); hum = lp(np.sign(np.sin(2 * np.pi * np.cumsum(58 * np.clip(np.abs(vel), 0, 2.4)) / SR)) + noise(DUR)[:N] * .5, 420) * np.clip(np.abs(vel) * 3, 0, 1) * .006; SFX += hum[:, None]

# ---------- sound effects
def glide(f0, f1, d, v=1, curve=1., vib=0): t = t_(d); u = (t / d) ** curve; f = f0 * (f1 / f0) ** u * (1 + vib * np.sin(2 * np.pi * 7 * t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(t / .012, 0, 1) * np.clip((d - t) / .04, 0, 1) * v
def sweep(d, f0, f1, v=1, q=.35, shape=1.):  # moving band of noise
    n = noise(d); L = 480; o = np.zeros_like(n); w = np.hanning(2 * L)
    for s in range(0, len(n) - 2 * L, L): f = f0 * (f1 / f0) ** (s / len(n)); o[s:s + 2 * L] += bp(n[max(0, s - 1500):s + 2 * L], f * (1 - q), min(20000, f * (1 + q)))[-2 * L:] * w
    t = t_(d); return norm(o * np.sin(np.pi * np.clip(t / d, 0, 1) ** shape)) * v
def stomp(v=1): d = .3; t = t_(d); o = np.zeros(int(d * SR)); c = sfx.click(.62, .9); k = sfx.clack(.8, .7); o[:len(c)] += c; o[:len(k)] += k; return o * .7 + np.sin(2 * np.pi * np.cumsum(62 + 90 * np.exp(-t / .02)) / SR) * env_exp(d, .07) * 1.0
def boing(v=1): d = .75; t = t_(d); f = 150 * v * (1 + .55 * np.exp(-t / .3) * np.sin(2 * np.pi * (11 - 5 * t) * t)) * (1 + .5 * t); ph = 2 * np.pi * np.cumsum(f) / SR; return norm((np.sin(ph) + .6 * np.sin(2 * ph) + .45 * np.sin(3 * ph) * np.exp(-t / .2) + .3 * np.sin(5 * ph) * np.exp(-t / .1)) * env_exp(d, .2))
def laugh(m, n=4, r=.095): o = np.zeros(int((n * r + .2) * SR)); [o.__setitem__(slice(int(i * r * SR), int(i * r * SR) + len(y)), o[int(i * r * SR):int(i * r * SR) + len(y)] + y) for i in range(n) for y in [sing(m - i * .8, .05, 'hee', 1.4, 1, scoop=2.5, vib=0, breath=.16, rel=.035)]]; return o * 5
def crackle(d, v=1): n = int(d * SR); x = np.zeros(n); k = R.integers(0, n, int(d * 60)); x[k] = R.random(len(k)) * 2 - 1; return norm(bp(x, 1800, 8000) * np.linspace(1, .1, n)) * v
hopn = 0
def fx(kind, v):
    """returns [(sound, delay, gain, pan)]"""
    global hopn; v = v or 1
    if kind == 'fall': return [(glide(1900, 620, .47, 1, 1.3, .012), 0, .11, -.3), (sing(86, .38, 'waa', 1.4, 1, bend=[(0, 0), (.4, -9)]) * 4, .05, .16, -.3)]
    if kind == 'stomp': return [(stomp(), 0, .38 * v ** .7, -.15), (sfx.thump(1, 85), 0, .17 * v ** .7, -.15)]
    if kind == 'motor': return [(sweep(.6, 200, 900, 1), 0, .05, 0)]
    if kind == 'ignite': return [(sweep(.55, 300, 2400, 1, .6, .5), 0, .30 * v, .15), (lp(noise(.5), 220) * env_exp(.5, .14), 0, .10 * v, .1), (crackle(.6), .05, .06 * v, .2)]
    if kind == 'wake': return [(sing(m, .1, 'uh', TR[w], 1, vib=0) * 4, j * .055, .14, PAN[w]) for j, (w, m) in enumerate((('pip', 81), ('moss', 76), ('dewey', 69), ('bo', 57)))]
    if kind == 'hop': hopn += 1; return [(sing(79 + hopn % 3 * 2, .09, 'uh', 1.42, 1, scoop=-5, vib=0) * 4, 0, .17, 0), (sfx.whoosh(.28), 0, .10, 0)]
    if kind == 'squeak': return [(glide(900, 1700, .12), 0, .10, .1)]
    if kind == 'hee': return [(laugh(86), 0, .20, .05)]
    if kind == 'strain': return [(sing(59, v, 'mm', 1.35, 1, vib=.9, bend=[(0, 2), (1.2, 0), (v, 5)]) * 4, 0, .085, 0), (sfx.creak(), .35, .07, 0), (sfx.creak(), 1.1, .08, .1), (sfx.creak(), 1.8, .10, 0), (sfx.creak(), 2.25, .11, 0)]
    if kind == 'whirr': t = t_(v); return [(sweep(v, 1500, 5200, 1, .3, .7) * (.6 + .4 * np.sin(2 * np.pi * (24 + 14 * t) * t)), 0, .16, .1), (sing(83, .7, 'waa', 1.4, 1, vib=1.6, bend=[(0, -4), (.3, 0), (.7, -1)]) * 4, .1, .12, -.25)]
    if kind == 'hm': return [(sing(76, .2, 'mm', 1.4, 1, vib=0, bend=[(0, 0), (.08, 0), (.2, 5)]) * 4, 0, .20, 0)]
    if kind == 'float': return [(glide(420, 980, v, 1, .8, .02) + .3 * glide(840, 1960, v, 1, .8, .02), 0, .055, .2)]
    if kind == 'boop': t = t_(.16); f = 560 * v * (1 + .8 * np.sin(np.pi * t / .16)); s = np.sin(2 * np.pi * np.cumsum(f) / SR); return [(np.tanh(s * 2.2) * np.sin(np.pi * t / .16) ** .6, 0, .16, .3)]
    if kind == 'inhale': return [(sweep(v, 700, 2600, 1, .5, 1.6), 0, .15, .4)]
    if kind == 'blow': return [(sweep(v, 2600, 900, 1, .6, .5), 0, .26, .35)]
    if kind == 'snuff': d = .35; return [(bp(noise(d), 700, 5200) * env_exp(d, .05), 0, .13, .3), (glide(520, 130, .22), 0, .15, .3), (hp(noise(.9), 5000) * env_exp(.9, .22), .05, .012, .3)]
    if kind == 'uhoh': return [(sing(79, .13, 'uh', 1.4, 1, vib=0, scoop=0) * 4, 0, .20, .4), (sing(75, .24, 'oo', 1.4, 1, vib=0, scoop=0) * 4, .2, .20, .4)]
    if kind == 'whip': return [(sfx.whoosh(v), 0, .28, .1)]
    if kind == 'burst': return [(sfx.crash(), 0, .34, 0), (boing(.8), .02, .30, .2), (sfx.thump(1, 60), 0, .5, 0), (glide(300, 60, .6), 0, .14, 0), (sweep(.7, 5200, 700, 1, .5, .4), 0, .22, 0)]
    if kind == 'flutter': t = t_(v); return [(bp(noise(v), 900, 5200) * np.clip(np.sin(2 * np.pi * (24 * t - 4.6 * t * t)), 0, 1) ** 3 * np.exp(-t / .75), 0, .10, .2)]
    if kind == 'yelp': return [(sing(91, .42, 'waa', 1.4, 1, vib=1.2, bend=[(0, -3), (.1, 0), (.42, -8)]) * 4, 0, .20, -.4)]
    if kind == 'wrap': return [(sweep(.17, 700 * v, 2800 * v, 1, .4), 0, .16, .3 - .4 * (v - .8)), (glide(260 * v, 620 * v, .15), 0, .13, .2)]
    if kind == 'snap': return [(boing(1.5)[:int(.3 * SR)] * np.linspace(1, 0, int(.3 * SR)), 0, .16, .2), (sfx.click(1), 0, .12, .2)]
    if kind == 'blink': d = .07; t = t_(d); return [(np.sin(2 * np.pi * 900 * v * t) * env_exp(d, .012) + .4 * np.sin(2 * np.pi * 2300 * v * t) * env_exp(d, .006), 0, .16, .3 - .5 * (v - .8))]
    if kind == 'ting': return [(sfx.ding(), 0, .13, -.3), (bell(93), .06, .10, -.3)]
    if kind == 'poke': return [(sfx.click(.8), 0, .22, .1), (sfx.thump(1, 120), 0, .10, .1)]
    if kind == 'ratchet': return [(sfx.click(.9 * v), 0, .17, .12), (sfx.step(), .012, .06, .12)]
    if kind == 'slurp': return [(sweep(v, 500, 3800, 1, .35, 2.2), 0, .14, .1), (glide(180, 900, v, 1, 2.2, .03), 0, .05, .1)]
    if kind == 'snapin': return [(sfx.pop(), 0, .22, .1), (sfx.clack(1.2), .02, .18, .1)]
    if kind == 'leap': return [(glide(500, 1900, .34, 1, .8), 0, .10, -.1), (sing(84, .22, 'woo', 1.42, 1, bend=[(0, -5), (.22, 4)]) * 4, 0, .16, -.1)]
    if kind == 'cymbal': return [(cym(), 0, .20, .1)]
    if kind == 'boing': return [(boing(v), 0, .24, .35)]
    if kind == 'clack': return [(stomp(), 0, .48, -.1), (sfx.clack(.6), .035, .3, -.1), (sfx.click(.5), .09, .2, -.1)]
    if kind == 'puff': return [(bp(noise(.2), 500 * v, 2600 * v) * env_exp(.2, .045), 0, .085, .35 - .6 * (v - .7)), (glide(420 * v, 200 * v, .12), 0, .07, .2)]
    if kind == 'drop': return [(glide(1500, 700, .22), 0, .11, .35)]
    if kind == 'slideup': return [(glide(450, 2300, .4, 1, .7), 0, .12, .2), (sing(84, .3, 'waa', 1.4, 1, bend=[(0, 0), (.3, 7)]) * 4, .02, .14, .2)]
    if kind == 'snore': t = t_(.55); return [((bp(noise(.55), 250, 1400) + 1.2 * np.sin(2 * np.pi * 82 * t + 2 * np.sin(2 * np.pi * 41 * t))) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 27 * t))) * np.sin(np.pi * t / .55) ** 1.5, 0, .045, .35)]
    raise SystemExit('no sound for ' + kind)
used = {}
for e in EV:
    if e['type'] in ('tape', 'song'): continue
    used[e['type']] = used.get(e['type'], 0) + 1
    for s, dl, gn, pn in fx(e['type'], e.get('v')): add(SFX, s, e['t'] + dl, gn, pn)
SFX += reverb(SFX, .55, 400, 7000, 21) * .16
room = np.stack([lp(sfx.brown(DUR), 500)[:N] for _ in (0, 1)], 1) * .0022
big = 1 - .16 * np.clip((T - 26) / .02, 0, 1); mix = out * (1.0 * big)[:, None] + SFX * 1.5 + room
f = int(.004 * SR); mix[:f] *= np.linspace(0, 1, f)[:, None]; mix[-f:] *= np.linspace(1, 0, f)[:, None]
pk = np.abs(mix).max(); mix = np.stack([sfx.limit(mix[:, c] * .8, .86) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR, subtype='PCM_24')
rms = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)
print('peak before limiter %.2f | events %s' % (pk, sum(used.values()))); print(' '.join('%s %.1f' % (n, rms(a, b)) for n, a, b in (('solo', 2, 3), ('two', 3, 4), ('three', 4, 5), ('four', 5, 6), ('groove', 6, 7.5), ('fast', 8.1, 10.9), ('slow', 12, 13.8), ('rew', 14.2, 15.9), ('silence1', 16.35, 16.58), ('silence2', 22.95, 23.04), ('chorus', 26.1, 30), ('top', 32, 33.9), ('end', 34.9, 35.3))))
S = np.abs(np.fft.rfft(mix.mean(1))) ** 2; fq = np.fft.rfftfreq(N, 1 / SR); tot = S.sum(); print('bands dB', ' '.join('%d-%d %.1f' % (a, b, 10 * np.log10(S[(fq >= a) & (fq < b)].sum() / tot)) for a, b in ((20, 120), (120, 400), (400, 1500), (1500, 5000), (5000, 16000))))
