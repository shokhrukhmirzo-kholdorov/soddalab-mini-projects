// Small rings for the extra cities: each has one building the city is known by and low houses around it
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assemble, V, KIND } from './geo.js';

// antenna in red and white pieces: L = [heights], radius r gets thinner towards the top
const antenna = (Y, L, r, red, beginning = 0) => {
  const n = L.length - 1, R = (i) => r * (1 - .8 * i / n);
  for (let i = 0; i < n; i++) Y.lathe(0, 0, [[R(i), L[i]], [R(i + 1), L[i + 1]]], (i + beginning) % 2 ? 0xf0ece4 : red, 0, 8);
};
const D = {
  istanbul(Y) {   // Galata Tower and a mosque with four minarets
    const X = -.3, turned = (l, c) => Y.lathe(X, 0, l, c, 0, 24);
    turned([[.158, 0], [.15, .7], [.163, .71], [.163, .73], [.148, .735], [.148, .87], [.165, .88], [.165, .905], [.132, .91], [.132, .965], [.145, .975], [.145, .985]], 0xb39f84);
    turned([[.142, .985], [.01, 1.26]], 0x7b838b);
    Y.rod(V(X, 1.25, 0), V(X, 1.36, 0), .009, .002, 0xe0a93c, KIND.gold, 6);
    for (let i = 0; i < 14; i++) {   // floor with arched windows and a few openings in the body
      const a = i / 14 * Math.PI * 2, turn = a, q = (y, h, w, r) => Y.box(X + Math.sin(a) * r, y, Math.cos(a) * r, w, h, .012, 0x2b3138, 0, { turn });
      q(.755, .085, .034, .145);
      if (i % 2) q(.56, .035, .016, .15);
    }
    Y.box(.32, 0, 0, .5, .17, .44, 0xd8cfbc);
    Y.box(.32, .17, 0, .3, .07, .3, 0xd8cfbc);
    const g = (x, y, z, r, n = 2) => Y.globe(x, y, z, r, 0x7c8f9c, 0, .85, n);
    Y.lathe(.32, 0, [[.135, .23], [.135, .28]], 0xd8cfbc, 0, 20); g(.32, .275, 0, .137);
    for (const z of [-.13, .13]) g(.32, .18, z, .1);
    for (const x of [.13, .51]) for (const z of [-.15, 0, .15]) g(x, .165, z, .052, 1);
    for (const [x, z] of [[.06, .2], [.58, .2], [.06, -.2], [.58, -.2]]) {
      Y.lathe(x, z, [[.02, 0], [.015, .36], [.025, .37], [.025, .385], [.013, .39], [.012, .5], [.021, .51], [.021, .525], [.011, .53], [.011, .62]], 0xe4dccb, 0, 8);
      Y.lathe(x, z, [[.015, .62], [.001, .78]], 0x6f7f8c, 0, 8);
    }
  },
  berlin(Y) {   // television tower: ball at 200-232 m, red and white antenna on top
    Y.lathe(0, 0, [[.085, 0], [.052, .03], [.046, .1], [.028, .7], [.028, .765], [.038, .77], [.038, .785]], 0xcfcac0, 0, 16);
    Y.globe(0, .845, 0, .088, 0xb8c4cc, KIND.glass, 1, 2);
    Y.lathe(0, 0, [[.0895, .822], [.0905, .84]], 0xffe0a0, KIND.lamp, 24);
    Y.lathe(0, 0, [[.036, .925], [.032, .99], [.04, .995], [.04, 1.005], [.022, 1.01], [.02, 1.03]], 0x8c949a, 0, 12);
    antenna(Y, [1.03, 1.08, 1.13, 1.18, 1.23, 1.28, 1.33, 1.38, 1.42], .017, 0xd0402c);
  },
  london(Y) {   // clock tower: ribbed stone body, clock, belfry, roof in two steps
    const STONE = 0xc8a066, ROOF = 0x6a7074;
    Y.box(0, 0, 0, .18, .7, .18, 0xb58d56); Y.box(0, .7, 0, .215, .22, .215, STONE); Y.box(0, .915, 0, .235, .018, .235, 0xd8b878);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, spiral = new THREE.Matrix4().makeRotationY(a), m = spiral.clone().multiply(new THREE.Matrix4().makeTranslation(0, .81, .1085));
      for (let i = 0; i < 6; i++) {   // upright ribs
        const q = V((i - 2.5) * .035, 0, .092).applyMatrix4(spiral);
        Y.box(q.x, 0, q.z, .011, .7, .011, 0xd9b67c, 0, { turn: a });
      }
      for (const y of [.18, .36, .54]) { const q = V(0, 0, .091).applyMatrix4(spiral); Y.box(q.x, y, q.z, .18, .014, .014, 0xd9b67c, 0, { turn: a }); }
      for (let i = 0; i < 4; i++) { const q = V((i - 1.5) * .042, 0, .0935).applyMatrix4(spiral); Y.box(q.x, .94, q.z, .024, .05, .006, 0x2a2c30, 0, { turn: a }); }
      Y.add(new THREE.CircleGeometry(.093, 28), 0x1f3f74, 0, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -.0005)));
      Y.add(new THREE.CircleGeometry(.08, 28), 0xfff2d0, KIND.lamp, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, .002)));
      for (const [b, l] of [[.4, .048], [-1.9, .066]]) {
        const p = V(0, 0, .005), q = V(Math.sin(b) * l, Math.cos(b) * l, .005);
        Y.rod(p.applyMatrix4(m), q.applyMatrix4(m), .006, .003, 0x1c2026, 0, 4);
      }
    }
    Y.box(0, .93, 0, .19, .07, .19, STONE);
    Y.box(0, 1, 0, .215, .1, .215, ROOF, 0, { taper: .55 });
    Y.box(0, 1.1, 0, .1, .065, .1, 0xd8ad55); Y.box(0, 1.165, 0, .125, .2, .125, ROOF, 0, { taper: .05 });
    Y.rod(V(0, 1.35, 0), V(0, 1.42, 0), .006, .002, 0xe0a93c, KIND.gold, 5);
    Y.box(.36, 0, 0, .46, .2, .24, 0xc9a86c, KIND.window, { grid: .05 });
    for (let i = 0; i < 5; i++) for (const z of [-.115, .115]) Y.box(.17 + i * .1, 0, z, .018, .26, .018, 0xd9b67c);
  },
  newYork(Y) {   // stepped skyscraper: wide base, long body, mast and antenna on top
    for (const [y, h, w, d] of [[0, .07, .42, .27], [.07, .16, .33, .235], [.23, .12, .29, .205], [.35, .5, .235, .175], [.85, .1, .205, .15], [.95, .06, .175, .125]]) Y.box(0, y, 0, w, h, d, 0xbfb09a, KIND.window, { grid: .026 });
    for (const x of [-.045, .045]) for (const z of [-.0885, .0885]) Y.box(x, .35, z, .022, .5, .006, 0xd2c6b2);
    Y.lathe(0, 0, [[.05, 1.01], [.05, 1.04], [.036, 1.045], [.033, 1.15], [.038, 1.155], [.038, 1.175], [.026, 1.19], [.012, 1.225]], 0xc4c4be, 0, 12);
    Y.lathe(0, 0, [[.011, 1.22], [.009, 1.32], [.004, 1.33], [.002, 1.42]], 0x9aa2a8, 0, 8);
  },
  seoul(Y) {   // tower on a hill
    Y.lathe(0, 0, [[.5, 0], [.44, .07], [.34, .15], [.2, .23], [.08, .26], [0, .265]], 0x4f7a38, KIND.leaf, 28);
    const r = mulberry32(7);
    for (let i = 0; i < 30; i++) {   // forest on the slope
      const a = i * 2.4, q = .12 + .32 * Math.sqrt((i + 1) / 30);
      Y.globe(Math.cos(a) * q, .245 - q * .45 + r() * .01, Math.sin(a) * q, .045 + r() * .02, i % 3 ? 0x446e30 : 0x5d8a3e, KIND.leaf, .9);
    }
    Y.lathe(0, 0, [[.11, .2], [.11, .3], [0, .305]], 0xb9c0bc, 0, 20);
    Y.lathe(0, 0, [[.034, .29], [.034, .4], [.05, .405], [.05, .415], [.032, .42], [.03, .73]], 0xeceae4, 0, 14);
    // drum: dark gray with white bands, stepped at the top
    Y.lathe(0, 0, [[.03, .725], [.075, .765], [.078, .78]], 0x767d83, 0, 20);
    for (const y of [.78, .812, .844]) {
      Y.lathe(0, 0, [[.076, y], [.076, y + .02]], 0x4a555e, KIND.lamp, 20);
      Y.lathe(0, 0, [[.08, y + .02], [.08, y + .032]], 0xd6d8d8, 0, 20);
    }
    Y.lathe(0, 0, [[.08, .876], [.06, .88], [.06, .905], [.044, .91], [.044, .935], [.022, .94]], 0xb4babd, 0, 16);
    antenna(Y, [.94, 1.04, 1.1, 1.17, 1.23, 1.3, 1.44], .02, 0xb23a4c);
  },
  singapore(Y) {   // ship on three towers: its left end is a long cantilever
    for (const x of [-.27, .06, .39]) {
      Y.box(x, 0, .035, .22, .72, .085, 0x9fb0b8, KIND.glass, { grid: .034, taper: .92 });
      Y.box(x, 0, -.05, .215, .72, .08, 0x8c9da6, KIND.glass, { grid: .034, taper: .94 });
    }
    Y.slab([[-.6, .062], [-.55, .038], [-.44, .015], [-.32, 0], [.47, 0], [.52, .02], [.54, .062]], .17, 0xb4b8b8, 0, new THREE.Matrix4().makeTranslation(0, .715, -.005));
    Y.box(-.02, .777, -.045, .84, .014, .05, 0x4f8a44, KIND.leaf); Y.box(-.02, .777, .05, .7, .008, .035, 0x3fa0bc, KIND.water);
    for (const x of [-.3, .39]) Y.box(x, .777, 0, .07, .035, .07, 0xe4e4de);
  },
};
export function buildSmall(id) {
  const Y = new Assemble(), r = mulberry32(id.length * 97 + id.charCodeAt(0));
  Y.lathe(0, 0, [[.86, -.03], [.86, 0], [0, 0]], 0x6f8060, KIND.leaf, 48);
  Y.blank(.15); D[id](Y);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * 6.283 + r() * .2, q = .6 + r() * .12, h = .07 + r() * .16;
    Y.blank(.3 + r() * .5);
    Y.box(Math.cos(a) * q, 0, Math.sin(a) * q, .11, h, .1, [0xc9b498, 0xa8a49c, 0xd8c8ac, 0x8f9aa4][i % 4], KIND.window, { turn: -a, grid: .034 });
  }
  return Y.ready();
}
