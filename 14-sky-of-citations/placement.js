// Placement of the sheets: slots on the desk, the filter line, the citation sky. All of it comes from the table and the graph data
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { COUNT, CITING, secondRing } from './data.js';

const V = THREE.Vector3;
export const COLS = 6, ROWS = COUNT / COLS, CENTER = new V(0, 6.4, 1.2), BIG_K = 2.3;   // BIG_K: size of the sheet in the center
export const slotOf = (n) => [(n % COLS - (COLS - 1) / 2) * .985, -2.72 + Math.floor(n / COLS) * 1.2];   // row n of the table -> slot on the desk

export function lineup(j, k, x, z, H, front) {   // front: the tallest column in the front rows   // sheet j of the k that passed the filter: [x, y, z, tilt, size]
  if (k > 12) return [x, H + .42, z, -1.02, 1.0];
  const columns = k <= 2 ? k : k <= 4 ? k : k <= 6 ? 3 : 4, layer = Math.ceil(k / columns), sh = Math.min(columns, k - Math.floor(j / columns) * columns), scaleOf = k <= 2 ? 1.62 : k === 3 ? 1.4 : k === 4 ? 1.16 : 1.12, q = Math.floor(j / columns);
  const y0 = k <= 2 ? 1.62 : 1.65, under = y0 - (layer - 1) / 2 * scaleOf * 1.16 - scaleOf * .53;   // the sheets do not touch the columns
  return [(j % columns - (sh - 1) / 2) * scaleOf * (k <= 2 ? 1.12 : 1.02), y0 + Math.max(0, front + .12 - under) + ((layer - 1) / 2 - q) * scaleOf * 1.16, 2.9 - q * .02, -.24, scaleOf];
}

// the sky: places are spread evenly over the screen, then each sheet moves along its ray to its own distance
export const CAM = new V(0, 5.0, 9.7), LOOK = new V(0, 6.55, 0);
const FRONT = LOOK.clone().sub(CAM).normalize(), RIGHT = new V(1, 0, 0), TOP = new V().crossVectors(RIGHT, FRONT);
export function sky(id) {
  const r = mulberry32(400 + id), c = CITING[id], d = secondRing(id), L = [];
  const place = (u, w, uz) => new V().copy(FRONT).addScaledVector(RIGHT, u).addScaledVector(TOP, w).multiplyScalar(uz).add(CAM);
  const edge = (u, w, eu, ew) => { const a = Math.max(Math.abs(u) / eu, Math.abs(w) / ew); return a < 1 ? [u / a * (1 + .1 * a), w / a * (1 + .1 * a)] : [u, w]; };
  c.forEach((work, j) => {
    const q = Math.sqrt(.20 + .80 * (j + .5) / c.length), a = j * 2.39996 + .5, uz = j % 3 === 0 ? 6.0 + r() * 1.2 : j % 3 === 1 ? 7.6 + r() * 1.6 : 9.6 + r() * 2.4;
    const [u, w] = edge(Math.cos(a) * q * .43, Math.sin(a) * q * .40, .185, .225); L.push({ work, parent: -1, p: place(u, w, uz), scaleOf: .60 + r() * .14 });
  });
  const root = new Map(c.map((x, j) => [x, j]));
  d.forEach(([work, from], j) => {
    const q = Math.sqrt(.14 + .86 * (j + .5) / d.length), a = j * 2.39996 + 2.1, [u, w] = edge(Math.cos(a) * q * .46, Math.sin(a) * q * .43, .15, .19);
    L.push({ work, parent: root.get(from), p: place(u, w, 12.5 + r() * 6), scaleOf: .58 + r() * .2 });
  });
  for (const x of L) {   // at first they wait in the dark by the shelves
    const y = x.p.clone().sub(CENTER); x.b = new V(x.p.x * 2.4 + Math.sign(y.x || 1) * 5, x.p.y * .6 + 5 * r(), -13 - 5 * r());
    x.e = [(r() - .5) * .9, (r() - .5) * 1.1, (r() - .5) * .8]; x.f = r() * 6.28; x.n = 1 + Math.floor(r() * 3); x.delayBy = r();
    x.bendK = (.22 + r() * .5) * (r() < .5 ? -1 : 1); x.deep = (r() - .3) * 1.6;
  }
  return { L, citingCount: c.length };
}
