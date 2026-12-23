// Furniture of the new room. Every group stands up on its own, as in a pop-up book
import * as THREE from 'three';
import { Assembly, cushion, rotary, curveProfile, surface, place } from './geo.js';
import { GROUP as G, PLACE as J } from './size.js';
import { addTree, addTwig } from './tree.js';

const CLOTH = 0xa49280, CLOTH2 = 0xb2a28e, LINEN = 0xcdbda2;

function sofa(Y) {
  const { z0, z1 } = J.sofa, d = z1 - z0, zc = (z0 + z1) / 2, q = (g, group, m, color = CLOTH) => Y.add(g, { kind: 6, group, color, m });
  const piece = (group, x, w) => {
    q(cushion(w - .012, .20, d - .06, .05, .004, 12), group, place(x, .15, zc - .02));
    q(cushion(w - .016, .25, d - .26, .070, .026, 16), group, place(x, .355, zc + .11), CLOTH2);
    q(cushion(w - .02, .50, .30, .085, .03, 16), group, place(x, .545, z0 + .19, -.1), CLOTH);
  };
  piece(G.sofaMiddle, 0, 1.43); piece(G.sofaLeft, -1.215, 1.0); piece(G.sofaRight, 1.215, 1.0);
  for (const [g, s] of [[G.sofaLeft, -1], [G.sofaRight, 1]]) q(cushion(.42, .55, d, .115, .02, 18), g, place(s * 1.93, .315, zc));
  const lying = (group, x, w, h, rz, color, dz = 0) => Y.add(cushion(w, h, .10, .045, .075, 16), { kind: 6, group, color, m: place(x, .70, z0 + .47 + dz, -.30, x > 0 ? -.12 : .12, rz) });
  lying(G.sofaLeft, -1.18, .56, .44, .05, LINEN); lying(G.sofaRight, 1.16, .56, .44, -.05, LINEN); lying(G.sofaRight, 1.56, .42, .36, .16, 0x9a8a76, -.05);
}

function table(Y) {
  const { x, z, r, h } = J.table, g = G.table, oil = (geo, m, color = 0xa58662) => Y.add(geo, { kind: 5, group: g, color, ex: 0, m });
  oil(rotary([[0, h], [r - .03, h], [r - .008, h - .008], [r, h - .028], [r - .006, h - .055], [r - .03, h - .066], [0, h - .066]], 72), place(x, 0, z), 0xb39674);
  const b = rotary([[r * .62, h - .06], [r * .62, 0]], 96, 40, .035); Y.add(b, { kind: 5, group: g, color: 0xa38461, ex: 1, m: place(x, 0, z) });
  const ash = (profile, xx, zz, color) => Y.add(rotary(curveProfile(profile, 30), 40), { kind: 9, group: g, color, ex: 1, m: place(x + xx, h, z + zz) });
  ash([[0, .003], [.075, .003], [.125, .05], [.142, .105], [.12, .165], [.06, .205], [.042, .225], [.046, .255], [.056, .268], [.046, .262], [.034, .235]], -.13, -.08, 0xc3b19a);
  ash([[0, .003], [.07, .003], [.112, .045], [.122, .085], [.10, .135], [.05, .165], [.032, .182], [.04, .205], [.032, .2], [.024, .18]], .17, .06, 0xa08d79);
  addTwig(Y, g, x - .13, h + .23, z - .08);
}

function lamps(Y) {
  for (const [g, j, color] of [[G.lampRight, J.lampRight, 0xa88866], [G.lampLeft, J.lampLeft, 0xa88866]]) {
    Y.add(rotary([[0, j.h], [j.r - .012, j.h], [j.r, j.h - .012], [j.r, .01], [j.r - .02, 0]], 144, 22, .13), { kind: 5, group: g, color, ex: 1, m: place(j.x, 0, j.z) });
    const y = j.h, paper = (profile, k) => Y.add(rotary(curveProfile(profile, 26), 56), { kind: 8, group: g, color: 0xffb968, ex: 0, m: place(j.x, y, j.z), uvK: [k, 1] });
    paper([[.075, .004], [.095, .03], [.098, .09], [.082, .15], [.075, .20]], 14);
    paper([[.02, .176], [.20, .178], [.345, .19], [.36, .212], [.33, .262], [.24, .322], [.12, .356], [.0, .365]], 34);
    Y.add(rotary([[.09, .012], [.115, .010], [.118, 0]], 40), { kind: 5, group: g, color: 0x6b4023, ex: 0, m: place(j.x, y, j.z) });
  }
}

function chandelier(Y) {
  const { x, y, z, r } = J.chandelier, g = G.chandelier, H = .29, profile = [];
  for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + Math.PI * i / 40, s = Math.cos(a), k = 1 + .010 * Math.sin(i * Math.PI); profile.push([.13 + (r - .13) * Math.abs(s) ** .82 * k, Math.sin(a) * H]); }
  const geo = rotary(profile, 176), P = geo.attributes.position, uv = geo.attributes.uv;   // the paper is slightly stretched between the ribs
  for (let i = 0; i < P.count; i++) { const k = 1 - .010 * Math.abs(Math.cos(uv.getX(i) * 44 * Math.PI)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  geo.computeVertexNormals(); Y.add(geo, { kind: 8, group: g, color: 0xffb762, ex: 1, m: place(x, y, z), uvK: [44, 1] });
  Y.add(new THREE.CylinderGeometry(.135, .135, .02, 32), { kind: 5, group: g, color: 0x7d4c28, m: place(x, y + H, z) }); Y.add(new THREE.CylinderGeometry(.007, .007, 4.4 - y - H, 8), { kind: 10, group: g, color: 0x2a2320, m: place(x, (4.4 + y + H) / 2, z) });
}

export function furnishings(Q) {
  const Y = new Assembly(); sofa(Y); table(Y); lamps(Y); chandelier(Y);
  { // rug: woven felt with rounded edges
    const { x, z, w, d } = J.carpet; Y.add(cushion(w, .036, d, .017, 0, 40), { kind: 7, group: G.carpet, color: 0xc4b08e, m: place(x, .017, z) }); }
  { // pouf: a woven basket
    const { x, z, r, h } = J.pouf; Y.add(rotary(curveProfile([[0, h + .012], [r * .5, h + .01], [r * .84, h - .015], [r * .97, h - .08], [r, h * .5], [r * .97, .07], [r * .88, .012], [r * .8, 0]], 40), 96), { kind: 12, group: G.pouf, color: 0xc99c66, m: place(x, 0, z) }); }
  addTree(Y, Q); return Y.finish();
}
export { surface };
