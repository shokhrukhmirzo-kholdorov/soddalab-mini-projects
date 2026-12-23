// Geometry helpers: every object is added to one mesh
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), V = new THREE.Vector3(), Qn = new THREE.Quaternion(), Eu = new THREE.Euler(), C = new THREE.Color();
export const place = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(V.set(x, y, z).clone(), Qn.setFromEuler(Eu.set(rx, ry, rz)).clone(), new THREE.Vector3(s, s, s));

// aT = (kind, old 0/1/2, group, extra), aU = surface coordinate
export class Assembly {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.u = []; this.ix = []; }
  add(g, { kind, old = 0, group = -1, ex = 0, color = 0xffffff, m = null, exF = null, colorF = null, uvK = [1, 1] }) {
    const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, b = this.p.length / 3, mm = m || M.identity();
    N3.getNormalMatrix(mm); C.set(color);
    for (let i = 0; i < P.count; i++) {
      V.fromBufferAttribute(P, i); const e = exF ? exF(V) : ex, c = colorF ? colorF(i, V) : C;
      V.applyMatrix4(mm); this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z);
      this.c.push(c.r, c.g, c.b); this.t.push(kind, old, group, e);
      this.u.push(UV ? UV.getX(i) * uvK[0] : 0, UV ? UV.getY(i) * uvK[1] : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(b + i);
    return this;
  }
  finish() {
    const g = new THREE.BufferGeometry(), a = (n, d, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(d), k));
    a('position', this.p, 3); a('normal', this.n, 3); a('color', this.c, 3); a('aT', this.t, 4); a('aU', this.u, 2);
    g.setIndex(this.ix.length && this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.ix), 1) : new THREE.BufferAttribute(new Uint16Array(this.ix), 1));
    return g;
  }
}

// a box with soft corners and slightly swollen sides: a cushion, a seat, a piece of wood
export function cushion(w, h, d, r, pouf = 0, n = 10) {
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, h3 = [w / 2, h / 2, d / 2], q = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    const s = [P.getX(i), P.getY(i), P.getZ(i)]; let L = 0;
    for (let k = 0; k < 3; k++) { q[k] = Math.sin(s[k] * Math.PI / 2) * h3[k]; c[k] = Math.max(-h3[k] + r, Math.min(h3[k] - r, q[k])); q[k] -= c[k]; L += q[k] * q[k]; }
    L = Math.sqrt(L) || 1; const o = q.map((e, k) => c[k] + e / L * r);   // every point is on the surface: a corner is a sphere of radius r
    const f = o.map((e, k) => 1 - (e / h3[k]) ** 2);
    P.setXYZ(i, o[0] + Math.sign(o[0]) * pouf * .6 * f[1] * f[2], o[1] + Math.sign(o[1]) * pouf * f[0] * f[2], o[2] + Math.sign(o[2]) * pouf * f[0] * f[1]);
  }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m;
}

export const box = (w, h, d, r = 0, n = 5) => r ? cushion(w, h, d, r, 0, n) : new THREE.BoxGeometry(w, h, d);

// a turned body: profile [[r, y], ...]; with facet > 0 its surface has upright flutes
export function rotary(profile, seg = 48, facet = 0, deep = 0) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  if (facet) {
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 - deep * (1 - Math.abs(Math.sin(a * facet / 2)) ** .6); P.setX(i, x * k); P.setZ(i, z * k); }
    g.computeVertexNormals();
  }
  return g;
}

// smooth profile: a curve through the points
export const curveProfile = (pt, n = 24) => new THREE.CatmullRomCurve3(pt.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getPoints(n).map((p) => [Math.max(0, p.x), p.y]);

// a branch: a tube along the points that gets thinner
export function tube(pt, r0, r1, q = 6) {
  const c = new THREE.CatmullRomCurve3(pt), n = pt.length * 3, g = new THREE.TubeGeometry(c, n, 1, q), P = g.attributes.position, o = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= q; j++) { const k = i * (q + 1) + j; P.setXYZ(k, o.x + (P.getX(k) - o.x) * r, o.y + (P.getY(k) - o.y) * r, o.z + (P.getZ(k) - o.z) * r); } }
  return g;
}

// any surface: f(a, b) -> [x, y, z], a and b 0..1
export function surface(f, na, nb, toPixels = false) {
  const p = [], uv = [], ix = [];
  for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { p.push(...f(i / na, j / nb)); uv.push(i / na, j / nb); }
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; if (toPixels) ix.push(a, b, a + 1, b, b + 1, a + 1); else ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
