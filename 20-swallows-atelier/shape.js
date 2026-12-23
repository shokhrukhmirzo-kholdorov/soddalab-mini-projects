// Shape of the suit and the mannequin: pure math. 1 unit = 25 cm, y=0 is the hem, the front is +z, the right side (for the viewer) is +x.
import { ease, lerp } from '../shared/utils.js';

// y, half width, depth in front, depth at the back
const PROFILE = [
  [-.35, .93, .58, .58], [0, .915, .57, .57], [.55, .875, .545, .55], [1.0, .80, .50, .50], [1.42, .745, .47, .465], [1.80, .81, .525, .50], [2.15, .885, .565, .53],
  [2.48, .945, .53, .51], [2.68, .985, .44, .44], [2.775, 1.0, .36, .38], [2.83, .945, .315, .34], [2.90, .74, .29, .31], [2.98, .53, .285, .295], [3.06, .385, .28, .285], [3.2, .33, .275, .28]].map(([y, a, f, b]) => [y, a * .85, f * .94, b * .94]);
const SLANT = [1, 2, 3].map((k) => PROFILE.map((p, i) => {   // monotone cubic slopes
  if (!i || i === PROFILE.length - 1) return 0;
  const a = PROFILE[i - 1], b = PROFILE[i + 1], d0 = (p[k] - a[k]) / (p[0] - a[0]), d1 = (b[k] - p[k]) / (b[0] - p[0]);
  return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1);
}));
export function profile(y) {
  y = Math.min(3.2, Math.max(-.35, y));
  let i = 0;
  while (i < PROFILE.length - 2 && PROFILE[i + 1][0] < y) i++;
  const p = PROFILE[i], q = PROFILE[i + 1], h = q[0] - p[0], t = (y - p[0]) / h, t2 = t * t, t3 = t2 * t, r = [0, 0, 0];
  for (let k = 0; k < 3; k++) r[k] = (2 * t3 - 3 * t2 + 1) * p[k + 1] + (t3 - 2 * t2 + t) * h * SLANT[k][i] + (3 * t2 - 2 * t3) * q[k + 1]
    + (t3 - t2) * h * SLANT[k][i + 1];
  return r;
}
const N = 2.45, power = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
// garment shoulder: a padded cushion widens the shoulder end and makes it steeper (it does not touch the mannequin)
export const shoulderWide = (y) => .075 * ease(2.30, 2.74, y) * ease(2.93, 2.80, y);
// body surface: angle 0 = +x, pi/2 = front
export function body(th, y, add = 0) {
  const [a, f, b] = profile(y), c = Math.cos(th), s = Math.sin(th);
  return [(a + add + (add > 0 ? shoulderWide(y) * Math.pow(Math.abs(c), 1.5) : 0)) * power(c, 2 / N), y, ((s > 0 ? f : b) + add) * power(s, 2 / N)];
}
export const frontZ = (x, y, add = 0) => {
  const [a, f] = profile(y), u = Math.min(.9995, Math.abs(x) / (a + add));
  return (f + add) * Math.pow(1 - Math.pow(u, N), 1 / N);
};
export const backZ = (x, y) => {
  const [a, , b] = profile(y), u = Math.min(.9995, Math.abs(x) / a);
  return b * Math.pow(1 - Math.pow(u, N), 1 / N);
};
export const angle = (x, y) => {
  const [a] = profile(y), u = Math.min(.9999, Math.abs(x) / a);
  return Math.acos(Math.sign(x) * Math.pow(u, N / 2));
};

// ---------- front edges ----------
export const YT = 1.50, YP = 1.02, YQ = 1.62;   // upper button, lower button, start of the facing
const facing = (y) => {
  const q = (y - YQ) / (3.05 - YQ);
  return -.05 + .365 * q + .045 * Math.sin(Math.PI * Math.min(1, q));
};
const HEM = .21;   // roundness of the hem corner
// side: +1 the upper front (visible on the right), -1 the lower one
export function edge(side, y) {
  if (y > YQ) return side * facing(Math.min(y, 3.05));
  const q = Math.max(0, (.84 - y) / .84);
  return side * (-.05 + .05 * q + .06 * Math.pow(q, 3) + HEM - Math.sqrt(HEM * HEM - Math.pow(Math.max(0, HEM - Math.max(0, y)), 2)));
}

// ---------- sleeve ----------
// On the chest and shoulder line the armhole of the sleeve lies exactly on the body surface, so no gap is left.
const OM = { low: 2.02, top: 2.80, z: .30 }, QX = 2 / 2.3;
function armhole(c, s) {   // point of the armhole line (right side)
  const y = lerp(OM.low, OM.top, (1 + c) / 2), [a, f, b] = profile(y), z = s * OM.z, d = s > 0 ? f : b,
    x = (a + shoulderWide(y)) * Math.pow(1 - Math.pow(Math.min(1, Math.abs(z) / d), N), 1 / N);
  return [x - .012, y, z];
}
export function sleeve(side, u, v) {
  const al = u * Math.PI * 2, c = Math.cos(al), s = Math.sin(al);
  let x, y, z;
  if (v < .27) {
    // head of the sleeve: a slanted angle that falls steeply from the shoulder end and rises a little
    const q = v / .27, fi = q * Math.PI / 2, o = armhole(c, s), e = ease(0, .42, q), inside = lerp(.735, .672, q),
      tx = .915 + .160 * Math.pow(Math.sin(fi), QX), ty = OM.low + .800 * Math.pow(Math.max(0, Math.cos(fi)), QX), k = (1 + c) / 2,
      rz = lerp(.335, .250, ease(0, 1, q)), bulge = .010 * Math.sin(Math.PI * Math.min(1, q * 4)) * (1 - .6 * k);
    x = lerp(o[0], lerp(inside, tx, k), e) + bulge * (1 + c);
    y = lerp(o[1], lerp(OM.low, ty, k), e) + bulge * (1 + c) * .5;
    z = lerp(o[2], s * rz, e) - .004 * e;
  } else {
    const q = (v - .27) / .73, r = lerp(.2015, .142, Math.pow(q, .9)), rz = lerp(.250, .160, Math.pow(q, .85)),
      yb = Math.exp(-Math.pow((q - .42) / .2, 2));
    const b = (.007 * Math.sin(q * 46 + s * 2.4) * yb * (.6 - .4 * c) + .005 * Math.sin(q * 21 + al * 2) * (1 - q)) * ease(0, .12, q);
    x = .8735 + .115 * Math.pow(q, .8) + c * (r + b);
    y = OM.low - q * 1.80 + .03 * c * q;
    z = -.004 - .03 * Math.sin(q * Math.PI) + .15 * q * q + s * (rz + b);
  }
  return [x * side, y, z];
}

// ---------- lapel: three kinds, one mesh ----------
// G fold, J start of the seam, T tip of the facing, C tip of the collar, qor: bend of the outer edge
export const LAPEL = {
  notch: { G: [.285, 2.74], J: [.40, 2.625], T: [.60, 2.525], C: [.525, 2.735], B1: [.29, 1.93], B2: [.51, 2.22] },
  peak: { G: [.285, 2.74], J: [.43, 2.575], T: [.725, 2.745], C: [.515, 2.70], B1: [.32, 1.90], B2: [.565, 2.24] },
  shawl: { G: [.285, 2.74], J: [.40, 2.705], T: [.515, 2.665], C: [.52, 2.675], B1: [.37, 1.84], B2: [.57, 2.20] },
};
const bz = (a, b, c, d, t) => {
  const s = 1 - t;
  return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
};
export function facingP(kind, s, r) {   // s: from the fold line to the edge, r: from the button to the shoulder
  const K = LAPEL[kind], y0 = YQ - .035, ry = lerp(y0, K.G[1], r), rx = edge(1, ry + .002), ex = bz(-.05, K.B1[0], K.B2[0], K.T[0], r),
    ey = bz(y0, K.B1[1], K.B2[1], K.T[1], r);
  let x = lerp(rx, ex, s), y = lerp(ry, ey, s);
  const w = Math.pow(r, 7), tx = s < .5 ? lerp(K.G[0], K.J[0], s * 2) : lerp(K.J[0], K.T[0], s * 2 - 1),
    ty = s < .5 ? lerp(K.G[1], K.J[1], s * 2) : lerp(K.J[1], K.T[1], s * 2 - 1);
  x += w * (tx - lerp(rx, K.T[0], s));
  y += w * (ty - lerp(K.G[1], K.T[1], s));
  const uz = ease(0, .25, r), curve = .030 * Math.sin(Math.PI * Math.min(1, s * 1.15)) * uz + .012 * ease(.25, 0, s) * uz;
  return [x, y, frontZ(x, y) + .046 + curve];
}
// pushes a point at least m away from the garment surface, so the lapel does not sink into the shoulder
const coverLevel = (x, y, z) => {
  const [a, f, b] = profile(y);
  return Math.pow(Math.pow(Math.abs(x) / (a + shoulderWide(y)), N) + Math.pow(Math.abs(z) / (z > 0 ? f : b), N), 1 / N) - 1;
};
function fromSurface(x, y, z, m) {
  for (let i = 0; i < 6; i++) {
    const h = .004, F = coverLevel(x, y, z), gx = (coverLevel(x + h, y, z) - F) / h, gy = (coverLevel(x, y + h, z) - F) / h, gz = (coverLevel(x, y, z + h) - F) / h,
      l = Math.hypot(gx, gy, gz) || 1, d = F / l;
    if (d > m - .001) break;
    const q = (m - d) / l * .8;
    x += gx * q;
    y += gy * q;
    z += gz * q;
  }
  return [x, y, z];
}
// collar around the neck: u 0..1 from the left front around the back to the right front, s from the inside out
export function lapelP(kind, u, s) {
  const K = LAPEL[kind], side = u < .5 ? -1 : 1, q = Math.abs(u - .5) * 2, k = 1 - q;   // k: 0 front end, 1 middle of the back
  const e = ease(0, .55, k), th = lerp(.32, -Math.PI / 2, Math.pow(k, .92)), ix = .322 * Math.cos(th), iz = .28 * Math.sin(th) + .02,
    iy = lerp(3.02, 3.13, ease(.3, 1, k));
  const ox = lerp(.54, .51, k) * Math.cos(th), oz = lerp(.30, .44, k) * Math.sin(th), oy = lerp(2.90, 2.875, k);
  let ax = lerp(ix, ox, s), ay = lerp(iy, oy, s) + .035 * Math.sin(Math.PI * s), az = lerp(iz, oz, s) - .01 * Math.sin(Math.PI * s);
  const fx = s < .5 ? lerp(K.G[0], K.J[0], s * 2) : lerp(K.J[0], K.C[0], s * 2 - 1),
    fy = s < .5 ? lerp(K.G[1], K.J[1], s * 2) : lerp(K.J[1], K.C[1], s * 2 - 1), fz = frontZ(fx, fy) + lerp(.058, .046, s) + .02 * Math.sin(Math.PI * s);
  // a curved path between the front end and the shoulder
  const p = e, mx = lerp(.32, .545, s), my = lerp(2.93, 2.845, s) + .02 * Math.sin(Math.PI * s), mz = frontZ(Math.min(mx, .53), my) * .9 + .05;
  const A = (1 - p) * (1 - p), B = 2 * p * (1 - p), C = p * p;
  const r = fromSurface(A * fx + B * mx + C * ax, A * fy + B * my + C * ay, A * fz + B * mz + C * az, lerp(.056, .043, s) + .012 * Math.sin(Math.PI * s));
  return [side * r[0], r[1], r[2]];
}

// ---------- change of size and cut (the same as in the shader) ----------
// D = { k: chest, w: waist, l: length }
export function deform(p, isSleeve, D) {
  let [x, y, z] = p;
  const g = Math.exp(-Math.pow((y - 1.2) / .62, 2));
  if (isSleeve) {
    const q = D.k * (1 - .72 * ease(2.75, 3.12, y));
    x *= 1 + q + Math.max(0, D.w) * (y > 1.2 ? g : 1);
    z *= 1 + q;
    return [x, y, z];
  }
  const h = 1 - .72 * ease(2.75, 3.12, y), q = D.k * h;
  x *= 1 + q + D.w * g;
  z *= 1 + q + D.w * .7 * g;
  y += D.l * Math.min(0, y - 1.35) / 1.35;
  return [x, y, z];
}
export const DEFORM = /* glsl */`
uniform vec3 uD;
vec3 deform(vec3 p, float sleeve){ float g=exp(-pow((p.y-1.2)/.62,2.));
  float q=uD.x*(1.-.72*smoothstep(2.75,3.12,p.y));
  if(sleeve>.5){ p.x*=1.+q+max(0.,uD.y)*(p.y>1.2?g:1.); p.z*=1.+q; return p; } p.x*=1.+q+uD.y*g; p.z*=1.+q+uD.y*.7*g; p.y+=uD.z*min(0.,p.y-1.35)/1.35; return p; }`;

// landing order 0..1: left sleeve, body from left to right, right sleeve
export function landingOrder(p, kind) {
  const [x, y] = p;
  if (kind === 'sleeve') return x < 0 ? .02 + .24 * (2.8 - y) / 2.6 : .66 + .34 * (2.8 - y) / 2.6;
  if (kind === 'lapel') return .20 + .16 * (x + .8) / 1.6 + .06 * (2.8 - y);
  return Math.min(.93, .16 + .40 * (x + .85) / 1.7 + .20 * (2.9 - y) / 2.9 + .04 * Math.sin(x * 9 + y * 5));
}
