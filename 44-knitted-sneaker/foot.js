// Foot form: a surface taken from smoothly joined shapes (a distance field). Length 1, tip at -x, left foot.
import * as THREE from 'three';
import { ease } from '../shared/utils.js';

const B = 2.67, CUT = 1.80;   // computed for a foot of 26.7 cm, then scaled to 1
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const cone = (x, y, z, a, b, r1, r2, sz = 1) => {   // a cone with rounded ends, squeezed along z
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = (b[2] - a[2]) / sz, px = x - a[0], py = y - a[1], pz = (z - a[2]) / sz,
    h = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return (Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - (r1 + (r2 - r1) * h)) * Math.min(1, sz + .1);
};
const FINGER = [   // [base, joint, tip, radii]
  [[-.66, .235, -.25], [-.98, .215, -.275], [-1.165, .165, -.262], .165, .152, .150],
  [[-.62, .25, -.05], [-.98, .235, -.055], [-1.205, .118, -.045], .125, .108, .108],
  [[-.55, .24, .11], [-.90, .222, .125], [-1.105, .108, .128], .120, .100, .100],
  [[-.45, .22, .25], [-.79, .20, .275], [-.975, .10, .275], .115, .094, .094],
  [[-.32, .20, .36], [-.63, .17, .405], [-.79, .092, .40], .115, .090, .088]];

function field(x, y, z) {
  let d = cone(x, y, z, [1.0, .35, 0], [.93, .40, 0], .335, .34, .92);                       // heel
  d = smin(d, cone(x, y, z, [.86, .62, 0], [.80, 2.1, 0], .325, .315, .86), .28);             // ankle
  d = smin(d, cone(x, y, z, [.70, .78, -.02], [-.12, .52, -.03], .36, .30, 1.06), .30);       // top of the foot
  d = smin(d, cone(x, y, z, [-.05, .46, -.03], [-.60, .27, -.02], .30, .225, 1.55), .22);
  d = smin(d, cone(x, y, z, [.95, .22, .12], [-.38, .19, .30], .20, .185, 1), .16);           // outer edge
  d = smin(d, Math.hypot(x + .56, (y - .235) * 1.05, z + .285) - .215, .14);                 // base of the big toe
  d = smin(d, Math.hypot(x - .82, y - .92, z + .245) - .10, .13);                            // ankle bones
  d = smin(d, Math.hypot(x - .92, y - .84, z - .245) - .095, .13);
  d = smin(d, cone(x, y, z, [1.17, .75, 0], [1.10, 1.4, 0], .10, .09, .8), .22);              // Achilles tendon
  let b = 9;
  if (x < -.05) {
    for (const [p, q, r, a, c, e] of FINGER) b = smin(b, Math.min(cone(x, y, z, p, q, a, c), cone(x, y, z, q, r, c, e)), .035);
    d = smin(d, b, .11);
    for (const [, , r, , , e] of FINGER) {                                                   // nail: a thin bump
      const nx = (x - r[0] + e * .22) / (e * .78), nz = (z - r[2]) / (e * .66), ny = (y - r[1] - e * .72) / (e * .42), l = Math.hypot(nx, ny, nz);
      d = Math.min(d, (l - 1) * e * .42);
    }
  }
  const belt = Math.hypot((x - .22) / .62, (y + .02) / .23, (z + .36) / .34) - 1; d = -smin(-d, belt * .23, .10);   // inner arch
  return -smin(-d, y - .012, .05);                                                           // flat sole
}
const grad = (x, y, z, o) => { const e = .004; o[0] = field(x + e, y, z) - field(x - e, y, z); o[1] = field(x, y + e, z) - field(x, y - e, z);
  o[2] = field(x, y, z + e) - field(x, y, z - e); const l = Math.hypot(...o) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return l / (2 * e); };

export function footGeo(quality = 1) {
  const h = .036 / Math.sqrt(quality), x0 = -1.42, y0 = -.06, z0 = -.62, nx = Math.ceil(2.86 / h), ny = Math.ceil((CUT + .12) / h),
    nz = Math.ceil(1.24 / h), S = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => (i * ny + j) * nz + k, q = 4;
  // first a sparse grid: cells far from the surface are skipped
  for (let i = 0; i < nx; i += q) for (let j = 0; j < ny; j += q) for (let k = 0; k < nz; k += q) {
    const c = field(x0 + (i + q / 2) * h, y0 + (j + q / 2) * h, z0 + (k + q / 2) * h), far = Math.abs(c) > h * q * 1.6;
    for (let a = i; a < Math.min(nx, i + q); a++) for (let b = j; b < Math.min(ny, j + q); b++) for (let d = k; d < Math.min(nz, k + q); d++) S[at(a,
      b, d)] = far ? c : field(x0 + a * h,
      y0 + b * h, z0 + d * h);
  }
  const V = [], ID = new Int32Array(nx * ny * nz).fill(-1), ix = [], g = [];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    let n = 0, sx = 0, sy = 0, sz = 0; const s0 = S[at(i, j, k)] < 0; let present = false;
    for (let c = 1; c < 8 && !present; c++) present = (S[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) !== s0; if (!present) continue;
    for (let c = 0; c < 8; c++) for (const e of [1, 2, 4]) if (!(c & e)) { const d = c | e, A = S[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))],
      D = S[at(i + (d & 1), j + (d >> 1 & 1), k + (d >> 2))];
      if (A < 0 !== D < 0) { const f = A / (A - D); sx += (c & 1) + (e === 1 ? f : 0); sy += (c >> 1 & 1) + (e === 2 ? f : 0);
        sz += (c >> 2) + (e === 4 ? f : 0); n++; } }
    let x = x0 + (i + sx / n) * h, y = y0 + (j + sy / n) * h, z = z0 + (k + sz / n) * h;
    for (let m = 0; m < 2; m++) { const l = grad(x, y, z, g), d = field(x, y, z) / Math.max(l, .4) * .9; x -= g[0] * d; y -= g[1] * d;
      z -= g[2] * d; }
    ID[at(i, j, k)] = V.length / 3; V.push(x, y, z);
  }
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    const a = S[at(i, j, k)] < 0,
      t = (p, q, r, s, f) => { const A = ID[p], C = ID[q], D = ID[r], E = ID[s]; if (A < 0 || C < 0 || D < 0 || E < 0) return;
        if (f) ix.push(A, C, D, A, D, E); else ix.push(A, D, C, A, E, D); };
    if (a !== S[at(i + 1, j, k)] < 0) t(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), a);
    if (a !== S[at(i, j + 1, k)] < 0) t(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), a);
    if (a !== S[at(i, j, k + 1)] < 0) t(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), a);
  }
  let mn = 9, mx = -9; for (let i = 0; i < V.length; i += 3) if (V[i + 1] < 1.2) { mn = Math.min(mn, V[i]); mx = Math.max(mx, V[i]); }
  const P = new Float32Array(V.length), N = new Float32Array(V.length), K = 1 / (mx - mn), ox = (mx + mn) / 2;
  for (let i = 0; i < V.length; i += 3) { grad(V[i], V[i + 1], V[i + 2], g); N[i] = g[0]; N[i + 1] = g[1]; N[i + 2] = g[2]; P[i] = (V[i] - ox) * K;
    P[i + 1] = V[i + 1] * K; P[i + 2] = V[i + 2] * K; }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(P, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  o.setIndex(ix);
  // upper cut: the lip of the glass
  const lab = [], yk = CUT - .06;
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; let r = .1;
    for (let s = 0; s < 12; s++) r -= field(.81 + Math.cos(a) * r, yk, Math.sin(a) * r);
    lab.push(new THREE.Vector3((.81 + Math.cos(a) * (r - .012) - ox) * K, yk * K, Math.sin(a) * (r - .012) * K)); }
  return { g: o, lab: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lab, true), 96, .0075, 8, true), cut: yk * K, breadth: K };
}
export { ease };
