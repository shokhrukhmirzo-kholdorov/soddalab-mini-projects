// One shared material: kind of surface, roughness, metalness and glow are in the vertices (aS), so there are few shaders
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { swap, mulberry32 } from '../shared/utils.js';

export const KIND = { plain: 0, oilX: 1, oilY: 2, stone: 3, spotAt: 4, leaf: 5, roof: 6, cloth: 7, barkSkin: 8 };
export const LAMP_COUNT = 14;
const color = (x) => ({ value: new THREE.Color(x) });
export const G = {
  uCh: { value: Array.from({ length: LAMP_COUNT }, () => new THREE.Vector4(0, -50, 0, 0)) },   // lamps: place and power
  uHouse: { value: 0 }, uGarden: { value: 0 }, uInv: { value: 0 }, uT: { value: 0 }, uDamp: { value: 0 },
  uTop: color(0x3f78c0), uHorizon: color(0xa9cbe8), uQK: { value: new THREE.Vector3(0, 1, 0) }, uQR: color(0xffe0b0),
};
// the noise comes from a ready 3D texture: the shader is light and the page opens fast
function noise3() { const n = 32, a = new Uint8Array(n ** 3), r = mulberry32(40); for (let i = 0; i < a.length; i++) a[i] = r() * 256; const t = new THREE.Data3DTexture(a, n, n, n); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
G.tN3 = { value: noise3() };
const NOISE = /* glsl */`uniform mediump sampler3D tN3;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(tN3,(i+f+.5)/32.,0.).x; }
float fb3(vec3 p){ return n3(p)*.5+n3(p*2.03+7.1)*.25+n3(p*4.12+21.5)*.125+n3(p*8.36+50.7)*.0625; }`;
// color of the sky: the dome, the panels and the reflections in the glass use the same function
export const SKY = /* glsl */`
uniform vec3 uTop,uHorizon,uQK,uQR;
vec3 sky(vec3 d){ float t=smoothstep(-.06,.62,d.y), q=max(dot(d,uQK),0.); vec3 c=mix(uHorizon,uTop,pow(t,.75)); c=mix(c,uHorizon*.62,smoothstep(-.02,-.6,d.y));
  return c+uQR*(pow(q,6.)*.12+pow(q,30.)*.3+pow(q,260.)*.5); }`;

const CODE = /* glsl */`
  float ty=vS.x; vec3 q=vW; float thin=0.;
  if(ty<.5){ diffuseColor.rgb*=.93+.14*n3(q*34.); }
  else if(ty<2.5){ vec3 p=(ty<1.5?q.yxz:q.xyz)*7.; float m=n3(p*vec3(9.,.6,9.))*.6+n3(p*vec3(27.,1.3,27.))*.4; diffuseColor.rgb*=mix(.58,1.24,m); slH=m*.0016; slR=1.15-.3*m; }
  else if(ty<3.5){ float a=fb3(q*2.6+3.), b=fb3(q*11.), c=abs(n3(q*vec3(5.,8.,5.)+a*4.)-.5)*2., e=smoothstep(0.,.32,c);
    diffuseColor.rgb*=mix(vec3(.44,.45,.47),vec3(1.3,1.26,1.2),smoothstep(.25,.72,a*.6+b*.5))*mix(.62,1.,e);
    float moss=smoothstep(.42,.75,vWN.y*.62+b*.55+a*.12-.06); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.12,.028)*(.6+b*1.3),moss*.82); slH=b*.05+e*.012+n3(q*46.)*.004; }
  else if(ty<4.5){ float a=fb3(q*2.1), b=n3(q*24.), c=fb3(q*8.); vec3 grass=mix(vec3(.035,.062,.014),vec3(.10,.135,.03),b*.6+a*.4), soil=mix(vec3(.05,.034,.02),vec3(.12,.088,.055),c);
    float underside=smoothstep(-1.4,-4.6,q.y+a*1.6); vec3 bedrock=mix(vec3(.09,.095,.11),vec3(.25,.25,.25),c); diffuseColor.rgb=mix(mix(grass,soil,smoothstep(.56,.72,c)*.7),bedrock,underside*.8); slH=c*.05+b*.012; }
  else if(ty<5.5){ thin=1.; diffuseColor.rgb*=mix(.34,1.12,smoothstep(0.,.95,vQ.y)); }
  else if(ty<6.5){ vec2 u=vQ; float r=floor(u.y*13.), x=u.x*17.+mod(r,2.)*.5; vec2 f=vec2(fract(x),fract(u.y*13.)); float k=h12(vec2(floor(x),r)); float ch=smoothstep(0.,.03,f.x)*smoothstep(1.,.97,f.x)*smoothstep(0.,.07,f.y);
    diffuseColor.rgb*=(.72+.5*k)*mix(.35,1.,ch)*(.85+.3*n3(q*60.)); slH=ch*.004-f.y*.004+n3(q*70.)*.001; slR=.85+.3*k; }
  else if(ty<7.5){ vec2 w=sin(q.xy*520.)*.5+.5; float m=n3(q*90.); diffuseColor.rgb*=.8+.2*m+.1*w.x*w.y; slH=m*.002; }
  else { float a=fb3(q*vec3(16.,3.6,16.)), c=abs(n3(q*vec3(24.,6.,24.)+a*3.)-.5)*2.; diffuseColor.rgb*=mix(.4,1.35,a)*mix(.45,1.,smoothstep(0.,.3,c)); slH=a*.03+c*.012; }`;

export function sharedMaterial(opt = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...opt });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, G);
    const VARYINGS = 'varying vec4 vS; varying vec3 vW; varying vec3 vWN; varying vec2 vQ; uniform float uT;';
    let v = swap(sh.vertexShader, '#include <common>', `#include <common>\nattribute vec4 aS; ${VARYINGS}`);
    v = swap(v, '#include <begin_vertex>', `#include <begin_vertex>
      vS=aS; vQ=uv; vec4 w0=vec4(position,1.); vec3 n0=objectNormal;
      #ifdef USE_INSTANCING
       w0=instanceMatrix*w0; n0=mat3(instanceMatrix)*n0;
      #endif
      vW=(modelMatrix*w0).xyz; vWN=normalize(mat3(modelMatrix)*n0);
      if(aS.x>4.5&&aS.x<5.5){ float e=uv.y*uv.y; transformed.xz+=e*vec2(sin(uT*13.+vW.x*2.6+vW.z*1.7),cos(uT*17.+vW.z*3.1))*.07*max(length(position),.2)*.5; }`);
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\n${VARYINGS}\n${NOISE}\nuniform float uHouse,uGarden,uInv; uniform vec4 uCh[${LAMP_COUNT}];
      vec3 bumpNormal(vec3 N,vec3 vp,float h){ vec3 dx=dFdx(vp),dy=dFdy(vp),r1=cross(dy,N),r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0.,slR=1.; ${CODE}`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vS.y*slR,.05,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=vS.z;');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(thin>.5) normal=normalize(vNormal); else normal=bumpNormal(normal,-vViewPosition,slH);');
    f = swap(f, '#include <emissivemap_fragment>', `{ vec3 L=vec3(0.); for(int i=0;i<${LAMP_COUNT};i++){ vec3 d=uCh[i].xyz-vW; float r2=dot(d,d); if(r2<3.6) L+=uCh[i].w*(.3+.7*max(0.,dot(vWN,d)*inversesqrt(r2)))/(r2*11.+.16)*smoothstep(3.6,.4,r2); }
      vec3 hb=abs(vW-vec3(0.,.62,0.))-vec3(1.13,.62,.69); float ic=1.-smoothstep(-.1,0.,max(hb.x,max(hb.y,hb.z)));
      totalEmissiveRadiance=diffuseColor.rgb*(L*vec3(1.,.6,.24)+vec3(1.,.66,.34)*ic*uHouse*.62); float w=vS.w; totalEmissiveRadiance+=diffuseColor.rgb*(w<0.?-w*uGarden:w<5.?w*uHouse:(w-5.)*uInv); }`);
    // the inside of the house and the underside of the island get little ambient light
    f = swap(f, '#include <aomap_fragment>', `{ vec3 b=abs(vW-vec3(0.,.62,0.))-vec3(1.13,.62,.69); float inside=1.-smoothstep(-.16,0.,max(b.x,max(b.y,b.z))); float ao=mix(1.,.42,inside)*mix(.34,1.,smoothstep(-5.8,-1.2,vW.y));
      vec2 e=max(abs(vW.xz)-vec2(1.16,.72),0.); ao*=inside>.5?1.:mix(.5,1.,smoothstep(0.,.3,length(e)+max(vW.y,0.)*.8)); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao; if(thin>.5) reflectedLight.indirectSpecular*=.2; }`);
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'um37'; return m;
}
// double sided: grass, leaves and solid objects share one shader (in the shadow map solid objects are single sided)
export const M = { base: sharedMaterial({ side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), leaf: sharedMaterial({ side: THREE.DoubleSide }) };

// ---------- collects shapes into one geometry ----------
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function markOut(g, r, { t = 0, r: rough = .7, m = 0, e = 0 } = {}) {
  const n = g.attributes.position.count, S = new Float32Array(n * 4); _c.set(r);
  if (!g.attributes.color) { const C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([_c.r, _c.g, _c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
  else { const C = g.attributes.color.array; for (let i = 0; i < n * 3; i += 3) { C[i] *= _c.r; C[i + 1] *= _c.g; C[i + 2] *= _c.b; } }
  for (let i = 0; i < n; i++) S.set([t, rough, m, e], i * 4); g.setAttribute('aS', new THREE.BufferAttribute(S, 4));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g;
}
export class Builder {
  constructor() { this.g = []; }
  add(geo, r, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    markOut(g, r, o); if (o.M) g.applyMatrix4(o.M);
    const s = o.s ?? 1; g.applyMatrix4(_m.compose(_p.set(...(o.p || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.a || [0, 0, 0]))), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)));
    g.clearGroups(); this.g.push(g); return this;
  }
  box(w, h, d, r, o = {}) { return this.add(new RoundedBoxGeometry(w, h, d, 1, Math.min(o.f ?? .006, w * .45, h * .45, d * .45)), r, o); }
  cylinder(a, b, h, r, o = {}) { return this.add(new THREE.CylinderGeometry(a, b, h, o.n ?? 20), r, o); }
  lathe(pt, r, o = {}) { return this.add(new THREE.LatheGeometry(pt.map((q) => new THREE.Vector2(...q)), o.n ?? 24), r, o); }
  geo() { return mergeGeometries(this.g); }
  mesh(mat = M.base, shadow = true) { const o = new THREE.Mesh(this.geo(), mat); o.castShadow = o.receiveShadow = shadow; return o; }
}

// ---------- glass: reflection and a cool-warm tint, no lighting ----------
export const MOON = { uOpen: { value: 0 } };
export const paneMat = (power = 1, fade = false) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...G, uPower: { value: power }, uOpen: fade ? MOON.uOpen : { value: 0 } },
  vertexShader: 'varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `varying vec3 vW,vN; uniform float uPower,uOpen,uHouse; ${SKY}
    void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; float f=pow(1.-max(dot(N,V),0.),4.); vec3 a=sky(reflect(-V,N));
      float k=(.07+.6*f)*uPower*mix(1.,.45,uOpen); gl_FragColor=vec4(mix(a*.8,vec3(1.,.62,.26),.34*uHouse),k); }`,
});
