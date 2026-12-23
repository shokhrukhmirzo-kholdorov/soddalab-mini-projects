// Objects of the other lessons: the series coil and so on. All in one material
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assemble, T, B, KIND, rotary, cylinder, box, ring, ball } from './materials.js';
import { ISLAND, PLATFORM } from './place.js';
const PI = Math.PI,
  V = THREE.Vector3;

function spool(y) {
  // copper wire wound around a ring core, on a board
  y.add(box(1.12, 0.05, 1.0, 0.02), { color: 0x14502f, r: 0.42, kind: KIND.circuitBoard, lacquer: 0.5 }, T(0, 0.03, 0));
  y.add(ring(0.29, 0.135, 18, 60), { color: 0x34363a, r: 0.8 }, T(0, 0.25, 0, PI / 2, 0, 0, [1, 1, 1.12]));
  const n = 44;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + 0.07;
    y.add(
      ring(0.165, 0.0205, 8, 22),
      { color: 0xc8713a, r: 0.28, m: 1, kind: KIND.metal, lacquer: 0.4 },
      T(Math.cos(a) * 0.29, 0.25, Math.sin(a) * 0.29, 0, -a, 0, [1, 1.12, 1]),
    );
  }
  for (const s of [-1, 1]) {
    y.add(
      rotary(
        [
          [0, 0],
          [0.05, 0],
          [0.046, 0.02],
          [0.02, 0.05],
          [0, 0.055],
        ],
        18,
        0.006,
      ),
      B.steel,
      T(s * 0.42, 0.05, 0.4),
    );
    y.add(cylinder(0.02, 0.22, 12), { color: 0xc8713a, r: 0.3, m: 1, kind: KIND.metal }, T(s * 0.4, 0.13, 0.37, 0.35, 0, s * 0.25));
  }
  for (const [x, z, c] of [
    [0.44, -0.36, 0x1a1a1c],
    [-0.44, -0.34, 0x7a5a30],
    [0, 0.43, 0x1a1a1c],
  ]) {
    y.add(box(0.13, 0.05, 0.08, 0.008), { color: c, r: 0.5 }, T(x, 0.075, z));
    for (const s of [-1, 1]) y.add(box(0.025, 0.052, 0.084, 0.006), B.steel, T(x + s * 0.06, 0.075, z));
  }
}
const MAKE = {
  spool,
  chain(y) {
    y.add(box(1.0, 0.18, 0.56, 0.05), B.black, T(0, 0.1, 0));
    for (const s of [-1, 1]) {
      y.add(
        rotary(
          [
            [0, -0.36],
            [0.105, -0.36],
            [0.105, 0.3],
            [0, 0.3],
          ],
          32,
          0.012,
        ),
        { color: 0xc4622a, r: 0.3, m: 0.6, lacquer: 0.7 },
        T(0.03 * s, 0.26, s * 0.13, 0, 0, (PI / 2) * s),
      );
      y.add(
        rotary(
          [
            [0, -0.362],
            [0.106, -0.362],
            [0.106, -0.12],
            [0, -0.12],
          ],
          32,
          0.008,
        ),
        { color: 0x222326, r: 0.35, lacquer: 0.6 },
        T(0.03 * s, 0.26, s * 0.13, 0, 0, (PI / 2) * s),
      );
      y.add(cylinder(0.04, 0.05, 20), B.steel, T(0.03 * s - s * 0.33, 0.26, s * 0.13, 0, 0, PI / 2));
    }
    y.add(cylinder(0.07, 0.16, 20), B.ash, T(0.36, 0.42, 0));
    y.add(ball(0.15, 24, 18), { color: 0xffd9a0, r: 0.1, e: 1.2, lacquer: 0.9 }, T(0.36, 0.6, 0));
  },
  led(y) {
    const q = { color: 0xe0262a, r: 0.18, lacquer: 0.95, e: 0.55 };
    y.add(
      rotary(
        [
          [0, 0.34],
          [0.25, 0.34],
          [0.25, 0.41],
          [0.2, 0.42],
          [0.2, 0.66],
          [0.17, 0.79],
          [0.09, 0.87],
          [0, 0.895],
        ],
        40,
        0.012,
      ),
      q,
    );
    y.add(box(0.045, 0.42, 0.045, 0.006, 1), B.steel, T(-0.07, 0.15, 0));
    y.add(box(0.045, 0.42, 0.045, 0.006, 1), B.steel, T(0.07, 0.15, 0));
    y.add(box(0.9, 0.06, 0.6, 0.02), { color: 0x14502f, r: 0.42, kind: KIND.circuitBoard, lacquer: 0.5 }, T(0, 0.03, 0));
  },
  resistor(y) {
    const R = T(0, 0.34, 0, 0, 0, PI / 2);
    y.add(
      rotary(
        [
          [0, -0.36],
          [0.13, -0.36],
          [0.17, -0.3],
          [0.15, -0.18],
          [0.13, -0.12],
          [0.13, 0.12],
          [0.15, 0.18],
          [0.17, 0.3],
          [0.13, 0.36],
          [0, 0.36],
        ],
        36,
        0.02,
      ),
      { color: 0xd8b98a, r: 0.45, lacquer: 0.5 },
      R,
    );
    for (const [h, c, k] of [
      [-0.25, 0xb01c1c, 0.171],
      [-0.09, 0xb01c1c, 0.137],
      [0.05, 0x5a3418, 0.137],
      [0.25, 0xd0a03a, 0.171],
    ])
      y.add(cylinder(k, 0.055, 36, 0.003), { color: c, r: 0.4, lacquer: 0.5 }, T(0, 0.34, 0, 0, 0, PI / 2).multiply(T(0, h, 0)));
    for (const s of [-1, 1]) {
      y.add(cylinder(0.022, 0.22, 14), B.steel, T(s * 0.44, 0.34, 0, 0, 0, PI / 2));
      y.add(cylinder(0.022, 0.34, 14), B.steel, T(s * 0.54, 0.18, 0));
    }
    y.add(box(1.3, 0.06, 0.6, 0.02), { color: 0x14502f, r: 0.42, kind: KIND.circuitBoard, lacquer: 0.5 }, T(0, 0.03, 0));
  },
  knob(y) {
    y.add(box(0.66, 0.26, 0.66, 0.04), { color: 0x26282d, r: 0.5, lacquer: 0.3 }, T(0, 0.16, 0));
    y.add(box(0.62, 0.03, 0.62, 0.01), B.steel, T(0, 0.3, 0));
    y.add(
      rotary(
        [
          [0, 0.3],
          [0.21, 0.3],
          [0.21, 0.47],
          [0.17, 0.5],
          [0, 0.5],
        ],
        40,
        0.016,
      ),
      { color: 0x1fa15a, r: 0.35, lacquer: 0.7 },
    );
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        y.add(cylinder(0.035, 0.03, 16), B.ash, T(a * 0.24, 0.32, b * 0.24));
        y.add(box(0.05, 0.16, 0.09, 0.01), B.steel, T(a * 0.35, 0.07, b * 0.2));
      }
  },
  distance(y) {
    y.add(box(1.15, 0.52, 0.06, 0.02), { color: 0x1b4d9c, r: 0.42, lacquer: 0.5 }, T(0, 0.36, 0));
    for (const s of [-1, 1]) {
      const R = T(s * 0.33, 0.38, 0.03, PI / 2);
      y.add(
        rotary(
          [
            [0, 0],
            [0.205, 0],
            [0.205, 0.22],
            [0.185, 0.24],
            [0.165, 0.22],
            [0.165, 0.19],
            [0, 0.19],
          ],
          44,
          0.008,
        ),
        B.steel,
        R,
      );
      y.add(cylinder(0.16, 0.02, 36), { color: 0x2a2c30, r: 0.8 }, R.clone().multiply(T(0, 0.195, 0)));
      y.add(ring(0.09, 0.01, 8, 30), B.ash, R.clone().multiply(T(0, 0.206, 0, PI / 2)));
    }
    for (let i = 0; i < 4; i++) y.add(box(0.022, 0.2, 0.022, 0.004, 1), B.gold, T(-0.09 + i * 0.06, 0.06, 0.02));
    y.add(box(0.14, 0.1, 0.05, 0.02), B.steel, T(0, 0.52, 0.04));
    y.add(box(0.8, 0.05, 0.5, 0.02), B.black, T(0, 0.02, 0));
  },
  wheelRobot(y) {
    const R = T(0, 0.46, 0, PI / 2);
    y.add(
      rotary(
        [
          [0.3, -0.13],
          [0.42, -0.13],
          [0.45, -0.08],
          [0.45, 0.08],
          [0.42, 0.13],
          [0.3, 0.13],
        ],
        60,
        0.02,
      ),
      { color: 0x1d1e21, r: 0.85 },
      R,
    );
    for (let i = 0; i < 30; i++)
      y.add(
        box(0.05, 0.25, 0.035, 0.008, 1),
        { color: 0x1d1e21, r: 0.9 },
        R.clone().multiply(T(Math.cos((i * PI) / 15) * 0.452, 0, Math.sin((i * PI) / 15) * 0.452, 0, (-i * PI) / 15, 0)),
      );
    y.add(
      rotary(
        [
          [0.27, -0.12],
          [0.31, -0.12],
          [0.31, 0.12],
          [0.27, 0.12],
        ],
        48,
        0.008,
      ),
      { color: 0xf0b32a, r: 0.4, lacquer: 0.6 },
      R,
    );
    for (let i = 0; i < 5; i++)
      y.add(
        box(0.3, 0.09, 0.07, 0.02),
        { color: 0xf0b32a, r: 0.4, lacquer: 0.6 },
        R.clone().multiply(T(Math.cos(i * 1.2566) * 0.15, 0, Math.sin(i * 1.2566) * 0.15, 0, -i * 1.2566, 0)),
      );
    y.add(cylinder(0.08, 0.28, 28), B.steel, R);
    y.add(box(0.46, 0.24, 0.22, 0.03), { color: 0xf0b32a, r: 0.4, lacquer: 0.5 }, T(0.16, 0.46, -0.26));
    y.add(cylinder(0.1, 0.26, 24), B.steel, T(0.5, 0.46, -0.26, 0, 0, PI / 2));
    for (const s of [-1, 1]) y.add(box(0.1, 0.1, 0.34, 0.02), B.wood, T(s * 0.3, 0.05, 0));
  },
};
// platforms and objects share one mesh; the servo is separate because the robot lifts it
export function buildObjects(scene, M) {
  const y = new Assemble(),
    r = mulberry32(12),
    place = {};
  for (const id in ISLAND) {
    const { p, r: R } = ISLAND[id],
      S = id === 'servo',
      w = S ? 0.92 : 0.82;
    y.add(
      rotary(
        [
          [0, -0.1],
          [w * 1.12, -0.1],
          [w * 1.08, PLATFORM * 0.35],
          [w, PLATFORM * 0.42],
          [w * 0.98, PLATFORM * 0.9],
          [w * 0.92, PLATFORM],
          [0, PLATFORM],
        ],
        10,
        0.025,
      ),
      { ...B.stone, color: 0x9d907f },
      T(p.x, p.y, p.z, 0, r() * 3, 0),
    );
    y.add(ring(w * 0.8, 0.014, 8, 60), { color: 0xff9a34, r: 0.5, e: 0.7 }, T(p.x, p.y + PLATFORM + 0.002, p.z, PI / 2));
    if (!S) {
      const b = new Assemble();
      MAKE[id](b);
      const a = Math.atan2(-0.5 - p.x, 5 - p.z) + (id === 'spool' ? 0.15 : 0.1),
        m = T(p.x, p.y + PLATFORM, p.z, 0, a, 0, id === 'spool' ? 1.12 : 1.15),
        n = b.geo(),
        k = y.p.length / 3,
        v = new V(),
        nm = new THREE.Matrix3().getNormalMatrix(m);
      for (let i = 0; i < b.p.length; i += 3) {
        v.set(b.p[i], b.p[i + 1], b.p[i + 2]).applyMatrix4(m);
        y.p.push(v.x, v.y, v.z);
        v.set(b.n[i], b.n[i + 1], b.n[i + 2])
          .applyMatrix3(nm)
          .normalize();
        y.n.push(v.x, v.y, v.z);
      }
      y.c.push(...b.c);
      y.x.push(...b.x);
      y.i.push(...b.i.map((q) => q + k));
      n.dispose();
    }
    place[id] = new V(p.x, p.y + PLATFORM + 0.35, p.z);
    void R;
  }
  scene.add(y.mesh(M));
  return place;
}
