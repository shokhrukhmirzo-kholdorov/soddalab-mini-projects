// Parts that are gathered into one mesh: every vertex has a color, a pattern coordinate and a material kind
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../shared/utils.js';

export const KIND = { wood: 0, leather: 1, textile: 2, boucle: 3, ceramic: 4, cat: 5, metal: 6, leaf: 7, paper: 8, floor: 9, linen: 10, led: 11, candle: 12, black: 13, panel: 14, gilt: 15 };
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _v = V3(), _n = V3(), _m3 = new THREE.Matrix3(), _c = new THREE.Color(), _e = new THREE.Euler();
export const place = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(_e.set(rx, ry, rz)), typeof s === 'number' ? V3(s, s, s) : s);

export class Batch {
  constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.q = []; this.t = []; this.i = []; this.r = mulberry32(seed); this.into = null; }
  // axis: direction of the fibres; uv: the pattern coordinate comes from uv; paint(p, n, c): changes the color; w(p): share of the swaying
  add(g, { kind = 0, color = 0xffffff, m = null, white = 'y', uv = null, paint = null, w = null, move = true } = {}) {
    const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, b = this.p.length / 3, mm = m && this.into ? new THREE.Matrix4().multiplyMatrices(this.into, m) : m || this.into;
    if (mm) _m3.getNormalMatrix(mm);
    const s = move ? [this.r() * 9, this.r() * 9, this.r() * 9] : [0, 0, 0], ay = mm && mm.determinant() < 0;
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k); _n.fromBufferAttribute(N, k); _c.set(color); if (paint) paint(_v, _n, _c);
      if (uv) this.q.push(T.getX(k) * uv[0], T.getY(k) * uv[1], s[0]);
      else { const { x, y, z } = _v; if (white === 'x') this.q.push(y + s[0], x + s[1], z + s[2]); else if (white === 'z') this.q.push(x + s[0], z + s[1], y + s[2]); else this.q.push(x + s[0], y + s[1], z + s[2]); }
      this.t.push(kind, w ? w(_v) : 0); this.c.push(_c.r, _c.g, _c.b);
      if (mm) { _v.applyMatrix4(mm); _n.applyMatrix3(_m3).normalize(); }
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
    }
    const I = g.index; if (I) for (let k = 0; k < I.count; k += 3) this.i.push(b + I.getX(k), b + I.getX(k + (ay ? 2 : 1)), b + I.getX(k + (ay ? 1 : 2)));
    else for (let k = 0; k < P.count; k += 3) this.i.push(b + k, b + k + (ay ? 2 : 1), b + k + (ay ? 1 : 2));
    g.dispose(); return this;
  }
  mesh(mat, { shadow = true, accepted = true } = {}) {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aQ', this.q, 3); f('aT', this.t, 2); g.setIndex(this.i);
    const o = new THREE.Mesh(g, mat); o.castShadow = shadow; o.receiveShadow = accepted; return o;
  }
}

// soft box: rounded edges, any bend; the ends are welded, so the shading is smooth
export function cushion(w, h, d, r, [a, b, c] = [6, 4, 6], bend = null) {
  let g = new THREE.BoxGeometry(2, 2, 2, a, b, c); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const P = g.attributes.position, z = (t) => Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.5), H = [w / 2, h / 2, d / 2], q = V3(), i = V3();
  for (let k = 0; k < P.count; k++) {
    q.set(z(P.getX(k)) * H[0], z(P.getY(k)) * H[1], z(P.getZ(k)) * H[2]);
    i.set(...[q.x, q.y, q.z].map((v, j) => Math.max(-(H[j] - r), Math.min(H[j] - r, v)))); q.sub(i); if (q.lengthSq() > 1e-12) q.setLength(r); q.add(i);
    if (bend) bend(q); P.setXYZ(k, q.x, q.y, q.z);
  }
  g.computeVertexNormals(); return g;
}
export const box = (w, h, d, r = .004) => cushion(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01), [3, 3, 3]);
export const smallPlank = (w, h, d) => new THREE.BoxGeometry(w, h, d);   // small ornament: a rounded edge would not show, 12 triangles are enough
// lathe profile: [[r, y], ...]; write a point twice for a sharp turn at an edge
export function lathe(pt, n = 32) { const g = new THREE.LatheGeometry(pt.map(([x, y]) => new THREE.Vector2(Math.max(x, 1e-5), y)), n); return g; }
export function wipe(pt, k = 4) { return new THREE.CatmullRomCurve3(pt.map((p) => V3(p[0], p[1], 0)), false, 'catmullrom', .4).getPoints(pt.length * k).map((p) => [Math.max(0, p.x), p.y]); }
export const pipe = (pt, r, n = 24, q = 8, isHidden = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt.map((p) => p.isVector3 ? p : V3(...p)), isHidden), n, r, q, isHidden);
// tapered leg: from top to bottom
export function foot(a, b, r1, r2, n = 14) { const A = V3(...a), B = V3(...b), g = new THREE.CylinderGeometry(r1, r2, A.distanceTo(B), n, 3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), A.clone().sub(B).normalize())); const o = A.add(B).multiplyScalar(.5); g.translate(o.x, o.y, o.z); return g; }
// a surface given as (u, v) -> point
export function surface(f, a, b) {
  const p = [], t = [], ix = [], o = V3(); for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { f(i / a, j / b, o); p.push(o.x, o.y, o.z); t.push(i / a, j / b); }
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const k = j * (a + 1) + i; ix.push(k, k + 1, k + a + 1, k + a + 1, k + 1, k + a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
