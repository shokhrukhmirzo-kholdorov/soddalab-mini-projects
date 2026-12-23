// State of every object from film time: crane, container, truck, water road. Nothing is stored.
import { ease, lerp, keys } from '../shared/utils.js';
import { mono } from './road.js';
import { GROUND, CONTAINER, SLOT_X, HANG_SPOT, TRUCK_Z, TOTAL, YB } from './setting.js';
import { CHASSIS, KX } from './truck.js';

const ROOF = CONTAINER.h, CRANE_TOP = 34, D = Math.PI / 2;
export function craneState(v, p, z) {   // crane of the active berth (local)
  const zt = TRUCK_Z + KX, k0 = p.craneZ;
  return {
    z: keys(v, [[0, k0], [9.25, k0], [10.4, z], [21.9, z], [22.9, zt], [24.2, zt], [28.6, z], [34.9, z], [36.9, k0]]),
    x: keys(v, [[0, HANG_SPOT.x], [9.25, HANG_SPOT.x], [10.3, SLOT_X], [12.1, SLOT_X], [13.4, HANG_SPOT.x], [21.8, HANG_SPOT.x], [22.7, SLOT_X], [28.4, SLOT_X], [29.8, 12], [31.9, 12], [33.1, SLOT_X], [35.2, SLOT_X], [36.8, HANG_SPOT.x]]),
    y: keys(v, [[0, CRANE_TOP], [10.2, CRANE_TOP], [11.0, GROUND + ROOF + .02], [11.25, GROUND + ROOF + .02], [13.0, HANG_SPOT.y + ROOF / 2], [22.6, HANG_SPOT.y + ROOF / 2], [23.35, GROUND + CHASSIS + ROOF + .02], [23.55, GROUND + CHASSIS + ROOF + .02], [24.6, CRANE_TOP], [29.7, CRANE_TOP], [30.4, 19], [30.6, 19], [31.8, CRANE_TOP - 1], [33.0, CRANE_TOP - 1], [34.2, GROUND + ROOF + .02], [34.4, GROUND + ROOF + .02], [35.3, CRANE_TOP], [TOTAL, CRANE_TOP]]),
    b: keys(v, [[0, 0], [21.95, 0], [22.8, -D], [25, -D], [28, 0]]),
  };
}
// who holds the container: 'slot' | 'crane' | 'truck' | 'absent'
export const containerHolder = (v) => (v < 11.12 ? 'slot' : v < 23.45 ? 'crane' : v < 30.5 ? 'absent' : v < 34.3 ? 'crane' : 'slot');
export const separation = (v) => ease(15.1, 17.7, v) * (1 - ease(21.0, 21.95, v));
export function truckWay(v, h, g) {   // h: state of the road (wall, gate, total)
  const wait = h.gate - 9.4 * g;
  return mono(v, [[22.95, 0], [23.6, 0], [24.75, h.wall], [25.9, h.wall + (wait - h.wall) * .42], [27.1, h.wall + (wait - h.wall) * .83], [28.05, wait], [28.35, wait], [29.25, h.gate], [30.6, h.gate + 1.15], [32.6, h.gate + 1.95], [34.8, h.total]]);
}
export const roadEnd = (v, h) => mono(v, [[21.9, 0], [22.6, .12], [24.2, h.wall + .3], [26.9, h.gate + .03], [30.6, h.gate + .03], [33.6, 0]]);
export const archHeight = (v) => ease(26.3, 27.5, v) * (1 - ease(30.6, 31.7, v));
export const curtainOpen = (v) => ease(28.22, 28.75, v);
// the motion that turns the drop in the demo
export const namoyishYaw = (v) => keys(v, [[0, YB], [.4, YB], [1.8, YB - .85], [3.2, YB + .22], [4, YB], [TOTAL, YB]]);
export { lerp };
