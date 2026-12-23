// Museum: arches repeating along a blue pool, stairs and bridges. One bay is copied many times
import * as THREE from 'three';
import { Assemble, T, KIND, box, wall, rotary, uber } from './materials.js';
import { mulberry32, lerp } from '../shared/utils.js';

export const INTERVAL = 7.5,
  HOLE = { breadth: 2.5, shoulder: 2.35 }; // main arch
const TERRACOTTA = { color: 0xcb6d5b, r: 0.93, kind: KIND.plaster },
  TERRACOTTA2 = { color: 0xc26351, r: 0.93, kind: KIND.plaster },
  STAIRS = { color: 0xf0e0d2, r: 0.88, kind: KIND.stairs };
const DUPLICATE = 11;

// stairs: steps on top, an arch below, thickness along z
function stairs(L, H, n, breadth, { under = 0.42, field = 0.9 } = {}) {
  const s = new THREE.Shape(),
    dx = L / n,
    dy = H / n;
  s.moveTo(0, -0.6);
  s.lineTo(0, dy);
  for (let i = 1; i <= n; i++) {
    s.lineTo(i * dx, i * dy);
    if (i < n) s.lineTo(i * dx, (i + 1) * dy);
  }
  s.lineTo(L + field, H);
  s.lineTo(L + field, H - 0.3);
  s.lineTo(L - 0.1, H - 0.3);
  // underside: an arc bending down from the top
  const x1 = L * under;
  s.bezierCurveTo(L * 0.84, H - 0.32, x1 + 0.35, H * 0.55, x1, -0.6);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: breadth - 0.03,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 18,
  });
  g.translate(0, 0, 0.015);
  return g;
}
// upper stairs: entirely in the air, slanted and arched underneath
function hangingStairs(L, H, n, breadth, detail = 0.95) {
  const s = new THREE.Shape(),
    dx = L / n,
    dy = H / n;
  s.moveTo(-0.7, -0.3);
  s.lineTo(-0.7, 0);
  s.lineTo(0, 0);
  for (let i = 0; i < n; i++) {
    s.lineTo(i * dx, (i + 1) * dy);
    s.lineTo((i + 1) * dx, (i + 1) * dy);
  }
  s.lineTo(L + detail, H);
  s.lineTo(L + detail, H - 0.3);
  s.quadraticCurveTo(L * 0.55, H * 0.42 - 0.42, 0, -0.3);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: breadth - 0.03,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 18,
  });
  g.translate(0, 0, 0.015);
  return g;
}

function interval(near) {
  const y = new Assemble(),
    left = new THREE.Matrix4().makeScale(-1, 1, 1),
    two = (g, m, M = T()) => {
      y.add(g, m, M);
      y.add(g, m, left.clone().multiply(M));
    };
  // side walls: along the pool, with two rows of arches
  const side = wall(
    -INTERVAL,
    0,
    -1,
    6.1,
    0.5,
    [
      [-1.95, 2.0, -1, 2.1],
      [-5.6, 2.0, -1, 2.1],
      [-1.2, 0.8, 4.3, 5.3],
      [-2.75, 0.8, 4.3, 5.3],
      [-4.85, 0.8, 4.3, 5.3],
      [-6.4, 0.8, 4.3, 5.3],
    ],
    { seg: 14 },
  );
  two(side, TERRACOTTA2, T(6.9, 0, 0, 0, -Math.PI / 2, 0));
  // wide platforms that go down into the water
  for (let i = 0; i < 3; i++)
    two(box(2.6 - i * 0.42, 0.17, 2.6 - i * 0.5, 0.02), STAIRS, T(6.3 + i * 0.12, 0.045 + i * 0.17, -5.3));
  if (near) return y;
  // main wall: the central arch
  y.add(wall(-2.12, 2.12, -1, 4.78, 0.72, [[0, HOLE.breadth, -1, HOLE.shoulder]], { seg: 44, chamfer: 0.035 }), TERRACOTTA);
  y.add(box(4.5, 0.14, 0.92, 0.03), STAIRS, T(0, 4.84, -0.36));
  for (const s of [-1, 1]) y.add(box(0.96, 0.16, 0.86, 0.03), STAIRS, T(s * 1.7, 0.02, -0.36)); // the stone under a column
  // side arches: tall, with a row of small arches above
  two(wall(2.5, 6.7, -1, 4.02, 0.55, [[4.5, 2.15, -1, 2.75]], { seg: 30 }), TERRACOTTA, T(0, 0, -1.75));
  two(wall(5.0, 6.7, 4.02, 5.7, 0.45, [[5.85, 0.86, 4.2, 4.85]], { seg: 14 }), TERRACOTTA2, T(0, 0, -1.8));
  two(box(4.3, 0.13, 0.78, 0.025), STAIRS, T(4.6, 4.07, -2.0));
  // lower stairs: rise from the edge to the center
  const z1 = stairs(3.6, 2.95, 15, 0.92);
  two(z1, STAIRS, T(6.05, 0, -1.66, 0, 0, 0, [-1, 1, 1]));
  // upper stairs: rise from the center to the edge
  two(hangingStairs(3.2, 1.75, 10, 0.8), STAIRS, T(2.9, 4.13, -2.42));
  // a bridge and the arches on it
  y.add(wall(-2.75, 2.75, -1, 3.72, 0.6, [[0, 3.9, -1, 1.52]], { seg: 40 }), TERRACOTTA2, T(0, 0, -3.35));
  y.add(box(5.9, 0.16, 0.95, 0.03), STAIRS, T(0, 3.79, -3.62));
  y.add(
    wall(
      -2.7,
      2.7,
      3.86,
      5.05,
      0.4,
      [
        [-1.98, 0.86, 3.86, 4.28],
        [-0.66, 0.86, 3.86, 4.28],
        [0.66, 0.86, 3.86, 4.28],
        [1.98, 0.86, 3.86, 4.28],
      ],
      { seg: 16 },
    ),
    TERRACOTTA,
    T(0, 0, -3.42),
  );
  two(
    wall(
      2.75,
      6.7,
      -1,
      4.6,
      0.55,
      [
        [4.1, 1.5, -1, 1.7],
        [5.8, 1.1, -1, 1.7],
        [3.7, 0.8, 3.45, 4.1],
        [4.85, 0.8, 3.45, 4.1],
        [6.0, 0.8, 3.45, 4.1],
      ],
      { seg: 18 },
    ),
    TERRACOTTA2,
    T(0, 0, -5.35),
  );
  // distant stairs: against the back wall
  two(hangingStairs(2.6, 1.7, 9, 0.7, 1.9), STAIRS, T(2.6, 2.25, -5.1));
  return y;
}

// palm pots on the stairs: they give the scale
function pots(mat, Q) {
  const y = new Assemble(),
    clay = { color: 0xb5623f, r: 0.85, kind: KIND.ceramic },
    g = rotary(
      [
        [0, 0],
        [0.17, 0],
        [0.235, 0.1],
        [0.265, 0.26],
        [0.225, 0.4],
        [0.19, 0.44],
        [0.215, 0.49],
        [0.19, 0.5],
        [0.165, 0.45],
        [0, 0.43],
      ],
      24,
    );
  for (const s of [-1, 1]) y.add(g, clay, T(s * 5.55, 0.47, -5.0));
  const m = new THREE.InstancedMesh(y.geo(), mat, DUPLICATE + 1);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function buildMuseum(scene, Q) {
  const G = new THREE.Group(),
    mat = uber(),
    M = new THREE.Matrix4();
  scene.add(G);
  const base = new THREE.InstancedMesh(interval(false).geo(), mat, DUPLICATE),
    old = new THREE.InstancedMesh(interval(true).geo(), mat, 2),
    tv = pots(mat, Q);
  for (const m of [base, old, tv]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    G.add(m);
  }
  for (let i = 0; i < DUPLICATE; i++) {
    base.setMatrixAt(i, M.makeTranslation(0, 0, -i * INTERVAL));
    tv.setMatrixAt(i, M);
  }
  old.setMatrixAt(0, M.makeTranslation(0, 0, INTERVAL));
  tv.setMatrixAt(DUPLICATE, M);
  old.setMatrixAt(1, M.makeTranslation(0, 0, 2 * INTERVAL));

  // the plant in a pot: thin leaves
  const r = mulberry32(5),
    L = [],
    g = new THREE.PlaneGeometry(0.05, 0.62, 2, 5),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i) + 0.31,
      u = y / 0.62;
    P.setX(i, P.getX(i) * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) * 1.25);
    P.setY(i, y);
    P.setZ(i, -0.34 * u * u + Math.abs(P.getX(i)) * 0.4);
  }
  g.computeVertexNormals();
  const by = new Assemble().add(g, { color: 0xffffff, r: 0.6, kind: KIND.leaf, q: 0.03 }),
    count = Q.amount(46);
  for (let j = 0; j < 5; j++)
    for (const s of [-1, 1])
      for (let i = 0; i < count; i++)
        L.push(
          T(s * 5.55, 0.9, (j ? -(j - 1) * INTERVAL : INTERVAL) - 5.0, 0, r() * 6.283, 0, 0.7 + r() * 0.75).multiply(
            T(0, 0, 0, -lerp(0.05, 0.95, r()), 0, (r() - 0.5) * 0.3),
          ),
        );
  const leaf = new THREE.InstancedMesh(by.geo(), uber({ direction: THREE.DoubleSide, wind: 0.035 }), L.length),
    c = new THREE.Color();
  L.forEach((m, i) => {
    leaf.setMatrixAt(i, m);
    leaf.setColorAt(i, c.setHSL(0.24 + r() * 0.06, 0.36, 0.2 + r() * 0.12));
  });
  leaf.castShadow = true;
  leaf.frustumCulled = false;
  G.add(leaf);
  for (const m of [base, old, tv]) {
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3).fill(1), 3);
  }
  return { G, mat };
}
