// Dubai: Burj Khalifa (828 m, stepped Y shape), the sail of Burj Al Arab, a twisted tower, golden towers, a lake and palms
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assemble, V, KIND } from './geo.js';

const PI2 = Math.PI * 2, SILVER = 0xd3e0ea, SAND = 0xe2c794;

function burjKhalifa(Y, ox, oz, B) {
  Y.blank(.12);
  Y.lathe(ox, oz, [[.2, 0], [.2, .012], [.17, .012], [.17, .022], [0, .022]], 0xe6ddcc, 0, 40);
  // nine steps on each wing, the wings get shorter in turn, so the tower rises as a spiral
  const N = 9, L0 = .112, body = B * .74;
  for (let k = 0; k < 3; k++) {
    const a = k * PI2 / 3 + .35, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < N; i++) {
      const u = ((N - 1 - i) * 3 + k + 1) / (N * 3), h = body * (.13 + .87 * Math.pow(u, .92)), l = L0 * ((i + 1) / N) ** 1.15 + .006, w = .040 - i * .0006;
      Y.box(ox + c * l / 2, .018, oz - s * l / 2, l, h, w, SILVER, KIND.glass, { turn: a, grid: .0125 });
      const m = new THREE.Matrix4().makeTranslation(ox + c * l, 0, oz - s * l);
      Y.lathe(0, 0, [[w * .5, .018], [w * .5, h + .018], [0, h + .02]], SILVER, KIND.glass, 12, m);
      Y.rod(V(ox + c * l, h + .018, oz - s * l), V(ox + c * l, h + .045, oz - s * l), .0022, .001, 0xdfe8ee, 0, 4);
    }
  }
  Y.lathe(ox, oz, [[.038, 0], [.036, B * .5], [.031, body], [.026, body + .001], [.024, B * .8], [.018, B * .802], [.016, B * .855], [.011, B * .858], [.009, B * .91], [.005, B * .912], [.0035, B * .965], [.001, B]], 0xdfe9f0, KIND.glass, 14);
}
function burjArab(Y, ox, oz, B, turn) {
  Y.blank(.42);
  Y.lathe(ox, oz, [[.15, -.002], [.145, .016], [0, .016]], SAND, 0, 36);
  const m = (z) => new THREE.Matrix4().makeRotationY(turn).setPosition(ox, .016, oz).multiply(new THREE.Matrix4().makeTranslation(-.055, 0, z));
  const sail = (k, detail = 1) => {   // tip: the height at which the outline is cut
    const o = 0, q = [[o, 0]];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14 * detail;
      q.push([o + (.145 * Math.sin(Math.PI * (.32 + .68 * t)) ** .8 / .87 + .001) * k * (1 - t * .1), t * B * .86]);
    }
    q.push([o, B * .86 * detail]);
    return q;
  };
  // the roof of the building is at 213 m, above it the space between the arc and the mast is open
  Y.slab(sail(1, .78), .062, 0xeef2f2, KIND.plain, m(0));
  Y.slab(sail(.93, .775), .07, 0x5d9bc0, KIND.glass, m(0));
  // outer frame: curved column, diagonals, mast
  for (const z of [-.039, .039]) {
    const L = sail(1.06).slice(1, -1).map(([x, y]) => V(x, y, z).applyMatrix4(m(0)));
    for (let i = 1; i < L.length; i++) Y.rod(L[i - 1], L[i], .0052, .0052, 0xffffff, 0, 5);
    for (let i = 0; i < 3; i++) {
      const a = V(-.004, B * .2 * i + .02, z).applyMatrix4(m(0)), b = L[Math.min(13, i * 3 + 3)];
      Y.rod(a, b, .003, .003, 0xffffff, 0, 4);
      Y.rod(V(-.004, B * .2 * (i + 1), z).applyMatrix4(m(0)), L[i * 3 + 1], .003, .003, 0xffffff, 0, 4);
    }
  }
  Y.rod(V(-.012, 0, 0).applyMatrix4(m(0)), V(.0, B * .9, 0).applyMatrix4(m(0)), .009, .007, 0xffffff, 0, 8);
  Y.rod(V(0, B * .84, 0).applyMatrix4(m(0)), V(.004, B * 1.03, 0).applyMatrix4(m(0)), .005, .0015, 0xffffff, 0, 6);
  // helipad at 210 m, at the back a restaurant hanging from the mast
  const px = .098;
  Y.lathe(0, 0, [[.006, B * .66], [.026, B * .678], [.026, B * .684], [0, B * .684]], 0xcfdcd4, 0, 20, m(0).multiply(new THREE.Matrix4().makeTranslation(px, 0, 0)));
  for (const z of [-.02, .02]) {
    Y.rod(V(.06, B * .665, z).applyMatrix4(m(0)), V(px, B * .676, z * .7).applyMatrix4(m(0)), .0045, .0045, 0xffffff, 0, 5);
    Y.rod(V(.07, B * .6, z).applyMatrix4(m(0)), V(px, B * .665, z * .5).applyMatrix4(m(0)), .0035, .0035, 0xffffff, 0, 5);
  }
  Y.rod(V(-.046, B * .655, 0).applyMatrix4(m(0)), V(-.004, B * .648, 0).applyMatrix4(m(0)), .013, .011, 0xeef2f2, 0, 8);
}
export function buildDubai() {
  const Y = new Assemble(), r = mulberry32(55);
  Y.lathe(0, 0, [[.86, -.03], [.86, 0], [0, 0]], SAND, 0, 64);
  // the lake is in front on the right, with a marble shore
  const water = (k, y, c, t) => {
    const q = [];
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * PI2, R = (.36 + .05 * Math.sin(a * 3 + 1) + .03 * Math.sin(a * 5)) * k;
      q.push([.32 + Math.cos(a) * R * 1.18, -.36 + Math.sin(a) * R * .92]);
    }
    Y.slab(q, .004, c, t, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y, 0));
  };
  water(1.06, .003, 0xf0e6d2, 0); water(1, .0055, 0x19a5b8, KIND.water);
  burjKhalifa(Y, .02, -.2, 1.5); burjArab(Y, .56, .3, .62, .5);
  // golden tower: a crown with a dome
  Y.blank(.25); Y.box(-.34, 0, .12, .125, .56, .125, 0xc08a3a, KIND.window, { grid: .0155 });
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    Y.box(-.34 + a * .058, 0, .12 + b * .058, .022, .6, .022, 0xe0b05a, KIND.gold);
  }
  Y.box(-.34, .56, .12, .1, .07, .1, 0xc99844, KIND.window, { grid: .0155 });
  Y.box(-.34, .63, .12, .08, .09, .08, 0xe8b858, KIND.gold, { taper: .08 });
  Y.rod(V(-.34, .7, .12), V(-.34, .82, .12), .005, .001, 0xf0c668, KIND.gold, 5);
  // twisted tower
  Y.blank(.38);
  for (let i = 0; i < 24; i++) Y.box(-.12, i * .0185, .3, .078, .0182, .058, i % 2 ? 0xd8dfe2 : 0xc6d0d6, KIND.window, { turn: i / 23 * Math.PI / 2, grid: .013 });
  // twin towers with triangular roofs
  for (const [x, z, h, b] of [[-.56, -.1, .42, .3], [-.44, -.24, .5, .9]]) {
    Y.blank(.45);
    Y.box(x, 0, z, .092, h, .092, 0x8fa9ba, KIND.glass, { turn: b, grid: .0155 });
    Y.slab([[-.046, 0], [.046, 0], [-.046, .13]], .09, 0xb6c7d2, KIND.glass, new THREE.Matrix4().makeRotationY(b).setPosition(x, h, z));
  }
  const M = [[-.62, .2, .1, .26], [-.52, .32, .09, .2], [-.24, -.42, .1, .44], [-.06, -.56, .11, .34], [.16, -.52, .1, .46], [.32, -.46, .1, .3], [.46, -.34, .1, .38], [.6, -.2, .1, .24], [-.42, -.5, .1, .28], [-.66, -.3, .09, .2], [.24, -.66, .09, .24], [-.24, -.66, .09, .2], [-.32, .42, .1, .13], [-.62, .06, .08, .17], [.3, -.3, .08, .22]];
  M.forEach(([x, z, w, h], i) => {
    const c = [0xd9b886, 0xcfd6d8, 0xb98a48, 0xe6d3b0, 0x9fb6c2][i % 5]; Y.blank(.3 + r() * .5);
    Y.box(x, 0, z, w, h, w * .85, c, i % 5 === 4 ? KIND.glass : KIND.window, { turn: r() * .5, grid: .0165 });
    if (i % 3 === 0) {
      Y.box(x, h, z, w * .66, h * .2, w * .56, c, KIND.window, { grid: .0165 });
      Y.rod(V(x, h * 1.2, z), V(x, h * 1.2 + .1, z), .004, .001, 0xe8c070, KIND.gold, 5);
    } else Y.box(x, h, z, w * .72, .02, w * .6, 0xf0e4cc);
  });
  for (let i = 0; i < 46; i++) {
    const a = r() * PI2, q = i < 26 ? .74 + r() * .07 : .3 + r() * .42, x = Math.cos(a) * q, z = Math.sin(a) * q;
    if (Math.hypot(x - .56, z - .3) < .15 || i >= 26 && (M.some((m) => Math.hypot(x - m[0], z - m[1]) < .09) || Math.hypot((x - .32) / 1.18, (z - .36) / .92) < .37 || Math.hypot(x + .34, z - .12) < .13 || Math.hypot(x, z + .2) < .2)) continue;
    Y.blank(.5 + r() * .4); Y.palm(x, z, .085 + r() * .05, r);
  }
  return Y.ready();
}
