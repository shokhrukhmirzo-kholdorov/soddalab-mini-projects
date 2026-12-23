// Cable: from the ground to the hands and on to the plug. In flight its height above the chord is g*t*t/8, the arc of a real throw
import * as THREE from 'three';
import { Assemble, uber, T, B, rotary, cylinder, ring } from './materials.js';
import { RING, onTheWay, ease, lerp } from './place.js';

const V = THREE.Vector3,
  N = 230,
  Q = 12,
  R = 0.042,
  G = 9.8;
export const DROP = 1.9; // moment of release on the clock of the throw
export const height = (t) => (G * t * t) / 8;
// after it has caught: the cable drops, swings and pulls tight
export function dangle(t, h0, rest) {
  const k = Math.exp(-t * 2.3);
  return rest + (h0 - rest) * k * Math.cos(t * 5.2) * (1 - 0.25 * ease(0, 0.3, t));
}

export function buildCable(scene) {
  const M = uber({ e: 0 }),
    g = new THREE.BufferGeometry(),
    S = (N + 1) * (Q + 1),
    P = new Float32Array(S * 3),
    O = new Float32Array(S * 3),
    c = new Float32Array(S * 3),
    x = new Float32Array(S * 4),
    ix = [],
    color = new THREE.Color(0xff8c14);
  for (let i = 0; i < S; i++) {
    color.toArray(c, i * 3);
    x.set([0.42, 0, 1, 0.487 * 0.45], i * 4);
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < Q; j++) {
      const a = i * (Q + 1) + j,
        b = a + Q + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(O, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aX', new THREE.BufferAttribute(x, 4));
  g.setIndex(ix);
  const m = new THREE.Mesh(g, M);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  // plug: faces +z, its tip is at z=0
  const y = new Assemble(),
    X = (z) => T(0, 0, z, Math.PI / 2);
  y.add(
    rotary(
      [
        [0.0, -0.2],
        [0.046, -0.2],
        [0.052, -0.17],
        [0.052, -0.1],
        [0, -0.1],
      ],
      24,
      0.006,
    ),
    B.black,
    X(0),
  );
  for (const z of [-0.18, -0.155, -0.13]) y.add(ring(0.052, 0.006, 6, 24), B.black, T(0, 0, z));
  y.add(
    rotary(
      [
        [0, -0.11],
        [0.07, -0.11],
        [0.078, -0.095],
        [0.078, -0.03],
        [0.066, -0.018],
        [0.066, -0.002],
        [0.052, 0],
        [0.052, -0.02],
        [0, -0.02],
      ],
      32,
      0.005,
    ),
    B.bronze,
    X(0),
  );
  y.add(ring(0.079, 0.008, 8, 32), B.gold, T(0, 0, -0.062));
  y.add(ring(0.06, 0.007, 8, 30), { ...B.ray, e: 1.6 }, T(0, 0, -0.001));
  for (const s of [-1, 0, 1]) y.add(cylinder(0.0085, 0.07, 10, 0.003), B.gold, T(s * 0.024, 0, 0.008, Math.PI / 2));
  const plug = y.mesh(uber());
  scene.add(plug);
  const raw = Array.from({ length: 200 }, () => new V()),
    p = Array.from({ length: N + 1 }, () => new V()),
    len = new Float32Array(200),
    t = new V(),
    a = new V(),
    b = new V(),
    e = new V(),
    ground = new THREE.CatmullRomCurve3(
      [
        [-15, 0.05, 4.6],
        [-10.5, 0.05, 2.4],
        [-7.6, 0.05, 3.4],
        [-5, 0.05, 2.2],
        [-3.2, 0.05, 2.6],
        [-1.9, 0.05, 1.5],
        [0, 0, 0],
        [0, 0, 0],
      ].map((q) => new V(...q)),
      false,
      'centripetal',
    );
  const YP = ground.points,
    qt = new THREE.Quaternion(),
    Z = new V(0, 0, 1);
  return {
    u: M.userData.u,
    plug,
    // k: {hand 1, hand 2, tip, direction of the plug, height, ripple, 0..1 lying under the path, clock}
    put(k) {
      const { K1, K2, detail, flank } = k;
      plug.position.copy(detail);
      plug.quaternion.copy(qt.setFromUnitVectors(Z, t.copy(flank).normalize()));
      e.copy(detail).addScaledVector(t, -0.19);
      // the part on the ground: it reaches the ground below the hand
      YP[6].set(lerp(K1.x, YP[5].x, 0.34), 0.05, lerp(K1.z, YP[5].z, 0.34));
      YP[7].copy(K1);
      let n = 0;
      for (let i = 0; i < 90; i++) {
        ground.getPoint(i / 90, raw[n]);
        raw[n].y = Math.max(0.045, raw[n].y);
        n++;
      }
      const d = K1.distanceTo(K2),
        s = -Math.max(0, 0.62 - d) * 0.55 * Math.min(1, d * 6);
      for (let i = 0; i < 26; i++) {
        const u = i / 26;
        raw[n].lerpVectors(K1, K2, u);
        raw[n].y += s * 4 * u * (1 - u);
        n++;
      }
      const L = K2.distanceTo(e),
        W = Math.min(1, L * 0.3);
      a.subVectors(e, K2).normalize();
      b.set(-a.z, 0, a.x);
      for (let i = 0; i < 84; i++) {
        const u = i / 83,
          q = raw[n++];
        q.lerpVectors(K2, e, u);
        q.y += k.h * 4 * u * (1 - u);
        const w = k.ripple * W * Math.sin(Math.PI * u);
        q.addScaledVector(b, w * 0.16 * Math.sin(u * 13 - k.clock * 9));
        q.y += w * 0.1 * Math.sin(u * 17 - k.clock * 11);
        if (k.lie > 0) {
          const F = Math.min(k.lie, 1),
            w2 = Math.min(u, F * 0.86);
          onTheWay(w2 / 0.86, a);
          a.y -= 0.055;
          a.lerp(K2, 1 - ease(0, 0.1, w2));
          if (u > w2) {
            const z = (u - w2) / (1 - w2);
            a.lerp(e, z);
            a.y -= 0.1 * Math.sin(Math.PI * z) * (1 - F);
          }
          q.lerp(a, ease(0, 0.06, k.lie));
          a.subVectors(e, K2).normalize();
        }
      }
      len[0] = 0;
      for (let i = 1; i < 200; i++) len[i] = len[i - 1] + raw[i].distanceTo(raw[i - 1]);
      // denser towards the end: the bends near the hand stay smooth
      for (let i = 0, j = 1; i <= N; i++) {
        const l = len[199] * (1 - (1 - i / N) ** 1.35);
        while (j < 199 && len[j] < l) j++;
        const w = len[j] - len[j - 1];
        p[i].lerpVectors(raw[j - 1], raw[j], w > 1e-6 ? Math.min(1, (l - len[j - 1]) / w) : 0);
      }
      for (let r = 0; r < 5; r++)
        for (let i = 1; i < N; i++) {
          p[i].x = p[i].x * 0.5 + (p[i - 1].x + p[i + 1].x) * 0.25;
          p[i].y = p[i].y * 0.5 + (p[i - 1].y + p[i + 1].y) * 0.25;
          p[i].z = p[i].z * 0.5 + (p[i - 1].z + p[i + 1].z) * 0.25;
        }
      a.set(0, 1, 0);
      for (let i = 0; i <= N; i++) {
        t.subVectors(p[Math.min(N, i + 1)], p[Math.max(0, i - 1)]);
        if (t.lengthSq() < 1e-10) t.set(1, 0, 0);
        t.normalize();
        a.addScaledVector(t, -a.dot(t));
        if (a.lengthSq() < 1e-6) a.set(t.y, -t.x, 0.01);
        a.normalize();
        b.crossVectors(t, a);
        for (let j = 0; j <= Q; j++) {
          const f = (j / Q) * Math.PI * 2,
            C = Math.cos(f),
            D = Math.sin(f),
            o = (i * (Q + 1) + j) * 3,
            X1 = a.x * C + b.x * D,
            Y1 = a.y * C + b.y * D,
            Z1 = a.z * C + b.z * D;
          O[o] = X1;
          O[o + 1] = Y1;
          O[o + 2] = Z1;
          P[o] = p[i].x + X1 * R;
          P[o + 1] = p[i].y + Y1 * R;
          P[o + 2] = p[i].z + Z1 * R;
        }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    },
  };
}
// the hook that carries the cable: a bronze peg at the edge of the cliff
export function buildHook(y) {
  y.add(
    rotary(
      [
        [0, -0.06],
        [0.12, -0.06],
        [0.12, 0.01],
        [0.05, 0.03],
        [0.036, 0.06],
        [0.036, 0.13],
        [0, 0.13],
      ],
      24,
      0.008,
    ),
    B.bronze,
    T(RING.x, 0, RING.z),
  );
  y.add(ring(0.066, 0.018, 10, 30), B.bronze, T(RING.x, RING.y - 0.005, RING.z, 0, Math.PI / 2 + 0.1, 0));
}
