// Camera: in every phase the needed box (center, half width, half height) is fitted into the free part of the stage
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';

export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = (x, y, z, en, bo, d, p, b = 0) => [x, y, z, en, bo, Math.log(d), p, b];     // d distance, p tilt from above, b turn to the side
const og = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));

// with reduced motion a change of view takes longer (it is slower), and there is no sway and no side turn
export function cameraTally(v, upright, focal, wave) {
  if (!REDUCED) return placing(v, upright, focal, wave);
  const N = 7, R = Array(8).fill(0); for (let i = -N; i <= N; i++) placing((v + i * .22 + 36) % 36, upright, focal, wave).forEach((x, j) => { R[j] += x / (2 * N + 1); });
  return R;
}
function placing(v, upright, focal, wave) {
  const A = Q(0, upright ? 1.94 : 1.92, .1, 2.34, upright ? 2.14 : 2.12, 9.2, .115), A2 = Q(0, upright ? 1.90 : 1.88, .1, 2.28, upright ? 2.08 : 2.06, 8.7, .125, .03);
  const E = Q(0, 1.72, .2, 2.28, 1.92, 8.2, .13, -.03), P = Q(0, upright ? .95 : .74, .2, 2.42, upright ? 1.0 : .92, 7.6, .135, -.05), P2 = Q(0, upright ? .95 : .74, .2, 2.36, upright ? 1.0 : .88, 7.2, .15, .05);
  const tagParts = (2 - focal) / 2, S = Q(-tagParts * .22, upright ? .98 : .82, .5, 2.46, 1.02, 6.6, .13, tagParts * .16), S2 = Q(-tagParts * .22, upright ? .98 : .82, .5, 2.40, .98, 6.3, .14, tagParts * .11);
  const M = Q(0, 1.36, .85, upright ? 1.78 : 1.98, 1.44, 6.4, .11, -.04), M2 = Q(0, 1.32, .85, upright ? 1.72 : 1.9, 1.38, 6.1, .14, .05);
  const O = Q(0, 1.10, .3, 2.44, 1.30, 7.8, .13, .02), T = Q(0, 1.20, .1, 2.56, upright ? 1.6 : 1.5, 8.2, .10, -.04), T2 = Q(0, 1.20, .1, 2.48, upright ? 1.55 : 1.46, 7.9, .115, .05);
  let k;
  if (v < 3.6) k = og(A, A2, ease(0, 3.6, v)); else if (v < 8.4) k = og(A2, E, ease(4.4, 7.2, v)); else if (v < 10.4) k = og(E, P, ease(8.4, 10.2, v)); else if (v < 14.6) k = og(P, P2, ease(10.4, 14.6, v));
  else if (v < 16.4) k = og(P2, S, ease(14.6, 16.2, v)); else if (v < 20.6) k = og(S, S2, ease(16.4, 20.6, v)); else if (v < 22.6) k = og(S2, M, ease(20.6, 22.4, v)); else if (v < 26.8) k = og(M, M2, ease(22.6, 26.8, v));
  else if (v < 28.6) k = og(M2, O, ease(26.8, 28.3, v)); else if (v < 31) k = og(O, T, ease(28.7, 30.8, v)); else if (v < 34) k = og(T, T2, ease(31, 34, v)); else k = og(T2, A, ease(34.1, 36, v));
  const s = REDUCED ? 0 : 1; k[7] = (REDUCED ? 0 : k[7]) + wave(1) * .012 * s; k[6] += wave(2, 1) * .005 * s; k[5] = Math.exp(k[5]);
  return k;
}

const c = new THREE.Vector3();
// R: free space for the scene (px)
export function putCamera(camera, k, R, w, h) {
  const [x, y, z, en, bo, d, p, b] = k; c.set(x, y, z);
  camera.position.set(x + Math.sin(b) * Math.cos(p) * d, y + Math.sin(p) * d, z + Math.cos(b) * Math.cos(p) * d); camera.up.set(0, 1, 0); camera.lookAt(c);
  const tg = Math.tan(camera.fov * Math.PI / 360);
  camera.zoom = Math.min(tg * d / en * R.w / h, tg * d / bo * R.h / h);
  camera.setViewOffset(w, h, w / 2 - (R.x + R.w / 2), h / 2 - (R.y + R.h / 2), w, h); camera.updateMatrixWorld();
}
