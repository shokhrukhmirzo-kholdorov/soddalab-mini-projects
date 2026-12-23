// Camera places and paths of the box: used by both the demo and the live mode
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { CUBE_CENTER, cellFront, boxInCell } from './warehouse.js';

const V = THREE.Vector3;
export const SCREEN = { upright: false, low: false };   // phone upright / sideways
const J = (p, l, pt, lt) => ({ get p() { return SCREEN.upright ? pt ?? p : p; }, get l() { return SCREEN.upright ? lt ?? l : l; } });
export const FACING = {
  center: J([.2, .5, 5.7], [-.1, .2, -1], [0, .3, 7.0], [0, .1, -1]),
  left: J([1.0, 1.2, 3.3], [-1.75, .75, -.75], [2.1, 1.1, 3.6], [-2.6, .5, -.1]),
  right: J([-1.0, 1.2, 3.3], [1.75, .75, -.75], [-2.1, 1.1, 3.6], [2.6, .5, -.1]),
  top: J([-1.35, -1.75, 4.3], [.75, 1.35, -1.0], [-.8, -2.0, 5.0], [.75, 1.25, -.6]),
  low: J([-1.0, 1.9, 4.4], [.35, -1.7, -.9], [-.6, 2.1, 5.2], [.2, -1.3, -.6]),
};
export function facingPoint(n, p, l) { const q = FACING[n]; p.set(...q.p); l.set(...q.l); }
const DRAG = new V(2.2, .55, 0), ZERO = new V();   // on a phone held sideways the cube stands to the left of the history card
const _n = new V(), _c = new V(), _q = new THREE.Quaternion();
// close view of the cell with the box
export function boxAppearance(i, th, p, l, near = 0) {
  cellFront(i, 0, th, 0, { turn: 0, bend: 0 }, _c, _n); const upright = SCREEN.upright;
  if (Math.abs(_n.y) < .5) {   // side wall
    p.copy(_c).addScaledVector(_n, upright ? 3.7 : 2.95); p.z += upright ? 2.3 : 1.85; p.y += -.18; l.copy(_c).addScaledVector(_n, upright ? .28 : 1.0); l.z -= upright ? .75 : .80; l.y += upright ? -.30 : -.02;
  } else { p.copy(_c).addScaledVector(_n, lerp(upright ? 4.2 : 3.6, upright ? 2.6 : 2.05, near)); p.x -= lerp(1.5, .62, near); p.z += lerp(2.3, 1.05, near); l.copy(_c); l.x -= lerp(.35, 0, near); l.z -= lerp(.3, 0, near); l.addScaledVector(_n, .2); }
}
// view of the cube; f moves the camera back out of the room
export const CUBE_FRAME = () => (SCREEN.upright ? [0, -.9, 13.4] : SCREEN.low ? [0, -1.0, 12.4] : [0, -1.0, 10.4]);
export function assemblingCamera(f, p, l) {
  if (f <= 0) return; const e = ease(0, .80, f), a = 1 - e, k = CUBE_FRAME(), mz = 10;
  p.set(a * a * p.x + 2 * a * e * 0 + e * e * k[0], a * a * p.y + 2 * a * e * -.2 + e * e * k[1], a * a * p.z + 2 * a * e * mz + e * e * k[2]); l.lerp(_c.copy(CUBE_CENTER).add(SCREEN.low ? DRAG : ZERO), ease(0, .6, f));
}
export const AIR = new V(.1, .15, .35);

// Falling: it comes to the front of the cell, levels out and falls faster and faster along gravity (u 0..1)
const p0 = new V(), p1 = new V(), n1 = new V(), s1 = new V(), ONE = new V(1, 1, 1);
export function descent(p, q, bp, bq, i, u, th, f, cube) {
  boxInCell(i, true, th, f, cube, p1, _q); cellFront(i, 0, th, f, cube, p0, n1); const h0 = 1.75, a = ease(0, .46, u), bottom = p0.clone().sub(p1).dot(n1);   // bottom: from the mouth to rest
  let y; if (u < .40) y = h0 + .06 * Math.sin(Math.PI * u / .4); else { const s = (u - .40) / .42; y = s < 1 ? lerp(h0, -bottom, s * s) : -bottom + .045 * Math.abs(Math.sin(Math.PI * (u - .82) / .10)) * Math.exp(-(u - .82) * 26); }
  p1.copy(p0).addScaledVector(n1, y); p.lerpVectors(bp, p1, a); q.slerpQuaternions(bq, _q, a); return u > .40 && u < .84 ? ease(.42, .66, u) * (1 - ease(.76, .84, u)) : 0;
}
// From cell to cell, or back from the air into a cell: it swings around in front of the mouth (u 0..1)
export function returning(p, q, sk, bp, bq, bs, cameFrom, goesTo, lying, u, th, f, cube) {
  const e = ease(0, 1, u); boxInCell(goesTo, lying, th, f, cube, p1, _q, s1); cellFront(goesTo, 1.7, th, f, cube, n1); const A = bp.clone(), B = cameFrom >= 0 ? cellFront(cameFrom, 2.1, th, f, cube, new V()) : bp.clone(), C = n1.clone(), D = p1.clone(), S = [A, B, C, D], s = cameFrom >= 0 ? e * 3 : 1 + e * 2, k = Math.min(2, Math.floor(s)), t = s - k;
  // tangents: straight out of a cell and straight into a cell, without touching the side walls
  const b = S[k], c = S[k + 1], U = [[B, A, .5], [C, A, .3], [D, C, .8], [D, C, .5]]; for (const o of ['x', 'y', 'z']) { const ur = ([x, y, z]) => (x[o] - y[o]) * z, v0 = ur(U[k]), v1 = ur(U[k + 1]), t2 = t * t, t3 = t2 * t; p[o] = (2 * b[o] - 2 * c[o] + v0 + v1) * t3 + (-3 * b[o] + 3 * c[o] - 2 * v0 - v1) * t2 + v0 * t + b[o]; }
  q.slerpQuaternions(bq, _q, ease(.22, .72, e)); sk.copy(bs).lerp(ONE, ease(.05, .3, e)).lerp(s1, ease(.68, .92, e));
}
