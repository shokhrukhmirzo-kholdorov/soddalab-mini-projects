// Camera path. Until second 28 the pose is given in metres of the inner room: this is where it passes through the glass
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';
import { LAMP, toOuter } from './bulb.js';
import { TABLE } from './furniture.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// [v, yaw, el, distance, target x, y, z, zoom], angles in degrees
const LANDSCAPE = [[0, -13, 3.5, 7.5, 0, .78, 0, 1.42], [4, -14, 3, 7.1, 0, .8, 0, 1.42], [9.8, -15, 2, 6.8, 0, .82, 0, 1.42], [14, -7, 4, 3.55, .06, .98, -.15, 1], [20.7, -1, 5, 3.4, .06, .98, -.15, 1], [23.7, -20, -3.6, 7.7, 0, .78, 0, 1.4], [28, -18, -3.3, 7.5, 0, .78, 0, 1.4]];
const UPRIGHT = [[0, -13, 3.5, 8.3, 0, .74, 0, 1.02], [4, -14, 3, 7.9, 0, .76, 0, 1.02], [9.8, -15, 2, 7.6, 0, .78, 0, 1.02], [14, -6, 4, 4.5, .04, 1.05, -.15, 1], [20.7, 0, 5, 4.3, .04, 1.05, -.15, 1], [23.7, -20, -3, 9.9, 0, .72, 0, 1.02], [28, -18, -2.8, 9.6, 0, .72, 0, 1.02]];
const END = { landscape: { p: V3(-.62, 1.04, 2.95), n: V3(.33, .8, -.3), z: .98 }, upright: { p: V3(-.3, 1.12, 4.1), n: V3(.3, .82, -.2), z: 1 } };

export function buildCamera() {
  const D = { inside: false, p: V3(), n: V3(), zoom: 1, rg: LAMP.insideR, gap: 1, yaw: 0, focal: 1 }, a = V3(), b = V3(), c = V3(), P1 = V3(), N1 = V3();
  const innermost = (Y, v, p, n) => { const q = [1, 2, 3, 4, 5, 6, 7].map((k) => keys(v, Y.map((y) => [y[0], y[k]]))), y = q[0] * Math.PI / 180, e = q[1] * Math.PI / 180; n.set(q[3], q[4], q[5]); p.set(Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)).multiplyScalar(q[2]).add(n); D.yaw = y; return q[6]; };
  return function cam(v, upright, wave) {
    LAMP.turning = lerp(.72, upright ? -.02 : -.1, v < 21.4 ? ease(12.9, 14.3, v) * (1 - ease(20, 21.3, v)) : v < 34 ? ease(28.3, 32, v) : 1 - ease(35.8, 37.8, v));   // moving back it still faces the front of the inner room
    const Y = upright ? UPRIGHT : LANDSCAPE, O = upright ? END.upright : END.landscape, R3 = upright ? 5.6 : 4.3; D.inside = false; D.rg = LAMP.insideR;
    if (v < 28) {
      D.zoom = innermost(Y, v, a, b); a.x += wave(2) * .03; a.y += wave(3, 1) * .018; D.rg = keys(v, [[0, LAMP.insideR], [10.3, LAMP.insideR], [13.6, R3], [20.9, R3], [23.5, LAMP.insideR]]);
      const g = (a.distanceTo(LAMP.insideM) - D.rg) * LAMP.R / D.rg; D.gap = g; if (g < .034) { D.inside = true; D.p.copy(a); D.n.copy(b); D.focal = a.distanceTo(c.set(0, .7, .1)); } else { toOuter(a, D.rg, D.p); toOuter(b, D.rg, D.n); D.focal = Math.max(.02, g + .012); }
    } else {
      const k = v < 34 ? ease(28, 32, v) : 1 - ease(35.8, 37.85, v), z = innermost(Y, v < 34 ? 28 : 0, a, b); a.x += wave(2) * .03; a.y += wave(3, 1) * .018; toOuter(a, LAMP.insideR, P1); toOuter(b, LAMP.insideR, N1);
      c.copy(O.p); c.x += ease(28, 36, v) * .16 + wave(2) * .02; c.y += wave(3, 1) * .012; D.p.lerpVectors(P1, c, k); D.n.lerpVectors(N1, O.n, k); D.zoom = Math.exp(lerp(Math.log(z), Math.log(O.z), k)); D.gap = D.p.distanceTo(LAMP.m) - LAMP.R; D.focal = lerp(P1.distanceTo(LAMP.m) - LAMP.R + .012, D.p.distanceTo(a.set(.4, .6, 0)), ease(0, .6, k));
    }
    return D;
  };
}
export { TABLE };
