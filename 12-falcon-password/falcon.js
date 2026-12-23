// Falcon: state of the bones -> place of every feather. The result goes to typed arrays, and vortex.js may change them.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { featherSet } from './feather.js';
import { buildFeathers, SHOULDER_O } from './feathers.js';
import { buildHead, buildFoot, buildCore, buildStone, uMelt } from './head.js';

const V3 = THREE.Vector3,
  Qt = THREE.Quaternion,
  PI = Math.PI,
  X = new V3(1, 0, 0),
  Y = new V3(0, 1, 0),
  Z = new V3(0, 0, 1);
const _q = new Qt(),
  _q2 = new Qt(),
  _q3 = new Qt(),
  _my = new THREE.Matrix4(),
  _v = new V3(),
  _s = new V3(),
  _m = new THREE.Matrix4(),
  _e = new THREE.Euler(0, 0, 0, 'YXZ'),
  ONE = new Qt();

export class Falcon extends THREE.Group {
  constructor(Q) {
    super();
    this.F = buildFeathers();
    const n = this.F.length;
    this.n = n;
    this.feather = featherSet(n, Q);
    this.add(this.feather);
    const c = new THREE.Color();
    this.F.forEach((f, i) => this.feather.setColorAt(i, c.setRGB(f.shade, f.shade * (0.94 + 0.1 * f.phase), f.shade * (0.86 + 0.2 * f.phase))));
    this.head = buildHead();
    this.foot = buildFoot();
    this.core = buildCore();
    this.stone = buildStone();
    this.add(this.head.G, this.foot, this.core, this.stone.G);
    this.p = this.F.map(() => new V3());
    this.q = this.F.map(() => new Qt());
    this.L = new Float32Array(n);
    this.W = new Float32Array(n);
    this.eg = new Float32Array(n);
    this.glow = new Float32Array(n);
    this.ridgeK = new Float32Array(n);
    this.F.forEach((f, i) => {
      this.ridgeK[i] = f.ridge || 0;
    });
  }
  // H: waking, C (covering), M (peeking), K (spreading the wings), flap angle, upright, stone, yaw, pitch, roll, kyaw, kpitch, blink, side, wave
  compute(H) {
    const { awake, C, M, K, wave } = H,
      F = this.F,
      thin = wave(8) * 0.012 * awake,
      B = this.head.G;
    const kb = ease(0.05, 0.85, awake),
      eg = 1 - kb;
    B.position.set(0, lerp(2.4, 3.66 + thin - 0.05 * C, kb), lerp(0.8, 0.15 + 0.03 * C, kb) + 0.16 * Math.sin(PI * kb));
    B.scale.setScalar(lerp(1.1, 1.34, kb));
    B.quaternion.setFromEuler(_e.set(lerp(0.34, H.pitch + 0.1 * C, kb), H.yaw * kb, H.roll * kb, 'YXZ'));
    B.updateMatrix();
    // the collar follows the head only in part: it does not hang under the chin when the bird bends down
    _q3.setFromEuler(_e.set(lerp(0.34, H.pitch * 0.25, kb), H.yaw * 0.6 * kb, H.roll * 0.5 * kb, 'YXZ'));
    _my.compose(B.position, _q3, B.scale);
    this.head.setEyes(H.blink, H.kyaw, H.kpitch, H.side);
    _q2.setFromEuler(_e.set(H.pitch * 0.7, H.yaw, H.roll, 'YXZ'));
    this.core.morphTargetInfluences[0] = 1 - ease(0.0, 0.95, awake);
    this.foot.scale.setScalar(lerp(0.42, 1, ease(0.1, 0.9, awake)));
    const tk = H.stone,
      T = this.stone.G;
    T.position.set(0, 2.16 + thin, lerp(0.6, 0.9, ease(0, 0.6, tk)));
    T.scale.setScalar(lerp(0.35, 1.12, ease(0, 0.8, tk)));
    T.rotation.set(-0.1, 0, 0);
    T.visible = tk > 0.002;
    this.stone.u.uK.value = H.stoneGlow;
    for (let i = 0; i < this.n; i++) {
      const f = F[i],
        p = this.p[i],
        q = this.q[i];
      let ls = 1,
        e = 0,
        wk = 1;
      const ku = ease(0, 1, awake * 1.5 - (f.late * 0.5) / 1);
      if (f.kind === 'head') {
        p.copy(f.p);
        q.copy(f.qb);
        e = f.eg;
      } else {
        const E = f.e,
          b = f.b;
        let a = lerp(E.a, b.a, ku),
          r = lerp(E.r, b.r, ku) + 0.1 * Math.sin(PI * ku),
          y = lerp(E.y, b.y, ku);
        q.slerpQuaternions(E.q, b.q, ku);
        ls = lerp(E.ls, b.ls, ku);
        wk = lerp(E.ws || 1, b.ws || 1, ku);
        e = lerp(E.bend, b.bend, ku);
        if (f.kind === 'wing') {
          if (C > 0) {
            const kc = ease(0, 1, C * 1.35 - (f.q === 0 ? f.f * 0.15 : 0.15 + f.u * 0.2)),
              c = f.c;
            a = lerp(a, c.a, kc);
            r = lerp(r, c.r, kc) + 0.34 * Math.sin(PI * kc);
            y = lerp(y, c.y, kc);
            q.slerp(c.q, kc);
            ls = lerp(ls, c.ls, kc);
            wk = lerp(wk, c.ws || 1, kc);
            e = lerp(e, c.bend, kc);
            if (M > 0 && f.m !== c) {
              const km = M * kc,
                m = f.m;
              a = lerp(a, m.a, km);
              r = lerp(r, m.r, km);
              y = lerp(y, m.y, km);
              q.slerp(m.q, km);
              e = lerp(e, m.bend, km);
            }
          }
          if (K > 0) {
            const kk = ease(0, 1, K * 1.45 - (1 - f.u) * 0.1 - f.q * 0.03),
              s = f.s,
              fi = f.side * (H.flapAngle * (0.45 + 0.75 * f.u) + H.upright * 0.42),
              sn = Math.sin(fi),
              cs = Math.cos(fi),
              dx = s.p.x - f.side * SHOULDER_O.x,
              dy = s.p.y - SHOULDER_O.y;
            const x = f.side * SHOULDER_O.x + dx * cs - dy * sn,
              yy = SHOULDER_O.y + dx * sn + dy * cs,
              z = s.p.z + 0.3 * Math.abs(H.flapAngle) * f.u;
            a = lerp(a, Math.atan2(x, z), kk);
            r = lerp(r, Math.hypot(x, z), kk) + 0.1 * Math.sin(PI * kk);
            y = lerp(y, yy, kk);
            q.slerp(_q.setFromAxisAngle(Z, fi).multiply(s.q), kk);
            ls = lerp(ls, s.ls, kk);
            wk = lerp(wk, s.ws, kk);
            e = lerp(e, s.bend - H.flapAngle * 0.25 * f.u, kk);
          }
        } else if (f.kind === 'tail' && K > 0) {
          const s = f.s;
          a = lerp(a, s.a, K);
          r = lerp(r, s.r, K);
          y = lerp(y, s.y, K);
          q.slerp(s.q, K);
          ls = lerp(ls, s.ls, K);
          e = lerp(e, s.bend, K);
        } else if (f.kind === 'body') {
          if (tk > 0 && f.A < 0.62 && f.h > 0.42 && f.h < 0.74) {
            const m = ease(0, 0.7, tk) * (1 - ease(0.36, 0.62, f.A));
            a += f.side * 0.34 * m;
            q.multiply(_q.setFromAxisAngle(Z, -f.side * 0.75 * m));
          } // the chest feathers make room for the stone
        }
        p.set(Math.sin(a) * r, y, Math.cos(a) * r);
        if (f.neck) {
          const w = f.neck * kb;
          _q.slerpQuaternions(ONE, _q2, w);
          p.y -= 3.0;
          p.applyQuaternion(_q);
          p.y += 3.0;
          q.premultiply(_q);
        }
        p.y += thin * Math.min(1, y / 2.4);
      }
      q.multiply(_q.setFromAxisAngle(X, 0.016 * wave(6 + (i % 3), f.phase * 6.28) * (0.4 + 0.6 * awake))); // mechanical feathers never rest
      if (f.kind === 'head') {
        p.applyMatrix4(f.collar ? _my : B.matrix);
        q.premultiply(f.collar ? _q3 : B.quaternion);
        ls = B.scale.x;
      }
      this.L[i] = f.L * ls;
      this.W[i] = f.W * lerp(1, ls, 0.6) * wk;
      this.eg[i] = e;
      this.glow[i] = H.glow || 0;
    }
  }
  writeAll() {
    const S = this.feather.shapeAttr,
      m = this.feather;
    for (let i = 0; i < this.n; i++) {
      m.setMatrixAt(i, _m.compose(this.p[i], this.q[i], _s.set(this.W[i], this.L[i], this.L[i])));
      S.setXYZW(i, this.eg[i], this.ridgeK[i], this.glow[i], this.F[i].phase);
    }
    m.instanceMatrix.needsUpdate = S.needsUpdate = true;
  }
  melt(y) {
    uMelt.uMelt.value = y;
  }
}
