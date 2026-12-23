// Sizes and places of the world, all in one file
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
const V = THREE.Vector3;
export const HOME = new V(-0.55, 0, 0.25); // where the robot stands
export const E0 = new V(1.18, 0.03, -0.18); // edge of the cliff: the bridge starts here
export const ISLAND = {
  // every lesson has its own island; the id is the same as in the catalog
  servo: { p: new V(7.2, 1.1, -3.5), r: 2.15 },
  spool: { p: new V(3.9, 1.95, -7.6), r: 1.5 },
  led: { p: new V(-3.4, 2.7, -12.5), r: 1.3 },
  chain: { p: new V(3.4, -2.2, -12.5), r: 1.35 },
  resistor: { p: new V(0.6, 0.2, -14), r: 1.35 },
  knob: { p: new V(10.2, 3.9, -13.5), r: 1.35 },
  distance: { p: new V(15.2, 2.0, -9.5), r: 1.4 },
  wheelRobot: { p: new V(14.2, -1.0, -3.6), r: 1.4 },
};
export const PLATFORM = 0.3,
  LAYER = 1.7; // platform height; the servo stands larger on its island and shrinks when it is picked up
const S = ISLAND.servo.p;
export const SIDE = new V(S.x - E0.x, 0, S.z - E0.z).normalize();
export const S0 = S.clone()
  .addScaledVector(SIDE, -1.62)
  .setY(S.y + 0.03);
export const RIGHT = new V(-SIDE.z, 0, SIDE.x); // right side of the path
export const PATH_LONG = 5.4;
// axis of the bridge: slightly sagging and curved to the side
export function onTheWay(u, o = new V()) {
  o.lerpVectors(E0, S0, u);
  const k = 4 * u * (1 - u);
  o.y -= 0.3 * k;
  return o.addScaledVector(RIGHT, 0.3 * Math.sin(Math.PI * u) * (1 - 0.4 * u));
}
export const SOCKET = S.clone()
  .addScaledVector(SIDE, -0.34 * LAYER)
  .setY(S.y + PLATFORM + 0.2 * LAYER); // socket of the servo
export const STAND_AT = S.clone().addScaledVector(SIDE, -1.02); // where the robot stops in front of the servo
export const RING = new V(1.02, 0.2, 0.1); // the hook at the edge: the cable hangs on it
export { ease, lerp };
