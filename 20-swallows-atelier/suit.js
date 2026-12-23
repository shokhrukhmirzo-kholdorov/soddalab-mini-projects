// Geometry of the suit: thick shells of cloth (front, back, sleeve, facing, lapel, pockets)
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { body, angle, edge, sleeve, lapelP, facingP, frontZ, backZ, profile, landingOrder, LAPEL, YT } from './shape.js';
import { clothMat, shadowMat, U } from './cloth-material.js';

const V = (a) => new THREE.Vector3(...a), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
class Collection {
  constructor() {
    this.p = [];
    this.n = [];
    this.q = [];
    this.t = [];
    this.s = [];
    this.e = [];
    this.i = [];
  }
  point(p, n, q, t, s, e) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.q.push(...q);
    this.t.push(t);
    this.s.push(s);
    this.e.push(e);
    return this.t.length - 1;
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('uv', f(this.q, 2));
    g.setAttribute('aT', f(this.t, 1));
    g.setAttribute('aS', f(this.s, 1));
    g.setAttribute('aE', f(this.e, 1));
    g.setIndex(this.i);
    return g;
  }
}

// f(u,v) -> [x,y,z]; outer face, lining and a rounded edge. closed: u is a closed ring
function shell(Y, As, nu, nv, f, { thick = .03, kind = 0, side = 1, circle = false, uv, ord, edges = [1, 1, 1, 1] }) {
  const P = [], W = nu + 1, id = (i, j) => j * W + i;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(V(f(i / nu, j / nv)));
  const Nn = P.map((_, k) => {
    const i = k % W, j = (k - i) / W;
    let a = i - 1, b = i + 1;
    if (circle) {
      if (a < 0) a = nu - 1;
      if (b > nu) b = 1;
    } else {
      a = Math.max(0, a);
      b = Math.min(nu, b);
    }
    let c = Math.max(0, j - 1), d = Math.min(nv, j + 1);
    v1.subVectors(P[id(b, j)], P[id(a, j)]);
    v2.subVectors(P[id(i, d)], P[id(i, c)]);
    if (v1.lengthSq() < 1e-9) v1.subVectors(P[id(b, Math.min(nv, j + 2))], P[id(a, Math.min(nv, j + 2))]);
    const o = new THREE.Vector3().crossVectors(v1, v2).multiplyScalar(side);
    return o.lengthSq() < 1e-12 ? o.set(0, -.8, .6) : o.normalize();
  });
  // distance to the edge
  const su = new Float32Array(P.length), sv = new Float32Array(P.length);
  for (let j = 0; j <= nv; j++) for (let i = 1; i <= nu; i++) su[id(i, j)] = su[id(i - 1, j)] + P[id(i, j)].distanceTo(P[id(i - 1, j)]);
  for (let i = 0; i <= nu; i++) for (let j = 1; j <= nv; j++) sv[id(i, j)] = sv[id(i, j - 1)] + P[id(i, j)].distanceTo(P[id(i, j - 1)]);
  const E = (i, j) => {
    let e = 9;
    const k = id(i, j);
    if (!circle) {
      if (edges[0]) e = Math.min(e, su[k]);
      if (edges[1]) e = Math.min(e, su[id(nu, j)] - su[k]);
    }
    if (edges[2]) e = Math.min(e, sv[k]);
    if (edges[3]) e = Math.min(e, sv[id(i, nv)] - sv[k]);
    return e;
  };
  const T = P.map((p) => ord([p.x, p.y, p.z])),
    q = (i, j) => uv ? uv(i / nu, j / nv, P[id(i, j)], su[id(i, j)], sv[id(i, j)]) : [P[id(i, j)].x, P[id(i, j)].y];
  const O = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = id(i, j);
    O.push(Y.point(P[k], Nn[k], q(i, j), T[k], kind, E(i, j)));
    v3.copy(P[k]).addScaledVector(Nn[k], -thick);
    I.push(As.point(v3, v2.copy(Nn[k]).negate(), q(i, j), T[k], kind, 1));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1),
      z = (Y, L, t) => t > 0 ? Y.i.push(L[a], L[b], L[c], L[b], L[d], L[c]) : Y.i.push(L[a], L[c], L[b], L[b], L[c], L[d]);
    z(Y, O, side);
    z(As, I, -side);
  }
  // rounded edge: a half circle from the outer face to the lining
  const draw = (R, inside) => {
    const M = 4;
    let previous = null;
    R.forEach((k, n) => {
      const o = inside[n], nx = R[Math.min(R.length - 1, n + 1)], pr = R[Math.max(0, n - 1)];
      v1.subVectors(P[nx], P[pr]).normalize();
      const t = new THREE.Vector3().subVectors(P[k], P[o]);
      t.addScaledVector(v1, -t.dot(v1));
      t.addScaledVector(Nn[k], -t.dot(Nn[k])).normalize();
      const qi = q(k % W, (k - k % W) / W), layer = [];
      for (let m = 0; m <= M; m++) {
        const a = m / M * Math.PI, c = Math.cos(a), s = Math.sin(a),
          nn = new THREE.Vector3().copy(Nn[k]).multiplyScalar(c).addScaledVector(t, s),
          p = new THREE.Vector3().copy(P[k]).addScaledVector(Nn[k], -thick / 2).addScaledVector(nn, thick / 2);
        layer.push(Y.point(p, nn, [qi[0] + a * .01, qi[1] + a * .01], T[k], kind, -1));
      }
      if (previous) {
        v2.crossVectors(v1, t);
        const w = v2.dot(Nn[k]) > 0 ? 1 : -1;
        for (let m = 0; m < M; m++) {
          const a = previous[m], b = layer[m], c = previous[m + 1], d = layer[m + 1];
          w > 0 ? Y.i.push(a, c, b, b, c, d) : Y.i.push(a, b, c, b, d, c);
        }
      }
      previous = layer;
    });
  };
  const jj = [...Array(nv + 1).keys()], ii = [...Array(nu + 1).keys()];
  if (!circle) {
    if (edges[0]) draw(jj.map((j) => id(0, j)), jj.map((j) => id(1, j)));
    if (edges[1]) draw(jj.map((j) => id(nu, j)), jj.map((j) => id(nu - 1, j)));
  }
  if (edges[2]) draw(ii.map((i) => id(i, 0)), ii.map((i) => id(i, 1)));
  if (edges[3]) draw(ii.map((i) => id(i, nv)), ii.map((i) => id(i, nv - 1)));
}

// rows of the body: denser at the shoulder
const row = (v) => v < .8 ? 2.68 * v / .8 : 2.68 + .37 * (v - .8) / .2;
export function bodyP(u, v) {   // u: from the right front edge around the back to the left front edge
  const y = row(v), a = angle(edge(1, y), y), b = angle(edge(-1, y), y) - Math.PI * 2, q = u + .055 * Math.sin(u * Math.PI * 2) * -1,
    th = lerp(a, b, q);
  const near = Math.exp(-Math.pow((y - YT) / .34, 2)), c = Math.cos(th), front = Math.sin(th) > 0 ? 1 : 0;
  // pull folds around the button and the curve of the waist
  const turn = front * near * .012 * Math.sin(Math.atan2(y - YT + .02, Math.abs(c) + .05) * 11) * ease(.08, .3, Math.abs(c)) * ease(.98, .6, Math.abs(c))
    + .010 * Math.sin(th * 5 + y * 1.3) * ease(1.1, 0, y);
  const p = body(th, y, .012 + turn), over = ease(.42, .0, u) * front;
  p[2] += .034 * ease(.40, .05, Math.abs(p[0])) * (u < .5 ? 1 : 0) * front + 0 * over;
  return p;
}
// keep the grain of the cloth upright: the horizontal coordinate is measured along the surface from the front middle, not from the curved edge
const arcLength = (x, y, back) => {
  let s = 0, z0 = 0;
  for (let i = 0; i <= 28; i++) {
    const t = Math.abs(x) * Math.sin(i / 28 * Math.PI / 2), z = back ? backZ(t, y) : frontZ(t, y);
    if (i) s += Math.hypot(t - Math.abs(x) * Math.sin((i - 1) / 28 * Math.PI / 2), z - z0);
    z0 = z;
  }
  return s;
};
const clothUv = (u, v, p) => {
  const y = p.y, seam = profile(y)[0], s = p.z > 0 ? arcLength(p.x, y, false) : arcLength(seam, y, false) + arcLength(seam, y, true) - arcLength(p.x, y, true);
  return [Math.sign(p.x) * s + 5.1, y];
};

export function buildSuit(Q) {
  const Y = new Collection(), As = new Collection(), z = Q.low ? .7 : 1, n = (k) => Math.round(k * z);
  shell(Y, As, n(170), n(110), bodyP, { thick: .028, uv: clothUv, ord: (p) => landingOrder(p, 'body'), edges: [1, 1, 1, 0], side: 1 });
  for (const y of [1, -1]) shell(Y, As, n(48), n(84), (u, v) => sleeve(y, u, v),
    {
      thick: .024, kind: 1, circle: true, side: y, uv: (u, v, p, su, sv) => [u * 1.62 + 9 * y, 2.8 - sv], ord: (p) => landingOrder(p, 'sleeve'),
      edges: [0, 0, 0, 1]
    });
  // side pocket: flap and piping
  for (const s of [1, -1]) {
    const surface = (x, y, o) => [x * s, y, frontZ(x, y) + o],
      yn = (u, v) => ({
        x: lerp(.235, .635, u) + (u - .5) * -.035 * ease(.6, 1, v), y: .805 + .03 * u - v * .205 + .022 * Math.pow(Math.abs(u * 2 - 1), 5) * v
      });
    shell(Y, As, n(26), n(10), (u, v) => {
      const p = yn(u, v);
      return surface(p.x, p.y, .052 + .012 * Math.sin(v * 2.6));
    }, { thick: .024, side: -s, uv: (u, v, p) => [p.x * 1.05 + 5, p.y], ord: (p) => landingOrder(p, 'body') });
    shell(Y, As, n(26), 4, (u, v) => {
      const p = yn(u, 0);
      return surface(p.x, p.y + .034 - v * .03, .036 + .008 * Math.sin(v * 3.1));
    }, { thick: .02, side: -s, uv: (u, v, p) => [p.y * 1.1 + 5, p.x], ord: (p) => landingOrder(p, 'body') });
  }
  // chest pocket (on the visible right side), slightly slanted
  shell(Y, As, n(22), n(8), (u, v) => {
    const p = KC(u, 1 - v);
    return [p[0], p[1], frontZ(p[0], p[1]) + .060 + .010 * Math.sin((1 - v) * 3.1)];
  }, { thick: .026, side: -1, uv: (u, v, p) => [p.x + .2 * p.y + 5, p.y - .2 * p.x], ord: (p) => landingOrder(p, 'body') });
  const mat = clothMat({ garment: true, seam: true }), as = clothMat({ garment: true, lining: true }), shadow = shadowMat(), g = new THREE.Group();
  const m1 = new THREE.Mesh(Y.geo(), mat), m2 = new THREE.Mesh(As.geo(), as);
  for (const m of [m1, m2]) {
    m.castShadow = m === m1;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.customDepthMaterial = shadow;
    g.add(m);
  }

  // lapel: bends smoothly between its three shapes
  const shape = {};
  for (const t of Object.keys(LAPEL)) {
    const A = new Collection(), C = new Collection();
    lapelFold(A, C, t, n);
    shape[t] = [A.geo(), C.geo()];
  }
  const yg = shape.notch.map((x) => x.clone()), y1 = new THREE.Mesh(yg[0], mat), y2 = new THREE.Mesh(yg[1], clothMat({ garment: true, lining: true, oz: { roughness: .95, specularIntensity: .05, sheen: .1, envMapIntensity: .3 } }));
  for (const m of [y1, y2]) {
    m.castShadow = m === y1;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.customDepthMaterial = shadow;
    g.add(m);
  }
  let cache = '';
  g.lapel = (a, b, f) => {
    const k = a + b + f.toFixed(3);
    if (k === cache) return;
    cache = k;
    yg.forEach((o, i) => {
      for (const n of ['position', 'normal', 'aE', 'uv']) {
        const D = o.attributes[n].array, A = shape[a][i].attributes[n].array, B = shape[b][i].attributes[n].array;
        if (f <= 0) D.set(A);
        else if (f >= 1) D.set(B); else for (let j = 0; j < D.length; j++) D[j] = A[j] + (B[j] - A[j]) * f;
        o.attributes[n].needsUpdate = true;
      }
    });
  };
  g.U = U;
  return g;
}
export const KC = (u, v) => {
  const x = lerp(.405, .65, u);
  return [x, 2.035 + .105 * v + (u - .5) * .055];
};
function lapelFold(Y, As, kind, n) {
  const o = (p) => landingOrder(p, 'lapel');
  for (const s of [1, -1]) shell(Y, As, n(22), n(64), (u, v) => {
    const p = facingP(kind, u, v);
    return [p[0] * s, p[1], p[2] + (s > 0 ? .03 * ease(.4, .05, Math.abs(p[0])) : 0)];
  }, { thick: .030, kind: 2, side: s, uv: (u, v, p) => [p.x * 1.02 * .96 - p.y * .28 * s + 12, p.y * .96 + p.x * .28 * s], ord: o });
  shell(Y, As, n(110), n(12), (u, v) => lapelP(kind, u, v), { thick: .030, kind: 2, side: 1, uv: (u, v, p, su) => [v * .3 + 20, su], ord: o });
}
