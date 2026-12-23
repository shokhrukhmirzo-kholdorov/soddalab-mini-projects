// Marble hall: arches, columns, cypresses outside, bowls of powder on the table, a crystal and a brass column
import * as THREE from 'three';
import { stone, add, archGeo, rotary, leaves } from './stone.js';
import { mulberry32 } from '../shared/utils.js';

export const GROUND = -1.05;
// bowls of powder: [x, z, size, color]; the shadow and reflection in the marble use the same list
export const BOWL = [[-3.05, -.75, 1, 0xa82c14], [-3.0, .95, 1.18, 0x0a7c70], [3.05, -.55, 1, 0x1233b8], [3.0, 1.05, 1.18, 0xe0a01e]];

function buildBowl(G, stoneM) {
  const g = rotary([[0, .02], [.20, .0], [.24, .03], [.40, .14], [.50, .30], [.535, .42], [.52, .445], [.485, .42], [.44, .30], [.30, .2], [0, .18]], 40);
  const r = mulberry32(3), powder = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), p = powder.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .10 * Math.sin(x * 9 + z * 5) * y + .06 * Math.sin(z * 17 - x * 6) * y;
    p.setXYZ(i, x, (y ** 1.5) * k, z);
  }
  powder.computeVertexNormals();
  for (const [x, z, k, color] of BOWL) {
    const o = add(G, g, stoneM, x, 0, z); o.scale.setScalar(k); o.rotation.y = r() * 6;
    const q = add(G, powder, stone(color, { r: 1, dog: .35, dense: 5, bump: .03 }), x, .33 * k, z); q.scale.set(.475 * k, .22 * k, .475 * k); q.rotation.y = r() * 6;
  }
}

function buildCrystal(G) {
  const m = stone(0xfff1ec, { r: .06, dog: .16, dense: 1.1, bump: .002, ray: .20, props: { envMapIntensity: 2.6 } }), r = mulberry32(12);
  const g = new THREE.CylinderGeometry(.5, .42, 1, 6, 1), detail = new THREE.ConeGeometry(.5, .45, 6, 1); detail.translate(0, .725, 0);
  const a = g.toNonIndexed(), b = detail.toNonIndexed(); a.computeVertexNormals(); b.computeVertexNormals();
  const o = new THREE.Group(); o.position.set(3.35, 0, -2.1); G.add(o);
  add(o, new THREE.CylinderGeometry(.75, .85, .28, 28), stone(0xe8d6c4, { vein: 1, dense: 1.5 }), 0, .14, 0);
  for (const [x, z, h, w, q, s] of [[0, 0, 1.15, .36, .02, .05], [-.32, .08, .78, .28, .32, .1], [.34, .02, .85, .27, -.30, .05], [.12, .30, .55, .22, -.12, .38], [-.18, .34, .48, .2, .25, .42], [.42, .26, .42, .17, -.5, .3], [-.46, .22, .40, .16, .55, .3]]) {
    const c = new THREE.Group(); c.position.set(x, .22, z); c.rotation.set(s, r() * 3, q, 'ZXY'); o.add(c);
    for (const e of [a, b]) { const u = add(c, e, m, 0, h / 2, 0); u.scale.set(w, h, w); if (e === b) u.scale.y = h; }
  }
}

export function buildHall(scene, Q) {
  const G = new THREE.Group(); scene.add(G);
  const wall = stone(0xf4e2cf, { r: .86, dog: .20, dense: .8, vein: .5, bump: .006 }), white = stone(0xf8ecdd, { r: .7, dog: .16, dense: 1.4, vein: .8, bump: .004 });
  const Z = -6.4, X = [-8.4, -5.0, -1.72, 1.72, 5.0, 8.4], h = 2.35;
  // arches at the back
  const behind = archGeo(-11.5, 11.5, 6.6 - GROUND, X.slice(1).map((x, i) => [(x + X[i]) / 2, (x - X[i]) / 2 - .34, h - GROUND]), .62); add(G, behind, wall, 0, GROUND, Z);
  const column = rotary([[0, 0], [.44, 0], [.44, .16], [.40, .2], [.42, .27], [.36, .34], [.315, .42], [.30, 1.6], [.275, 2.95], [.30, 2.99], [.30, 3.05], [.27, 3.09], [.33, 3.22], [.41, 3.32], [.41, 3.42], [0, 3.42]], 28);
  for (const x of X) { add(G, column, white, x, GROUND, Z + .55); add(G, new THREE.BoxGeometry(.92, .14, 1.3), white, x, h + .02, Z + .12); }
  for (let i = 1; i < X.length; i++) { const w = (X[i] - X[i - 1]) / 2 - .28, t = add(G, new THREE.TorusGeometry(w, .085, 8, 32, Math.PI), white, (X[i] + X[i - 1]) / 2, h, Z + .34); t.scale.z = .8; }
  // near arches at the sides hold the frame
  const side = archGeo(-7, 3.6, 6.6 - GROUND, [[-4.6, 1.4, h - GROUND], [-1.0, 1.4, h - GROUND]], .6);
  for (const s of [-1, 1]) { const o = add(G, side, wall, s * 7.6, GROUND, 0); o.rotation.y = -Math.PI / 2; for (const z of [-2.8, .8]) add(G, column, white, s * 7.35, GROUND, z); }
  // railing
  add(G, new THREE.BoxGeometry(24, .13, .34), white, 0, .02, -8.3); add(G, new THREE.BoxGeometry(24, .16, .4), white, 0, GROUND + .08, -8.3);
  const tall = rotary([[0, 0], [.1, 0], [.1, .08], [.05, .13], [.10, .34], [.055, .62], [.09, .7], [.09, .84], [0, .84]], 12);
  const pn = new THREE.InstancedMesh(tall, white, 56), M = new THREE.Matrix4(); for (let i = 0; i < 56; i++) pn.setMatrixAt(i, M.makeTranslation(-11 + i * .4, GROUND + .14, -8.3)); pn.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(168).fill(1), 3); pn.castShadow = true; G.add(pn);
  // floor: the lower level behind the table of marble.js
  const floor = stone(0xdcc3aa, { r: .28, dog: .25, dense: .45, vein: 1, bump: .001 }); const P = add(G, new THREE.PlaneGeometry(30, 14), floor, 0, GROUND, -5); P.rotation.x = -Math.PI / 2;

  buildBowl(G, stone(0xd9c1a6, { r: .75, dog: .4, dense: 3.4, vein: .7, bump: .012 })); buildCrystal(G);

  // the base of the glass ball with a brass column (its glass is in glass.js)
  const brass = stone(0xc88a34, { r: .26, m: 1, dog: .2, dense: 3, bump: .001 }), J = new THREE.Group(); J.position.set(-3.55, 0, -2.0); G.add(J);
  add(J, rotary([[0, 0], [.42, 0], [.42, .06], [.3, .1], [.08, .16], [.05, .3], [.045, 2.5], [.09, 2.56], [.06, 2.7], [0, 2.74]], 28), brass, -.62, 0, 0);
  const ring = add(J, new THREE.TorusGeometry(.20, .028, 8, 32), brass, 0, .74, 0); ring.rotation.x = Math.PI / 2; const q = add(J, new THREE.CylinderGeometry(.03, .03, .5, 10), brass, -.40, .74, 0); q.rotation.z = Math.PI / 2;
  add(J, new THREE.SphereGeometry(.075, 16, 12), brass, -.62, .74, 0);

  // trees: cypresses outside, olive branches in the upper corners
  const T = leaves(77), n = (k) => Q.amount(k), olive = [0x6f8246, 0x8fa05a, 0x54682f, 0xa9b56c];
  for (const [x, z, b, e] of [[-3.9, -10.5, 6.8, .62], [-2.6, -12, 5.6, .55], [2.75, -11.5, 6.4, .55], [6.4, -10.5, 6.6, .66], [-7.4, -11, 6, .6]]) T.cypress(x, GROUND, z, b, e, n(1300), .5);
  for (const [x, z, k] of [[-5.6, -9.6, 1], [.4, -10.4, .55], [4.6, -9.8, .8]]) T.clump(x, GROUND + .7 * k, z, 1.2 * k, .9 * k, .9 * k, n(700), .3, olive);
  const branch = stone(0x6b4f34, { dog: .4, dense: 5 });
  for (const [s, detail] of [[-1, [[-3.9, 3.75, -.2], [-2.9, 3.35, .1], [-2.25, 3.0, .15]]], [-1, [[-3.9, 3.4, -.5], [-3.2, 2.75, -.3], [-2.75, 2.2, -.2]]], [1, [[3.9, 3.7, -.2], [3.0, 3.35, .1], [2.35, 3.05, .1]]], [1, [[3.9, 3.2, -.4], [3.3, 2.7, -.3], [2.95, 2.3, -.2]]], [-1, [[-3.7, 3.9, .1], [-2.7, 3.85, .1], [-1.9, 3.6, .1]]]]) {
    const e = new THREE.CatmullRomCurve3(detail.map((a) => new THREE.Vector3(...a))), ob = add(G, new THREE.TubeGeometry(e, 20, .018, 6), branch); ob.castShadow = true;
    for (let i = 0; i < 46; i++) { const u = .12 + .88 * i / 46, q = e.getPoint(u), t = e.getTangent(u); T.leaf(q.x, q.y, q.z, .20 + .08 * T.r(), olive[i % 4], t.clone().multiplyScalar(.8).add(new THREE.Vector3((T.r() - .5) * 1.5, (i % 2 ? 1 : -1) * .7, (T.r() - .5) * 1.5)).normalize()); }
  }
  T.ready(G);
  return G;
}
