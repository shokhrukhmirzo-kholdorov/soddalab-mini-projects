// Electronic path: copper plates that unfold one by one over the cable, two pipes and clamps
import * as THREE from 'three';
import { whiteColor, Assemble, uber, T, B, box, cylinder } from './materials.js';
import { onTheWay, ease, lerp } from './place.js';
const V = THREE.Vector3;
export const PIECE = 13;
const HEAD = 0.45,
  BETWEEN = 0.165; // the first plate and the step between plates, in seconds after the choice
export const pieceTime = (i) => HEAD + i * BETWEEN;
export const pieceCount = (b) => Math.max(0, Math.min(PIECE, Math.floor((b - HEAD - 0.3) / BETWEEN) + 1));
export const pathShare = (b) => Math.max(0, Math.min(1, (b - HEAD) / (BETWEEN * PIECE)));

export function buildBridge(scene) {
  const M = uber(),
    t = new Assemble();
  t.add(box(1.02, 0.042, 0.405, 0.012), { color: 0xffffff, r: 0.3, m: 0.85, kind: 7, lacquer: 0.35 });
  const pl = new THREE.InstancedMesh(t.geo(), M, PIECE),
    q = new Assemble();
  q.add(box(0.17, 0.15, 0.13, 0.022), B.bronze);
  q.add(box(0.185, 0.05, 0.1, 0.01), { ...B.ash, color: 0x3a3430 }, T(0, 0.035, 0));
  q.add(box(0.12, 0.16, 0.15, 0.016), { ...B.ash, color: 0x5a4a3c });
  q.add(cylinder(0.026, 0.02, 14), B.gold, T(0, 0.078, 0));
  q.add(box(0.034, 0.012, 0.006, 0.001, 1), B.black, T(0, 0.09, 0));
  const qi = new THREE.InstancedMesh(q.geo(), M, (PIECE + 1) * 2);
  whiteColor(pl);
  whiteColor(qi);
  for (const o of [pl, qi]) {
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  }
  // base of the path: point, direction, side
  const base = (u, o) => {
    onTheWay(u, o.p);
    onTheWay(Math.min(1, u + 0.01), o.a);
    onTheWay(Math.max(0, u - 0.01), o.b);
    o.z.subVectors(o.a, o.b).normalize();
    o.x.set(0, 1, 0).cross(o.z).normalize();
    o.y.crossVectors(o.z, o.x);
    return o;
  };
  const A = { p: new V(), a: new V(), b: new V(), x: new V(), y: new V(), z: new V() };
  const pipes = [-1, 1].map((s) => {
    const c = new THREE.CatmullRomCurve3(
        Array.from({ length: 24 }, (_, i) => {
          const u = lerp(-0.02, 1.02, i / 23);
          base(Math.min(1, Math.max(0, u)), A);
          return A.p
            .clone()
            .addScaledVector(A.x, s * 0.555)
            .addScaledVector(A.z, u < 0 ? -0.12 : u > 1 ? 0.12 : 0)
            .addScaledVector(A.y, 0.012);
        }),
      ),
      y = new Assemble();
    y.add(new THREE.TubeGeometry(c, 130, 0.046, 12), { color: 0xc47a34, r: 0.28, m: 1, kind: 2, lacquer: 0.3 });
    const m = y.mesh(M);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  const m = new THREE.Matrix4(),
    R = new THREE.Matrix4(),
    c = new THREE.Color(),
    n = pipes[0].geometry.index.count;
  return {
    base,
    A,
    // b: time since the choice, rob: how far along the path the robot is (or -1), to: sine of the loop
    update(b, rob, pulse) {
      const present = b > HEAD - 0.05;
      pl.visible = qi.visible = pipes[0].visible = pipes[1].visible = present;
      if (!present) return;
      for (let i = 0; i < PIECE; i++) {
        const u = (i + 0.5) / PIECE,
          k = Math.max(0, Math.min(1, (b - pieceTime(i)) / 0.55)),
          e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2,
          f = Math.max(0, e);
        base(u, A);
        m.makeBasis(A.x, A.y, A.z);
        m.setPosition(A.p.x, A.p.y - 0.05 * (1 - k) + (rob >= 0 ? -0.018 * Math.exp(-(((u - rob) * PIECE) ** 2)) : 0), A.p.z);
        R.makeRotationZ((i % 2 ? 1 : -1) * (1 - f) * 1.5);
        m.multiply(R);
        const s = k <= 0 ? 0 : lerp(0.12, 1, ease(0, 0.8, k));
        R.makeScale(s, Math.max(s, 0.001), k <= 0 ? 0 : lerp(0.6, 1, ease(0, 0.5, k)));
        m.multiply(R);
        pl.setMatrixAt(i, m);
        const g =
          0.72 +
          2.6 * ease(0, 0.25, k) * (1 - ease(0.4, 1, k)) +
          (rob >= 0 ? 1.5 * Math.exp(-(((u - rob) * PIECE * 0.8) ** 2)) : 0) +
          0.35 * Math.max(0, Math.sin((u * 2 - pulse) * 6.283)) ** 6;
        pl.setColorAt(i, c.setRGB(g, g, g));
      }
      for (let i = 0; i <= PIECE; i++)
        for (const s of [0, 1]) {
          const k = ease(0.25, 0.55, b - pieceTime(i) + 0.1),
            e = k * (1 + 0.35 * Math.sin(k * Math.PI));
          base(i / PIECE, A);
          m.makeBasis(A.x, A.y, A.z);
          m.setPosition(
            A.p.x + A.x.x * (s ? 0.555 : -0.555),
            A.p.y + A.x.y * (s ? 0.555 : -0.555) + 0.012 + 0.25 * (1 - k) * (k > 0 ? 1 : 0),
            A.p.z + A.x.z * (s ? 0.555 : -0.555),
          );
          R.makeScale(e, e, e);
          m.multiply(R);
          qi.setMatrixAt(i * 2 + s, m);
        }
      pl.instanceMatrix.needsUpdate = pl.instanceColor.needsUpdate = qi.instanceMatrix.needsUpdate = true;
      const l = Math.floor((n / 6 / 12) * pathShare(b)) * 72;
      for (const o of pipes) o.geometry.setDrawRange(0, l);
    },
  };
}
