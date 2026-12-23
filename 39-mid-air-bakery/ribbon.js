// Satin ribbon: two halves wait in the air, then tie into a bow. k 0: loose, 1: tied. lie 1: the bow rests on the closed lid.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { mat, KIND } from './materials.js';
import { streamGeo, curve, paint } from './geo.js';
import { FAST } from './data.js';

const N = 130, CUT = 9;
// left half of the bow: a loop and a tail (the right one is mirrored, slightly different)
const KNOT = [[-.02, 0, .10], [-.32, .0, .20], [-.78, .0, .30], [-1.22, .13, .26], [-1.44, .36, .06], [-1.26, .56, -.16], [-.78, .44, -.22], [-.3, .16, -.12], [0, .02, -.03], [-.24, -.16, .1], [-.66, -.4, .2], [-1.1, -.5, .26], [-1.52, -.42, .16], [-1.9, -.56, .28], [-2.2, -.92, .42]];
const KNOT_SIDE = [[0, 1, .2], [0, 1, .3], [.02, 1, .38], [-.1, 1, .45], [-.3, 1, .3], [.05, 1, .1], [.1, 1, .0], [0, 1, .1], [0, 1, .2], [-.35, 1, .3], [-.3, 1, .5], [.1, 1, .7], [.25, 1, .5], [-.1, 1, .3], [-.5, .8, .4]];
const BREADTH = [.07, .15, .25, .29, .28, .27, .23, .13, .07, .13, .19, .22, .22, .22, .22];
// the loose state in world units: an S on the left, a rising path on the right
const FREE = [
  [[-2.0, 3.75, -.5], [-2.5, 3.35, -.3], [-2.72, 2.85, -.1], [-2.42, 2.45, 0], [-2.1, 2.1, .1], [-2.05, 1.7, .25], [-2.32, 1.35, .4], [-2.75, 1.1, .5], [-3.1, .82, .6], [-3.35, .5, .8], [-3.7, .42, 1.0], [-4.2, .6, 1.1], [-4.7, .72, 1.1], [-5.2, .6, 1.2], [-5.7, .5, 1.2]],
  [[2.3, .42, 1.0], [2.5, .5, .9], [2.75, .66, .7], [3.0, .9, .5], [3.3, 1.12, .4], [3.65, 1.28, .3], [4.0, 1.36, .3], [4.4, 1.36, .3], [4.8, 1.3, .4], [5.2, 1.2, .5], [5.6, 1.1, .6], [6.0, 1.05, .7], [6.4, 1.05, .8], [6.8, 1.1, .8], [7.2, 1.1, .8]]];
const interp = (Q) => { const f = curve(Q); return Array.from({ length: N + 1 }, (_, i) => f(i / N)); };
const count = (Q) => Array.from({ length: N + 1 }, (_, i) => {
  const x = i / N * (Q.length - 1), j = Math.min(Q.length - 2, Math.floor(x)); return lerp(Q[j], Q[j + 1], ease(0, 1, x - j));
});

export function buildRibbon() {
  const g = new THREE.Group(), m = mat(KIND.satin, { color: 0xf08aa2, r: .36, round: .12, two: true, uz: 3.2 }), en = count(BREADTH),
    A = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), W = new THREE.Vector3(), K = new THREE.Vector3(),
    Kq = new THREE.Quaternion(), Ke = new THREE.Euler(), P0 = Array.from({ length: N + 1 }, () => new THREE.Vector3()),
    Y = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  const half = [-1, 1].map((s, i) => {
    const G = new THREE.BufferGeometry(), V = (N + 1) * (CUT + 1), ix = [], U = [];
    for (let a = 0; a <= N; a++) for (let b = 0; b <= CUT; b++) U.push(a / N, b / CUT);
    for (let a = 0; a < N; a++) for (let b = 0; b < CUT; b++) {
      const k = a * (CUT + 1) + b, l = k + CUT + 1; s < 0 ? ix.push(k, k + 1, l, l, k + 1, l + 1) : ix.push(k, l, k + 1, l, l + 1, k + 1);
    }
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    G.setIndex(ix);
    paint(G, 0xffffff);
    const o = new THREE.Mesh(G, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; g.add(o);
    const f = 1 + i * .06;
    return { G, s, knot: interp(KNOT.map(([x, y, z], j) => [-s * x * f, y * (i ? 1.05 : 1) + (j > 10 ? i * .1 : 0), z])), side: interp(KNOT_SIDE.map(([x, y, z]) => [-s * x, y, z])), erk: interp(FREE[i]) };
  });
  // the knot wraps around the middle
  const mt = mat(KIND.satin, { color: 0xf08aa2, r: .38, round: .12, two: true, uz: 1.2, seed: 5 }), btn = new THREE.Mesh(streamGeo((u) => {
    const a = u * 6.6 - 1.2; return [0, Math.sin(a) * .155, Math.cos(a) * .15 + .03];
  }, { n: 60, m: 16, side: () => [1, 0, 0], crossSection: (u) => [.135 + .012 * Math.sin(u * 40), .03], facet: .07 }), mt);
  btn.castShadow = true;
  g.add(btn);
  // green decorative ribbon
  const my = mat(KIND.satin, { color: 0xc2bd6a, r: .38, round: .1, two: true, uz: 3, seed: 9, grown: .03 }),
    make = new THREE.Mesh(streamGeo(curve([[2.9, 4.6, -.9], [2.35, 4.1, -.7], [2.05, 3.55, -.5], [2.3, 3.1, -.3], [2.72, 2.75, -.2], [2.85, 2.3, -.1], [2.5, 1.9, 0], [2.2, 1.55, .1], [2.3, 1.15, .1], [2.8, .8, 0], [3.5, .62, -.2]]), { n: 170, m: 10, side: (u) => [Math.sin(u * 9) * .7, .45, .8], crossSection: (u) => [.19 * ease(0, .05, u) * ease(1, .92, u) + .01, .006] }), my);
  make.castShadow = true;
  g.add(make);
  g.center = K;
  g.update = ({ k, lie, clock, narrow, retreat }) => {
    // place of the bow: in front of the open lid or on the closed one; on the way it swings over the top
    const y1 = ease(0, 1, lie), lift = Math.sin(y1 * Math.PI);
    K.set(0, lerp(3.2, 1.2, y1) + lift * .85, lerp(-.42, .1, y1) + lift * .9);
    Kq.setFromEuler(Ke.set(lerp(-.12, -1.16, y1), 0, 0));
    const layer = lerp(narrow ? .82 : .96, .86, y1);
    for (const H of half) {
      for (let i = 0; i <= N; i++) {
        const u = i / N, f = ease(u * .34, .66 + u * .34, k), e = H.erk[i], b = H.knot[i];
        A.set(e[0] * (narrow ? .74 : 1) + H.s * retreat * 1.4, e[1] + .07 * Math.sin(clock * FAST(7) + u * 7 + H.s) + (narrow ? .15 : 0), e[2] + .06 * Math.sin(clock * FAST(5) + u * 5) + (narrow ? .35 : 0));
        B.set(b[0], b[1] + .012 * Math.sin(clock * FAST(8) + u * 9), b[2]).multiplyScalar(layer).applyQuaternion(Kq).add(K);
        P0[i].lerpVectors(A, B, f);
        const h = Math.sin(f * Math.PI);
        P0[i].z += h * 1.1;
        P0[i].y += h * .5 * (1 - u);
        Y[i].set(H.s * (.25 + .5 * Math.sin(u * 8)), .55, .75 + .3 * Math.cos(u * 9)).normalize();
        W.set(...H.side[i]).applyQuaternion(Kq).normalize();
        Y[i].lerp(W, f);
      }
      const P = H.G.attributes.position.array, M = H.G.attributes.normal.array;
      for (let i = 0; i <= N; i++) {
        T.subVectors(P0[Math.min(N, i + 1)], P0[Math.max(0, i - 1)]).normalize();
        W.copy(Y[i]).addScaledVector(T, -Y[i].dot(T)).normalize();
        const u = i / N, f = ease(u * .34, .66 + u * .34, k), w = lerp(.215, en[i] * layer, f), fold = f * Math.max(0, 1 - en[i] / .2) * .02;
        A.crossVectors(T, W);
        for (let j = 0; j <= CUT; j++) {
          const v = j / CUT * 2 - 1, o = (i * (CUT + 1) + j) * 3, h = fold * Math.sin(j * 2.6) + .018 * Math.sin(v * 2.2 + u * 14) * (1 - f * .4);
          P[o] = P0[i].x + W.x * v * w + A.x * h;
          P[o + 1] = P0[i].y + W.y * v * w + A.y * h;
          P[o + 2] = P0[i].z + W.z * v * w + A.z * h;
        }
      }
      // normals: differences over the grid
      const n1 = CUT + 1;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= CUT; j++) {
        const a = (Math.min(N, i + 1) * n1 + j) * 3, b = (Math.max(0, i - 1) * n1 + j) * 3, c = (i * n1 + Math.min(CUT, j + 1)) * 3,
          d = (i * n1 + Math.max(0, j - 1)) * 3, x1 = P[a] - P[b], y1 = P[a + 1] - P[b + 1], z1 = P[a + 2] - P[b + 2], x2 = P[c] - P[d],
          y2 = P[c + 1] - P[d + 1], z2 = P[c + 2] - P[d + 2];
        let nx = y2 * z1 - z2 * y1, ny = z2 * x1 - x2 * z1, nz = x2 * y1 - y2 * x1;
        const l = -H.s / (Math.hypot(nx, ny, nz) || 1), o = (i * n1 + j) * 3;
        M[o] = nx * l;
        M[o + 1] = ny * l;
        M[o + 2] = nz * l;
      }
      H.G.attributes.position.needsUpdate = H.G.attributes.normal.needsUpdate = true;
    }
    btn.position.copy(K); btn.quaternion.copy(Kq); btn.scale.setScalar(layer); mt.u.uHead.value = -.02 + 1.2 * ease(.74, .98, k); btn.visible = k > .74;
    make.position.set((narrow ? -.62 : 0) + retreat * 1.5, (narrow ? .1 : 0) + .05 * Math.sin(clock * FAST(6)), narrow ? .3 : 0);
  };
  return g;
}
