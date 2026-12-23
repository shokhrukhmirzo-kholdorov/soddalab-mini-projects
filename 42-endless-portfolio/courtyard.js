// Courtyard 01: a white house by the sea, a veranda with three arches, a tiled roof, blue shutters and bougainvillea
import * as THREE from 'three';
import { Assemble, T, KIND, box, wall } from './materials.js';
import { Leaves, roof, jug, window, twig, sea, ground, noise, fractalNoise, surface, ROOF, WHITE, CLAY, OIL } from './scenery-parts.js';
import { buildSky } from './sky.js';
import { mulberry32, lerp } from '../shared/utils.js';

const V = THREE.Vector3;
export function buildCourtyard(mat, Q) {
  const G = new THREE.Group(),
    y = new Assemble(),
    r = mulberry32(17),
    B = new Leaves(r),
    sun = new V(-0.55, 0.72, 0.62).normalize();
  // ---------- house: the part with two floors ----------
  y.add(
    wall(0.75, 11, -0.2, 5.0, 4.4, [], {
      correct: [
        [1.38, 2.18, 3.02, 4.22],
        [4.1, 4.9, 3.02, 4.22],
      ],
    }),
    WHITE,
    T(0, 0, -0.15),
  );
  window(y, 1.78, 3.02, -0.15, 0.8, 1.2);
  window(y, 4.5, 3.02, -0.15, 0.8, 1.2);
  y.add(roof(10.9, 2.75, 0.92), ROOF, T(5.85, 5.02, -2.35));
  y.add(roof(10.9, 2.4, 0.92), ROOF, T(5.85, 5.02, -2.35, 0, Math.PI, 0));
  y.add(box(10.6, 0.12, 0.22, 0.03), WHITE, T(5.88, 4.96, 0.02));
  for (let i = 0; i < 23; i++) y.add(box(0.11, 0.13, 0.5, 0.015, 1), OIL, T(0.75 + i * 0.46, 4.9, 0.13));
  const detail = new THREE.ShapeGeometry(
    new THREE.Shape([new THREE.Vector2(0.15, 5), new THREE.Vector2(4.55, 5), new THREE.Vector2(2.35, 5.88)]),
  );
  y.add(detail, WHITE, T(0.76, 0, 0, 0, -Math.PI / 2, 0, [-1, 1, 1]));
  y.add(new THREE.CylinderGeometry(0.09, 0.09, 10.9, 10, 1), ROOF, T(5.85, 5.98, -2.35, 0, 0, Math.PI / 2));
  // ---------- veranda: arches, inner wall, sloping roof ----------
  const stone = { color: 0xe3d0ba, r: 0.9, kind: KIND.white };
  y.add(
    wall(
      -1.42,
      1.5,
      -0.2,
      2.62,
      0.42,
      [-0.62, 0.71].map((x) => [x, 1.02, -0.2, 1.34]),
      { seg: 26, chamfer: 0.035 },
    ),
    WHITE,
    T(0, 0, 0.95),
  );
  y.add(wall(-1.42, 1.5, -0.2, 2.62, 0.3, [[-0.3, 0.95, -0.2, 1.45]], { seg: 18 }), WHITE, T(0, 0, -1.35));
  y.add(new THREE.BoxGeometry(0.95, 2, 0.06), { color: 0x1f6d86, r: 0.6, kind: KIND.wood }, T(-0.3, 0.95, -1.56));
  y.add(wall(-1.35, 0.9, -0.2, 2.62, 0.4, [[-0.25, 1.25, -0.2, 1.3]], { seg: 20 }), WHITE, T(-1.41, 0, -0.3, 0, -Math.PI / 2, 0));
  for (const x of [-1.285, 0.045, 1.35]) {
    y.add(box(0.4, 0.1, 0.52, 0.025), stone, T(x, 1.3, 0.74));
    y.add(box(0.42, 0.16, 0.54, 0.025), stone, T(x, 0.06, 0.74));
  }
  y.add(roof(3.35, 2.9, 0.74), ROOF, T(0.08, 2.7, -1.55));
  y.add(box(3.08, 0.1, 0.16, 0.03), WHITE, T(0.04, 2.62, 0.98));
  for (let i = 0; i < 7; i++) y.add(box(0.09, 0.1, 0.42, 0.015, 1), OIL, T(-1.3 + i * 0.45, 2.58, 1.1));
  // ---------- courtyard: stone paving, low wall, shore ----------
  y.add(
    ground(-4.6, 9, -4.5, 9.7, 44, 40, (x, z) => 0.035 * (noise(x * 0.8, z * 0.8) - 0.5)),
    { color: 0xdcc3a2, r: 0.93, kind: KIND.slab },
  );
  y.add(box(0.42, 1.2, 14, 0.04), WHITE, T(-4.75, -0.47, 2.6));
  y.add(box(0.5, 0.09, 14.1, 0.02), stone, T(-4.75, 0.16, 2.6));
  y.add(box(3.3, 1.2, 0.42, 0.04), WHITE, T(-3.2, -0.47, -1.6));
  y.add(box(3.4, 0.09, 0.5, 0.02), stone, T(-3.2, 0.16, -1.6));
  // distant mountainous capes
  const nose = (x0, x1, z, h, s, color) =>
    y.add(
      surface(70, 16, (u, v) => {
        const x = lerp(x0, x1, u),
          e = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.6,
          t = h * e * (0.55 + 0.75 * fractalNoise(x * 0.11 + s, 2.2));
        return [x, -7 + t * v ** 0.75 + v * (1 - v) * 2.6 * (fractalNoise(x * 0.4, v * 5 + s) - 0.5), z - v * 11 + 3 * noise(x * 0.2, s)];
      }),
      { color, r: 1, kind: KIND.cliff, q: 0.8 },
    );
  nose(-66, -4, -118, 20, 3, 0x3c4a55);
  nose(-30, 70, -165, 24, 8, 0x4a5a68);
  // ---------- jugs and shrub ----------
  y.add(jug(1.35), CLAY, T(1.9, 0, 2.25));
  y.add(jug(0.92), CLAY, T(1.1, 0, 1.75));
  y.add(jug(0.7), CLAY, T(-2.08, 0, 1.4));
  y.add(jug(0.5), CLAY, T(-2.75, 0, 1.15));
  y.add(jug(1.05), CLAY, T(4.9, 0, 1.6));
  const green = [0.26, 0.38, 0.21],
    oliveTone = [0.2, 0.2, 0.32],
    count = (n) => Q.amount(n);
  B.shrub('wide', [1.1, 1.05, 1.75], [0.3, 0.32, 0.3], count(150), 0.22, green, 0.1);
  B.shrub('wide', [-2.08, 0.86, 1.4], [0.36, 0.34, 0.33], count(230), 0.2, green, 0.1);
  B.shrub('wide', [-2.75, 0.63, 1.15], [0.24, 0.22, 0.22], count(110), 0.16, [0.23, 0.42, 0.26], 0.1);
  B.shrub('wide', [4.9, 1.25, 1.6], [0.45, 0.45, 0.4], count(200), 0.22, green, 0.1);
  B.shrub('wide', [-1.72, 0.2, 0.1], [0.3, 0.3, 0.6], count(320), 0.25, [0.27, 0.34, 0.17], 0.09);
  B.shrub('wide', [-1.85, 0.2, -1.05], [0.4, 0.3, 0.36], count(260), 0.25, green, 0.09);
  // the tree behind the veranda
  const tn = twig(
      [
        [-1.4, 0, -2.6],
        [-1.3, 1.6, -2.7],
        [-0.9, 2.8, -2.8],
        [-0.4, 3.7, -2.8],
      ],
      0.17,
      0.06,
      18,
      7,
    ),
    PO = { color: 0x7d6a56, r: 0.95, kind: KIND.wood };
  y.add(tn.g, PO);
  for (const [a, b, c, R, n] of [
    [-0.8, 3.95, -2.8, 1.05, 620],
    [-2.0, 3.35, -2.7, 0.85, 440],
    [0.2, 4.05, -3.0, 0.7, 380],
    [-1.3, 4.6, -3, 0.7, 300],
  ])
    B.shrub('olive', [a, b, c], [R, R * 0.72, R * 0.8], count(n), 0.3, oliveTone, 0.12);
  // ---------- bougainvillea: twigs climbing the wall, clusters of flowers ----------
  const DRAG = 0.3; // the whole cluster to the left, so a narrow frame shows it too
  const chute = [
    [
      [2.75, 0, 0.35],
      [2.5, 1.2, 0.5],
      [1.9, 2.1, 1.1],
      [1.1, 2.75, 1.25],
    ],
    [
      [2.8, 0, 0.35],
      [3.0, 1.4, 0.4],
      [2.7, 2.5, 0.3],
      [2.85, 3.5, 0.22],
    ],
    [
      [2.9, 0, 0.4],
      [3.6, 1.1, 0.5],
      [4.2, 2.0, 0.4],
      [5.0, 2.5, 0.3],
    ],
  ];
  for (const n of chute) y.add(twig(n.map(([a, b, c]) => [a - DRAG, b, c]), 0.055, 0.018, 22, 6).g, PO);
  const TO = [
    [2.65, 1.45, 0.75, 0.7, 0.55],
    [3.0, 2.15, 0.55, 0.74, 0.48],
    [2.2, 2.35, 1.05, 0.56, 0.36],
    [1.5, 2.72, 1.22, 0.52, 0.24],
    [2.95, 2.75, 0.38, 0.6, 0.34],
    [3.7, 1.75, 0.7, 0.7, 0.5],
    [4.25, 2.35, 0.5, 0.7, 0.32],
    [3.35, 0.95, 0.95, 0.62, 0.46],
    [5.1, 2.55, 0.4, 0.62, 0.26],
    [3.75, 2.75, 0.35, 0.55, 0.26],
    [2.05, 1.85, 1.12, 0.34, 0.3],
    [5.9, 2.75, 0.32, 0.44, 0.2],
    [4.4, 1.35, 0.7, 0.42, 0.36],
    [1.0, 2.86, 1.2, 0.34, 0.15],
    [2.62, 3.12, 0.3, 0.26, 0.2],
  ];
  for (const [a, b, c, R, h] of TO) {
    const k = R * h * 6;
    B.shrub('wide', [a - DRAG, b, c - 0.06], [R * 0.92, h * 0.95, 0.36], count(130 * k), 0.17, [0.27, 0.42, 0.2], 0.1);
    B.shrub('flower', [a - DRAG, b, c + 0.03], [R, h, 0.42], count(330 * k), 0.145, [0.918, 0.8, 0.44], 0.18);
  }
  for (let i = 0; i < count(46); i++)
    B.add('flower', new V(lerp(1.7, 4.4, r()), 0.03, lerp(1.2, 3.4, r())), new V(0, 0.3, 1), 0.1, [0.905, 0.74, 0.42], 0.14, 2);
  const m = y.mesh(mat);
  G.add(m, ...B.meshes());
  // ---------- a near olive branch: follows the upper left corner of the frame ----------
  const branch = new THREE.Group(),
    ys = new Assemble(),
    S = new Leaves(mulberry32(9)),
    fruit = new THREE.SphereGeometry(0.021, 10, 8);
  const SH = [
    [
      [-0.5, 0.16, 0],
      [-0.1, 0.02, 0.02],
      [0.3, -0.1, 0],
      [0.72, -0.2, -0.02],
      [1.02, -0.36, 0],
    ],
    [
      [-0.1, 0.02, 0.02],
      [0.12, -0.18, 0.05],
      [0.26, -0.42, 0.04],
      [0.3, -0.7, 0.02],
    ],
    [
      [0.3, -0.1, 0],
      [0.52, -0.02, 0.05],
      [0.86, 0.02, 0.03],
      [1.2, -0.06, 0],
    ],
    [
      [-0.35, 0.1, 0],
      [-0.18, -0.16, -0.03],
      [-0.1, -0.48, 0],
      [-0.16, -0.8, 0.03],
    ],
    [
      [0.6, -0.17, 0],
      [0.7, -0.36, 0.03],
      [0.72, -0.56, 0.02],
    ],
  ];
  SH.forEach((n, k) => {
    const { g, K } = twig(n, k ? 0.014 : 0.03, 0.004, 22, 6);
    ys.add(g, PO);
    const p = new V(),
      t = new V(),
      q = new V(),
      e = k ? 17 : 24;
    for (let i = 2; i < e; i++)
      for (const s of [-1, 1]) {
        K.getPointAt(i / e, p);
        K.getTangentAt(i / e, t);
        q.set(t.y * s, -t.x * s, (r() - 0.4) * 0.9).addScaledVector(t, 0.75);
        S.add('olive', p, q, 0.2, [0.21, 0.26, 0.245], 0.12, 0.45);
        if (r() < 0.16)
          ys.add(
            fruit,
            { color: r() < 0.5 ? 0x4c5a22 : 0x2d2433, r: 0.35 },
            T(p.x + q.x * 0.05, p.y - 0.05, p.z + 0.02, 0, 0, 0, [1, 1.3, 1]),
          );
      }
  });
  branch.add(ys.mesh(mat, false), ...S.meshes(false));
  G.add(branch);
  const sky = buildSky({ top: 0x1c66c0, horizon: 0xaed4ec, sun, cloud: 0.45 }),
    water = sea(600, 420, { sun, far: 190, horizon: 0x5a9ccc, deep: 0x0a4a86, shallow: 0x1f7fa8 });
  water.position.set(-30, -7, -200);
  G.add(sky.m, water);
  return {
    G,
    branch,
    sun,
    ray: [0xffe6c2, 3.5],
    air: [0xcfe2ff, 0xc9a987, 0.72],
    fog: [0xa9c9e2, 24, 210],
    eye: new V(0, 1.62, 9.4),
    top: 5.98,
    topZ: -2.35,
    tag: 2.9,
    narrow: 0.05,
    wide: -0.45,
  };
}
