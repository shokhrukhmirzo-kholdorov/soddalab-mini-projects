// Parts shared by the project pictures: a set of leaves, a tiled roof, a jug, a tree, the sea
import * as THREE from 'three';
import { Assemble, T, KIND, uber, rotary, uSh, uPhase, NOISE } from './materials.js';
import { lerp } from '../shared/utils.js';

const surface = (n, m, f) => {
  const p = [],
    uv = [],
    I = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      p.push(...f(i / n, j / m));
      uv.push(i / n, j / m);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1;
      I.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
export { surface };
// smooth 2D noise, 0..1
const hs = (x, y) => {
  const a = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return a - Math.floor(a);
};
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = x - i,
    b = y - j,
    u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b);
  return lerp(lerp(hs(i, j), hs(i + 1, j), u), lerp(hs(i, j + 1), hs(i + 1, j + 1), u), v);
}
export const fractalNoise = (x, y, n = 4) => {
  let a = 0.5,
    s = 0;
  for (let i = 0; i < n; i++) {
    s += a * noise(x, y);
    x = x * 2.03 + 3.1;
    y = y * 2.03 + 1.7;
    a *= 0.5;
  }
  return s;
};
// ground: x0..x1, z0 (far)..z1 (near), height f(x, z)
export const ground = (x0, x1, z0, z1, n, m, f = () => 0) =>
  surface(n, m, (u, v) => {
    const x = lerp(x0, x1, u),
      z = lerp(z1, z0, v);
    return [x, f(x, z), z];
  });

// leaf shapes: the base at 0, the tip towards +y
export const LEAF = {
  olive: surface(2, 4, (u, v) => {
    const w = 0.1 * Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.94)) ** 0.8;
    return [(u - 0.5) * 2 * w, v, Math.abs(u - 0.5) * 0.07 - 0.16 * v * v];
  }),
  wide: surface(2, 3, (u, v) => {
    const w = 0.26 * Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)) ** 0.7;
    return [(u - 0.5) * 2 * w, v, Math.abs(u - 0.5) * 0.22 - 0.22 * v * v];
  }),
  flower: surface(2, 3, (u, v) => {
    const w = 0.42 * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.86)) ** 0.6;
    return [(u - 0.5) * 2 * w, v, Math.abs(u - 0.5) * 0.3 + 0.24 * v * v];
  }),
  needle: surface(1, 2, (u, v) => [(u - 0.5) * 0.16 * (1 - v), v, 0]),
};
const _c = new THREE.Color(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _m = new THREE.Matrix4();
export class Leaves {
  constructor(r) {
    this.r = r;
    this.L = { olive: [], wide: [], flower: [], needle: [] };
  }
  // p place, n direction (Vector3), size, color [h, s, l] and its spread
  add(kind, p, n, o, color, spread = 0.05, scatter = 0.9) {
    const r = this.r;
    _p.set(n.x + (r() - 0.5) * scatter, n.y + (r() - 0.5) * scatter, n.z + (r() - 0.5) * scatter).normalize();
    _q.setFromUnitVectors(UP, _p).multiply(_qy.setFromAxisAngle(UP, r() * 6.283));
    _s.setScalar(o * lerp(0.7, 1.25, r()));
    this.L[kind].push([
      new THREE.Matrix4().compose(_p.copy(p), _q, _s),
      new THREE.Color().setHSL(color[0] + (r() - 0.5) * spread * 0.5, color[1], Math.max(0.02, color[2] + (r() - 0.5) * spread)),
    ]);
  }
  meshes(shadow = true) {
    const o = [];
    for (const t in this.L) {
      const L = this.L[t];
      if (!L.length) continue;
      const g = new Assemble().add(LEAF[t], { color: 0xffffff, r: 0.62, kind: KIND.leaf, q: t === 'flower' ? 0.1 : 0.05 }).geo();
      const m = new THREE.InstancedMesh(g, leafMat, L.length);
      L.forEach(([M, c], i) => {
        m.setMatrixAt(i, M);
        m.setColorAt(i, c);
      });
      m.castShadow = shadow;
      m.receiveShadow = true;
      m.frustumCulled = false;
      o.push(m);
    }
    return o;
  }
  // shrub: denser on the surface of an ellipsoid
  shrub(kind, m, R, count, o, color, spread) {
    const r = this.r,
      n = new THREE.Vector3(),
      p = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const a = r() * 6.283,
        z = r() * 2 - 1,
        k = Math.sqrt(1 - z * z);
      n.set(Math.cos(a) * k, z, Math.sin(a) * k);
      const q = 0.55 + 0.5 * r() ** 0.5 + 0.16 * Math.sin(a * 5 + z * 7);
      p.set(m[0] + n.x * R[0] * q, m[1] + n.y * R[1] * q, m[2] + n.z * R[2] * q);
      n.y += 0.35;
      this.add(
        kind,
        p,
        n,
        o,
        [color[0], color[1], color[2] * (0.55 + 0.55 * Math.max(0, (q - 0.55) * 1.8) * (0.6 + 0.4 * n.y))],
        spread,
      );
    }
  }
}
const UP = new THREE.Vector3(0, 1, 0),
  _qy = new THREE.Quaternion(),
  leafMat = uber({ direction: THREE.DoubleSide, wind: 0.05, sheen: 0 });
export { leafMat, _m, _e, _c };

// a curved twig: a tube through the points that gets thinner
export function twig(pt, r0, r1, seg = 24, q = 7) {
  const K = new THREE.CatmullRomCurve3(pt.map((a) => (a.isVector3 ? a : new THREE.Vector3(...a)))),
    F = K.computeFrenetFrames(seg),
    g = surface(q, seg, (u, v) => {
      const i = Math.round(v * seg),
        c = K.getPointAt(v),
        a = u * 6.283,
        r = lerp(r0, r1, v) * (1 + 0.12 * Math.sin(a * 3 + v * 9));
      return c
        .addScaledVector(F.normals[i], Math.cos(a) * r)
        .addScaledVector(F.binormals[i], Math.sin(a) * r)
        .toArray();
    });
  return { g, K };
}

// a wavy tiled roof: width along x, sloping along z; its lower edge at z=+d
export function roof(w, d, h, { step = 0.21, split = 0.34 } = {}) {
  const nx = Math.round(w / step) * 6,
    nz = Math.round(d / split) * 3,
    g = surface(nx, nz, (u, w0) => {
      const v = 1 - w0,
        a = u * Math.round(w / step) * Math.PI * 2,
        k = v * Math.round(d / split),
        f = k - Math.floor(k - 1e-6),
        t = Math.cos(a);
      return [(u - 0.5) * w, h * (1 - v) + (t > 0 ? t * 0.055 : t * 0.03) + 0.045 * f - 0.02, v * d];
    });
  return g;
}
export const ROOF = { color: 0xc8683c, r: 0.9, kind: KIND.ceramic },
  WHITE = { color: 0xf1e6d6, r: 0.93, kind: KIND.white },
  CLAY = { color: 0xb9643a, r: 0.85, kind: KIND.ceramic },
  OIL = { color: 0x7a5233, r: 0.72, kind: KIND.wood };
export const jug = (k = 1) =>
  rotary(
    [
      [0, 0],
      [0.16, 0],
      [0.2, 0.02],
      [0.31, 0.2],
      [0.37, 0.42],
      [0.345, 0.62],
      [0.25, 0.78],
      [0.2, 0.83],
      [0.205, 0.87],
      [0.255, 0.9],
      [0.25, 0.935],
      [0.19, 0.93],
      [0.165, 0.86],
      [0, 0.82],
    ].map(([a, b]) => [a * k, b * k]),
    36,
  );

// a window in a dark frame: frame, glass and shutters
export function window(y, x, yb, z, w, h, { color = 0x1f6d86, isOpen = 1, ray = 0 } = {}) {
  const R = { color, r: 0.6, kind: KIND.wood };
  y.add(
    new THREE.BoxGeometry(w, h, 0.04),
    { color: 0x223642, r: 0.12, m: 0.1, kind: KIND.pane, q: ray },
    T(x, yb + h / 2, z - 0.13),
  );
  for (const s of [-1, 1]) y.add(new THREE.BoxGeometry(0.06, h, 0.08), R, T(x + s * (w / 2 - 0.03), yb + h / 2, z - 0.08));
  for (const k of [0, 0.5, 1]) y.add(new THREE.BoxGeometry(w, 0.055, 0.08), R, T(x, yb + 0.03 + k * (h - 0.06), z - 0.08));
  y.add(new THREE.BoxGeometry(0.05, h, 0.08), R, T(x, yb + h / 2, z - 0.08));
  y.add(new THREE.BoxGeometry(w + 0.22, 0.08, 0.16), { color: 0xe2cdb6, r: 0.9, kind: KIND.white }, T(x, yb - 0.04, z + 0.03));
  if (!isOpen) return;
  for (const s of [-1, 1]) {
    const M = T(x + s * (w / 2 + 0.02), yb + h / 2, z + 0.03, 0, s * 0.22, 0),
      k = w / 2,
      g = (a, b, c, d, e, f, rx = 0) =>
        y.add(new THREE.BoxGeometry(d, e, f), R, M.clone().multiply(T(s * (k / 2 + a), b, c, rx)));
    g(-k / 2 + 0.03, 0, 0, 0.06, h, 0.05);
    g(k / 2 - 0.03, 0, 0, 0.06, h, 0.05);
    for (const b of [-1, 0, 1]) g(0, b * (h / 2 - 0.04), 0, k, 0.08, 0.05);
    for (let i = 0; i < 14; i++) g(0, (i / 13 - 0.5) * (h - 0.18), 0, k - 0.12, 0.045, 0.012, 0.6);
  }
}

// sea or pond: color, small waves and sparkles of the sun
export function sea(w, d, { deep = 0x0c4f86, shallow = 0x2f9bb0, horizon = 0x9cc6e0, sun, waves = 1, far = 60 } = {}) {
  const u = {
    uSh,
    uF: uPhase,
    uA: { value: new THREE.Color(deep) },
    uB: { value: new THREE.Color(shallow) },
    uC: { value: new THREE.Color(horizon) },
    uQ: { value: sun.clone().normalize() },
    uT: { value: waves },
    uZ: { value: far },
  };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader:
        'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform vec3 uA,uB,uC,uQ; uniform float uF,uT,uZ; ${NOISE}
      void main(){ vec3 V=vW-cameraPosition; float D=length(V); V/=D; vec2 p=vW.xz;
        float t=6.28318*uF; vec2 a=vec2(cos(t*3.),sin(t*3.))*.7;
        vec2 g=vec2(n3(vec3(p*vec2(1.1,2.6)+a,1.))-.5,n3(vec3(p*vec2(1.1,2.6)-a,5.))-.5)*.5
          +vec2(n3(vec3(p*vec2(.22,.6)+a*.4,2.))-.5,n3(vec3(p*vec2(.22,.6)-a*.4,8.))-.5)*.5;
          g*=uT*.55/(1.+D*.012);
        vec3 n=normalize(vec3(g.x,1.,g.y)); float fr=.03+.97*pow(1.-max(dot(-V,n),0.),4.);
          vec3 c=mix(mix(uB,uA,smoothstep(4.,uZ,D)*.8+.2*n3(vec3(p*.1,3.))),uC,clamp(fr*.75,0.,1.));
        vec3 H=normalize(uQ-V); c+=vec3(1.,.92,.78)*pow(max(dot(n,H),0.),160.)*.8;
          c=mix(c,uC,smoothstep(uZ*.9,uZ*2.6,D)*.65); gl_FragColor=vec4(c,1.); }`,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
