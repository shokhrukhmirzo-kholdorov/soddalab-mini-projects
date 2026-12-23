// Hall of the clock: a bright dial at the back, the wall, a railing and trains of gears
import * as THREE from 'three';
import { Assemble, KIND, slab, lathe, rounded, circle, place, arcProfile, V } from './geo.js';
import { gearTrain, BRASS, GOLDEN, BRONZE } from './gears.js';
import { OIL, OIL2 } from './platform.js';
import { mulberry32 } from '../shared/utils.js';

export const CLOCK = { x: 0, y: 1.95, z: -6.2, r: 3.3 }, D2 = Math.PI * 2;
const RIM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

function dial(o) {
  const c = document.createElement('canvas'); c.width = c.height = o; const g = c.getContext('2d'), R = o / 2, T = mulberry32(4);
  const f = g.createRadialGradient(R, R * .98, 0, R, R, R); f.addColorStop(0, '#fff0cf'); f.addColorStop(.35, '#f8d49a'); f.addColorStop(.72, '#dd9f55'); f.addColorStop(1, '#8a4c1c');
  g.fillStyle = f; g.fillRect(0, 0, o, o);
  for (let i = 0; i < 90; i++) { const x = T() * o, y = T() * o, r = (.03 + T() * .12) * o, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${T() > .5 ? '90,40,10' : '255,235,190'},${.03 + T() * .07})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  // the shadow of the beams behind the glass
  g.save(); g.filter = `blur(${o * .012}px)`; g.strokeStyle = 'rgba(60,24,6,.42)'; g.lineWidth = o * .026;
  for (const [a, b, d, e] of [[.05, .9, .75, .1], [.3, 1, .98, .25], [.1, .3, .9, .72]]) { g.beginPath(); g.moveTo(a * o, b * o); g.lineTo(d * o, e * o); g.stroke(); }
  g.restore();
  g.translate(R, R); g.fillStyle = g.strokeStyle = '#2a1207';
  for (const [r, w] of [[.955, .012], [.905, .006], [.60, .008]]) { g.lineWidth = w * o; g.beginPath(); g.arc(0, 0, r * R, 0, D2); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * D2); g.fillRect(-(i % 5 ? .0015 : .004) * o, -.955 * R, (i % 5 ? .003 : .008) * o, .05 * R); g.restore(); }
  g.font = `700 ${.22 * R}px Georgia, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  RIM.forEach((s, i) => { g.save(); g.rotate(i / 12 * D2); g.scale(.78, 1.12); g.fillText(s, 0, -.755 * R / 1.12); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function clockHand(long, breadth) {   // an ornamented clock hand
  const q = [[-breadth * .5, -long * .2], [breadth * .5, -long * .2], [breadth * .42, long * .52], [breadth * 1.35, long * .62], [breadth * .42, long * .74], [0, long], [-breadth * .42, long * .74], [-breadth * 1.35, long * .62], [-breadth * .42, long * .52]];
  return slab(q, [], .05, .012);
}
export function buildHall({ scene, mat, Q }) {
  const Y = new Assemble(), { x, y, z, r } = CLOCK, S = (zz = 0) => place(x, y, z + zz, Math.PI / 2);
  // dial
  const pane = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 72), new THREE.MeshBasicMaterial({ map: dial(Q.low ? 768 : 1280), fog: false })); pane.position.set(x, y, z); scene.add(pane);
  Y.add(lathe([[r * 1.24, -.3], [r * 1.24, .16], [r * 1.20, .24], [r * 1.15, .26], [r * 1.13, .20], [r * 1.09, .20], [r * 1.07, .30], [r * 1.02, .32], [r * .985, .26], [r * .975, .02]], 120), BRONZE, KIND.brass, S());
  Y.add(lathe([[r * .60, .02], [r * .60, .10], [r * .575, .10], [r * .575, .02]], 90), BRONZE, KIND.brass, S());
  for (let i = 0; i < 12; i++) { const a = i / 12 * D2; Y.add(slab(rounded(.055, r * .40, .01), [], .07, .012), BRONZE, KIND.brass, place(x + Math.sin(a) * r * .79, y + Math.cos(a) * r * .79, z + .05, 0, 0, -a)); }
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * D2; Y.add(slab(rounded(.05, r * .46, .01), [], .06, .012), BRONZE, KIND.brass, place(x + Math.sin(a) * r * .35, y + Math.cos(a) * r * .35, z + .05, 0, 0, -a)); }
  for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * D2; Y.add(lathe([[.05, 0], [.045, .03], [0, .05]], 12), GOLDEN, KIND.brass, place(x + Math.sin(a) * r * 1.185, y + Math.cos(a) * r * 1.185, z + .23, Math.PI / 2)); }
  // wall: wooden columns, boards and beams
  const W = z - .35;
  Y.add(slab([[-14, -5.5], [14, -5.5], [14, 11], [-14, 11]], [circle(r * 1.2, 64, x, y)], .3, 0), 0x2c120a, KIND.wood, place(0, 0, W));
  for (const s of [-1, 1]) {
    for (const [px, w] of [[4.45, .42], [6.6, .5], [9.2, .6]]) { Y.add(slab(rounded(w, 16, .06), [], .5, .04), OIL2, KIND.wood, place(s * px, 2, W + .4)); Y.add(slab(rounded(w * .35, 16, .03), [], .08, .02), BRONZE, KIND.brass, place(s * px, 2, W + .7)); }
    for (const [a, b, c, d] of [[4.6, -.6, 9, 3.4], [4.6, 5.6, 9, 1.8], [4.6, 3.2, 9, 7.6]]) Y.rod(V(s * a, b, W + .55), V(s * c, d, W + .55), .075, BRONZE, KIND.brass, 8);
    for (const yy of [-.55, 2.6, 6.1]) Y.add(slab(rounded(9, .22, .04), [], .3, .03), OIL2, KIND.wood, place(s * 8.9, yy, W + .5));
    // railing and posts with lamps
    for (const [zz, y0] of [[-1.15, -.72], [-3.6, -.35]]) {
      for (const h of [0, -.34]) Y.rod(V(s * 2.0, y0 + h, zz), V(s * 9, y0 + h, zz), h ? .028 : .045, GOLDEN, KIND.brass, 12);
      for (let i = 0; i < 8; i++) Y.add(lathe([[.055, -1.1], [.055, -1.04], [.03, -1], [.03, -.05], [.06, -.03], [.07, .03], [.04, .08], [0, .1]], 14), GOLDEN, KIND.brass, place(s * (2.35 + i * .82), y0, zz));
      Y.add(slab(rounded(8, .5, .03), [], .7, .03), OIL, KIND.wood, place(s * 5.9, y0 - 1.3, zz));
    }
    for (const [px, pz, py, k] of [[2.28, -.55, -.95, 1], [3.75, -1.75, -.5, 1.15], [4.0, 1.3, -1.6, 1.2]]) Y.add(lathe([[.24, -2.6], [.24, -.05], [.29, -.03], [.30, .03], [.27, .07], [.19, .10], [.19, .44], [.23, .46], [.245, .50], [.23, .54], ...arcProfile(.215, .56, 10, 0, Math.PI / 2, .72), [.045, .72], [.05, .77], [.035, .81], [0, .82]].filter((q, i, l) => !i || q[1] >= l[i - 1][1] - .002), 40), GOLDEN, KIND.brass, place(s * px, py, pz, 0, 0, 0, k));
    // lanterns on the wall
    for (const [px, py] of [[4.45, .9], [4.45, 3.9]]) { Y.add(lathe([[.05, -.32], [.14, -.26], [.16, -.22], [.12, -.2]], 20), GOLDEN, KIND.brass, place(s * px, py, W + 1)); Y.add(lathe([[.11, -.2], [.135, 0], [.11, .2]], 20), 0xffa040, KIND.lamp, place(s * px, py, W + 1)); Y.add(lathe([[.13, .2], [.17, .22], [.12, .3], [.04, .4], [0, .46]], 20), GOLDEN, KIND.brass, place(s * px, py, W + 1)); }
  }
  // the area below: a wooden floor and round brass tracks
  Y.add(lathe([[16, -3.42], [0, -3.42]], 64), OIL2, KIND.wood); for (const q of [2.6, 3.9, 5.4]) Y.add(lathe([[q + .09, -3.42], [q + .08, -3.39], [q - .08, -3.39], [q - .09, -3.42]], 96), BRASS, KIND.brass);
  const solid = new THREE.Mesh(Y.ready(), mat); solid.receiveShadow = true; scene.add(solid);

  // hands: the long one reaches XII at second 0
  const mk = (g, zz) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z + zz); scene.add(o); return o; };
  const YM = (g) => new Assemble().add(g, 0x2a1409, KIND.brass).ready();
  const long = mk(YM(clockHand(r * .88, .13)), .42), short = mk(YM(clockHand(r * .56, .17)), .34);
  mk(new Assemble().add(lathe([[.62, .06], [.62, .14], [.55, .19], [.42, .2], [.38, .27], [.2, .29], [.16, .5], [0, .52]], 56), BRONZE, KIND.brass, place(0, 0, 0, Math.PI / 2)).ready(), 0);

  // trains of gears
  const back = gearTrain([
    { id: 'left', z: 44, x: -2.98, y: .22, spoke: 6, color: BRASS },
    { id: 'mid', z: 32, parent: 'left', side: -6.95, spoke: 5, color: BRONZE },
    { id: 'right', z: 44, parent: 'mid', side: 6.95, spoke: 6, color: BRASS },
    { id: 'leftOver', z: 24, parent: 'left', side: 104, spoke: 5, color: GOLDEN },
    { id: 'leftOver2', z: 34, parent: 'leftOver', side: 128, spoke: 6, color: BRONZE },
    { id: 'rightOver', z: 18, parent: 'right', side: 82, spoke: 4, color: GOLDEN },
    { id: 'rightOver2', z: 38, parent: 'rightOver', side: 58, spoke: 6, color: BRONZE },
    { id: 'leftSide', z: 40, parent: 'left', side: 186, spoke: 6, color: BRONZE }, { id: 'rightSide', z: 40, parent: 'right', side: -6, spoke: 6, color: BRONZE },
  ], .079, mat, { zz: -2.35, d: .24 });
  const old = gearTrain([
    { id: 'pLeft', z: 46, x: -2.42, y: -2.42, spoke: 6, color: GOLDEN },
    { id: 'pMid', z: 12, parent: 'pLeft', side: 0, spoke: 4, color: BRASS },
    { id: 'pRight', z: 46, parent: 'pMid', side: 0, spoke: 6, color: GOLDEN },
  ], .0834, mat, { zz: 2.0, d: .24 });
  const depth = gearTrain([
    { id: 'c1', z: 40, x: -5.1, y: 3.4, spoke: 6, color: BRONZE }, { id: 'c2', z: 22, parent: 'c1', side: 62, spoke: 5, color: BRASS }, { id: 'c3', z: 30, parent: 'c1', side: -80, spoke: 5, color: BRONZE },
  ], .09, mat, { zz: -4.6, d: .2, shadow: false });
  const depth2 = gearTrain([
    { id: 'd1', z: 36, x: 5.0, y: 3.6, spoke: 6, color: BRONZE }, { id: 'd2', z: 24, parent: 'd1', side: 118, spoke: 5, color: BRASS }, { id: 'd3', z: 32, parent: 'd1', side: -96, spoke: 5, color: BRONZE },
  ], .09, mat, { zz: -4.6, d: .2, phase: .3, shadow: false });
  // axles: the wheels do not hang in the air
  const O = new Assemble();
  for (const [P, zz, end] of [[back, -2.35, -6.4], [old, 2.0, 1.72], [depth, -4.6, -6.4], [depth2, -4.6, -6.4]]) for (const g of P.Z.q) O.rod(V(g.x, g.y, end), V(g.x, g.y, zz + .2), Math.max(.05, g.r * .06), BRONZE, KIND.brass, 16);
  for (const s of [-1, 1]) O.add(slab(rounded(.3, 3.2, .06), [], .16, .03), BRONZE, KIND.brass, place(s * 2.42, -3.0, 1.72));
  O.add(slab(rounded(5.6, .2, .05), [], .12, .03), BRONZE, KIND.brass, place(0, -2.42, 1.72));
  const white = new THREE.Mesh(O.ready(), mat); white.castShadow = true; scene.add(white);
  const gearTrains = [back, old, depth, depth2]; for (const P of gearTrains) scene.add(P.G);
  return {
    pane, gearTrains,
    update({ tooth, e, soft }) {
      back.update(tooth); old.update(-tooth * .8); depth.update(tooth * .7); depth2.update(-tooth * .7);
      const q = 35 - e; long.rotation.z = q / 60 * D2; short.rotation.z = (q / 720 + .0) * D2 + .62; pane.material.color.setRGB(.74 * soft, .62 * soft, .48 * soft);
    },
  };
}
