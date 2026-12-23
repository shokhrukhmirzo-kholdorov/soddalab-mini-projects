// The feathers on the move: bird -> golden vortex -> plane (and the trail behind it) -> the egg again. The very same feathers.
import * as THREE from 'three';
import { ease, lerp, mulberry32 } from '../shared/utils.js';
import { base } from './surface.js';
import { featherSpotsOf } from './plane.js';

const V3 = THREE.Vector3,
  PI = Math.PI,
  _g = new V3(),
  _d = new V3(),
  _n = new V3(),
  _p = new V3(),
  _t = new V3(),
  _q = new THREE.Quaternion(),
  SQ = new THREE.Quaternion();
export const DETACH = 22.35,
  LAND = 26.7,
  GO_BACK = 34.45;
const IZ = new THREE.CatmullRomCurve3(
  [
    [-2.9, 0.2, 0],
    [-4.0, -0.2, 0.25],
    [-5.4, -0.62, 0.55],
    [-6.9, -0.35, 0.5],
    [-7.6, 0.75, 0.0],
    [-6.9, 1.85, -0.5],
    [-5.4, 2.25, -0.9],
    [-4.1, 1.75, -1.0],
  ].map((p) => new V3(...p)),
);
IZ.arcLengthDivisions = 120;

export class Vortex {
  constructor(L) {
    this.L = L;
    const r = mulberry32(5858),
      J = featherSpotsOf(),
      order = L.F.map((_, i) => i).sort((a, b) => L.F[b].L - L.F[a].L + (r() - 0.5) * 0.5);
    this.B = [];
    order.forEach((i) => {
      const f = L.F[i],
        spiral = r() < 0.91,
        R = 0.16 + 3.15 * Math.pow(r(), 0.8);
      this.B[i] = {
        spiral,
        R,
        manual: Math.floor(r() * 2),
        jit: (r() + r() + r() - 1.5) * (0.35 + 0.75 * R),
        z: r() - 0.5,
        r1: r(),
        r2: r(),
        r3: r(),
        circle: (r() - 0.5) * 2.2,
        place: null,
        k: 0.62 + r() * 0.5,
        leave:
          f.kind === 'wing'
            ? (1 - f.u) * 0.55 + f.q * 0.03
            : f.kind === 'head'
              ? 1.55 + r() * 0.5
              : f.kind === 'tail'
                ? 0.3
                : 0.55 + r() * 0.5 + (f.h || 0) * 0.35,
      };
    });
    // long feathers go to the wings, short ones to the hull: matched by the nearest length
    const head = new Set(order);
    for (const j of [...J].sort((a, b) => b.L - a.L)) {
      let e = -1,
        m = 9;
      for (const i of head) {
        const d = Math.abs(L.F[i].L - j.L * 1.1);
        if (d < m) {
          m = d;
          e = i;
          if (d < 0.03) break;
        }
      }
      if (e < 0) break;
      head.delete(e);
      this.B[e].place = j;
      j.k = (3.0 - j.x) / 6.2;
    }
  }
  // H: v, sx, sy (fit to the screen), S (the group of the plane)
  update(v, H, S) {
    if (v < DETACH || v >= 36.98) return;
    const { L, B } = this,
      n = L.n,
      w = 1.18 * (H.fast ?? 1),
      raise = ease(24.6, 27.2, v) * 1.1;
    S.updateMatrixWorld();
    const M = S.matrixWorld,
      sk = S.scale.x;
    S.getWorldQuaternion(SQ);
    for (let i = 0; i < n; i++) {
      const b = B[i],
        t0 = DETACH + b.leave,
        u = ease(t0, t0 + 1.15, v);
      if (u <= 0) continue;
      const p = L.p[i],
        q = L.q[i],
        f = L.F[i],
        q0L = L.L[i],
        q0W = L.W[i];
      const qa = GO_BACK + 0.25 + b.r1 * 0.75,
        behind = ease(qa, qa + 1.45, v);
      // vortex
      let ks = 1;
      if (b.spiral) {
        const R = b.R * (1 - 0.1 * ease(25.2, 27, v)),
          th = b.manual * PI + 2.1 * Math.log(R / 0.3) + b.jit / Math.max(0.8, R) - (v - 22.4) * w * (1.25 - 0.1 * R);
        _g.set(Math.cos(th) * R * H.sx, 2.45 + raise + Math.sin(th) * R * H.sy, 0.35 + Math.sin(th * 1 + 0.8) * R * 0.26 + b.z * 0.7);
        // its ends flow slanted to the center, every feather tumbles in its own way; the ones near the center are smaller
        _d.set((Math.sin(th) - 0.38 * Math.cos(th)) * H.sx, (-Math.cos(th) - 0.38 * Math.sin(th)) * H.sy, 0.28 * Math.cos(th) + 0.5 * (b.r1 - 0.5));
        _n.set(1.3 * Math.sin(b.circle * 5 + v * 1.3), 1.1 * Math.cos(b.circle * 8 + v), 0.8);
        ks = (0.24 + 0.3 * R) * (0.45 + 1.35 * b.r3 * b.r3);
      } else {
        const s = (b.r1 + v * 0.3) % 1,
          R = lerp(1.35, 0.25, Math.pow(s, 0.7)) * Math.min(1, H.sx * 1.15),
          th = b.r2 * 2 * PI - v * 3.1 - s * 4;
        _g.set(Math.cos(th) * R, 0.15 + s * (2.4 + raise), Math.sin(th) * R + 0.2);
        _d.set(Math.sin(th) * R, 1.1, -Math.cos(th) * R);
        _n.set(Math.cos(th), 0.2, Math.sin(th));
        ks = 0.8 * ease(0, 0.12, s) * ease(1, 0.85, s);
      }
      _d.normalize();
      base(_d, _n, _q);
      const layer = (Math.min(1.05, Math.max(0.55, f.L)) / f.L) * ks;
      p.lerp(_g, u);
      q.slerp(_q, u);
      let gl = lerp(q0L, f.L * layer, u),
        gw = lerp(q0W, f.L * layer * (0.11 + 0.085 * b.r2), u),
        eg = lerp(L.eg[i], 0.3 + 1.1 * Math.sin(b.circle * 4 + v * 1.6), u),
        glow = 0.42 * u;
      // plane
      const j = b.place;
      if (j) {
        const tj = LAND + j.k * 1.75,
          k = ease(tj - 1.25, tj, v);
        if (k > 0) {
          _p.copy(j.p).applyMatrix4(M);
          _q.copy(SQ).multiply(j.q);
          const arc = Math.sin(PI * k);
          p.lerp(_p, k);
          p.y += arc * 0.35 * b.z;
          p.z += arc * 0.5;
          q.slerp(_q, k);
          gl = lerp(gl, j.L * sk, k);
          gw = lerp(gw, j.W * sk, k);
          eg = lerp(eg, j.eg, k);
          glow = lerp(glow, 0.1 + 0.9 * (1 - ease(tj, tj + 0.9, v)), k);
        }
      } else {
        const tj = 26.3 + b.r1 * 0.9,
          k = ease(tj, tj + 1.5, v);
        if (k > 0) {
          const s = 1 - ((b.r2 + v * 0.055) % 1),
            sq = s * s * 0.6 + s * 0.4;
          IZ.getPointAt(sq, _p);
          IZ.getTangentAt(sq, _t);
          const a = b.circle * 4 + s * 5,
            rr = (0.08 + 0.62 * b.r3) * (0.35 + s);
          _p.y += Math.sin(a) * rr;
          _p.z += Math.cos(a) * rr;
          _p.applyMatrix4(M);
          _d.copy(_t).applyQuaternion(SQ);
          _n.set(0.4 * Math.sin(a), 0.5 * Math.cos(a * 1.3), 1);
          base(_d.normalize(), _n, _q);
          const sparks = ease(0, 0.06, s) * ease(1, 0.86, s),
            kk = sk * (0.42 + 0.75 * b.r3 * b.r3) * sparks;
          p.lerp(_p, k);
          q.slerp(_q, k);
          gl = lerp(gl, 0.6 * kk, k);
          gw = lerp(gw, 0.088 * kk, k);
          glow = lerp(glow, 0.9, k);
        }
      }
      // the way back: the feathers lie on the egg again
      if (behind > 0) {
        _p.copy(L.original.p[i]);
        _q.copy(L.original.q[i]);
        const a = Math.sin(PI * behind),
          th = b.r2 * 6.28 + behind * 5;
        p.lerp(_p, behind);
        p.x += Math.cos(th) * a * 0.9 * H.sx;
        p.z += Math.sin(th) * a * 0.9 + a * 0.5;
        p.y += a * 0.3;
        q.slerp(_q, behind);
        gl = lerp(gl, q0L, behind);
        gw = lerp(gw, q0W, behind);
        eg = lerp(eg, L.original.eg[i], behind);
        glow *= 1 - ease(0.55, 1, behind);
      }
      L.L[i] = gl;
      L.W[i] = gw;
      L.eg[i] = eg;
      L.glow[i] = glow;
    }
  }
  // remembers the state computed by the falcon (for the way back)
  save() {
    const L = this.L;
    if (!L.original) L.original = { p: L.p.map((x) => x.clone()), q: L.q.map((x) => x.clone()), eg: new Float32Array(L.n) };
    for (let i = 0; i < L.n; i++) {
      L.original.p[i].copy(L.p[i]);
      L.original.q[i].copy(L.q[i]);
      L.original.eg[i] = L.eg[i];
    }
  }
}

// ---------- sparks: around the vortex and above the dais ----------
export function buildSpark(Q) {
  const n = Q.amount(900),
    r = mulberry32(77),
    A = new Float32Array(n * 4),
    P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) A.set([r(), r(), r(), r()], i * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('a', new THREE.BufferAttribute(A, 4));
  const u = { uV: { value: 0 }, uK: { value: 0 }, uPx: { value: 800 }, uS: { value: new THREE.Vector3(1, 1, 0) } };
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      vertexShader: `attribute vec4 a; uniform float uV,uK,uPx; uniform vec3 uS; varying float vA; void main(){
    float s=fract(a.x+uV*(.10+.16*a.w)); vec3 p; if(a.y<.42){ float R=.4+3.3*sqrt(a.z), t=a.w*6.283-uV*(1.3-.1*R)*1.18+1.75*log(R/.3); p=vec3(cos(t)*R*uS.x,2.45+uS.z+sin(t)*R*uS.y,.2+(a.x-.5)*2.4); vA=.55; }
    else { float t=a.z*6.283+uV*(.6+a.w), R=(.25+1.5*a.w)*(1.+s*.8); p=vec3(cos(t)*R,.05+s*s*3.4*(.4+a.x)+s*.3,sin(t)*R); vA=1.-s; }
    vA*=uK*(.5+.5*sin(uV*(5.+9.*a.w)+a.x*40.)); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=(.022+.045*a.w*a.w)*uPx/-v.z*uK; }`,
      fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.58,.18)*2.2*vA*smoothstep(.5,.05,d),1.); }',
    }),
  );
  m.frustumCulled = false;
  m.userData.u = u;
  return m;
}
