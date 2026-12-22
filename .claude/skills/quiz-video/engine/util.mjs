// Shared helpers: math, text segmentation, dependencies, bundled assets.
import fs from 'fs'; import os from 'os'; import path from 'path'; import zlib from 'zlib'; import { createRequire } from 'module'; import { execFileSync, spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE = process.env.QUIZ_VIDEO_CACHE || path.join(os.homedir(), '.cache', 'quiz-video');

export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); }, eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; }, eo = t => 1 - (1 - clamp(t)) ** 3, ei = t => clamp(t) ** 3;
export const back = (t, s = 1.8) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
export function rnd(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hashStr = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
export const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };

const SG = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export const chars = s => [...SG.segment(String(s))].map(x => x.segment);
export const isFlagEmoji = c => /^\p{RI}\p{RI}$/u.test(c);
export const isEmoji = c => isFlagEmoji(c) || (/\p{Extended_Pictographic}/u.test(c) && !/^[©®™‼⁉]$/.test(c)) || /\u20e3/.test(c);
export const flagCode = c => [...c].map(x => String.fromCharCode(x.codePointAt(0) - 0x1F1E6 + 97)).join('');
export const emojiKey = c => [...c].map(x => x.codePointAt(0).toString(16)).filter(x => x !== 'fe0f' && !/^1f3f[b-f]$/.test(x)).join('-');

const memo = {};
const gz = f => memo[f] ??= JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'assets', f))));
export const EMOJI = () => gz('emoji.json.gz'), GLYPHS = () => gz('glyphs.json.gz'), FLAGS = () => gz('flags.json.gz');
export const COUNTRIES = () => memo.c ??= JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/countries.json')));

// ── dependencies: one npm package for drawing, ffmpeg for encoding ──
const need = createRequire(path.join(CACHE, 'x.js')), CANVAS = '@napi-rs/canvas@1';
const tryCanvas = () => { for (const r of [need, createRequire(import.meta.url)]) try { return r('@napi-rs/canvas'); } catch {} return null; };
export const findFfmpeg = () => { for (const f of [process.env.FFMPEG, 'ffmpeg', (() => { try { return need('ffmpeg-static'); } catch {} })()]) if (f && spawnSync(f, ['-version']).status === 0) return f; return null; };
export function setup(quiet = false) {
  const say = m => quiet || console.log(m); fs.mkdirSync(CACHE, { recursive: true });
  if (tryCanvas() && findFfmpeg()) return say(`ready: Node ${process.version}, ${spawnSync(findFfmpeg(), ['-version']).stdout.toString().split('\n')[0]}`);
  locked(() => install(say));
  say(`ready: Node ${process.version}, ${spawnSync(findFfmpeg(), ['-version']).stdout.toString().split('\n')[0]}`);
}
function locked(f) {                                  // one npm at a time: a second run waits for the first
  const lock = path.join(CACHE, 'lock'), nap = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); fs.mkdirSync(CACHE, { recursive: true });
  for (let i = 0; ; i++) try { fs.mkdirSync(lock); break; } catch { if (i > 240 || Date.now() - fs.statSync(lock, { throwIfNoEntry: false })?.mtimeMs > 300000) { fs.rmSync(lock, { recursive: true, force: true }); i = 0; } nap(500); }
  try { return f(); } finally { fs.rmSync(lock, { recursive: true, force: true }); }
}
function install(say) {
  const pj = path.join(CACHE, 'package.json'); if (!fs.existsSync(pj) || !fs.statSync(pj).size) fs.writeFileSync(pj, '{"private":true}');
  const npm = (...p) => execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', ...p], { cwd: CACHE, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' });
  if (!tryCanvas()) { say('installing the drawing library (once)…'); npm(CANVAS); }
  if (!findFfmpeg()) { say('installing ffmpeg (once)…'); npm('ffmpeg-static'); }
  if (!tryCanvas()) throw new Error('could not load @napi-rs/canvas; check that registry.npmjs.org is reachable');
  if (!findFfmpeg()) throw new Error('ffmpeg is missing and could not be installed; install ffmpeg, or set FFMPEG=/path/to/ffmpeg');
}
export const canvasLib = () => { const c = tryCanvas(); if (!c) throw new Error('run: node scripts/quiz.mjs setup'); return c; };

// ── fonts for scripts Outfit does not hold: open fonts from the Fontsource packages on npm, installed on first use ──
const SCRIPTS = [[/[\u0900-\u097f]/, 'baloo-2'], [/[\u0980-\u09ff]/, 'baloo-da-2'], [/[\u0a00-\u0a7f]/, 'baloo-paaji-2'], [/[\u0a80-\u0aff]/, 'baloo-bhai-2'], [/[\u0b00-\u0b7f]/, 'baloo-bhaina-2'], [/[\u0b80-\u0bff]/, 'baloo-thambi-2'], [/[\u0c00-\u0c7f]/, 'baloo-tammudu-2'], [/[\u0c80-\u0cff]/, 'baloo-tamma-2'], [/[\u0d00-\u0d7f]/, 'baloo-chettan-2'], [/[\u0600-\u06ff]/, 'baloo-bhaijaan-2'],
  [/[\u3040-\u30ff]/, 'noto-sans-jp'], [/[\uac00-\ud7af]/, 'noto-sans-kr'], [/[\u4e00-\u9fff]/, 'noto-sans-sc'], [/[\u0400-\u04ff]/, 'rubik'], [/[\u0370-\u03ff]/, 'noto-sans'], [/[\u0590-\u05ff]/, 'rubik'], [/[\u0e00-\u0e7f]/, 'kanit'], [/[\u1ea0-\u1ef9\u01a0-\u01b0]/, 'baloo-2']];
export const scriptFont = text => { const f = SCRIPTS.filter(([r]) => r.test(text)).map(x => x[1]); return [...new Set(f.includes('noto-sans-jp') ? f.filter(x => x !== 'noto-sans-sc') : f)]; };
export function fontFiles(id) {
  const dir = path.join(CACHE, 'node_modules/@fontsource', id, 'files'); if (!fs.existsSync(dir)) try { locked(() => fs.existsSync(dir) || execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', '@fontsource/' + id], { cwd: CACHE, stdio: 'ignore', shell: process.platform === 'win32' })); } catch { throw new Error(`could not fetch the font "${id}" from npm: give "font" a .ttf file instead`); }
  const all = fs.readdirSync(dir).filter(f => /-\d+-normal\.woff2$/.test(f) && !/-\[?\d+\]?-\d+-normal/.test(f)), w = [...new Set(all.map(f => +f.match(/-(\d+)-normal/)[1]))].filter(x => x <= 900).sort((a, b) => b - a), k = w.find(x => x <= 800) ?? w[0]; return { 8: all.filter(f => f.includes(`-${k}-normal`)).map(f => path.join(dir, f)), 9: all.filter(f => f.includes(`-${w[0]}-normal`)).map(f => path.join(dir, f)) };
}
