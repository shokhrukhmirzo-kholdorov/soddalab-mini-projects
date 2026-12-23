// Frame: the box that has to be seen at each stage is fitted into the free part of the screen
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { T, TOTAL } from './timeline.js';
import { ZG } from './room.js';

// by screen kind: places of the islands, the wheel, the circle of coins and the frame boxes [x,y,z, half width, half height, tilt]
export const KINDS = {
  broad: { islandK: [.68, 1, 1.25], table: [4.35, .2], island: [[-5.5, .15, -.8], [0, 0, 0], [6.1, .25, -1]], wheel: [.1, 1.5, -4.6, 5.0], orbit: [4.5, 3.05, .56], carousel: [7.6, 3.2, .3], q: [[.35, -.6, 0, 9.3, 3.5, .13], [.2, 1.2, 0, 9.0, 5.0, .08], [0, -.12, 0, 5.3, 4.12, .27], [0, 1.95, 0, 3.4, 3.62, .13], [0, -.15, 0, 4.0, 2.75, .13], [1.0, -.75, ZG, 5.9, 4.5, .17]] },
  middle: { islandK: [.68, 1, 1.2], table: [4.1, .9], island: [[-4.4, 1.0, -2.4], [-.1, -.55, .6], [4.3, 1.1, -3.2]], wheel: [0, .9, -5.2, 5.0], orbit: [3.9, 3.05, .54], carousel: [6.4, 3.4, .9], q: [[.1, -.1, 0, 6.6, 3.7, .10], [0, 1.0, 0, 6.6, 5.0, .08], [0, -.14, 0, 4.6, 4.2, .27], [0, 1.95, 0, 3.0, 3.7, .13], [0, -.1, 0, 3.5, 2.8, .12], [.8, -.75, ZG, 5.2, 4.5, .17]] },
  upright: { island: [[-2.45, -2.0, 1.0], [-.22, 1.85, -.9], [1.55, -2.2, .9]], islandK: [.66, 1.02, 1.04], table: [2.75, 2.7], wheel: [0, 3.0, -4.8, 4.5], orbit: [2.95, 3.75, .50], carousel: [3.5, 3.6, 3.3], q: [[.08, -.5, 0, 4.3, 4.9, .12], [0, 1.0, 0, 4.3, 6.3, .08], [0, .1, 0, 3.55, 4.6, .24], [0, 1.4, 0, 2.75, 4.1, .14], [0, .3, 0, 3.05, 3.9, .10], [.5, -.7, ZG, 4.5, 4.5, .18]] },
};
export const screenKind = (w, h) => (h > w ? 'upright' : h < 520 ? 'middle' : 'broad');
// weights of the stages: which box counts now
const SPANS = [[T.yearly + .1, T.yearly + 2.2], [T.months + .2, T.months + 2.4], [T.compare, T.compare + 1.6], [T.select + .1, T.select + 2.1], [T.save + .3, 31.3]];
export const returnK = (v) => ease(T.close + .1, TOTAL - .25, v);
const p = new THREE.Vector3();
export function frameView(camera, v, J, glass, s, calm) {
  const Q = J.q.map((e) => [...e]); let o = Q[0]; SPANS.forEach(([a, b], i) => { const k = ease(a, b, v); o = o.map((e, j) => lerp(e, Q[i + 1][j], k)); }); const qa = returnK(v); o = o.map((e, j) => lerp(e, Q[0][j], qa));
  const [x, y, z, hw, hh, qi] = o, A = camera.aspect, tg = Math.tan(camera.fov * Math.PI / 360), d = Math.max(hh / (tg * glass.h), hw / (tg * A * glass.w)), power = calm ? .3 : 1;
  const yaw = power * (.05 * s.wave(1) + .10 * Math.sin((v / TOTAL) * Math.PI * 2) * (1 - ease(T.save, 31, v) * (1 - qa))), dot = qi + power * .012 * s.wave(2, 1);
  p.set(x, y, z); camera.position.set(x + d * Math.sin(yaw) * Math.cos(dot), y + d * Math.sin(dot), z + d * Math.cos(yaw) * Math.cos(dot)); camera.lookAt(p);
  camera.setViewOffset(innerWidth, innerHeight, (.5 - glass.x) * innerWidth, (.5 - glass.y) * innerHeight, innerWidth, innerHeight); return { d, p };
}
