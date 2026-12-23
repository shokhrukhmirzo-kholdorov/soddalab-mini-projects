// House: frame, slate roof, glass walls. The front wall and the side frames are separate: they become transparent
import * as THREE from 'three';
import { HOUSE, V3, onRoof, PANEL } from './size.js';
import { M, KIND, Builder, sharedMaterial, paneMat, MOON } from './materials.js';
import { buildFurniture } from './furniture.js';

const OIL = 0x8d7860, ASH = 0x6f6a64, METAL = 0x9a9da1, BLACK = 0x3b3e44;

export function buildHouse({ lite }) {
  const G = new THREE.Group(), A = new Builder(), D = new Builder(), { x: X, z: Z, wall: H, ridge: C, floor: P, slanted: q } = HOUSE;
  const yX = { t: KIND.oilX, r: .7 }, yY = { t: KIND.oilY, r: .72 }, al = { r: .38, m: .85 };
  // foundation, floor, front porch and steps
  A.box(2.44, .07, 1.52, ASH, { ...yX, p: [0, .005, .02], f: .012 }).box(2.36, .03, 1.44, 0xa9845c, { ...yX, r: .5, p: [0, P - .015, 0] });
  for (let i = 0; i < 4; i++) A.box(2.4, .022, .052, OIL, { ...yX, p: [0, .052, .752 + i * .056] });
  A.box(.62, .03, .12, OIL, { ...yX, p: [.1, .015, .99] });
  // corner posts, beams
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(.055, H, .055, OIL, { ...yY, p: [sx * (X - .005), H / 2 + .02, sz * (Z - .005)] });
  for (const sz of [-1, 1]) A.box(2.36, .06, .06, OIL, { ...yX, p: [0, H - .015, sz * (Z - .005)] });
  // back wall: wooden boards on the inside
  A.box(2.28, H, .03, 0x9b8a72, { ...yY, p: [0, H / 2 + .03, -Z + .012] }); for (let i = 0; i < 19; i++) A.box(.006, H - .06, .006, 0x54483a, { ...yY, p: [-1.08 + i * .12, H / 2 + .03, -Z + .03] });
  // slopes of the side walls
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const L = Math.hypot(Z, C - H); A.box(.05, .05, L + .03, OIL, { ...yX, p: [sx * (X - .005), (H + C) / 2 - .02, sz * Z / 2], a: [sz * q, 0, 0] }); }
  // roof: two slopes, edge trim, ridge, gutter
  const L = (Z + HOUSE.edge) / Math.cos(q) + .03, TM = { t: KIND.roof, r: .72, m: .1 };
  for (const s of [1, -1]) {
    const c = onRoof(0, L / 2, -.018), e = onRoof(0, L, -.022); A.box(2.5, .036, L, 0x50545c, { ...TM, p: [0, c.y, s * c.z], a: [s * q, 0, 0], f: .004 });
    for (const sx of [-1, 1]) A.box(.034, .066, L + .02, METAL, { ...al, p: [sx * 1.262, c.y - .004, s * c.z], a: [s * q, 0, 0] });
    A.box(2.55, .05, .04, METAL, { ...al, p: [0, e.y - .012, s * (e.z + .012)] });
  }
  A.box(2.53, .03, .085, METAL, { ...al, p: [0, C + .046, 0], f: .012 });
  // rails and clamps of the panels
  for (let k = 0; k < 2; k++) for (const f of [.24, .76]) {
    const s = .035 + k * (PANEL.tallness + PANEL.spacing) + f * PANEL.tallness, p = onRoof(0, s, .02); A.box(2.37, .02, .026, 0x9a9ea4, { r: .75, m: .5, p: p.toArray(), a: [q, 0, 0] });
    for (let i = 0; i <= 8; i++) { const c = onRoof((i - 4) * (PANEL.breadth + PANEL.spacing), s, .03); A.box(.022, .026, .036, 0x8c9096, { ...al, p: c.toArray(), a: [q, 0, 0] }); }
  }
  // floor of the upper story (the wires pass along its front edge)
  A.box(2.24, .035, .98, 0x93765a, { ...yX, p: [0, .6, -.19] }).box(2.24, .05, .02, METAL, { ...al, p: [0, .598, .305] }).box(.03, .5, .9, 0x8a7a66, { ...yY, p: [.28, .33, -.22] });
  for (const x of [.28]) A.box(.03, .4, .8, 0x8a7a66, { ...yY, p: [x, .8, -.28] });

  for (const sx of [-1, 1]) A.box(.045, .05, 1.36, OIL, { t: KIND.plain, r: .7, p: [sx * (X - .03), .598, 0] });

  // the part that becomes transparent: front frames, boards, door, side frames
  for (const x of [-.78, -.4, -.02, .36]) D.box(.034, H - .06, .04, OIL, { ...yY, p: [x, H / 2 + .03, Z - .008] });
  D.box(1.56, .035, .036, OIL, { ...yX, p: [-.4, .6, Z - .008] }).box(2.24, .07, .036, OIL, { ...yX, p: [0, P + .035, Z - .008] });
  for (let i = 0; i < 13; i++) D.box(.05, H - .08, .026, i % 3 ? 0x8f7455 : 0x7d6346, { ...yY, p: [.405 + i * .0575, H / 2 + .035, Z - .006] });
  D.box(.2, .44, .016, 0x4f5a63, { r: .3, m: .3, p: [.75, .33, Z + .012] }).box(.17, .4, .012, 0xffc37a, { e: .55, r: .4, p: [.75, .33, Z + .018] }).box(.008, .4, .016, BLACK, { p: [.75, .33, Z + .022] }).box(.17, .008, .016, BLACK, { p: [.75, .36, Z + .022] });
  for (const sx of [-1, 1]) {
    const x = sx * (X - .006); for (const z of [-.24, .22]) D.box(.036, C - Math.abs(z) * Math.tan(q) - .09, .032, OIL, { ...yY, p: [x, (C - Math.abs(z) * Math.tan(q) - .09) / 2 + .05, z] });
    D.box(.036, .035, 1.34, OIL, { t: KIND.plain, p: [x, .6, 0] }).box(.036, .07, 1.34, OIL, { t: KIND.plain, p: [x, P + .035, 0] }).box(.036, .035, 1.34, OIL, { t: KIND.plain, p: [x, H - .03, 0] });
  }
  // glass: front and both sides
  const moon = new Builder(), S = new THREE.Shape([[-Z, P], [Z, P], [Z, H], [0, C - .02], [-Z, H]].map((a) => new THREE.Vector2(...a))), side = new THREE.ShapeGeometry(S);
  moon.add(new THREE.PlaneGeometry(1.56, H - P), 0xffffff, { p: [-.4, (H + P) / 2, Z - .012] }); for (const sx of [-1, 1]) moon.add(side, 0xffffff, { p: [sx * (X - .012), 0, 0], a: [0, -sx * Math.PI / 2, 0] });
  const base = A.mesh(), mat = sharedMaterial({ transparent: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), wall = D.mesh(mat), pane = new THREE.Mesh(moon.geo(), paneMat(1, true)); pane.renderOrder = 3; wall.renderOrder = 2;
  const innermost = buildFurniture({ lite }); G.add(base, wall, pane, innermost.group);
  return { group: G, bulbs: innermost.bulbs, opening(k) { MOON.uOpen.value = k; mat.opacity = 1 - k; wall.visible = k < .995; mat.depthWrite = k < .4; wall.castShadow = k < .6; } };
}
export const columnX = (k) => (k - 3.5) * (PANEL.breadth + PANEL.spacing);
export { V3 };
