// Timetable of the story: gates, camera and state of the station. All pure functions of v
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';

export const TOTAL = 38;
export const T = {
  turnOn: 3.4, separate: 9, open: 14.6, openedNow: 16.2, close: 20.6, markOne: 23.4, archive: 28, flight: 28.9, again: 35.2
};
export const GATE = [
  { t: T.turnOn, title: 'turnOn' }, { t: T.separate, title: 'separate' }, { t: T.open, title: 'open' }, { t: T.close, title: 'close' },
    { t: T.markOne, title: 'markOne' }, { t: T.archive, title: 'archive' }, { t: T.again, title: 'again' }
];
export const ARRIVAL = [6.4, 7.1, 7.8];   // the moment each message arrives
const V3 = THREE.Vector3, G = Math.PI / 180;

// turn of the station: angle of the port in the world (90 = toward the viewer, 180 = left), tilts
export function stationState(v, oscillation, near) {
  const port = keys(
    v, [[0, 212], [T.turnOn, 200], [8.6, 146], [14, 140], [21, 140], [24, 146], [28.6, 132], [31.5, 138], [TOTAL, 212]]
  ) + oscillation * 9 * (1 - near);
  return {
    port: port * G,
    slanted: keys(v, [[0, 0], [T.turnOn + .2, 0], [8.4, 15], [20.8, 15], [23.6, 3], [29, 3], [32, 0], [TOTAL, 0]]) * G,
    side: keys(v, [[0, 0], [T.turnOn + .2, 0], [8.4, 24], [20.8, 24], [23.6, 9], [28.4, 9], [32, 0], [TOTAL, 0]]) * G
  };
}

// shots: target, half width and height that must be visible (world units), elevation of the camera
const WIDE = {
  landscape: [
    [0, [0, -.05, 0], 6.15, 3.75, 20], [T.turnOn, [0, -.05, 0], 6.0, 3.7, 19], [7.6, [-1.55, .25, 0], 5.1, 3.2, 16],
      [21, [-1.5, .2, 0], 5.1, 3.2, 16], [23.6, [0, .25, 0], 7.1, 3.8, 15], [28.4, [0, .1, 0], 7.0, 3.8, 16],
      [32, [.1, -.35, 0], 6.5, 3.7, 19], [35.4, [.1, -.3, 0], 6.4, 3.7, 19], [TOTAL, [0, -.05, 0], 6.15, 3.75, 20]
  ],
  upright: [
    [0, [0, -.05, 0], 6.0, 4, 22], [T.turnOn, [0, -.05, 0], 5.9, 4, 21], [7.6, [-1.7, .35, 0], 4.3, 3.6, 17],
      [21, [-1.7, .35, 0], 4.3, 3.6, 17], [23.6, [0, .2, 0], 7.0, 4, 18], [28.4, [0, .1, 0], 6.8, 4, 18],
      [32, [0, -.45, 0], 6.1, 4, 21], [35.4, [0, -.4, 0], 6.0, 4, 21], [TOTAL, [0, -.05, 0], 6.0, 4, 22]
  ],
};
const o1 = new V3(), o2 = new V3(), y1 = new V3(), y2 = new V3(), kv = new THREE.Quaternion();
// near: approach to the port 0..1; M: place of the port in the world, portAxis: its axis; tg: tangents of the effective half angles
export function putCamera(camera, v, { near, facing, M, portAxis, tg, upright, calm }) {
  const K = upright ? WIDE.upright : WIDE.landscape, k = (f) => keys(v, K.map((q) => [q[0], f(q)]));
  o1.set(k((q) => q[1][0]), k((q) => q[1][1]), k((q) => q[1][2]));
  const el = k((q) => q[4]) * G, d1 = Math.max(k((q) => q[2]) / tg.x, k((q) => q[3]) / tg.y) * (1 + (upright ? .06 : .10));
  y1.set(0, Math.sin(el), Math.cos(el));
  // port shot: first from the side, along the axis when it opens
  o2.copy(M).addScaledVector(portAxis, lerp(.0, .28, facing));
  o2.x -= lerp(upright ? .32 : .42, 0, facing);
  o2.y += lerp(.0, .055, facing);
  const d2 = Math.max(lerp(upright ? 1.22 : 1.42, upright ? .70 : .82, facing) / tg.x, lerp(1.12, .76, facing) / tg.y);
  y2.set(.10, .12, 1).normalize().lerp(portAxis, facing * .97).normalize();
  const q = calm ? near * .55 : near, d = Math.exp(lerp(Math.log(d1), Math.log(d2), q));
  o1.lerp(o2, q);
  y1.lerp(y2, q).normalize();
  camera.up.set(0, 1, 0); camera.position.copy(o1).addScaledVector(y1, d); camera.lookAt(o1); return d;
}
export const proximity = (v) => ease(9.6, 13.2, v) * (1 - ease(20.7, 23, v));
export const faceOn = (v) => ease(14.6, 17, v) * (1 - ease(20.6, 22.4, v));
export const entry = (v) => ease(9.3, 13.4, v);                            // the capsule goes to the port
export const unveiling = (v) => ease(14.75, 16.9, v) * (1 - ease(20.6, 21.7, v));   // the shell opens
export const hologram = (v) => ease(15.7, 17.3, v) * (1 - ease(20.6, 21.3, v));
export const dawn = (v) => ease(28.6, 32.2, v) * (1 - ease(35.4, 37.7, v));
export const cloudCover = (v) => ease(28.2, 31.2, v) * (1 - ease(35.6, 37.8, v));
const SPEED = .15;   // the Earth moves under us by this many degrees a second; it goes back while hidden by clouds
export const groundShift = (v) => SPEED * v - SPEED * TOTAL * ease(31.4, 35.6, v);
// aperture of the diaphragm: opens when a capsule comes near, holds it, closes behind it; opens again when the archive capsule leaves
export function aperture(v, indoors) {
  const a = keys(
    v,
      [
        [0, 0], [9.2, .02], [11.4, .52], [12.6, .47], [14.3, .375], [14.7, .375], [16.2, .03], [20.6, .03],
          [21.5, .62], [22.3, .62], [23.4, .0], [28.0, 0], [28.9, .62], [30.4, .62], [31.6, 0], [TOTAL, 0]
      ]
  );
  return v > 9.2 && v < 23.4 ? a * indoors : a;
}
// depth of the capsule in the port (+ is outward)
export const depth = (v) => keys(
  v, [[0, .10], [14.6, .10], [16, .30], [20.6, .30], [21.7, .12], [22.8, -.52], [TOTAL, -.52]]
);
