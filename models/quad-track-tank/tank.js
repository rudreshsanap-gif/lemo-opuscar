// Quad-track tank: an original cartoon tank, modelled entirely in code.
// buildTank() returns a THREE.Group with named, separately movable parts.
// Axes: +Y up, +Z forward, +X the tank's left. One unit is about half a metre.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const PALETTES = {
  Lagoon:   { body: '#27a59b', trim: '#fff1d6', accent: '#ff5d3b', flag: '#ff5d3b', cloth: '#ffc23d', glow: '#a6fff4' },
  Brick:    { body: '#d9482f', trim: '#ffe9cf', accent: '#2b7f9e', flag: '#2b7f9e', cloth: '#f2b632', glow: '#fff3a0' },
  Plum:     { body: '#6d4bb8', trim: '#e9e2ff', accent: '#ff8a2b', flag: '#ff8a2b', cloth: '#35b7a6', glow: '#b8f7ff' },
  Moss:     { body: '#6f8f3a', trim: '#f3ecc8', accent: '#e2572b', flag: '#e2572b', cloth: '#8a5a3c', glow: '#ffe27a' },
};
export const FIXED = { steel: '#93a1ad', dark: '#39434d', ink: '#161b20', tread: '#ffffff' };

const { PI, sin, cos, abs, sign, pow, sqrt, atan2, hypot, round } = Math;
let nextId = 1;

/* ---------- geometry helpers ---------- */
// toCreasedNormals joins points closer than 0.01, wider than our bevels, so work at 50 times the size.
// Zero-area triangles go. With flat set, faces square to X keep a flat normal, so bevels don't bend them.
const creased = (g, angle, flat = false) => {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, keep = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const tri = (q, i) => { A.fromBufferAttribute(q, i); B.fromBufferAttribute(q, i + 1).sub(A); C.fromBufferAttribute(q, i + 2).sub(A); return B.cross(C); };
  for (let i = 0; i < p.count; i += 3) if (tri(p, i).length() > 1e-8) for (let k = i; k < i + 3; k++) keep.push(p.getX(k) * 50, p.getY(k) * 50, p.getZ(k) * 50);
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); o.computeVertexNormals();
  const c = toCreasedNormals(o, angle), q = c.attributes.position, n = c.attributes.normal;
  if (flat) for (let i = 0; i < q.count; i += 3) { const x = q.getX(i); if (abs(q.getX(i + 1) - x) + abs(q.getX(i + 2) - x) < .01) for (let k = i; k < i + 3; k++) n.setXYZ(k, sign(x), 0, 0); }
  return c.scale(.02, .02, .02);
};
const box = (w, h, d, r = 0.04, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
// Turned part along +X. profile: [x, radius] pairs.
const turn = (profile, seg = 36, crease = 0.6) => {
  const g = new THREE.LatheGeometry(profile.map(([x, r]) => new THREE.Vector2(Math.max(r, 0.0001), x)), seg);
  g.rotateZ(-PI / 2);
  return creased(g, crease);
};
const turnY = (p, seg, c) => turn(p, seg, c).rotateZ(PI / 2);   // along +Y
const turnZ = (p, seg, c) => turn(p, seg, c).rotateY(-PI / 2);  // along +Z
// Solid drum with softened edges, along +X, centred.
const drumP = (r, w, b = 0.03) => [[-w / 2, 0], [-w / 2, r - b], [-w / 2 + b * .3, r - b * .3], [-w / 2 + b, r], [w / 2 - b, r], [w / 2 - b * .3, r - b * .3], [w / 2, r - b], [w / 2, 0]];
const tubeOf = (pts, r, seg = 24, rs = 8, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', 0.4), seg, r, rs, closed);
// Side profile in (z, y), pulled along X to width w, centred, with rounded edges.
const slab = (pts, w, bevel = 0.05, holes = []) => {
  const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  holes.forEach(h => s.holes.push(h));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 20 });
  g.translate(0, 0, -(w - 2 * bevel) / 2);
  g.rotateY(-PI / 2);
  return creased(g, 0.55, true);
};
// Rounded polygon as a Shape.
const roundPoly = (pts, r) => {
  const s = new THREE.Shape(), n = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], rr = p[2] ?? r;
    const la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]);
    const A = [p[0] + (a[0] - p[0]) / la * rr, p[1] + (a[1] - p[1]) / la * rr], B = [p[0] + (b[0] - p[0]) / lb * rr, p[1] + (b[1] - p[1]) / lb * rr];
    i ? s.lineTo(...A) : s.moveTo(...A);
    s.quadraticCurveTo(p[0], p[1], ...B);
  });
  s.closePath();
  return s;
};

/* ---------- scene helpers ---------- */
const node = (name, parent, pos = [0, 0, 0], explode = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.name = name; g.position.set(...pos);
  g.userData = { bins: {}, explode };
  parent?.add(g);
  return g;
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
// Put a piece into a node: mat is a material key, at is position, rot is Euler XYZ.
const put = (n, mat, geo, at = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1], id) => {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  M.compose(new THREE.Vector3(...at), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...scl));
  g.applyMatrix4(M);
  if (scl[0] * scl[1] * scl[2] < 0) { // mirrored: put the winding back
    for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) {
      const t = [a.getX(i), a.getY(i), a.getZ(i)];
      a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...t);
    }
  }
  g.setAttribute('partId', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(id ?? nextId++), 1));
  (n.userData.bins[mat] ??= []).push(g);
};
const bake = (root, mats) => root.traverse(n => {
  if (!n.userData.bins) return;
  for (const [k, list] of Object.entries(n.userData.bins)) {
    const m = new THREE.Mesh(mergeGeometries(list), mats[k]);
    m.name = `${n.name}_${k}`; m.userData.mat = k; m.castShadow = m.receiveShadow = true;
    n.add(m);
  }
  delete n.userData.bins;
});

/* ---------- track pod ---------- */
const TRI = { top: [0, 1.44, .46], low: .37, half: .62, W: .92, LIFT: .2 };

function beltPath() {
  const { top, low, half, LIFT } = TRI, base = low + LIFT;
  const c = [[top[0], top[1], top[2]], [half, base, low], [-half, base, low]].map(([u, v, r]) => ({ u, v, r: r + .05 }));
  const n = c.map((a, i) => {
    const b = c[(i + 1) % 3], D = hypot(b.u - a.u, b.v - a.v), d = [(b.u - a.u) / D, (b.v - a.v) / D], s = (a.r - b.r) / D, k = sqrt(1 - s * s);
    return [-d[1] * k + d[0] * s, d[0] * k + d[1] * s];
  });
  const P = [];
  c.forEach((a, i) => {
    const from = n[(i + 2) % 3], to = n[i], b = c[(i + 1) % 3];
    const a0 = atan2(from[1], from[0]); let a1 = atan2(to[1], to[0]); while (a1 > a0) a1 -= 2 * PI;
    for (let k = 0; k <= 40; k++) { const t = a0 + (a1 - a0) * k / 40; P.push([a.u + a.r * cos(t), a.v + a.r * sin(t), cos(t), sin(t)]); }
    for (let k = 1; k < 30; k++) { const f = k / 30; P.push([a.u + a.r * to[0] + (b.u + b.r * to[0] - a.u - a.r * to[0]) * f, a.v + a.r * to[1] + (b.v + b.r * to[1] - a.v - a.r * to[1]) * f, to[0], to[1]]); }
  });
  P.push(P[0]);
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = S.at(-1);
  return { L, at(s) {
    s = ((s % L) + L) % L; let i = 1; while (S[i] < s) i++;
    const f = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), A = P[i - 1], B = P[i], m = A.map((x, k) => x + (B[k] - x) * f), h = hypot(m[2], m[3]);
    return { z: m[0], y: m[1], rot: atan2(m[2] / h, m[3] / h) };
  } };
}

// One belt link: shoe, two slanted lugs that make a V, and an inner guide tooth. Coloured by vertex.
function linkGeometry(p) {
  const W = TRI.W, parts = [];
  const add = (g, col, id) => {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
    const n = g.attributes.position.count, c = new THREE.Color(col), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute('partId', new THREE.BufferAttribute(new Float32Array(n).fill(id), 1));
    parts.push(g);
  };
  add(box(W, .085, p * .9, .03, 1), '#4d5a66', 0);
  for (const s of [-1, 1]) {
    add(box(W * .5, .13, p * .42, .035, 1).rotateY(s * .3).translate(s * W * .245, .085, -.012), '#7b8b98', .31 + s * .1);
    add(box(.09, .11, p * .5, .03, 1).translate(s * W * .47, -.005, 0), '#2f3841', .55 + s * .1);
  }
  add(box(.11, .13, p * .42, .035, 1).translate(0, -.09, 0), '#2f3841', .77);
  return mergeGeometries(parts);
}

function wheel(name, parent, pos, r, side, o = {}) {
  const w = node(name, parent, pos), W = o.w ?? .6, h = W / 2;
  w.userData.radius = r;
  // Rubber or steel tyre, then a dished face on the outer side.
  put(w, o.tyre ?? 'dark', turn([[-h, r * .5], [-h, r - .04], [-h + .04, r], [h - .04, r], [h, r - .04], [h, r * .82], [h - .05, r * .78], [h - .05, 0]], 40), [0, 0, 0], side < 0 ? [0, PI, 0] : [0, 0, 0]);
  put(w, 'steel', turn(drumP(r * .72, .04, .015), 32), [-side * h, 0, 0]);
  const f = (mat, prof, seg) => put(w, mat, turn(prof, seg), [0, 0, 0], side < 0 ? [0, PI, 0] : [0, 0, 0]);
  f('trim', [[h - .06, r * .78], [h - .005, r * .76], [h - .005, r * .62], [h - .07, r * .56]], 40);
  f('accent', [[h - .07, r * .57], [h - .055, r * .34]], 40);
  if (o.spokes) for (let i = 0; i < o.spokes; i++) {
    const a = i / o.spokes * 2 * PI;
    put(w, 'dark', turn(drumP(r * .085, .03, .008), 12), [side * (h - .05), cos(a) * r * .46, sin(a) * r * .46]);
  }
  if (o.teeth) for (let i = 0; i < o.teeth; i++) {
    const a = i / o.teeth * 2 * PI;
    for (const s of [-1, 1]) put(w, 'steel', box(.07, .13, .1, .025, 1), [s * h * .72, cos(a) * (r + .03), sin(a) * (r + .03)], [a, 0, 0]);
  }
  return w;
}

function pod(name, parent, x, z, side, k) {
  const g = node(name, parent, [x, 0, z], [side * 1.5, 0, sign(z) * .7]);
  g.scale.setScalar(k);
  const { top, low, half, LIFT } = TRI, by = low + LIFT;
  g.userData.wheels = [
    wheel(name + '_sprocket', g, [0, top[1], 0], top[2], side, { teeth: 11, spokes: 6, w: .56 }),
    wheel(name + '_wheel_front', g, [0, by, half], low, side, { spokes: 5 }),
    wheel(name + '_wheel_back', g, [0, by, -half], low, side, { spokes: 5 }),
  ];
  const mid = node(name + '_roller', g, [0, LIFT + .15, 0]); mid.userData.radius = .15;
  put(mid, 'steel', turn(drumP(.15, .56, .03), 24)); put(mid, 'dark', turn(drumP(.07, .6, .02), 16));
  g.userData.wheels.push(mid);

  // Three-armed frame over the wheel hubs.
  const fr = node(name + '_frame', g), X = side * .385, cy = .92;
  const arm = (u, v, r0, r1) => {
    const D = hypot(u, v), q = [u / D, v / D], n = [-q[1], q[0]];
    const s = new THREE.Shape(), a = atan2(q[1], q[0]);
    s.moveTo(n[0] * r0, n[1] * r0); s.absarc(0, 0, r0, a + PI / 2, a + PI * 1.5, false);
    s.lineTo(u - n[0] * r1, v - n[1] * r1); s.absarc(u, v, r1, a - PI / 2, a + PI / 2, false); s.closePath();
    return slab(s, .1, .025);
  };
  const id = nextId++;
  put(fr, 'body', arm(0, top[1] - cy, .2, .15), [X, cy, 0], [0, 0, 0], [1, 1, 1], id);
  for (const s of [-1, 1]) put(fr, 'body', arm(s * half, by - cy, .2, .13), [X, cy, 0], [0, 0, 0], [1, 1, 1], id);
  const cap = (r, y, zz) => {
    put(fr, 'trim', turn(drumP(r, .1, .025), 28), [X + side * .07, y, zz]);
    put(fr, 'accent', turn(drumP(r * .55, .08, .025), 6, .3), [X + side * .13, y, zz]);
  };
  cap(.14, top[1], 0); cap(.11, by, half); cap(.11, by, -half);
  put(fr, 'steel', turn(drumP(.15, .12, .03), 28), [X + side * .06, cy, 0]);
  put(fr, 'dark', turn(drumP(.08, .1, .02), 20), [X + side * .11, cy, 0]);
  // Axle into the hull.
  put(fr, 'steel', turn(drumP(.13, .8, .03), 24), [-side * .55, cy, 0]);
  put(fr, 'dark', turn(drumP(.2, .16, .04), 24), [-side * .5, cy, 0]);

  // Belt.
  const path = beltPath(), N = round(path.L / .262), geo = linkGeometry(path.L / N), base = nextId; nextId += N;
  g.userData.links = [...Array(N)].map((_, i) => {
    const q = geo.clone(), a = q.attributes.partId; for (let j = 0; j < a.count; j++) a.array[j] += base + i;
    const n = node(`${name}_link_${i}`, g); n.userData = { geo: q, i };
    return n;
  });
  g.userData.path = path; g.userData.pitch = path.L / N;
  return g;
}

/* ---------- turret surface: a soft loaf ---------- */
const T = { a: 1.36, c: 1.2, h: 1.32, k: .34, n: 3.1, m: 2.5 };
const ringAt = y => y < T.k ? .9 + .1 * pow(sin(y / T.k * PI / 2), .8) : pow(Math.max(0, 1 - pow((y - T.k) / (T.h - T.k), T.m)), 1 / T.m);
const zAt = (x, y) => T.c * pow(Math.max(0, pow(ringAt(y), T.n) - pow(abs(x / T.a), T.n)), 1 / T.n);
const xAt = (z, y) => T.a * pow(Math.max(0, pow(ringAt(y), T.n) - pow(abs(z / T.c), T.n)), 1 / T.n);
const yAt = (x, z) => { const R = pow(pow(abs(x / T.a), T.n) + pow(abs(z / T.c), T.n), 1 / T.n); return T.k + (T.h - T.k) * pow(Math.max(0, 1 - pow(R, T.m)), 1 / T.m); };
function loaf(y0, y1, grow = 0, lip = false) {
  const U = 96, ys = [];
  const V = 26, t0 = y0 < T.k ? 0 : Math.asin(pow((y0 - T.k) / (T.h - T.k), 1)), pos = [], idx = [];
  if (y0 < T.k) for (let i = 0; i < 8; i++) ys.push(y0 + (T.k - y0) * i / 8);
  const e = y1 >= T.h ? PI / 2 : Math.asin((y1 - T.k) / (T.h - T.k));
  for (let i = 0; i <= V; i++) ys.push(T.k + (T.h - T.k) * sin(t0 + (e - t0) * i / V));
  const rows = ys.map(y => [ringAt(y), y]);
  if (lip) rows.unshift([rows[0][0] - .06, rows[0][1] - .0], [rows[0][0] + .0, rows[0][1] - .0]);
  rows.forEach(([R, y]) => { for (let j = 0; j <= U; j++) {
    const t = j / U * 2 * PI, cs = cos(t), sn = sin(t), q = pow(pow(abs(cs), T.n) + pow(abs(sn), T.n), -1 / T.n);
    pos.push(cs * q * R * (T.a + grow), y + grow * .7, -sn * q * R * (T.c + grow));
  } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < U; j++) { const a = i * (U + 1) + j, b = a + U + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return creased(g, 0.7);
}

/* ---------- the tank ---------- */
export function buildTank(mats) {
  nextId = 1;
  const root = node('QuadTrackTank', null);
  const body = node('Body', root);

  /* pods */
  const pods = [['Pod_front_left', 1, 1.3, 1.12], ['Pod_front_right', -1, 1.3, 1.12], ['Pod_back_left', 1, -1.22, 1], ['Pod_back_right', -1, -1.22, 1]]
    .map(([n, s, z, k]) => pod(n, root, s * 1.62, z, s, k));

  /* hull */
  const hull = node('Hull', body);
  put(hull, 'body', slab(roundPoly([[-1.75, .72], [1.45, .62], [2.3, 1.16], [2.0, 1.98], [1.45, 2.3], [-1.75, 2.3], [-2.15, 1.7]], .12), 2.08, .07));
  put(hull, 'trim', slab(roundPoly([[-1.9, 2.25], [1.52, 2.25], [1.52, 2.4], [-1.9, 2.4]], .05), 2.26, .04));
  put(hull, 'dark', turnY([[-.1, 0], [-.1, 1.23], [.06, 1.23], [.06, 0]], 56), [0, 2.44, -.1]);
  for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; put(hull, 'steel', box(.09, .07, .09, .02, 1), [sin(a) * 1.24, 2.44, -.1 + cos(a) * 1.24], [0, a, 0]); }

  // Nose: grille between two lamps, on the sloped face.
  const slope = atan2(.3, .82), nose = (mat, g, x, y, z, r = [0, 0, 0]) => {
    const c = cos(slope), s = sin(slope); put(hull, mat, g.clone().rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).rotateX(-slope), [x, 1.57 + y * c + z * s, 2.15 - y * s + z * c]);
  };
  const frame = (w, h, t, r) => { const f = roundPoly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r); f.holes.push(roundPoly([[-w / 2 + t, -h / 2 + t], [w / 2 - t, -h / 2 + t], [w / 2 - t, h / 2 - t], [-w / 2 + t, h / 2 - t]], r * .6)); return slab(f, .14, .03).rotateY(PI / 2); };
  nose('trim', frame(.98, .56, .09, .12), 0, .02, .05);
  nose('ink', box(.86, .44, .04, .02), 0, .02, 0);
  for (let i = 0; i < 4; i++) nose('steel', box(.82, .055, .09, .025), 0, -.13 + i * .1, .05, [.5, 0, 0]);
  for (const s of [-1, 1]) {
    nose('dark', turnZ(drumP(.2, .16, .03), 32), s * .74, .04, .04);
    nose('trim', turnZ([[0, .2], [.14, .2], [.17, .185], [.17, .15], [.1, .14]], 32), s * .74, .04, .05);
    nose('glow', turnZ([[.08, .145], [.13, .11], [.155, 0]], 28), s * .74, .04, .05);
  }
  // Lower nose: winch slot and two tow rings.
  const low = atan2(.85, .54);
  const lower = (mat, g, x, y, z) => { const c = cos(low), s = sin(low); put(hull, mat, g.clone().rotateX(low), [x, .89 + y * c - z * s, 1.875 + y * s + z * c]); };
  lower('steel', box(.6, .26, .1, .05), 0, .08, .02); lower('ink', box(.44, .1, .1, .04), 0, .08, .04);
  for (const s of [-1, 1]) {
    lower('steel', box(.2, .24, .1, .04), s * .66, .1, .02);
    put(hull, 'accent', new THREE.TorusGeometry(.125, .038, 10, 26), [s * .66, .86, 2.09], [.35, PI / 2 * .0, 0]);
  }
  // Tail: louvres, lamps, spare wheel.
  const tail = (mat, g, x, y, z) => { const t = atan2(.4, .6), c = cos(t), s = sin(t); put(hull, mat, g.clone().rotateX(t), [x, 2.0 + y * c - z * s, -1.95 + y * s + z * c]); };
  for (let i = 0; i < 4; i++) tail('dark', box(1.3, .06, .12, .025), 0, -.18 + i * .12, -.02);
  for (const s of [-1, 1]) { tail('steel', box(.2, .3, .1, .04), s * .84, 0, -.03); tail('accent', box(.13, .2, .1, .04), s * .84, 0, -.07); }
  const spare = [0, 1.18, -2.07], tl = -atan2(.4, .98);
  put(hull, 'dark', turnZ([[-.12, .3], [-.12, .46], [-.07, .5], [.07, .5], [.12, .46], [.12, .3]], 40), spare, [tl, 0, 0]);
  put(hull, 'trim', turnZ([[-.09, 0], [-.09, .3], [-.05, .33]], 32), spare, [tl, 0, 0]);
  put(hull, 'accent', turnZ(drumP(.12, .14, .03), 6, .3), [0, 1.16, -2.17], [tl, 0, 0]);
  // Side stowage and a step, between the front and back tracks.
  for (const s of [-1, 1]) {
    const x = s * 1.6;
    put(hull, 'trim', box(1.0, .46, .84, .08, 3), [x, 2.12, .02]);
    put(hull, 'body', box(1.06, .13, .9, .05), [x, 2.36, .02]);
    put(hull, 'dark', box(.05, .15, .13, .02), [s * 2.12, 2.24, .02]);
    put(hull, 'accent', box(.05, .05, .42, .02), [s * 2.11, 2.05, .02]);
    put(hull, 'steel', tubeOf([[s * 1.02, 1.62, .2], [s * 1.5, 1.6, .2], [s * 1.62, 1.56, .2], [s * 1.62, 1.56, -.16], [s * 1.5, 1.6, -.16], [s * 1.02, 1.62, -.16]], .035, 40));
    // Exhaust: bent pipe with a dark mouth.
    put(hull, 'steel', tubeOf([[s * .8, 2.3, -1.68], [s * .8, 2.46, -1.7], [s * .84, 2.6, -1.86], [s * .88, 2.62, -2.3]], .1, 24, 18));
    put(hull, 'dark', turnY(drumP(.15, .1, .03), 24), [s * .8, 2.42, -1.68]);
    put(hull, 'ink', new THREE.CircleGeometry(.075, 20), [s * .88, 2.62, -2.304], [0, PI, 0]);
  }
  // Deck bolts.
  for (const s of [-1, 1]) for (const z of [1.38, .98, -1.32]) put(hull, 'steel', turnY(drumP(.045, .05, .012), 6, .3), [s * 1.0, 2.41, z]);

  /* mudguards */
  pods.forEach((p, i) => {
    const k = p.scale.x, r = .76 * k, t = .1, s = sign(p.position.x), f = node(p.name.replace('Pod', 'Mudguard'), body, [p.position.x, 1.44 * k, p.position.z], [s * .9, .9, sign(p.position.z) * .45]);
    const arc = (r0, r1, a0, a1) => { const q = new THREE.Shape(); q.absarc(0, 0, r1, a0, a1, false); q.absarc(0, 0, r0, a1, a0, true); q.closePath(); return q; };
    const fwd = p.position.z > 0, a0 = fwd ? .1 : .52, a1 = fwd ? PI - .62 : PI - .1;
    put(f, 'body', slab(arc(r, r + t, a0, a1), 1.1 * k, .035));
    put(f, 'trim', slab(arc(r - .05, r + t + .03, a0 - .05, a1 + .05), .1, .03), [s * .55 * k, 0, 0]);
    put(f, 'body', box(.14, .5, .5, .05), [-s * .55 * k, r * .72, 0]);
    // Rubber flap at the outer end.
    const e = fwd ? a0 : a1;
    const o = fwd ? 1 : -1; put(f, 'dark', box(1.0 * k, .3, .06, .025), [0, sin(e) * (r + t / 2) - .1, cos(e) * (r + t / 2) + o * .05], [-o * .45, 0, 0]);
    // Warning chevrons on top of the front pair, bolts on the back pair.
    if (fwd) for (let j = 0; j < 3; j++) { const a = .75 + j * .2; for (const q of [-1, 1]) put(f, 'accent', box(.36, .02, .075, .008), [q * .16, sin(a) * (r + t + .004), cos(a) * (r + t + .004)], [PI / 2 - a, q * .5, 0]); }
    else for (let j = 0; j < 4; j++) { const a = .8 + j * .5; put(f, 'steel', turnY(drumP(.04, .05, .012), 6, .3), [s * .38, sin(a) * (r + t + .01), cos(a) * (r + t + .01)], [PI / 2 - a, 0, 0]); }
  });

  /* turret */
  const tur = node('Turret', body, [0, 2.54, -.1], [0, 1.5, 0]);
  tur.scale.setScalar(1.13);
  put(tur, 'body', loaf(0, T.h));
  put(tur, 'trim', loaf(.93, T.h, .035, true));
  put(tur, 'dark', turnY([[-.04, 0], [-.04, 1.0], [.05, 1.05]], 48));
  // Belt line around the bulge.
  const rim = []; for (let i = 0; i < 80; i++) { const t = i / 80 * 2 * PI, q = pow(pow(abs(cos(t)), T.n) + pow(abs(sin(t)), T.n), -1 / T.n); rim.push([cos(t) * q * (T.a + .004), .3, sin(t) * q * (T.c + .004)]); }
  put(tur, 'trim', tubeOf(rim, .036, 160, 8, true));

  // The eye: one big lamp under a hood, on the tank's right cheek.
  const ex = -.56, ey = .7, ez = zAt(ex, ey) - .02;
  put(tur, 'dark', turnZ([[-.35, .47], [.12, .47], [.16, .44], [.16, .3]], 48), [ex, ey, ez]);
  put(tur, 'steel', turnZ([[.1, .43], [.24, .43], [.28, .4], [.28, .355], [.2, .345]], 48), [ex, ey, ez]);
  put(tur, 'glow', turnZ([...Array(9)].map((_, i) => [.19 + .11 * sin(i / 8 * PI / 2), .35 * cos(i / 8 * PI / 2)]), 44), [ex, ey, ez]);
  const hood = new THREE.Shape(); hood.absarc(0, 0, .57, -.1, PI + .1, false); hood.absarc(0, 0, .48, PI + .1, -.1, true); hood.closePath();
  put(tur, 'accent', slab(hood, .44, .03).rotateY(PI / 2), [ex, ey, ez + .16], [.14, 0, -.16]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .5; put(tur, 'steel', turnZ(drumP(.025, .04, .008), 6, .3), [ex + cos(a) * .392, ey + sin(a) * .392, ez + .285]); }

  // The gun, on the other cheek, pitches on its own node.
  const gx = .56, gy = .6, gz = zAt(gx, gy) - .1;
  put(tur, 'trim', turnZ([[-.2, .5], [.13, .5], [.19, .46], [.19, .3]], 44), [gx, gy, gz]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; put(tur, 'steel', turnZ(drumP(.03, .05, .01), 6, .3), [gx + cos(a) * .44, gy + sin(a) * .44, gz + .19]); }
  put(tur, 'ink', turnZ([[.13, .33], [.13, 0]], 32), [gx, gy, gz]);
  const gun = node('Gun', tur, [gx, gy, gz + .06], [0, 0, 1.3]);
  put(gun, 'dark', new THREE.SphereGeometry(.36, 40, 24));
  put(gun, 'body', turnZ([[.1, .26], [.52, .245], [.56, .22], [.56, .1]], 40));
  put(gun, 'steel', turnZ([[.4, .185], [1.1, .175]], 36));
  put(gun, 'accent', turnZ([[.66, .17], [.66, .21], [.68, .225], [.76, .225], [.78, .21], [.78, .17]], 36));
  put(gun, 'body', turnZ([[.96, .16], [.98, .24], [1.02, .27], [1.3, .3], [1.34, .285], [1.34, .2], [1.12, .185]], 40));
  put(gun, 'ink', turnZ([[1.17, .196], [1.17, 0]], 32), [0, 0, 0]);
  put(gun, 'steel', box(.12, .14, .3, .04), [0, .24, .34]);

  // Side vents and launch tubes on the left cheek, horn behind.
  const vx = xAt(.15, .62);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(tur, 'ink', box(.05, .055, .5, .02), [s * (xAt(-.02, .5 + i * .13) + .0), .5 + i * .13, -.02], [0, 0, s * .1]);
  for (let i = 0; i < 3; i++) {
    const at = [1.24 + .03 * i, .66, .92 - i * .2], r = [-.55, .75, 0];
    put(tur, 'steel', turnZ(drumP(.092, .4, .02), 24), at, r);
    put(tur, 'accent', turnZ(drumP(.07, .44, .03), 24), at, r);
  }
  put(tur, 'dark', box(.2, .1, .66, .04), [1.24, .52, .68], [0, .1, 0]);

  // Hatch, periscope, handles.
  const hx = -.42, hz = -.32, hy = yAt(hx, hz) + .02;
  put(tur, 'steel', turnY([[-.1, .47], [.05, .47], [.08, .44], [.08, .2]], 44), [hx, hy, hz]);
  put(tur, 'body', turnY([[.06, .4], [.13, .4], [.17, .36], [.2, .2], [.21, 0]], 44), [hx, hy, hz]);
  put(tur, 'steel', tubeOf([[-.17, 0, 0], [-.16, .1, 0], [.16, .1, 0], [.17, 0, 0]], .027, 24), [hx, hy + .18, hz], [0, .6, 0]);
  for (const s of [-1, 1]) put(tur, 'dark', box(.12, .1, .14, .03), [hx + s * .15, hy + .06, hz - .46]);
  const px = .32, pz = .34, py = yAt(px, pz);
  put(tur, 'dark', turnY(drumP(.18, .12, .03), 28), [px, py + .05, pz]);
  put(tur, 'body', box(.3, .3, .3, .07, 3), [px, py + .24, pz], [0, -.35, 0]);
  put(tur, 'glow', box(.2, .09, .06, .025), [px - .052, py + .28, pz + .143], [0, -.35, 0]);
  put(tur, 'accent', box(.34, .05, .36, .02), [px, py + .41, pz + .01], [0, -.35, 0]);

  // Rear basket with a bedroll and a can.
  const bz = -1.46;
  for (const y of [.36, .74]) put(tur, 'steel', tubeOf([[-1.02, y, -1.02], [-1.02, y, bz - .22], [-.94, y, bz - .32], [.94, y, bz - .32], [1.02, y, bz - .22], [1.02, y, -1.02]], .03, 60));
  for (const x of [-.98, -.5, 0, .5, .98]) put(tur, 'steel', tubeOf([[x, .3, -1.0], [x, .3, bz - .24], [x, .36, bz - .32], [x, .76, bz - .32]], .026, 30));
  put(tur, 'cloth', turn([[-.62, 0], [-.62, .2], [-.58, .25], [.58, .25], [.62, .2], [.62, 0]], 32), [-.32, .62, bz]);
  for (const x of [-.6, -.04]) put(tur, 'dark', turn([[-.04, .24], [-.04, .27], [.04, .27], [.04, .24]], 32), [x, .62, bz]);
  put(tur, 'ink', turn([[0, .16], [.004, .13]], 28), [.302, .62, bz]); put(tur, 'ink', turn([[0, .09], [.004, .06]], 24), [.302, .62, bz]);
  put(tur, 'accent', box(.4, .62, .3, .06, 3), [.64, .68, bz]); put(tur, 'trim', box(.28, .42, .32, .04), [.64, .64, bz]);
  put(tur, 'steel', tubeOf([[.54, .98, bz], [.55, 1.07, bz], [.73, 1.07, bz], [.74, .98, bz]], .028, 20)); 

  // Horn on a bracket, right flank.
  const hornAt = [-1.42, 1.02, -.5], hr = [-.12, -.3, 0];
  put(tur, 'steel', tubeOf([[-1.2, .74, -.5], [-1.42, .74, -.52], [-1.42, 1.0, -.52]], .04, 20));
  put(tur, 'trim', turnZ([[-.24, 0], [-.24, .1], [-.2, .12], [-.06, .12], [.02, .1], [.2, .15], [.36, .3], [.39, .3], [.39, .27], [.2, .1], [.1, .05], [.1, 0]], 36, .9), hornAt, hr);
  put(tur, 'accent', turnZ(drumP(.05, .12, .03), 16), [-1.42 - .06, 1.02 + .02, -.5 + .2], hr);

  /* whip antenna and pennant */
  const ant = node('Antenna', tur, [.84, yAt(.84, -.62), -.62], [.35, .8, -.25]);
  put(ant, 'dark', turnY(drumP(.12, .1, .03), 24), [0, .03, 0]);
  for (let i = 0; i < 4; i++) put(ant, 'steel', new THREE.TorusGeometry(.065, .022, 8, 20), [0, .12 + i * .05, 0], [PI / 2, 0, 0]);
  const whip = [[0, .06, 0], [.01, .55, -.01], [.04, 1.05, -.06], [.1, 1.5, -.17]];
  put(ant, 'ink', tubeOf(whip, .02, 30, 8));
  put(ant, 'accent', new THREE.SphereGeometry(.05, 16, 12), whip[3]);
  const fl = new THREE.PlaneGeometry(1, 1, 18, 1), fp = fl.attributes.position;
  for (let i = 0; i < fp.count; i++) { const u = fp.getX(i) + .5, v = fp.getY(i); fp.setXYZ(i, .02 + .05 * sin(u * 6.5) * u, v * .4 * (1 - u) - u * .05, -u * .8); }
  fl.computeVertexNormals(); fl.attributes.normal.setXYZ(18, 1, 0, 0); fl.attributes.normal.setXYZ(37, 1, 0, 0);
  put(ant, 'flag', fl, [.07, 1.27, -.1]);

  bake(root, mats);
  pods.forEach(p => p.userData.links.forEach(n => {
    const m = new THREE.Mesh(n.userData.geo, mats.tread); m.name = n.name + '_mesh'; m.userData.mat = 'tread'; m.castShadow = m.receiveShadow = true; n.add(m); delete n.userData.geo;
  }));

  const parts = { root, body, turret: tur, gun, antenna: ant, pods };
  // dist: how far the tank has rolled. turn: extra belt travel, opposite on each side.
  const drive = (dist, twist = 0) => pods.forEach(p => {
    const d = (dist + sign(p.position.x) * twist) / p.scale.x;
    p.userData.links.forEach(n => { const q = p.userData.path.at(n.userData.i * p.userData.pitch + d); n.position.set(0, q.y, q.z); n.rotation.x = q.rot; });
    p.userData.wheels.forEach(w => { w.rotation.x = d / w.userData.radius; });
  });
  const explode = t => root.traverse(n => { if (n.userData.explode && n !== root) { n.userData.home ??= n.position.clone(); n.position.copy(n.userData.home).addScaledVector(new THREE.Vector3(...n.userData.explode), t); } });
  drive(0);
  return { ...parts, drive, explode };
}
