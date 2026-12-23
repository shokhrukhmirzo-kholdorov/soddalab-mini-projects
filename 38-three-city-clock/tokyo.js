// Tokyo: the red and white lattice of Tokyo Tower (333 m), Skytree (634 m), the skyscrapers of Shinjuku, a pagoda and cherry trees
import { mulberry32 } from '../shared/utils.js';
import { Assemble, V, KIND } from './geo.js';

const PI2 = Math.PI * 2, RED = 0xe8401a, WHITE = 0xf4efe6;

function tokyoTower(Y, ox, oz, B) {
  // half width by height (the curve of the Eiffel Tower), 0..1 = 0..333 m
  const E = [[0, .150], [.06, .118], [.13, .092], [.22, .068], [.32, .050], [.43, .036], [.56, .025], [.68, .017], [.77, .012]];
  const en = (t) => {
    for (let i = 1; i < E.length; i++) if (t <= E[i][0]) {
      const [a, x] = E[i - 1], [b, y] = E[i];
      return x + (y - x) * (t - a) / (b - a);
    }
    return .012;
  };
  // all red up to 150 m, seven pieces in turn above
  const SEAM = [.543, .625, .7, .775, .853, .928], color = (t) => (SEAM.filter((c) => t > c).length % 2 ? WHITE : RED), TURN = Math.PI / 4 + .2;
  const p = (k, t, q = 1) => {
    const a = k * Math.PI / 2 + TURN, e = en(t) * 1.414 * q;
    return V(ox + Math.cos(a) * e, t * B, oz + Math.sin(a) * e);
  };
  const D = [0, .045, .09, .135, .18, .225, .27, .315, .36, .405, .45, .497, .543, .584, .625, .6625, .7, .735];
  Y.blank(.12);
  for (let i = 1; i < D.length; i++) {
    const a = D[i - 1], b = D[i], q = .0062 * (1 - .6 * a), c = color((a + b) / 2);
    for (let k = 0; k < 4; k++) {
      // leg: two parallel posts, like a truss with three edges
      Y.rod(p(k, a), p(k, b), q * 1.25, q * 1.15, c, KIND.lamp, 5);
      if (a < .4) Y.rod(p(k, a, .84), p(k, b, .84), q * .7, q * .7, c, KIND.lamp, 4);
      const k2 = k + 1;
      if (a >= .13) {
        Y.rod(p(k, a), p(k2, b), q * .5, q * .5, c, KIND.lamp, 3);
        Y.rod(p(k2, a), p(k, b), q * .5, q * .5, c, KIND.lamp, 3);
        Y.rod(p(k, b), p(k2, b), q * .55, q * .55, c, KIND.lamp, 3);
      } else {   // arch between the legs at the bottom: every leg has a lattice of its own
        const l = (k0, t, u) => p(k0, t).lerp(p(k0 + 1, t), u), g = .27 - a * .4;
        for (const [k0, s] of [[k, g], [k + 3, 1 - g]]) {
          const m0 = l(k0, a, s), m1 = l(k0, b, s);
          Y.rod(m0, m1, q * .6, q * .6, c, KIND.lamp, 4);
          Y.rod(p(k, a), m1, q * .45, q * .45, c, KIND.lamp, 3);
          Y.rod(m0, p(k, b), q * .45, q * .45, c, KIND.lamp, 3);
          Y.rod(p(k, b), m1, q * .45, q * .45, c, KIND.lamp, 3);
        }
      }
    }
  }
  // rim of the arch, lift shaft in the center, the FootTown building
  for (let k = 0; k < 4; k++) {
    let o = null;
    for (let j = 0; j <= 8; j++) {
      const u = j / 8, w = p(k, .135).lerp(p(k + 1, .135), u);
      w.y = B * (.135 - .055 * (2 * u - 1) ** 2);
      if (o) Y.rod(o, w, .0045, .0045, RED, KIND.lamp, 4);
      o = w;
    }
  }
  Y.rod(V(ox, 0, oz), V(ox, B * .74, oz), .011, .007, 0xc8b8a8, 0, 8);
  Y.box(ox, 0, oz, .15, .035, .12, 0xd8d0c4, KIND.window, { turn: .2, grid: .012 });
  // main deck at 150 m, upper deck at 250 m
  Y.box(ox, B * .428, oz, .092, .016, .092, WHITE, KIND.plain, { turn: -TURN + Math.PI / 4 });
  Y.box(ox, B * .443, oz, .086, .022, .086, 0xffe2b0, KIND.lamp, { turn: -TURN + Math.PI / 4 });
  Y.box(ox, B * .465, oz, .09, .01, .09, WHITE, KIND.plain, { turn: -TURN + Math.PI / 4 });
  Y.lathe(ox, oz, [[.017, B * .722], [.025, B * .73], [.025, B * .737]], WHITE, 0, 12);
  Y.lathe(ox, oz, [[.024, B * .737], [.024, B * .752]], 0xffe2b0, KIND.lamp, 12);
  Y.lathe(ox, oz, [[.025, B * .752], [.025, B * .758], [.019, B * .76], [.019, B * .775]], WHITE, 0, 12);
  Y.lathe(ox, oz, [[.023, B * .775], [.023, B * .79], [.013, B * .793], [.0115, B * .853]], RED, KIND.lamp, 10);
  Y.lathe(ox, oz, [[.009, B * .853], [.0075, B * .928]], WHITE, 0, 8);
  Y.lathe(ox, oz, [[.0095, B * .928], [.008, B * .938], [.0045, B * .94], [.0015, B]], RED, KIND.lamp, 6);
}
function skytree(Y, ox, oz, B) {
  const R = (t) => .046 * (1 - t) ** 1.1 + .0135, N = 12, K = 0xbfe2ff;
  Y.blank(.3);
  const p = (k, t, s) => {
    const u = k / N * PI2 + s * t * 2.2, r = R(t);
    return V(ox + Math.cos(u) * r, t * B, oz + Math.sin(u) * r);
  };
  const n = 14, end = .775;
  for (let k = 0; k < N; k++) for (let i = 0; i < n; i++) {
    const a = i / n * end, b = (i + 1) / n * end;
    Y.rod(p(k, a, 0), p(k, b, 0), .0026, .0025, K, KIND.lamp, 3);
    Y.rod(p(k, a, 0), p(k + 1, b, 0), .0014, .0014, K, KIND.lamp, 3);
    Y.rod(p(k + 1, a, 0), p(k, b, 0), .0014, .0014, K, KIND.lamp, 3);
  }
  Y.lathe(ox, oz, [[.028, 0], [.011, B * .775]], 0x6d8296, 0, 12);
  // observation decks (350 and 450 m): turned cones that widen upwards
  const deck = (a, b, r) => {
    const l = (u) => [R(a) * 1.08 + (r - R(a) * 1.08) * u ** .8, B * (a + (b - a) * u)];
    Y.lathe(ox, oz, [l(0), l(.45)], 0xd3dde6, 0, 24);
    Y.lathe(ox, oz, [l(.45), l(.8)], 0x8fd0ff, KIND.lamp, 24);
    Y.lathe(ox, oz, [l(.8), l(1), [r * .97, B * (b + .006)], [R(b), B * (b + .012)]], 0xe8eef4, 0, 24);
  };
  deck(.515, .575, .05); deck(.685, .722, .032);
  // antenna: a thin neck, above it a thicker cylinder with rings, a blunt tip
  Y.lathe(ox, oz, [[.0165, B * .775], [.0165, B * .782], [.0075, B * .786], [.0075, B * .84], [.011, B * .845], [.011, B * .885], [.009, B * .887], [.0105, B * .89], [.0105, B * .93], [.0085, B * .932], [.01, B * .935], [.01, B * .985], [.0115, B * .988], [.0115, B], [0, B]], 0xe8eef4, 0, 10);
}
function pagoda(Y, x, z, s) {
  Y.blank(.6);
  for (let i = 0; i < 5; i++) {
    const h = i * .042 * s, w = (.085 - i * .009) * s;
    Y.box(x, h, z, w * .58, .03 * s, w * .58, 0xb8321e, KIND.window, { grid: .012 });
    Y.box(x, h + .029 * s, z, w * 1.2, .013 * s, w * 1.2, 0x2f3a3c, 0, { taper: .55 });
  }
  Y.rod(V(x, .21 * s, z), V(x, .3 * s, z), .004, .002, 0xd8a03a, KIND.gold, 5);
}
export function buildTokyo() {
  const Y = new Assemble(), r = mulberry32(35);
  Y.lathe(0, 0, [[.86, -.03], [.86, 0], [0, 0]], 0x3c4048, 0, 64);
  Y.lathe(0, 0, [[.855, .001], [.855, .006], [.64, .006]], 0x47692f, KIND.leaf, 64);
  Y.box(0, -.005, .2, 1.5, .0085, .05, 0x22252b); Y.box(.12, -.005, 0, .05, .0085, 1.5, 0x22252b);
  tokyoTower(Y, -.13, .1, 1.02); skytree(Y, .42, .02, 1.12); pagoda(Y, -.52, .42, 1);
  // skyscrapers: low in front, high at the back
  const taken = [[-.13, .1, .2], [.42, .02, .11], [-.52, .42, .1]], RNG = [0x232a38, 0x2b3444, 0x3a4250, 0x1e2632, 0x47505e, 0x5a5650];
  let n = 0;
  for (let i = 0; i < 900 && n < 62; i++) {
    const a = r() * PI2, q = Math.sqrt(r()) * .72, x = Math.cos(a) * q, z = Math.sin(a) * q, w = .062 + r() * .05, d = .062 + r() * .05;
    if (z > .46 || Math.abs(z - .2) < .06 || taken.some(([u, v, s]) => Math.hypot(x - u, z - v) < s + Math.max(w, d) * .75)) continue;
    const rear = Math.min(1, Math.max(0, .5 - z)), h = (.1 + rear * .3 + r() * r() * .34) * (1 - q * .35);
    taken.push([x, z, Math.max(w, d) * .62]); n++;
    Y.blank(.2 + r() * .55); const c = RNG[Math.floor(r() * 6)];
    Y.box(x, 0, z, w, h, d, c, KIND.window, { grid: .0165 });
    if (h > .3) {
      Y.box(x, h, z, w * .7, .03 + r() * .05, d * .7, c, KIND.window, { grid: .0165 });
      if (r() < .6) Y.rod(V(x, h, z), V(x, h + .12, z), .003, .0015, 0x9aa4b0, 0, 4);
    } else Y.box(x, h, z, w * .5, .014, d * .4, 0x8a8f98);
  }
  for (let i = 0; i < 74; i++) {   // cherry trees: dense at the front edge, sparse at the back
    const a = i < 58 ? Math.PI * (.02 + .96 * r()) : Math.PI * (1 + r()), q = i < 40 ? .73 + r() * .08 : .56 + r() * .2, x = Math.cos(a) * q, z = Math.sin(a) * q;
    if (taken.some(([u, v, s]) => Math.hypot(x - u, z - v) < s * .8)) continue;
    Y.blank(.45 + r() * .45); Y.tree(x, z, .036 + r() * .024, [0xf29abf, 0xf7b7d0, 0xe884ae, 0xfad0e0][i % 4], r);
  }
  return Y.ready();
}
