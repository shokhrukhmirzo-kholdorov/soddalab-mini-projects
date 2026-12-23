// One sneaker: the upper group (cloth, lace, seam) and the sole group (foam, lattice, insole, rubber)
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { upperGeo, ringSpotsOf, point, order, X0, X1, sink, core, surfaceN, collarT } from './upper.js';
import { foamGeo, innermostTag, ashStory, latticeGeo, rubberGeo, underY, wideS } from './sole.js';
import { lacePoints, trimGeo, heelLoopGeo, tongueGeo, seamSpotsOf, eyeletPlace, LACE_N } from './lace.js';
import { clothMat } from './cloth.js';
import { lattice, colorize, clip, assemble } from './curve.js';

const Y0 = -.75;   // the center of the group is in the middle of the sneaker
export function commonPart(lite) {
  const s = lite ? .62 : 1;
  const ring = (() => { const P = [];
    for (let i = 0; i <= 22; i++) { const u = i / 22, a = -2.35 + u * 4.7;
      P.push(new THREE.Vector3(Math.sin(a) * .024 * (1 + .25 * Math.cos(a)), Math.cos(a) * .030 + .006, .006 * Math.cos(a * 2)));
      } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 22, .0082, 6);
    colorize(g, 0xffffff); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i));
    g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(uv.count), 1)); return g; })();
  return { over: upperGeo(s), foam: foamGeo(s), tag: innermostTag(s), ash: ashStory(s), grid: latticeGeo(s), lace: lacePoints(), hem: assemble([trimGeo(), heelLoopGeo(), tongueGeo()]),
    seam: seamSpotsOf(), eye: eyeletPlace(), rings: ringSpotsOf(lite ? .06 : .05), ring,
    cream: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }),
      golden: new THREE.MeshStandardMaterial({ color: 0xffbf2e, roughness: .42, metalness: .1, emissive: 0x3a2000 }) };
}
// form: a little inside the surface of the upper, closed at the bottom
export function moldGeo(quality = 1) {
  const NT = Math.round(150 * quality), NY = 42, NA = NY + 7, W = NT * 2 - 1, place = new Float32Array(W * NA * 3);
  for (const side of [1, -1]) for (let i = 0; i < NT; i++) { const x = X0 + (X1 - X0) * (1 - Math.cos(Math.PI * i / (NT - 1))) / 2,
    I = side > 0 ? i : W - 1 - i;
    for (let j = 0; j < NA; j++) { const k = (I * NA + j) * 3; let p;
      if (j < 8) { const f = j / 8, q = point(x, 0, side); p = [q[0], sink(x) - .05 * (1 - f ** 4) + .02, lerp(core(x), q[2], f)]; } else p = point(x, Math.min(1, (j - 8) / (NY - 9)) * .985, side);
      // its top is closed with a soft dome
      if (j >= NY) { const f = (j - NY + 1) / 7; p[2] = lerp(p[2], core(x), f); p[1] += .05 * Math.sin(f * Math.PI / 2) * collarT(x) / .2; }
      place[k] = p[0] * .97 - .004; place[k + 1] = ((p[1] > 1.1 ? 1.1 + (p[1] - 1.1) * .3 : p[1]) - .75) * .95 + .75 + Y0; place[k + 2] = p[2] * .93; } }
  return lattice(W, NA, place, {});
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(),
  S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
export function buildSneaker(U, { amount = 520 } = {}) {
  const uK = { value: 2 }, always = { value: 2 }, cloth = clothMat(0x2341c9, uK, { magnitude: .8 }), ipM = clothMat(0x4663f2, always, { magnitude: .32 }),
    tagM = clothMat(0x2440c0, always, { nap: .4 });
  const over = new THREE.Group(), low = new THREE.Group(),
    qo = (parent, g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; o.position.y = Y0; parent.add(o);
      return o; };
  const clothG = new THREE.Group(); over.add(clothG); qo(clothG, U.over, cloth); qo(clothG, U.hem, cloth);
  // eyelets and seam
  const inst = (parent, g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.position.y = Y0; o.frustumCulled = false; o.castShadow = true;
    parent.add(o); return o; };
  const eye = inst(clothG, colorize(new THREE.TorusGeometry(.030, .010, 6, 16), 0x16247e), U.cream, U.eye.length),
    seam = inst(over, new THREE.CapsuleGeometry(.0125, .042, 3, 8), U.golden, U.seam.length), fibers = inst(over, U.ring, ipM, amount);
  // lace: a tube whose points are computed again every time
  const q = 7, N = LACE_N + 1,
    bg = lattice(N, q + 1, new Float32Array(N * (q + 1) * 3),
      { color: new Float32Array(N * (q + 1) * 3).fill(.95),
        uv: (() => { const a = new Float32Array(N * (q + 1) * 2);
          for (let i = 0; i < N; i++) for (let j = 0; j <= q; j++) { a[(i * (q + 1) + j) * 2] = i / LACE_N * U.lace.L * 30;
            a[(i * (q + 1) + j) * 2 + 1] = j / q * 4; } return a;
          })(),
        reversed: true });
  bg.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(N * (q + 1)), 1));
  const lace = qo(over, bg, ipM);
  lace.frustumCulled = false;
  const detail = inst(over, new THREE.CapsuleGeometry(.030, .13, 4, 12), U.golden, 2), BP = Array.from({ length: N }, () => new THREE.Vector3());
  let laceKey = '';
  // layers of the sole
  const foam = qo(low, U.foam, U.cream), grid = qo(low, U.grid, U.cream), ash = qo(low, U.ash, U.cream), tag = qo(low, U.tag, tagM),
    rz = rubberGeo(), rubber = qo(low, rz.g, U.cream);
  rubber.frustumCulled = false;
  let rzE = -1;

  // loosened: the widened state; flattened: lying on the sole; threaded: the share pulled through the eyelets (the rest is in the air)
  function updateLace(loosened, flattened, threaded, slip, shift, vt) {
    const key = [loosened, flattened, threaded, ...slip, shift, threaded < 1 ? vt : 0].map((x) => x.toFixed(4)).join(); if (key === laceKey) return; laceKey = key;
    const { lace: A, opened: B, flattened: C, tail, mid: O } = U.lace, oz = v3.set(0, 0, 0);
    for (let i = 0; i < N; i++) {
      const u = i / LACE_N, n = i - O, half = n < 0 ? O : LACE_N - O, o = Math.abs(n) / half, p = BP[i].copy(A[i]),
        g = ease(0, 1, clip(loosened * 1.5 - (1 - o) * .5));   // the ends come undone first
      if (g > 0) p.lerp(v1.copy(B[i]).add(oz.fromArray(slip)), g);
      if (threaded < 1) {
        const l = threaded * half, m = Math.floor(l), e = Math.abs(n) - l, k = n < 0 ? 1 : 0, sg = n < 0 ? -1 : 1;
        if (e > 0) { const q0 = A[O + sg * m], q1 = A[O + sg * Math.min(half, m + 1)], D = tail[k], w = Math.min(e, D.length - 1), wi = Math.floor(w);
          p.lerpVectors(q0, q1, l - m).add(v1.lerpVectors(D[wi], D[Math.min(D.length - 1, wi + 1)], w - wi));
          const h = ease(0, 160, e); p.y += .07 * h * Math.sin(vt * 1.7 - e * .018 + k * 2); p.z += .08 * h * Math.sin(vt * 1.3 - e * .014 + k); }
        p.add(oz.fromArray(slip));
      }
      if (flattened > 0) p.lerp(v2.copy(C[i]).setY(C[i].y + shift), ease(0, 1, clip(flattened * 1.3 - u * .3)));
    }
    const P = bg.attributes.position, R = bg.attributes.normal;
    for (let i = 0; i < N; i++) {
      v1.subVectors(BP[Math.min(i + 1, N - 1)], BP[Math.max(0, i - 1)]).normalize();
      S.set(.12, .22, .97).addScaledVector(v1, -(.12 * v1.x + .22 * v1.y + .97 * v1.z)).normalize();
      v2.crossVectors(v1, S);
      for (let j = 0; j <= q; j++) { const a = j / q * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), x = S.x * c + v2.x * d, y = S.y * c + v2.y * d,
        z = S.z * c + v2.z * d, k = i * (q + 1) + j;
        P.setXYZ(k, BP[i].x + x * .031, BP[i].y + y * .031, BP[i].z + z * .031);
        R.setXYZ(k, x, y, z);
        }
    }
    P.needsUpdate = R.needsUpdate = true;
    [[0, 3],
      [N - 1, N - 4]].forEach(([a, b], i) => { v1.subVectors(BP[a], BP[b]).normalize();
        detail.setMatrixAt(i, M.compose(v2.copy(BP[a]).addScaledVector(v1, .06), Q.setFromUnitVectors(Y, v1), S.set(1, 1, 1))); });
    detail.instanceMatrix.needsUpdate = true;
  }
  const H = U.rings, HN = H.length, step = HN / amount;
  return {
    over, low, uK, ringQuantity: HN, BP,
    // k: the knitted share; e: separation 0..1; fiber: flying loops 0..1; dragLace: state of the lace
    update({ k = 2, e = 0, fiber = 0, spin = 0, narrow = false, loosened = 0, flattened = 0, threaded = 1, vt = 0, dragLace = [0, 0, 0], seamK = k }) {
      uK.value = k; clothG.visible = k > .001;
      const E = (a, b) => ease(a, b, e);
      clothG.position.y = .52 * E(.05, .8);
      grid.position.y = Y0 - .40 * E(.12, .9);
      ash.position.y = Y0 - .20 * E(.1, .85);
      tag.position.y = Y0 - .02 * E(.1, .8);
      foam.position.y = Y0 - .70 * E(.05, .95);
      if (Math.abs(rzE - e) > 1e-5) { rzE = e; const a = rubber.geometry.attributes.position, b = E(.0, .9);
        for (const o of rz.parts) { const dx = o.m.x * .13 * b, dy = -(.92 + .06 * Math.cos(o.m.x * 1.4)) * b, dz = o.m.z * .28 * b;
          for (let i = o.s; i < o.s + o.n; i++) a.setXYZ(i, rz.original[i * 3] + dx, rz.original[i * 3 + 1] + dy, rz.original[i * 3 + 2] + dz);
          } a.needsUpdate = true;
        }
      const ck = E(.1, .85);
      U.seam.forEach((c, i) => { const s = Math.max(1e-4, ease(c.k - .01, c.k + .03, seamK * 1.05));
        seam.setMatrixAt(i,
          M.compose(v1.copy(c.p).addScaledVector(v2.set(c.n.x * .3, 0, c.n.z).normalize(), .10 * ck).setY(c.p.y + .10 * ck + .06 * ck * c.p.x),
            Q.setFromUnitVectors(Y, c.t), S.set(s, s, s)));
        });
      seam.instanceMatrix.needsUpdate = true;
      U.eye.forEach((c, i) => { const s = Math.max(1e-4, ease(c.k, c.k + .05, k));
        eye.setMatrixAt(i, M.compose(v1.copy(c.p).addScaledVector(c.n, .016), Q.setFromUnitVectors(Z, c.n), S.set(s, s, s))); });
      eye.instanceMatrix.needsUpdate = true;
      updateLace(loosened, flattened, threaded, dragLace, tag.position.y - Y0, vt);
      // loops: fly around when the parts separate and settle on the seam line during the knitting
      const knit = k > .001 && k < .999 && fiber <= 0; fibers.visible = fiber > .001 || knit; if (!fibers.visible) return;
      let a = 0;
      if (knit) { const f = k * 1.06 - .03 - .012; let lo = 0, hi = HN;
        while (lo < hi) { const m = (lo + hi) >> 1; if (H[m].k < f) lo = m + 1; else hi = m; } a = lo; }
      for (let i = 0; i < amount; i++) {
        if (knit) {
          const h = H[a + i]; if (!h) { fibers.setMatrixAt(i, M.makeScale(1e-4, 1e-4, 1e-4)); continue; }
          const u = (h.k - (k * 1.06 - .042)) / .115; if (u >= 1) { fibers.setMatrixAt(i, M.makeScale(1e-4, 1e-4, 1e-4)); continue; }
          const w = clip(u), s = Math.max(1e-4, 1.12 * ease(1, .55, w)), b = h.k * 90 + h.p.z * 7;
          v1.copy(h.p).addScaledVector(h.n, .010 + .30 * w ** 2.2);
          v1.x += .10 * w * w;
          v1.y += Math.sin(b) * .05 * w;
          v1.z += Math.cos(b) * .05 * w;
          Q.setFromUnitVectors(Z, h.n);
          Q2.setFromAxisAngle(Z, Math.PI / 2 + w * 2.4 * Math.sin(b));
          fibers.setMatrixAt(i, M.compose(v1, Q.multiply(Q2), S.set(s, s, s)));
        } else {
          const h = H[Math.floor(i * step)], c = i * 2.399, yn = i & 1 ? 1 : -1, r = (i * .618) % 1, r2 = (i * .3819) % 1,
            layer = Math.floor(r2 * 5) / 4, r3 = (i * .7548 + r2 * 3.1) % 1,
            f = (yn > 0 ? 0 : Math.PI) + (r - .5) * (2.2 - layer * .5) + Math.sin(spin + c) * .06,
            ex = (narrow ? 1.56 : 1.84) + layer * (narrow ? .34 : .72) + (r3 - .5) * .16, ey = (narrow ? 1.8 : 1.62) + layer * .42,
            w = ease(0, 1, clip(fiber * 1.4 - r * .4));
          v2.set(Math.cos(f) * ex, .72 + Math.sin(f) * ey, (i % 7 < 2 ? .85 : -.85) + (r3 - .5) * .4 + Math.sin(spin * 2 + c) * .06);
          v1.copy(h.p).addScaledVector(h.n, .02 + .5 * Math.sin(w * Math.PI));
          v1.y += clothG.position.y * (1 - w);
          v1.lerp(v2, w);
          const s = Math.max(1e-4, ease(0, .25, w) * (.8 + 2.4 * ((i * .3247) % 1) ** 3));
          Q.setFromAxisAngle(v2.set(Math.sin(c), Math.cos(c * 1.3), Math.sin(c * .7)).normalize(), c + spin * (1 + r));
          fibers.setMatrixAt(i, M.compose(v1, Q, S.set(s, s, s * 1.2)));
        }
      }
      fibers.instanceMatrix.needsUpdate = true;
    },
  };
}
// the points below the sole where threads connect (relative to the center of the group)
export const threadPoints = () => { const R = [];
  for (let i = 0; i < 60; i++) { const x = -1.1 + 2.3 * ((i * .618) % 1), side = i & 1 ? 1 : -1;
    R.push(new THREE.Vector3(x, underY(x) - .02 + Y0, core(x) + side * wideS(x, side) * .75 * ((i * .3819) % 1))); } return R;
  };
export { surfaceN, order };
