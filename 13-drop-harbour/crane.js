// Berth crane: four legs, a double beam, an A-frame, stays, a trolley with a cabin, a spreader on steel ropes
import * as THREE from 'three';
import { Assembly } from './base.js';
import { paintMat } from './container.js';
import { CRANE, GROUND, CONTAINER } from './setting.js';

const TS = 0xf07a22, TQ = 0xd9601a, YELLOW = 0xf2b01e, ASH = 0x5c6468, OPEN = 0xc9d0d2, BLACK = 0x17191b;
let G;
function geometries() {
  if (G) return G; G = {}; const { sea: D, land: Q, z: Z, crossbeam: H } = CRANE, y = new Assembly();
  for (const z of [-Z, Z]) {
    y.crossbeam([D, GROUND + 3.2, z], [D, H, z * .93], 1.9, 1.9, TS, .22); y.crossbeam([Q, GROUND + 3.2, z], [Q, H, z * .93], 1.9, 1.9, TS, .22);
    y.crossbeam([D + 1, GROUND + 3.2, z], [Q - 1, GROUND + 3.2, z], 1.7, 1.3, TQ, .2);                                        // lower longitudinal beam
    y.crossbeam([D, 17.5, z * .97], [Q, 17.5, z * .97], 1.5, 1.2, TS, .2);
    y.crossbeam([D, 17.5, z * .97], [(D + Q) / 2, H - .6, z * .93], .85, .85, TS, .14);
    y.crossbeam([Q, 17.5, z * .97], [(D + Q) / 2, H - .6, z * .93], .85, .85, TS, .14);
    y.crossbeam([D + 1, H, z * .93], [Q - 1, H, z * .93], 1.7, 1.3, TS, .2);
    y.lattice([D, 18.3, z * .97 + Math.sign(z) * .55], [Q, 18.3, z * .97 + Math.sign(z) * .55], 1.2, YELLOW, 1.9);
    // wheel bogies
    for (const x of [D, Q]) {
      y.crate(1.5, 1.1, 5.2, TQ, x, GROUND + 2.2, z, .2);
      for (const k of [-1.55, 1.55]) {
        y.crate(1.25, .9, 2.4, YELLOW, x, GROUND + 1.45, z + k, .16);
        for (const w of [-.62, .62]) y.cylinder(.62, .62, .5, BLACK, x, GROUND + .66, z + k + w, 0, 0, Math.PI / 2, 16);
      }
      y.crate(.9, .5, .5, 0xe04a1c, x, GROUND + 1.3, z + Math.sign(z) * 3.1, .08);
    }
  }
  for (const x of [D, Q]) y.crossbeam([x, H, -Z], [x, H, Z], 1.9, 1.5, TS, .22);
  y.crossbeam([Q, 17.5, -Z], [Q, 17.5, Z], 1.4, 1.1, TS, .2);
  for (const s of [-1, 1]) {   // double beam: the back part and the boom over the sea
    y.crossbeam([Q - 13, H + 1.7, s * 2.7], [31, H + 1.7, s * 2.7], 2.1, 1.05, TS, .18);
    y.crossbeam([Q - 13, H + 2.8, s * 2.7], [31, H + 2.8, s * 2.7], .18, 1.5, TQ, 0);
    y.lattice([Q - 13, H + 2.8, s * 3.5], [31, H + 2.8, s * 3.5], 1.25, YELLOW, 1.8, .05);
    y.crossbeam([Q - 13, H + .55, s * 2.1], [31, H + .55, s * 2.1], .22, .35, ASH, 0);
    // A-frame and stays
    y.crossbeam([D, H + 2, s * 4.4], [D - 1, 63, s * 1.2], 1.25, 1.25, TS, .18);
    y.crossbeam([Q + 4, H + 2, s * 3], [D - 1.4, 62.4, s * 1.2], .9, .9, TS, .14);
    for (const x of [13, 28]) y.crossbeam([D - 1, 63, s * 1.3], [x, H + 2.8, s * 2.7], .19, .19, TQ, 0, true);
    y.crossbeam([D - 1, 63, s * 1.3], [Q - 11, H + 2.8, s * 2.7], .19, .19, TQ, 0, true);
    y.crossbeam([D - .6, 53, s * 2.8], [Q + 8, 53, s * 2], .5, .5, TS, .08);
  }
  for (let i = 0; i <= 12; i++) { const x = Q - 12.6 + i * (31 - Q + 12) / 12; y.crossbeam([x, H + 2.1, -2.7], [x, H + 2.1, 2.7], .6, .5, TQ, .08); }
  y.crate(2.6, 1.6, 4.6, TS, D - 1, 63.4, 0, .25);
  y.crossbeam([D - .5, 53.6, -2.9], [D - .5, 53.6, 2.9], .8, .8, TS, .12);
  y.lattice([D - 2.2, 64.2, -2.2], [D - 2.2, 64.2, 2.2], 1.1, YELLOW, 1.1);
  y.crossbeam([D - 1, 64, 0], [D - 1, 68.5, 0], .13, .13, OPEN, 0, true);
  y.crate(.45, .45, .45, 0xff5a30, D - 1, 68.6, 0, .1);
  // machine room
  y.crate(9.5, 4.2, 6.6, OPEN, Q - 6.2, H + 5.1, 0, .2);
  y.crate(9.9, .35, 7, ASH, Q - 6.2, H + 7.3, 0, .08);
  for (let i = 0; i < 5; i++) y.plain(1, 1.1, .1, 0x2a3942, Q - 9.6 + i * 1.7, H + 5.4, 3.34);
  for (let i = 0; i < 2; i++) y.crate(1.6, .9, 1.6, ASH, Q - 8 + i * 3.6, H + 7.9, 1, .1);
  // stairs along the landside leg
  for (let i = 0; i < 8; i++) {
    const a = GROUND + 3.8 + i * 4.3, s = i % 2 ? 1 : -1;
    y.crossbeam([Q - 1.7, a, -s * 2.6 - 4], [Q - 1.7, a + 4.3, s * 2.6 - 4], .16, .8, ASH, 0);
    y.crossbeam([Q - 2.1, a + 1.1, -s * 2.6 - 4], [Q - 2.1, a + 5.4, s * 2.6 - 4], .09, .09, YELLOW, 0);
    y.plain(1.1, .14, 1.4, ASH, Q - 1.7, a + 4.3, s * 3.1 - 4);
  }
  for (const z of [-5.8, -2.2]) y.crossbeam([Q - 1.7, GROUND + 3, z], [Q - 1.7, H + 2, z], .16, .16, ASH, 0);
  G.base = y.geometry();
  // trolley and cabin
  const a = new Assembly();
  a.crate(5.2, .8, 6.4, ASH, 0, H + .1, 0, .12);
  for (const s of [-1, 1]) for (const t of [-1, 1]) a.cylinder(.5, .5, .4, BLACK, s * 1.9, H + .55, t * 2.1, Math.PI / 2, 0, 0, 14);
  a.crate(2.6, 1.2, 2.4, TQ, .6, H - .8, 0, .14);
  for (const s of [-1, 1]) a.cylinder(.75, .75, 1.6, 0x8a9296, s * 1.6, H - .7, 0, Math.PI / 2, 0, 0, 18);
  a.crossbeam([-4.6, H + .1, 1], [-1.6, H + .1, 1], .4, 3, ASH, .06);
  a.crate(3.9, .35, 3.9, TS, -5, H - 1.0, 1.2, .1);
  a.crate(3.9, .3, 3.9, TS, -5, H - 4.3, 1.2, .1);
  for (const s of [-1, 1]) for (const t of [-1, 1]) a.crate(.22, 3.2, .22, TS, -5 + s * 1.8, H - 2.7, 1.2 + t * 1.8, .04);
  a.crossbeam([-6, H - .8, 1], [-6, H + .3, 1], .3, .3, ASH, 0);
  a.crossbeam([-4, H - .8, 1], [-4, H + .3, 1], .3, .3, ASH, 0);
  a.crate(1.1, 1.7, 1.1, 0x2b3034, -5.2, H - 3.2, 1.2, .1);
  a.crate(.7, .9, 1.4, 0x3a464c, -4, H - 3.3, 1.2, .1);
  a.lattice([-7.2, H - 4.2, 3.4], [-2.9, H - 4.2, 3.4], 1.1, YELLOW, 1.1, .045);
  a.plain(4.5, .12, .8, ASH, -5, H - 4.25, 3.3);
  G.cart = a.geometry();
  // spreader: above the roof of the container, y=0 is the level of that roof
  const u = new Assembly();
  u.crate(4.2, .55, 1.5, YELLOW, 0, .75, 0, .1);
  u.crate(CONTAINER.l - .4, .42, .55, YELLOW, 0, .62, -.95, .08);
  u.crate(CONTAINER.l - .4, .42, .55, YELLOW, 0, .62, .95, .08);
  for (const s of [-1, 1]) {
    u.crate(.55, .5, CONTAINER.w, YELLOW, s * (CONTAINER.l / 2 - .28), .55, 0, .08);
    for (const t of [-1, 1]) {
      u.crate(.5, .7, .5, 0x3a3f42, s * (CONTAINER.l / 2 - .28), .32, t * (CONTAINER.w / 2 - .25), .06);
      u.crate(.5, .8, .1, YELLOW, s * (CONTAINER.l / 2 - .3), -.1, t * (CONTAINER.w / 2 + .08), .03, t * .18);
    }
  }
  u.crate(3, 1.1, 1.8, 0xe0961a, 0, 1.55, 0, .14);
  u.cylinder(.62, .62, .5, 0x3c4245, -.9, 2.5, 0, Math.PI / 2, 0, 0, 20);
  u.cylinder(.62, .62, .5, 0x3c4245, .9, 2.5, 0, Math.PI / 2, 0, 0, 20);
  u.crate(2.6, .5, 1.1, YELLOW, 0, 2.2, 0, .08);
  for (const s of [-.45, .45]) u.crate(2.9, .9, .12, YELLOW, 0, 2.5, s, .03);
  G.grab = u.geometry(); return G;
}
export const BULBS = [[-2.5, 39.6, 6], [-20.5, 39.6, 6], [10, 41.8, 0], [24, 41.8, 0], [-2.5, 16.4, 8.4], [-20.5, 16.4, 8.4], [-12, 41.8, 0]];

let mats;
export function buildCrane() {
  const g = geometries();
  mats ??= { b: paintMat(), steelRope: new THREE.MeshStandardMaterial({ color: 0x22282b, roughness: .5, metalness: .7 }), pane: new THREE.MeshPhysicalMaterial({ color: 0x6fa8b4, roughness: .06, metalness: .2, transparent: true, opacity: .42, envMapIntensity: 1.6, depthWrite: false }), ray: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc27a).multiplyScalar(5) }) };
  const o = new THREE.Group(), M = (ge, parent, mat = mats.b) => {
    const m = new THREE.Mesh(ge, mat);
    m.castShadow = m.receiveShadow = mat === mats.b;
    parent.add(m);
    return m;
  };
  M(g.base, o);
  const cart = new THREE.Group();
  o.add(cart);
  M(g.cart, cart);
  const cabinGlass = M(new THREE.BoxGeometry(3.7, 3, 3.7), cart, mats.pane);
  cabinGlass.position.set(-5, CRANE.crossbeam - 2.65, 1.2);
  const grip = new THREE.Group();
  o.add(grip);
  M(g.grab, grip);
  const steelRopes = [];
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const k of [0, .22]) {
    const m = M(new THREE.CylinderGeometry(.045, .045, 1, 5), o, mats.steelRope);
    m.castShadow = true;
    steelRopes.push([m, s * 1.25 + k * s, t * .42]);
  }
  const ln = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 10, 8), mats.ray, BULBS.length),
    mm = new THREE.Matrix4();
  BULBS.forEach((l, i) => ln.setMatrixAt(i, mm.makeTranslation(...l)));
  o.add(ln);
  // x: trolley, y: spreader (level of the container roof), b: turn of the spreader
  o.setPose = (z, x, y, b = 0, swing = 0) => {
    o.position.z = z;
    cart.position.x = x;
    grip.position.set(x + swing, y, 0);
    grip.rotation.set(0, b, swing * .02);
    const yu = CRANE.crossbeam - .8, pa = y + 2.6, c = Math.cos(b), s = Math.sin(b);
    for (const [m, dx, dz] of steelRopes) {
      m.position.set(x + (dx + dx * c + dz * s) / 2 + swing / 2, (yu + pa) / 2, (dz + dz * c - dx * s) / 2);
      m.scale.y = yu - pa;
      const ax = (dx - dx * c - dz * s) - swing, az = dz - dz * c + dx * s;
      m.rotation.set(Math.atan2(az, yu - pa), 0, -Math.atan2(ax, yu - pa));
    }
  };
  o.grip = grip; return o;
}
