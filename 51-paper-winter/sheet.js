// The hero sheet: crumpled paper with a red back. It bends, pleats like an accordion and folds into a triangle
import * as THREE from 'three';
import { paperMaterial } from './paper.js';

const PLEATS = 12, R2 = Math.SQRT1_2;
export function buildSheet(Q) {
  const N = Q.lite ? 48 : 72, V = N + 1, g = new THREE.BufferGeometry(), P = new Float32Array(V * V * 3), M = new Float32Array(V * V * 3), U = new Float32Array(V * V * 2), I = [];
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { U[(j * V + i) * 2] = i / N * 1.05; U[(j * V + i) * 2 + 1] = j / N * 1.05; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * V + i, b = a + 1, c = a + V, d = c + 1, same = (i < N / 2) === (j < N / 2); if (same) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); }
  g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  // the cut edge: thickness of the sheet
  const border = []; for (let i = 0; i < N; i++) border.push(i); for (let i = 0; i < N; i++) border.push(i * V + N); for (let i = N; i > 0; i--) border.push(N * V + i); for (let i = N; i > 0; i--) border.push(i * V);
  const L = border.length, rg = new THREE.BufferGeometry(), RP = new Float32Array(L * 6), RU = new Float32Array(L * 4), RI = []; for (let k = 0; k < L; k++) { const n = (k + 1) % L; RI.push(k * 2, n * 2, n * 2 + 1, k * 2, n * 2 + 1, k * 2 + 1); RU.set([k * .1, 0, k * .1, .02], k * 4); }
  rg.setIndex(RI); rg.setAttribute('position', new THREE.BufferAttribute(RP, 3)); rg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(L * 6).fill(.577), 3)); rg.setAttribute('uv', new THREE.BufferAttribute(RU, 2));
  const mat = paperMaterial({ tint: 0xf3efe7, back: 0xb3141d, gold: .62, folded: false, scale: 1.05, lit: .07, relief: 1.15 }), o = new THREE.Group(), y = new THREE.Mesh(g, mat), c = new THREE.Mesh(rg, paperMaterial({ tint: 0xfffaf0, folded: false, fibre: .4 }));
  for (const m of [y, c]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; o.add(m); }
  let last = '';
  // curl: turned corner 0..1, bend: soft bending, pleat: accordion angle (rad), k1,k2: diagonal folds 0..1, sx,sy,sz: scale, rim: thickness of the cut edge 0..1
  o.update = ({ curl = 0, bend = 0, phase = 0, pleat = 0, k1 = 0, k2 = 0, sx = 1, sy = 1, sz = 1, rim = 1 }) => {
    o.scale.set(sx, sy, sz); const k = [curl, bend, phase, pleat, k1, k2, rim].map((a) => a.toFixed(4)).join(); if (k === last) return; last = k;
    const cg = Math.cos(pleat), sg = Math.sin(pleat), s0 = 1.45 - curl * 1.28, R = .15, c1 = Math.cos(k1 * 3.12), n1 = Math.sin(k1 * 3.12), c2 = Math.cos(k2 * 3.12), n2 = Math.sin(k2 * 3.12);
    for (let j = 0, q = 0; j < V; j++) for (let i = 0; i < V; i++, q += 3) {
      const u = i / N * 2 - 1, v = j / N * 2 - 1; let x = u, y = v, z = 0;
      if (pleat > 1e-4) { const w = (u + 1) / 2 * PLEATS, d = w % 2, t = d > 1 ? 2 - d : d; x = u * cg; z = (t - .5) * 2 / PLEATS * sg; }
      if (bend) z += bend * (.16 * Math.sin(u * 1.9 + v * .9 + phase) + .10 * Math.cos(v * 2.6 - u * 1.2 + phase * 5 / 3) + .1 * u * v);
      if (curl > .001) { const s = (x - y) * R2 - s0; if (s > 0) { const a = Math.min(s / R, 2.6), qo = s - a * R, al = s0 + R * Math.sin(a) + qo * Math.cos(a), dz = R * (1 - Math.cos(a)) + qo * Math.sin(a), b = al - s0 - s; x += b * R2; y -= b * R2; z += dz; } }
      if (k1 > 0 && u > v) { const p = (x - y) * R2, a = (x + y) * R2, p1 = p * c1 - z * n1, z1 = p * n1 + z * c1; x = (a + p1) * R2; y = (a - p1) * R2; z = z1 + .014 * k1; }
      if (k2 > 0 && (u > v ? v + u : u + v) < 0) { const p = -(x + y) * R2, a = (x - y) * R2, p1 = p * c2 - z * n2, z1 = p * n2 + z * c2; x = (a - p1) * R2; y = (-a - p1) * R2; z = z1 + .04 * k2; }
      P[q] = x; P[q + 1] = y; P[q + 2] = z;
    }
    for (let j = 0, q = 0; j < V; j++) for (let i = 0; i < V; i++, q += 3) {
      const a = (j * V + Math.max(0, i - 1)) * 3, b = (j * V + Math.min(N, i + 1)) * 3, c = (Math.max(0, j - 1) * V + i) * 3, d = (Math.min(N, j + 1) * V + i) * 3;
      const ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[d] - P[c], by = P[d + 1] - P[c + 1], bz = P[d + 2] - P[c + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1;
      M[q] = nx / l; M[q + 1] = ny / l; M[q + 2] = nz / l;
    }
    for (let k = 0; k < L; k++) { const q = border[k] * 3; for (let e = 0; e < 3; e++) { RP[k * 6 + e] = P[q + e] + M[q + e] * .004 * rim; RP[k * 6 + 3 + e] = P[q + e] - M[q + e] * .009 * rim; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = rg.attributes.position.needsUpdate = true;
  };
  return o;
}
