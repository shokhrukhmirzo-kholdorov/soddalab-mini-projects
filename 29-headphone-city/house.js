// The house of the customer (door, lanterns, railing) and the courier's scooter
import * as THREE from 'three';
import { mat, rayMat, part, unite, mesh, box, crossSectionPath, crossSectionSoft } from './materials.js';

const WHITE = 0xf8ece4;
export const HOUSE = [-1.5, 2.35, -23.7], DOCK = [3.65, .32, -6.95];
const arcShape = (w, h, q = 20) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); for (let i = 1; i <= q; i++) { const a = i / q * Math.PI; s.lineTo(Math.cos(a) * r, h - r + Math.sin(a) * r); } s.closePath(); return s; };
const arcRom = (w, h, k, q = 20) => { const s = arcShape(w + k * 2, h + k, q), t = new THREE.Path(arcShape(w, h, q).getPoints().reverse()); s.holes.push(t); return s; };
export { arcShape, arcRom };

export function buildHouse(stone, marble) {
  const G = new THREE.Group(), t = [], m = [], q = [], ray = [], es = []; G.position.set(...HOUSE);
  t.push(part(box(5.4, 4.2, 2.6, .06), WHITE, { p: [-.2, 2.05, -1.55] }), part(box(3.2, 2.0, 2.2, .06), 0xf2e2d8, { p: [-1.6, 4.9, -2.1] }), part(box(5.6, .16, 2.8, .05), 0xfff6ef, { p: [-.2, 4.15, -1.55] }), part(box(3.4, .14, 2.4, .05), 0xfff6ef, { p: [-1.6, 5.92, -2.1] }), part(box(4.6, 5, 2.1, .06), WHITE, { p: [0, -2.51, .50] }));
  const grade = [part(box(2.3, .10, .55, .03), 0xfff6ef, { p: [0, .05, -.02] })];
  grade.push(part(new THREE.ExtrudeGeometry(arcRom(1.18, 2.42, .20), { depth: .20, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }), 0xfff6ef, { p: [0, .10, -.24] }), part(new THREE.ExtrudeGeometry(arcRom(1.62, 2.66, .10), { depth: .10, bevelEnabled: false }), 0xf4e3d8, { p: [0, .10, -.24] }));
  // door: two-panel wood, a handle; above it a glowing half-moon window
  es.push(part(box(1.14, 1.80, .08, .02), 0xd4502c, { p: [0, 1.0, -.20] })); for (const x of [-.27, .27]) for (const [y, h] of [[.55, .62], [1.38, .72]]) es.push(part(box(.40, h, .05, .035), 0xc04422, { p: [x, y, -.165] }), part(box(.30, h - .12, .05, .03), 0xdc5a34, { p: [x, y, -.15] }));
  es.push(part(box(1.18, .08, .12, .02), 0xb63f20, { p: [0, 1.93, -.19] })); m.push(part(new THREE.SphereGeometry(.042, 16, 12), 0xf0c070, { p: [.44, 1.0, -.09] }), part(box(.07, .22, .02, .01), 0xd9a552, { p: [.44, .98, -.135] }));
  ray.push(part(new THREE.CircleGeometry(.55, 24, 0, Math.PI), 0xffcf98, { k: 1.4, p: [0, 1.95, -.18] })); for (let i = 1; i < 4; i++) q.push(part(box(.025, .55, .03, .008).translate(0, .28, 0), 0xb63f20, { r: [0, 0, (i - 2) * .75], p: [0, 1.95, -.165] }));
  // railing
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) q.push(part(new THREE.CylinderGeometry(.011, .011, .52, 8), 0x33282a, { p: [s * (1.12 + i * .125), .30, 1.42] })); q.push(part(box(1.16, .035, .045, .012), 0x33282a, { p: [s * 1.62, .57, 1.42] }), part(box(1.16, .02, .03, .008), 0x33282a, { p: [s * 1.62, .12, 1.42] })); for (const x of [1.06, 2.2]) q.push(part(box(.05, .66, .05, .015), 0x33282a, { p: [s * x, .33, 1.42] }), part(new THREE.SphereGeometry(.042, 12, 10), 0x33282a, { p: [s * x, .69, 1.42] })); }
  // lanterns: strength controls their color
  const fn = []; for (const s of [-1, 1]) { const x = s * 1.12, y = 1.72, z = .02; q.push(part(box(.06, .30, .04, .01), 0x4a3426, { p: [x, y, -.21] }), part(box(.05, .035, .24, .01), 0x4a3426, { p: [x, y + .20, -.10] }), part(new THREE.ConeGeometry(.12, .12, 4), 0x4a3426, { r: [0, Math.PI / 4, 0], p: [x, y + .22, z] }), part(box(.15, .03, .15, .01), 0x4a3426, { p: [x, y - .16, z] })); for (const a of [-1, 1]) for (const b of [-1, 1]) q.push(part(box(.014, .32, .014, .004), 0x4a3426, { p: [x + a * .066, y, z + b * .066] })); fn.push(part(box(.115, .29, .115, .02), 0xffc070, { p: [x, y, z] })); }
  // upper windows
  for (const [x, y, z, w, h] of [[-2.35, 4.35, -.98, .42, .9], [-1.6, 4.35, -.98, .42, .9], [-.85, 4.35, -.98, .42, .9], [-2.1, 1.35, -.24, .55, 1.3], [1.85, 1.35, -.24, .5, 1.3]]) { ray.push(part(new THREE.ShapeGeometry(arcShape(w, h)), 0xffb478, { k: 1.0, p: [x, y, z + .015] })); grade.push(part(new THREE.ExtrudeGeometry(arcRom(w, h, .07), { depth: .08, bevelEnabled: false }), 0xfff6ef, { p: [x, y, z] })); q.push(part(box(.025, h - .05, .03, .008), 0xe9d5c6, { p: [x, y + h / 2, z + .03] })); }
  const fm = new THREE.MeshBasicMaterial({ vertexColors: true });
  G.add(mesh(unite(t), stone), mesh(unite(grade), marble), mesh(unite(es), mat('plain', { r: .42 })), mesh(unite(q), mat('plain', { r: .5, m: .2 })), mesh(unite(m), mat('plain', { r: .25, m: 1 })), mesh(unite(ray), rayMat(), false), mesh(unite(fn), fm, false));
  return { G, lantern: (k) => fm.color.setScalar(k) };
}

export function buildScooter() {
  const G = new THREE.Group(), t = [], q = [], m = [], MINT = 0x9fcab4, KR = 0xf4e8d6, sh = (r) => new THREE.SphereGeometry(r, 28, 20);
  // rear block and side wings
  t.push(part(sh(1), MINT, { s: [.27, .175, .125], p: [-.22, .285, 0] })); for (const s of [-1, 1]) t.push(part(sh(1), 0x8fbda6, { s: [.20, .125, .06], p: [-.25, .26, s * .105] }));
  t.push(part(box(.36, .035, .22, .015), 0x86b39d, { p: [.06, .145, 0] }));
  const thick = crossSectionPath((u, o) => o.set(.20 + .10 * Math.sin(u * 2.2) - .11 * u * u, .14 + u * .43, 0), 20, crossSectionSoft(.27, .028, .012), (u) => 1 - .30 * u * u); t.push(part(thick, MINT), part(sh(1), MINT, { s: [.15, .095, .062], p: [.335, .185, 0] }));
  t.push(part(sh(1), MINT, { s: [.075, .065, .085], p: [.205, .615, 0] }), part(box(.05, .30, .045, .02), MINT, { r: [0, 0, .25], p: [.27, .42, 0] }));
  q.push(part(box(.31, .06, .17, .03, 4), 0x7a4028, { p: [-.17, .465, 0] })); for (const s of [-1, 1]) q.push(part(new THREE.CylinderGeometry(.015, .015, .075, 12).rotateX(Math.PI / 2), 0x4a2c20, { p: [.175, .64, s * .175] }));
  m.push(part(new THREE.CylinderGeometry(.009, .009, .32, 10).rotateX(Math.PI / 2), 0xd9d2c6, { p: [.18, .64, 0] }), part(new THREE.TorusGeometry(.042, .009, 10, 24).rotateY(Math.PI / 2), 0xe6ddcf, { p: [.278, .615, 0] }), part(box(.15, .012, .24, .005), 0xc9c0b2, { p: [-.40, .47, 0] })); for (const s of [-1, 1]) m.push(part(new THREE.CylinderGeometry(.005, .005, .13, 8), 0xd9d2c6, { r: [s * .5, 0, 0], p: [.17, .70, s * .16] }), part(new THREE.CylinderGeometry(.034, .034, .012, 20).rotateZ(Math.PI / 2), 0xd9d2c6, { p: [.165, .775, s * .195] }));
  // delivery boxes
  const kq = [part(box(.33, .25, .30, .02), KR, { p: [-.40, .605, 0] }), part(box(.335, .04, .305, .01), 0xdcc4a2, { p: [-.40, .605, 0] }), part(box(.22, .13, .22, .015), 0xe9d8bf, { p: [-.38, .80, 0] }), part(box(.225, .135, .035, .006), 0xe06a42, { p: [-.38, .80, 0] })];
  const ray = [part(new THREE.CircleGeometry(.038, 20).rotateY(Math.PI / 2), 0xffedc4, { k: 2.6, p: [.283, .615, 0] }), part(box(.02, .03, .07, .008), 0xff5a30, { k: 1.4, p: [-.48, .33, 0] })];
  const bo = mat('plain', { r: .28 }); G.add(mesh(unite(t), bo), mesh(unite(q), mat('plain', { r: .6 })), mesh(unite(kq), mat('plain', { r: .8 })), mesh(unite(m), mat('plain', { r: .2, m: 1 })), mesh(unite(ray), rayMat(), false));
  const gg = unite([part(new THREE.TorusGeometry(.105, .034, 12, 32), 0x2f2725), part(new THREE.CylinderGeometry(.078, .078, .045, 24).rotateX(Math.PI / 2), 0xe8dfd2), ...[0, 1, 2, 3, 4].map((i) => part(box(.02, .06, .052, .006), 0x8c8379, { p: [Math.cos(i * 1.257) * .045, Math.sin(i * 1.257) * .045, 0], r: [0, 0, 0] }))]), gm = mat('plain', { r: .5 });
  const clay = [-.31, .345].map((x) => { const o = mesh(gg, gm); o.position.set(x, .139, 0); G.add(o); return o; });
  return { G, move(d) { for (const o of clay) o.rotation.z = -d / .139; } };
}
