// Geometry helpers: every part is drawn with one material, the differences are in the vertex attributes.
// color: the color; the second attribute: (roughness, metalness, kind of pattern, occlusion)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const T = { plain: 0, leather: 1, rubber: 2, smooth: 3, ray: 4, disc: 5, screen: 6, carpet: 7, golden: 9 };
const colorOf = new THREE.Color();

export function paint(g, color, { r = .5, m = 0, kind = 0, ao = 1 } = {}) {
  const n = g.attributes.position.count, C = new Float32Array(n * 3), A = new Float32Array(n * 4);
  colorOf.set(color);
  for (let i = 0; i < n; i++) { C.set([colorOf.r, colorOf.g, colorOf.b], i * 3); A.set([r, m, kind, ao], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('aM', new THREE.BufferAttribute(A, 4));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aM'].includes(k)) g.deleteAttribute(k);
  return g;
}
export function merge(L) {
  let n = 0, k = 0;
  for (const g of L) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; }
  const A = { position: 3, normal: 3, color: 3, aM: 4 }, o = new THREE.BufferGeometry(), I = new Uint32Array(k);
  for (const [title, w] of Object.entries(A)) {
    const D = new Float32Array(n * w);
    let s = 0;
    for (const g of L) { D.set(g.attributes[title].array, s); s += g.attributes[title].array.length; }
    o.setAttribute(title, new THREE.BufferAttribute(D, w));
  }
  let s = 0, q = 0;
  for (const g of L) {
    const c = g.attributes.position.count, m = g.index ? g.index.count : c;
    for (let i = 0; i < m; i++) I[q++] = s + (g.index ? g.index.array[i] : i);
    s += c;
  }
  o.setIndex(new THREE.BufferAttribute(I, 1));
  return o;
}
export const duplicate = (g, M) => g.clone().applyMatrix4(M);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const place = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => _m.clone().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.setScalar(s));

// a profile turned around the z axis: [[radius, z], ...]
export const lathe = (P, seg = 64) => new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0], p[1])), seg).rotateX(Math.PI / 2);

export const box = (w, h, d, r = .01, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r);
// a tube through the points
export function tube(P, r, seg = 40, q = 8, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), closed), seg, r, q, closed);
}

// ---------- a mesh from an implicit surface (surface nets); normals and occlusion come from the field itself ----------
// symmetric: only half is computed, starting at a[2] = 0; the rest is mirrored in z
export function surface(f, a, b, h, symmetric = false) {
  const n = [0, 1, 2].map((k) => Math.max(2, Math.ceil((b[k] - a[k]) / h)) + 1), [nx, ny, nz] = n;
  const D = new Float32Array(nx * ny * nz), id = (i, j, k) => (i * ny + j) * nz + k, B = 4, receipt = h * B * 1.5;
  for (let i = 0; i < nx; i += B) for (let j = 0; j < ny; j += B) for (let k = 0; k < nz; k += B) {   // distant blocks are not computed
    const o = f(a[0] + (i + 1.5) * h, a[1] + (j + 1.5) * h, a[2] + (k + 1.5) * h), uz = Math.abs(o) > receipt;
    for (let p = i; p < Math.min(nx, i + B); p++) for (let q = j; q < Math.min(ny, j + B); q++) for (let s = k; s < Math.min(nz, k + B); s++) D[id(p, q, s)] = uz ? o : f(a[0] + p * h, a[1] + q * h, a[2] + s * h);
  }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], E = [];
  for (let c = 0; c < 8; c++) for (let e = 0; e < 3; e++) if (!(c >> e & 1)) E.push([c, c | 1 << e]);
  const d = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { d[c] = D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; if (d[c] < 0) m++; }
    if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, s = 0;
    for (const [p, q] of E) if ((d[p] < 0) !== (d[q] < 0)) { const t = d[p] / (d[p] - d[q]); x += (p & 1) + t * ((q & 1) - (p & 1)); y += (p >> 1 & 1) + t * ((q >> 1 & 1) - (p >> 1 & 1)); z += (p >> 2 & 1) + t * ((q >> 2 & 1) - (p >> 2 & 1)); s++; }
    V[id(i, j, k)] = P.length / 3; P.push(a[0] + (i + x / s) * h, a[1] + (j + y / s) * h, a[2] + (k + z / s) * h);
  }
  const pull = (q, w, e, r, t) => { if (q < 0 || w < 0 || e < 0 || r < 0) return; if (t) I.push(q, w, e, q, e, r); else I.push(q, e, w, q, r, e); };
  const nv = P.length / 3;
  if (symmetric) return mirror();
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    const o = D[id(i, j, k)] < 0;
    if (o !== D[id(i + 1, j, k)] < 0) pull(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], o);
    if (o !== D[id(i, j + 1, k)] < 0) pull(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], o);
    if (o !== D[id(i, j, k + 1)] < 0) pull(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], o);
  }
  return finish();
  function mirror() {
    const W = (i, j, k) => k < 0 ? (V[id(i, j, 0)] < 0 ? -1 : V[id(i, j, 0)] + nv) : V[id(i, j, k)];
    for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
      const o = D[id(i, j, k)] < 0;
      if (o !== D[id(i + 1, j, k)] < 0) pull(W(i, j - 1, k - 1), W(i, j, k - 1), W(i, j, k), W(i, j - 1, k), o);
      if (o !== D[id(i, j + 1, k)] < 0) pull(W(i - 1, j, k - 1), W(i - 1, j, k), W(i, j, k), W(i, j, k - 1), o);
      if (o !== D[id(i, j, k + 1)] < 0) pull(W(i - 1, j - 1, k), W(i, j - 1, k), W(i, j, k), W(i - 1, j, k), o);
    }
    return finish();
  }
  function finish() {
  const N = new Float32Array(P.length * (symmetric ? 2 : 1)), g = [0, 0, 0];
  for (let i = 0; i < P.length; i += 3) {
    { const v = grad(f, P[i], P[i + 1], P[i + 2], g), s = Math.max(-h, Math.min(h, v)) * .9; for (let k = 0; k < 3; k++) P[i + k] -= g[k] * s; }
    grad(f, P[i], P[i + 1], P[i + 2], g); N.set(g, i);
  }
  if (symmetric) {
    const m = I.length, seam = (v) => v >= nv;
    for (let i = 0; i < nv; i++) { P.push(P[i * 3], P[i * 3 + 1], -P[i * 3 + 2]); N[(nv + i) * 3] = N[i * 3]; N[(nv + i) * 3 + 1] = N[i * 3 + 1]; N[(nv + i) * 3 + 2] = -N[i * 3 + 2]; }
    for (let q = 0; q < m; q += 3) if (!seam(I[q]) && !seam(I[q + 1]) && !seam(I[q + 2])) I.push(I[q] + nv, I[q + 2] + nv, I[q + 1] + nv);
  }
  orient(P, N, I);
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setIndex(I);
  return o;
  }
}
// the winding of the triangles follows the normal
export function orient(P, N, I) {
  for (let q = 0; q < I.length; q += 3) {
    const a = I[q] * 3, b = I[q + 1] * 3, c = I[q + 2] * 3;
    const x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2];
    const s = (y1 * z2 - z1 * y2) * (N[a] + N[b]) + (z1 * x2 - x1 * z2) * (N[a + 1] + N[b + 1]) + (x1 * y2 - y1 * x2) * (N[a + 2] + N[b + 2]);
    if (s < 0) { const t = I[q + 1]; I[q + 1] = I[q + 2]; I[q + 2] = t; }
  }
}
export function grad(f, x, y, z, o) {
  // four samples on a tetrahedron: their average also gives the value of the field
  const e = .0016, p = f(x + e, y - e, z - e), q = f(x - e, y - e, z + e), r = f(x - e, y + e, z - e), s = f(x + e, y + e, z + e);
  const a = p - q - r + s, b = r - p - q + s, c = q - p - r + s, l = Math.sqrt(a * a + b * b + c * c) || 1;
  o[0] = a / l; o[1] = b / l; o[2] = c / l;
  return (p + q + r + s) / 4 / Math.max(.5, l / (4 * e));
}
// occlusion (AO) in the corners from the field, and a color that depends on the place
export function shadeIn(g, f, color, symmetric = false) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, A = g.attributes.aM;
  const half = P.count / 2;
  for (let i = 0; i < P.count; i++) {
    if (symmetric && i >= half) { const j = i - half; C.setXYZ(i, C.getX(j), C.getY(j), C.getZ(j)); A.setXYZW(i, A.getX(j), A.getY(j), A.getZ(j), A.getW(j)); continue; }
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    let o = 0, w = 1;
    for (const h of [.03, .075, .15]) { const d = f(x + N.getX(i) * h, y + N.getY(i) * h, z + N.getZ(i) * h); o += w * Math.max(0, h - d) / h; w *= .8; }
    A.setW(i, Math.max(.12, 1 - o * .42));
    if (color) { const c = color(x, y, z, N, i); if (c) { colorOf.set(c[0]); C.setXYZ(i, colorOf.r, colorOf.g, colorOf.b); if (c[1] !== undefined) A.setX(i, c[1]); if (c[2] !== undefined) A.setZ(i, c[2]); if (c[3] !== undefined) A.setY(i, c[3]); } }
  }
  return g;
}
export function contents(g) { return g.index ? g.index.count / 3 : g.attributes.position.count / 3; }
