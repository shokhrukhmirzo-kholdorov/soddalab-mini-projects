// Tashkent: television tower on three legs (375 m), domes, Hotel Uzbekistan, new high-rises. In units of the ring (radius .84)
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assemble, V, KIND } from './geo.js';

const PI2 = Math.PI * 2, matrixAt = (x, y, z, b) => new THREE.Matrix4().makeRotationY(b).setPosition(x, y, z);
const WHITE = 0xece4d4, YELLOWISH = 0xd9c6a2, BLUE = 0x1c86b8;

// Sizes from the plan of the tower: decks at 113-132 and 208-225 m, antenna from 229 m. 10 m = .0335; the body is a little thicker so it can be read at a small size
function tvTower(Y, ox, oz) {
  const H = .0335, E = .046, p = (x, y, z) => V(ox + x * E, y * H, oz + z * E);
  const turned = (l, color, kind = 0, n = 20) => Y.lathe(ox, oz, l.map(([r, y]) => [r * E, y * H]), color, kind, n);
  Y.blank(.1);
  // plinth and the brick-colored base building
  Y.lathe(ox, oz, [[.27, 0], [.27, .012], [.22, .014], [.22, .026], [0, .026]], 0xcfc8ba, 0, 40);
  turned([[1.35, .3], [1.35, .8], [1.05, .82], [1.05, 1.5], [0, 1.52]], 0xa9745c, 0, 24);
  for (let i = 0; i < 3; i++) {
    const a = i * PI2 / 3 + .5, x = Math.sin(a), z = Math.cos(a);
    Y.rod(p(x * 3.9, .3, z * 3.9), p(x * .75, 9.5, z * .75), .0145, .021, WHITE, 0, 12);
    Y.lathe(ox + x * 3.9 * E, oz + z * 3.9 * E, [[.036, .02], [.026, .04], [0, .042]], YELLOWISH, 0, 14);
  }
  turned([[.62, 8.2], [.78, 8.9], [1.05, 10.1], [1.36, 10.6], [1.36, 10.85], [1.2, 10.9]], WHITE);
  // lattice body: white upright ribs, rings and crossed braces over a blue core
  const lattice = (y0, y1, R, n, N = 8, t = .0032) => {
    for (let k = 0; k < N; k++) {
      const a = k / N * PI2, b = (k + 1) / N * PI2, A = (y) => p(Math.cos(a) * R, y, Math.sin(a) * R), B = (y) => p(Math.cos(b) * R, y, Math.sin(b) * R);
      Y.rod(A(y0), A(y1), t, t, WHITE, 0, 4);
      for (let i = 0; i < n; i++) {
        const y = y0 + (y1 - y0) * i / n, w = y0 + (y1 - y0) * (i + 1) / n;
        Y.rod(A(w), B(w), t * .7, t * .7, WHITE, 0, 3);
        Y.rod(A(y), B(w), t * .55, t * .55, 0xd6d6d2, 0, 3);
        Y.rod(B(y), A(w), t * .55, t * .55, 0xd6d6d2, 0, 3);
      }
    }
    turned([[R * .72, y0], [R * .72, y1]], 0x2c6fa6, 0, 10);
  };
  lattice(1.5, 8.6, .68, 5);
  lattice(13.9, 20.6, .66, 7);
  // decks: a white diamond lattice over dark glass
  const rhombus = (n, q, y0, y1) => {
    for (let k = 0; k < n; k++) {
      const a = k / n * PI2;
      for (const s of [.5, -.5]) Y.rod(p(Math.cos(a) * q, y0, Math.sin(a) * q), p(Math.cos(a + s * PI2 / n) * q, y1, Math.sin(a + s * PI2 / n) * q), .0016, .0016, WHITE, 0, 3);
    }
  };
  turned([[1.2, 10.9], [1.6, 11.2], [1.6, 11.3]], WHITE);
  turned([[1.5, 11.3], [1.5, 11.9]], 0x2a5c48, KIND.lamp);
  turned([[1.5, 11.9], [1.5, 12.5]], 0x59656c, KIND.lamp);
  turned([[1.5, 12.5], [1.5, 13.05]], 0x1f5a92, KIND.lamp);
  rhombus(20, 1.57, 11.3, 12.2); rhombus(20, 1.57, 13.05, 12.15);
  turned([[1.6, 13.05], [1.6, 13.17], [1.3, 13.22], [1.3, 13.45], [1.02, 13.5], [1.02, 13.72], [.8, 13.77], [.8, 14], [0, 14.05]], WHITE);
  // upper deck: a drum with two bands
  turned([[.7, 20.4], [1.02, 20.75], [1.24, 20.85]], WHITE);
  turned([[1.16, 20.85], [1.2, 22.3]], 0x4a5258, KIND.lamp);
  rhombus(16, 1.24, 20.85, 21.5); rhombus(16, 1.24, 22.3, 21.65);
  turned([[1.26, 21.5], [1.26, 21.65]], WHITE);
  turned([[1.28, 22.3], [1.28, 22.42], [1, 22.5], [.95, 22.8], [.4, 22.95]], WHITE);
  // antenna: white, thinner step by step, ring platforms at its joints
  const an = [[22.9, 25.6, .32], [25.6, 28.3, .25], [28.3, 30.9, .19], [30.9, 33.7, .13], [33.7, 35.8, .08], [35.8, 37.5, .045]];
  an.forEach(([a, b, r]) => turned([[r + .02, a], [r, b - .12], [r + .16, b - .1], [r + .16, b], [0, b]], 0xeeeae2, 0, 8));
  Y.globe(ox, 37.6 * H, oz, .006, 0xff3a28, KIND.lamp);
}
function dome(Y, x, z, r, h, color = BLUE, facet = 0x62bfe0) {
  const l = [[r * .9, h]];
  for (let i = 0; i <= 8; i++) {
    const a = i / 8 * Math.PI / 2;
    l.push([Math.cos(a) * r * (1 + .06 * Math.sin(a * 2)), h + r * .16 + Math.sin(a) * r * 1.12]);
  }
  Y.lathe(x, z, l, color, 0, 24);
  for (let i = 0; i < 16; i++) {   // ribs
    const a = i / 16 * PI2; let o = null;
    for (let j = 1; j < l.length - 1; j += 2) {
      const q = V(x + Math.cos(a) * l[j][0] * 1.01, l[j][1], z + Math.sin(a) * l[j][0] * 1.01);
      if (o) Y.rod(o, q, r * .022, r * .022, facet, 0, 3);
      o = q;
    }
  }
  Y.rod(V(x, h + r * 1.2, z), V(x, h + r * 1.62, z), r * .03, r * .01, 0xe0a93c, KIND.gold, 5);
}
// building with a portal: a row of arches
function arched(Y, x, z, w, h, d, turn, n) {
  Y.box(x, 0, z, w, h, d, WHITE, 0, { turn });
  Y.box(x, h, z, w * 1.04, h * .09, d * 1.06, YELLOWISH, 0, { turn });
  const c = Math.cos(turn), s = Math.sin(turn);
  for (const side of [1, -1]) for (let i = 0; i < n; i++) {
    const u = ((i + .5) / n - .5) * w * .92, e = w / n * .3, zz = side * (d / 2 + .001), pt = [[-e, .0], [e, .0], [e, h * .5], [e * .62, h * .68], [0, h * .8], [-e * .62, h * .68], [-e, h * .5]];
    const X = x + u * c + zz * s, Z = z - u * s + zz * c;
    Y.slab(pt, .003, 0x24405c, KIND.window, matrixAt(X, h * .05, Z, turn));
  }
}

export function buildTashkent() {
  const Y = new Assemble(), r = mulberry32(84);
  // ground: lawns, marble paths, a pool
  Y.lathe(0, 0, [[.86, -.03], [.86, 0], [0, 0]], 0x54803c, KIND.leaf, 64);
  Y.box(0, -.004, .42, .15, .008, .84, 0xd8d0c0); Y.box(0, -.004, .3, 1.5, .0075, .09, 0xd8d0c0);
  Y.lathe(0, 0, [[.34, .003], [.34, .007], [.25, .007]], 0xdcd4c4, 0, 48);
  Y.lathe(0, .56, [[.13, .002], [.13, .012], [.115, .012]], 0xeee6d6, 0, 36);
  Y.lathe(0, .56, [[.118, .008], [0, .008]], 0x2f8fb4, KIND.water, 36);
  tvTower(Y, 0, -.02);
  // Museum of the Timurids: round, with columns and a blue dome
  Y.blank(.32);
  const mx = .47, mz = .2;
  Y.lathe(mx, mz, [[.2, 0], [.2, .016], [.145, .016], [.145, .12]], WHITE, 0, 36);
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * PI2;
    Y.rod(V(mx + Math.cos(a) * .176, .014, mz + Math.sin(a) * .176), V(mx + Math.cos(a) * .176, .118, mz + Math.sin(a) * .176), .006, .005, 0xfaf4e6, 0, 5);
  }
  Y.lathe(mx, mz, [[.145, .116], [.192, .116], [.196, .136], [.15, .142], [0, .142]], YELLOWISH, 0, 36);
  dome(Y, mx, mz, .1, .138, 0x1f9484, 0x6fd0c0);
  // complex in the style of Hazrati Imam
  Y.blank(.42);
  arched(Y, -.47, .16, .3, .1, .13, .35, 6); dome(Y, -.54, .185, .058, .108); dome(Y, -.4, .134, .058, .108);
  for (const [x, z] of [[-.62, .3], [-.3, .16]]) {
    Y.lathe(x, z, [[.017, 0], [.012, .26], [.019, .268], [.019, .284], [.01, .29], [.009, .32], [0, .34]], YELLOWISH, 0, 10);
  }
  Y.blank(.5); arched(Y, .3, .52, .26, .075, .09, -.45, 5); arched(Y, -.33, .55, .26, .075, .09, .45, 5);
  // Hotel Uzbekistan: a curved lattice wall like an open book
  Y.blank(.55);
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * .1;
    Y.box(-.45 + Math.sin(a) * .4, 0, -.68 + (1 - Math.cos(a)) * .45, .043, .3, .055, 0xe2d6bc, KIND.window, { turn: a, grid: .018 });
  }
  // new city
  const M = [[.32, -.5, .1, .42, .09, 0x4a88a8], [.47, -.42, .09, .31, .09, 0x9fb4bc], [.6, -.28, .1, .22, .1, 0xc8bda6], [.2, -.62, .09, .28, .08, 0xb8c4c4], [-.12, -.66, .1, .22, .08, 0xd8c8a8], [-.66, -.3, .11, .17, .1, 0xd0c4b0], [-.72, -.08, .09, .12, .1, 0xe0d2b4], [.7, -.05, .09, .14, .1, 0xd8ccb4], [.44, -.62, .08, .2, .07, 0x7fa0b0]];
  M.forEach(([x, z, w, h, d, c], i) => {
    Y.blank(.45 + i * .05);
    Y.box(x, 0, z, w, h, d, c, i % 3 ? KIND.window : KIND.glass, { turn: Math.atan2(x, z) * .3 });
    Y.box(x, h, z, w * .6, .014, d * .6, 0xb0aaa0);
  });
  for (let i = 0; i < 84; i++) {   // plane trees at the edge and along the path
    const a = r() * PI2, q = i < 56 ? .77 + r() * .05 : .36 + r() * .36, x = Math.cos(a) * q, z = Math.sin(a) * q;
    if (Math.abs(x) < .1 && z > 0 || i >= 56 && (Math.hypot(x - mx, z - mz) < .24 || Math.hypot(x + .47, z - .18) < .22 || z < -.2 || Math.abs(z - .53) < .12)) continue;
    Y.blank(.25 + r() * .5); Y.tree(x, z, .026 + r() * .022, [0x3f6b2c, 0x4f7c34, 0x5f8a3a, 0x376428][i % 4], r);
  }
  return Y.ready();
}
