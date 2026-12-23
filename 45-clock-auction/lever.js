// The front console: the price lever (with its scale) and columns of coins that rise from below the table
import * as THREE from 'three';
import { Assemble, KIND, slab, lathe, rounded, place, arcProfile, V } from './geo.js';
import { GOLDEN, BRASS, BRONZE } from './gears.js';
import { OIL, OIL2 } from './platform.js';
import { mulberry32, lerp, ease } from '../shared/utils.js';

export const REMOTE = { x: 0, y: -1.02, z: 4.25 }, STRUT = { x: -.72, y: .07 }, LONG = 1.06, THICK = .074, COLUMN = 20;
const RAD = Math.PI / 180, LEFT = -46, RIGHT = 26, END = 63;   // degrees from the upright: 800 thousand, 1,200 thousand, the "sent" notch
export const angle = (k, lock) => lerp(lerp(LEFT, RIGHT, k), END, lock);
export const share = (b) => Math.min(1, Math.max(0, (b - LEFT) / (RIGHT - LEFT)));

const half = (r, n = 40, q = 0) => { const l = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; l.push([r * Math.cos(a), r * Math.sin(a) + q]); } l.push([-r, -.04], [r, -.04]); return l; };
function columnGeo(color, r, seed) {
  const Y = new Assemble(), T = mulberry32(seed), n = 54, k = [];
  for (let i = 0; i < n; i++) for (const [b, h] of [[-.28, 0], [-.18, 1], [.18, 1], [.28, 0]]) { const a = (i + b) / n * Math.PI * 2; k.push([(r - .008 + .008 * h) * Math.cos(a), (r - .008 + .008 * h) * Math.sin(a)]); }
  const g = slab(k, [], THICK * .94, .011);
  for (let i = 0; i < COLUMN; i++) Y.add(g, new THREE.Color(color).multiplyScalar(.9 + .18 * T()), KIND.coin, place((T() - .5) * .018, -(i + .5) * THICK, (T() - .5) * .018, -Math.PI / 2, 0, 0).multiply(place(0, 0, 0, 0, 0, T() * 6)));
  return Y.ready();
}
export function buildLever(mat) {
  const G = new THREE.Group(), T = new Assemble(), S = new Assemble(), A = new Assemble(), { x: tx, y: ty } = STRUT;
  // the table of the console
  T.add(lathe([[1.7, -2.4], [1.78, -.62], [1.96, -.55], [1.99, -.50], [1.99, -.42], [1.95, -.37], [1.90, -.33], [1.90, -.24], [2.02, -.20], [2.06, -.15], [2.06, -.07], [2.02, -.02], [1.97, 0], [1.80, 0]], 140), OIL, KIND.wood);
  T.add(lathe([[1.80, 0], [1.795, .006], [1.765, .006], [1.76, 0]], 140), GOLDEN, KIND.brass);
  T.add(lathe([[1.76, 0], [1.70, 0]], 140), OIL2, KIND.wood); T.add(lathe([[1.70, 0], [1.698, .004], [1.682, .004], [1.68, 0]], 140), GOLDEN, KIND.brass);
  T.add(lathe([[1.68, 0], [0, .0]], 100), OIL, KIND.wood);
  T.add(lathe([[1.905, -.335], [1.935, -.315], [1.935, -.265], [1.905, -.245]], 140), GOLDEN, KIND.brass);
  // base of the lever: a slab, a thick scale disc behind and a hub in front; the lever turns between them
  T.add(slab(rounded(1.86, .66, .05), [], .055, .012), BRASS, KIND.brass, place(tx, .028, 0, -Math.PI / 2));
  for (const sx of [-.86, .86]) for (const sz of [-.26, .26]) T.add(lathe([[.032, 0], [.03, .014], [0, .02]], 16), GOLDEN, KIND.brass, place(tx + sx, .055, sz));
  const R = .70, inside = .40;
  T.add(slab(half(R), [], .18, .014), BRASS, KIND.brass, place(tx, ty + .02, -.225));
  T.add(slab(half(inside - .06, 32), [], .15, .02), BRASS, KIND.brass, place(tx, ty + .02, .155));
  { const q = [...half(inside - .10, 32).slice(0, 33), ...half(inside - .13, 32).slice(0, 33).reverse()]; T.add(slab(q, [], .012, .003), GOLDEN, KIND.brass, place(tx, ty + .02, .234)); }
  // rim band
  for (const [z, w] of [[-.225, .20]]) { const q = []; for (let i = 0; i <= 40; i++) q.push([(R + .022) * Math.cos(i / 40 * Math.PI), (R + .022) * Math.sin(i / 40 * Math.PI)]); for (let i = 40; i >= 0; i--) q.push([(R - .02) * Math.cos(i / 40 * Math.PI), (R - .02) * Math.sin(i / 40 * Math.PI)]); T.add(slab(q, [], w, .012), GOLDEN, KIND.brass, place(tx, ty + .02, z)); }
  // scale: one line for every 50 thousand
  for (let i = 0; i <= 16; i++) { const b = lerp(LEFT, RIGHT, i / 16) * RAD, u = i % 2 === 0, w = u ? .016 : .008, h = u ? .12 : .07, r = R - .055 - h / 2; T.add(slab(rounded(w, h, .002), [], .008, 0), 0x140a05, KIND.black, place(tx + r * Math.sin(b), ty + .02 + r * Math.cos(b), -.132, 0, 0, -b)); }
  // the "sent" sector: lights up in amber or red
  for (let i = 0; i < 7; i++) { const b = (37 + i * 7.4) * RAD, r0 = .45, r1 = .655, d = 2.7 * RAD, q = [[r0 * Math.sin(b + d), r0 * Math.cos(b + d)], [r1 * Math.sin(b + d), r1 * Math.cos(b + d)], [r1 * Math.sin(b - d), r1 * Math.cos(b - d)], [r0 * Math.sin(b - d), r0 * Math.cos(b - d)]]; S.add(slab(q, [], .012, .002), 0x4a2c14, KIND.sector, place(tx, ty + .02, -.131)); }
  // the lever
  A.add(slab([[-.115, -.04], [.115, -.04], [.105, .5], [.075, LONG - .12], [-.075, LONG - .12], [-.105, .5]], [], .11, .022), BRASS, KIND.brass);
  A.add(slab([[-.055, .42], [.055, .42], [.036, LONG - .2], [-.036, LONG - .2]], [], .12, .006), BRONZE, KIND.brass);
  A.add(lathe([[.085, LONG - .15], [.095, LONG - .13], [.095, LONG - .10], [.075, LONG - .085], ...arcProfile(.205, LONG + .08, 30, -1.2)], 56), GOLDEN, KIND.brass);
  A.add(lathe([[.17, -.26], [.17, .20], [.15, .225], [.09, .23], [.08, .25], [0, .255]], 40), GOLDEN, KIND.brass, place(0, 0, 0, Math.PI / 2));
  const m = (Y, shadow = true) => { const o = new THREE.Mesh(Y.ready(), mat); o.castShadow = shadow; o.receiveShadow = true; return o; };
  const arm = new THREE.Group(); arm.position.set(tx, ty + .02, -.015); arm.add(m(A)); G.add(m(T), m(S, false), arm);
  // columns of coins: [gold1, gold2, silver1, silver2]
  const gT = columnGeo(0xf0ab3c, .275, 5), gK = columnGeo(0xd3dae2, .275, 9), U = [];
  const H = new Assemble();
  for (const [g, x, z, k] of [[gT, .56, .12, 0], [gT, .56, -.62, 1], [gK, 1.17, .12, 0], [gK, 1.17, -.62, 1]]) {
    const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.position.set(x, 0, z); o.userData.k = k; G.add(o); U.push(o);
    H.add(lathe([[.335, 0], [.33, .010], [.298, .010], [.293, 0]], 56), GOLDEN, KIND.brass, place(x, 0, z)); H.add(lathe([[.294, .001], [0, .001]], 40), 0x120806, KIND.black, place(x, 0, z));
  }
  G.add(m(H, false));
  G.position.set(REMOTE.x, REMOTE.y, REMOTE.z);
  // the first coin comes out of the dark of its socket: a curtain of shadow opens as it rises
  for (const o of U) { const p = new THREE.Mesh(new THREE.CircleGeometry(.292, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0402, transparent: true, depthWrite: false })); p.position.set(o.position.x, .002, o.position.z); p.renderOrder = 1; o.userData.shadow = p; G.add(p); }
  const over = (o, n) => { const b = Math.min(COLUMN, Math.max(0, n - o.userData.k * COLUMN)); o.position.y = b * THICK - .0005; o.visible = b > .002; const p = o.userData.shadow; p.visible = b < .7; p.position.y = Math.max(0, o.position.y) + .003; p.material.opacity = 1 - ease(.03, .7, b); };
  return {
    G, arm,
    update({ spin, gold, silver, exit }) {
      arm.rotation.z = -spin * RAD; G.position.y = REMOTE.y - 3.4 * (1 - exit); G.visible = exit > .002;
      over(U[0], gold); over(U[1], gold); over(U[2], silver); over(U[3], silver);
    },
    ball: (spin, exit = 1) => V(REMOTE.x + tx + Math.sin(spin * RAD) * (LONG + .08), REMOTE.y - 3.4 * (1 - exit) + ty + .02 + Math.cos(spin * RAD) * (LONG + .08), REMOTE.z),
  };
}
