// The night hangar: an arched glass wall, steel ribs, platform lamps, art deco towers, a golden dais and a mirror-like floor
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern, mulberry32 } from '../shared/utils.js';

const PI = Math.PI,
  FLOOR = -0.86;
const flat = (L) =>
  mergeGeometries(
    L.map((g) => {
      const h = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k);
      return h;
    }),
  );
const mesh = (g, m, shadow = false) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = shadow;
  return o;
};
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export function goldenPlatform() {
  const G = new THREE.Group(),
    m = pattern(
      new THREE.MeshPhysicalMaterial({ color: 0xffb728, metalness: 1, roughness: 0.24, clearcoat: 0.12, clearcoatRoughness: 0.08 }),
      'platform12',
      `
    float a=atan(vP.x,vP.z), R=length(vP.xz); float d=n3(vec3(a*90.,vP.y*6.,R*140.)); diffuseColor.rgb*=mix(.60,1.05,fb3(vP*3.))*mix(.9,1.,d); slR=mix(.85,1.2,d); slH=d*.0003;`,
    );
  // the blue of the night must not turn purple on gold: the reflection is shifted to a warm brass tone, with a ring sheen on the upper faces
  const original = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    original(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
        float lit = dot(outgoingLight, vec3(.30, .55, .15)), R2 = length(vP.xz), over = step(.7, vNo.y);
        float ring = .75 + .25 * sin(R2 * 130.) * n3(vec3(R2 * 40., atan(vP.x, vP.z) * 3., 1.));
        vec3 brass = lit * vec3(1.80, 1., .36);
        outgoingLight = mix(outgoingLight, brass, .85);
        outgoingLight += vec3(.125, .066, .020) * over * ring * (.45 + .55 * smoothstep(-2.2, 2.4, vP.z));
        outgoingLight *= mix(1., mix(.30, 1., smoothstep(.15, 1.05, R2)), over);
      }
      #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => 'platformBrass12';
  const T = [],
    q = [
      [1.52, 0.17],
      [1.86, 0.2],
      [2.24, 0.23],
      [2.66, 0.26],
    ];
  let y = 0;
  for (const [r, h] of q) {
    const f = 0.022,
      P = [
        [0, y - h],
        [r + 0.03, y - h],
        [r + 0.03, y - h + 0.045],
        [r, y - h + 0.055],
        [r, y - 0.055],
        [r + 0.02, y - 0.045],
        [r + 0.02, y - f],
        [r - 0.01, y],
        [0, y],
      ].map(([a, b]) => new THREE.Vector2(a, b));
    const g = new THREE.LatheGeometry(P, 128).toNonIndexed();
    g.computeVertexNormals();
    T.push(smooth(g));
    y -= h;
  }
  G.add(mesh(flat(T), m, true));
  // shell emblem: at the front, leaning on the steps
  const S = [];
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.245,
      g = new THREE.CylinderGeometry(0.062, 0.016, 0.52, 10, 1).scale(1, 1, 0.45).translate(0, 0.3, 0).rotateZ(-a);
    S.push(g, new THREE.SphereGeometry(0.062, 10, 8).scale(1, 0.8, 0.45).translate(0, 0.56, 0).rotateZ(-a));
  }
  S.push(new THREE.CylinderGeometry(0.085, 0.11, 0.1, 24).rotateX(PI / 2).translate(0, 0.02, 0.02));
  const s = mesh(flat(S), m, true);
  s.position.set(0, FLOOR + 0.1, 2.62);
  s.rotation.x = -0.5;
  G.add(s);
  return G;
}
function smooth(g) {
  // smooth normals around the axis, sharp ones at an edge
  const P = g.attributes.position,
    N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      z = P.getZ(i),
      r = Math.hypot(x, z),
      ny = N.getY(i),
      h = Math.sqrt(Math.max(0, 1 - ny * ny));
    if (r > 1e-4) {
      const s = Math.sign(N.getX(i) * x + N.getZ(i) * z) || 1;
      N.setXYZ(i, (x / r) * h * s, ny, (z / r) * h * s);
    }
  }
  return g;
}

export function buildHangar({ Q }) {
  const G = new THREE.Group(),
    r = mulberry32(581),
    u = { uClock: { value: 0 }, uFogMix: { value: 0 }, uTR: { value: new THREE.Color() } };
  // ---------- back glass wall: arch, grid, night sky ----------
  const dev = new THREE.Mesh(
    new THREE.PlaneGeometry(64, 34),
    new THREE.ShaderMaterial({
      uniforms: u,
      fog: false,
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vP; uniform float uClock,uFogMix; uniform vec3 uTR;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return n(p)*.5+n(p*2.1+3.)*.28+n(p*4.3+7.)*.15+n(p*8.7)*.07; }
    float ch(float d,float w){ float f=fwidth(d)+1e-4; return 1.-smoothstep(w-f,w+f,abs(d)); }
    void main(){ vec2 p=vP+vec2(0.,9.6); float R=length(p*vec2(1.,1.04)), A=atan(p.y,p.x);
     vec3 os=mix(vec3(.009,.029,.125),vec3(.003,.008,.046),smoothstep(0.,17.,p.y)); os+=vec3(.018,.052,.19)*exp(-length((p-vec2(3.5,7.5))*vec2(.12,.16))*1.4)*1.15; os+=vec3(.014,.035,.11)*pow(fb(p*.22+vec2(uClock*.012,0.)),1.7)*1.4;
     float yu=step(.988,h(floor(p*3.2)))*smoothstep(.35,.0,length(fract(p*3.2)-.5)); os+=vec3(.5,.65,1.)*yu*smoothstep(3.,9.,p.y)*.8;
     float pan=max(ch(abs(fract(p.x/2.3+.5)-.5)*2.3,.055), ch(abs(fract(p.y/1.75+.5)-.5)*1.75,.045)); pan=max(pan,ch(abs(fract(p.x/9.2+.5)-.5)*9.2,.17));
     float inside=smoothstep(14.6,14.4,R); vec3 flooring=vec3(.0035,.0055,.016)+vec3(.012,.020,.050)*smoothstep(.0,14.,p.y)*.4;
     vec3 c=mix(os,flooring,pan); vec3 stone=vec3(.006,.009,.024)*(1.+.8*fb(p*.6)); c=mix(stone,c,inside); c+=vec3(.012,.026,.075)*ch(R-14.75,.22); c+=vec3(.10,.055,.02)*exp(-max(p.y,0.)*.9)*.35;
     gl_FragColor=vec4(mix(c,uTR,uFogMix),1.); }`,
    }),
  );
  dev.position.set(0, 9, -19);
  G.add(dev);
  // ---------- steel ribs: two chords and braces ----------
  const po = new THREE.MeshStandardMaterial({ color: 0x25324f, metalness: 0.75, roughness: 0.45 }),
    K = [];
  const arc = (R, w, d, z) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, R + w, 0, PI, false);
    s.absarc(0, 0, R, PI, 0, true);
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, z - d / 2);
  };
  for (const [z, R] of [
    [-15.5, 14.2],
    [-10.5, 14.0],
    [-5.0, 14.0],
  ]) {
    K.push(arc(R, 0.22, 0.5, z), arc(R + 1.25, 0.2, 0.5, z));
    for (let i = 0; i < 40; i++) {
      const a0 = (i / 40) * PI,
        a1 = ((i + 1) / 40) * PI,
        ri = i % 2 ? R + 0.1 : R + 1.35,
        rj = i % 2 ? R + 1.35 : R + 0.1,
        x0 = Math.cos(a0) * ri,
        y0 = Math.sin(a0) * ri,
        x1 = Math.cos(a1) * rj,
        y1 = Math.sin(a1) * rj,
        L = Math.hypot(x1 - x0, y1 - y0);
      K.push(new THREE.BoxGeometry(L, 0.09, 0.12).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, z));
    }
  }
  const hollowMesh = mesh(flat(K), po);
  hollowMesh.position.y = FLOOR + 0.2;
  G.add(hollowMesh);
  // ---------- lamp posts ----------
  const bronze = new THREE.MeshStandardMaterial({ color: 0x9c7136, metalness: 1, roughness: 0.35 }),
    glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.6, 0.24).multiplyScalar(5.2) }),
    U = [],
    N = [],
    placeF = [
      [-4.3, -5.2, 1],
      [4.3, -5.2, 1],
      [-7.6, -10.5, 0.95],
      [7.4, -11.5, 0.95],
      [-10.8, -15.5, 0.9],
      [11.2, -15.8, 0.9],
      [-2.9, -16.6, 0.7],
      [3.1, -16.6, 0.7],
    ];
  for (const [x, z, k] of placeF) {
    const q = (g) => g.scale(k, k, k).translate(x, FLOOR, z);
    U.push(
      q(
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.3, 0],
            [0.3, 0.12],
            [0.2, 0.18],
            [0.17, 0.5],
            [0.09, 0.62],
            [0.065, 1.2],
            [0.055, 3.9],
            [0.1, 3.98],
            [0.12, 4.1],
            [0.07, 4.2],
            [0.2, 4.34],
            [0.22, 4.4],
            [0, 4.4],
          ].map(([a, b]) => new THREE.Vector2(a, b)),
          16,
        ),
      ),
      q(new THREE.ConeGeometry(0.27, 0.3, 8).translate(0, 5.18, 0)),
      q(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 5.38, 0)),
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      U.push(q(new THREE.BoxGeometry(0.022, 0.66, 0.022).rotateZ(0).translate(Math.cos(a) * 0.235, 4.72, Math.sin(a) * 0.235)));
    }
    N.push(q(new THREE.CylinderGeometry(0.2, 0.155, 0.6, 12).translate(0, 4.71, 0)));
  }
  // ---------- art deco towers: stepped volumes and lit vertical edges ----------
  const stone = new THREE.MeshStandardMaterial({ color: 0x33291f, metalness: 0.35, roughness: 0.55 }),
    B = [];
  const tower = (x, z, k, seed) => {
    const w0 = [2.5, 1.75, 1.15, 0.62],
      h0 = [1.5, 1.7, 1.6, 1.0];
    let y = FLOOR;
    for (let i = 0; i < 4; i++) {
      const w = w0[i] * k,
        h = h0[i] * k;
      B.push(box(w, h, w * 0.8, x, y + h / 2, z), box(w * 1.05, 0.07 * k, w * 0.86, x, y + h, z));
      const n = [7, 5, 3, 1][i];
      for (let j = 0; j < n; j++) {
        const fx = x + (n > 1 ? (j / (n - 1) - 0.5) * w * 0.8 : 0);
        N.push(box(0.055 * k, h * (0.8 - 0.06 * ((j + seed) % 2)), 0.03, fx, y + h * 0.47, z + w * 0.4 + 0.02));
        B.push(box(0.05 * k, h * 0.96, 0.1 * k, fx + w * 0.066, y + h * 0.5, z + w * 0.4));
      }
      y += h;
    }
    B.push(new THREE.CylinderGeometry(0.012 * k, 0.05 * k, 1.1 * k, 8).translate(x, y + 0.5 * k, z));
  };
  tower(-8.6, -12.5, 1.15, 0);
  tower(-11.4, -15.6, 1.35, 1);
  tower(-6.0, -16.4, 0.85, 1);
  tower(12.9, -16.2, 1.2, 0);
  // walkway lights
  for (let i = 0; i < 26; i++) {
    const x = (i / 25 - 0.5) * 30,
      z = -16.8 + (i % 3) * 0.5;
    N.push(new THREE.SphereGeometry(0.055, 8, 6).translate(x, FLOOR + 0.1, z));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) N.push(new THREE.SphereGeometry(0.05, 8, 6).translate(s * (3.6 + i * 0.55), FLOOR + 0.08, -3.5 - i * 1.9));
  G.add(mesh(flat(U), bronze), mesh(flat(B), stone), mesh(flat(N), glow));
  // ---------- floor: slightly wavy polished stone, the reflection is drawn separately ----------
  const pu = {
    tMirror: { value: null },
    uMirror: { value: new THREE.Matrix4() },
    uFogMix: { value: 0 },
    uColor: { value: new THREE.Color(0x0a1638) },
    uLit: { value: 0 },
  };
  const flooring = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 60).rotateX(-PI / 2),
    new THREE.ShaderMaterial({
      uniforms: pu,
      vertexShader:
        'varying vec4 vA; varying vec3 vW; uniform mat4 uMirror; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vA=uMirror*w; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec4 vA; varying vec3 vW; uniform sampler2D tMirror; uniform float uFogMix,uLit; uniform vec3 uColor;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 a=vA.xy/vA.w; float d=length(vW-cameraPosition), k=1./max(d,3.); vec2 si=vec2(n(vW.xz*vec2(3.,1.2))-.5,n(vW.xz*vec2(3.,1.2)+9.)-.5)*.0028*k*8.;
     vec3 c=vec3(0.); float s=0.; float jj=h(gl_FragCoord.xy)-.5; for(int i=0;i<13;i++){ float f=float(i)-6.+jj; float w=exp(-f*f*.055); c+=min(texture2D(tMirror,a+si+vec2((h(gl_FragCoord.yx+f)-.5)*.0035,f*.0075)).rgb,vec3(5.))*w; s+=w; } c/=s;
     vec3 V=normalize(cameraPosition-vW); float fr=.20+.72*pow(1.-max(V.y,0.),3.2); vec2 q=abs(fract(vW.xz/2.6)-.5)*2.6; float seam=smoothstep(.0,.022,1.3-max(q.x,q.y));
     vec3 as=vec3(.0045,.008,.024)*(.7+.6*n(vW.xz*1.7)); float R=length(vW.xz); as*=mix(.25,1.,smoothstep(2.6,4.2,R)); c=as+c*fr*mix(.72,1.,seam)*vec3(.86,.92,1.08); c+=vec3(1.,.55,.18)*uLit*exp(-max(R-2.6,0.)*1.1)*.35;
     float t=max(uFogMix,smoothstep(16.,46.,d)*.8); gl_FragColor=vec4(mix(c,uColor,t),1.); }`,
    }),
  );
  flooring.position.y = FLOOR;
  G.add(flooring);
  G.userData = { u, pu, flooring, FLOOR, castPart: glow, placeF };
  void r;
  return G;
}

// ---------- floor reflection: the camera is mirrored below the floor plane ----------
export class FloorMirror {
  constructor(flooring, pu, y) {
    this.flooring = flooring;
    this.pu = pu;
    this.y = y;
    this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 0 });
    this.rt.texture.generateMipmaps = false;
    pu.tMirror.value = this.rt.texture;
    this.fewer = new THREE.PerspectiveCamera();
    this.fewer.layers.enable(1);
    this.fewer.matrixAutoUpdate = false;
    this.M = new THREE.Matrix4().makeScale(1, -1, 1);
    this.M.elements[13] = 2 * y;
    this.B = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  }
  resize(w, h, k) {
    this.rt.setSize(Math.max(8, Math.round(w * k)), Math.max(8, Math.round(h * k)));
  }
  draw(renderer, scene, camera, hide) {
    const c = this.fewer,
      P = camera.matrixWorld.elements;
    void P;
    // mirror matrix: x is flipped too, to keep the handedness; the projection flips the result back
    c.matrixWorld.copy(this.M).multiply(camera.matrixWorld).multiply(FX);
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.copy(FX).multiply(camera.projectionMatrix).multiply(FX);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.near = camera.near;
    c.far = camera.far;
    c.matrixWorldAutoUpdate = false;
    // the lookup uses the reflection camera's own projection
    this.pu.uMirror.value.copy(this.B).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    crossSection(c, this.y + 0.01);
    const visible = hide.map((o) => o.visible);
    hide.forEach((o) => {
      o.visible = false;
    });
    const sh = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(null);
    renderer.shadowMap.needsUpdate = sh;
    hide.forEach((o, i) => {
      o.visible = visible[i];
    });
  }
}
const FX = new THREE.Matrix4().makeScale(-1, 1, 1),
  _pl = new THREE.Plane(),
  _c = new THREE.Vector4(),
  _q = new THREE.Vector4();
function crossSection(c, y) {
  // things below the floor stay out of the reflection
  _pl.set(new THREE.Vector3(0, 1, 0), -y).applyMatrix4(c.matrixWorldInverse);
  _c.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant);
  const e = c.projectionMatrix.elements;
  _q.set((Math.sign(_c.x) + e[8]) / e[0], (Math.sign(_c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  _c.multiplyScalar(2 / _c.dot(_q));
  e[2] = _c.x;
  e[6] = _c.y;
  e[10] = _c.z + 1 - 0.003;
  e[14] = _c.w;
}
