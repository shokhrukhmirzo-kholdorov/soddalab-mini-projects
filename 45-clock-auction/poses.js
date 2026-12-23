// Camera poses: the target point, the direction (degrees) and the half size that has to fit into the free part of the screen
import { ease, lerp } from '../shared/utils.js';
import { LENS_AT } from './camera-lot.js';
import { REMOTE } from './lever.js';
import { T, TOTAL } from './script.js';

// tg: tangents of the half angles of the free area; lift: height of the platform
export function pose(title, tg, lift, upright) {
  const m = (w, h) => Math.max(w / tg.x, h / tg.y);
  if (title === 'lens') return { x: LENS_AT.x - .03, y: LENS_AT.y + lift, z: .62, az: -21, el: 9, d: m(.47, .47) };
  if (title === 'auction') return { x: upright ? .06 : .05, y: REMOTE.y + (upright ? 1.18 : 1.02) + .32 * lift + (tg.q ? .12 : 0), z: REMOTE.z, az: upright ? -1 : -2, el: upright ? 6.5 : 5.5, d: m(1.80, 1.36 + .30 * lift + (tg.q ? .22 : 0)) };
  if (title === 'finale') return { x: 0, y: .72 + lift - (tg.q ? .16 : 0), z: 0, az: 3, el: 3.6, d: m(2.0, tg.q ? 2.16 : 2.0) };
  return { x: 0, y: .55 + lift, z: 0, az: 0, el: 6, d: m(1.98, 1.95) };
}
const KEY = ['x', 'y', 'z', 'az', 'el'];
export function mixed(a, b, k, o = {}) {
  for (const n of KEY) o[n] = lerp(a[n], b[n], k);
  o.d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), k));
  return o;
}
export function demoPose(v, tg, lift, upright) {
  const L = pose('lot', tg, lift, upright), O = pose('lens', tg, lift, upright), S = pose('auction', tg, lift, upright), Y = pose('finale', tg, lift, upright);
  L.az = -5 + 5 * ease(-1.5, 4, v); if (v > 20) L.az = -5 + 5 * ease(-1.5, 4, v - TOTAL);
  L.d *= 1.04 - .04 * ease(0, 4, v) * (v > 20 ? 0 : 1);
  O.az += lerp(0, 9, ease(4.4, 8.8, v)); O.d *= 1.05 - .10 * ease(4.6, 8.6, v);
  S.d *= 1 - .05 * ease(9.5, 15, v) + .05 * ease(16, 18, v) - .03 * ease(22, 27, v); S.az += 3 * ease(10, 28, v);
  Y.az += lerp(-7, 5, ease(28.6, 39, v)); Y.d *= 1.05 - .09 * ease(29.5, 38, v);
  const o = mixed(L, O, ease(T.lensAt - .7, T.lensAt + 1.4, v)); mixed(o, S, ease(8.1, 10.1, v), o); mixed(o, Y, ease(28, 30.2, v), o);
  return mixed(o, L, ease(T.wayBack - .1, TOTAL - .15, v), o);
}
export function putCamera(camera, p, dx = 0, dy = 0) {
  const a = (p.az + dx) * Math.PI / 180, e = (p.el + dy) * Math.PI / 180, c = Math.cos(e);
  camera.position.set(p.x + Math.sin(a) * c * p.d, p.y + Math.sin(e) * p.d, p.z + Math.cos(a) * c * p.d); camera.lookAt(p.x, p.y, p.z);
}
