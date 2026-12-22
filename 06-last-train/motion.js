// Motion of the train, the carriages and the camera: pure functions of time.
import * as THREE from 'three';
import { ease, lerp } from './utils.js';
import { onTrack, corner } from './kit.js';

export const TOTAL = 18, WAIT = 7.4, PRESS = 10.25, SEAM = 17.1, S0 = -2.35, DEPART = 11.45;
export const sceneTime = (t) => t > SEAM ? t - TOTAL : t;   // the loop seam is hidden in the light of the tunnel

export function distanceAt(t) {   // place of the center of the locomotive along the track
  if (t < 4.6) return S0 - 62 * (1 - t / 4.6) ** 2;
  if (t < DEPART) return S0;
  const u = t - DEPART, ch = 2.157;   // constant speed after 14 seconds
  const w = Math.max(0, t - 12), qo = w < 2 ? 1.75 * w * w : 7 * (w - 1);
  return S0 + (u < ch ? 5.1 * u * u : 5.1 * ch * ch + 22 * (u - ch)) + qo;
}

// monotone cubic (no overshoot, no stop at the keys)
export function smoothPath(K) {
  const n = K.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => {
    if (t <= K[0][0]) return K[0][1] + m[0] * (t - K[0][0]); if (t >= K[n - 1][0]) return K[n - 1][1];
    let i = 0; while (t > K[i + 1][0]) i++;
    const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, a = u * u, b = a * u;
    return K[i][1] * (2 * b - 3 * a + 1) + m[i] * h * (b - 2 * a + u) + K[i + 1][1] * (3 * a - 2 * b) + m[i + 1] * h * (b - a);
  };
}
const path3 = (K) => { const f = [1, 2, 3].map((j) => smoothPath(K.map((k) => [k[0], k[j]]))); return (t, o) => o.set(f[0](t), f[1](t), f[2](t)); };

// camera in world space (arrival and form)
const dK = path3([[0, -4.6, 8.6, 9], [1.6, -4.1, 7.2, 9.6], [3.2, -2.7, 4.4, 10.6], [4.7, -1.1, 3.1, 11.4], [6.2, 0, 3.75, 12.25], [10.5, 0, 3.75, 12.05], [11.3, -1.2, 2.9, 11.2], [12.6, -4.6, 1.9, 12.5], [13.4, -5.4, 1.8, 14]]);
const dN = path3([[0, .4, 4.2, -40], [1.6, .3, 3.2, -34], [3.2, 0, 2.2, -14], [4.7, 0, 3.0, -2], [6.2, 0, 3.95, 0], [10.5, 0, 3.95, 0], [11.3, 0, 3, 0], [12.6, 0, 2, 3], [13.4, 0, 2, 9]]);
// camera relative to the train (chase)
const qK = path3([[11.5, -5.2, 2.2, 9], [12.9, -5.6, 2, 0], [14, -5.8, 2.5, -13]]);
const qN = path3([[11.5, 0, 1.8, 1], [12.9, 0, 1.9, .5], [14, 0, 2.1, 2]]);
// portal shot: [t, along the track, to the right of it, height]
const hK = path3([[12.9, 8, 4, 1.8], [13.4, 13.4, 1.75, 1.2], [14, 19.6, 1.85, 1.2], [14.5, 26, 1.9, 1.5], [14.9, 31.5, 1.7, 2.3], [15.3, 36, .2, 2.9], [15.7, 38, -.4, 3], [16.5, 40.3, -.3, 3], [16.8, 46, 0, 2.7], [17.1, 62, 0, 2.4], [18, 110, 0, 2.4]]);
const hN = path3([[12.9, 4, 2.6, 24], [13.4, 7.3, 4.6, 40], [14, 12, 5.4, 50], [14.6, 11.2, 4.4, 50], [15.3, 9.2, 3.7, 50], [16.4, 9, 3.75, 50], [16.8, 9, 2.6, 62], [17.1, 9, 2.4, 90], [18, 9, 2.4, 150]]);

const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
export function cameraPath(t, eye, aim, wide) {
  dK(t, eye); dN(t, aim);
  if (wide > 0) { const f = ease(4.2, 6.2, t) * (1 - ease(10.6, 11.6, t)); eye.z += f * wide * .9; eye.y += f * wide * .1; }
  const k = ease(11.5, 13.3, t); if (k <= 0) return;
  const s = distanceAt(t); onTrack(s, p); const g = corner(s) * .8;
  qK(t, a).applyAxisAngle(Y, g).add(p); qN(t, b).applyAxisAngle(Y, g).add(p);
  if (wide > 0) a.x -= wide * 1.2;
  eye.lerp(a, k); aim.lerp(b, k);
  const h = ease(12.8, 13.8, t); if (h <= 0) return;
  hK(t, a); hN(t, b); b.y += .5 * wide * ease(14.9, 15.8, t) * (1 - ease(16.5, 16.9, t));   // wide screens: the whole greeting board stays in the frame
  onTrack(a.x, p); eye.lerp(a.set(p.x - a.y, a.z, p.z), h); aim.lerp(b, h);
}

// the train: how far the center of each carriage is behind the locomotive
export const TENDER = 3.62, CARS = [7.12, 11.84, 16.56, 21.28];
export function onRails(s, g) { onTrack(s, g.position); g.rotation.set(0, corner(s), 0); }

// carriages of the form: i=0 username (upper), i=1 password
export const LEAVE = [[4.35, 6.0], [4.75, 6.35]], RETURN = [[10.75, 11.4], [10.6, 11.25]], SLOT = [[0, 5.42, .55], [0, 2.78, .55]];
export function flight(i, t) { return ease(LEAVE[i][0], LEAVE[i][1], t) * (1 - ease(RETURN[i][0], RETURN[i][1], t)); }
export function carPose(i, t, s, o) {   // o: { p, k, yaw, roll }
  const k = flight(i, t), uz = onTrack(s - CARS[i], q), L = SLOT[i], spread = Math.sin(Math.PI * k), ya = i ? 1 : -1;
  const kx = ease(0, 1, k), kz = k ** 2;
  o.p.set(lerp(uz.x, L[0], kx) + ya * spread * 1.5, lerp(0, L[1], Math.min(1, k * 1.25)) + spread * 2.4, lerp(uz.z, L[2], kz) + spread * .6);
  o.k = k; o.yaw = lerp(corner(s - CARS[i]), -Math.PI / 2, ease(.12, .95, k)); o.roll = ya * spread * .22; return o;
}
