// Camera shots: position and target. pane: aspect ratio of the visible part of the scene
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { lockerPlace } from './lockers.js';
import { CABINET, SHO } from './city.js';

const J = {
  basket: [-9.9, 2.05, 4.9, -9.9, 1.62, -4],
  courier: [.1, 4.1, 5.6, .15, 1.75, -11.5],
  pickup: [.8, 4.1, 9.9, 1.25, 1.95, -10],
  station: [2.6, 2.7, -3.0, 4.72, 3.05, -16],
  house: [-1.6, 4.35, -14.4, -1.45, 3.65, -23],
  box: [12.1, 3.2, 5.3, 12.1, 1.72, -4],
  atHome: [-2.5, 4.6, -15.9, -1.0, 3.05, -23],
};
const pair = () => ({ p: new THREE.Vector3(), l: new THREE.Vector3() });
export const SLOW = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function buildCamera() {
  const A = pair(), B = pair(), M = pair(), X = pair(); let frozen = 0, pane = 1;
  const frame = (n, o, k) => {
    if (n === 'freeze') { o.p.copy(M.p); o.l.copy(M.l); return; }
    if (n === 'locker') {   // the chosen locker up close; a little further away for the upper rows, so the coin fits too
      const [x, y] = lockerPlace(k), top = (y - .94) / 3.2;
      o.l.set(CABINET[0] + (x - (x < -1 ? .95 : .72)) * SHO, CABINET[1] + (y - .12 - .28 * top) * SHO, CABINET[2]); o.p.set(o.l.x - .55 * SHO, o.l.y + .55 * SHO, CABINET[2] + ((x < -1 ? 5.5 : 5.1) + .8 * top) * SHO);
    } else { const j = J[n]; o.p.set(j[0], j[1], j[2]); o.l.set(j[3], j[4], j[5]); }
    if (pane < 1.02) o.p.sub(o.l).multiplyScalar(1 + (1.02 - pane) * .25).add(o.l);   // a little further away on portrait phones
  };
  return {
    gaze: X.l, resize(o) { pane = o.pane; },
    update(camera, H, wave, gift) {
      if (H.freeze !== frozen) { frozen = H.freeze; M.p.copy(X.p); M.l.copy(X.l); }
      const { a, b, k } = H.shot, e = ease(0, 1, k); frame(a, A, H.lockerPlace); frame(b, B, H.lockerPlace); X.p.lerpVectors(A.p, B.p, e); X.l.lerpVectors(A.l, B.l, e);
      // from the box to its address: the camera passes over the tree and keeps its eye on the flying box
      const acrossTop = (b === 'locker' || b === 'atHome') && A.p.x > 9.5; if (acrossTop) X.l.lerp(gift, .85 * Math.sin(e * Math.PI));
      const rise = acrossTop ? 2.2 : SLOW ? 0 : Math.min(1.6, A.p.distanceTo(B.p) * .09), d = X.p.distanceTo(X.l) * (SLOW ? .003 : .012);
      X.p.y += Math.sin(e * Math.PI) * rise; camera.position.copy(X.p); camera.position.x += wave(3) * d * 1.6; camera.position.y += wave(2, 1) * d; camera.lookAt(X.l);
    },
  };
}
