// The cliff, floating islands, castles, waterfalls, the tree, grass and flowers
import * as THREE from 'three';
import { mulberry32, lerp, ease } from '../shared/utils.js';
import { Stones, stoneMat, whiteDrop, column } from './stone.js';
import { whiteColor, Assemble, uber, T, B, KIND, rotary, cylinder, box, ball } from './materials.js';
import { ISLAND, HOME, E0, S0 } from './place.js';

const V = THREE.Vector3,
  r = mulberry32(5);
// distant castle islands: place, radius, tower height
const CASTLE = [
  [new V(-9, 4.6, -30), 5, 1],
  [new V(8.5, 5.6, -33), 6.2, 1.35],
  [new V(24, 5.2, -27), 4.6, 1],
  [new V(-22, 4.4, -22), 4.2, 0.9],
  [new V(-1, 8.5, -52), 6, 1.3],
  [new V(38, 8, -36), 5.5, 1.1],
];

function castle(y, m, R, k) {
  const g = B.stone,
    tower = (x, z, r0, h, roof) => {
      y.add(
        rotary(
          [
            [r0 * 1.12, 0],
            [r0 * 1.02, h * 0.12],
            [r0 * 0.92, h * 0.86],
            [r0 * 1.16, h * 0.9],
            [r0 * 1.16, h],
            [r0 * 0.9, h],
            [0, h],
          ],
          14,
          0.02,
        ),
        { ...g, color: r() < 0.5 ? 0xb6a690 : 0x9c8f84 },
        T(m.x + x, m.y - 0.1, m.z + z),
      );
      if (roof)
        y.add(
          rotary(
            [
              [r0 * 1.2, 0],
              [r0 * 0.55, h * 0.24],
              [0, h * 0.52],
            ],
            14,
            0.02,
          ),
          { color: 0x5b6478, r: 0.7 },
          T(m.x + x, m.y + h - 0.1, m.z + z),
        );
      else
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * 6.28;
          y.add(
            box(r0 * 0.42, h * 0.07, r0 * 0.3, 0.01, 1),
            g,
            T(m.x + x + Math.cos(a) * r0 * 1.02, m.y + h * 1.02, m.z + z + Math.sin(a) * r0 * 1.02, 0, -a + 1.57, 0),
          );
        }
      for (let i = 0; i < 3; i++)
        y.add(
          box(r0 * 0.24, h * 0.09, 0.05, 0.01, 1),
          { color: 0x2a2320, r: 0.9, e: 0 },
          T(m.x + x + Math.sin(i * 0.9 - 0.7) * r0 * 0.97, m.y + h * (0.35 + i * 0.17), m.z + z + Math.cos(i * 0.9 - 0.7) * r0 * 0.97, 0, i * 0.9 - 0.7, 0),
        );
    };
  tower(0, 0, 0.42 * k, 3.7 * k, true);
  tower(0.95 * k, 0.2, 0.36 * k, 2.7 * k, true);
  tower(-0.85 * k, 0.1, 0.4 * k, 2.2 * k, false);
  tower(0.45 * k, 0.8, 0.3 * k, 1.8 * k, false);
  tower(-1.7 * k, 0.4, 0.3 * k, 1.35 * k, true);
  tower(1.8 * k, 0.5, 0.34 * k, 1.5 * k, false);
  tower(-0.35 * k, 0.9, 0.26 * k, 1.3 * k, true);
  for (const [x, z, w, h, d] of [
    [0, 0.3, 3.4, 0.75, 0.6],
    [-1.1, 0.9, 1.5, 0.5, 0.7],
    [1.2, 0.9, 1.4, 0.55, 0.6],
    [0.1, 1.3, 1.1, 0.4, 0.5],
  ])
    y.add(box(w * k, h * k, d * k, 0.03, 1), { ...g, color: 0xa99a88 }, T(m.x + x * k, m.y + h * k * 0.4, m.z + z * k));
  // the remains of an arched bridge
  const s = m.x < 5 ? 1 : -1,
    a = 4;
  for (let i = 0; i < a; i++) {
    const x = m.x + s * (R * 0.72 + i * 0.95);
    y.add(box(0.96, 0.16, 0.5, 0.02, 1), g, T(x, m.y + 0.02, m.z + 0.5));
    if (i < a - 1) {
      y.add(
        rotary(
          [
            [0.13, -0.8],
            [0.1, -0.4],
            [0.15, 0],
            [0, 0],
          ],
          8,
          0.02,
        ),
        g,
        T(x + s * 0.45, m.y - 0.02, m.z + 0.5),
      );
    }
  }
}

export function buildWorld(scene, Q) {
  const ids = Object.keys(ISLAND),
    rays = ids.map((id) => new THREE.Vector4(ISLAND[id].p.x, ISLAND[id].p.y, ISLAND[id].p.z, 0)),
    mat = stoneMat(rays),
    near = new Stones(),
    k = Q.low ? 0.72 : 1,
    n = (x) => Math.round(x * k);
  // the visitor's cliff: the +x side breaks off steeply
  near.add({
    m: new V(-5.4, 0, 0.1),
    ax: 6.75,
    az: 5.3,
    deep: 15,
    narrow: column,
    kv: 3.2,
    nA: n(250),
    nT: 30,
    nY: n(64),
    block: 0.62,
    dense: 0.95,
    over: 0.045,
    flat: (x, z) => Math.max(1 - ease(1.1, 1.9, Math.hypot(x - HOME.x, z - HOME.z)), (1 - ease(0.7, 1.1, Math.abs(z - E0.z))) * ease(-1, 0, x)),
  });
  // the broken piece of road at the front right and the tall rock on the left
  near.add({ m: new V(5.7, -1.55, 1.9), ax: 2.0, az: 1.7, deep: 13, narrow: column, kv: 3, nA: n(150), nT: 14, nY: n(44), block: 0.55, dense: 1.1, over: 0.06 });
  near.add({ m: new V(-7.6, 4.6, -3.6), ax: 2.5, az: 2.2, deep: 7, narrow: (t) => 1 + 0.35 * t, kv: 2.6, nA: n(110), nT: 8, nY: n(40), block: 0.8, dense: 0.9, over: 0.2 });
  for (const id of ids) {
    const o = ISLAND[id],
      S = id === 'servo';
    near.add({
      m: o.p,
      ax: o.r * 1.04,
      az: o.r,
      deep: o.r * (S ? 2.3 : 2.0),
      narrow: whiteDrop,
      nA: n(S ? 150 : 84),
      nT: S ? 16 : 9,
      nY: n(S ? 46 : 26),
      block: o.r * 0.2,
      dense: 1.9 / o.r,
      over: 0.03,
      flat: () => 0.8,
    });
  }
  scene.add(near.mesh(mat));
  const far = new Stones(),
    g = new Assemble();
  for (const [m, R, h] of CASTLE) {
    far.add({ m, ax: R, az: R * 0.7, deep: R * 1.25, narrow: whiteDrop, nA: 60, nT: 6, nY: 22, block: R * 0.22, dense: 1.5 / R, over: 0.15 });
    castle(g, m, R, h);
  }
  const um = far.mesh(mat);
  um.castShadow = false;
  scene.add(um);
  const uM = uber(),
    qm = g.mesh(uM);
  qm.castShadow = false;
  scene.add(qm);

  // ---------- tree: the trunk stands on the left, branches hang from above ----------
  const d = new Assemble(),
    branch = (q, r0, r1) => {
      const c = new THREE.CatmullRomCurve3(q.map((a) => new V(...a))),
        t = new THREE.TubeGeometry(c, 40, 1, 12),
        P = t.attributes.position,
        m = new V();
      for (let i = 0; i <= 40; i++) {
        c.getPointAt(i / 40, m);
        const e = lerp(r0, r1, i / 40) * (1 + 0.1 * Math.sin(i * 1.9));
        for (let j = 0; j <= 12; j++) {
          const a = i * 13 + j;
          P.setXYZ(a, m.x + (P.getX(a) - m.x) * e * (1 + 0.16 * Math.sin(j * 2.1 + i * 0.3)), m.y + (P.getY(a) - m.y) * e, m.z + (P.getZ(a) - m.z) * e);
        }
      }
      t.computeVertexNormals();
      d.add(t, { color: 0x6b4c34, r: 0.9, kind: KIND.wood });
      return c;
    };
  const sh = [
    branch(
      [
        [-3.9, -0.2, -2.7],
        [-3.6, 1.4, -2.6],
        [-3.8, 3, -2.3],
        [-3.2, 4.4, -1.9],
        [-1.9, 5.0, -1.6],
      ],
      0.36,
      0.1,
    ),
    branch(
      [
        [-3.75, 2.7, -2.35],
        [-2.9, 3.6, -1.7],
        [-1.8, 3.95, -1.1],
        [-0.9, 3.75, -0.8],
      ],
      0.14,
      0.03,
    ),
    branch(
      [
        [-3.3, 4.2, -1.9],
        [-2.6, 4.8, -0.6],
        [-1.6, 4.7, 0.3],
      ],
      0.12,
      0.03,
    ),
  ];
  scene.add(d.mesh(uM));
  // ---------- leaves: one bent leaf, thousands of copies ----------
  const bg = new Assemble(),
    bs = new THREE.PlaneGeometry(0.15, 0.3, 2, 4);
  {
    const P = bs.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i) / 0.3 + 0.5,
        x = P.getX(i);
      P.setXYZ(i, x * Math.sin(Math.PI * Math.min(1, y * 0.94 + 0.05)) ** 0.8, y * 0.3, -Math.abs(x) * 0.5 - y * y * 0.06);
    }
    bs.computeVertexNormals();
  }
  bg.add(bs, { color: 0xffffff, r: 0.55, kind: KIND.leaf });
  const L = [],
    c = new THREE.Color(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    s = new V(),
    put = (p, o, yo, colors) => {
      e.set(yo ?? r() * 1.5 + 0.2, r() * 6.28, (r() - 0.5) * 0.9, 'YXZ');
      q.setFromEuler(e);
      L.push([new THREE.Matrix4().compose(p, q, s.set(o, o * lerp(0.8, 1.3, r()), o)), colors[Math.floor(r() * colors.length)]]);
    };
  const GREENS = [0x4f7a1e, 0x6f9427, 0x8fae33, 0x3d6420],
    YELLOW = [0xa8b83a, 0x7fa030, 0xc9b545];
  for (const [i, cu] of sh.entries())
    for (let j = 0; j < (Q.low ? 60 : 105); j++) {
      const p = cu.getPointAt(lerp(i ? 0.35 : 0.55, 1, r()));
      p.x += (r() - 0.5) * 0.75;
      p.y -= r() * 0.62 - 0.16;
      p.z += (r() - 0.5) * 0.75;
      put(p, lerp(0.8, 1.35, r()), Math.PI * lerp(0.55, 0.95, r()), YELLOW);
    }
  // grass at the cliff edge: the front left corner and along the lip
  const CLUMP = [
    [-3.5, 3.6, 1.2],
    [-2.6, 4.25, 0.9],
    [-1.6, 4.55, 0.6],
    [-4.6, 2.9, 1],
    [-3.4, 0.2, 0.6],
    [-2.7, -1.9, 0.9],
    [-3.9, -1.2, 0.8],
    [-0.4, 4.75, 0.55],
    [0.55, 4.3, 0.4],
    [0.95, 3.1, 0.32],
    [1.12, 1.9, 0.22],
    [0.9, -2.3, 0.4],
    [-0.3, -3.6, 0.6],
    [-2.2, -3.4, 0.8],
    [-5.6, 1.6, 0.9],
  ];
  for (const [x, z, R] of CLUMP)
    for (let j = 0, N = n(150 * R + 24); j < N; j++) {
      const a = r() * 6.28,
        d2 = R * Math.sqrt(r());
      put(new V(x + Math.cos(a) * d2, -0.03, z + Math.sin(a) * d2), lerp(0.35, 0.85, r()) * (1 - (0.4 * d2) / R), lerp(0.05, 1.15, r()), GREENS);
    }
  for (let j = 0; j < n(70); j++) {
    const z = lerp(-3.2, 4.2, r());
    put(new V(1.28 + r() * 0.12 - Math.abs(z) * 0.03, -0.12 - r() * r() * 1.4, z), lerp(0.35, 0.7, r()), Math.PI * lerp(0.6, 1, r()), GREENS);
  } // hanging ivy
  for (const id of ids) {
    const o = ISLAND[id];
    for (let j = 0; j < n(id === 'servo' ? 130 : 52); j++) {
      const a = r() * 6.28,
        k2 = lerp(0.8, 1.0, r());
      if (id === 'servo' && Math.abs(Math.atan2(Math.sin(a - 2.63), Math.cos(a - 2.63))) < 0.42) continue;
      put(
        new V(o.p.x + Math.cos(a) * o.r * k2, o.p.y - 0.04 - (k2 > 0.95 ? r() * 0.25 : 0), o.p.z + Math.sin(a) * o.r * k2),
        lerp(0.4, 0.85, r()),
        k2 > 0.95 ? Math.PI * lerp(0.3, 0.8, r()) : lerp(0.1, 1.1, r()),
        GREENS,
      );
    }
  }
  for (let j = 0; j < n(90); j++) {
    const a = r() * 6.28,
      k2 = lerp(0.75, 1, r());
    put(new V(5.7 + Math.cos(a) * 1.95 * k2, -1.6, 1.9 + Math.sin(a) * 1.65 * k2), lerp(0.5, 1, r()), lerp(0.1, 1.1, r()), GREENS);
  }
  const bM = uber({ side: THREE.DoubleSide }),
    im = new THREE.InstancedMesh(bg.geo(), bM, L.length);
  L.forEach(([m, col], i) => {
    im.setMatrixAt(i, m);
    im.setColorAt(i, c.set(col).multiplyScalar(lerp(0.75, 1.25, r())));
  });
  im.frustumCulled = false;
  im.castShadow = im.receiveShadow = true;
  scene.add(im);
  // daisies
  const gu = new Assemble();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.28;
    gu.add(ball(0.05, 8, 6), { color: 0xf7f1e6, r: 0.6 }, T(Math.cos(a) * 0.068, 0.01, Math.sin(a) * 0.068, 0, -a, 0.25, [1, 0.2, 0.48]));
  }
  gu.add(ball(0.03, 10, 8), { color: 0xf0a81e, r: 0.7 }, T(0, 0.018, 0, 0, 0, 0, [1, 0.6, 1]));
  gu.add(cylinder(0.006, 0.3, 6), { color: 0x5c7f28, r: 0.8 }, T(0, -0.15, 0));
  const GU = [];
  for (const [x, z, R] of CLUMP.slice(0, 9))
    for (let j = 0; j < 4 + R * 7; j++) {
      const a = r() * 6.28,
        d2 = R * Math.sqrt(r());
      GU.push(
        new THREE.Matrix4().compose(
          new V(x + Math.cos(a) * d2, lerp(0.14, 0.27, r()), z + Math.sin(a) * d2),
          q.setFromEuler(e.set(lerp(0.2, 0.75, r()), (r() - 0.5) * 1.2, (r() - 0.5) * 0.5)),
          s.setScalar(lerp(0.7, 1.2, r())),
        ),
      );
    }
  for (const id of ['servo', 'spool']) {
    const o = ISLAND[id];
    for (let j = 0; j < 9; j++) {
      const a = lerp(-0.6, 2.2, r());
      GU.push(
        new THREE.Matrix4().compose(
          new V(o.p.x + Math.cos(a) * o.r * 0.88, o.p.y + lerp(0.08, 0.16, r()), o.p.z + Math.sin(a) * o.r * 0.88),
          q.setFromEuler(e.set(0.5, 0, r() - 0.5)),
          s.setScalar(0.65),
        ),
      );
    }
  }
  const gm = new THREE.InstancedMesh(gu.geo(), uM, GU.length);
  GU.forEach((m, i) => gm.setMatrixAt(i, m));
  whiteColor(gm);
  gm.castShadow = gm.receiveShadow = true;
  gm.frustumCulled = false;
  scene.add(gm);
  const water = buildWater(scene);
  return {
    rays,
    ids,
    stone: mat,
    uM,
    update(s) {
      water.value = s.f;
    },
  };
}

// waterfalls: from the lip of an island down into the clouds
function buildWater(scene) {
  const p = [],
    uv = [],
    ix = [],
    f = [],
    add = (x, y, z, w, h, ey) => {
      const b = p.length / 3,
        n = 14;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          d = 0.16 * Math.min(1, t * 6) + 0.1 * t;
        for (let j = 0; j < 5; j++) {
          const u = j / 4 - 0.5,
            bw = w * (1 + 0.35 * t);
          p.push(
            x + Math.cos(ey) * u * bw + Math.sin(ey) * (d + 0.06 * Math.cos(u * 3.1)),
            y - h * t ** 1.15,
            z - Math.sin(ey) * u * bw + Math.cos(ey) * (d + 0.06 * Math.cos(u * 3.1)),
          );
          uv.push(j / 4, t * h, t, w);
        }
      }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 4; j++) {
          const a = b + i * 5 + j;
          ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6);
        }
    };
  const fallAt = (o, a, w, h) => add(o.p.x + Math.sin(a) * o.r * 0.99, o.p.y - 0.02, o.p.z + Math.cos(a) * o.r * 0.99, w, h, a);
  fallAt(ISLAND.servo, 0.55, 0.62, 4.6);
  fallAt(ISLAND.spool, 0.5, 0.42, 3.6);
  fallAt(ISLAND.knob, -0.2, 0.35, 3);
  fallAt(ISLAND.distance, -0.6, 0.4, 3.4);
  fallAt(ISLAND.led, 0.3, 0.35, 3);
  for (const [m, R] of CASTLE) {
    add(m.x + R * 0.12, m.y - 0.1, m.z + R * 0.7, R * 0.17, R * 1.35, 0.1);
    add(m.x - R * 0.52, m.y - 0.1, m.z + R * 0.56, R * 0.08, R * 0.9, -0.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('q', new THREE.Float32BufferAttribute(uv, 4));
  g.setIndex(ix);
  const u = { uF: { value: 0 } };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader:
        'attribute vec4 q; varying vec4 vQ; varying float vZ; void main(){ vQ=q; vec4 c=modelViewMatrix*vec4(position,1.); vZ=-c.z; gl_Position=projectionMatrix*c; }',
      fragmentShader: `uniform float uF; varying vec4 vQ; varying float vZ; float h(vec2 p){ p=mod(p,vec2(97.,64.)); vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ float x=vQ.x*vQ.w, y=vQ.y/max(1.,vQ.w*1.3), v=uF*64.; float a=n(vec2(x*26./max(1.,vQ.w*2.)+3.,y*1.1-v*2.)), b=n(vec2(x*60./max(1.,vQ.w*2.)+9.,y*2.3-v*4.)); float s=a*.6+b*.5; float ch=smoothstep(0.,.16,vQ.x)*smoothstep(1.,.84,vQ.x); float al=ch*smoothstep(.18,.72,s+.18*(1.-vQ.z))*(1.-smoothstep(.45,1.,vQ.z))*.92; vec3 c=mix(vec3(.50,.60,.80),vec3(1.05,.98,.93),smoothstep(.35,.8,s)); c=mix(c,vec3(.62,.64,.78),smoothstep(16.,60.,vZ)*.45); gl_FragColor=vec4(c,al); }`,
    }),
  );
  m.renderOrder = 1;
  m.frustumCulled = false;
  scene.add(m);
  return u.uF;
}
