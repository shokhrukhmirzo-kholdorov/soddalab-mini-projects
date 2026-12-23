// Head feathers: small ones lying smoothly back on the crown, heavy brow plates, large feathers falling from the cheek to the neck
import * as THREE from 'three';
import { base, headPoint } from './surface.js';

const V3 = THREE.Vector3;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
export const ADD = (X) => 0.1 + 0.5 * X; // height of the brow line: low at the beak, high at the temple

const yo = new V3();
const toSurface = (p, o) => headPoint(yo.set(p.x / 0.455, p.y / (p.y > 0 ? 0.445 : 0.54), p.z / 0.6).normalize(), o);
function normal(p) {
  const n = new V3(),
    c = new V3(),
    d = new V3(),
    u0 = p.clone().normalize(),
    t1 = new V3(0, 1, 0).cross(u0);
  if (t1.lengthSq() < 0.05) t1.set(1, 0, 0);
  t1.normalize().multiplyScalar(0.03);
  const t2 = u0.cross(t1);
  toSurface(p.clone().add(t1), c);
  toSurface(p.clone().add(t2), d);
  toSurface(p, n);
  c.sub(n);
  d.sub(n);
  n.crossVectors(c, d);
  if (n.dot(p) < 0) n.negate();
  return n.normalize();
}
// flow of the feathers: back on the crown, back and down on the sides, a fan running down from the beak on the cheek
function stream(p, n) {
  const X = Math.abs(p.x),
    top = smooth(-0.06, 0.1, p.y - ADD(X) + 0.06),
    f = new V3(mix(p.x * 1.5, p.x * 0.75, top), mix(-1, 0.2, top), mix(-0.25 - 1.1 * X * X, -1, top));
  return f.addScaledVector(n, -f.dot(n)).normalize();
}

export function headFeathersOf(add) {
  // free feather: not stuck to the surface, it opens down and outward over the neck
  const free = (p0, L, W, d, z, eg) => {
    const p = toSurface(p0, new V3()),
      outward = new V3(p.x, 0, p.z).normalize(),
      dd = d.normalize(),
      n = outward.addScaledVector(dd, -outward.dot(dd)).normalize();
    add({ kind: 'head', L, W, p: p.addScaledVector(n, z), qb: base(dd, n), eg, late: 0.8, ridge: 0, collar: true });
  };
  const feather = (p0, L, W, raise, x = {}) => {
    // it is followed until the tip lands on the surface; the bend comes from that
    const p = toSurface(p0, new V3()),
      n0 = normal(p),
      d0 = x.d ? x.d.addScaledVector(n0, -x.d.dot(n0)).normalize() : stream(p, n0),
      q = p.clone();
    let n = n0;
    for (let i = 0; i < 8; i++) {
      const y = x.d ? d0.clone().add(new V3(0, -0.07 * i, -0.3 * i)) : null,
        d = y ? y.addScaledVector(n, -y.dot(n)).normalize() : stream(q, n);
      q.addScaledVector(d, L / 8);
      toSurface(q.clone(), q);
      n = normal(q);
    }
    const T = q.sub(p),
      fall = Math.max(0, -T.dot(n0)),
      nn = n0.clone().multiplyScalar(Math.cos(raise)).addScaledVector(d0, -Math.sin(raise)),
      dd = d0.clone().multiplyScalar(Math.cos(raise)).addScaledVector(n0, Math.sin(raise));
    add({
      kind: 'head',
      L,
      W,
      p: p.addScaledVector(n0, x.z ?? 0.012),
      qb: base(dd, nn),
      eg: Math.min(1.5, (2 * fall) / L) + (x.lie || 0),
      late: 0.8,
      ridge: x.ridge || 0,
    });
  };

  // ---------- dense cover: points are about one feather width apart, left and right are mirrored ----------
  const taken = [],
    N = 2600,
    p = new V3(),
    u = new V3();
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N,
      s = Math.sqrt(1 - y * y),
      a = i * 2.39996;
    u.set(Math.abs(Math.cos(a) * s), y, Math.sin(a) * s);
    headPoint(u, p);
    let X = p.x;
    if (p.y < -0.34 && p.z < 0.1) continue;
    // no feathers in the eye socket, on the beak or under the brow
    const kx = X - 0.225,
      ky = p.y - 0.03 - kx * 0.4;
    if (p.z > 0.12 && Math.hypot(kx / 0.115, ky / 0.08) < 1) continue;
    if (p.z > 0.3 && X < 0.13 && p.y > -0.19 && p.y < 0.13) continue;
    if (p.z > 0.3 && X < 0.33 && p.y > -0.02 && p.y < ADD(X) + 0.02) continue;
    const old = smooth(-0.25, 0.35, p.z),
      top = smooth(-0.02, 0.16, p.y - ADD(X)),
      near = Math.hypot(X * 0.8, p.y + 0.02, p.z - 0.56),
      W = mix(0.125, top ? mix(0.046, 0.088, smooth(0.15, 0.62, near)) : mix(0.044, 0.112, smooth(0.18, 0.62, near)), old),
      L = W * mix(3.5, mix(3.3, 4.2, smooth(0.24, 0.36, p.y)), top);
    if (X < W * 0.55) X = 0;
    const j = new V3(X, p.y, p.z);
    if (
      taken.some(
        (q) => q.j.distanceTo(j) < 0.5 * (q.W + W) || (X && q.j.x + X < 0.62 * (q.W + W) * 0.8 && Math.abs(q.j.y - j.y) < W && Math.abs(q.j.z - j.z) < W),
      )
    )
      continue;
    taken.push({ j, W });
    for (const side of X ? [-1, 1] : [1])
      feather(new V3(side * X, j.y, j.z), L, W, mix(0.13, -0.01, top), {
        z: 0.01 + 0.012 * top,
        ridge: 0.6 * top * smooth(0.2, 0.34, p.y),
        lie: 0.55 * top * smooth(0.2, 0.32, p.y),
      });
  }
  // ---------- collar falling on the neck: long feathers under the cheek join the head to the chest ----------
  [
    [-0.2, 9, 0.6, 0.16, 0.4],
    [-0.32, 10, 0.74, 0.19, 0.52],
  ].forEach(([y, m, L, W, open], q) => {
    for (let i = 0; i < m; i++) {
      const a = ((i + (q ? 0.5 : 0)) / (m - (q ? 0 : 1)) - 0.5) * 4.2,
        s = Math.sin(a);
      free(new V3(s * 0.4, y, Math.cos(a) * 0.45), L, W, new V3(s * open, -1, Math.cos(a) * 0.3), q ? -0.03 : 0.0, 0.12);
    }
  });
  // ---------- large plates in the middle of the forehead and above the brow ----------
  for (const [y, L, W, z] of [
    [0.13, 0.22, 0.05, 0.05],
    [0.19, 0.26, 0.085, 0.036],
  ])
    feather(new V3(0, y, 0.54), L, W, 0.03, { z, d: new V3(0, 1, -0.4) });
  for (const side of [-1, 1])
    for (const [x, y, L, W, b, z, ridge] of [
      [0.05, 0.125, 0.35, 0.062, 0.56, 0.05, 0.3],
      [0.06, 0.18, 0.32, 0.06, 0.78, 0.034, 0.2],
      [0.24, 0.24, 0.24, 0.055, 0.2, 0.024, 0.2],
    ]) {
      feather(new V3(side * x, y, Math.sqrt(Math.max(0.02, 0.32 - x * x * 1.1 - y * y * 1.3))), L, W, 0.04, {
        d: new V3(side * Math.cos(b), Math.sin(b), -0.7),
        z,
        ridge,
      });
    }
}
