// Plane: nose at +x. Hull, wings, tail, engines, windows and the places where feathers lie
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern, swap } from '../shared/utils.js';
import { base } from './surface.js';

const V3 = THREE.Vector3,
  PI = Math.PI;
const rad = (x) =>
  x > 1.9
    ? 0.45 * Math.pow(Math.max(0, 1 - ((x - 1.9) / 1.62) ** 2.1), 0.62)
    : x < -1.3
      ? THREE.MathUtils.lerp(0.05, 0.45, Math.pow(Math.max(0, (x + 3.55) / 2.25), 0.72))
      : 0.45;
const whiteY = (x) => (x < -1.3 ? 0.3 * ((-1.3 - x) / 2.25) ** 1.5 : x > 2.2 ? -0.1 * ((x - 2.2) / 1.3) ** 1.6 : 0);
export const casing = (x, a, o = new V3()) => {
  const r = rad(x);
  return o.set(x, whiteY(x) + Math.cos(a) * r * 1.02, Math.sin(a) * r);
}; // a: 0 is the top

function casingGeo(n = 90, m = 44) {
  const P = [],
    U = [],
    I = [],
    p = new V3();
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      x = 3.52 - 7.07 * (f < 0.22 ? 0.22 * (f / 0.22) ** 2 * 0.75 + f * 0.25 : f);
    for (let j = 0; j <= m; j++) {
      casing(x, (j / m) * 2 * PI, p);
      P.push(p.x, p.y, p.z);
      U.push(x, j / m);
      if (i < n && j < m) {
        const a = i * (m + 1) + j,
          b = a + m + 1;
        I.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  return geo(P, U, I);
}
function geo(P, U, I) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const h = g.toNonIndexed();
  g.computeVertexNormals();
  void h;
  return g;
}
// wing profile: sections [x, y, z, chord, thickness, normal(ny, nz)]
function wingGeo(K, split = 8, m = 28) {
  const cut = (t) => {
      const k = t * (K.length - 1),
        i = Math.min(K.length - 2, Math.floor(k)),
        f = k - i;
      return K[i].map((v, j) => v + (K[i + 1][j] - v) * f);
    },
    P = [],
    U = [],
    I = [],
    n = split * (K.length - 1);
  for (let i = 0; i <= n; i++) {
    const s = cut(i / n),
      L = Math.hypot(s[5], s[6]);
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * 2 * PI,
        c = (1 - Math.cos(a)) / 2,
        q = c,
        h = Math.sin(a) * Math.sqrt(q) * (1 - q * 0.82) * 1.25 * s[4];
      P.push(s[0] - s[3] * q, s[1] + (h * s[3] * s[5]) / L, s[2] + (h * s[3] * s[6]) / L);
      U.push(i / n, j / m);
      if (i < n && j < m) {
        const b = i * (m + 1) + j,
          d = b + m + 1;
        I.push(b, d, b + 1, d, d + 1, b + 1);
      }
    }
  }
  return geo(P, U, I);
}
const WING = [
  [0.95, -0.2, 0.3, 1.75, 0.13, 1, 0],
  [0.02, -0.1, 1.25, 1.12, 0.11, 1, 0],
  [-1.35, 0.16, 3.1, 0.52, 0.09, 1, 0],
  [-1.52, 0.24, 3.3, 0.44, 0.08, 0.8, -0.6],
  [-1.8, 0.62, 3.42, 0.22, 0.07, 0.12, -1],
];
const TAIL = [
    [-2.45, 0.36, 0.08, 0.85, 0.1, 1, 0],
    [-3.05, 0.46, 1.18, 0.4, 0.08, 1, 0],
  ],
  KEEL = [
    [-2.0, 0.28, 0, 1.35, 0.09, 0, 1],
    [-2.85, 1.05, 0, 0.82, 0.08, 0, 1],
    [-3.35, 1.58, 0, 0.5, 0.07, 0, 1],
  ];
const kz = (g) => {
  const h = g.clone().scale(1, 1, -1),
    i = h.index.array;
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  h.computeVertexNormals();
  return h;
};
const lat = (p, n = 40) =>
  new THREE.LatheGeometry(
    p.map(([a, b]) => new THREE.Vector2(a, b)),
    n,
  ).rotateZ(-PI / 2);

export function buildPlane({ silver = false } = {}) {
  const G = new THREE.Group(),
    u = { uBuild: { value: -9 }, uRay: { value: 0 }, uTk: { value: silver ? 1 : 0 } };
  const eri = (m, title) => {
    const original = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      original?.(sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = swap(
        swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vSm;'),
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSm=position;',
      );
      sh.fragmentShader = swap(
        swap(
          swap(
            sh.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor )', 'fogColor, fogFactor * uTk )')),
            '#include <common>',
            '#include <common>\nvarying vec3 vSm; uniform float uBuild,uRay,uTk; float eh(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }',
          ),
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nfloat eq=vSm.x-uBuild+(eh(floor(vSm*16.))-.5)*.45; if(eq<0.) discard;',
        ),
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.5,.13)*3.*smoothstep(.35,.0,eq);',
      );
    };
    const k = m.customProgramCacheKey?.call(m) || '';
    m.customProgramCacheKey = () => 'plane' + title + k;
    m.fog = true; // the share of fog is in uTk: the golden and the silver plane use one shader
    return m;
  };
  const NQ = `float a=fb3(vP*3.); vec3 q=vP*vec3(1.,1.,1.); float s=sin(q.x*3.1+sin(q.y*5.+q.z*4.)*1.3+q.z*2.2)*1.6+q.y*7.+q.x*1.1; float f=fwidth(s), l=smoothstep(.36,.47,abs(fract(s)-.5))*(1.-smoothstep(.2,.7,f)); float pn=smoothstep(.485,.497,abs(fract(vP.x*1.9)-.5));`;
  const golden = eri(
    pattern(
      new THREE.MeshPhysicalMaterial({
        color: silver ? 0xd5dcea : 0xffd08a,
        envMapIntensity: silver ? 2.6 : 1,
        metalness: silver ? 0.85 : 1,
        roughness: silver ? 0.3 : 0.27,
        clearcoat: 0.6,
        clearcoatRoughness: 0.15,
      }),
      silver ? 'silver12' : 'golden12',
      silver
        ? `float a=fb3(vP*4.); float pn=max(smoothstep(.485,.497,abs(fract(vP.x*1.9)-.5)),smoothstep(.488,.497,abs(fract(vP.y*3.3+.2)-.5))); diffuseColor.rgb*=mix(.7,1.,a)*(1.-.45*pn); slR=mix(1.3,.85,a); slH=-pn*.004;`
        : NQ + 'diffuseColor.rgb*=mix(vec3(.34,.27,.20),vec3(1.),max(l,.42+.35*a))*(1.-.5*pn); slR=mix(1.35,.8,l);',
    ),
    silver ? 'k' : 't',
  );
  const w = wingGeo(WING, 10),
    d = wingGeo(TAIL, 6),
    keel = wingGeo(KEEL, 7);
  const nostril = lat(
      [
        [0.0, -0.62],
        [0.1, -0.6],
        [0.17, -0.42],
        [0.255, -0.2],
        [0.3, 0.1],
        [0.312, 0.32],
        [0.3, 0.45],
        [0.278, 0.48],
        [0.262, 0.44],
        [0.25, 0.3],
      ],
      44,
    ),
    T = [casingGeo(), w, kz(w), d, kz(d), keel];
  for (const s of [-1, 1]) {
    T.push(nostril.clone().translate(1.02, -0.56, s * 1.28));
    const p = wingGeo(
      [
        [1.0, -0.3, 0, 0.95, 0.1, 0, 1],
        [0.75, -0.1, 0, 0.85, 0.1, 0, 1],
      ],
      3,
    ).translate(-0.02, 0.02, s * 1.28);
    T.push(p);
  }
  const mk = (L, m) => {
    const o = new THREE.Mesh(
      mergeGeometries(
        L.map((g) => {
          const h = g.index ? g.toNonIndexed() : g;
          return h;
        }),
      ),
      m,
    );
    o.castShadow = o.receiveShadow = !silver;
    return o;
  };
  G.add(mk(T, golden));
  // engine blades
  const blades = [],
    black = eri(new THREE.MeshStandardMaterial({ color: 0x15161c, metalness: 0.8, roughness: 0.4 }), 's'),
    pr = [];
  for (const s of [-1, 1]) {
    blades.push(new THREE.CircleGeometry(0.262, 32).rotateY(PI / 2).translate(1.3, -0.56, s * 1.28));
    for (let i = 0; i < 18; i++)
      pr.push(
        new THREE.BoxGeometry(0.012, 0.215, 0.038)
          .rotateY(0.7)
          .translate(0, 0.14, 0)
          .rotateX((i / 18) * 2 * PI)
          .translate(1.325, -0.56, s * 1.28),
      );
    pr.push(new THREE.SphereGeometry(0.06, 14, 10).scale(1.7, 1, 1).translate(1.33, -0.56, s * 1.28));
  }
  G.add(mk(blades, black), mk(pr, eri(new THREE.MeshStandardMaterial({ color: silver ? 0x8d97a8 : 0xd9a55c, metalness: 1, roughness: 0.3 }), 's')));
  // passenger windows and the cockpit
  const windowGlass = [],
    on = eri(new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.66, 0.3).multiplyScalar(silver ? 1.6 : 3.4) }), 'o'),
    p = new V3(),
    n = new V3();
  on.onBeforeCompile = ((f) => (sh, r) => {
    const t = sh.fragmentShader;
    sh.fragmentShader = t.includes('emissivemap_fragment')
      ? t
      : t.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 totalEmissiveRadiance=vec3(0.);\n#include <emissivemap_fragment>');
    f(sh, r);
  })(on.onBeforeCompile);
  const pane = new THREE.PlaneGeometry(0.085, 0.135, 1, 1);
  for (const s of [-1, 1])
    for (let i = 0; i < 27; i++) {
      const x = 2.05 - i * 0.148;
      if (i === 9 || i === 18) continue;
      const a = s * 1.33;
      casing(x, a, p);
      n.set(0, Math.cos(a), Math.sin(a));
      windowGlass.push(
        pane
          .clone()
          .applyMatrix4(new THREE.Matrix4().makeBasis(new V3(s, 0, 0), new V3(0, Math.sin(a) * s, -Math.cos(a) * s), n))
          .translate(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006),
      );
    }
  G.add(mk(windowGlass, on));
  const cable = [],
    km = eri(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b2f8a,
        metalness: 0.2,
        roughness: 0.08,
        clearcoat: 1,
        emissive: 0x0a3cff,
        emissiveIntensity: silver ? 0.05 : 0.28,
      }),
      'c',
    );
  for (const s of [-1, 1])
    for (const [x0, x1, a0, a1] of [
      [2.62, 2.92, 0.1, 0.62],
      [2.5, 2.86, 0.68, 1.12],
    ]) {
      const P = [],
        U = [],
        I = [],
        m = 6;
      for (let i = 0; i <= m; i++)
        for (let j = 0; j <= m; j++) {
          const a = s * (a0 + ((a1 - a0) * j) / m),
            x = x0 + (x1 - x0) * (i / m) - 0.1 * (j / m);
          casing(x, a, p);
          const c = casing(x, a, new V3())
            .setY(p.y - whiteY(x))
            .setX(0.0)
            .normalize();
          P.push(p.x + 0.006, p.y + c.y * 0.01, p.z + c.z * 0.01);
          U.push(i / m, j / m);
          if (i < m && j < m) {
            const q = i * (m + 1) + j,
              b = q + m + 1;
            s > 0 ? I.push(q, b, q + 1, b, b + 1, q + 1) : I.push(q, q + 1, b, b, q + 1, b + 1);
          }
        }
      cable.push(geo(P, U, I));
    }
  km.side = THREE.DoubleSide;
  G.add(mk(cable, km));
  G.userData.u = u;
  return G;
}

// ---------- places for the feathers: from nose to tail ----------
export function featherSpotsOf() {
  const J = [],
    p = new V3(),
    b = new V3(),
    c = new V3();
  let k = 0;
  const add = (P, d, n, L, W, eg = 0) =>
    J.push({
      p: P.clone().addScaledVector(n, 0.012),
      q: base(d.clone().normalize().multiplyScalar(Math.cos(0.035)).addScaledVector(n, Math.sin(0.035)), n),
      L,
      W,
      eg,
      x: P.x,
    });
  for (let x = 2.55; x > -3.0; x -= 0.3, k++) {
    const r = rad(x),
      m = Math.max(5, Math.round(10 * Math.sqrt(r / 0.45)));
    for (let j = 0; j < m; j++) {
      const a = ((j + (k % 2) * 0.5) / m) * 2 * PI,
        A = Math.abs(((a + PI) % (2 * PI)) - PI);
      if (A > 1.02 && A < 1.62 && x < 2.3 && x > -1.9) continue;
      casing(x, a, p);
      casing(x - 0.03, a, b);
      casing(x, a + 0.03, c);
      const d = b.sub(p).normalize(),
        n = new V3().crossVectors(d, c.sub(p)).normalize();
      if (n.y * Math.cos(a) + n.z * Math.sin(a) < 0) n.negate();
      add(p, d, n, 0.44, 0.105 * (r / 0.45) + 0.02);
    }
  }
  const surface = (K, i, f, ch, up) => {
    const s = K[i].map((v, j) => v + (K[i + 1][j] - v) * f),
      h = Math.sin(Math.acos(1 - 2 * ch)) * Math.sqrt(ch) * (1 - ch * 0.82) * 1.25 * s[4] * s[3] * up;
    return new V3(s[0] - s[3] * ch, s[1] + h, s[2]);
  };
  for (const s of [-1, 1])
    for (const up of [1, -1])
      for (let i = 0; i < 13; i++)
        for (const ch of [0.1, 0.48]) {
          const q = (i / 12) * 1.92,
            a = surface(WING, Math.floor(q), q % 1, ch, up);
          if (up < 0 && Math.abs(a.z - 1.28) < 0.3) continue;
          const L = 0.8 - 0.22 * q;
          a.z *= s;
          add(a, new V3(-1, 0.02 * up, 0.16 * s), new V3(0, up, 0), L * 0.62, 0.135);
        }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const a = surface(TAIL, 0, i / 4.4, 0.12, 1);
      a.z *= s;
      add(a, new V3(-1, 0, 0.3 * s), new V3(0, 1, 0), 0.44 - 0.04 * i, 0.11);
    }
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const f = i / 5.5;
      add(new V3(-2.25 - 1.12 * f, 0.52 + 1.0 * f, 0.035 * s), new V3(-1, 0.35, 0), new V3(0, 0, s), 0.66 - 0.22 * f, 0.13);
    }
  return J.sort((a, b) => b.x - a.x);
}
