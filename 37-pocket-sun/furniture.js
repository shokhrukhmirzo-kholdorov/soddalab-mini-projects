// Inside the house: living room, kitchen, upper floor and the inverter with gold rings
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { V3, HOUSE, INVERTER } from './size.js';
import { M, KIND, Builder, paneMat } from './materials.js';
import { leafTuft } from './plant.js';

export function buildFurniture() {
  const G = new THREE.Group(), A = new Builder(), B = new Builder(), P = HOUSE.floor, L = .618, r = mulberry32(31), bulbs = [];
  const cloth = (color) => [color, { t: KIND.cloth, r: .95 }], yX = { t: KIND.oilX, r: .55 };
  const bulb = (x, y, z, o, foot) => { A.cylinder(o * .62, o, o * 1.15, 0xffd9a0, { e: 2.1, r: .9, p: [x, y, z], n: 24 }).cylinder(.006, .006, foot, 0x4a4037, { m: .6, r: .4, p: [x, y - o * .5 - foot / 2, z], n: 8 }); bulbs.push(V3(x, y - .02, z + .05)); };
  const flowerpot = (x, y, z, o, upright = 1, color = 0x7c7f80) => {
    A.lathe([[0, 0], [o * .72, 0], [o * .95, o * 1.3], [o * .86, o * 1.3], [o * .82, o * 1.1], [0, o * 1.1]], color, { r: .8, p: [x, y, z], n: 20 });
    for (let i = 0; i < 15; i++) { const a = r() * 6.28, k = .25 + r() * .75; B.add(leafTuft(i + 1, 5), new THREE.Color().setHSL(.27 + r() * .06, .55, .16 + r() * .14), { t: KIND.leaf, r: .6, p: [x + Math.cos(a) * o * k * .8, y + o * 1.25 + r() * o * 1.5 * upright, z + Math.sin(a) * o * k * .8], a: [r() * .7 - .35, a, r() * .7 - .35], s: o * (1.0 + r() * .5) }); }
  };
  // --- lower floor: carpet, corner sofa, coffee table
  A.box(.98, .008, .5, ...((c) => [c[0], { ...c[1], p: [-.46, P + .004, .28] }])(cloth(0x9d968b))); A.box(.9, .004, .43, ...((c) => [c[0], { ...c[1], p: [-.46, P + .01, .28] }])(cloth(0xb9b2a5)));
  const dv = (w, h, d, x, y, z, color = 0xd9d2c4, a = 0) => { const [c, o] = cloth(color); A.box(w, h, d, c, { ...o, p: [x, P + y, z], a: [0, 0, a], f: .02 }); };
  dv(.62, .075, .25, -.55, .06, .02); dv(.62, .15, .07, -.55, .13, -.085); dv(.25, .075, .3, -.8, .06, .18); dv(.06, .115, .5, -.905, .085, .12); dv(.06, .115, .25, -.235, .085, .02);
  dv(.19, .04, .2, -.6, .115, .04, 0xe6dfd1); dv(.19, .04, .2, -.38, .115, .04, 0xe6dfd1); dv(.11, .1, .035, -.7, .17, -.03, 0xc8a878, .15); dv(.1, .095, .035, -.42, .17, -.03, 0x7f8f7a, -.12); dv(.1, .09, .035, -.32, .165, -.025, 0xe9e4da, .1);
  A.cylinder(.125, .125, .016, 0xb98b58, { ...yX, p: [-.36, P + .115, .4], n: 32 }); for (let i = 0; i < 3; i++) A.cylinder(.008, .006, .11, 0x8a6238, { t: KIND.oilY, p: [-.36 + Math.cos(i * 2.1) * .075, P + .055, .4 + Math.sin(i * 2.1) * .075], n: 8 });
  A.cylinder(.03, .022, .02, 0xe7e2d8, { p: [-.38, P + .134, .39], n: 16 }).box(.06, .01, .045, 0x55708a, { p: [-.31, P + .128, .42] });
  bulb(-1.0, .43, .34, .062, .27); for (let i = 0; i < 3; i++) A.cylinder(.006, .006, .3, 0xa87a48, { p: [-1.0 + Math.cos(i * 2.1) * .045, P + .14, .34 + Math.sin(i * 2.1) * .045], a: [Math.sin(i * 2.1) * -.28, 0, Math.cos(i * 2.1) * .28], n: 8 });
  flowerpot(-1.0, P, .54, .06, 2); flowerpot(-1.0, P, -.4, .06, 2.4, 0x5b5f63); flowerpot(.17, P, .1, .05, 2); flowerpot(.98, P, .5, .07, 2.2);
  // dining table, chairs, hanging lamp
  A.box(.44, .018, .22, 0xb07f4c, { ...yX, p: [-.08, P + .2, -.36] }); for (const [x, z] of [[-.27, -.44], [.11, -.44], [-.27, -.28], [.11, -.28]]) A.box(.016, .2, .016, 0x8f6539, { p: [x, P + .1, z] });
  for (const x of [-.2, -.08, .04]) for (const s of [-1, 1]) { const z = -.36 + s * .15; A.box(.075, .012, .075, 0xa87848, { ...yX, p: [x, P + .12, z] }).box(.075, .1, .01, 0xa87848, { ...yX, p: [x, P + .19, z + s * .035] }); for (const a of [-1, 1]) for (const b of [-1, 1]) A.box(.008, .12, .008, 0x7c5631, { p: [x + a * .03, P + .06, z + b * .03] }); }
  A.lathe([[.004, .05], [.03, .045], [.06, 0], [.054, 0], [.026, .038], [0, .04]], 0xffcf90, { e: 1.7, r: .5, p: [-.08, .42, -.36] }).cylinder(.0025, .0025, .12, 0x222222, { p: [-.08, .53, -.36], n: 6 }); bulbs.push(V3(-.08, .4, -.3));
  // small window and picture on the wall
  A.box(.24, .17, .012, 0x4a4038, { p: [-.62, .4, -.655] }).box(.21, .14, .012, 0x9fc4e6, { e: .5, p: [-.62, .4, -.65] }).box(.13, .17, .01, 0xe8e0d0, { p: [-.33, .42, -.655] }).box(.09, .12, .01, 0xc98a4a, { p: [-.33, .42, -.651] });
  // --- kitchen: on the right
  A.box(.72, .2, .2, 0xe3ddd1, { r: .5, p: [.75, P + .1, -.55] }).box(.74, .016, .22, 0x55504a, { r: .3, p: [.75, P + .208, -.55] }).box(.72, .11, .11, 0xd9d2c5, { r: .5, p: [.75, .5, -.6] });
  for (let i = 0; i < 4; i++) A.box(.004, .18, .006, 0x8d8578, { p: [.48 + i * .18, P + .1, -.447] }); A.box(.68, .006, .02, 0xffd9a0, { e: 2, p: [.75, .44, -.56] }); bulbs.push(V3(.8, .38, -.4)); A.cylinder(.02, .016, .03, 0xcc7a45, { p: [.95, P + .23, -.53], n: 14 }).cylinder(.016, .02, .05, 0xdcd8cc, { p: [.6, P + .24, -.55], n: 14 });
  // --- upper floor
  A.box(.5, .05, .34, 0x9c7448, { ...yX, p: [.72, L + .03, -.2] }); { const o = { t: KIND.cloth, r: .95, f: .018 }; A.box(.47, .05, .32, 0xece6da, { ...o, p: [.72, L + .075, -.2] }).box(.3, .03, .33, 0xc9b79a, { ...o, p: [.62, L + .098, -.2] }).box(.09, .04, .13, 0xffffff, { ...o, p: [.9, L + .112, -.12] }).box(.09, .04, .13, 0xffffff, { ...o, p: [.9, L + .112, -.28] }); }
  A.box(.02, .16, .36, 0x9c7448, { t: KIND.oilY, p: [.975, L + .08, -.2] }).box(.09, .09, .09, 0x9c7448, { ...yX, p: [1.03, L + .045, .08] }); bulb(1.03, L + .165, .08, .04, .06);
  A.box(.52, .06, .13, 0xa57d50, { ...yX, p: [-.32, L + .03, -.1] }); for (let i = 0; i < 9; i++) A.box(.014 + r() * .01, .06 + r() * .03, .06, [0x9a4b3a, 0x44617c, 0xd8b26a, 0x5f7a5c, 0xe5ddcd][i % 5], { p: [-.5 + i * .026, L + .098, -.1] });
  bulb(-.7, L + .16, .02, .045, .07); A.box(.12, .05, .12, 0x8a6238, { ...yX, p: [-.7, L + .025, .02] }); flowerpot(-.98, L, .05, .06, 1.6); flowerpot(-.1, L, .0, .038, 1.7); flowerpot(.12, L, .12, .04, 1.4);
  A.box(.7, .014, .1, 0xa57d50, { ...yX, p: [-.4, L + .27, -.6] }); for (let i = 0; i < 5; i++) A.cylinder(.016 + r() * .01, .014, .04 + r() * .03, [0xc4754c, 0xe2dccf, 0x6f8894][i % 3], { p: [-.66 + i * .13, L + .3, -.6], n: 14 });

  // --- inverter: glass cylinder, metal lid, gold rings
  const I = INVERTER, al = { m: .9, r: .28 }; A.cylinder(.158, .165, .035, 0xc9ccd1, { ...al, p: [I.x, I.y + .018, I.z], n: 48 }).cylinder(.158, .158, .035, 0xc9ccd1, { ...al, p: [I.x, I.y + .4, I.z], n: 48 }).cylinder(.12, .15, .014, 0xaeb2b8, { ...al, p: [I.x, I.y + .424, I.z], n: 48 }).cylinder(.013, .013, .36, 0xff9a20, { e: 6.4, p: [I.x, I.y + .21, I.z], n: 14 });
  for (let i = 0; i < 6; i++) { const y = I.y + .072 + i * .055; A.add(new THREE.TorusGeometry(.105, .011, 10, 48), 0xff9012, { e: 6.9, p: [I.x, y, I.z], a: [Math.PI / 2, 0, 0] }); for (let k = 0; k < 3; k++) A.box(.1, .005, .008, 0xff9012, { e: 5.7, p: [I.x + Math.cos(k * 2.09) * .05, y, I.z - Math.sin(k * 2.09) * .05], a: [0, k * 2.09, 0] }); }
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; A.cylinder(.006, .006, .37, 0xb9bdc3, { ...al, p: [I.x + Math.cos(a) * .15, I.y + .21, I.z + Math.sin(a) * .15], n: 8 }); }
  A.box(.07, .045, .012, 0x23282e, { r: .35, p: [I.x, I.y + .4, I.z + .157] }).box(.045, .02, .012, 0x7dffb0, { e: 1.4, p: [I.x, I.y + .403, I.z + .159] });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.146, .146, .35, 48, 1, true), paneMat(.9)); sh.position.set(I.x, I.y + .21, I.z); sh.renderOrder = 2;
  const o = A.mesh(); o.castShadow = false; const b = B.mesh(M.leaf); b.castShadow = false; G.add(o, b, sh); return { group: G, bulbs };
}
