// Sorting warehouse: a tiled portal, shelves inside, a conveyor belt and lamps
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { place, box, box01, cylinder, thick, arch, flatShape, archedWall, archTrim } from './assembly.js';
import { dome, shelf } from './buildings.js';

export const WAREHOUSE = { x: -1.8, z: -.75 };
const MOVE = { x0: -.235, z0: -.86, y0: .3, x1: -.2, z1: -.06, y1: .105 };   // conveyor belt (in the inner coordinates of the warehouse)

export function buildWarehouse(Y) {
  const W = .98, H = .92, D = .92, d = .11, aw = .56, ah = .66, upright = .33, r = mulberry32(41);
  Y.building(WAREHOUSE.x, WAREHOUSE.z, 0, WAREHOUSE.z);
  Y.add(archedWall(W, H, d, aw, ah, upright), 'stone', 0xcfa268, place(0, 0, -d));
  const q = .045, a = arch(aw + .05, ah + .045, upright), w = W - .1, h = H - .05;
  Y.add(thick([[-w / 2, 0], ...a, [w / 2, 0], [w / 2, h], [-w / 2, h]], .01), 'mosaic', 0xffffff, null, { uv: [1 / .1, 1 / .1] });
  for (const s of [-1, 1]) { Y.add(box(.014, h, .018), 'stone', 0xe0bb84, place(s * (w / 2 - q), 0, .009)); Y.add(box(.02, h + .02, .02), 'stone', 0xd8b27c, place(s * (w / 2 + .008), 0, .006)); }
  Y.add(box(w - q * 2, .014, .018), 'stone', 0xe0bb84, place(0, h - q, .009));
  Y.add(archTrim(aw, ah, upright, .026, .022), 'stone', 0xd8b27c);
  Y.add(box(W + .04, .035, d + .05), 'stone', 0xd8b27c, place(0, H, -d / 2));
  Y.add(box(W * .97, .05, d + .02), 'mosaic', 0xffffff, place(0, H + .035, -d / 2), { uv: [16, 16] });
  Y.add(box(W + .02, .018, d + .036), 'corrugation', 0xffffff, place(0, H + .085, -d / 2), { uv: [1, 1 / .018] });
  // inside: floor, walls, ceiling
  const inside = 0x6d5138;
  Y.add(box(.02, .74, D - d), 'stone', 0xb98a55, place(-W / 2 + .01, 0, -d - (D - d) / 2));
  Y.add(box(.02, .74, D - d), 'stone', 0xb98a55, place(W / 2 - .01, 0, -d - (D - d) / 2));
  Y.add(box(W, .74, .02), 'stone', inside, place(0, 0, -D));
  Y.add(box(W, .03, D - d + .02), 'stone', 0xc99b62, place(0, .74, -d - (D - d) / 2));
  for (const s of [-1, 1]) Y.add(box(.02, .04, D - d), 'corrugation', 0xffffff, place(s * (W / 2 - .01), .77, -d - (D - d) / 2), { uv: [1, 40] });
  dome(Y, .12, .77, -.55, .15, { drum: .35, part: 26 });
  for (let i = 0; i < 4; i++) Y.add(box(W - .04, .022, .02), 'metal', 0x54483c, place(0, .7, -.22 - i * .19));
  for (const [x, z] of [[-.12, -.26], [.13, -.38], [-.06, -.62]]) {
    Y.add(box(.17, .012, .022), 'ray', 0xffe2b8, place(x, .615, z), { k: 5 });
    Y.add(box(.18, .008, .03), 'metal', 0x8a8378, place(x, .627, z));
    for (const s of [-1, 1]) Y.add(cylinder(.0015, .0015, .07, 4), 'metal', 0x555, place(x + s * .07, .632, z));
  }
  // shelves
  for (let k = 0; k < 4; k++) {
    Y.add(box(W * .94, .01, .1), 'metal', 0x6b5a48, place(0, .1 + k * .155, -D + .075));
    for (let i = 0; i < 8; i++) if (r() < .85) { const s = .055 + r() * .035; Y.add(box01(s * 1.2, s, .07), 'cardboard', 0xffffff, place(-.41 + i * .115 + (r() - .5) * .02, .11 + k * .155, -D + .07, (r() - .5) * .2)); }
    Y.add(box(.09, .01, .56), 'metal', 0x6b5a48, place(W / 2 - .075, .1 + k * .155, -.52));
    for (let i = 0; i < 5; i++) if (r() < .85) { const s = .05 + r() * .03; Y.add(box01(s, s, s * 1.1), 'cardboard', 0xffffff, place(W / 2 - .075, .11 + k * .155, -.3 - i * .11, (r() - .5) * .2)); }
  }
  for (const x of [-.44, -.15, .15, .44]) Y.add(box(.012, .7, .012), 'metal', 0x6b5a48, place(x, 0, -D + .125));
  for (const z of [-.25, -.52, -.79]) Y.add(box(.012, .62, .012), 'metal', 0x6b5a48, place(W / 2 - .12, 0, z));
  belt(Y);
  // side wings
  wing(Y, WAREHOUSE.x - .81, WAREHOUSE.z - .03, .62, .52, .5, true);
  wing(Y, WAREHOUSE.x + .72, WAREHOUSE.z - .06, .44, .46, .46, false);
  // yellow barriers
  Y.building(WAREHOUSE.x, WAREHOUSE.z);
  for (const [x, z] of [[-.4, .09], [-.35, .15], [-.3, .21]]) { Y.add(cylinder(.013, .013, .1, 12), 'paint', 0xe0a010, place(x, 0, z)); Y.add(new THREE.SphereGeometry(.013, 12, 6, 0, 6.3, 0, 1.57), 'paint', 0xe0a010, place(x, .1, z)); Y.add(cylinder(.0135, .0135, .012, 12), 'paint', 0x2a2018, place(x, .07, z)); }
}

// a wing with a small gate. opened: the door the cart goes in through
function wing(Y, x, z, w, h, d, opened) {
  Y.building(x, z, 0, WAREHOUSE.z);
  const q = .03, aw = .27, ah = .36, upright = .2;
  Y.add(archedWall(w, h, q, aw, ah, upright), 'stone', 0xc99b62, place(0, 0, -q));
  Y.add(archTrim(aw, ah, upright, .018, .014), 'stone', 0xe0bb84);
  const a = arch(aw + .05, ah + .04, upright); Y.add(thick([[-aw / 2 - .07, 0], ...a, [aw / 2 + .07, 0], [aw / 2 + .07, h - .06], [-aw / 2 - .07, h - .06]], .005), 'mosaic', 0xffffff, null, { uv: [12, 12] });
  for (const s of [-1, 1]) Y.add(box(q, h, d - q), 'stone', 0xb98a55, place(s * (w - q) / 2, 0, -q - (d - q) / 2));
  Y.add(box(w, h, q), 'stone', 0x5b4330, place(0, 0, -d));
  Y.add(box(w, .02, d), 'stone', 0xc99b62, place(0, h, -d / 2));
  Y.add(box(w + .02, .04, .03), 'stone', 0xd8b27c, place(0, h + .01, -.01)); Y.add(box(w + .02, .01, .03), 'corrugation', 0xffffff, place(0, h + .05, -.01), { uv: [1, 100] });
  Y.add(flatShape(arch(aw, ah, upright)), 'stone', 0x2a190d, place(0, 0, -d + .02));
  if (!opened) for (let i = 0; i < 5; i++) Y.add(box01(.085, .07, .08), 'cardboard', 0xffffff, place((i % 2 - .5) * .1 + (i > 3 ? .04 : 0), Math.floor(i / 2) * .071, -.12 + (i % 2) * .01, i * .13));
}

function belt(Y) {
  const { x0, y0, z0, x1, y1, z1 } = MOVE, L = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y0 - y1, z1 - z0), o = place((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 1, a);
  const qo = (g, t, c, m) => Y.add(g, t, c, o.clone().multiply(m));
  qo(box(.1, .008, L), 'metal', 0x3a3532, place(0, -.006, 0));
  for (const s of [-1, 1]) qo(box(.012, .028, L), 'metal', 0x9a9186, place(s * .056, -.014, 0));
  for (let i = 0; i < 20; i++) qo(new THREE.CylinderGeometry(.007, .007, .1, 8).rotateZ(Math.PI / 2), 'metal', 0x77706a, place(0, .001, (i + .5) / 20 * L - L / 2));
  for (const t of [.12, .5, .9]) { const y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t, x = x0 + (x1 - x0) * t; for (const s of [-1, 1]) Y.add(box(.009, y - .014, .009), 'metal', 0x5a534c, place(x + s * .05, 0, z)); }
}
// boxes moving along the belt: k 0..1
export function beltPoint(k, out) {
  out.set(WAREHOUSE.x + MOVE.x0 + (MOVE.x1 - MOVE.x0) * k, MOVE.y0 + (MOVE.y1 - MOVE.y0) * k + .007, WAREHOUSE.z + MOVE.z0 + (MOVE.z1 - MOVE.z0) * k);
  return Math.atan2(MOVE.y0 - MOVE.y1, MOVE.z1 - MOVE.z0);
}
