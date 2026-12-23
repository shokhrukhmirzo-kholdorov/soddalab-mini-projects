// The body of the racing car: a volume blended smoothly from a table of sections, then a mesh (surface nets). In meters, x is forward, y is up.
import * as THREE from 'three';

export const WHEEL_R = .345, AXLE = 1.42, HALF_TRACK = .80;            // wheel radius, axle position, half the track width
const tableOf = (q) => (x) => {                             // [x, value] with falling x: a monotone smooth curve
  if (x >= q[0][0]) return q[0][1]; const n = q.length - 1; if (x <= q[n][0]) return q[n][1];
  let i = 1; while (x < q[i][0]) i++;
  const [a, b] = [q[i - 1], q[i]], d = (b[1] - a[1]) / (b[0] - a[0]), h = b[0] - a[0], u = (x - a[0]) / h;
  const e = (k) => { if (k < 1 || k > n - 1) return k < 1 ? d : d; const p = (q[k][1] - q[k - 1][1]) / (q[k][0] - q[k - 1][0]), r = (q[k + 1][1] - q[k][1]) / (q[k + 1][0] - q[k][0]); return p * r <= 0 ? 0 : 2 * p * r / (p + r); };
  const m0 = e(i - 1), m1 = e(i), u2 = u * u, u3 = u2 * u;
  return a[1] * (2 * u3 - 3 * u2 + 1) + m0 * h * (u3 - 2 * u2 + u) + b[1] * (3 * u2 - 2 * u3) + m1 * h * (u3 - u2);
};
// each part: center z, half width w, top t, bottom b, section exponent n, smoothness of the blend k
const PARTS = [
  { itemName: 'nose', x: [2.30, -2.26], z: () => 0, n: 3.2, k: .05,
    w: tableOf([[2.30, .20], [2.1, .27], [1.6, .36], [1.0, .50], [.3, .66], [-.8, .70], [-1.6, .62], [-2.26, .55]]),
    t: tableOf([[2.30, .27], [2.1, .36], [1.7, .49], [1.2, .62], [.8, .69], [0, .72], [-1.0, .74], [-1.7, .70], [-2.26, .62]]),
    b: tableOf([[2.30, .15], [1.8, .13], [-1.6, .12], [-2.26, .26]]) },
  { itemName: 'cabin', x: [1.10, -2.0], z: () => 0, n: 2.35, k: .045,
    w: tableOf([[1.10, .22], [.85, .37], [.45, .485], [0, .50], [-.5, .45], [-1.1, .30], [-1.6, .19], [-2.0, .10]]),
    t: tableOf([[1.10, .60], [.85, .75], [.5, .92], [.15, 1.03], [-.2, 1.07], [-.6, 1.05], [-1.1, .97], [-1.6, .85], [-2.0, .72]]),
    b: () => .3 },
  { itemName: 'intake', x: [.10, -1.15], z: () => 0, n: 3, k: .03,
    w: tableOf([[.10, .10], [-.3, .115], [-1.15, .05]]), t: tableOf([[.10, 1.135], [-.3, 1.15], [-.7, 1.10], [-1.15, .97]]), b: () => .8 },
  { itemName: 'frontFender', x: [2.33, .42], z: tableOf([[2.33, .69], [1.9, .725], [1.42, .74], [.9, .74], [.42, .72]]), n: 3.6, k: .06,
    w: tableOf([[2.33, .13], [2.2, .19], [1.9, .245], [1.42, .262], [.95, .235], [.42, .15]]),
    t: tableOf([[2.33, .30], [2.2, .42], [1.95, .60], [1.65, .735], [1.36, .785], [1.05, .75], [.75, .66], [.42, .53]]),
    b: tableOf([[2.33, .16], [2.0, .13], [.42, .15]]) },
  { itemName: 'side', x: [.62, -1.2], z: tableOf([[.62, .66], [.2, .70], [-.6, .72], [-1.2, .72]]), n: 3.6, k: .06,
    w: tableOf([[.62, .19], [.3, .24], [-.4, .265], [-1.2, .26]]),
    t: tableOf([[.62, .46], [.35, .56], [-.1, .60], [-.6, .64], [-1.2, .74]]),
    b: tableOf([[.62, .13], [-1.2, .12]]) },
  { itemName: 'rearFender', x: [-.45, -2.26], z: tableOf([[-.45, .70], [-1.0, .745], [-1.42, .755], [-2.26, .73]]), n: 3.2, k: .085,
    w: tableOf([[-.45, .10], [-.8, .20], [-1.2, .25], [-1.6, .25], [-2.26, .21]]),
    t: tableOf([[-.45, .56], [-.8, .72], [-1.15, .83], [-1.42, .86], [-1.8, .83], [-2.26, .735]]),
    b: tableOf([[-.45, .2], [-1.4, .14], [-2.26, .34]]) },
];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };
const smax = (a, b, k) => -smin(-a, -b, k);
const box = (x, y, z, cx, cy, cz, a, b, c, r) => {
  const p = Math.abs(x - cx) - a + r, q = Math.abs(y - cy) - b + r, s = Math.abs(z - cz) - c + r;
  return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r;
};
// parameters for one x section are taken in advance
function section(x) {
  const J = [];
  for (const q of PARTS) if (x < q.x[0] + .14 && x > q.x[1] - .14) J.push({ z: q.z(x), w: q.w(x), t: q.t(x), b: q.b(x), n: q.n, k: q.k, e: Math.max(x - q.x[0], q.x[1] - x) });
  const go = Math.abs(x) - AXLE, S = { inside: false };
  S.f = (y, z) => {
    z = Math.abs(z); let d = 9;
    for (const c of J) {
      const h = (c.t - c.b) / 2, u = Math.abs((z - c.z) / c.w), v = Math.abs((y - c.b) / h - 1), q = Math.pow(Math.pow(u, c.n) + Math.pow(v, c.n), 1 / c.n);
      let e = (q - 1) * Math.min(c.w, h); if (c.e > -.12) e = smax(e, c.e, .10); d = d > 8 ? e : smin(d, e, c.k * 2.4);
    }
    // hollows: wheel arches, front openings, side air intake, rear grille
    const wheelArch = smax(Math.hypot(go, y - WHEEL_R) - .388, .615 - z, .05);
    let o = wheelArch;
    if (x > 1.5) o = Math.min(o, box(x, y, z, 2.3, .268, .475, .5, .062, .125, .03), box(x, y, z, 2.35, .215, 0, .22, .034, .15, .02));
    if (x < -1.9) o = Math.min(o, box(x, y, z, -2.30, .50, .33, .13, .10, .64, .03));
    // the recess under the door
    const recess = box(x, y, z, -.28, .235, 1.06, .62, .07, .13, .06); d = smax(d, -recess, .07);
    S.inside = -o > d - .002; return smax(d, -o, .036);
  };
  return S;
}
export const topOf = (x, z) => { const f = section(x).f; let y = 1.3; for (let i = 0; i < 90; i++) { const d = f(y, z); if (d < .001) break; y -= Math.max(.002, d * .5); if (y < .1) return .1; } return y; };

export function carBodyGeo(h = .024) {
  const x0 = -2.34, nx = Math.ceil(4.76 / h), y0 = .08, ny = Math.ceil(1.12 / h), z0 = -h / 2, nz = Math.ceil(1.08 / h) + 1;
  const F = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)), at = (i, j, k) => (i * (ny + 1) + j) * (nz + 1) + k;
  for (let i = 0; i <= nx; i++) { const S = section(x0 + i * h); for (let j = 0; j <= ny; j++) for (let k = 0; k <= nz; k++) F[at(i, j, k)] = S.f(y0 + j * h, z0 + k * h); }
  const id = new Int32Array(nx * ny * nz).fill(-1), ci = (i, j, k) => (i * ny + j) * nz + k, P = [], ix = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    let s = 0, X = 0, Y = 0, Z = 0, n = 0; const g = [];
    for (let c = 0; c < 8; c++) { const v = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; g.push(v); if (v < 0) s |= 1 << c; }
    if (s === 0 || s === 255) continue;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b)) {
      const e = c | b; if ((g[c] < 0) === (g[e] < 0)) continue; const t = g[c] / (g[c] - g[e]);
      X += (c & 1) + (b === 1 ? t : 0); Y += (c >> 1 & 1) + (b === 2 ? t : 0); Z += (c >> 2) + (b === 4 ? t : 0); n++;
    }
    id[ci(i, j, k)] = P.length / 3; P.push(x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h);
  }
  const face = (a, b, c, d, t) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (t) ix.push(a, b, c, a, c, d); else ix.push(a, c, b, a, d, c); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const v = F[at(i, j, k)] < 0;
    if (j && k && v !== F[at(i + 1, j, k)] < 0) face(id[ci(i, j - 1, k - 1)], id[ci(i, j, k - 1)], id[ci(i, j, k)], id[ci(i, j - 1, k)], v);
    if (i && k && v !== F[at(i, j + 1, k)] < 0) face(id[ci(i - 1, j, k - 1)], id[ci(i - 1, j, k)], id[ci(i, j, k)], id[ci(i, j, k - 1)], v);
    if (i && j && v !== F[at(i, j, k + 1)] < 0) face(id[ci(i - 1, j - 1, k)], id[ci(i, j - 1, k)], id[ci(i, j, k)], id[ci(i - 1, j, k)], v);
  }
  // normals: from the gradient of the volume; aInside: inside a hollow (black)
  const n = P.length / 3, NR = new Float32Array(n * 6), PS = new Float32Array(n * 6), IC = new Float32Array(n * 2), e = .006;
  for (let q = 0; q < n; q++) {
    let x = P[q * 3], y = P[q * 3 + 1], z = Math.abs(P[q * 3 + 2]); const mid = z < 1e-5; if (mid) z = 0;
    for (let r = 0; r < 2; r++) {                       // each vertex is pulled onto the true surface, so the edges come out straight
      const K = section(x), v = K.f(y, z), ga = (section(x + e).f(y, z) - v) / e, gb = (K.f(y + e, z) - v) / e, gc = mid ? 0 : (K.f(y, z + e) - v) / e;
      const o = Math.max(-h * .5, Math.min(h * .5, v)) / Math.max(.3, ga * ga + gb * gb + gc * gc); x -= ga * o; y -= gb * o; z -= gc * o;
    }
    const K = section(x); K.f(y, z); IC[q] = IC[n + q] = K.inside ? 1 : 0;
    let a = section(x + e).f(y, z) - section(x - e).f(y, z), b = K.f(y + e, z) - K.f(y - e, z), c = mid ? 0 : K.f(y, z + e) - K.f(y, z - e);
    const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    PS.set([x, y, z], q * 3); PS.set([x, y, -z], (n + q) * 3); NR.set([a, b, c], q * 3); NR.set([a, b, -c], (n + q) * 3);
  }
  const m = ix.length, I = new Uint32Array(m * 2); I.set(ix);
  for (let q = 0; q < m; q += 3) { I[m + q] = ix[q] + n; I[m + q + 1] = ix[q + 2] + n; I[m + q + 2] = ix[q + 1] + n; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(PS, 3)); G.setAttribute('normal', new THREE.BufferAttribute(NR, 3));
  G.setAttribute('aInside', new THREE.BufferAttribute(IC, 1));
  G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4), 2)); G.setIndex(new THREE.BufferAttribute(I, 1));
  return G;
}
