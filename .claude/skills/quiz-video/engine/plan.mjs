// content.json → a checked, fully timed plan. Picture, sound and checks all read this one timeline.
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
import { chars, isEmoji, isFlagEmoji, flagCode, emojiKey, hashStr, rnd, EMOJI, GLYPHS, FLAGS, COUNTRIES, findFfmpeg } from './util.mjs';
import { THEMES, PATTERNS } from './themes.mjs';

export const KINDS = {               // layout each kind can use · height of its prompt above the list · thinking seconds for easy / medium / hard
  letters:   { list: 190, think: [2.5, 2.9, 4.2] }, scramble: { list: 190, think: [3, 3.8, 4.8] }, emoji: { list: 210, think: [2.8, 3.4, 4.3] }, flag: { list: 310, think: [2.5, 3, 4] },
  text:      { list: 230, think: [1.4, 2, 3], read: 1 }, picture: { list: 440, think: [3, 3.6, 4.4], stage: 1 },
  choice:    { think: [1.2, 1.7, 2.4], read: 1, stage: 1 }, truefalse: { think: [1.2, 1.6, 2.2], read: 1, stage: 1 }, oddone: { think: [4, 5, 6], stage: 1 }, clues: { think: [1.5, 2, 2.6], read: 1, stage: 1 },
};
const names = c => [c[0], ...c.slice(2)];                // everyday names of one country
export const EFFECTS = ['shadow', 'zoom', 'pixel', 'tiles', 'none'];
const LV = { easy: 0, medium: 1, hard: 2 }, CPS = 15;
export const readTime = s => { let cjk = 0, o = 0; for (const c of chars(s)) if (/\s/.test(c)) continue; else if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(c)) cjk++; else o++; return cjk / 4.5 + o / CPS; };
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');

export function autoMask(answer, level, seed, pool) {
  const a = chars(answer), idx = a.map((c, i) => i).filter(i => /[\p{L}\p{N}]/u.test(a[i])), want = Math.max(1, Math.round(idx.length * [.34, .46, .56][level])); let best = null;
  for (let k = 0; k < 400; k++) {
    const r = rnd(hashStr(answer) + seed * 977 + k), pick = new Set(), free = idx.slice(level < 2 ? 1 : 0);
    while (pick.size < Math.min(want, free.length)) pick.add(free[r() * free.length | 0]);
    let run = 0, bad = false; for (const i of idx) { run = pick.has(i) ? run + 1 : 0; if (run > 3) bad = true; } if (bad) continue;
    const m = a.map((c, i) => pick.has(i) ? '_' : c).join(''); best ??= m; if (!pool || fits(m, pool).length <= 1) return m;
  }
  return best ?? a.map((c, i) => i % 2 ? '_' : c).join('');
}
export const fits = (mask, pool) => { const m = chars(mask).filter(c => c === '_' || /[\p{L}\p{N}]/u.test(c)); return pool.filter(p => { const a = chars(norm(p)); return a.length === m.length && m.every((c, i) => c === '_' || norm(c) === a[i]); }); };
function autoScramble(answer, seed) {
  return answer.split(' ').map((w, wi) => { const a = chars(w); if (a.length < 2 || new Set(a).size < 2) return w; for (let k = 0; ; k++) { const r = rnd(hashStr(answer) + seed + k * 31 + wi), b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[b[i], b[j]] = [b[j], b[i]]; } const same = b.filter((c, i) => c === a[i]).length; if (b.join('') !== w && (same <= a.length * .3 || k > 60)) return b.join(''); } }).join(' ');
}

export function loadPlan(file) {
  const dir = path.dirname(path.resolve(file)), C = JSON.parse(fs.readFileSync(file, 'utf8')), err = [], warn = [];
  const E = m => err.push(m), Wn = m => warn.push(m);
  const theme = typeof C.theme === 'object' ? { ...THEMES.violet, ...(THEMES[C.theme.base] || {}), ...C.theme } : THEMES[C.theme || 'violet'];
  if (!theme) E(`unknown theme "${C.theme}": use ${Object.keys(THEMES).join(', ')}, or an object of colours`);
  const pattern = chars(PATTERNS[C.pattern || 'general'] || C.pattern).filter(c => !/\s/.test(c));
  for (const c of pattern) if (!GLYPHS()[emojiKey(c)]) Wn(`background pattern: no glyph for ${c}, it is left out`);
  if (!C.title) E('title is missing');
  if (!Array.isArray(C.questions) || C.questions.length < 3 || C.questions.length > 12) E('questions: use 3 to 12 (10 is the usual number)');
  if (err.length) return { err, warn };
  const N = C.questions.length, pool = C.pool === 'countries' ? Object.values(COUNTRIES()).filter(c => c[1]).flatMap(names) : Array.isArray(C.pool) ? C.pool : null;
  const res = p => p && path.resolve(dir, p);
  const iconOf = (s, w) => { if (!s) return null; if (/^flag:/.test(s)) s = s.slice(5); if (isFlagEmoji(s)) s = flagCode(s); if (/^[a-z]{2}(-[a-z]+)?$/.test(s)) { if (!FLAGS()[s]) E(`${w}: no flag "${s}" (use a two-letter country code)`); return { flag: s }; } if (isEmoji(chars(s)[0])) { chk(s, w); return { emoji: chars(s)[0] }; } const f = res(s); if (!fs.existsSync(f)) E(`${w}: file not found: ${s}`); return { image: f }; };
  const chk = (s, w) => { for (const c of chars(s)) if (isEmoji(c) && !(isFlagEmoji(c) ? FLAGS()[flagCode(c)] : EMOJI()[emojiKey(c)])) E(`${w}: the emoji ${c} is not in the bundled set, use another`); };

  const prep = (q0, i, w) => {
    const q = { ...q0, i }, k = q.kind = q.kind || C.kind || 'text', D = KINDS[k];
    if (!D) { E(`${w}: unknown kind "${k}" (${Object.keys(KINDS).join(', ')})`); return q; }
    const hd = N < 5 ? 1 : 2, ez = Math.ceil((N - hd) / 2), lv = q.level ?? (i < ez ? 'easy' : i < N - hd ? 'medium' : 'hard'); q.level = typeof lv === 'number' ? lv : LV[lv]; if (![0, 1, 2].includes(q.level)) { E(`${w}: level must be easy, medium or hard`); q.level = 0; }
    if (k === 'truefalse') { const v = typeof q.answer === 'string' ? /^t(rue)?$/i.test(q.answer) : !!q.answer; if (q0.answer === undefined) E(`${w}: answer must be true or false`); q.truth = v; const L = C.labels || {}; q.options = [L.true || 'TRUE', L.false || 'FALSE']; q.correct = v ? 0 : 1; q.answer = q.options[q.correct]; }
    if (k === 'choice') {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) { E(`${w}: options needs 2 to 4 entries`); q.options = q.options?.slice(0, 4) || ['?', '?']; }
      q.options = q.options.map(String); if (q.answer !== undefined && q.correct === undefined) q.correct = q.options.findIndex(o => norm(o) === norm(q.answer) || o === String(q.answer));
      if (!(q.correct >= 0 && q.correct < q.options.length)) { E(`${w}: "answer" must be one of the options, word for word`); q.correct = 0; } q.answer = q.options[q.correct]; if (new Set(q.options.map(o => o.trim().toLowerCase())).size < q.options.length) E(`${w}: two options are the same`);
    }
    if (k === 'oddone') { q.grid = q.grid || [[5, 5], [6, 6], [6, 7]][q.level]; const r = rnd(hashStr(C.title) + i * 131 + 5), [c, rr] = q.grid; q.at = q.at || [1 + (r() * c | 0), 1 + (r() * rr | 0)]; if (!q.emoji || !q.odd) E(`${w}: oddone needs "emoji" (the crowd) and "odd" (the different one)`); if (c < 3 || c > 8 || rr < 3 || rr > 8) E(`${w}: grid must be 3 to 8 each way`); if (q.at[0] > c || q.at[1] > rr) E(`${w}: "at" is outside the grid`); q.answer = q.answer || `Row ${q.at[1]}, spot ${q.at[0]}`; }
    q.answer = q.answer === undefined ? '' : String(q.answer); if (!q.answer) E(`${w}: answer is missing`);
    if (k === 'letters' || k === 'scramble') q.answer = q.answer.toLocaleUpperCase();
    if (k === 'letters') {
      q.mask = q.mask ? q.mask.toLocaleUpperCase() : autoMask(q.answer, q.level, i, pool); const a = chars(q.answer), m = chars(q.mask);
      if (a.length !== m.length || !m.every((c, j) => c === '_' || c === a[j])) E(`${w}: mask ${q.mask} does not fit ${q.answer} (same length, "_" for each hidden letter)`); else if (!m.includes('_')) E(`${w}: mask hides nothing`);
      if (pool) { const f = fits(q.mask, pool); if (f.length > 1) E(`${w}: ${q.mask} also fits ${f.filter(x => norm(x) !== norm(q.answer)).join(', ')}: show another letter`); if (!f.length) Wn(`${w}: ${q.answer} is not in the pool list, so its uniqueness was not checked`); }
    }
    if (k === 'scramble') { q.scrambled = (q.scrambled || autoScramble(q.answer, i)).toLocaleUpperCase(); const s = x => chars(x).filter(c => c !== ' ').sort().join(''); if (s(q.scrambled) !== s(q.answer)) E(`${w}: ${q.scrambled} is not made of the letters of ${q.answer}`); if (q.scrambled === q.answer) E(`${w}: the letters are not scrambled`); if (chars(q.scrambled).length !== chars(q.answer).length || chars(q.scrambled).some((c, j) => (c === ' ') !== (chars(q.answer)[j] === ' '))) E(`${w}: keep the spaces of ${q.answer} where they are`); }
    if (k === 'emoji') { if (!q.emoji) E(`${w}: emoji is missing`); else { chk(q.emoji, w); const n = chars(q.emoji).filter(c => !/\s/.test(c)).length; if (n > 6) E(`${w}: use at most 6 emojis`); if (!chars(q.emoji).every(c => /\s/.test(c) || isEmoji(c) || /[+\-=×]/.test(c))) E(`${w}: emoji may hold only emojis and + - =`); } }
    if (k === 'flag') { q.flag = q.flag || Object.entries(COUNTRIES()).find(([, v]) => names(v).some(x => norm(x) === norm(q.answer)))?.[0]; if (!q.flag) E(`${w}: add "flag" with the two-letter country code`); else { q.flag = isFlagEmoji(q.flag) ? flagCode(q.flag) : q.flag.toLowerCase(); const n = COUNTRIES()[q.flag]; if (!n) E(`${w}: no flag "${q.flag}"`); else if (!names(n).some(x => norm(x).includes(norm(q.answer)) || norm(q.answer).includes(norm(x))) && /^[\x00-\u024f]*$/.test(q.answer)) Wn(`${w}: flag "${q.flag}" is ${n[0]}, but the answer says ${q.answer}: check`); const twin = { id: 'Monaco', mc: 'Indonesia', ro: 'Chad', td: 'Romania', nl: 'Luxembourg', lu: 'the Netherlands' }[q.flag]; if (twin) Wn(`${w}: this flag looks almost the same as the flag of ${twin}; viewers will argue`); } }
    if (k === 'picture') { q.effect = q.effect || (q.emoji ? 'shadow' : 'zoom'); if (!EFFECTS.includes(q.effect)) E(`${w}: effect must be ${EFFECTS.join(', ')}`); q.pic = iconOf(q.image || q.emoji || (q.flag && 'flag:' + q.flag), w); if (!q.pic) E(`${w}: picture needs "image" (a file), "emoji" or "flag"`); if (q.effect === 'shadow' && q.image && !/\.(png|webp|svg)$/i.test(q.image)) Wn(`${w}: a shadow needs a cut-out picture with a transparent background (PNG)`); }
    if (k === 'clues' && (!Array.isArray(q.clues) || q.clues.length < 2 || q.clues.length > 4)) { E(`${w}: clues needs 2 to 4 lines`); q.clues = q.clues?.slice?.(0, 4) || ['?', '?']; }
    if (['text', 'choice', 'truefalse'].includes(k) && !q.question) { E(`${w}: question is missing`); q.question = '?'; }
    q.picture = k === 'choice' || k === 'truefalse' ? iconOf(q.image || q.emoji || (q.flag && 'flag:' + q.flag), w) : null;
    if (k === 'oddone' && !/^(flip|turn)$/.test(q.odd) && !isEmoji(chars(q.odd || '')[0] || '')) E(`${w}: "odd" must be an emoji, "flip" or "turn"`); for (const f of ['question', 'answer', 'hint', 'fact', 'emoji', 'odd']) if (q[f]) chk(q[f], w); (q.options || []).concat(q.clues || []).forEach(o => chk(o, w));
    q.icon = iconOf(q.icon, w) || (k === 'truefalse' ? null : k === 'flag' ? { flag: q.flag } : k === 'emoji' ? { emoji: chars(q.emoji || '❓').find(isEmoji) } : k === 'picture' ? q.pic : k === 'oddone' && q.odd ? { emoji: chars(/^(flip|turn)$/.test(q.odd) ? q.emoji || '❓' : q.odd)[0] } : q.picture) || { tick: 1 };
    q.spoken = q.question || (q.clues || []).join(' ');
    return q;
  };
  const qs = C.questions.map((q, i) => prep(q, i, `question ${i + 1}`)), kinds = [...new Set(qs.map(q => q.kind))];
  if (err.length && qs.some(q => !KINDS[q.kind])) return { err, warn };
  const dup = {}; qs.forEach((q, i) => { if (['truefalse', 'oddone'].includes(q.kind)) return; const n = norm(q.answer); if (dup[n] !== undefined && q.kind !== 'choice') Wn(`questions ${dup[n] + 1} and ${i + 1} have the same answer`); dup[n] = i; });
  const ch = qs.filter(q => q.kind === 'choice'); if (ch.length > 3) for (let p = 0; p < 4; p++) if (ch.filter(q => q.correct === p).length > ch.length / 2) Wn(`the correct option is ${'ABCD'[p]} in more than half the questions: shuffle the options`);
  const tf = qs.filter(q => q.kind === 'truefalse'); if (tf.length > 3 && (tf.every(q => q.truth) || tf.every(q => !q.truth))) Wn('every statement has the same answer: mix true and false');
  const mustStage = qs.some(q => !KINDS[q.kind].list), layout = C.layout || (mustStage || qs.some(q => q.kind === 'picture') ? 'stage' : 'list');
  if (!['list', 'stage'].includes(layout)) E('layout must be list or stage'); if (layout === 'list' && mustStage) E(`${kinds.filter(k => !KINDS[k].list).join(', ')} needs "layout": "stage"`);
  if (layout === 'list') qs.forEach(q => { if (q.fact) Wn(`question ${q.i + 1}: "fact" only shows in the stage layout`); });
  const O = C.outro || {}, bonus = O.bonus ? prep({ answer: '?', ...O.bonus }, N, 'bonus') : null;
  if (bonus && !KINDS[bonus.kind]?.list) E('bonus: use a letters, scramble, emoji, flag or text question'); if (bonus) bonus.level = 2;
  const intro = C.intro || {}; let demo = null;
  if (intro.word) { demo = { answer: intro.word.toUpperCase(), kind: 'letters' }; demo.mask = (intro.mask || autoMask(demo.answer, 0, 3)).toUpperCase(); if (chars(demo.mask).length !== chars(demo.answer).length) E('intro: mask does not fit word'); }
  if (C.mascot && !['buddy', 'globe'].includes(C.mascot)) chk(C.mascot, 'mascot');

  // ── voice clips: <voice>/intro.wav, q1.wav, a1.wav … outro.wav ──
  const vdir = C.voice ? res(typeof C.voice === 'string' ? C.voice : C.voice.dir || 'voice') : null, voice = {};
  if (vdir) for (const n of ['intro', 'outro', ...qs.flatMap(q => [`q${q.i + 1}`, `a${q.i + 1}`])]) for (const x of ['wav', 'mp3', 'm4a', 'ogg']) { const f = path.join(vdir, `${n}.${x}`); if (fs.existsSync(f)) { const r = spawnSync(findFfmpeg(), ['-v', 'error', '-i', f, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); if (r.status) { E(`voice: cannot read ${n}.${x}`); break; } const b = r.stdout; voice[n] = { pcm: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - b.length % 4)) }; voice[n].dur = voice[n].pcm.length / 48000; break; } }
  if (vdir && !Object.keys(voice).length) Wn(`voice is on, but ${vdir} holds no clips (intro, q1, a1 … outro): make them with scripts/voice.py`);

  // ── timeline ──
  const bpm = C.bpm || ({ arcade: 150, chill: 104 }[C.music] ?? 140), B = 60 / bpm, BAR = 4 * B, pace = { fast: .85, normal: 1, slow: 1.35 }[C.pace || 'normal'] ?? (+C.pace || 1), even = b => Math.ceil(b / 2 - 1e-6) * 2;
  let beat = Math.max(4, even(((voice.intro?.dur || 0) + .15) / B)); const introBeats = beat;
  for (const q of qs) {
    const D = KINDS[q.kind], fin = q.i === N - 1 && C.finale !== false, vq = voice[`q${q.i + 1}`]?.dur || 0, va = voice[`a${q.i + 1}`]?.dur || 0;
    const text = [q.question, q.kind === 'choice' ? q.options.join(' ') : '', (q.clues || []).join(' ')].join(' '), read = D.read ? readTime(text) + (q.kind === 'clues' ? .5 * q.clues.length : .3) : 0;
    q.need = Math.max((read + D.think[q.level]) * pace, D.read ? readTime(text) + 1.5 : 0, vq ? vq + 1.2 + (fin ? 2 * B : 0) : 0, q.hint ? (readTime(q.hint) + 1.4) * 1.56 : 0, 6 * B);
    q.revBeats = Math.max(2, even(Math.max(q.fact ? readTime(q.fact) + 1.5 : 0, va ? va + .25 : 0, layout === 'stage' ? 1.25 : 0) / B));
    q.beats = q.beats || Math.max(8, even(q.need / B + q.revBeats)); q.think = q.beats - q.revBeats; if (q.think < 4) { E(`question ${q.i + 1}: beats is too short`); q.think = 4; }
    q.t0 = beat * B; beat += q.beats; q.rev = q.t0 + q.think * B; q.fly = q.rev + (q.revBeats - 1) * B; q.land = q.rev + (q.revBeats - .5) * B; q.t1 = q.t0 + q.beats * B; q.fin = fin; q.hintAt = q.hint ? q.t0 + Math.min(3.5, q.think / 2.8) * B : null;
    if (q.think * B < readTime(text) + 1.5 - .05 && D.read) Wn(`question ${q.i + 1}: ${(q.think * B).toFixed(1)} s is too short to read it (needs ${(readTime(text) + 1.5).toFixed(1)} s): remove "beats" or shorten it`);
    if (q.hint && q.rev - q.hintAt < readTime(q.hint) + 1.2) Wn(`question ${q.i + 1}: the hint is on screen too briefly, shorten it`);
    if (q.kind === 'clues' && vq) { const L = [q.question || '', ...q.clues].map(x => x.length + 4), s = L.reduce((a, b) => a + b, 0); q.clueAt = q.clues.map((c, j) => q.t0 + (j ? .05 + vq * L.slice(0, j + 1).reduce((a, b) => a + b, 0) / s : 0)); }
    else if (q.kind === 'clues') q.clueAt = q.clues.map((c, j) => { const w = q.clues.map(x => readTime(x) + .7), s = w.reduce((a, b) => a + b, 0), span = (q.think * B - D.think[q.level] * pace * .8); return q.t0 + Math.round(w.slice(0, j).reduce((a, b) => a + b, 0) / s * span / B * 2) / 2 * B; });
  }
  const cta = O.cta || (bonus ? 'Comment your answer' : 'Comment your score'), title2 = O.title || ['How many', 'did you get?'];
  const recap = beat * B, bon = recap + BAR, tail = even(Math.max(8 * B, readTime(cta) + 2.1, voice.outro ? voice.outro.dur + .4 : 0) / B), dur = bon + tail * B;
  const T = { bpm, B, BAR, intro: { end: introBeats * B, gaps: [], nums: qs.map((q, i) => (introBeats - 2 + i * 1.25 / N) * B), pull: (introBeats - 1) * B, tabs: [], out: (introBeats - .38) * B }, recap, bonus: bon, dur, pips: qs.map((q, i) => recap + i * BAR / Math.max(12, N * 1.2)), tail };
  const runs = []; for (const q of qs) { const r = runs.at(-1); if (r && r.l === q.level) r.b = q; else runs.push({ l: q.level, a: q, b: q }); } T.runs = runs.length > 1 && C.levels !== false ? runs : []; T.runs.forEach((r, j) => r.pop = T.intro.pull + j * B / 3);
  if (demo) { let g = 0; const n = chars(demo.mask).filter(c => c === '_').length; T.intro.gaps = chars(demo.mask).filter(c => c === '_').map(() => (introBeats - 2 + (n > 1 ? g++ / (n - 1) * .5 : 0)) * B); }

  const ev = [], add = (t, type, o = {}) => ev.push({ t, type, ...o });
  if (voice.intro) add(.08, 'voice', { clip: 'intro' });
  T.intro.gaps.forEach((t, k) => add(t, 'letter', { k })); T.intro.nums.forEach((t, k) => add(t, 'num', { k })); add(T.intro.pull, 'pull'); T.runs.forEach((r, k) => add(r.pop, 'tab', { k }));
  for (const q of qs) {
    const lv = q.level, fresh = q.i > 0 && qs[q.i - 1].level !== lv; if (fresh) add(q.t0, 'level', { lv, up: lv > qs[q.i - 1].level });
    const items = q.kind === 'letters' || q.kind === 'scramble' ? chars(q.answer).length : q.kind === 'emoji' ? chars(q.emoji || '').filter(isEmoji).length : q.kind === 'choice' || q.kind === 'truefalse' ? q.options.length + 1 : 1;
    add(q.t0, 'question', { i: q.i, lv, beats: q.beats, think: q.think, n: items, fin: q.fin }); if (voice[`q${q.i + 1}`]) add(q.t0 + .12, 'voice', { clip: `q${q.i + 1}` });
    const hush = q.fin ? q.think - 2 : 1e9;
    for (let b = 0; b < q.think; b++) { if (b >= hush) { if (b === hush) { add(q.t0 + b * B, 'heart'); add(q.t0 + (b + .75) * B, 'heart'); add(q.t0 + b * B, 'hush'); } continue; } add(q.t0 + b * B, 'tick', { b, left: q.think - b }); if (q.think - b <= 2) add(q.t0 + (b + .5) * B, 'tick', { b, left: q.think - b }); }
    (q.clueAt || []).slice(1).forEach((t, k) => add(t, 'clue', { k })); if (q.hint) add(q.hintAt, 'hint');
    add(q.rev, 'reveal', { i: q.i, lv, big: q.fin ? 1 : 0, beats: q.revBeats, voiced: !!voice[`a${q.i + 1}`] }); if (voice[`a${q.i + 1}`]) add(q.rev + .1, 'voice', { clip: `a${q.i + 1}` });
    if (layout === 'list') add(q.fly, 'fly', { i: q.i }); add(q.land, layout === 'list' ? 'land' : 'dot', { i: q.i });
  }
  T.pips.forEach((t, k) => add(t, 'pip', { k })); add(recap, 'recap'); add(bon, 'bonus'); add(bon + .5 * B, 'pill'); if (voice.outro) add(bon + .1, 'voice', { clip: 'outro' });
  ev.sort((a, b) => a.t - b.t); T.ev = ev;
  if (dur > 90) Wn(`the video is ${dur.toFixed(0)} s; short feeds do best under 60 s (fewer questions, or "pace": "fast")`);
  return { C, dir, theme, pattern, layout, N, qs, bonus, demo, voice, cta, title2, T, err, warn, kinds, hook: intro.hook ?? `Get all ${N}?`, labels: { easy: 'EASY', medium: 'MEDIUM', hard: 'HARD', bonus: 'BONUS', ...(C.labels || {}) } };
}
