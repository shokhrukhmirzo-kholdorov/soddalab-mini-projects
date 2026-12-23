// Metro station: a marble portal and a glowing tunnel; behind it a train on an arched bridge
import * as THREE from 'three';
import { mat, rayMat, part, unite, mesh, box, crossSectionSoft } from './materials.js';
import { arcShape, arcRom } from './house.js';

const RI = 1.12, RO = 1.52, UPRIGHT = 1.25, UZ = 8.6, WHITE = 0xfcf5f0;
// arch ring: the shape between an inner and an outer arc
function ring(ri, ro, upright, q = 28) { const s = new THREE.Shape(); s.moveTo(ro, 0); s.lineTo(ro, upright); for (let i = 1; i <= q; i++) { const a = i / q * Math.PI; s.lineTo(Math.cos(a) * ro, upright + Math.sin(a) * ro); } s.lineTo(-ro, 0); s.lineTo(-ri, 0); s.lineTo(-ri, upright); for (let i = q - 1; i >= 0; i--) { const a = i / q * Math.PI; s.lineTo(Math.cos(a) * ri, upright + Math.sin(a) * ri); } s.lineTo(ri, 0); s.closePath(); return s; }
const exit = (s, d, z, f = .03) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: f > 0, bevelSize: f, bevelThickness: f, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, z);

export function buildStation(marble, mint, labels) {
  const G = new THREE.Group(), t = [], m = [], ray = [], black = [];
  t.push(part(exit(ring(RI, RO, UPRIGHT), .42, -.42), WHITE), part(exit(ring(RI + .16, RO + .13, UPRIGHT), .12, -.02), 0xfff8f2), part(exit(ring(RI, RO - .12, UPRIGHT), UZ, -UZ - .4, 0), 0xe9d6cb));
  for (const x of [-.17, .17]) t.push(part(box(.26, .62, .34, .04), 0xfff8f2, { r: [0, 0, -x * .45], p: [x, UPRIGHT + RO - .12, .06] }));   // arch stone
  // stepped wing on the left with brass lines (on the right it meets the locker cabinet)
  for (const s of [-1]) { t.push(part(box(.46, 1.5, .8, .04), WHITE, { p: [s * 1.72, .75, -.3] })); if (s < 0) t.push(part(box(.5, 1.0, .9, .04), WHITE, { p: [s * 2.12, .5, -.3] }));
    for (let i = 0; i < 3; i++) m.push(part(box(.035, 1.28 - i * .02, .03, .01), 0xe2a75a, { p: [s * (1.62 + i * .09), .72, .115] })); }
  for (let i = 0; i < 8; i++) { const z = -.75 - i * 1.02; t.push(part(exit(ring(RI - .07, RI + .01, UPRIGHT), .30, z - .3, 0), i % 2 ? 0xd9b9a4 : 0xead3c4));
    ray.push(part(exit(ring(RI - .045, RI - .012, UPRIGHT), .055, z + .03, 0), i % 3 === 2 ? 0xffc890 : 0xffb469, { k: 2.1 - i * .12 })); }
  for (const s of [-1, 1]) for (const [y, k] of [[.42, 1.5], [1.2, 1.9]]) ray.push(part(box(.02, .035, UZ - .6, .005), 0xffbe7c, { k, p: [s * (RI - .012), y, -UZ / 2 - .3] }));
  // glowing arcs between the ribs
  for (let i = 0; i < 8; i++) ray.push(part(exit(ring(RI - .098, RI - .066, UPRIGHT), .05, -.90 - i * 1.02, 0), 0xffc58c, { k: 2.1 }));
  // side door and tunnel end: a bright exit arch
  t.push(part(new THREE.ExtrudeGeometry(arcRom(.95, 1.75, .14), { depth: .12, bevelEnabled: false }), 0xead3c4, { p: [0, 0, -UZ - .29] }));
  black.push(part(box(.05, 1.15, .62, .02), 0x6a4a3a, { p: [-RI + .10, .6, -3.2] }), part(box(.05, 1.15, .62, .02), 0x6a4a3a, { p: [RI - .10, .6, -5.4] })); ray.push(part(box(.03, .09, .5, .01), 0xffdca8, { k: 2.4, p: [-RI + .12, 1.30, -3.2] }), part(box(.03, .09, .5, .01), 0xffdca8, { k: 2.4, p: [RI - .12, 1.30, -5.4] }));
  black.push(part(new THREE.PlaneGeometry(RI * 2, UPRIGHT + RI), 0xc99a80, { p: [0, (UPRIGHT + RI) / 2, -UZ - .3] })); ray.push(part(new THREE.ShapeGeometry(arcShape(.95, 1.75)), 0xffbe84, { k: 1.05, p: [0, 0, -UZ - .27] }));
  const floor = new THREE.PlaneGeometry(1.7, UZ).rotateX(-Math.PI / 2); { const u = floor.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - .5) * 1.7 / .62 * .72, u.getY(i) * UZ); } const floorM = mesh(unite([part(floor, 0x58c4a9, { p: [0, .045, -UZ / 2 - .35] })]), mint);
  // name board
  m.push(part(box(1.26, .27, .05, .05), 0xd69c52, { p: [0, 1.24 + RO + .42, .12] })); const sign = new THREE.Mesh(labels.geo('title'), labels.mat); sign.scale.set(1.1, .2, 1); sign.position.set(0, 1.24 + RO + .42, .15); G.add(sign);
  t.push(part(box(1.5, .5, .3, .06), WHITE, { p: [0, 1.24 + RO + .40, -.05] }));
  G.add(mesh(unite(t), marble), mesh(unite(m), mat('plain', { r: .28, m: 1 })), mesh(unite(black), mat('plain', { r: .6 })), mesh(unite(ray), rayMat(), false), floorM); return { G };
}

export function buildTrain() {
  const G = new THREE.Group(), k = 4, L = 7.2, view = [], black = [], ray = [];
  for (let i = 0; i < k; i++) {
    const x = -i * (L + .22), head = i === 0, body = new THREE.ExtrudeGeometry(new THREE.Shape(crossSectionSoft(1.7, 1.9, .42, 6).map(([a, b]) => new THREE.Vector2(a, b))), { depth: L, bevelEnabled: false, steps: 14 }).rotateY(-Math.PI / 2).translate(L / 2, 1.15, 0);
    if (head) { const P = body.attributes.position; for (let j = 0; j < P.count; j++) { const q = Math.max(0, (P.getX(j) - (L / 2 - 1.5)) / 1.5); if (q > 0) { P.setY(j, P.getY(j) - q * q * .95 * Math.max(0, (P.getY(j) - .5) / 1.6)); P.setZ(j, P.getZ(j) * (1 - .22 * q * q)); } } body.computeVertexNormals(); }
    view.push(part(body, 0xd5d6da, { p: [x, 0, 0] }), part(box(L - .3, .16, 1.5, .05), 0x8d8f98, { p: [x, .12, 0] }));
    for (const s of [-1, 1]) { black.push(part(box(L - (head ? 2.1 : .5), .62, .03, .1), 0x2a2224, { p: [x - (head ? .75 : 0), 1.42, s * .85] })); for (let j = 0; j < (head ? 5 : 7); j++) ray.push(part(box(.72, .44, .03, .08), 0xffb765, { k: 1.55, p: [x - L / 2 + .75 + j * .95, 1.42, s * .865] })); ray.push(part(box(L - (head ? 1.6 : .1), .05, .02, .01), 0xffc98d, { k: 1.8, p: [x - (head ? .75 : 0), .70, s * .862] })); }
    if (head) { black.push(part(box(.06, .62, 1.05, .1), 0x1d191c, { r: [0, 0, .52], p: [L / 2 - .26, 1.38, 0] })); for (const s of [-1, 1]) ray.push(part(box(.05, .08, .36, .03), 0xfff0d0, { k: 3, p: [L / 2 + .01, .72, s * .42] })); }
  }
  G.add(mesh(unite(view), mat('plain', { r: .28, m: .75 }), false), mesh(unite(black), mat('plain', { r: .18 }), false), mesh(unite(ray), rayMat(), false)); return G;
}
