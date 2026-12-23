// Surfaces of the falcon and the egg: a is the angle from the front, y the height. The feathers lie on them like roof tiles.
import * as THREE from 'three';

const V3 = THREE.Vector3;
// table: [y, width, depth, z offset]
function profile(J) {
  const y0 = J[0][0],
    y1 = J[J.length - 1][0];
  const take = (y, k) => {
    y = Math.min(y1, Math.max(y0, y));
    let i = 1;
    while (i < J.length - 1 && J[i][0] < y) i++;
    const a = J[i - 1],
      b = J[i],
      o = J[Math.max(0, i - 2)],
      c = J[Math.min(J.length - 1, i + 1)],
      h = b[0] - a[0],
      t = (y - a[0]) / h;
    const ma = ((b[k] - o[k]) / (b[0] - o[0])) * h,
      mb = ((c[k] - a[k]) / (c[0] - a[0])) * h,
      t2 = t * t,
      t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * mb;
  };
  const point = (a, y, out = new V3()) => out.set(Math.sin(a) * take(y, 1), y, Math.cos(a) * take(y, 2) + take(y, 3));
  return { y0, y1, point };
}
export const BODY = profile([
  [0.8, 0.08, 0.1, -0.12],
  [1.0, 0.36, 0.36, -0.07],
  [1.35, 0.57, 0.55, -0.02],
  [1.8, 0.71, 0.68, 0.04],
  [2.2, 0.77, 0.73, 0.06],
  [2.55, 0.78, 0.68, 0.03],
  [2.85, 0.78, 0.65, 0.02],
  [3.1, 0.7, 0.6, 0.04],
  [3.42, 0.56, 0.53, 0.08],
]);
export const MANTLE = profile([
  [0.3, 0.3, 0.36, -0.42],
  [0.8, 0.56, 0.5, -0.22],
  [1.3, 0.82, 0.7, -0.08],
  [1.8, 0.96, 0.82, 0.0],
  [2.3, 1.07, 0.9, 0.02],
  [2.55, 1.1, 0.87, 0.0],
  [2.78, 1.03, 0.8, 0.0],
  [3.0, 0.84, 0.67, 0.02],
  [3.32, 0.56, 0.52, 0.06],
]);
export const CURTAIN = profile([
  [0.6, 0.55, 0.5, 0],
  [1.2, 0.92, 0.78, 0.02],
  [1.8, 1.1, 0.92, 0.05],
  [2.4, 1.2, 1.0, 0.08],
  [2.9, 1.16, 1.06, 0.12],
  [3.3, 1.06, 1.06, 0.2],
  [3.7, 0.92, 0.98, 0.22],
  [4.05, 0.68, 0.74, 0.18],
  [4.35, 0.25, 0.3, 0.1],
]);
export const EGG = profile([
  [0, 0.2, 0.2, 0],
  [0.12, 0.56, 0.56, 0],
  [0.45, 0.95, 0.95, 0],
  [0.95, 1.2, 1.18, 0],
  [1.4, 1.27, 1.24, 0],
  [1.9, 1.21, 1.18, 0],
  [2.4, 1.0, 1.0, 0],
  [2.8, 0.7, 0.72, 0],
  [3.05, 0.4, 0.42, 0],
  [3.2, 0.06, 0.06, 0],
]);

const _p = new V3(),
  _q = new V3(),
  _r = new V3(),
  _td = new V3(),
  _ta = new V3(),
  _n = new V3(),
  _d = new V3(),
  _x = new V3(),
  _m = new THREE.Matrix4();
export function base(d, n, q = new THREE.Quaternion()) {
  // d is the length of the feather, n its face
  _x.crossVectors(d, n).normalize();
  _n.crossVectors(_x, d).normalize();
  return q.setFromRotationMatrix(_m.makeBasis(_x, d, _n));
}
// rho: 0 down, + toward the front middle; the tilt lifts the tip off the surface; the lift is the height of the root
export function place(S, side, a, y, rho, slanted = 0.1, raise = 0.02) {
  const e = 0.012;
  S.point(a, y, _p);
  S.point(a, y - e, _q);
  _td.subVectors(_q, _p).normalize();
  S.point(a - e, y, _r);
  _ta.subVectors(_r, _p).normalize();
  _n.crossVectors(_td, _ta);
  if (_n.dot(_r.set(Math.sin(a), 0.0, Math.cos(a))) < 0) _n.negate();
  _n.normalize();
  _d.copy(_td).multiplyScalar(Math.cos(rho)).addScaledVector(_ta, Math.sin(rho));
  _d.addScaledVector(_n, -_d.dot(_n)).normalize();
  const n = _n.clone(),
    d = _d.clone().multiplyScalar(Math.cos(slanted)).addScaledVector(n, Math.sin(slanted)),
    n2 = n.clone().multiplyScalar(Math.cos(slanted)).addScaledVector(_d, -Math.sin(slanted)),
    p = _p.clone().addScaledVector(n, raise);
  if (side < 0) {
    p.x *= -1;
    d.x *= -1;
    n2.x *= -1;
  }
  return pose(p, d.normalize(), n2.normalize());
}
// cylindrical coordinates: the wing goes around the body, not through it
export function pose(p, d, n, bend = null) {
  return { a: Math.atan2(p.x, p.z), r: Math.hypot(p.x, p.z), y: p.y, q: base(d, n), bend };
}

// ---------- surface of the head (center of the head at 0, front +z) ----------
const g = (u, x, y, z, k) => Math.exp(-k * ((u.x - x) ** 2 + (u.y - y) ** 2 + (u.z - z) ** 2));
const S01 = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function headPoint(u, out = new V3()) {
  const k = S01(0.5, 1.02, u.z),
    X = Math.abs(u.x),
    w = { x: X, y: u.y, z: u.z };
  out.set(u.x * 0.455, u.y * (u.y > 0 ? 0.445 : 0.54), u.z * (u.z > 0 ? 0.6 : 0.6));
  out.x *= 1 - 0.36 * k;
  out.y = out.y * (1 - 0.34 * k) - 0.03 * k;
  out.z *= 1 + 0.06 * k;
  const add = g(w, 0.6, 0.42, 0.68, 14) * 0.06,
    depth = g(w, 0.52, 0.08, 0.82, 26) * 0.06,
    cheek = g(w, 0.75, -0.6, 0.3, 4) * 0.06,
    s = 1 + (add + cheek - depth) / 0.55;
  return out.multiplyScalar(s);
}
