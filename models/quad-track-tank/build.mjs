// node build.mjs: writes dist/quad-track-tank.glb and dist/index.html (the viewer with the model code inside).
// Needs Playwright with Chromium, and THREE_DIR: the folder of an installed three@0.170.0 (npm i three@0.170.0).
// The page carries its own copy of three.js (MIT) in dist/lib, so it loads nothing but fonts from other sites.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = import.meta.dirname, dist = path.join(here, 'dist'); fs.mkdirSync(dist, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
export const serve = root => new Promise(r => { const s = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return a.writeHead(404).end(); a.writeHead(200, { 'content-type': type[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }).listen(0, '127.0.0.1', () => r(s)); });
export const local = async page => { const d = process.env.THREE_DIR; if (d) await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => r.fulfill({ path: path.join(d, new URL(r.request().url()).pathname.split('three@0.170.0/')[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } })); };
if (process.argv[1] === import.meta.filename) {
  const s = await serve(here), b = await chromium.launch(), page = await b.newPage(); await local(page);
  page.on('pageerror', e => console.error('page error:', e.message)); page.on('console', m => m.type() === 'error' && console.error(m.text()));
  await page.goto(`http://127.0.0.1:${s.address().port}/export.html`); await page.waitForFunction(() => window.__out, null, { timeout: 120000 });
  const o = await page.evaluate(() => window.__out); fs.writeFileSync(path.join(dist, 'quad-track-tank.glb'), Buffer.from(o.b64, 'base64'));
  console.log('triangles', o.tris, 'size', o.size.map(v => v.toFixed(2)).join(' x '), 'lowest y', o.min[1].toFixed(3), 'MB', (o.b64.length * .75 / 1e6).toFixed(2));
  await b.close(); s.close();
  const lib = { 'build/three.module.min.js': 'three.module.min.js', 'examples/jsm/geometries/RoundedBoxGeometry.js': 'geometries/RoundedBoxGeometry.js', 'examples/jsm/utils/BufferGeometryUtils.js': 'utils/BufferGeometryUtils.js', 'examples/jsm/controls/OrbitControls.js': 'controls/OrbitControls.js', LICENSE: 'LICENSE.txt' };
  for (const [a, z] of Object.entries(lib)) { const f = path.join(dist, 'lib', z); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.copyFileSync(path.join(process.env.THREE_DIR, a), f); }
  const code = fs.readFileSync(path.join(here, 'tank.js'), 'utf8').replace(/^export /gm, '');
  fs.writeFileSync(path.join(dist, 'index.html'), fs.readFileSync(path.join(here, 'viewer.html'), 'utf8').replace(/\/\*TANK\*\/[\s\S]*?\/\*END\*\//, () => code));
}
