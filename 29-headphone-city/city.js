// Marble city model: platforms, towers, domes, arched bridges, water and sky
import * as THREE from 'three';
import { mat, rayMat, part, unite, mesh, box } from './materials.js';
import { archShape } from './road.js';
import { arcShape, arcRom, DOCK } from './house.js';
import { flowerPlanter } from './trees.js';
import { mulberry32 } from '../shared/utils.js';

const WATER = -2.2, WHITE = 0xfbf3ee;
export const BASKET = [-10, 0, -4], BOX = [12, 0, -4], STAND = [-2.55, .55, -6.75], STATION = [3.3, 1, -16.5], CABINET = [7.25, 1, -15.9];
export const BO = 1.3, SHO = .74;   // the arch leads, the locker cabinet follows it: the size of both

export function buildCity(scene, marble, stone) {
  const t = [], m = [], ray = [], snow = [], r = mulberry32(175);
  const pane = (x, y, z, w, h, angle = 0, lit = r() < .42) => {
    const M = new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z);
    if (lit) ray.push(part(new THREE.ShapeGeometry(arcShape(w, h, 8)), 0xffae70, { k: .8 + r() * .4, m: new THREE.Matrix4().makeTranslation(0, 0, .02).premultiply(M) })); else snow.push(part(new THREE.ShapeGeometry(arcShape(w, h, 8)), 0xb98a7c, { m: new THREE.Matrix4().makeTranslation(0, 0, .02).premultiply(M) }));
    m.push(part(new THREE.ExtrudeGeometry(arcRom(w, h, w * .16, 8), { depth: .09, bevelEnabled: false }), 0xfff4ec, { m: M }));
  };
  // building: stacked steps, a cornice, arched windows (front and right side)
  const building = (x, z, w, d, h, grade = 2, base = WATER, dense = 1) => {
    let y = base, W = w, D = d, X = x, Z = z;
    for (let i = 0; i < grade; i++) {
      const hh = h * (i === 0 ? .55 : .45 / (grade - 1)) * (grade === 1 ? 1 / .55 : 1); t.push(part(box(W, hh, D, .05), r() < .5 ? WHITE : 0xf5e8e1, { p: [X, y + hh / 2, Z] })); m.push(part(box(W + .22, .16, D + .22, .04), 0xfff4ec, { p: [X, y + hh, Z] }));
      const n = Math.max(1, Math.round(W / 1.15 * dense)), qav = Math.max(1, Math.round(hh / 2.1));
      for (let q = 0; q < qav; q++) for (let j = 0; j < n; j++) { const oh = Math.min(1.15, hh / qav * .6), yy = y + (q + .22) * hh / qav; if (yy < WATER + .7) continue; pane(X + (j + .5 - n / 2) * W / n, yy, Z + D / 2, Math.min(.5, W / n * .5), oh); if (q % 2 === 0 && j < Math.round(D / 1.5)) for (const s of [-1, 1]) pane(X + s * W / 2, yy, Z + (j + .5 - Math.round(D / 1.5) / 2) * 1.5, .42, oh, s * Math.PI / 2); }
      y += hh; X += (r() - .5) * W * .22; Z -= D * .1; W *= .56 + r() * .2; D *= .72;
    } return [X, y, Z, W];
  };
  const dome = (x, y, z, R) => {
    const L = (p, n = 40) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a * R, b * R)), n), g = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; g.push([Math.cos(a) * .92, .95 + Math.sin(a) * .98]); }
    m.push(part(L([[1.1, 0], [1.1, .12], [.86, .14], [.86, .74], [1.04, .78], [1.04, .92], [.92, .95]]), WHITE, { p: [x, y, z] }), part(L(g), 0xf3dcd2, { p: [x, y, z] }), part(L([[.16, 1.9], [.16, 2.12], [.20, 2.14], [.12, 2.28], [0, 2.42]], 16), 0xfff4ec, { p: [x, y, z] }));
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; m.push(part(new THREE.CylinderGeometry(.055 * R, .06 * R, .62 * R, 10), 0xfff4ec, { p: [x + Math.sin(a) * .97 * R, y + .44 * R, z + Math.cos(a) * .97 * R] })); if (i % 2 === 0 || R > 1) ray.push(part(new THREE.ShapeGeometry(arcShape(.22 * R, .46 * R, 6)), 0xffc083, { k: .95, r: [0, a + .26, 0], p: [x + Math.sin(a + .26) * .872 * R, y + .20 * R, z + Math.cos(a + .26) * .872 * R] })); }
  };
  const aqueduct = (x0, x1, z, top, l, d, arrow = .15) => { const n = Math.round((x1 - x0) / l), g = new THREE.ExtrudeGeometry(archShape(l, top - WATER + .3, l * arrow, 14), { depth: d, bevelEnabled: false }); for (let i = 0; i < n; i++) t.push(part(g, WHITE, { p: [x0 + i * l, top, z - d / 2] })); m.push(part(box(n * l, .20, d + .35, .05), 0xfff4ec, { p: [x0 + n * l / 2, top, z] }), part(box(n * l, .13, d + .2, .04), 0xfff4ec, { p: [x0 + n * l / 2, top - .62, z] })); for (const s of [-1, 1]) m.push(part(box(n * l, .34, .14, .04), WHITE, { p: [x0 + n * l / 2, top + .24, z + s * (d / 2 + .02)] })); };

  // platforms for the basket, the box and the headphones
  const disc = (p) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 96);
  for (const [x, , z] of [BASKET, BOX]) m.push(part(disc([[0, 0], [3.35, 0], [3.42, -.03], [3.45, -.12], [3.42, -.24], [3.3, -.27], [3.3, -3]]), 0xfff4ec, { p: [x, 0, z] }), part(disc([[3.8, -.46], [4.25, -.46], [4.32, -.52], [4.32, -.7], [4.2, -.74], [4.2, -3]]), WHITE, { p: [x, 0, z] }), part(disc([[0, .004], [2.6, .004], [2.6, .0]]), 0xf3dcd2, { p: [x, 0, z] }));
  m.push(part(box(2.9, 3.4, 2.5, .16, 4), 0xfaf0ea, { p: [STAND[0], STAND[1] - 1.7, STAND[2]] }), part(box(2.0, 2.2, 1.6, .06), WHITE, { p: [-4.6, -1.35, -5.6] }), part(box(1.5, 1.5, 1.4, .06), 0xfaf0ea, { p: [-3.4, -1.75, -4.7] }));
  m.push(part(box(1.35, 3, 1.35, .07, 3), 0xfaf0ea, { p: [DOCK[0], DOCK[1] - 1.5, DOCK[2]] }));
  // a marble planter under each tree and bush at the edge of a platform
  for (const [x, y, z, h, , kind = 'd'] of TREE) if (z > -9 && Math.abs(x) > 6) { const w = kind === 'd' ? 1.5 : h * 2.1; m.push(part(box(w, 3, w, .07, 3), WHITE, { p: [x, y - 1.5 + .02, z] })); }
  // station square
  t.push(part(box(12.2, 3.24, 13, .08), 0xf4e4da, { p: [6.4, 1 - 1.62, -20.3] })); m.push(part(box(12.4, .14, 13.2, .05), 0xfff6ef, { p: [6.4, .93, -20.3] }));
  m.push(part(box(1.7, 3, 1.3, .07), WHITE, { p: [3.0, -1.45, -3.1] }), part(box(1.7, 3, 1.3, .07), WHITE, { p: [-2.95, -1.5, -3.1] }));
  flowerPlanter(m, .95, 1, -15.0, .95, .55, .8); flowerPlanter(m, 9.9, 1, -14.6, 1.3, .55, .8);
  // the distant railway bridge and the aqueducts
  aqueduct(-50, 54, -30, 5.4, 4.0, 2.6); aqueduct(-36, -6.6, -20.5, 3.1, 2.7, 1.2); aqueduct(13.2, 40, -20.5, 2.7, 2.7, 1.2); aqueduct(-22, -13.6, -9.4, 1.1, 1.75, 1.0);
  // near buildings
  let b = building(-6.3, -14.6, 3.2, 3.2, 4.6, 2); dome(b[0], b[1], b[2], 1.0); building(-8.9, -17.4, 2.4, 2.6, 3.9, 2); building(-4.4, -18.6, 1.6, 2.2, 6.6, 3);
  b = building(-16.6, -13.4, 4.2, 3.6, 5.6, 3); building(-20.4, -12.2, 3.4, 3, 8.5, 3); building(-14.6, -24, 3, 3, 7.4, 3); b = building(-19.0, -25, 4.4, 3.4, 8.0, 2); dome(b[0], b[1], b[2], 1.3);
  b = building(17.6, -13.6, 4.2, 3.8, 5.2, 2); dome(b[0], b[1], b[2], 1.15); building(21.6, -11.4, 3.4, 3, 8.6, 3); building(14.6, -24.6, 3.0, 3, 5.6, 2); b = building(20, -26, 4.4, 3.4, 7.6, 2); dome(b[0], b[1], b[2], 1.3); building(-6.6, -26, 2.2, 2.4, 5.4, 2); building(12.4, -27, 2.2, 1.6, 5.4, 1);
  // distant towers
  for (const [x, z, w, h, g] of [[-26, -40, 6, 15, 0], [-20, -44, 4.4, 18, 0], [-15.6, -42, 4.4, 9.5, 1.7], [-32, -46, 7, 20, 0], [-6.6, -47, 4, 8.6, 1.8], [-2.4, -52, 3.4, 15.5, 0], [3.6, -50, 5, 8.4, 0], [9.6, -46, 5, 9.4, 2.1], [15.6, -50, 3.6, 17, 0], [19.6, -47, 3.6, 13, 0], [26, -42, 6, 11, 1.9], [33, -46, 6, 20, 0], [40, -42, 6, 14, 2]]) { const q = building(x, z, w, 5, h, g ? 2 : 4, WATER, .62); if (g) dome(q[0], q[1], q[2], g); }

  scene.add(mesh(unite(t), stone), mesh(unite(m), marble), mesh(unite(ray), rayMat(), false), mesh(unite(snow), mat('plain', { r: .8 })));
  const water = new THREE.Mesh(unite([part(new THREE.PlaneGeometry(150, 90).rotateX(-Math.PI / 2), 0x35807c)]), mat('water', { r: .10, env: 1.7 })); water.position.set(0, WATER, -18); water.receiveShadow = true; scene.add(water);
  // sky: warm at the horizon, deep coral above
  const og = new THREE.SphereGeometry(95, 32, 24), P = og.attributes.position, C = new Float32Array(P.count * 3), a = new THREE.Color(0xffd8c6), o = new THREE.Color(0xffb09c), e = new THREE.Color(0xf79a8a), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const h = Math.max(0, P.getY(i) / 95); c.copy(a).lerp(o, Math.min(1, h * 3.6)).lerp(e, Math.max(0, h * 1.6 - .35)); C.set([c.r, c.g, c.b], i * 3); } og.setAttribute('color', new THREE.BufferAttribute(C, 3));
  scene.add(new THREE.Mesh(og, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
}
export const TREE = [
  [-13.6, 0, -7.6, 3.2, 3], [-6.9, -.1, -8.2, 2.8, 5], [-15.2, -.5, -4.6, 3.4, 8], [-13.0, 0, -5.9, .55, 21, 'p'], [-7.2, 0, -6.2, .5, 22, 'p'], [-13.9, 0, -5.2, .4, 23, 'y'],
  [-4.75, -.25, -5.5, .62, 31, 'p'], [-3.4, -1.0, -4.5, .5, 32, 'y'], [-4.1, -.95, -4.3, .7, 33, 'p'], 
  [2.9, .05, -3.1, .78, 34, 'p'], [-3.0, .0, -3.1, .72, 35, 'p'], [-3.95, 2.1, -22.3, 2.3, 41], [1.2, 2.35, -22.7, .42, 42, 'y'], [-4.2, 2.35, -22.0, .4, 43, 'p'], [.95, 1.5, -15.0, .46, 51, 'p'], [9.9, 1.5, -14.6, .56, 52, 'p'], [10.9, 1, -15.8, 3.6, 53], [-.35, 1, -16.6, .4, 55, 'y'], [11.0, 1, -14.8, .45, 56, 'y'],
  [8.3, 0, -7.9, 2.8, 61], [15.4, 0, -8.0, 3.1, 62], [17.2, -.5, -4.4, 3.3, 63], [9.0, 0, -6.4, .5, 64, 'p'], [15.0, 0, -6.2, .55, 65, 'p'],
  [-6.5, 1.65, -12.6, .4, 71, 'y'], [16.6, 1.5, -11.6, .45, 72, 'y'], [-15.8, 1.4, -11.5, .5, 73, 'y'], [-10.6, 3.2, -20.5, .55, 74, 'y'], [-18.2, 3.2, -20.5, .6, 75, 'p'], [16.8, 2.8, -20.5, .6, 76, 'y'], [20.4, 2.8, -20.5, .6, 77, 'p'],
];
