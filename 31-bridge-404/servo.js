// Servo motor: casing, ears, gearbox, socket and a turning bracket
import * as THREE from 'three';
import { Assemble, uber, T, B, rotary, cylinder, box, ring } from './materials.js';

const PI = Math.PI,
  V = THREE.Vector3;

// servo: length .62 (x), width .31 (z), height .58; the axis is off to the left, the bracket has holes at its end
export function buildServo() {
  const M = uber(),
    G = new THREE.Group(),
    y = new Assemble(),
    L = 0.62,
    W = 0.31,
    H = 0.54,
    screw = (x, h, z, r = 0.017) => {
      y.add(
        rotary(
          [
            [0, 0],
            [r, 0],
            [r, 0.006],
            [r * 0.7, 0.011],
            [0, 0.011],
          ],
          18,
          0.002,
        ),
        B.steel,
        T(x, h, z),
      );
      y.add(box(r * 1.3, 0.004, r * 0.26, 0.001, 1), B.black, T(x, h + 0.0105, z, 0, 0.6, 0));
    };
  y.add(box(L, H * 0.7, W, 0.018), B.blue, T(0, -0.02, 0));
  y.add(box(L * 1.004, 0.065, W * 1.008, 0.014), { ...B.blue, color: 0x0c2f7c }, T(0, -H / 2 + 0.012, 0));
  y.add(box(L * 1.004, 0.085, W * 1.008, 0.016), B.blue, T(0, 0.195, 0));
  for (const h of [-0.21, 0.15]) y.add(box(L * 0.99, 0.006, W * 0.99, 0.002, 1), B.black, T(0, h, 0));
  for (const s of [-1, 1]) {
    // mounting ears with screw holes and ribs
    y.add(box(0.105, 0.036, W * 0.94, 0.01), B.blue, T(s * (L / 2 + 0.045), 0.118, 0));
    y.add(box(0.06, 0.07, 0.02, 0.006), B.blue, T(s * (L / 2 + 0.025), 0.088, 0));
    for (const z of [-0.095, 0.095]) {
      y.add(
        rotary(
          [
            [0.016, -0.021],
            [0.03, -0.021],
            [0.03, 0.021],
            [0.016, 0.021],
          ],
          24,
          0.004,
        ),
        B.gold,
        T(s * (L / 2 + 0.055), 0.118, z),
      );
      screw(s * (L / 2 + 0.055), 0.122, z, 0.02);
    }
    for (const z of [-1, 1]) {
      screw(s * (L / 2 - 0.035), 0.236, z * (W / 2 - 0.035), 0.015);
      y.add(cylinder(0.014, 0.02, 14), B.steel, T(s * (L / 2 - 0.035), -H / 2 - 0.024, z * (W / 2 - 0.035)));
    }
  }
  const ox = -0.145; // output shaft and the top of the gearbox
  y.add(
    rotary(
      [
        [0, 0.23],
        [0.135, 0.23],
        [0.135, 0.275],
        [0.118, 0.287],
        [0, 0.287],
      ],
      44,
      0.006,
    ),
    B.blue,
    T(ox, 0, 0),
  );
  y.add(
    rotary(
      [
        [0, 0.23],
        [0.075, 0.23],
        [0.075, 0.268],
        [0, 0.268],
      ],
      32,
      0.006,
    ),
    B.blue,
    T(ox + 0.17, 0, 0),
  );
  y.add(
    rotary(
      [
        [0, 0.28],
        [0.078, 0.28],
        [0.078, 0.312],
        [0, 0.312],
      ],
      36,
      0.005,
    ),
    { ...B.blue, color: 0x0c2f7c },
    T(ox, 0, 0),
  );
  y.add(cylinder(0.045, 0.06, 26), B.gold, T(ox, 0.325, 0));
  for (let i = 0; i < 20; i++)
    y.add(box(0.006, 0.034, 0.008, 0.001, 1), B.gold, T(ox + Math.cos((i * PI) / 10) * 0.046, 0.328, Math.sin((i * PI) / 10) * 0.046, 0, (-i * PI) / 10, 0));
  // the label and the socket (left side, -x)
  y.add(box(0.3, 0.14, 0.004, 0.002, 1), { color: 0xd9dde6, r: 0.4, m: 0.3 }, T(0.02, -0.03, W / 2 + 0.001));
  for (let i = 0; i < 3; i++) y.add(box(0.2 - i * 0.05, 0.014, 0.003, 0.001, 1), { color: 0x16264f, r: 0.6 }, T(-0.01 - i * 0.025, 0.005 - i * 0.032, W / 2 + 0.0035));
  const R = T(-L / 2 - 0.004, -0.09, 0, 0, 0, PI / 2);
  y.add(
    rotary(
      [
        [0.045, -0.01],
        [0.082, -0.01],
        [0.082, 0.03],
        [0.066, 0.044],
        [0.045, 0.044],
      ],
      36,
      0.005,
    ),
    B.bronze,
    R,
  );
  y.add(cylinder(0.046, 0.02, 28), B.black, R);
  G.add(y.mesh(M));
  const resolve = new Assemble();
  resolve.add(ring(0.094, 0.011, 10, 44), { color: 0xff8a1c, r: 0.4, e: 1 }, R.clone().multiply(T(0, 0.012, 0, PI / 2)));
  const hM = uber({ e: 0 });
  G.add(resolve.mesh(hM, false));
  // bracket: one arm with holes
  const sh = new THREE.Shape(),
    n = 40,
    a0 = 0.092,
    b0 = 0.052,
    D = 0.33;
  for (let i = 0; i <= n; i++) {
    const a = PI / 2 + (i / n) * PI;
    sh.lineTo(Math.cos(a) * a0, Math.sin(a) * a0);
  }
  for (let i = 0; i <= n; i++) {
    const a = -PI / 2 + (i / n) * PI;
    sh.lineTo(D + Math.cos(a) * b0, Math.sin(a) * b0);
  }
  sh.closePath();
  for (const [x, r] of [
    [0, 0.03],
    [0.125, 0.024],
    [0.195, 0.02],
    [0.262, 0.02],
    [0.33, 0.02],
  ]) {
    const p = new THREE.Path();
    p.absarc(x, 0, r, 0, PI * 2, true);
    sh.holes.push(p);
  }
  const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 }),
    k = new Assemble();
  k.add(eg, B.steel, T(0, 0.04, 0, PI / 2));
  k.add(cylinder(0.055, 0.03, 30), B.steel, T(0, -0.004, 0));
  k.add(
    rotary(
      [
        [0, 0.04],
        [0.024, 0.04],
        [0.03, 0.052],
        [0.022, 0.062],
        [0, 0.062],
      ],
      24,
      0.003,
    ),
    B.gold,
  );
  k.add(box(0.034, 0.006, 0.007, 0.001, 1), B.black, T(0, 0.062, 0, 0, 0.5, 0));
  const bracket = k.mesh(M);
  bracket.position.set(ox, 0.35, 0);
  G.add(bracket);
  return { G, bracket, ring: hM.userData.u, outlet: new V(-L / 2 - 0.03, -0.09, 0), M };
}
const low = 0.29; // from the center of the servo to its bottom
export const SERVO_LOW = low;
