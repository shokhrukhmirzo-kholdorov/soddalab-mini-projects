// Camera: six points of view, their weights come from the model. Upright phones have their own distance and angle
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { trackPoint } from './track.js';

export const SCREEN = { upright: false, low: false };
const P = new THREE.Vector3(), T = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
export const FINAL = (o, upright = SCREEN.upright) => upright ? trackPoint(35.5, 5.4, 12.8, o) : trackPoint(38.4, 4.2, 11.2, o);
const O = new THREE.Vector3(), turnToStation = (H, b, k) => b.lerp(trackPoint(52, 1.5, 0, O).sub(a).normalize().multiplyScalar(12).add(a), k * (1 - ease(24, 38, H.x)));
const SHOT = {
  wide: [
    (H) => { a.set(-4.6, 1.9, 5.7); b.set(-1.2, 1.15, -3.4); a.lerp(b, .06 * ease(0, 4, H.foldT) - .2 * (1 - ease(.5, 1.75, H.foldT)) * (H.rideT > 0 ? 0 : 1)); },
    (H) => { a.set(1.2, 2.5, 8.2); b.set(.1, .95, -1.4); a.x -= .12 * H.rideT; a.z -= .2 * H.rideT; },
    (H) => { trackPoint(H.x - 12, 4.9, 7.4, a); trackPoint(H.x + 1, -.75, .3, b); turnToStation(H, b, .38); },
    (H) => { trackPoint(H.x - 8.8, 2.6, 9.6, a); trackPoint(H.x + 3.4, .4, -.4, b); },
    (H) => { trackPoint(H.x - 9.2, 2.5, 9.2, a); trackPoint(H.x + 3.6, .5, -.6, b); },
    (H) => { FINAL(a, false);
      trackPoint(52.2, SCREEN.low ? 3.35 : 2.75, 0, b);
      a.y += .25 * ease(0, 4, H.arrival);
      a.sub(b).multiplyScalar(SCREEN.low ? 1.22 : 1.1).add(b); },
  ],
  upright: [
    (H) => { a.set(-11.2, 4, 8); b.set(-.9, .8, -4); a.lerp(b, .05 * ease(0, 4, H.foldT)); },
    (H) => { a.set(-3.6, 3.6, 12.2); b.set(-2.75, 1.2, -1.4); a.z -= .25 * H.rideT; },
    (H) => { trackPoint(H.x - 14.5, 7.2, 5.6, a); trackPoint(H.x + 2.2, -.6, .1, b); a.y += 1; turnToStation(H, b, .3); },
    (H) => { trackPoint(H.x - 13.5, 4.8, 8.6, a); trackPoint(H.x + 2.4, 1.0, -.8, b); },
    (H) => { trackPoint(H.x - 14, 4.6, 8.2, a); trackPoint(H.x + 2.4, 1.1, -.9, b); },
    (H) => { FINAL(a, true); trackPoint(lerp(47, 50.2, ease(43, 50.5, H.x)), 2.6, 0, b); },
  ],
};
export function putCamera(H, cam, s) {
  P.set(0, 0, 0);
  T.set(0, 0, 0);
  let j = 0;
  for (let i = 0; i < 6; i++) { const w = H.w[i];
    if (w < 1e-4) continue;
    SHOT[SCREEN.upright ? 'upright' : 'wide'][i](H);
    P.addScaledVector(a, w);
    T.addScaledVector(b, w);
    j += w; }
  P.multiplyScalar(1 / j);
  T.multiplyScalar(1 / j);
  if (H.phase === 'goBack') { const u = Math.sin(Math.PI * H.w[0]);
    P.y += 2.4 * u;
    T.lerp(trackPoint(lerp(50, 34, H.w[0]), .4, 0, O), .85 * Math.min(1, u * 1.6)); }
  P.x += .07 * s.wave(2); P.y += .05 * s.wave(3, 1); return { P, T };
}
