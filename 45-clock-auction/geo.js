// Geometry builder: a slab with chamfered edges, a faceted lathe body, merging into one material
import * as THREE from 'three';

// kinds of surface (material.js reads these numbers)
export const KIND = { brass: 0, chrome: 1, leather: 2, velvet: 3, wood: 4, black: 5, rope: 6, lamp: 7, sector: 8, toothed: 9, coin: 10, wax: 11 };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = new THREE.Color(), D2 = Math.PI * 2;
export const place = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s));

const buildGeo = (p, n) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  return g;
};
export const circle = (r, n, x = 0, y = 0, a0 = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a0 + i / n * D2), y + r * Math.sin(a0 + i / n * D2)]);
export function rounded(w, h, r, n = 5) {
  const q = [];
  for (const [x, y, a] of [[w / 2 - r, h / 2 - r, 0], [r - w / 2, h / 2 - r, 1], [r - w / 2, r - h / 2, 2], [w / 2 - r, r - h / 2, 3]])
    for (let i = 0; i <= n; i++) { const b = (a + i / n) * Math.PI / 2; q.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
  return q;
}
const surface = (k) => k.reduce((s, a, i) => { const b = k[(i + 1) % k.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

// the outline (and its holes) gets a thickness along z; b is the chamfer; the center is at z=0
export function slab(outer, hole, d, b = .01) {
  const K = [outer, ...hole].map((k, i) => ((surface(k) > 0) === (i === 0) ? k : [...k].reverse())), p = [], n = [], inside = [];
  for (const k of K) {
    const L = k.length, E = k.map((a, i) => { const c = k[(i + 1) % L], x = c[1] - a[1], y = a[0] - c[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const I = k.map((a, i) => { const e = E[i], f = E[(i + L - 1) % L], q = Math.max(.45, 1 + e[0] * f[0] + e[1] * f[1]); return [a[0] - (e[0] + f[0]) * b / q, a[1] - (e[1] + f[1]) * b / q]; });
    inside.push(I);
    const nor = (i, e) => { const a = E[i % L], c = E[(e + L) % L]; if (a[0] * c[0] + a[1] * c[1] < .82) return a; const x = a[0] + c[0], y = a[1] + c[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const q = Math.SQRT1_2, z1 = d / 2, z2 = d / 2 - b;
    const pull = (A, B, za, C2, D, zc, na, nb, nza, nzc) => {   // A,B (za) below, C2,D (zc) above
      const w = (v, z, m, nz) => { const s = nz ? q : 1; p.push(v[0], v[1], z); n.push(m[0] * s, m[1] * s, nz * q); };
      w(A, za, na, nza); w(B, za, nb, nza); w(D, zc, nb, nzc); w(A, za, na, nza); w(D, zc, nb, nzc); w(C2, zc, na, nzc);
    };
    for (let i = 0; i < L; i++) {
      const j = (i + 1) % L, na = nor(i, i - 1), nb = nor(i, i + 1);
      pull(k[i], k[j], -z2, k[i], k[j], z2, na, nb, 0, 0);
      if (b > 0) { pull(k[i], k[j], z2, I[i], I[j], z1, na, nb, 1, 1); pull(I[i], I[j], -z1, k[i], k[j], -z2, na, nb, -1, -1); }
    }
  }
  const vv = inside.map((k) => k.map((a) => new THREE.Vector2(a[0], a[1]))), U = THREE.ShapeUtils.triangulateShape(vv[0], vv.slice(1)), hm = vv.flat();
  for (const t of U) for (const [z, s] of [[d / 2, 1], [-d / 2, -1]]) for (const i of s > 0 ? t : [t[2], t[1], t[0]]) { p.push(hm[i].x, hm[i].y, z); n.push(0, 0, s); }
  return buildGeo(p, n);
}

// a body of revolution: [[radius, height], ...] from bottom to top (outer surface); the corners stay sharp
export function lathe(l, seg = 48, a0 = 0, a1 = D2) {
  const p = [], n = [], E = [];
  for (let i = 0; i < l.length - 1; i++) { const x = l[i + 1][1] - l[i][1], y = l[i][0] - l[i + 1][0], q = Math.hypot(x, y) || 1; E.push([x / q, y / q]); }
  const nor = (i, j) => { const a = E[i], b = E[j]; if (!b || a[0] * b[0] + a[1] * b[1] < .8) return a; const x = a[0] + b[0], y = a[1] + b[1], q = Math.hypot(x, y); return [x / q, y / q]; };
  const cs = Array.from({ length: seg + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / seg; return [Math.sin(a), Math.cos(a)]; });
  for (let i = 0; i < l.length - 1; i++) {
    const A = l[i], B = l[i + 1], na = nor(i, i - 1), nb = nor(i, i + 1);
    for (let j = 0; j < seg; j++) {
      const w = (P, m, c) => { p.push(P[0] * c[0], P[1], P[0] * c[1]); n.push(m[0] * c[0], m[1], m[0] * c[1]); };
      const c = cs[j], d = cs[j + 1];
      if (A[0] > 1e-6) { w(A, na, c); w(A, na, d); w(B, nb, d); }
      if (B[0] > 1e-6) { w(A, na, c); w(B, nb, d); w(B, nb, c); }
    }
  }
  return buildGeo(p, n);
}
export const arcProfile = (r, y, n = 14, a0 = -Math.PI / 2, a1 = Math.PI / 2, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.max(0, r * Math.cos(a)), y + r * k * Math.sin(a)]; });

// gathers many parts into one geometry with their color and kind
export class Assemble {
  constructor() { this.q = []; this.amount = 0; }
  add(geo, color, kind = 0, m = null) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) { g.applyMatrix4(m); if (m.determinant() < 0) throw new Error('teskari matritsa'); }
    C.set(color); this.q.push({ g, c: [C.r, C.g, C.b], kind }); this.amount += g.attributes.position.count;
    return this;
  }
  rod(a, b, r, color, kind = 0, seg = 12) {
    const d = b.clone().sub(a), l = d.length(), m = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1));
    return this.add(lathe([[r, 0], [r, l]], seg), color, kind, m);
  }
  ready() {
    const N = this.amount, P = new Float32Array(N * 3), M = new Float32Array(N * 3), K = new Float32Array(N * 3), T = new Float32Array(N); let o = 0;
    for (const { g, c, kind } of this.q) {
      const n = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3); M.set(g.attributes.normal.array, o * 3);
      for (let i = o; i < o + n; i++) { K[i * 3] = c[0]; K[i * 3 + 1] = c[1]; K[i * 3 + 2] = c[2]; T[i] = kind; }
      o += n; g.dispose();
    }
    const g = new THREE.BufferGeometry(), a = (n, l, k) => g.setAttribute(n, new THREE.BufferAttribute(l, k));
    a('position', P, 3); a('normal', M, 3); a('color', K, 3); a('aT', T, 1); g.computeBoundingSphere(); this.q = [];
    return g;
  }
}
