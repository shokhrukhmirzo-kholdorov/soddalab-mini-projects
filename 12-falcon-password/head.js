// Skull, beak, brow bone, eyes and eyelids; feet and claws; the stone on the chest; the core of the body
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern } from '../shared/utils.js';
import { BODY, EGG, headPoint } from './surface.js';
import { H2Q, H2T } from './feathers.js';

const V3 = THREE.Vector3,
  PI = Math.PI;
export const uMelt = { uMelt: { value: -5 } }; // the core below this height scatters into sparks (world y)
export function dissolve(m, title) {
  // the core melts glowing from the bottom up
  const original = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    original?.(sh, r);
    sh.uniforms.uMelt = uMelt.uMelt;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDn;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDn=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vDn; uniform float uMelt; float eh(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }',
      )
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nfloat eq=vDn.y-uMelt+(eh(floor(vDn*22.))-.5)*.5; if(eq<0.) discard;',
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.5,.13)*4.*smoothstep(.28,.0,eq);');
  };
  const k = m.customProgramCacheKey?.call(m) || '';
  m.customProgramCacheKey = () => 'dissolveIt' + title + k;
  m.fog = false;
  return m;
}
const bronze = (color, r) => {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r });
  return dissolve(pattern(m, 'bronze12', `float a=fb3(vP*7.), b=n3(vP*50.); diffuseColor.rgb*=mix(.45,1.1,a); slR=mix(1.5,.9,a); slH=b*.003;`), 'b');
};
const sheen = (color, r) =>
  dissolve(
    pattern(
      new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: r, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
      'sheen12',
      `float a=fb3(vP*vec3(9.,9.,5.)), b=n3(vP*vec3(90.,90.,26.)); diffuseColor.rgb*=mix(.72,1.08,a); slR=mix(1.25,.85,a); slH=b*.0016;`,
    ),
    'j',
  );

// a section that changes along a curved axis: c(t) center, w(t) half width, h(t) half height
function tube(pt, W, H, n = 26, m = 18, flattened = 0, ridge = 0) {
  const e = new THREE.CatmullRomCurve3(pt.map((p) => new V3(...p))),
    P = [],
    U = [],
    I = [],
    T = new V3(),
    X = new V3(),
    Y = new V3(),
    C = new V3(),
    side = new V3(1, 0, 0);
  const take = (A, t) => {
    const k = t * (A.length - 1),
      i = Math.min(A.length - 2, Math.floor(k)),
      f = k - i,
      s = f * f * (3 - 2 * f);
    return A[i] + (A[i + 1] - A[i]) * s;
  };
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    e.getPoint(t, C);
    e.getTangent(t, T);
    Y.crossVectors(T, side).normalize();
    if (Y.lengthSq() < 0.1) Y.set(0, 1, 0);
    X.crossVectors(Y, T).normalize();
    const w = take(W, t),
      h = take(H, t);
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * 2 * PI,
        c = Math.cos(a),
        s = Math.sin(a),
        s2 = flattened && s < 0 ? s * (1 - flattened) : s;
      const w2 = ridge && s > 0 ? w * (1 - ridge * s * s) : w;
      P.push(C.x + X.x * c * w2 + Y.x * s2 * h, C.y + X.y * c * w2 + Y.y * s2 * h, C.z + X.z * c * w2 + Y.z * s2 * h);
      U.push(j / m, t);
      if (i < n && j < m) {
        const q = i * (m + 1) + j,
          b = q + m + 1;
        I.push(q, q + 1, b, b, q + 1, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};

const eyeMat = () =>
  dissolve2(
    new THREE.ShaderMaterial({
      uniforms: { uSide: { value: 0 }, uSnow: { value: 0.3 }, uMelt: uMelt.uMelt },
      vertexShader:
        'varying vec3 vL,vN,vV,vD; void main(){ vL=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vD=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vL,vN,vV,vD; uniform float uSide,uSnow,uMelt;
  float h1(float p){ return fract(sin(p*127.1)*43758.5); } float n1(float p){ float i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
  void main(){ if(vD.y<uMelt) discard; float r=acos(clamp(vL.z,-1.,1.)), a=atan(vL.y,vL.x)/6.28318+.5; float q=uSnow;
   float t=clamp((r-q)/(.86-q),0.,1.), fiber=n1(a*64.)*.6+n1(a*150.+3.)*.4; fiber=mix(fiber,n1(fract(a+.5)*64.),smoothstep(.04,0.,min(a,1.-a)));
   vec3 iris=mix(vec3(.006,.045,.42),vec3(.004,.10,.95),smoothstep(.0,.6,t)); iris+=vec3(.03,.26,1.)*pow(fiber,2.4)*smoothstep(1.,.2,t)*1.5; iris+=vec3(.05,.42,1.)*smoothstep(.10,.0,abs(t-.10))*.6; iris*=1.-.8*smoothstep(.72,1.,t);
   vec3 c=iris*vec3(.6,.72,1.)*(.10+1.15*uSide); c=mix(vec3(0.002,.004,.012),c,smoothstep(q-.02,q+.05,r)); c=mix(c,vec3(.010,.012,.020),smoothstep(.84,.92,r));
   vec3 R=reflect(-vV,vN); float b=smoothstep(.965,.985,dot(R,normalize(vec3(-.45,.62,.64))))*2.2+smoothstep(.985,.995,dot(R,normalize(vec3(.6,.35,.7))))*.9; float fr=pow(1.-max(dot(vN,vV),0.),4.);
   c+=vec3(.9,.95,1.)*b*(.25+.75*uSide)+vec3(.10,.16,.35)*fr; gl_FragColor=vec4(c,1.); }`,
    }),
  );
function dissolve2(m) {
  m.fog = false;
  return m;
}

export function buildHead() {
  const G = new THREE.Group(),
    black = bronze(0x4a2c12, 0.5),
    golden = sheen(0xffc766, 0.15),
    open = sheen(0xe2ab58, 0.24),
    TU = new THREE.Group(), // beak: large, with a wide base
    eyelid = bronze(0x9a6a34, 0.36);
  // skull
  const s = new THREE.SphereGeometry(1, 56, 40),
    P = s.attributes.position,
    u = new V3(),
    p = new V3();
  for (let i = 0; i < P.count; i++) {
    u.fromBufferAttribute(P, i).normalize();
    headPoint(u, p).multiplyScalar(0.985);
    P.setXYZ(i, p.x, p.y, p.z);
  }
  s.computeVertexNormals();
  G.add(mesh(s, black));
  // beak: the upper hook, the lower jaw, the nostril, the line of the mouth
  const over = tube(
    [
      [0, -0.015, 0.46],
      [0, -0.005, 0.59],
      [0, -0.04, 0.705],
      [0, -0.125, 0.785],
      [0, -0.255, 0.815],
      [0, -0.395, 0.775],
    ],
    [0.126, 0.108, 0.088, 0.062, 0.033, 0.003],
    [0.112, 0.108, 0.096, 0.074, 0.044, 0.004],
    34,
    28,
    0.25,
    0.42,
  );
  const low = tube(
      [
        [0, -0.135, 0.44],
        [0, -0.165, 0.56],
        [0, -0.215, 0.66],
        [0, -0.25, 0.705],
      ],
      [0.1, 0.08, 0.046, 0.004],
      [0.055, 0.055, 0.035, 0.004],
      18,
      18,
    ),
    wearer = tube(
      [
        [0, -0.012, 0.45],
        [0, -0.004, 0.53],
        [0, -0.008, 0.585],
        [0, -0.01, 0.6],
      ],
      [0.142, 0.134, 0.118, 0.1],
      [0.126, 0.124, 0.115, 0.1],
      14,
      28,
      0.25,
      0.4,
    );
  TU.scale.set(1.24, 1.2, 1.13);
  TU.position.set(0, 0.012, -0.062);
  G.add(TU);
  TU.add(mesh(over, golden), mesh(low, open), mesh(wearer, golden));
  const hole = new THREE.SphereGeometry(1, 12, 8),
    tm = dissolve(new THREE.MeshStandardMaterial({ color: 0x0a0603, roughness: 0.8, metalness: 0.2 }), 't');
  for (const x of [-1, 1]) {
    const t = mesh(hole, tm);
    t.scale.set(0.012, 0.017, 0.03);
    t.position.set(x * 0.084, 0.03, 0.64);
    t.rotation.set(0.3, x * 0.25, 0);
    TU.add(t);
    TU.add(
      mesh(
        tube(
          [
            [x * 0.05, -0.15, 0.7],
            [x * 0.125, -0.118, 0.62],
            [x * 0.165, -0.114, 0.56],
            [x * 0.21, -0.1, 0.5],
          ],
          [0.01, 0.015, 0.014, 0.004],
          [0.01, 0.014, 0.012, 0.004],
          18,
          8,
        ),
        golden,
      ),
    );
    // the line of the mouth
    G.add(
      mesh(
        tube(
          [
            [x * 0.02, 0.085, 0.665],
            [x * 0.12, 0.118, 0.645],
            [x * 0.235, 0.178, 0.565],
            [x * 0.325, 0.222, 0.41],
            [x * 0.375, 0.21, 0.22],
          ],
          [0.03, 0.066, 0.08, 0.062, 0.008],
          [0.034, 0.044, 0.044, 0.034, 0.008],
          26,
          14,
        ),
        open,
      ),
    );
    // brow bone
    G.add(
      mesh(
        tube(
          [
            [x * 0.13, -0.035, 0.55],
            [x * 0.175, -0.072, 0.535],
            [x * 0.24, -0.08, 0.49],
            [x * 0.31, -0.04, 0.41],
            [x * 0.34, 0.01, 0.35],
          ],
          [0.004, 0.011, 0.013, 0.01, 0.003],
          [0.004, 0.009, 0.01, 0.008, 0.003],
          22,
          10,
        ),
        eyelid,
      ),
    );
    // rim of the lower eyelid
  }
  // eyes
  const KO = [],
    km = eyeMat(),
    qm = bronze(0xa9824e, 0.5);
  for (const x of [-1, 1]) {
    const k = new THREE.Group();
    k.position.set(x * 0.222, 0.035, 0.38);
    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24), km);
    k.add(eyeball);
    const g = new THREE.SphereGeometry(0.127, 28, 14, 0, 2 * PI, 0, PI * 0.5),
      up = mesh(g, qm),
      lowerMesh = mesh(g, qm);
    k.add(up, lowerMesh);
    G.add(k);
    KO.push({ k, eyeball, up, lowerMesh, x });
  }
  return {
    G,
    KO,
    km,
    // blink: 0 open, 1 closed; the other two: gaze inside the head (yaw, pitch)
    setEyes(blink, yaw, pitch, side) {
      km.uniforms.uSide.value = side;
      for (const o of KO) {
        o.k.rotation.set(0, o.x * 0.22, o.x * 0.46);
        o.eyeball.rotation.set(pitch, yaw - o.x * 0.17, 0);
        o.up.rotation.set(THREE.MathUtils.lerp(-0.16, 0.95, blink), 0, 0);
        o.lowerMesh.rotation.set(THREE.MathUtils.lerp(PI + 0.42, PI - 0.4, blink), 0, 0);
      }
    },
  };
}

export function buildFoot() {
  const G = new THREE.Group(),
    golden = sheen(0xe0b06a, 0.3),
    black = dissolve(new THREE.MeshPhysicalMaterial({ color: 0x17120e, metalness: 0.7, roughness: 0.22, clearcoat: 1 }), 'q'),
    A = [],
    B = [];
  const ring = (x, y, z, r, h) => {
    const g = new THREE.TorusGeometry(r, h, 8, 20).rotateX(PI / 2);
    g.translate(x, y, z);
    return g;
  };
  for (const x of [-1, 1]) {
    const X = x * 0.37,
      Z = 0.08;
    A.push(
      tube(
        [
          [X, 1.0, Z - 0.02],
          [X, 0.62, Z - 0.05],
          [X, 0.34, Z - 0.03],
          [X, 0.13, Z],
        ],
        [0.13, 0.092, 0.08, 0.105],
        [0.13, 0.098, 0.088, 0.105],
        18,
        16,
      ),
    );
    for (let i = 0; i < 7; i++) A.push(ring(X, 0.24 + i * 0.062, Z - 0.035, 0.09 + 0.004 * i, 0.013));
    for (const [b, L] of [
      [-0.52, 0.4],
      [0, 0.47],
      [0.52, 0.4],
      [PI - 0.1, 0.28],
    ]) {
      const s = Math.sin(b),
        c = Math.cos(b),
        f = (k, y) => [X + s * k, y, Z + c * k];
      A.push(tube([f(0.02, 0.13), f(L * 0.38, 0.135), f(L * 0.75, 0.085), f(L, 0.075)], [0.062, 0.06, 0.05, 0.045], [0.062, 0.058, 0.05, 0.042], 16, 14));
      for (let i = 0; i < 5; i++) {
        const k = L * (0.28 + i * 0.15);
        A.push(new THREE.TorusGeometry(0.056 - i * 0.002, 0.01, 6, 16).rotateY(b).translate(X + s * k, 0.125 - i * 0.01, Z + c * k));
      }
      B.push(
        tube(
          [f(L - 0.02, 0.078), f(L + 0.075, 0.115), f(L + 0.145, 0.078), f(L + 0.16, 0.008)],
          [0.038, 0.034, 0.019, 0.002],
          [0.04, 0.036, 0.02, 0.002],
          14,
          12,
        ),
      );
    }
  }
  const flat = (L) =>
    mergeGeometries(
      L.map((g) => {
        const h = g.index ? g.toNonIndexed() : g;
        return h;
      }),
    );
  G.add(mesh(flat(A), golden), mesh(flat(B), black));
  return G;
}

export function buildCore() {
  // core of the body: morphs between the bird and the egg
  const nx = 48,
    ny = 40,
    mk = (S, H, k) => {
      const P = [],
        U = [],
        I = [],
        p = new V3();
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const a = (i / nx) * 2 * PI,
            y = H(j / ny);
          S.point(a, y, p);
          const c = S === BODY ? 0.02 : 0;
          P.push(p.x * k, p.y, (p.z - c) * k + c);
          U.push(i / nx, j / ny);
          if (i < nx && j < ny) {
            const q = j * (nx + 1) + i,
              b = q + nx + 1;
            I.push(q, q + 1, b, b, q + 1, b + 1);
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      return g;
    };
  const q = mk(BODY, H2Q, 0.95),
    t = mk(EGG, (h) => H2T(h) - 0.01, 0.955);
  q.morphAttributes.position = [t.attributes.position];
  q.morphAttributes.normal = [t.attributes.normal];
  const m = mesh(q, bronze(0x3a220e, 0.55));
  m.frustumCulled = false;
  m.morphTargetInfluences = [1];
  return m;
}

export function buildStone() {
  // sun emblem on the chest and the blue stone
  const G = new THREE.Group(),
    golden = sheen(0xffd894, 0.22),
    T = [new THREE.TorusGeometry(0.165, 0.02, 12, 48), new THREE.TorusGeometry(0.215, 0.009, 8, 48)];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * PI,
      uz = i % 2 ? 0.085 : 0.15;
    T.push(new THREE.ConeGeometry(0.016, uz, 4).translate(0, 0.225 + uz / 2, 0).rotateZ(a));
  }
  T.push(new THREE.ConeGeometry(0.045, 0.62, 4).rotateZ(PI).scale(1, 1, 0.5).translate(0, -0.52, 0));
  G.add(mesh(mergeGeometries(T.map((g) => g.toNonIndexed())), golden));
  const u = { uK: { value: 0 }, uMelt: uMelt.uMelt },
    stone = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.15, 1).scale(1, 1.05, 0.62),
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader:
          'varying vec3 vN,vV,vL; void main(){ vec4 w=modelMatrix*vec4(position,1.); vL=position; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: `varying vec3 vN,vV,vL; uniform float uK; void main(){ float r=length(vL.xy)/.155, f=max(dot(vN,vV),0.); vec3 R=reflect(-vV,vN); float s=pow(max(R.y*.6+R.z*.5,0.),6.);
     vec3 c=mix(vec3(.01,.06,.22),vec3(.03,.32,1.),pow(f,1.5)); c=c*(.35+1.5*uK)+vec3(.12,.42,1.)*(s*(.30+.5*uK)+uK*1.1*smoothstep(.75,.0,r))+vec3(.6,.85,1.)*uK*.9*smoothstep(.26,.0,r); gl_FragColor=vec4(c,1.); }`,
      }),
    );
  stone.geometry.computeVertexNormals();
  stone.position.z = 0.035;
  stone.material.fog = false;
  G.add(stone);
  return { G, u };
}
