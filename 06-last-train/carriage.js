// Carriage: body with rounded ends, snowy roof, lit windows, a cream board for the form and golden trim.
import * as THREE from 'three';
import { Kit, box, cylinder, lathe, turned, extrude, scroll, archShape, archFrame } from './kit.js';
import { A, windowGeometry } from './materials.js';
import { roundedRect, frame } from './fields.js';
import { hills } from './nature.js';

const H = Math.PI / 2, W = 1.44, L = 4.2;
export const CARRIAGE = { W, L, boardY: 1.36, uz: 4.72, axles: [-1.62, -.98, .98, 1.62], r: .27 };
const plan = (w, l, r) => roundedRect(w, l, r);   // (x, z) plan
const upright = (shape, h, o = {}) => { const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 8, ...o }); g.rotateX(-H); return g; };

function snowRoof(seed) {   // thick cushion of snow with uneven edges
  const nx = 26, nz = 74, g = new THREE.PlaneGeometry(2, 2, nx, nz); g.rotateX(-H); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let u = p.getX(i), v = p.getZ(i); const k = Math.max(Math.abs(u), Math.abs(v)), w = W / 2 + .09, l = L / 2 + .1;
    const x0 = Math.sign(u) * Math.pow(Math.abs(u), .85) * w, z0 = Math.sign(v) * Math.min(1, Math.abs(v)) * l, edge = Math.max(0, (k - .86) / .14), f = hills(x0 * 2 + seed, z0 * 1.6 + seed * 3, 4), drip = hills(x0 * 5 + seed * 5, z0 * 5, 3);
    p.setXYZ(i, x0 * (1 + .03 * f), .24 + (1 - u * u) * .17 + (f - .45) * .13 - edge * edge * (.14 + .22 * drip), z0 * (1 + .008 * f));
  }
  g.computeVertexNormals(); return g;
}

export function carriage({ window, seed = 1, form = false, ik = 0 }) {
  const Y = new Kit(), y0 = .66, y1 = 1.98;
  Y.q(A.red, upright(plan(W, L, .26), y1 - y0), [0, y0, 0]); Y.q(A.dark, upright(plan(W + .06, L + .08, .28), .1), [0, y0 - .06, 0]);
  for (const y of [y0 + .05, y1 - .03]) Y.q(A.gold, upright(plan(W + .035, L + .035, .275), .03), [0, y, 0]);
  Y.q(A.dark, upright(plan(W + .16, L + .2, .32), .07), [0, y1, 0]); Y.q(A.gold, upright(plan(W + .19, L + .23, .33), .025), [0, y1 + .02, 0]);
  Y.q(A.dark, upright(plan(W - .2, L - .16, .2), .03, { bevelEnabled: true, bevelThickness: .26, bevelSize: .16, bevelSegments: 7 }), [0, y1 + .05, 0]);
  Y.q(A.snow, snowRoof(seed * 7.3), [0, y1 + .06, 0]);
  for (let i = 0; i < 4; i++) { const z = -1.5 + i; Y.q(A.gold, turned([[.1, 0], [.1, .16], [.15, .18], [.15, .22], [0, .27]], 18), [0, y1 + .4, z]); Y.q(A.snow, turned([[.15, 0], [.13, .05], [0, .09]], 14), [0, y1 + .63, z]); }
  // sides
  for (const b of [-1, 1]) {
    const x = b * W / 2, by = [0, b * H, 0];
    if (form && b > 0) {
      Y.q(A.cream, extrude(roundedRect(3.1, 1.02, .2), .03), [x + .012, CARRIAGE.boardY, 0], by); Y.q(A.gold, frame(3.1, 1.02, .2, .075, .1), [x + .02, CARRIAGE.boardY, 0], by); Y.q(A.gold, frame(3.27, 1.17, .26, .022, .03), [x + .01, CARRIAGE.boardY, 0], by);
      for (const z of [-1.86, 1.86]) windowAt(Y, window, x, b, z, .3, .92, 1.36, ik + (z > 0 ? 0 : 3));
    } else for (let i = 0; i < 6; i++) windowAt(Y, window, x, b, -1.6 + i * .64, .42, .86, 1.4, ik + i);
    for (const z of [-1.3, 1.3]) for (let i = 0; i < 1; i++) { Y.q(A.iron, box(.09, .2, 1.05), [b * .58, .36, z]); for (const d of [-.32, .32]) Y.q(A.gold, turned([[0, .04], [.06, .03], [.09, 0]], 14), [b * .63, CARRIAGE.r, z + d], [0, 0, -b * H]); Y.q(A.gold, cylinder(.05, .22, 10), [b * .6, .46, z]); }
    Y.q(A.gold, scroll(1.05, .34, .017), [b * .66, .42, 0], by); Y.q(A.iron, box(.05, .05, 1.5), [b * .6, .57, 0]);
  }
  Y.q(A.iron, box(.5, .18, L + .3), [0, .52, 0]);
  // railing of the end platform
  for (const b of [-1, 1]) {
    const z = b * (L / 2 + .14); Y.q(A.dark, box(1.12, .07, .3), [0, y0 - .02, z]); for (let i = 0; i < 9; i++) Y.q(A.gold, cylinder(.012, .42, 6), [-.5 + i * .125, y0 + .22, z + b * .12]);
    for (const h of [.03, .24, .44]) Y.q(A.gold, box(1.06, .025, .025), [0, y0 + h, z + b * .12]); Y.q(window, windowGeometry(archShape(.42, .95), .42, .95, 1), [0, 1.32, b * (L / 2 + .006)], [0, b > 0 ? 0 : Math.PI, 0]); Y.q(A.gold, extrude(archFrame(.42, .95, .045), .04), [0, 1.32, b * (L / 2 + .01)]);
    Y.q(A.steel, box(.1, .1, .3), [0, .55, z + b * .14]);
  }
  return Y.group();
}
function windowAt(Y, window, x, b, z, w, h, y, i) {
  const r = [0, b * H, 0], s = archShape(w, h); Y.q(window, windowGeometry(s, w, h, i), [x + b * .008, y, z], r); Y.q(A.gold, extrude(archFrame(w, h, .04), .05), [x + b * .012, y, z], r);
  Y.q(A.gold, box(.016, .02, w), [x + b * .02, y + h * .5 - w * .5, z]); Y.q(A.gold, box(.016, h * .97, .014), [x + b * .02, y, z]); Y.q(A.gold, box(.09, .045, w + .16), [x + b * .03, y - h / 2 - .03, z]);
}

export function tender({ seed = 3 }) {
  const Y = new Kit(), l = 2; Y.q(A.red, upright(plan(1.42, l, .16), 1.05), [0, .72, 0]); Y.q(A.dark, upright(plan(1.5, l + .1, .18), .09), [0, .64, 0]);
  for (const y of [.8, 1.72]) Y.q(A.gold, upright(plan(1.46, l + .04, .17), .035), [0, y, 0]); Y.q(A.iron, box(.5, .2, l + .3), [0, .52, 0]);
  for (const b of [-1, 1]) { Y.q(A.gold, frame(1.6, .66, .14, .035, .04), [b * .715, 1.26, 0], [0, b * H, 0]); Y.q(A.gold, scroll(1.25, .4, .018), [b * .722, 1.26, 0], [0, b * H, 0]); Y.q(A.iron, box(.08, .2, 1.7), [b * .58, .38, 0]); }
  const g = new THREE.PlaneGeometry(1.36, l - .06, 22, 30); g.rotateX(-H); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), c = Math.max(Math.abs(x) / .68, Math.abs(z) / .97); p.setY(i, (1 - c ** 3) * .34 + hills(x * 4 + seed, z * 4, 3) * .16); } g.computeVertexNormals();
  Y.q(A.snow, g, [0, 1.76, 0]); return Y.group();
}
