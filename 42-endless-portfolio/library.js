// Library 03: a building of three terraces on a hillside, bookshelves, a roof garden
import * as THREE from 'three';
import { Assemble, T, KIND, box, wall } from './materials.js';
import { Leaves, ground, noise } from './scenery-parts.js';
import { buildSky } from './sky.js';
import { mulberry32, lerp } from '../shared/utils.js';

const V = THREE.Vector3;
const cypress = (B, x, y0, z, h, count) => {
  for (let i = 0; i < 6; i++) {
    const u = i / 6;
    B.shrub(
      'needle',
      [x, y0 + h * (u + 0.1), z],
      [h * 0.1 * Math.sin(Math.PI * (0.22 + u * 0.74)) + 0.05, h * 0.11, h * 0.1 * Math.sin(Math.PI * (0.22 + u * 0.74)) + 0.05],
      count / 6,
      0.3,
      [0.31, 0.34, 0.15],
      0.06,
    );
  }
};

export function buildLibrary(mat, Q) {
  const G = new THREE.Group(),
    y = new Assemble(),
    r = mulberry32(33),
    B = new Leaves(r),
    sun = new V(-0.5, 0.7, 0.55).normalize(),
    page = { color: 0xdcd2c4, r: 0.9, kind: KIND.white },
    grass = { color: 0x6f8a3a, r: 1, kind: KIND.ground },
    oil = { color: 0xa9764a, r: 0.6, kind: KIND.wood };
  // three terraces: a hall with arches below, the second floor, the reading room on top
  const R1 = [-3.6, -2.35, -1.1, 0.15, 1.4, 2.65, 3.9].map((x) => [x, 0.92, 0, 2.05]);
  y.add(wall(-4.3, 4.6, 0, 3.0, 0.6, R1, { seg: 22 }), page, T(0, 0, 0.2));
  y.add(box(9.5, 0.22, 5.2, 0.03), page, T(0.15, 3.08, -2.0));
  const R2 = [-1.75, -0.7, 0.35, 1.4, 2.45, 3.5].map((x) => [x, 0.78, 3.2, 4.45]);
  y.add(wall(-2.35, 4.1, 3.15, 5.15, 0.5, R2, { seg: 18 }), page, T(0, 0, -1.4));
  y.add(box(7.0, 0.2, 4.4, 0.03), page, T(0.87, 5.22, -3.1));
  y.add(
    wall(
      0.3,
      3.6,
      5.3,
      6.9,
      0.45,
      [
        [1.2, 0.8, 5.55, 6.2],
        [2.7, 0.8, 5.55, 6.2],
      ],
      { seg: 18 },
    ),
    page,
    T(0, 0, -2.8),
  );
  y.add(box(3.9, 0.18, 3, 0.03), page, T(1.95, 6.98, -4));
  for (const [x, w, a, h, z] of [
    [0.15, 8.6, 0, 3.0, -4.3],
    [0.87, 6.4, 3.1, 2, -4.4],
    [1.95, 3.2, 5.3, 1.6, -4.4],
  ])
    y.add(new THREE.BoxGeometry(w, h, 0.2), { color: 0xb98a5c, r: 0.8, kind: KIND.wood }, T(x, a + h / 2, z));
  // bookshelves: behind the arches
  const bookshelf = (x, y1, z, w, h) => {
    const q = Math.round(h / 0.42);
    for (let k = 0; k <= q; k++) y.add(new THREE.BoxGeometry(w, 0.04, 0.3), oil, T(x, y1 + (k * h) / q, z));
    for (let k = 0; k < q; k++)
      for (let a = -w / 2 + 0.03; a < w / 2 - 0.06;) {
        const e = 0.035 + r() * 0.05,
          b = 0.22 + r() * 0.13;
        y.add(
          new THREE.BoxGeometry(e, b, 0.2),
          { color: [0x9f3b30, 0xd7a23c, 0x2a6470, 0xe9dcc2, 0x42553a, 0x7a3e54][Math.floor(r() * 6)], r: 0.8 },
          T(x + a + e / 2, y1 + 0.02 + b / 2 + (k * h) / q, z),
        );
        a += e + 0.006;
      }
  };
  for (const a of R1) bookshelf(a[0], 0.05, -1.5, 1.05, 2.5);
  for (const a of R2) bookshelf(a[0], 3.2, -2.7, 0.9, 1.7);
  for (const x of [-2.9, -0.4, 2.0])
    y.add(new THREE.SphereGeometry(0.13, 16, 12), { color: 0xfff0cc, r: 0.4, kind: KIND.pane, q: 2.0 }, T(x, 2.3, -0.8));
  // hillside and roof garden
  const f = (x, z) =>
    0.1 * noise(x, z) +
    Math.max(0, -z - 1.5) ** 1.35 * 0.32 * (0.6 + 0.7 * noise(x * 0.15, z * 0.15)) +
    Math.max(0, Math.abs(x - 0.3) - 5.2) ** 1.3 * 0.22;
  y.add(
    ground(-22, 24, -34, 8, 80, 60, (x, z) => f(x, z) - (z > 1 && Math.abs(x) < 1.1 ? 0.12 : 0)),
    grass,
  );
  for (let i = 0; i < 12; i++)
    y.add(
      box(1.9, 0.09, 0.62, 0.03),
      { color: 0xd9cbb8, r: 0.9, kind: KIND.white },
      T(0.15 + 0.1 * Math.sin(i), 0.06, 0.9 + i * 0.72),
    );
  const count = (n) => Q.amount(n),
    hide = [0.25, 0.42, 0.2];
  for (const [x, z, a] of [
    [-3.4, -0.6, 3.2],
    [-2.9, -2, 3.2],
    [3.9, -1.3, 5.3],
    [-1.6, -2.2, 5.3],
    [-0.6, -2.8, 5.3],
    [3.0, -3.2, 7.05],
    [1.0, -3.3, 7.05],
  ]) {
    B.shrub('wide', [x, a + 0.18, z], [0.75, 0.34, 0.45], count(260), 0.2, hide, 0.1);
    B.shrub('olive', [x + 0.3, a - 0.2, z + 0.75], [0.35, 0.5, 0.16], count(110), 0.2, [0.24, 0.36, 0.24], 0.1);
  }
  for (const [x, z, h] of [
    [-5.8, -0.8, 5.4],
    [-6.9, -2.6, 6.6],
    [5.9, -0.4, 5.8],
    [7.2, -2.4, 6.8],
    [8.6, -1.0, 5.4],
    [-8.4, -1.2, 5.6],
  ])
    cypress(B, x, f(x, z), z, h, count(900));
  for (let i = 0; i < count(1500); i++) {
    const x = lerp(-9, 9, r()),
      z = lerp(1, 7, r());
    if (Math.abs(x - 0.15) > 1.05) B.add('needle', new V(x, f(x, z), z), new V(0, 1, 0), 0.2, [0.23, 0.44, 0.26], 0.12, 0.6);
  }
  G.add(y.mesh(mat), ...B.meshes());
  const sky = buildSky({ top: 0x2f78bd, horizon: 0xcfe3ee, sun, cloud: 1 });
  G.add(sky.m);
  return {
    G,
    sun,
    ray: [0xfff0d6, 3.3],
    air: [0xd8e8ff, 0x93a06a, 0.8],
    fog: [0xc6dbe6, 26, 120],
    eye: new V(0.2, 1.7, 12.5),
    top: 7.1,
    topZ: -2.6,
    tag: 2.4,
    narrow: 0.6,
    wide: 0.3,
  };
}
