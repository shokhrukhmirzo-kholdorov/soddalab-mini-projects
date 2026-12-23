// Stone bridge with three arches, the walls of the banks and the water
import * as THREE from 'three';
import { place, box, cylinder, thick, arch } from './assembly.js';
import { BRIDGE, bridgeY, RIVER } from './path.js';

const TAG = -.245;
export function buildBridge(Y) {
  const { x0, x1, z, breadth } = BRIDGE, X = (x0 + x1) / 2, L = x1 - x0, n = 30;
  Y.building(X, z, 0, z);
  const f = (x) => bridgeY(x + X), topmost = (d) => Array.from({ length: n + 1 }, (_, i) => { const x = L / 2 - i / n * L; return [x, f(x) + d]; });
  // openings: the middle one is the largest
  const T = [[-.27, .17, .035], [0, .27, .105], [.27, .17, .035]], low = [];
  for (const [c, w, top] of T) for (const [a, b] of arch(w, top - TAG, .27 + (w > .2 ? .02 : 0), 8)) low.push([c + a, TAG + b]);
  const body = [[-L / 2, TAG], ...low, [L / 2, TAG], ...topmost(-.002)];
  Y.add(thick(body, breadth), 'stone', 0xc99b62, place(0, 0, -breadth / 2));
  // tiles on the side face: above the openings, along the edge
  const kp = []; for (const [c, w, top] of T) for (const [a, b] of arch(w + .034, top - TAG + .02, .27 + (w > .2 ? .02 : 0), 8)) if (TAG + b > -.01 || Math.abs(a) > w / 2) kp.push([c + a, Math.max(-.02, TAG + b)]);
  const tileOutline = [[-L / 2 + .06, -.02], ...kp, [L / 2 - .06, -.02], ...topmost(-.014).filter(([x]) => Math.abs(x) < L / 2 - .05)];
  for (const s of [-1, 1]) Y.add(thick(tileOutline, .005), 'mosaic', 0xffffff, s > 0 ? place(0, 0, breadth / 2) : place(0, 0, -breadth / 2 - .005), { uv: [1 / .075, 1 / .075] });
  for (const s of [-1, 1]) {      // borders of the openings, columns, railing
    const zz = s * breadth / 2 + (s > 0 ? 0 : -.012);
    for (const [c, w, top] of T) { const t = .27 + (w > .2 ? .02 : 0), a = arch(w + .03, top - TAG + .02, t, 8), b = arch(w, top - TAG, t, 8); Y.add(thick([...a, ...b.reverse()], .012), 'stone', 0xe0bb84, place(c, TAG, zz)); }
    const p = topmost(.05), q = topmost(-.006).reverse(); Y.add(thick([...q, ...p], .03), 'stone', 0xcfa268, place(0, 0, s > 0 ? breadth / 2 - .03 : -breadth / 2));
    const u1 = topmost(.062), u0 = topmost(.05).reverse(); Y.add(thick([...u0, ...u1], .042), 'stone', 0xe0bb84, place(0, 0, s > 0 ? breadth / 2 - .036 : -breadth / 2 - .006));
    for (const x of [-L / 2 + .012, -.405, -.135, .135, .405, L / 2 - .012]) { const y = f(x); Y.add(box(.03, .08, .046), 'stone', 0xd8b27c, place(x, y, s * (breadth / 2 - .015))); Y.add(new THREE.ConeGeometry(.022, .02, 4).rotateY(Math.PI / 4), 'stone', 0xe0bb84, place(x, y + .09, s * (breadth / 2 - .015))); }
  }
  for (const c of [-.135, .135]) for (const s of [-1, 1]) Y.add(cylinder(.028, .034, .2, 8), 'stone', 0xb98a55, place(c * 1.02, TAG, s * (breadth / 2 + .004)));
}
export function waterGeo() {
  const g = new THREE.PlaneGeometry(1, 4.27, 2, 24).rotateX(-Math.PI / 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) P.setX(i, RIVER(P.getZ(i)) + P.getX(i) * .86);
  return g;
}
