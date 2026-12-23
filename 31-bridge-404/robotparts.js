// Shapes of the robot: head, body, parts of the arms and legs
import * as THREE from 'three';
import { lerp } from '../shared/utils.js';
import { Assemble, uber, T, B, KIND, rotary, cylinder, box, ring, ball, capsule } from './materials.js';

const V = THREE.Vector3,
  PI = Math.PI;
export const MANUAL = [0.29, 0.3];

// ---------- head: polar coordinates from the center of the screen, so the edge of the screen is smooth ----------
const RX = 0.515,
  RY = 0.425,
  RZ = 0.455,
  EG = -0.1,
  dir = new V();
const surface = (th, a, k, o) => {
  dir.set(Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), Math.cos(th));
  const c = Math.cos(EG),
    s = Math.sin(EG),
    y = dir.y * c + dir.z * s,
    z = dir.z * c - dir.y * s;
  dir.y = y;
  dir.z = z;
  const q = 2.35,
    R = (Math.abs(dir.x / RX) ** q + Math.abs(dir.y / RY) ** q + Math.abs(dir.z / RZ) ** q) ** (-1 / q);
  return o.copy(dir).multiplyScalar(R * k);
};
const edge = (a) => (Math.abs(Math.cos(a) / 0.84) ** 2.9 + Math.abs(Math.sin(a) / 0.6) ** 2.9) ** (-1 / 2.9);
function poleGeo(rings, n = 96, hole = true) {
  // rings: a -> [theta, k]
  const p = [],
    ix = [],
    v = new V(),
    H = rings.length;
  for (const f of rings)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2,
        [t, k] = f(a);
      surface(t, a, k, v);
      p.push(v.x, v.y, v.z);
    }
  for (let j = 0; j < H - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      ix.push(a, a + n, b, b, a + n, b + n);
    }
  if (!hole) {
    surface(0, 0, rings[0](0)[1], v);
    p.push(v.x, v.y, v.z);
    for (let i = 0; i < n; i++) ix.push(H * n, i, (i + 1) % n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
export function buildHead(M) {
  const g = new THREE.Group(),
    y = new Assemble(),
    H = [
      (a) => [edge(a) - 0.012, 0.93],
      (a) => [edge(a), 0.955],
      (a) => [edge(a) + 0.012, 0.995],
      (a) => [edge(a) + 0.03, 1.014],
      (a) => [edge(a) + 0.055, 1.012],
      (a) => [edge(a) + 0.085, 1.0],
    ];
  for (let i = 1; i <= 36; i++)
    H.push((a) => {
      const b = edge(a) + 0.085;
      return [lerp(b, PI - 0.012, (i / 36) ** 0.92), 1];
    });
  y.add(poleGeo(H), B.head);
  y.add(poleGeo([(a) => [edge(a) - 0.02, 0.925], (a) => [edge(a) + 0.001, 0.94], (a) => [edge(a) + 0.01, 0.972]]), { ...B.bronze, color: 0x3c2a1c });
  for (const s of [-1, 1]) {
    // ears: a cover, a glowing ring, a bronze center
    const E = T(s * 0.488, -0.015, -0.045, 0, 0, (-s * PI) / 2);
    y.add(
      rotary(
        [
          [0.0, -0.06],
          [0.178, -0.06],
          [0.182, 0.012],
          [0.168, 0.034],
          [0.14, 0.036],
          [0.132, 0.016],
          [0, 0.016],
        ],
        48,
        0.01,
      ),
      B.white,
      E,
    );
    y.add(ring(0.121, 0.0145, 10, 48), B.ray, E.clone().multiply(T(0, 0.022, 0, PI / 2, 0, 0)));
    y.add(
      rotary(
        [
          [0, 0.046],
          [0.05, 0.046],
          [0.062, 0.034],
          [0.098, 0.03],
          [0.106, 0.012],
          [0, 0.0],
        ].reverse(),
        40,
        0.006,
      ),
      { ...B.bronze, color: 0x5a4632 },
      E,
    );
    for (let i = 0; i < 6; i++) y.add(ball(0.0075, 8, 6), B.gold, E.clone().multiply(T(Math.cos(i * 1.047) * 0.083, 0.034, Math.sin(i * 1.047) * 0.083)));
  }
  const v = new V();
  for (const a of [1.08, 2.06]) {
    surface(1.1, a, 1.003, v);
    y.add(capsule(0.011, 0.05, 4, 10), { ...B.bronze, color: 0xb0672a, e: 0.5 }, T(v.x, v.y, v.z, -0.75, 0, a > 1.5 ? 1.05 : -1.05));
  }
  y.add(cylinder(0.12, 0.1, 28), B.black, T(0, -0.42, -0.02));
  g.add(y.mesh(M));
  const face = new Assemble();
  face.add(
    poleGeo(
      [
        (a) => [edge(a) - 0.005, 0.938],
        (a) => [edge(a) * 0.94, 0.95],
        (a) => [edge(a) * 0.8, 0.957],
        (a) => [edge(a) * 0.6, 0.961],
        (a) => [edge(a) * 0.4, 0.963],
        (a) => [edge(a) * 0.2, 0.964],
      ].reverse(),
      96,
      false,
    ),
    { color: 0x05070a, r: 0.1, kind: KIND.screen, lacquer: 0.96 },
  );
  const yM = uber();
  g.add(face.mesh(yM));
  return { g, face: yM.userData.u };
}
export function buildBody(M) {
  const y = new Assemble(),
    z = [1, 1, 0.9];
  y.add(
    rotary(
      [
        [0, -0.265],
        [0.15, -0.262],
        [0.235, -0.2],
        [0.288, -0.09],
        [0.3, 0.03],
        [0.28, 0.14],
        [0.225, 0.225],
        [0.13, 0.262],
        [0, 0.265],
      ],
      56,
      0.06,
    ),
    B.white,
    T(0, 0, 0, 0, 0, 0, z),
  );
  y.add(
    rotary(
      [
        [0.1, 0.245],
        [0.135, 0.262],
        [0.12, 0.33],
        [0.0, 0.33],
      ],
      32,
      0.01,
    ),
    B.black,
  );
  y.add(
    rotary(
      [
        [0, -0.31],
        [0.15, -0.31],
        [0.215, -0.262],
        [0.225, -0.215],
        [0.1, -0.2],
      ],
      40,
      0.012,
    ),
    B.black,
    T(0, 0, 0, 0, 0, 0, z),
  );
  for (const [Y, R] of [
    [-0.145, 0.272],
    [0.175, 0.2705],
  ])
    y.add(ring(R, 0.0045, 6, 64), { ...B.bronze, color: 0x4a3626 }, T(0, Y, 0, PI / 2, 0, 0, [1, 0.9, 1]));
  // the opening in the chest: the magnifier comes out here
  const P = T(0, 0.02, 0.25, PI / 2 - 0.04, 0, 0);
  y.add(
    rotary(
      [
        [0.095, -0.03],
        [0.142, -0.02],
        [0.148, 0.016],
        [0.134, 0.03],
        [0.116, 0.03],
        [0.11, 0.01],
        [0.095, 0.0],
      ],
      48,
      0.006,
    ),
    B.bronze,
    P,
  );
  y.add(ring(0.1035, 0.0105, 8, 48), B.ray, P.clone().multiply(T(0, 0.016, 0, PI / 2, 0, 0)));
  y.add(cylinder(0.1, 0.02, 36), { ...B.black, r: 0.4 }, P.clone().multiply(T(0, -0.008, 0)));
  for (let i = 0; i < 8; i++)
    y.add(
      box(0.014, 0.012, 0.036, 0.004, 1),
      B.gold,
      P.clone().multiply(T(Math.cos((i * PI) / 4) * 0.064, 0.008, Math.sin((i * PI) / 4) * 0.064, 0, (-i * PI) / 4 + PI / 2, 0)),
    );
  y.add(
    rotary(
      [
        [0, 0.03],
        [0.022, 0.03],
        [0.034, 0.012],
        [0.036, 0],
        [0, 0],
      ].reverse(),
      24,
      0.004,
    ),
    B.gold,
    P,
  );
  // the backpack and the cable hook on the belt
  y.add(box(0.3, 0.27, 0.12, 0.045), B.white, T(0, 0.03, -0.27));
  y.add(box(0.2, 0.05, 0.13, 0.015), B.black, T(0, 0.05, -0.275));
  for (const s of [-1, 1]) y.add(cylinder(0.022, 0.2, 16), B.bronze, T(s * 0.115, 0.03, -0.335));
  y.add(box(0.1, 0.05, 0.05, 0.014), B.bronze, T(0, -0.205, 0.222));
  y.add(ring(0.048, 0.011, 8, 28), B.bronze, T(0, -0.232, 0.262, 0.5, 0, 0));
  for (const s of [-1, 1]) y.add(ball(0.095, 24, 16), B.black, T(s * 0.265, 0.185, 0));
  const o = y.mesh(M);
  return o;
}
// bones run along -y and start at 0
export function shoulderGeo(s) {
  const y = new Assemble();
  y.add(ball(0.082, 24, 16), B.ash);
  y.add(
    rotary(
      [
        [0, -0.07],
        [0.062, -0.07],
        [0.092, -0.02],
        [0.094, 0.05],
        [0.06, 0.095],
        [0, 0.1],
      ],
      32,
      0.02,
    ),
    B.white,
    T(s * 0.02, -0.015, 0),
  );
  y.add(cylinder(0.04, 0.16, 20), B.black, T(0, -0.15, 0));
  for (const h of [-0.13, -0.165, -0.2]) y.add(ring(0.043, 0.008, 8, 24), B.ash, T(0, h, 0, PI / 2));
  return y;
}
export function wristGeo() {
  const y = new Assemble(),
    h = -MANUAL[1];
  y.add(ball(0.062, 22, 14), B.ash);
  y.add(cylinder(0.03, 0.135, 18), B.bronze, T(0, 0, 0, 0, 0, PI / 2));
  y.add(
    rotary(
      [
        [0, h + 0.035],
        [0.064, h + 0.035],
        [0.088, h + 0.075],
        [0.09, h + 0.16],
        [0.07, -0.045],
        [0.045, -0.03],
        [0, -0.03],
      ],
      36,
      0.014,
    ),
    B.white,
  );
  y.add(ring(0.0885, 0.004, 6, 40), { ...B.bronze, color: 0x4a3626 }, T(0, h + 0.115, 0, PI / 2));
  y.add(cylinder(0.046, 0.06, 22), B.black, T(0, h + 0.02, 0));
  return y;
}
export function palmGeo() {
  const y = new Assemble();
  y.add(ball(0.05, 20, 14), B.black);
  y.add(box(0.105, 0.085, 0.056, 0.024), B.white, T(0, -0.045, -0.012));
  y.add(box(0.092, 0.07, 0.03, 0.012), B.black, T(0, -0.047, 0.022));
  return y;
}
export const fingerGeo = (detail) => {
  const y = new Assemble(),
    L = detail ? 0.04 : 0.038;
  for (const x of [-0.036, 0, 0.036]) {
    y.add(capsule(detail ? 0.0165 : 0.0175, L * 0.7, 6, 12), detail ? B.white : B.ash, T(x, -L / 2 - 0.004, 0));
    if (!detail) y.add(cylinder(0.0155, 0.034, 12), B.black, T(x, 0, 0, 0, 0, PI / 2));
  }
  return y;
};
export function thumbGeo() {
  const y = new Assemble();
  y.add(capsule(0.018, 0.026, 6, 12), B.ash, T(0, -0.018, 0));
  y.add(capsule(0.0175, 0.03, 6, 12), B.white, T(0, -0.055, 0.008, -0.25));
  return y;
}
export function countGeo() {
  const y = new Assemble();
  y.add(ball(0.074, 22, 14), B.ash);
  y.add(capsule(0.06, 0.09, 8, 22), B.black, T(0, -0.09, 0));
  y.add(
    rotary(
      [
        [0, -0.15],
        [0.066, -0.15],
        [0.086, -0.1],
        [0.08, -0.03],
        [0.05, 0],
        [0, 0],
      ],
      28,
      0.012,
    ),
    B.white,
    T(0, 0.01, 0),
  );
  return y;
}
export function shinGeo() {
  const y = new Assemble();
  y.add(ball(0.06, 20, 14), B.ash);
  y.add(
    rotary(
      [
        [0, -0.175],
        [0.105, -0.175],
        [0.112, -0.13],
        [0.096, -0.055],
        [0.07, -0.012],
        [0, -0.005],
      ],
      36,
      0.016,
    ),
    B.white,
  );
  y.add(ring(0.1075, 0.005, 6, 40), { ...B.bronze, color: 0x4a3626 }, T(0, -0.125, 0, PI / 2));
  return y;
}
export function soleGeo() {
  const y = new Assemble();
  y.add(
    rotary(
      [
        [0, -0.012],
        [0.108, -0.012],
        [0.122, 0.018],
        [0.116, 0.062],
        [0.09, 0.088],
        [0, 0.09],
      ],
      40,
      0.014,
    ),
    B.white,
    T(0, 0, 0.025, 0, 0, 0, [1, 1, 1.28]),
  );
  y.add(
    rotary(
      [
        [0, -0.045],
        [0.118, -0.045],
        [0.127, -0.028],
        [0.124, -0.006],
        [0, -0.004],
      ],
      40,
      0.008,
    ),
    B.black,
    T(0, 0, 0.025, 0, 0, 0, [1, 1, 1.28]),
  );
  return y;
}
