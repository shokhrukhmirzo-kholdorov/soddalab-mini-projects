// Objects inside the frames: cliff, lighthouse, iceberg, sailing boat, island with palms
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, ease } from '../shared/utils.js';
import { frameMat } from './materials.js';

const hx = (x, y, z) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
function sh3(x, y, z) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z),
    s = (t) => t * t * (3 - 2 * t),
    u = s(x - i),
    v = s(y - j),
    w = s(z - k),
    L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(hx(i, j, k), hx(i + 1, j, k), u), L(hx(i, j + 1, k), hx(i + 1, j + 1, k), u), v),
    L(L(hx(i, j, k + 1), hx(i + 1, j, k + 1), u), L(hx(i, j + 1, k + 1), hx(i + 1, j + 1, k + 1), u), v),
    w,
  );
}
const fb = (x, y, z) =>
  sh3(x, y, z) * 0.5 + sh3(x * 2.1, y * 2.1, z * 2.1) * 0.27 + sh3(x * 4.3, y * 4.3, z * 4.3) * 0.15 + sh3(x * 9, y * 9, z * 9) * 0.08;
const std = (o) => frameMat('smooth', o),
  M = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    return o;
  };

export function buildCliff({ rx = 1.75, h = 1.5, rz = 1.3, low, color = 0x2c2522, detail = 40, seed = 3 }) {
  let g = new THREE.SphereGeometry(1, low ? 70 : detail * 3, low ? 40 : detail * 2, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i);
    const ug = Math.atan2(z, x),
      qir = 1 - Math.abs(2 * fb(Math.cos(ug) * 2.6 + seed, y * 1.6, Math.sin(ug) * 2.6) - 1),
      k = 0.62 + 0.55 * fb(x * 2.2 + seed, y * 3.4, z * 2.2) + 0.22 * qir;
    const top = ease(0.9, 1, y),
      r = (1 - 0.42 * Math.max(0, y)) * k;
    x *= r;
    z *= r;
    y = y * (0.62 + 0.5 * fb(x * 3 + 9, seed, z * 3)) * (1 - top) + top * 0.86;
    y = (Math.round(y * 9) / 9) * 0.45 + y * 0.55;
    P.setXYZ(i, x * rx, y * h - 0.06, z * rz);
  }
  g = g.toNonIndexed();
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    frameMat('cliff', { color, roughness: 0.82 }),
  );
}

export function buildLighthouse() {
  const G = new THREE.Group(),
    red = 0x9c1c14,
    H = 2.05;
  const tower = M(
    new THREE.CylinderGeometry(0.205, 0.315, H, 40, 24),
    frameMat('tower', { color: 0xffffff, roughness: 0.55 }),
    0,
    H / 2,
    0,
  );
  G.add(tower);
  const metal = std({ color: 0x1a1613, metalness: 0.75, roughness: 0.42 }),
    heat = std({ color: red, roughness: 0.4, metalness: 0.2 }),
    pane = std({ color: 0x120a04, roughness: 0.2, emissive: 0xffa040, emissiveIntensity: 1.5 });
  for (const [y, a] of [
    [0.55, 0.12],
    [1.0, 0.5],
    [1.45, 0.2],
  ]) {
    const r = 0.32 - (y / H) * 0.11 + 0.004,
      w = M(new THREE.BoxGeometry(0.075, 0.13, 0.03), pane, Math.sin(a) * r, y, Math.cos(a) * r);
    w.rotation.y = a;
    G.add(w);
    const q = M(new THREE.BoxGeometry(0.1, 0.155, 0.018), metal, Math.sin(a) * (r - 0.004), y, Math.cos(a) * (r - 0.004));
    q.rotation.y = a;
    G.add(q);
  }
  const twistCord = M(
    new THREE.BoxGeometry(0.13, 0.24, 0.04),
    std({ color: 0x3a1a0c, roughness: 0.6 }),
    Math.sin(-0.35) * 0.315,
    0.13,
    Math.cos(-0.35) * 0.315,
  );
  twistCord.rotation.y = -0.35;
  G.add(twistCord);
  G.add(
    M(
      new THREE.LatheGeometry(
        [
          [0.2, 0],
          [0.26, 0.05],
          [0.33, 0.07],
          [0.33, 0.11],
          [0, 0.11],
        ].map((p) => new THREE.Vector2(...p)),
        40,
      ),
      metal,
      0,
      H - 0.03,
      0,
    ),
  );
  for (const y of [0.16, 0.23]) {
    const t = M(new THREE.TorusGeometry(0.32, 0.007, 6, 48), metal, 0, H + y, 0);
    t.rotation.x = Math.PI / 2;
    G.add(t);
  }
  // railing and window posts: around a circle, merged into one object
  const circle = (g, n, r, y) =>
    M(mergeGeometries(Array.from({ length: n }, (_, i) => g.clone().translate(Math.sin((i / n) * 6.283) * r, y, Math.cos((i / n) * 6.283) * r))), metal);
  G.add(circle(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 5), 18, 0.32, H + 0.15), circle(new THREE.BoxGeometry(0.014, 0.31, 0.014), 10, 0.162, H + 0.24));
  const glass = M(
    new THREE.CylinderGeometry(0.155, 0.165, 0.3, 10, 1, true),
    std({ color: 0xffd9a0, transparent: true, opacity: 0.2, roughness: 0.05 }),
    0,
    H + 0.24,
    0,
  );
  glass.renderOrder = 3;
  G.add(glass);
  const bulb = M(new THREE.CapsuleGeometry(0.07, 0.1, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, H + 0.24, 0);
  G.add(bulb);
  G.add(
    M(
      new THREE.LatheGeometry(
        [
          [0.225, 0],
          [0.22, 0.035],
          [0.15, 0.13],
          [0.05, 0.2],
          [0.035, 0.24],
          [0.04, 0.27],
          [0.02, 0.3],
          [0.008, 0.31],
          [0.006, 0.47],
          [0, 0.47],
        ].map((p) => new THREE.Vector2(...p)),
        32,
      ),
      heat,
      0,
      H + 0.39,
      0,
    ),
  );
  const isHome = new THREE.Group();
  isHome.add(M(new THREE.BoxGeometry(0.36, 0.2, 0.26), std({ color: 0xb8a98f, roughness: 0.8 }), 0, 0.1, 0));
  const roof = M(new THREE.CylinderGeometry(0.02, 0.23, 0.15, 4), heat, 0, 0.27, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.2, 1, 0.9);
  isHome.add(roof);
  isHome.add(M(new THREE.BoxGeometry(0.06, 0.07, 0.01), pane, 0.06, 0.1, 0.135));
  isHome.position.set(0.52, -0.12, 0.1);
  G.add(isHome);
  G.bulb = bulb;
  G.bulbY = H + 0.24;
  return G;
}
// beam of the lighthouse: two opposite cones
export function buildLight(uz = 11) {
  const U = { uK: { value: 1 } },
    G = new THREE.Group();
  for (const s of [1, -1]) {
    const g = new THREE.CylinderGeometry(0.09, 1.15, uz, 40, 1, true);
    g.translate(0, -uz / 2, 0);
    g.rotateZ((Math.PI / 2) * s);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vN=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); vV=-q.xyz; gl_Position=projectionMatrix*q; }',
        fragmentShader: `uniform float uK; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ float l=abs(vP.x)/${uz.toFixed(1)}; float e=pow(abs(dot(normalize(vN),normalize(vV))),1.7); gl_FragColor=vec4(vec3(1.,.62,.27)*e*(1.-l)*(1.-l)*(.34+.5*exp(-l*9.))*uK,1.); }`,
      }),
    );
    m.renderOrder = 4;
    m.frustumCulled = false;
    G.add(m);
  }
  G.U = U;
  return G;
}

export function buildIceberg(low) {
  const m = frameMat('ice', { color: 0xcfeaf2, roughness: 0.38, emissive: 0x06303c, emissiveIntensity: 0.6 });
  const G = new THREE.Group(),
    make = (w, h, d, s, x, z, r) => {
      let g = new THREE.IcosahedronGeometry(1, low ? 4 : 6);
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        let a = P.getX(i),
          b = P.getY(i),
          c = P.getZ(i);
        const k = 0.7 + 0.75 * fb(a * 1.5 + s, b * 1.5, c * 1.5 + s),
          f = (0.3 * Math.round(fb(a * 2 + s, b * 2, c * 2) * 6)) / 6;
        b = b > 0 ? b * (k + f) * (1 - 0.45 * Math.abs(a - 0.22)) : b * 0.4;
        P.setXYZ(i, a * w * k, b * h, c * d * k);
      }
      g.computeVertexNormals();
      const o = M(g, m, x, 0, z);
      o.rotation.y = r;
      G.add(o);
    };
  make(1.6, 2.5, 1.1, 4, 0, 0, 0.3);
  make(0.75, 0.85, 0.6, 9, 2.15, 0.7, 1);
  make(0.45, 0.4, 0.4, 14, -2.1, 1.6, 2);
  return G;
}

export function buildBoat() {
  const G = new THREE.Group(),
    sh = new THREE.Shape();
  sh.moveTo(-0.95, 0.34);
  sh.quadraticCurveTo(-0.9, 0, -0.45, -0.06);
  sh.lineTo(0.55, -0.06);
  sh.quadraticCurveTo(1, 0.08, 1.28, 0.46);
  sh.quadraticCurveTo(0.3, 0.22, -0.95, 0.34);
  const kg = new THREE.ExtrudeGeometry(sh, {
    depth: 0.5,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.1,
    bevelSegments: 4,
    curveSegments: 20,
  });
  kg.translate(0, 0, -0.25);
  const P = kg.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      t = 1 - Math.max(0, (x - 0.1) / 1.35) ** 1.8 * 0.94;
    P.setZ(i, P.getZ(i) * t * (0.62 + 0.5 * ease(-0.06, 0.3, P.getY(i))));
  }
  kg.computeVertexNormals();
  G.add(
    M(
      kg,
      frameMat('boat', { color: 0x5b2a13, roughness: 0.45 }),
    ),
  );
  const oil = std({ color: 0x6a4020, roughness: 0.5 }),
    mt = M(new THREE.CylinderGeometry(0.022, 0.034, 2.75, 10), oil, 0.12, 1.62, 0);
  G.add(mt);
  const boom = M(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 8), oil, -0.4, 0.55, 0.02);
  boom.rotation.z = Math.PI / 2 - 0.03;
  G.add(boom);
  const sailcloth = (a, b, c, q, z0) => {
    const n = 18,
      V = [],
      I = [],
      A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      D = new THREE.Vector3(...c),
      p = new THREE.Vector3();
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const u = i / n,
          w = j / n;
        p.copy(A).lerp(B, u).lerp(D, w);
        V.push(p.x, p.y, z0 + q * Math.sin(Math.PI * u) * (1 - w) * (0.5 + w) * 1.4);
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const k = i * (n + 1) + j;
        I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((V.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return new THREE.Mesh(
      g,
      frameMat('sail', { color: 0xe9dcc2, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x3a2c1a, emissiveIntensity: 0.5 }),
    );
  };
  G.add(sailcloth([-0.88, 0.6, 0], [0.09, 0.6, 0], [0.1, 2.9, 0], 0.22, 0.02), sailcloth([0.17, 0.52, 0], [1.2, 0.5, 0], [0.14, 2.55, 0], 0.2, 0.03));
  const f = M(
    new THREE.SphereGeometry(0.05, 14, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.55, 0.18).multiplyScalar(7) }),
    -0.82,
    0.55,
    0.12,
  );
  G.add(f, M(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), oil, -0.82, 0.43, 0.12));
  return G;
}

export function buildIsland(low) {
  const G = new THREE.Group(),
    sand = new THREE.SphereGeometry(1, 60, 24, 0, 6.2832, 0, 1.5),
    P = sand.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      z = P.getZ(i),
      k = 0.85 + 0.3 * fb(x * 1.6 + 5, 1, z * 1.6);
    P.setXYZ(i, x * 2.3 * k, P.getY(i) * 0.5 * (0.8 + 0.4 * fb(x * 2, 3, z * 2)) - 0.08, z * 1.5 * k);
  }
  sand.computeVertexNormals();
  G.add(
    M(
      sand,
      frameMat('sand', { color: 0xd9b98a, roughness: 0.95 }),
    ),
  );
  const t = buildCliff({ rx: 0.8, h: 0.8, rz: 0.6, low, color: 0x5a5048, detail: 24, seed: 11 });
  t.position.set(-1.0, 0.15, -0.35);
  G.add(t);
  const tan = std({ color: 0x6b5138, roughness: 0.9 }),
    bt = frameMat('leaf', { color: 0x2c6a26, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x0a2408, emissiveIntensity: 0.5 }),
    r = mulberry32(5);
  for (const [x, z, h, eg] of [
    [0.35, 0, 2.5, 0.55],
    [0.85, -0.25, 2.0, 0.8],
    [-0.05, -0.4, 2.2, -0.35],
    [1.15, 0.2, 1.45, 0.7],
  ]) {
    const o = new THREE.Vector3(x, 0.3, z),
      N = (u) => new THREE.Vector3(o.x + eg * u * u, o.y + h * u, o.z),
      c = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(N));
    G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.05, 8), tan));
    const T = N(1),
      V = [],
      I = [];
    for (let b = 0; b < 13; b++) {
      const a = (b / 13) * 6.283 + r() * 0.4,
        L = 0.85 + r() * 0.35,
        os = 0.25 + r() * 0.5,
        e = [Math.cos(a), Math.sin(a)],
        n = 14;
      for (let s = 0; s <= n; s++) {
        const u = s / n,
          y = os * Math.sin(u * 2.1) * 0.7 - u * u * 0.85,
          w = 0.16 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)) * (s % 2 ? 0.45 : 1);
        for (const q of [-1, 0, 1]) V.push(T.x + e[0] * u * L - e[1] * w * q, T.y + y - Math.abs(q) * w * 0.55, T.z + e[1] * u * L + e[0] * w * q);
        if (s) {
          const k = V.length / 3 - 6;
          I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((V.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    G.add(new THREE.Mesh(g, bt));
  }
  return G;
}
