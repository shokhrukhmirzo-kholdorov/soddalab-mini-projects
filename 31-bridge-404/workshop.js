// Open workshop on the servo island: an arch, lamps, a table, a board and tools
import * as THREE from 'three';
import { Assemble, uber, T, B, KIND, rotary, cylinder, box, ring, ball } from './materials.js';
import { STAND_AT } from './place.js';
const PI = Math.PI,
  V = THREE.Vector3;
export const CAM_SIDE = 0.22; // where the robot faces at the end (yaw); the camera is on that side too

export function buildWorkshop(scene, M) {
  const y = new Assemble(),
    G = new THREE.Group();
  G.position.copy(STAND_AT);
  G.rotation.y = CAM_SIDE;
  scene.add(G); // z+ : towards the camera
  const H = 0.36,
    W = 2.1,
    Z = 1.02;
  // table
  for (let i = 0; i < 3; i++) y.add(box(W, 0.055, 0.17, 0.01), { ...B.wood, color: [0x8d6240, 0x9c7049, 0x855a3a][i] }, T(0.25, H, Z - 0.18 + i * 0.178));
  y.add(box(W * 0.96, 0.1, 0.04, 0.008), { ...B.wood, color: 0x6b4a30 }, T(0.25, H - 0.07, Z + 0.22));
  for (const x of [-0.72, 1.22])
    for (const z of [-0.18, 0.18]) {
      y.add(box(0.09, H + 0.05, 0.09, 0.01), { ...B.wood, color: 0x6b4a30 }, T(x, H / 2 - 0.05, Z + z));
      y.add(box(0.105, 0.05, 0.105, 0.006), B.bronze, T(x, H - 0.06, Z + z));
    }
  // board: a large chip in the middle
  const t = H + 0.042,
    P = T(0.52, t, Z + 0.04, 0, -0.16, 0),
    qo = (g, b, x, h, z, ...r) => y.add(g, b, P.clone().multiply(T(x, h, z, ...r)));
  qo(box(0.8, 0.026, 0.4, 0.008), { color: 0x0f4a2a, r: 0.38, kind: KIND.circuitBoard, lacquer: 0.6 }, 0, 0, 0);
  qo(box(0.2, 0.032, 0.2, 0.006), { color: 0x141518, r: 0.45 }, 0, 0.034, 0);
  qo(box(0.105, 0.006, 0.105, 0.002, 1), { ...B.bronze, color: 0x6c4c38 }, 0, 0.052, 0);
  for (let i = 0; i < 40; i++) {
    const s = i % 4,
      a = -0.085 + Math.floor(i / 4) * 0.019;
    qo(box(s < 2 ? 0.008 : 0.034, 0.01, s < 2 ? 0.034 : 0.008, 0.002, 1), B.gold, s < 2 ? a : s === 2 ? 0.112 : -0.112, 0.018, s < 2 ? (s ? 0.112 : -0.112) : a);
  }
  for (const [x, z, h, r] of [
    [0.3, -0.1, 0.15, 0.045],
    [0.3, 0.02, 0.15, 0.045],
    [0.2, -0.14, 0.1, 0.03],
    [-0.32, 0.13, 0.07, 0.026],
  ]) {
    qo(cylinder(r, h, 28, 0.006), { color: 0x20242c, r: 0.35, lacquer: 0.6 }, x, 0.012 + h / 2, z);
    qo(cylinder(r * 0.86, 0.006, 28, 0.002), B.steel, x, 0.014 + h, z);
  }
  for (const [x, z, a, c] of [
    [-0.3, -0.1, 0, 0xc89a48],
    [-0.22, 0.1, 0, 0x1b1c20],
    [-0.18, -0.13, PI / 2, 0xc89a48],
    [0.18, 0.13, 0, 0x1b1c20],
    [0.34, 0.14, PI / 2, 0xa9713a],
    [-0.34, 0.02, PI / 2, 0x1b1c20],
  ]) {
    qo(box(0.06, 0.03, 0.034, 0.004), { color: c, r: 0.45, m: c === 0x1b1c20 ? 0 : 0.7 }, x, 0.026, z, 0, a, 0);
    for (const s of [-1, 1]) qo(box(0.012, 0.032, 0.037, 0.003, 1), B.steel, x + (a ? 0 : s * 0.028), 0.026, z + (a ? s * 0.028 : 0), 0, a, 0);
  }
  for (const x of [-0.37, 0.37]) for (const z of [-0.17, 0.17]) qo(ring(0.012, 0.004, 6, 18), B.gold, x, 0.014, z, PI / 2);
  // tools: a screwdriver, a wrench and a pot of screws
  y.add(
    rotary(
      [
        [0, 0],
        [0.03, 0.01],
        [0.036, 0.06],
        [0.03, 0.14],
        [0.018, 0.16],
        [0, 0.16],
      ],
      20,
      0.006,
    ),
    { color: 0xe0761a, r: 0.35, lacquer: 0.7 },
    T(-0.56, t + 0.022, Z + 0.1, 0, 0.5, PI / 2),
  );
  y.add(cylinder(0.009, 0.22, 12), B.steel, T(-0.82, t + 0.022, Z - 0.04, 0, 0.5, PI / 2));
  y.add(
    rotary(
      [
        [0, 0],
        [0.075, 0],
        [0.088, 0.09],
        [0.08, 0.09],
        [0.07, 0.015],
        [0, 0.015],
      ],
      28,
      0.004,
    ),
    B.bronze,
    T(1.1, t - 0.012, Z + 0.06),
  );
  for (let i = 0; i < 12; i++)
    y.add(
      cylinder(0.014, 0.012, 8, 0.002),
      B.steel,
      T(1.1 + Math.cos(i * 2.4) * 0.045 * Math.sqrt(i / 12), t + 0.03 + (i % 3) * 0.012, Z + 0.06 + Math.sin(i * 2.4) * 0.045 * Math.sqrt(i / 12), i, i * 2, 0),
    );
  // arch: two posts, a bow and hanging lamps behind the robot
  const X0 = -1.15,
    X1 = 1.75,
    Zb = -1.15,
    curve = (a, b, h, r) => {
      const c = new THREE.CatmullRomCurve3([
        new V(...a),
        new V(a[0] * 0.97 + b[0] * 0.03, a[1] + h * 0.55, a[2]),
        new V((a[0] + b[0]) / 2, a[1] + h, (a[2] + b[2]) / 2),
        new V(b[0] * 0.97 + a[0] * 0.03, b[1] + h * 0.55, b[2]),
        new V(...b),
      ]);
      y.add(new THREE.TubeGeometry(c, 60, r, 10), { ...B.wood, color: 0x7a5638 });
      return c;
    };
  for (const x of [X0, X1]) {
    y.add(box(0.15, 1.75, 0.15, 0.02), { ...B.wood, color: 0x7a5638 }, T(x, 0.8, Zb));
    y.add(box(0.21, 0.1, 0.21, 0.015), B.bronze, T(x, 0.02, Zb));
    y.add(box(0.19, 0.07, 0.19, 0.012), B.bronze, T(x, 1.62, Zb));
  }
  const arc = curve([X0, 1.62, Zb], [X1, 1.62, Zb], 0.85, 0.075);
  curve([X0, 1.3, Zb], [X1, 1.3, Zb], 0.82, 0.035);
  y.add(box(X1 - X0, 0.07, 0.1, 0.012), { ...B.wood, color: 0x6b4a30 }, T((X0 + X1) / 2, 0.52, Zb));
  const lamp = [];
  for (const u of [0.24, 0.5, 0.76]) {
    const p = arc.getPoint(u),
      h = 0.26 + (u === 0.5 ? 0.1 : 0);
    y.add(cylinder(0.008, h, 8), B.black, T(p.x, p.y - h / 2, p.z));
    y.add(
      rotary(
        [
          [0.15, -0.1],
          [0.155, -0.092],
          [0.115, -0.03],
          [0.045, 0],
          [0.03, 0.04],
          [0, 0.04],
        ],
        32,
        0.005,
      ),
      B.bronze,
      T(p.x, p.y - h, p.z),
    );
    y.add(
      rotary(
        [
          [0.045, 0],
          [0.112, -0.03],
          [0.148, -0.1],
          [0.15, -0.1],
        ].reverse(),
        32,
        0.003,
      ),
      { color: 0xffd9a0, r: 0.5, e: 0.5 },
      T(p.x, p.y - h - 0.003, p.z),
    );
    y.add(ball(0.052, 18, 12), { color: 0xffc070, r: 0.4, e: 5 }, T(p.x, p.y - h - 0.07, p.z));
    lamp.push(new V(p.x, p.y - h - 0.1, p.z));
  }
  // glowing flask and jars on a shelf
  for (const [x, h] of [
    [-0.78, 0.3],
    [-0.55, 0.24],
  ]) {
    y.add(cylinder(0.062, 0.04, 26), B.bronze, T(x, 0.575, Zb));
    y.add(cylinder(0.046, h, 24), { color: 0xffa038, r: 0.25, e: 1.5, lacquer: 0.8 }, T(x, 0.59 + h / 2, Zb));
    y.add(cylinder(0.062, 0.04, 26), B.bronze, T(x, 0.6 + h, Zb));
    y.add(
      rotary(
        [
          [0, 0],
          [0.03, 0],
          [0.02, 0.05],
          [0, 0.06],
        ],
        16,
        0.004,
      ),
      B.ash,
      T(x, 0.62 + h, Zb),
    );
  }
  for (const [x, r, h] of [
    [1.05, 0.13, 0.26],
    [1.36, 0.1, 0.2],
  ]) {
    y.add(
      rotary(
        [
          [0, 0],
          [r * 0.9, 0],
          [r, h * 0.3],
          [r, h * 0.7],
          [r * 0.9, h],
          [0, h],
        ],
        28,
        0.012,
      ),
      { ...B.wood, color: 0x8d6240 },
      T(x, 0.56, Zb),
    );
    for (const k of [0.14, 0.5, 0.86]) y.add(ring(r * 1.0, 0.01, 8, 30), B.bronze, T(x, 0.56 + h * k, Zb, PI / 2));
    y.add(ring(0.05, 0.01, 8, 20, PI), B.ash, T(x, 0.56 + h, Zb));
  }
  G.add(y.mesh(M));
  return { G, lamp };
}
