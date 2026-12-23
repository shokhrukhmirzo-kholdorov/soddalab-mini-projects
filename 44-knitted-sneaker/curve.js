// Smooth curve (monotone cubic) and helpers for grid surfaces
import * as THREE from 'three';

export const clip = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// a smooth function through the points [[x, y], ...] without extra waves
export function curve(q) {
  const n = q.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (q[i + 1][1] - q[i][1]) / (q[i + 1][0] - q[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  const f = (x) => {
    if (x <= q[0][0]) return q[0][1];
    if (x >= q[n - 1][0]) return q[n - 1][1];
    let i = 0; while (x > q[i + 1][0]) i++;
    const h = q[i + 1][0] - q[i][0], t = (x - q[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * q[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * q[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
  // averaged over a short span, so the curvature does not jump at the joints
  return (x) => { const h = Math.min(.05, x - q[0][0], q[n - 1][0] - x);
    return h <= 0 ? f(x) : (f(x - 2 * h * .5) + f(x + 2 * h * .5) + 2 * (f(x - h * .5) + f(x + h * .5)) + 2 * f(x)) / 8; };
}

// a coefficient with a rounded tip: zero at 0, 1 at the distance r
export const roundOff = (d, r, e = 2.2, k = .5) => (1 - (1 - clip(d / r)) ** e) ** k;

// Grid: a smooth geometry with normals from an array of positions (nu x nv x 3)
export function lattice(nu, nv, place, { uv, color, reversed = false } = {}) {
  const g = new THREE.BufferGeometry(), N = new Float32Array(place.length), ix = [];
  const at = (i, j, o) => { const k = (clip(i, 0, nu - 1) * nv + clip(j, 0, nv - 1)) * 3; o[0] = place[k]; o[1] = place[k + 1]; o[2] = place[k + 2];
    return o; };
  const a = [], b = [], c = [], d = [], work = reversed ? -1 : 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    at(i - 1, j, a); at(i + 1, j, b); at(i, j - 1, c); at(i, j + 1, d);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
    const x = (uy * vz - uz * vy) * work, y = (uz * vx - ux * vz) * work, z = (ux * vy - uy * vx) * work, l = Math.hypot(x, y, z) || 1,
      k = (i * nv + j) * 3;
    N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l;
  }
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
    const p = i * nv + j, q = p + nv;
    if (reversed) ix.push(p, p + 1, q, q, p + 1, q + 1); else ix.push(p, q, p + 1, q, q + 1, p + 1);
  }
  g.setAttribute('position', new THREE.BufferAttribute(place, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv || new Float32Array(nu * nv * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(color || new Float32Array(nu * nv * 3).fill(1), 3));
  g.setIndex(ix);
  return g;
}

// joins geometries with the same attributes into one (indexed)
export function assemble(list) {
  const title = Object.keys(list[0].attributes), g = new THREE.BufferGeometry(), ix = []; let s = 0;
  for (const n of title) {
    const o = list[0].attributes[n].itemSize, total = list.reduce((a, r) => a + r.attributes[n].array.length, 0), m = new Float32Array(total);
    let k = 0;
    for (const r of list) { m.set(r.attributes[n].array, k); k += r.attributes[n].array.length; }
    g.setAttribute(n, new THREE.BufferAttribute(m, o));
  }
  for (const r of list) { const a = r.index.array; for (let i = 0; i < a.length; i++) ix.push(a[i] + s); s += r.attributes.position.count; }
  g.setIndex(ix);
  return g;
}
export function colorize(g, color) {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}
