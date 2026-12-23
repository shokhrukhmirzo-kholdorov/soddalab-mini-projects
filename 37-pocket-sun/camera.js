// Camera: the view of each stage (target, azimuth, elevation, width and height that must fit)
import { ease, lerp } from '../shared/utils.js';

export const KP = ['x', 'y', 'z', 'az', 'el', 'W', 'H'];          // W and H are logarithms
const k = (x, y, z, az, el, W, H) => ({ x, y, z, az, el, W: Math.log(W), H: Math.log(H) });
const V = {
  1: k(0, .12, 0, -40, 13, 6.9, 5.9), '1b': k(0, .14, 0, -37, 14, 6.7, 5.7),
  2: k(0, .7, 0, -28, 17, 8.4, 7.7), '2b': k(0, .75, 0, -22, 18, 8.4, 7.9),
  3: k(-.32, 1.5, .3, -37, 17, 2.9, 2.35), '3b': k(-.2, 1.45, .3, -29, 21, 2.9, 2.3),
  4: k(0, 1.02, 0, -8, 31, 6.4, 6.8), '4b': k(0, 1.02, 0, -1, 33, 6.2, 6.7),
  5: k(0, .8, .2, 4, 4, 2.98, 2.2), '5b': k(.02, .78, .2, -4, 5, 2.9, 2.16),
  6: k(.15, .15, 0, -6, 10, 6.8, 5.9), '6b': k(.15, .12, 0, -1, 11, 6.6, 5.7),
};
const PATH = [[0, '1'], [3.9, '1b'], [7, '2'], [9, '2b'], [11, '3'], [14.6, '3b'], [17.6, '4'], [20.6, '4b'], [23, '5'], [27.6, '5b'], [31, '6'], [35, '6b'], [38, '1']];

export function filmCamera(v, out) {
  let i = 1; while (i < PATH.length - 1 && v > PATH[i][0]) i++;
  const [a, A] = PATH[i - 1], [b, B] = PATH[i], f = ease(a, b, v); for (const q of KP) out[q] = lerp(V[A][q], V[B][q], f); return out;
}
// visitor mode: when the sun goes to the left horizon, the camera turns to show it
export function VIEW(b, u) { const K = { ...V[b] }; if (b === 2 || b === 6 || b === 1) K.az = lerp(K.az, 14, ease(.62, 1, u)); return K; }

// turn: how far the visitor turned the island; pane: share of free space
export function cameraSet(camera, K, turn, pane, ratio, tg, wave) {
  const az = (K.az + turn.az + wave(1) * 1.4) * Math.PI / 180, el = Math.min(75, Math.max(1.5, K.el + turn.el + wave(1, 1.1) * .7)) * Math.PI / 180;
  const d = Math.max(Math.exp(K.W) / 2 / (tg * ratio * pane.w), Math.exp(K.H) / 2 / (tg * pane.h));
  camera.position.set(K.x + Math.sin(az) * Math.cos(el) * d, K.y + Math.sin(el) * d, K.z + Math.cos(az) * Math.cos(el) * d); camera.lookAt(K.x, K.y, K.z); return d;
}
