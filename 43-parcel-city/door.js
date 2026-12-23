// The address: a house with a yellow wooden door, a tiled border, a vine, a lamp and flowerpots (seen from near)
import * as THREE from 'three';
import { place, box, cylinder, thick, arch, archedWall, archTrim, flatShape } from './assembly.js';
import { vine, flowerpot } from './plant.js';
import { shelf } from './buildings.js';

export const HOUSE = { x: 2.38, z: .72, w: .98, h: .64, d: .56 };
export const THRESHOLD = new THREE.Vector3(2.38, .052, .8);      // the place where the gift stands
export const LAMP = new THREE.Vector3(2.38 + .235, .4, .79);

export function buildDoor(Y) {
  const { x, z, w, h, d } = HOUSE, aw = .2, ah = .4, upright = .3, P = .05;
  Y.building(x, z, 0, z).sideFoldLine(w, d - .05, -.05 - (d - .05) / 2);
  const e = place(0, .045, 0);
  Y.add(archedWall(w, h, .05, aw, ah + P, upright + P), 'plaster', 0xd8b07c, place(0, 0, -.05));
  Y.add(box(w, h, d - .05, 2), 'stone', 0xc99b62, place(0, 0, -.05 - (d - .05) / 2), { body: true });
  Y.add(box(w + .03, .03, d + .04), 'stone', 0xd8b27c, place(0, h, -d / 2)); Y.add(box(w + .034, .012, d + .044), 'corrugation', 0xffffff, place(0, h + .03, -d / 2), { uv: [1, 83] });
  // door planks: each on its own, with a chamfer
  const yo = 0xb8670e, zz = -.03, a = arch(aw, ah, upright, 14), topY = (X) => { for (let i = 1; i < a.length; i++) if (X <= a[i][0] && X >= a[i - 1][0] && a[i][0] > a[i - 1][0]) return a[i - 1][1] + (a[i][1] - a[i - 1][1]) * (X - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return upright; };
  const n = 6, b = aw / n;
  Y.add(flatShape(a), 'wood', 0x2a1404, e.clone().multiply(place(0, 0, zz + .001)));
  for (let i = 0; i < n; i++) {
    const x0 = -aw / 2 + i * b + .0008, x1 = x0 + b - .0016, q = [[x0, 0], [x1, 0]]; for (let j = 0; j <= 5; j++) { const X = x1 + (x0 - x1) * j / 5; q.push([X, Math.max(upright * .98, topY(X)) - .002]); }
    Y.add(thick(q, .011, .0016), 'wood', new THREE.Color(yo).multiplyScalar(.86 + .28 * ((i * 37 % 10) / 10)).getHex(), e.clone().multiply(place(0, 0, zz)), { uv: [1, 1] });
  }
  for (const y of [.05, .3]) {   // iron band
    Y.add(box(aw * .96, .011, .004), 'metal', 0x5a3c1a, e.clone().multiply(place(0, y, zz + .0125)));
    for (let i = 0; i < 7; i++) Y.add(new THREE.SphereGeometry(.0035, 8, 6), 'metal', 0x7a5426, e.clone().multiply(place((i - 3) * aw * .145, y + .0055, zz + .0165)));
  }
  Y.add(cylinder(.011, .013, .005, 16).rotateX(Math.PI / 2), 'metal', 0x4a3420, e.clone().multiply(place(0, .2, zz + .012)));
  Y.add(new THREE.TorusGeometry(.0145, .0026, 8, 24), 'metal', 0x3c2a18, e.clone().multiply(place(0, .187, zz + .019, 0, 1, .15)));
  // stone jamb and tiled border
  Y.add(archTrim(aw, ah + P, upright + P, .024, .014), 'plaster', 0xe2bd88);
  const K = 1 / .062, hq = .042, t = arch(aw + .048 + hq * 2, ah + P + .036 + hq * 1.4, upright + P, 14), i = arch(aw + .05, ah + P + .038, upright + P, 14);
  Y.add(thick([...t, ...i.slice().reverse()], .006), 'mosaic', 0xffffff, null, { uv: [K, K] });
  const X0 = aw / 2 + .025 + hq + .001, X1 = w / 2 - .01;
  for (const s of [-1, 1]) {
    const W = X1 - X0; Y.add(box(W, .2, .007), 'mosaic', 0xffffff, place(s * (X0 + W / 2), .045, .002), { uv: [1 / .09, 1 / .09] });
    Y.add(box(W, .026, .009), 'mosaic', 0xffffff, place(s * (X0 + W / 2), .252, .002), { uv: [1 / .026, 1 / .026] });
    for (const y of [.036, .244, .278]) Y.add(box(W, .008, .012), 'plaster', 0xe2bd88, place(s * (X0 + W / 2), y, .003));
  }
  // threshold
  Y.add(thick([[-.15, 0], [.15, 0], [.15, .05], [-.15, .05]], .13, .005), 'plaster', 0xcaa071, place(0, 0, .004));
  lamp(Y); vine(Y, w, h, .004);
  flowerpot(Y, .235, .085, .085);
  for (let k = 0; k < 2; k++) shelf(Y, w / 2, .2, -.16 - k * .24, .09, .18, { ry: Math.PI / 2 });
  for (let k = 0; k < 2; k++) shelf(Y, -w / 2, .2, -.16 - k * .24, .09, .18, { ry: -Math.PI / 2 });
}

function lamp(Y) {
  const X = LAMP.x - HOUSE.x, y = LAMP.y, z = LAMP.z - HOUSE.z, T = 0x2a2119, m = (a, b, c, ry = 0) => place(X + a, y + b, z + c, ry);
  const q = new THREE.CatmullRomCurve3([[0, .075, -z], [0, .1, -z * .7], [0, .098, -.01], [0, .066, 0]].map((p) => new THREE.Vector3(...p)));
  Y.add(new THREE.TubeGeometry(q, 16, .0035, 6), 'metal', T, m(0, 0, 0)); Y.add(cylinder(.014, .014, .005, 12).rotateX(Math.PI / 2), 'metal', T, m(0, .075, -z));
  Y.add(cylinder(.004, .032, .024, 6), 'metal', T, m(0, .036, 0)); Y.add(cylinder(.032, .032, .004, 6), 'metal', T, m(0, .033, 0));
  Y.add(cylinder(.02, .012, .01, 6), 'metal', T, m(0, -.046, 0)); Y.add(cylinder(.001, .006, .012, 6), 'metal', T, m(0, -.058, 0));
  Y.add(cylinder(.0225, .0165, .068, 6), 'ray', 0xff9a38, m(0, -.036, 0), { k: 1.7 });
  Y.add(new THREE.SphereGeometry(.009, 10, 8), 'ray', 0xffe0a8, m(0, 0, 0), { k: 6 });
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; Y.add(box(.0035, .075, .0035).applyMatrix4(place(0, 0, 0, 0, 1, 0, -.09)), 'metal', T, place(X + Math.cos(-a) * .0185, y - .038, z + Math.sin(-a) * .0185, a)); }
}
