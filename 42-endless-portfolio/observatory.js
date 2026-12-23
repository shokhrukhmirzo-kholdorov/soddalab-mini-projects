// Observatory 04: a round building in the desert, a dome with an open slit and a telescope
import * as THREE from 'three';
import { Assemble, T, KIND, box, wall, rotary, cylinder } from './materials.js';
import { Leaves, ground, noise, surface } from './scenery-parts.js';
import { buildSky } from './sky.js';
import { mulberry32, lerp } from '../shared/utils.js';

const V = THREE.Vector3;
export function buildObservatory(mat, Q) {
  const G = new THREE.Group(),
    y = new Assemble(),
    r = mulberry32(44),
    B = new Leaves(r),
    sun = new V(-0.86, 0.34, 0.38).normalize(),
    dev = { color: 0xe6cfb0, r: 0.92, kind: KIND.white },
    sand = { color: 0xd49a62, r: 1, kind: KIND.ground, q: 1 },
    copper = { color: 0xb98a52, r: 0.38, m: 0.9, kind: KIND.bronze };
  // round base: a wall with arches bent into a cylinder
  const n = 14,
    R = 3.0,
    fold = (g) => {
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const a = P.getX(i) / R,
          q = R + P.getZ(i);
        P.setXYZ(i, Math.sin(a) * q, P.getY(i), Math.cos(a) * q);
      }
      g.computeVertexNormals();
      return g;
    },
    e = (Math.PI * 2 * R) / n;
  for (let i = 0; i < n; i++)
    y.add(
      fold(wall((i - 0.5) * e, (i + 0.5) * e, 0, 2.9, 0.45, [[i * e, 0.82, 0, 1.75]], { seg: 14, chamfer: 0.02 })),
      dev,
      T(0, 0.5, 0),
    );
  y.add(
    rotary(
      [
        [0, 0.5],
        [2.35, 0.5],
        [2.35, 3.4],
        [0, 3.4],
      ],
      48,
    ),
    { color: 0xcaa67e, r: 0.92, kind: KIND.white },
  );
  y.add(
    rotary(
      [
        [0, 0],
        [4.3, 0],
        [4.3, 0.26],
        [3.8, 0.26],
        [3.8, 0.52],
        [0, 0.52],
      ],
      56,
    ),
    dev,
  );
  y.add(
    rotary(
      [
        [2.5, 3.36],
        [3.16, 3.38],
        [3.2, 3.46],
        [3.2, 3.58],
        [3.08, 3.66],
        [2.6, 3.68],
        [2.6, 3.95],
        [2.52, 3.99],
        [0, 4],
      ],
      64,
    ),
    dev,
  );
  // dome: an open slit with a telescope inside
  const dome = surface(72, 26, (u, v) => {
    const a = lerp(0.17, Math.PI * 2 - 0.17, u) + 0.35,
      b = ((v * Math.PI) / 2) * 0.985,
      q = 2.5 * Math.cos(b),
      k = 1 + 0.01 * Math.max(0, Math.cos(u * 24 * Math.PI * 2)) ** 14;
    return [Math.sin(a) * q * k, 3.95 + 2.5 * Math.sin(b) * k, Math.cos(a) * q * k];
  });
  y.add(dome, { color: 0xf0ebe2, r: 0.45, m: 0.15, kind: KIND.plain });
  y.add(
    surface(40, 20, (u, v) => {
      const a = lerp(Math.PI * 2, 0, u),
        b = (v * Math.PI) / 2,
        q = 2.36 * Math.cos(b);
      return [Math.sin(a) * q, 3.9 + 2.36 * Math.sin(b), Math.cos(a) * q];
    }),
    { color: 0x2a2430, r: 0.9 },
  );
  const M = T(0.55, 4.9, 1.3, 0.95, 0.35, 0);
  y.add(cylinder(0.3, 2.6, 24), copper, M);
  y.add(cylinder(0.36, 0.24, 24), { ...copper, color: 0x5a4632 }, M.clone().multiply(T(0, 1.3, 0)));
  y.add(
    new THREE.CircleGeometry(0.3, 24),
    { color: 0x8fc0e8, r: 0.05, kind: KIND.pane, q: 0.25 },
    M.clone().multiply(T(0, 1.43, 0, -Math.PI / 2)),
  );
  for (const s of [-1, 1])
    y.add(
      surface(3, 24, (u, v) => {
        const b = v * 1.45,
          q = 2.56,
          x = (u - 0.5) * 0.12;
        return [s * 0.46 + x * s, 3.95 + q * Math.sin(b) + 0.02, q * Math.cos(b)];
      }),
      copper,
      T(0, 0, 0, 0, 0.35, 0),
    );
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 6.283;
    if (Math.cos(a) > -0.2)
      y.add(
        new THREE.SphereGeometry(0.07, 12, 8),
        { color: 0xffd9a0, r: 0.4, kind: KIND.pane, q: 1.8 },
        T(Math.sin(a) * 3.12, 2.75, Math.cos(a) * 3.12),
      );
  }
  for (let i = 0; i < 5; i++) y.add(box(2.2, 0.14, 0.42, 0.02), dev, T(0, 0.42 - i * 0.11, 4.35 + i * 0.36));
  // dunes
  const f = (x, z) => {
    const d = Math.hypot(x, z),
      k = Math.min(1, Math.max(0, (d - 4.6) / 6)),
      a = Math.sin(x * 0.19 + z * 0.1 + 2.4 * noise(x * 0.06, z * 0.06)),
      h = (1 - Math.abs(a)) ** 1.6 * 3.0 + noise(x * 0.1, z * 0.1) * 1.2;
    return k * (h - 0.5) * (z > 0 ? 0.25 : 1.05) - 0.02;
  };
  y.add(ground(-46, 46, -74, 10, 130, 110, f), sand);
  const count = (k) => Q.amount(k);
  for (const [x, z] of [
    [-4.9, 2.4],
    [5.2, 1.6],
    [-6.4, 4.4],
    [6.8, 3.9],
  ])
    for (let i = 0; i < count(90); i++)
      B.add(
        'needle',
        new V(x + (r() - 0.5) * 0.5, f(x, z), z + (r() - 0.5) * 0.4),
        new V((r() - 0.5) * 1.2, 1, (r() - 0.5) * 1.2),
        0.75,
        [0.13, 0.32, 0.34],
        0.1,
        0.3,
      );
  G.add(y.mesh(mat), ...B.meshes());
  const sky = buildSky({ top: 0x27407e, horizon: 0xf0b48c, sun, cloud: 0.55, ray: 0xffb070, star: 0.9 });
  G.add(sky.m);
  return {
    G,
    sun,
    ray: [0xffb478, 3.8],
    air: [0x9fb0e6, 0xb97a52, 0.85],
    fog: [0xe0a98a, 20, 130],
    eye: new V(-0.4, 1.9, 13.2),
    top: 7.0,
    topZ: 0,
    tag: 3.0,
    narrow: 0.1,
    wide: 0,
  };
}
