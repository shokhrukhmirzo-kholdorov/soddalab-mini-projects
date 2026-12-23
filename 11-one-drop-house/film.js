// Script: v (film time) -> w (building time), camera and sun. All of it is pure functions.
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';
import { HOUSE_HEIGHT, WINDOW } from './plan.js';

export const TOTAL = 38, INSIDE = 33.4;
export const GATE = [{ t: 4, title: 'inkDrop' }, { t: 9, title: 'drag' }, { t: 15, title: 'angle' }, { t: 21, title: 'material' }, { t: 28, title: 'enter' }, { t: INSIDE, title: 'assemble' }];
export const PHASE = [0, 4, 9, 15, 21, 28];
export const HIGH_LIMIT = HOUSE_HEIGHT - .06;
export const DROP0 = new THREE.Vector2(-1, -.4);
const linear = (t, q) => { if (t <= q[0][0]) return q[0][1]; for (let i = 1; i < q.length; i++) if (t < q[i][0]) return lerp(q[i - 1][1], q[i][1], (t - q[i - 1][0]) / (q[i][0] - q[i - 1][0])); return q[q.length - 1][1]; };

// once inside the house (28) the building is finished; at the end it runs backward in 3 seconds: house -> frame -> plan -> drop
export function construction(v) { return v <= 28 ? v : v < 34.7 ? 28 : linear(v, [[34.7, 27.2], [35.5, 21.2], [36.15, 15], [36.85, 9], [37.45, 4.55], [38, 3.4]]); }

export function state(w) {
  const h = {};
  h.fall = Math.max(0, w - 4);                                   // the fall of the drop
  h.front = -4 + 46 * Math.pow(ease(4.35, 8.9, w), .92) * (w > 4.4 ? 1 : 0);
  h.blot = ease(4.52, 5.5, w) * (1 - ease(7.6, 10.4, w));
  h.H = (HOUSE_HEIGHT + .4) * ease(9, 15, w);
  h.k1 = ease(15.05, 17.3, w); h.k2 = Math.min(1, Math.max(0, (w - 17.9) / 3.1)); h.curl = Math.min(1, Math.max(0, (w - 15.3) / 2.2)) * (1 - ease(19.4, 21.5, w));
  h.build = Math.min(1, Math.max(0, (w - 17.7) / 3.3));
  h.mat = Math.min(1, Math.max(0, (w - 21.2) / 3.3)); h.water = ease(22.8, 24.8, w); h.leaf = Math.min(1, Math.max(0, (w - 21.8) / 3)); h.inside = ease(23.6, 25.6, w);
  h.twisted = 1 - ease(13.4, 15.4, w) * (1 - ease(20.6, 22.4, w));
  return h;
}

// ---------- camera: monotone smooth keys (the speed has no breaks) ----------
function curve(K) {
  const n = K.length, m = K.map((_, i) => (i === 0 || i === n - 1 ? K[0][1].map(() => 0) : K[i][1].map((y, j) => {
    const a = (y - K[i - 1][1][j]) / (K[i][0] - K[i - 1][0]), b = (K[i + 1][1][j] - y) / (K[i + 1][0] - K[i][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); })));
  return (t, o) => {
    let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, u = Math.min(1, Math.max(0, (t - a) / h)), u2 = u * u, u3 = u2 * u;
    for (let j = 0; j < p.length; j++) o[j] = (2 * u3 - 3 * u2 + 1) * p[j] + (u3 - 2 * u2 + u) * h * m[i][j] + (3 * u2 - 2 * u3) * q[j] + (u3 - u2) * h * m[i + 1][j]; return o;
  };
}
// [x, y, z, look x, y, z, zoom]
const E = WINDOW.x;
const WIDE = curve([[0, [2.6, 7.4, 18.3, 1.0, 4.0, 0, 1]], [3.4, [3.9, 7.8, 17, .7, 3.9, 0, 1]], [4.4, [2.4, 10.5, 17, .3, 2.0, 0, 1]], [6.0, [0, 33, 8, 0, 0, 1.0, 1]], [8.6, [0, 36, 5.2, 0, 0, 1.2, 1]],
  [10.8, [-10, 25, 25, .6, .4, 0, 1]], [14.6, [-15.5, 16.5, 26.5, 1.1, 2.0, 0, 1]], [16.6, [-4, 6.2, 27.5, .4, 6.6, 0, .82]], [19.0, [3.5, 4.6, 27.5, .4, 6.4, 0, .84]], [21.4, [-8, 9, 26.5, .8, 4.2, 0, .95]],
  [23.6, [-16, 13.2, 23.5, 1.1, 2.4, 0, 1]], [27.4, [-12.6, 11.4, 24, 1.0, 2.6, 0, 1.02]], [29.2, [-1.6, 4.6, 17, -.5, 3.2, 0, .98]], [30.5, [-.3, 2.75, 7.6, -.4, 2.7, -5, .84]], [31.6, [-.55, 2.72, 2.9, -.6, 2.45, -5, .70]], [33.4, [-1.0, 2.7, 1.75, -.55, 2.35, -5, .66]],
  [34.0, [-.6, 2.72, 2.8, -.5, 2.6, -5, .72]], [35.0, [-1.5, 6.5, 17, -.2, 3.0, -1, .9]], [36.3, [-5, 17, 25, .4, 2.0, 0, 1]], [37.3, [1.2, 9.6, 19.6, .8, 3.4, 0, 1]], [38, [2.6, 7.4, 18.3, 1.0, 4.0, 0, 1]]]);
const UPRIGHT = curve([[0, [2.2, 9.2, 19.3, .5, 3.4, 0, 1]], [3.4, [3.2, 9.4, 18, .3, 3.3, 0, 1]], [4.4, [1.9, 13, 19, .2, 1.6, 0, 1]], [6.0, [.4, 44, 9, .4, 0, .8, 1]], [8.6, [.4, 48.5, 5.5, .4, 0, .9, 1]],
  [10.8, [-13, 32, 33, .8, 2, 0, 1]], [14.6, [-20, 22, 33, 1.0, 3.2, 0, 1]], [16.6, [-4, 8.5, 42, 1.0, 8.2, 0, .93]], [19.0, [3.5, 7, 42, 1.0, 7.8, 0, .93]], [21.4, [-12, 15, 39, 1.3, 4.6, 0, 1]],
  [23.6, [-22, 19.5, 33.5, 1.6, 2.6, 0, 1]], [27.4, [-17.5, 16.5, 35, 1.6, 2.8, 0, 1.02]], [29.2, [-1.8, 5.4, 19, -.5, 3.4, 0, .98]], [30.5, [-.22, 2.85, 8, -.4, 3.0, -5, .9]], [31.6, [-.3, 2.8, 2.9, -.5, 3.0, -5, .84]], [33.4, [-.9, 2.75, 1.85, -.8, 2.5, -5, .80]],
  [34.0, [-.26, 2.8, 2.8, -.4, 3.0, -5, .84]], [35.0, [-1.6, 8, 21, -.2, 3.0, -1, .92]], [36.3, [-6, 23, 33, .4, 1.8, 0, 1]], [37.3, [1, 12, 22, .5, 3.0, 0, 1]], [38, [2.2, 9.2, 19.3, .5, 3.4, 0, 1]]]);
const a = new Array(7).fill(0), b = new Array(7).fill(0);
// tall: 0 wide screen, 1 upright phone
// calm (reduced motion requested): the camera makes no wide flights up and around, it stays near the average point
const STILL = [[-9, 16, 27, .5, 2.2, 0, .95], [-11, 23, 38, .8, 2.6, 0, 1]];
export function cam(v, upright, calm = false) {
  WIDE(v, a); if (upright > 0) { UPRIGHT(v, b); for (let i = 0; i < 7; i++) a[i] = lerp(a[i], b[i], upright); }
  if (calm) { const k = .72 * (ease(3.6, 6, v) * (1 - ease(27, 30, v)) + ease(34.4, 35.6, v) * (1 - ease(36.2, 37.8, v))); for (let i = 0; i < 7; i++) a[i] = lerp(a[i], lerp(STILL[0][i], STILL[1][i], upright), k); }
  return a;
}

// direction of the sun: from the back left on the desk, from the front left on the house, through the left window inside
const SUN_PATH = curve([[0, [-15, 15, -11]], [8, [-15, 16, -10]], [13, [-15, 15, -9]], [17, [-10, 15, -15]], [20, [-13, 16, -9]], [24, [-17, 17, 9]], [28, [-17, 16, 8.5]], [30.5, [-17, 14.5, 4.2]], [34, [-17, 14.5, 4.2]], [36, [-16, 16, -4]], [38, [-15, 15, -11]]]);
const s = [0, 0, 0];
export const sun = (v, o) => { SUN_PATH(v, s); return o.set(s[0], s[1], s[2]).normalize(); };
export const shadowHalf = (v) => keys(v, [[0, 27], [14, 27], [16, 30], [20, 30], [23, 22], [28.5, 21], [30.5, 12], [33.8, 12], [35, 24], [38, 27]]);
export const skyMix = (v) => ease(14.2, 16.2, v) * (1 - ease(20.6, 22.2, v)) + ease(28, 29.4, v) * (1 - ease(34.3, 35.4, v));
export const door = (v) => ease(28.3, 30, v) * (1 - ease(34.2, 35.2, v));
export const frameAngle = (v) => 24 * ease(15.2, 18.6, v) * (1 - ease(19.6, 23, v)) - 9 * ease(9.6, 12, v) * (1 - ease(14, 16, v)) + 9 * ease(23.4, 26, v) * (1 - ease(26, 28.2, v));
