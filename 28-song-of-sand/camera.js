// Camera: a cylindrical path around the record. Each key is [angle, radius, height, target x, y, z]; portrait phones have their own keys
import { keys, lerp, ease } from '../shared/utils.js';
const WIDE = [
  [0, 90, 6.9, 2.15, .30, .60, -.25], [3.9, 88, 6.4, 1.95, .34, .60, -.25],
  [6.2, 180, 3.45, .80, -1.45, .06, 1.35], [8.9, 186, 3.4, .76, -1.55, .07, 1.10],
  [11.6, 307, 4.05, .95, .70, .47, -2.10], [14.4, 309, 4.0, .91, .66, .47, -2.05],
  [17.0, 306, 4.15, 1.05, -.35, .26, -2.05], [19.8, 308, 4.1, 1.0, -.40, .26, -2.05],
  [23.6, 257, 6.15, .82, -.45, 1.21, -1.7], [27.6, 254, 5.95, .74, -.45, 1.23, -1.7],
  [31.4, 92, 4.35, .68, .78, .26, -.2], [33.8, 88, 4.15, .60, .86, .27, -.2], [36, 90, 6.9, 2.15, .30, .60, -.25]];
const TALL = [
  [0, 88, 9.4, 3.0, .62, 1.0, -.3], [3.9, 86, 8.7, 2.8, .66, .95, -.3],
  [6.2, 176, 4.1, 1.35, -1.5, .1, .10], [8.9, 184, 4.0, 1.3, -1.5, .1, -.2],
  [11.6, 295, 4.35, 1.15, .70, .32, -2.0], [14.4, 297, 4.3, 1.1, .68, .32, -1.95],
  [17.0, 300, 5.5, 1.8, -.35, .2, -1.7], [19.8, 302, 5.4, 1.75, -.35, .2, -1.7],
  [23.6, 256, 7.5, 1.35, -.45, 1.1, -1.7], [27.6, 253, 7.3, 1.25, -.45, 1.1, -1.7],
  [31.4, 89, 6.7, 1.75, .72, .50, -.2], [33.8, 86, 6.4, 1.65, .76, .48, -.2], [36, 88, 9.4, 3.0, .62, 1.0, -.3]];
const carrying = (J, i) => J.map((q) => [q[0], q[i]]), JJ = [WIDE, TALL].map((J) => [1, 2, 3, 4, 5, 6].map((i) => carrying(J, i)));
// extra: when the passage is longer than usual (radians), the camera steps back so that pillar A stays in view
export function putCamera(cam, v, upright, s, calm, extra = 0, low = 0) {
  const q = JJ[0].map((k, i) => lerp(keys(v, k), keys(v, JJ[1][i]), upright)), d = calm ? 0 : 1; let a = (q[0] + d * (1.3 * s.wave(2) + .6 * s.wave(5, 1))) * Math.PI / 180, r = q[1] + d * .05 * s.wave(3, .7);
  const w = ease(15, 17, v) * (1 - ease(20.5, 23, v)) * extra; a += Math.min(.24, w * .8); r += w * 1.1; q[2] += w * .7;
  if (low) { const h = low * ease(20.5, 23, v) * (1 - ease(28, 31, v)); r += h * .55; q[4] += h * .22; } // low screens: the top of the ring stays below the album bar
  cam.position.set(Math.cos(a) * r, q[2] + d * .035 * s.wave(4, 2), Math.sin(a) * r); cam.lookAt(q[3], q[4], q[5]); return cam;
}
