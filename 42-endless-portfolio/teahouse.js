// Tea house 02: a veranda by a pool, carved columns, low wooden seats
import * as THREE from 'three';
import { Assemble, T, KIND, box, wall, rotary } from './materials.js';
import { Leaves, twig, sea, ground, jug, WHITE, CLAY } from './scenery-parts.js';
import { buildSky } from './sky.js';
import { mulberry32 } from '../shared/utils.js';

const V = THREE.Vector3,
  PO = { color: 0x6d5a47, r: 0.95, kind: KIND.wood };
function tree(y, B, [x, y0, z], h, R, count, color, kind = 'wide') {
  y.add(
    twig(
      [
        [x, y0, z],
        [x + 0.12, y0 + h * 0.3, z],
        [x - 0.08, y0 + h * 0.55, z],
        [x + 0.1, y0 + h * 0.8, z],
      ],
      h * 0.045,
      h * 0.018,
      16,
      8,
    ).g,
    PO,
  );
  for (const [a, b, c, k] of [
    [0, 0.82, 0, 1],
    [-0.72, 0.66, 0.1, 0.72],
    [0.74, 0.7, -0.1, 0.74],
    [0.1, 1.05, -0.1, 0.66],
  ])
    B.shrub(kind, [x + a * R, y0 + h * b, z + c * R], [R * k, R * k * 0.7, R * k * 0.85], count * k, 0.26, color, 0.11);
}

export function buildTeahouse(mat, Q) {
  const G = new THREE.Group(),
    y = new Assemble(),
    r = mulberry32(21),
    B = new Leaves(r),
    sun = new V(-0.62, 0.55, 0.56).normalize(),
    y0 = 0.42;
  const brick = { color: 0xcfa273, r: 0.92, kind: KIND.brick },
    oiledWood = { color: 0x8a5a34, r: 0.62, kind: KIND.wood },
    black = { color: 0x5d3a22, r: 0.6, kind: KIND.wood },
    turquoise = { color: 0x1d8f92, r: 0.3, kind: KIND.ceramic };
  y.add(box(9.4, 1.3, 4.6, 0.04), brick, T(0.6, y0 - 0.65, -1.2));
  y.add(box(9.6, 0.1, 4.8, 0.03), { color: 0xe2ccb0, r: 0.9, kind: KIND.white }, T(0.6, y0, -1.2));
  y.add(
    wall(
      -3.7,
      4.9,
      y0,
      4.0,
      0.5,
      [
        [-2.3, 1.0, y0 + 0.5, 2.0],
        [-0.7, 1.0, y0 + 0.5, 2.0],
        [0.9, 1.2, y0, 2.2],
        [2.5, 1.0, y0 + 0.5, 2.0],
        [4.0, 1.0, y0 + 0.5, 2.0],
      ],
      { seg: 20 },
    ),
    WHITE,
    T(0, 0, -2.7),
  );
  y.add(new THREE.BoxGeometry(8.6, 3.4, 0.1), { color: 0xd8c2a4, r: 0.92, kind: KIND.white }, T(0.6, 2.2, -3.15));
  for (const x of [-2.3, -0.7, 2.5, 4.0]) {
    y.add(new THREE.BoxGeometry(1, 1.9, 0.03), turquoise, T(x, 1.9, -3.07));
    y.add(jug(0.42), { ...turquoise, color: 0x1a5f9c }, T(x, y0 + 0.5, -2.92));
  }
  y.add(new THREE.BoxGeometry(1.2, 2.6, 0.06), black, T(0.9, 1.6, -3.05));
  y.add(box(8.6, 0.34, 0.07, 0.01), turquoise, T(0.6, 3.42, -2.68));
  // carved columns
  const over = rotary(
    [
      [0, 0],
      [0.24, 0],
      [0.24, 0.1],
      [0.15, 0.16],
      [0.19, 0.3],
      [0.225, 0.46],
      [0.2, 0.64],
      [0.115, 0.78],
      [0.135, 0.84],
      [0.125, 1.4],
      [0.1, 2.6],
      [0.13, 2.66],
      [0.1, 2.72],
      [0.17, 2.86],
      [0.17, 2.92],
      [0, 2.92],
    ],
    20,
  );
  for (const x of [-3.3, -1.35, 0.6, 2.55, 4.5]) {
    y.add(over, oiledWood, T(x, y0 + 0.05, 0.8));
    y.add(box(1.0, 0.15, 0.24, 0.04), black, T(x, 3.42, 0.8));
    y.add(box(0.55, 0.13, 0.24, 0.04), black, T(x, 3.29, 0.8));
  }
  y.add(box(9.0, 0.24, 0.26, 0.02), oiledWood, T(0.6, 3.6, 0.8));
  for (let i = 0; i < 27; i++) y.add(box(0.11, 0.15, 4.3, 0.01, 1), i % 2 ? oiledWood : black, T(-3.75 + i * 0.335, 3.79, -0.85));
  y.add(box(9.7, 0.1, 4.9, 0.02), black, T(0.6, 3.91, -0.85));
  y.add(box(9.8, 0.3, 5.0, 0.05), { color: 0xd3b48b, r: 0.95, kind: KIND.white }, T(0.6, 4.1, -0.85));
  for (let i = 0; i < 49; i++) y.add(box(0.13, 0.17, 0.06, 0.02, 1), i % 2 ? turquoise : oiledWood, T(-4.2 + i * 0.2, 3.88, 1.64));
  // seats and quilts
  for (const x of [-2.3, 3.5]) {
    y.add(box(1.7, 0.3, 1.4, 0.04), oiledWood, T(x, y0 + 0.25, -0.4));
    y.add(box(1.6, 0.13, 1.3, 0.06), { color: 0x9f2436, r: 0.95 }, T(x, y0 + 0.46, -0.4));
    for (const s of [-1, 1])
      y.add(box(0.34, 0.34, 0.9, 0.12, 4), { color: s > 0 ? 0xd79a2c : 0x20677c, r: 0.95 }, T(x + s * 0.6, y0 + 0.66, -0.5));
    y.add(box(0.6, 0.2, 0.5, 0.03), black, T(x, y0 + 0.62, -0.3));
    y.add(jug(0.24), { color: 0xe9f0f2, r: 0.2 }, T(x, y0 + 0.72, -0.3));
  }
  // steps, the edge of the pool
  for (let i = 0; i < 3; i++)
    y.add(box(2.2, 0.16, 0.4, 0.02), { color: 0xe2ccb0, r: 0.9, kind: KIND.white }, T(0.6, y0 - 0.1 - i * 0.16, 1.4 + i * 0.3));
  const stone = { color: 0xd3b592, r: 0.93, kind: KIND.slab };
  y.add(
    ground(-9, 11, -7, 2.4, 40, 20, () => -0.03),
    stone,
  );
  y.add(box(20, 0.5, 0.5, 0.03), WHITE, T(1, -0.18, 2.6));
  y.add(box(0.5, 0.5, 12, 0.03), WHITE, T(-6.4, -0.18, 8));
  y.add(box(0.5, 0.5, 12, 0.03), WHITE, T(8.2, -0.18, 8));
  const count = (n) => Q.amount(n);
  tree(y, B, [-5.2, 0, -0.8], 4.4, 1.7, count(820), [0.26, 0.44, 0.2]);
  tree(y, B, [7.0, 0, -2.6], 5.0, 1.8, count(760), [0.25, 0.4, 0.18]);
  tree(y, B, [-1.6, 0, -6.4], 5.4, 1.9, count(620), [0.27, 0.38, 0.19]);
  for (const x of [-3.9, 5.1]) {
    y.add(jug(0.9), CLAY, T(x, 0, 1.9));
    B.shrub('wide', [x, 1.05, 1.9], [0.42, 0.4, 0.4], count(200), 0.2, [0.26, 0.42, 0.23], 0.1);
    B.shrub('flower', [x, 1.12, 1.95], [0.44, 0.4, 0.42], count(120), 0.12, [0.98, 0.75, 0.5], 0.12);
  }
  for (const x of [-1.35, 2.55]) {
    y.add(
      rotary(
        [
          [0, 0],
          [0.1, 0.03],
          [0.15, 0.14],
          [0.1, 0.28],
          [0.03, 0.34],
          [0.012, 0.55],
          [0, 0.55],
        ],
        14,
      ),
      { color: 0xffc873, r: 0.3, kind: KIND.pane, q: 1.6 },
      T(x, 2.85, 0.1),
    );
  }
  G.add(y.mesh(mat), ...B.meshes());
  const sky = buildSky({ top: 0x2a6fb8, horizon: 0xe9d3b4, sun, cloud: 0.7, ray: 0xffdca8 }),
    water = sea(16, 14, { sun, deep: 0x0a4a48, shallow: 0x1f7f78, horizon: 0xcdb794, waves: 0.35, far: 90 });
  water.position.set(1, -0.16, 9.6);
  G.add(sky.m, water);
  return {
    G,
    sun,
    ray: [0xffd9a4, 3.5],
    air: [0xd3e0f2, 0xc79a6c, 0.8],
    fog: [0xd9c8b0, 26, 160],
    eye: new V(0.5, 1.75, 11.6),
    top: 4.26,
    topZ: 1.6,
    tag: 3.2,
    narrow: 0.6,
    wide: 0.5,
  };
}
