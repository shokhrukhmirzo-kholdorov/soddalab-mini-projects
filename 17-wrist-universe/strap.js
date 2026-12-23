// Two straps: a coil in the air (A) and a loop on the wrist (B). The turn of every piece is blended and the strap is put together again with its length kept
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { strapMat, strapU } from './materials.js';

const N = 104, KE = 15, V = THREE.Vector3;
const XB = [[[1.335, -.375], [1.475, -.485], [1.66, -.74], [1.775, -1.15], [1.74, -1.62], [1.52, -2.08], [1.10, -2.46], [.52, -2.70], [-.10, -2.77], [-.62, -2.70]],
  [[1.335, -.375], [1.475, -.485], [1.66, -.74], [1.775, -1.15], [1.73, -1.62], [1.49, -2.04], [1.06, -2.38], [.52, -2.575], [.12, -2.62]]];
const base = (n, t, q, m) => { const w = new V().crossVectors(n, t).normalize(), nn = new V().crossVectors(t, w).normalize(); return q.setFromRotationMatrix(m.makeBasis(w, nn, t)); };

class Strap {
  constructor(i, mat, lining) {
    this.i = i; this.g = new THREE.Group(); if (i) this.g.rotation.z = Math.PI;
    const curve = new THREE.CatmullRomCurve3(XB[i].map(([y, z]) => new V(0, y, z)), false, 'centripetal'); curve.arcLengthDivisions = 800; this.L = curve.getLength();
    const m = new THREE.Matrix4(), t = new V(), n = new V(); this.p0 = curve.getPointAt(0); this.qB = [];
    for (let k = 0; k <= N; k++) { curve.getTangentAt(k / N, t); n.set(0, -t.z, t.y); this.qB.push(base(n, t, new THREE.Quaternion(), m)); }
    this.qA = Array.from({ length: N + 1 }, () => new THREE.Quaternion()); this.q = Array.from({ length: N + 1 }, () => new THREE.Quaternion()); this.P = Array.from({ length: N + 1 }, () => new V());
    const surface = (k, mm) => {
      const g = new THREE.BufferGeometry(), I = [], uv = []; for (const a of ['position', 'normal']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array((N + 1) * k * 3), 3).setUsage(THREE.DynamicDrawUsage));
      for (let a = 0; a <= N; a++) for (let b = 0; b < k; b++) { uv.push(0, a / N * this.L); if (a < N && b < k - 1) { const p = a * k + b; I.push(p, p + 1, p + k, p + k, p + 1, p + k + 1); } }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); const o = new THREE.Mesh(g, mm); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.g.add(o); return o;
    };
    this.over = surface(KE, mat); this.inner = surface(5, lining);
    // cross-section: [u -1..1, height 0..1, normal u, normal n]
    this.slices = Array.from({ length: KE }, (_, j) => { const a = Math.PI * (1 - j / (KE - 1)), c = Math.cos(a), s = Math.sin(a), u = Math.sign(c) * Math.abs(c) ** .34, h = Math.abs(s) ** .55; return [u, h, Math.sign(c) * Math.abs(c) ** 5, Math.max(.05, s ** .5)]; });
    [this.over, this.inner].forEach((o, ii) => { const k = ii ? 5 : KE, uv = o.geometry.attributes.uv; for (let a = 0; a <= N; a++) for (let b = 0; b < k; b++) uv.setX(a * k + b, .5 * this.en(a / N) * (ii ? b / 2 - 1 : this.slices[b][0])); });
    this.amount = Math.floor((this.L - .3) / .078);
  }
  en(f) {   // the full width, not half
    const s = f * this.L, detail = this.i ? 1 : Math.sqrt(Math.max(.0001, 1 - Math.max(0, (s - this.L + .30) / .30) ** 2.4)); return lerp(1.035, .80, ease(0, this.L * .75, s)) * lerp(1, detail, 1);
  }
  height(f) { const s = f * this.L, q = Math.min(1, s / .05, (this.L - s) / .05); return (.062 + .050 * (1 - ease(.2, 1.7, s))) * Math.sqrt(Math.max(0, q)); }
  bend(p, enter, sway, narrow) {
    const { qA, qB, q, P, L } = this, m = new THREE.Matrix4(), t = new V(), n = new V(), ro = narrow ? 1.5 : 1.78, uz = narrow ? 1.32 : 1.55, th0 = -.35 + sway - (1 - enter) * 2.2, ph = -.17, ds = L / N;
    for (let k = 0; k <= N; k++) { const th = th0 + k / N * L * uz / ro, c = Math.cos(th), s = Math.sin(th); t.set(-s, ph, c).normalize(); n.set(c, 0, s); base(n, t, qA[k], m); }
    const th = th0, A = new V(Math.cos(th) * ro, narrow ? 2.25 : 2.1, Math.sin(th) * ro), e = ease(0, 1, p), w = 1 - e;
    A.x += (1 - enter) * 2.5; A.y += (1 - enter) * 4.6; A.z -= (1 - enter) * 1.5; const C = new V(0, 2.35, -1.2);
    P[0].set(0, 0, 0).addScaledVector(A, w * w).addScaledVector(C, 2 * w * e).addScaledVector(this.p0, e * e);
    for (let k = 0; k <= N; k++) {
      const f = k / N, z = ease(.0 + f * .34, .62 + f * .38, p); q[k].slerpQuaternions(qA[k], qB[k], z);
      if (k) { t.set(0, 0, 1).applyQuaternion(q[k - 1]); n.set(0, 0, 1).applyQuaternion(q[k]); P[k].copy(P[k - 1]).addScaledVector(t.add(n).normalize(), ds * lerp(uz, 1, ease(0, .55, p))); }
    }
    const w3 = new V(), n3 = new V(), write = (o, K, f) => {
      const a = o.geometry.attributes.position.array, b = o.geometry.attributes.normal.array; let x = 0;
      for (let k = 0; k <= N; k++) { w3.set(1, 0, 0).applyQuaternion(q[k]); n3.set(0, 1, 0).applyQuaternion(q[k]); const en = this.en(k / N) * .5, h = this.height(k / N);
        for (let j = 0; j < K; j++) { const [u, hh, nu, nn] = f(j), U = u * en, H = hh * h, l = 1 / Math.hypot(nu, nn);
          a[x] = P[k].x + w3.x * U + n3.x * H; a[x + 1] = P[k].y + w3.y * U + n3.y * H; a[x + 2] = P[k].z + w3.z * U + n3.z * H; b[x] = (w3.x * nu + n3.x * nn) * l; b[x + 1] = (w3.y * nu + n3.y * nn) * l; b[x + 2] = (w3.z * nu + n3.z * nn) * l; x += 3; } }
      o.geometry.attributes.position.needsUpdate = o.geometry.attributes.normal.needsUpdate = true;
    };
    write(this.over, KE, (j) => this.slices[j]); write(this.inner, 5, (j) => [j / 2 - 1, 0, 0, -1]);
  }
  point(f, p, q) { const x = Math.min(N - .001, Math.max(0, f * N)), k = Math.floor(x); p.copy(this.P[k]).lerp(this.P[k + 1], x - k); q.copy(this.q[k]).slerp(this.q[k + 1], x - k); }
}

export function buildStrap(hand) {
  const G = new THREE.Group(), mat = strapMat(), lining = strapMat(true), T = [0, 1].map((i) => new Strap(i, mat, lining)); T.forEach((t) => G.add(t.g));
  // seams: along both edges, on the outside and inside
  const thread = new THREE.MeshStandardMaterial({ color: 0xe0b072, roughness: .75 }), geo = new THREE.CapsuleGeometry(.0088, .040, 4, 8).rotateX(Math.PI / 2), seam = T.map((t) => { const o = new THREE.InstancedMesh(geo, thread, t.amount * 4); o.frustumCulled = false; o.castShadow = true; t.g.add(o); return o; });
  // buckle: at the end of the second strap
  const path = new THREE.CatmullRomCurve3([[-.5, -.17], [-.5, .17], [-.42, .23], [.42, .23], [.5, .17], [.5, -.17], [.42, -.23], [-.42, -.23]].map(([x, z]) => new V(x, 0, z)), true, 'catmullrom', .25), buckle = new THREE.Group(), tq = new THREE.Mesh(new THREE.TubeGeometry(path, 96, .034, 10, true), hand), tongue = new THREE.Mesh(new THREE.CapsuleGeometry(.02, .40, 4, 10).rotateX(Math.PI / 2), hand); tongue.position.set(0, -.05, 0); buckle.add(tq, tongue); buckle.scale.setScalar(.86); T[1].g.add(buckle); buckle.traverse((o) => { o.castShadow = true; });
  const p = new V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), single = new V(1, 1, 1), sv = new V(), slanted = new THREE.Quaternion(); let keys = '';
  return {
    group: G, thread,
    put({ p: pull, enter, sway, narrow, threads }) {
      G.visible = enter > .002; if (!G.visible) return;
      const k = [pull, pull >= 1 ? 1 : enter, pull >= 1 ? 0 : sway, narrow, threads].map((x) => (+x).toFixed(4)).join(); if (k === keys) return; keys = k;
      T.forEach((t, ii) => {
        t.bend(pull, enter, sway * (ii ? -1 : 1), narrow); sv.copy(single).multiplyScalar(Math.max(.001, threads)); let n = 0;
        for (let i = 0; i < t.amount; i++) for (const s of [-1, 1]) for (const face of [1, -1]) {
          const f = (.10 + i * .078) / t.L; t.point(f, p, q); const en = t.en(f) * .5 - .062, h = t.height(f) * .93; if (en < .1) sv.setScalar(.001);
          p.addScaledVector(new V(1, 0, 0).applyQuaternion(q), s * en).addScaledVector(new V(0, 1, 0).applyQuaternion(q), face > 0 ? h : -.003); q2.copy(q).multiply(slanted.setFromAxisAngle(new V(0, 1, 0), s * face * .16)); seam[ii].setMatrixAt(n++, M.compose(p, q2, sv));
        }
        seam[ii].instanceMatrix.needsUpdate = true;
      });
      T[1].point(1, p, q); buckle.position.copy(p).addScaledVector(new V(0, 0, 1).applyQuaternion(q), .06).addScaledVector(new V(0, 1, 0).applyQuaternion(q), .05); buckle.quaternion.copy(q);
    },
  };
}
export { strapU };
