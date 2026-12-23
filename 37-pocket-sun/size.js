// Sizes of the island, the house and the roof: every module uses these numbers
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const R = 3.3, CENTER = V3(0, -3.02, 0);                       // planet
export const HOUSE = { x: 1.15, z: .7, wall: 1.02, floor: .07, slanted: 34 * Math.PI / 180, edge: .1 };
HOUSE.ridge = HOUSE.wall + HOUSE.z * Math.tan(HOUSE.slanted);                          // height of the ridge

// place on the slope of the roof: x, s (down from the ridge), n (height above the surface)
const LOW = V3(0, -Math.sin(HOUSE.slanted), Math.cos(HOUSE.slanted));
export const NORMAL = V3(0, Math.cos(HOUSE.slanted), Math.sin(HOUSE.slanted));
export const onRoof = (x, s, n, out = V3()) => out.set(x, HOUSE.ridge + .045, 0).addScaledVector(LOW, s).addScaledVector(NORMAL, n);

// panels: 2 rows x 8 columns, filled from right to left
export const PANEL = { breadth: .283, tallness: .452, thick: .018, quantity: 16, spacing: .01, lift: .042 };
export const panelPlace = (i, out) => {
  const col = 7 - (i >> 1), row = i & 1;
  return onRoof((col - 3.5) * (PANEL.breadth + PANEL.spacing), .035 + PANEL.tallness * (.5 + row) + PANEL.spacing * row, PANEL.lift, out);
};

export const INVERTER = V3(.62, HOUSE.floor, .4);

// ---------- smooth noise (for placing things) ----------
const J = new Float32Array(4096), tr = mulberry32(83);
for (let i = 0; i < 4096; i++) J[i] = tr();
const h3 = (x, y, z) => J[((x * 73 + y * 179 + z * 283) % 4096 + 4096) % 4096];
export function noise(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - a), v = f(y - b), w = f(z - c);
  const q = (k) => lerp(lerp(h3(a, b, c + k), h3(a + 1, b, c + k), u), lerp(h3(a, b + 1, c + k), h3(a + 1, b + 1, c + k), u), v);
  return lerp(q(0), q(1), w);
}

// surface of the planet: direction -> point. The hill with the house is a flat ground
export function surface(d, out = V3()) {
  const g = noise(d.x * 2.6 + 9, d.y * 2.6 + 9, d.z * 2.6 + 9) - .5, m = noise(d.x * 7 + 20, d.y * 7 + 20, d.z * 7 + 20) - .5;
  out.copy(d).multiplyScalar(R * (1 + g * .05 + m * .016)).add(CENTER);
  if (d.y > 0) out.y = lerp(0, out.y, ease(1.28, 2.15, Math.hypot(out.x / 1.06, out.z)));
  return out;
}
const _a = V3(), _b = V3(), _c = V3(), _d = V3(), _t = V3(), _s = V3();
export function surfaceNormal(d, out = V3()) {
  _t.set(d.y, d.z, d.x).cross(d).normalize(); _s.crossVectors(d, _t);
  surface(d, _a); surface(_d.copy(d).addScaledVector(_t, .02).normalize(), _b); surface(_d.copy(d).addScaledVector(_s, .02).normalize(), _c);
  out.crossVectors(_b.sub(_a), _c.sub(_a)).normalize(); return out.dot(d) < 0 ? out.negate() : out;
}
// direction for x, z on the upper half of the ball
export const headed = (x, z, out = V3()) => out.set(x, Math.sqrt(Math.max(.05, R * R - x * x - z * z)), z).normalize();
// azimuth (0 = in front, + = right) and angle from the top, in degrees
export const pole = (az, polar, out = V3()) => { const a = az * Math.PI / 180, p = polar * Math.PI / 180; return out.set(Math.sin(p) * Math.sin(a), Math.cos(p), Math.sin(p) * Math.cos(a)); };
