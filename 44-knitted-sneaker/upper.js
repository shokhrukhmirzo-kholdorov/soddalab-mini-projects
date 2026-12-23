// The knitted upper of the sneaker. Units: 1 = 10 cm. Tip at -x, left shoe, outer side +z.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { curve, clip, roundOff, lattice } from './curve.js';

export const X0 = -1.42, X1 = 1.33, TONGUE_X = .17;   // tip, heel, top of the tongue
export const sink = curve([[-1.42, .30], [-1.1, .225], [-.7, .205], [-.2, .25], [.3, .34], [.8, .43], [1.36, .47]]);
const top = curve([[-1.42, .63], [-1.2, .685], [-1, .745], [-.75, .845], [-.5, .985], [-.2, 1.215], [.05, 1.41], [.17, 1.475], [.24, 1.44],
  [.42, 1.255], [.62, 1.135], [.8, 1.10], [1.0, 1.13], [1.18, 1.225], [1.33, 1.35]]);
const breadthT = curve([[-1.42, .40], [-1.2, .44], [-.9, .49], [-.5, .51], [-.1, .475], [.3, .42], [.7, .385], [1.0, .38], [1.33, .37]]);
  // outer (+z)
const breadthI = curve([[-1.42, .43], [-1.2, .465], [-.9, .49], [-.55, .475], [-.1, .40], [.3, .36], [.7, .36], [1.0, .37], [1.33, .37]]);
  // inner (-z)
const collar = curve([[.17, .19], [.35, .215], [.6, .235], [.9, .225], [1.33, .20]]);
const back = curve([[0, 0], [.32, .07], [.72, -.045], [1, .035]]);

export const wideT = (x, side) => (side > 0 ? breadthT(x) : breadthI(x)) * roundOff(x - X0, .50, 2.5, .5) * roundOff(X1 - x, .44, 2.3, .5);
export const core = (x) => -.035 * (1 - ease(-1.4, -.3, x));   // the tip leans inwards a little
export const highT = (x) => { const b = sink(x); return b + (top(x) - b) * roundOff(x - X0, .36, 2.5, .5); };
export const collarT = (x) => (x <= TONGUE_X ? 0 : collar(x) * roundOff(x - TONGUE_X, .3, 2, .5) * roundOff(X1 - x, .34, 2.2, .5));

// a point of the surface: x along the shoe, a = 0 (sole) .. 1 (collar or center line), side = +1 | -1
export function point(x, a, side, o = []) {
  const b = sink(x), T = highT(x), w = wideT(x, side), zt = collarT(x), r = ease(-.25, .6, x), f = a * Math.PI / 2;
  const yf = Math.sin(f) ** .86, zf = Math.cos(f) ** lerp(.60, .72, ease(-.9, -.2, x)), yr = a,
    zr = Math.max(0, 1 - a ** 2.1) ** lerp(.80, 1, ease(.1, .5, x)) + .07 * Math.sin(Math.PI * a) * (1 - a * .4);
  const zF = zf * w, zR = zt + (w - zt) * zr;
  o[0] = x + back(a) * ease(.7, 1.33, x) ** 1.4;
  o[1] = b + (T - b) * lerp(yf, yr, r);
  o[2] = core(x) + side * lerp(zF + zt * a * a, zR, r);
  return o;
}
// a point on the upper: the surface and its normal for the given x and z
export function upperPoint(x, z) {
  const side = z >= 0 ? 1 : -1, p = []; let lo = .2, hi = 1;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; point(x, m, side, p); if ((p[2] - core(x)) * side > Math.abs(z)) lo = m; else hi = m; }
  return surfaceN(x, (lo + hi) / 2, side);
}
export function surfaceN(x, a, side) {
  const p = point(x, a, side), q = point(x + .012, a, side), r = point(x, a - .012, side);
  const n = new THREE.Vector3(q[0] - p[0], q[1] - p[1],
    q[2] - p[2]).cross(new THREE.Vector3(r[0] - p[0], r[1] - p[1], r[2] - p[2])).multiplyScalar(side > 0 ? -1 : 1).normalize();
  return { p: new THREE.Vector3(...p), n };
}
// order of knitting: 0 the tip, 1 the top of the heel
export const order = (x, y) => clip((x - X0 + (y - .3) * .34) / (X1 - X0 + .42));

const strike = (x) => 1 - Math.abs(((x % 1) + 1) % 1 * 2 - 1);
// the opening above the tongue: the lace crosses here, the rows of eyelets stand out on both sides
export const THROAT = [-.70, .30], throatBreadth = (x) => .128 - .02 * ease(-.6, .1, x);
export const seamY = curve([[-.72, .335], [-.45, .40], [-.1, .535], [.25, .69], [.6, .80], [.95, .875], [1.2, .95], [1.33, 1.04]]);
// raised pattern: a fine mesh at the tip, flowing lines on the sides, upright ribs at the collar, a firm support at the heel. [height, shadow]
function relief(u, v, d, x, a, y, z) {
  const bz = Math.abs(z), be = throatBreadth(x), bq = ease(THROAT[0], THROAT[0] + .09, x) * ease(.45, .6, a) * (x > TONGUE_X ? 0 : 1),
    rolls = bq * ease(be + .012, be - .012, bz), edge = bq * ease(be - .012, be + .014, bz) * ease(be + .125, be + .095, bz);
  const ty = ease(.018, -.018, y - (seamY(x) - .055)) * ease(.70, .74, x - .16 * (y - .5)) * ease(0, .05, a);
  const [g0, s0] = basePattern(u, v, d, x, a), rz = Math.sin(z * Math.PI * 2 / .042), jim = 1 - Math.max(rolls, edge * .75, ty);
  return [g0 * jim - .030 * rolls + .004 * rz * rolls + .017 * edge + .020 * ty, lerp(1, s0, jim) * (1 - .42 * rolls - .10 * rolls * rz) * (1 - .16 * ty)];
}
function basePattern(u, v, d, x, a) {
  const backRib = ease(.0, .5, x), collarRib = Math.max(ease(.30, .22, v) * backRib, ease(.1, .0, v) * ease(-.02, .1, x));
  const rib = Math.sin(u * Math.PI * 2 / .052);
  const white = .62 * d - .70 * x + .16 * Math.sin((x + .4) * 2.6 + d * 2.2) + .30 * x * d, draw = Math.sin(white * Math.PI * 2 / .066);
  const q = .056, qx = u / q, qy = d / (q * .82), i = Math.floor(qy), kx = (qx + (i & 1) * .5) % 1 - .5, ky = qy - i - .5,
    pierce = ease(.42, .16, Math.hypot(kx * .92, ky));
  const narrow = ease(-.38, -.80, x + .1 * Math.sin(v * 7)) * ease(.02, .16, a) * ease(-1.36, -1.2, x);
  const g = .0062 * draw * (1 - narrow) * (1 - collarRib) * ease(0, .12, a) - .015 * pierce * narrow + .009 * rib * collarRib;
  const s = 1 - (.30 * pierce * narrow + .20 * (1 - narrow) * (1 - collarRib) * (.5 - .5 * draw) + .30 * collarRib * (.5 - .5 * rib));
  return [g, s];
}

export function upperGeo(quality = 1) {
  const NT = Math.round(430 * quality), NA = Math.round(112 * quality), W = NT * 2 - 1, place = new Float32Array(W * NA * 3),
    uv = new Float32Array(W * NA * 2), color = new Float32Array(W * NA * 3), K = new Float32Array(W * NA), p = [], q = [], r = [];
  for (const side of [1, -1]) {
    let arc = 0; const old = [];
    for (let i = 0; i < NT; i++) {
      const t = i / (NT - 1), x = X0 + (X1 - X0) * (1 - Math.cos(Math.PI * t)) / 2, long = new Float32Array(NA);
      point(x, .4, side, p); if (i) arc += Math.hypot(p[0] - old[0], p[1] - old[1], p[2] - old[2]); old[0] = p[0]; old[1] = p[1]; old[2] = p[2];
      for (let j = NA - 2; j >= 0; j--) { point(x, j / (NA - 1), side, p); point(x, (j + 1) / (NA - 1), side, q);
        long[j] = long[j + 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
      const I = side > 0 ? i : W - 1 - i;   // one continuous band from the left around the heel to the right
      for (let j = 0; j < NA; j++) {
        const a = j / (NA - 1), k = I * NA + j; point(x, a, side, p);
        const xx = Math.min(x + .006, X1), dx = xx > x ? 1 : -1;
        point(dx > 0 ? xx : x - .006, a, side, q);
        point(x, a < .5 ? a + .012 : a - .012, side, r);
        let ax = (q[0] - p[0]) * dx, ay = (q[1] - p[1]) * dx, az = (q[2] - p[2]) * dx, bx = r[0] - p[0], by = r[1] - p[1], bz = r[2] - p[2];
        if (a >= .5) { bx = -bx; by = -by; bz = -bz; }
        let nx = (ay * bz - az * by) * side, ny = (az * bx - ax * bz) * side, nz = (ax * by - ay * bx) * side; const l = Math.hypot(nx, ny, nz) || 1;
        const [g, s] = relief(arc, long[j], long[0] - long[j], x, a, p[1], p[2] - core(x)), e = g * ease(0, .1, t) * (x < TONGUE_X ? ease(1, .965, a) : 1);
        place[k * 3] = p[0] + nx / l * e; place[k * 3 + 1] = p[1] + ny / l * e; place[k * 3 + 2] = p[2] + nz / l * e;
        uv[k * 2] = arc / .062 * side; uv[k * 2 + 1] = (long[0] - long[j]) / .058;
        const c = s * (.62 + .38 * ease(0, .3, a)); color[k * 3] = color[k * 3 + 1] = color[k * 3 + 2] = c; K[k] = order(p[0], p[1]);
      }
    }
  }
  const g = lattice(W, NA, place, { uv, color }); g.setAttribute('aK', new THREE.BufferAttribute(K, 1));
  const N = g.attributes.normal.array;   // on the center line the normals of both sides are made equal
  for (let i = 0; i < NT; i++) for (const j of [NA - 1]) {
    const x = place[(i * NA + j) * 3];
    if (x > TONGUE_X) continue;
    const a = (i * NA + j) * 3, b = ((W - 1 - i) * NA + j) * 3;
    let nx = N[a] + N[b], ny = N[a + 1] + N[b + 1], nz = N[a + 2] + N[b + 2];
    const l = Math.hypot(nx, ny, nz) || 1;
    N[a] = N[b] = nx / l; N[a + 1] = N[b + 1] = ny / l; N[a + 2] = N[b + 2] = nz / l;
  }
  return g;
}
// a closed line along the edge of the collar
export function collarStripe(n = 120) {
  const R = [];
  for (const side of [1, -1]) for (let i = 0; i < n; i++) { const t = side > 0 ? i / n : 1 - i / n,
    x = TONGUE_X + (X1 - TONGUE_X) * (1 - Math.cos(Math.PI * t)) / 2; R.push(new THREE.Vector3(...point(x, 1, side))); }
  return R;
}
// centers of the knitted loops, in the order of knitting
export function ringSpotsOf(step = .05) {
  const R = [];
  for (const side of [1, -1]) for (let x = X0 + .03; x < X1; x += step) {
    const uz = highT(x) - sink(x) + .35 * wideT(x, side), m = Math.max(3, Math.round(uz / (step * .8)));
    for (let j = 0; j <= m; j++) { const { p, n } = surfaceN(Math.min(x, X1 - .015), .03 + .95 * j / m, side);
      R.push({ p, n, k: order(p.x, p.y), side }); }
  }
  return R.sort((a, b) => a.k - b.k);
}
