#!/usr/bin/env node
// Quiz video maker.  node quiz.mjs setup | check <content.json> | preview <content.json> [--at 3.2,7] | render <content.json> [--out film.mp4]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn, spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
import { setup, canvasLib, findFfmpeg } from '../engine/util.mjs';
const [cmd, file, ...rest] = process.argv.slice(2), opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; }, FPS = 30, me = fileURLToPath(import.meta.url);
const die = m => { console.error(m); process.exit(1); };
if (!['setup', 'check', 'preview', 'render', '_part'].includes(cmd) || (cmd !== 'setup' && !file)) die('usage: node quiz.mjs setup | check <content.json> | preview <content.json> [--at 3.2,7] [--out sheet.jpg] | render <content.json> [--out film.mp4] [--workers n]');
if (cmd === 'setup') { try { setup(); } catch (e) { die(String(e.message || e)); } process.exit(0); }
if (!fs.existsSync(file)) die('not found: ' + file);
try { setup(true); } catch (e) { die(String(e.message || e)); }
const { loadPlan } = await import('../engine/plan.mjs'), { makeFilm } = await import('../engine/draw.mjs');
let P; try { P = loadPlan(file); } catch (e) { die(e instanceof SyntaxError ? `content.json is not valid JSON: ${e.message}` : e.stack); }
if (P.err.length) die('Fix these first:\n' + P.err.map(m => '  ✗ ' + m).join('\n') + (P.warn.length ? '\n' + P.warn.map(m => '  ! ' + m).join('\n') : ''));
let film; try { film = await makeFilm(P); } catch (e) { die(/^(could not|cannot read)/.test(e.message) ? '  ✗ ' + e.message : e.stack); }
const { T, qs } = P;

if (cmd === '_part') {                                      // one slice of the film, straight into its own ffmpeg
  const [a, b, out] = [+rest[0], +rest[1], rest[2]], ff = spawn(findFfmpeg(), ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-r', String(FPS), '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-threads', '2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  let bad = null, dark = 0; ff.stdin.on('error', e => bad ??= e); const done = new Promise(r => ff.on('close', r));
  for (let f = a; f < b && !bad; f++) { film.render(f / FPS); const px = Buffer.from(film.canvas.data()); let mx = 0; for (let i = 0; i < px.length; i += 40004) mx = Math.max(mx, px[i], px[i + 1], px[i + 2]); if (mx < 14) dark++; if (!ff.stdin.write(px)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), done]); }
  ff.stdin.end(); const code = await done; await new Promise(r => process.send ? process.send({ dark }, r) : r()); process.exit(code ? 1 : 0);
}

// draw every scene once, so texts that do not fit are found before a render
for (const q of qs) { film.render(q.rev - .3); film.render(q.rev + .2); film.render(q.fly + .1); } film.render(.1); film.render(T.recap + 1); film.render(T.dur - .1);
const notes = [...P.warn, ...new Set(film.audit)];
const report = () => { console.log(`${P.C.title}: ${qs.length} questions (${P.kinds.join(', ')}), ${P.layout} layout, ${T.dur.toFixed(1)} s`); for (const q of qs) console.log(`  ${String(q.i + 1).padStart(2)}  ${['easy', 'medium', 'hard'][q.level].padEnd(6)} ${(q.think * T.B).toFixed(1)} s  ${(q.mask || q.scrambled || (q.kind === 'emoji' ? q.emoji : q.question) || q.emoji || q.flag || q.effect || q.clues?.[0] || '').slice(0, 46).padEnd(46)} → ${q.answer}`); if (P.bonus) console.log(`  bonus (answer never shown): ${P.bonus.mask || P.bonus.scrambled || P.bonus.emoji || P.bonus.question || P.bonus.flag} → ${P.bonus.answer}`); console.log(notes.length ? notes.map(m => '  ! ' + m).join('\n') : '  no problems found'); };

if (cmd === 'check') { report(); process.exit(0); }
if (cmd === 'preview') {
  const at = opt('at') ? opt('at').split(',').map(Number) : [.2, T.intro.pull + .5, ...qs.flatMap(q => [lerpT(q.t0, q.rev, .8), Math.min(q.rev + .4, P.layout === 'list' ? q.fly - .02 : 1e9)]), T.recap + T.BAR * .55, T.dur - .2]; function lerpT(a, b, k) { return a + (b - a) * k; }
  const one = at.length <= 3, w = one ? 540 : 270, h = w * 16 / 9, cols = Math.min(8, at.length), rows = Math.ceil(at.length / cols), S = film.createCanvas(cols * (w + 8) + 8, rows * (h + 34) + 8), x = S.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, S.width, S.height); x.imageSmoothingQuality = 'high'; x.font = '20px sans-serif';
  at.forEach((t, i) => { film.render(t); const X = 8 + (i % cols) * (w + 8), Y = 8 + (i / cols | 0) * (h + 34); x.drawImage(film.canvas, X, Y + 26, w, h); x.fillStyle = '#ccc'; x.fillText(t.toFixed(2) + ' s', X + 4, Y + 18); });
  const out = path.resolve(opt('out', path.join(P.dir, 'preview.jpg'))); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, S.toBuffer('image/jpeg', 90)); report(); console.log(out); process.exit(0);
}
// ── render: sound beside the picture, picture in parallel slices ──
const out = path.resolve(opt('out', path.join(P.dir, path.basename(file, '.json') + '.mp4'))), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-')), n = Math.round(T.dur * FPS), WK = Math.max(1, +opt('workers', Math.min(8, os.availableParallelism?.() || 4))), per = Math.ceil(n / WK), t0 = Date.now(); fs.mkdirSync(path.dirname(out), { recursive: true }); const kids = []; process.on('exit', () => { kids.forEach(c => c.exitCode === null && c.kill()); fs.rmSync(tmp, { recursive: true, force: true }); }); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1)); report();
const parts = [...Array(WK)].map((_, i) => [i * per, Math.min(n, (i + 1) * per), path.join(tmp, `p${i}.mp4`)]).filter(p => p[0] < p[1]);  let dark = 0;
const jobs = parts.map(([a, b, f], i) => new Promise((ok, no) => { const c = spawn(process.execPath, [me, '_part', file, a, b, f], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); kids.push(c); c.on('message', k => { if (k.dark) dark += k.dark; }); c.on('exit', x => x ? no(new Error('a render slice failed')) : ok()); }));
const { makeSound } = await import('../engine/sound.mjs'), wav = path.join(tmp, 'mix.wav'); let snd;
try { [snd] = await Promise.all([makeSound(P, wav), ...jobs]); } catch (e) { die(/^music:/.test(e.message) ? '  ✗ ' + e.message : e.stack || String(e)); }
fs.writeFileSync(path.join(tmp, 'l.txt'), parts.map(p => `file '${path.basename(p[2])}'`).join('\n'));
const r = spawnSync(findFfmpeg(), ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'l.txt'), '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-aac_coder', 'fast', '-cutoff', '18000', '-b:a', '256k', '-movflags', '+faststart', out], { stdio: ['ignore', 'inherit', 'inherit'] }); if (r.status) die('ffmpeg could not join the film');
const cover = out.replace(/\.\w+$/, '-cover.jpg'), cq = qs.at(-1); film.render(cq.t0 + Math.min(.9, cq.think * T.B * .3)); fs.writeFileSync(cover, film.canvas.toBuffer('image/jpeg', 93));
const run = (...a) => spawnSync(findFfmpeg(), ['-hide_banner', '-nostats', '-i', out, ...a, '-f', 'null', '-']).stderr.toString(), m = run('-vn', '-af', 'ebur128=peak=true'), I = m.match(/I:\s+(-?[\d.]+) LUFS/g)?.at(-1).replace(/I:\s+/, ''), pk = +(m.match(/Peak:\s+(-?[\d.]+)/g)?.at(-1).split(/\s+/)[1] ?? 0), got = (spawnSync(findFfmpeg(), ['-v', 'error', '-i', out, '-map', '0:v', '-c', 'copy', '-f', 'framecrc', '-'], { maxBuffer: 1 << 26 }).stdout.toString().match(/^\d+,/gm) || []).length, bad = [];
if (got !== n) bad.push(`the file holds ${got} of ${n} frames`); if (dark) bad.push(`${dark} black frames`); if (pk > -.9) bad.push(`sound peaks at ${pk} dB`);
console.log(`${out}\n${cover}\n${T.dur.toFixed(1)} s, 1080x1920, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, sound ${I}, peak ${pk} dB, rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s\n${bad.length ? 'LOOK AT THIS: ' + bad.join('; ') : 'file checks passed'}`);
