// One shared material: color, roughness, metalness, glow and kind of pattern are stored in every vertex, so there are few shaders
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NOISE as BASE, swap, mulberry32 } from '../shared/utils.js';

// noise is read from a small 3D map instead of being computed: the shader compiles several times faster and runs fast
function noiseMap() {
  const n = 64,
    r = mulberry32(404),
    d = new Uint16Array(n ** 3);
  for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(r());
  const t = new THREE.Data3DTexture(d, n, n, n);
  Object.assign(t, {
    format: THREE.RedFormat,
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    wrapR: THREE.RepeatWrapping,
    needsUpdate: true,
  });
  return t;
}
export const uSh = { value: noiseMap() };
export const NOISE =
  'uniform highp sampler3D uSh;' +
  BASE.replace(/float n3\(vec3 p\)\{[\s\S]*?f\.z\); \}/, 'float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return textureLod(uSh,(i+f+.5)/64.,0.).r; }');

// kinds of pattern
export const KIND = { plain: 0, casing: 1, metal: 2, wood: 3, plastic: 4, screen: 5, head: 6, lane: 7, brick: 8, leaf: 9, circuitBoard: 10 };

export const TRACK = /* glsl */ `
// circuit board tracks: lines that never cross, 45 degree turns and a pad at the end
float stage(float x){ float c=floor(x/3.2), f=fract(x/3.2)*3.2; return mix(h12(vec2(mod(c,23.),3.)),h12(vec2(mod(c+1.,23.),3.)),clamp((f-1.9)/1.3,0.,1.))*2.4; }
float track(vec2 p){ p.y+=stage(p.x); float k=floor(p.y), y=abs(fract(p.y)-.5), L=2.6, a=p.x+h12(vec2(k,7.))*9., c=floor(a/L), f=fract(a/L)*L;
  float present=step(.40,h12(vec2(k,c))), before=step(.40,h12(vec2(k,c-1.))), d=1.; float w=fwidth(p.y)+.02;
  if(present>.5) d=y-.075; if(present!=before) d=min(d,abs(length(vec2(f,y))-.18)-.065); return 1.-smoothstep(-w*.5,w*.8,d); }`;

const CODE = /* glsl */ `
  float tr=floor(vX.w+.001); lacquer=(vX.w-tr)*2.05; vec3 p=vP; ray=vColor.rgb*vX.z*uE;
  if(tr<.5){ float a=n3(p*38.); diffuseColor.rgb*=.93+.14*a; slR=.9+.25*a; }
  else if(tr<1.5||tr>5.5&&tr<6.5){
    float a=fb3(p*7.+2.), b=n3(p*vec3(60.,22.,60.)); diffuseColor.rgb*=.90+.16*a;
    float trail=smoothstep(.70,.78,n3(p*vec3(150.,15.,40.)+a*3.))*smoothstep(.52,.68,fb3(p*5.+9.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.20,.12),trail*.42);
    float dog=smoothstep(.62,.80,fb3(p*13.+5.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.70,.58),dog*.5); slR=.85+.5*a+trail*.6; slH=-trail*.0012+b*.00025;
    if(tr>5.5){ float e=n3(p*9.)*.008, d=1.; if(p.y>.0) d=min(d,abs(p.x-.045*sin(p.z*6.)+e)); d=min(d,abs(p.z+.13+e+.05*p.y)); if(p.z<.1) d=min(d,abs(p.y+.17+e)+step(.0,-p.z-.13)*0.); if(p.y>.22) d=min(d,max(abs(abs(p.x)-.20+e),step(.10,p.z)));
      float ch=1.-smoothstep(.0025,.0065,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.065,.04),ch); slH-=ch*.007; float lit=smoothstep(.55,.72,n3(p*4.+1.)); ray+=vec3(1.,.42,.08)*ch*lit*.5*uE; lacquer*=1.-ch; }
  }
  else if(tr<2.5){ float a=n3(p*vec3(190.,14.,190.))*.5+n3(p*vec3(14.,190.,14.))*.5, b=fb3(p*9.); diffuseColor.rgb*=.72+.42*a*b*2.; slR=.75+.75*b; slH=a*.0006; }
  else if(tr<3.5){ vec2 w=grain(p.yxz*1.5); float q=w.x*.5+w.y*.5; diffuseColor.rgb*=mix(.38,1.25,q); slH=w.y*.004; slR=1.2-.3*q; }
  else if(tr<4.5){ float a=n3(p*vec3(26.,260.,26.)), b=fb3(p*6.); diffuseColor.rgb*=.86+.20*a+.12*b; slR=.85+.35*b; slH=a*.0011; }
  else if(tr<5.5){ vec2 c=p.xy; float lit=0.; for(int i=0;i<2;i++){ float s=i==0?-1.:1.; vec2 e=c-vec2(s*.168,-.012)-uKo.xy; e.x*=s;
      float o=max(uKo.z,.04); float d1=(length(e/vec2(.060,.086*o))-1.)*.055*max(o,.35);
      d1=max(d1,(e.y-.034+e.x*.75)*uKa.x+(1.-uKa.x)*-1.); d1=max(d1,(e.y-.018+e.x*-.9)*uKa.y+(1.-uKa.y)*-1.);
      vec2 g=e-vec2(0.,-.038); float d2=max(abs(length(g*vec2(.86,1.))-.066)-.0135,-(g.y-.004)); float d=mix(d1,d2,uKo.w);
      lit+=1.-smoothstep(-.004,.0035,d); lit+=.10*exp(-max(d,0.)*34.); }
    float ch=.90+.10*sin(c.y*900.); ray=vec3(.035,.92,1.05)*lit*ch*uE; slR=1.; }
  else if(tr<7.5){ vec2 c=p.xz*vec2(8.,10.)+vec2(floor(vI*7.)*3.7,floor(vI*5.)*3.); float d=track(c), k=max(abs(p.x)/.52,abs(p.z)/.215), edge=smoothstep(.86,.93,k)*(1.-smoothstep(.95,1.,k)); float a=fb3(p*vec3(9.,3.,30.)+vI*20.);
    diffuseColor.rgb=vec3(.60,.17,.028)*(.62+.6*a); slR=.8+.7*a; slH=d*.003+edge*.004; float g=vColor.r; float yq=step(.5,vNo.y); d*=yq; edge*=yq; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.52,.12),d*.7);
    ray=(vec3(1.,.42,.05)*(d*1.9+edge*1.7)+vec3(1.,.22,.008)*(.22+.40*a)*yq)*g; }
  else if(tr<8.5){ float u=abs(vNo.x)>abs(vNo.z)?p.z:p.x; vec2 g=vec2(u*3.1+floor(p.y*5.)*.5,p.y*5.); vec2 f=abs(fract(g)-.5); float ch=smoothstep(.40,.48,max(f.x,f.y)), a=h12(floor(g)); if(abs(vNo.y)>.6){ ch=0.; a=n3(p*7.); } diffuseColor.rgb*=(.78+.36*a)*(1.-.45*ch)*(.8+.4*fb3(p*2.)); slR=1.; }
  else if(tr<9.5){ float o=abs(p.x)*26.; diffuseColor.rgb*=.80+.35*n3(p*40.+vI*9.); diffuseColor.rgb*=1.-.25*exp(-o*1.6); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.2,.6),smoothstep(.0,.14,p.y)*.5); slH=exp(-o)*.002; }
  else { float yq=step(.5,abs(vNo.y)); float d=track(p.xz*vec2(26.,22.)+3.)*yq; diffuseColor.rgb*=.8+.4*fb3(p*14.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.44,.12),d*.85); slR=1.-.35*d; slH=d*.0012; }
`;
const EVERYONE = [];
export const time = { value: 0 };
export function uber({ e = 1, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.14, side });
  const u = (m.userData.u = { uSh, uE: { value: e }, uKo: { value: new THREE.Vector4(0, 0, 1, 0) }, uKa: { value: new THREE.Vector2(0, 0) }, uV: time });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    let v = sh.vertexShader;
    v = swap(v, '#include <common>', '#include <common>\nattribute vec4 aX; varying vec4 vX; varying vec3 vP,vNo; varying float vI; uniform float uV;');
    v = swap(
      v,
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vX=aX; vP=position; vNo=normal; vI=0.;
      #ifdef USE_INSTANCING
        vec3 iJ=instanceMatrix[3].xyz; vI=fract(dot(iJ,vec3(.731,1.313,.517))+31.);
        if(aX.w>8.9&&aX.w<9.6){ float eg=position.y*position.y*9.; transformed.x+=eg*.10*sin(uV*4.+iJ.x*1.7+vI*3.); transformed.z+=eg*.08*sin(uV*5.+iJ.z*1.3); }
      #endif`,
    );
    sh.vertexShader = v;
    let f = sh.fragmentShader;
    f = swap(
      f,
      '#include <common>',
      `#include <common>\nvarying vec4 vX; varying vec3 vP,vNo; varying float vI; uniform float uE,uV; uniform vec4 uKo; uniform vec2 uKa;\n${NOISE}\n${TRACK}
      vec3 bumpNormal(vec3 N, vec3 q, float h){ vec3 dx=dFdx(q), dy=dFdy(q), r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); return normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)); }`,
    );
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0., slR=1., lacquer=0.; vec3 ray=vec3(0.);\n{ ${CODE} }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vX.x*slR,.05,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=vX.y;');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpNormal(normal,-vViewPosition,slH);');
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=ray;');
    f = swap(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=lacquer;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'uber31';
  EVERYONE.push(m);
  return m;
}

// geometry collector: the parts go into one buffer, each keeps its material in the attributes
const C = new THREE.Color(),
  V = new THREE.Vector3(),
  N = new THREE.Matrix3();
export class Assemble {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.x = [];
    this.i = [];
  }
  add(g, { color = 0xffffff, r = 0.5, m = 0, e = 0, kind = 0, lacquer = 0 } = {}, M = null) {
    const P = g.attributes.position,
      O = g.attributes.normal,
      b = this.p.length / 3;
    C.set(color);
    if (M) N.getNormalMatrix(M);
    for (let k = 0; k < P.count; k++) {
      V.fromBufferAttribute(P, k);
      if (M) V.applyMatrix4(M);
      this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(O, k);
      if (M) V.applyMatrix3(N).normalize();
      this.n.push(V.x, V.y, V.z);
      this.c.push(C.r, C.g, C.b);
      this.x.push(r, m, e, kind + Math.min(lacquer, 0.96) * 0.487);
    }
    const reversed = M && M.determinant() < 0,
      I = g.index ? g.index.array : null,
      n = I ? I.length : P.count;
    for (let k = 0; k < n; k += 3) {
      const a = I ? I[k] : k,
        c = I ? I[k + 1] : k + 1,
        d = I ? I[k + 2] : k + 2;
      if (reversed) this.i.push(b + a, b + d, b + c);
      else this.i.push(b + a, b + c, b + d);
    }
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aX', new THREE.Float32BufferAttribute(this.x, 4));
    g.setIndex(this.i);
    return g;
  }
  mesh(mat, shadow = true) {
    const o = new THREE.Mesh(this.geo(), mat);
    o.castShadow = o.receiveShadow = shadow;
    return o;
  }
}

// ---------- shapes ----------
const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  S = new THREE.Vector3(),
  J = new THREE.Vector3();
export function T(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  if (typeof s === 'number') S.setScalar(s);
  else S.set(...s);
  return new THREE.Matrix4().compose(J.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S);
}
// a turned body: [r, y] points with beveled corners
export function rotary(q, seg = 40, f = 0.008) {
  const o = [];
  q.forEach((a, i) => {
    if (!i || i === q.length - 1) return o.push(new THREE.Vector2(...a));
    const b = q[i - 1],
      c = q[i + 1],
      ul = (u) => {
        const L = Math.hypot(u[0] - a[0], u[1] - a[1]) || 1,
          k = Math.min(f, L * 0.45) / L;
        return [a[0] + (u[0] - a[0]) * k, a[1] + (u[1] - a[1]) * k];
      },
      d = ul(b),
      e = ul(c);
    for (const t of [0, 0.33, 0.67, 1])
      o.push(new THREE.Vector2((1 - t) ** 2 * d[0] + 2 * t * (1 - t) * a[0] + t * t * e[0], (1 - t) ** 2 * d[1] + 2 * t * (1 - t) * a[1] + t * t * e[1]));
  });
  return new THREE.LatheGeometry(o, seg);
}
export const cylinder = (r, h, seg = 32, f = 0.008) =>
  rotary(
    [
      [0, -h / 2],
      [r, -h / 2],
      [r, h / 2],
      [0, h / 2],
    ],
    seg,
    f,
  );
export const box = (w, h, d, r = 0.02, q = 3) => new RoundedBoxGeometry(w, h, d, q, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ring = (R, r, a = 12, b = 56, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc);
export const ball = (r, a = 32, b = 20) => new THREE.SphereGeometry(r, a, b);
export const capsule = (r, h, a = 10, b = 20) => new THREE.CapsuleGeometry(r, h, a, b);

// ---------- shared paints ----------
export const B = {
  white: { color: 0xe9e0d2, r: 0.42, kind: KIND.casing, lacquer: 0.75 },
  head: { color: 0xece4d8, r: 0.38, kind: KIND.head, lacquer: 0.85 },
  black: { color: 0x1b1c20, r: 0.55, m: 0.25, kind: KIND.metal },
  ash: { color: 0x4c4a4a, r: 0.42, m: 0.85, kind: KIND.metal },
  bronze: { color: 0x8f6236, r: 0.34, m: 1, kind: KIND.metal },
  gold: { color: 0xe0a045, r: 0.28, m: 1, kind: KIND.metal },
  steel: { color: 0xc9ccd2, r: 0.26, m: 1, kind: KIND.metal },
  ray: { color: 0xff7a14, r: 0.5, e: 2.6 },
  blue: { color: 0x123f9c, r: 0.4, kind: KIND.plastic, lacquer: 0.55 },
  wood: { color: 0x9a6c43, r: 0.62, kind: KIND.wood },
  stone: { color: 0xa99c8c, r: 0.92, kind: KIND.brick },
};
// repeated objects share one shader: all of them have an instance color
export function whiteColor(m) {
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3).fill(1), 3);
}
