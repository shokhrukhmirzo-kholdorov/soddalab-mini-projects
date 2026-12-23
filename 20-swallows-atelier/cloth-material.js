// Wool material: a real weave (twill, herringbone, stripe), a wave of color change, step by step reveal, size deformation
import * as THREE from 'three';
import { NOISE, swap } from '../shared/utils.js';
import { DEFORM } from './shape.js';

const R = (h) => new THREE.Color(h);
// color, blotches, light thread, pattern (0 twill, 1 herringbone, 2 stripe, 3 check)
export const CLOTH = {
  navy: { color: R(0x23273d), blotch: R(0x4a3a34), pale: R(0x474d66), pattern: 0, nap: R(0x545a72) },
  grey: { color: R(0x3c3f45), blotch: R(0x1b1d22), pale: R(0x9a9da3), pattern: 2, nap: R(0x8d949f) },
  tweed: { color: R(0x5d3f27), blotch: R(0x2a1a10), pale: R(0xb08a5c), pattern: 1, nap: R(0xa87d4e) },
  green: { color: R(0x1c3329), blotch: R(0x74582c), pale: R(0x54806a), pattern: 3, nap: R(0x5a8672) },
};
const copy = (m) => ({
  color: { value: m.color.clone() }, blotch: { value: m.blotch.clone() }, pale: { value: m.pale.clone() }, nap: { value: m.nap.clone() },
  pattern: { value: m.pattern }
});
const A = copy(CLOTH.navy), B = copy(CLOTH.navy);
export const U = {
  uD: { value: new THREE.Vector3() }, uOpen: { value: 2 }, uLapel: { value: 2 },
  aColor: A.color, aBlotch: A.blotch, aPale: A.pale, aNap: A.nap, aPattern: A.pattern, bColor: B.color, bBlotch: B.blotch, bPale: B.pale, bNap: B.nap, bPattern: B.pattern,
  uWaves: { value: new THREE.Vector4(0, 2, 0, 0) },   // source xyz, radius (0: old cloth, large: new cloth)
};
export function putCloth(before, after, radius, source) {
  for (const [h, n] of [[A, before], [B, after]]) {
    const m = CLOTH[n];
    for (const k of ['color', 'blotch', 'pale', 'nap']) h[k].value.copy(m[k]);
    h.pattern.value = m.pattern;
  }
  U.uWaves.value.set(source.x, source.y, source.z, radius);
}

const PATTERN = /* glsl */`
uniform vec3 aColor,aBlotch,aPale,aNap,bColor,bBlotch,bPale,bNap; uniform int aPattern,bPattern; uniform vec4 uWaves;
// g: thread coordinate; warp (c.x) and weft (c.y) threads come to the top in turn
vec3 weaving(vec3 tint, vec3 blotch, vec3 pale, int pattern, vec2 q, float L, out float h){
  vec2 g=q*132., c=floor(g), f=fract(g)-.5; float yo=1.;
  if(pattern==1) yo=mod(floor(c.x/12.),2.)*2.-1.;
  float over=step(mod(c.x*yo+c.y+4000.,4.),1.5);
  float ht=cos(f.x*2.7)*(.82+.18*cos(f.y*2.)), ha=cos(f.y*2.7)*(.70+.16*cos(f.x*2.)); h=mix(ha,ht,over);
  float thread=over>.5?h12(vec2(c.x,7.)):h12(vec2(3.,c.y)), item=h12(c+.5);
  vec3 r1=tint*(.72+.55*thread); r1=mix(r1,pale,over*(pattern==1?.42:.10)); r1=mix(r1,blotch,step(.955,item)*.55); r1=mix(r1,pale,step(item,.04)*.45); r1*=.42+.72*h;
  float d=sin((q.x*(pattern==1?(step(.5,fract(q.x*5.5))*2.-1.):1.)+q.y)*207.);
  float mo=fb3(vec3(q*9.,1.)); vec3 r2=mix(tint,pale,pattern==1?.17:.035)*(.70+.40*mo);
  if(pattern==1) r2*=1.+.16*smoothstep(.45,.55,fract(q.x*5.5));
  vec3 r=mix(r2,r1,L); h*=L;
  if(pattern==2){ float s=abs(fract(q.x*6.2)-.5)/6.2, a=fwidth(q.x)*.7; r=mix(r,pale*1.15,(1.-smoothstep(.0022,.0040+a,s))*(.62+.3*h12(vec2(c.y,1.)))*min(1.,.0045/(.002+a))); }
  if(pattern==3){ vec2 k=abs(fract(q*vec2(3.6,3.0))-.5)/3.3; float a=fwidth(q.x)+fwidth(q.y); vec2 l=1.-smoothstep(vec2(.004),vec2(.007)+a,k); r=mix(r,pale,max(l.x,l.y)*.42); vec2 k2=abs(fract(q*vec2(3.6,3.0)+.5)-.5)/3.3; vec2 l2=1.-smoothstep(vec2(.002),vec2(.004)+a,k2); r=mix(r,blotch*1.3,max(l2.x,l2.y)*.5); }
  return r;
}`;

const bump = `vec3 bumpNormal(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`;
// reveal: a place with an order below the opening value is visible; the lapel pieces have a value of their own
const CUT = `float slK=vT+.03*(n3(vP*7.)-.5); if(slK>(vYq>.5?min(uOpen,uLapel):uOpen)) discard;`;

function vertex(sh, garment) {
  if (!garment) return;
  sh.vertexShader = swap(sh.vertexShader, '#include <common>', `#include <common>\nattribute float aT,aS,aE; varying float vT,vE,vYq;\n${DEFORM}`);
}
// garment: the suit itself (deformation and reveal), otherwise free cloth (bird, bolt, stream)
export function clothMat({ garment = false, flattened = false, creased = false, seam = false, lining = false, oz = {} } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: lining ? .42 : .86, metalness: 0, specularIntensity: lining ? 1 : .35, sheen: lining ? .3 : 1,
    sheenRoughness: lining ? .3 : .46, sheenColor: 0xffffff, side: flattened || lining ? THREE.DoubleSide : THREE.FrontSide, flatShading: flattened,
    ...oz
  });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    if (m.userData.u) Object.assign(sh.uniforms, m.userData.u);
    vertex(sh, garment);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>',
      `#include <common>\nvarying vec3 vP,vWp; varying vec2 vQ;${creased
        ? 'attribute vec3 aB; attribute float aO; varying vec3 vB; varying float vO;'
        : ''}`);
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>',
      `#include <begin_vertex>\nvP=position; vQ=uv;${creased ? 'vB=aB; vO=aO;' : ''}${garment
        ? 'vT=aT; vE=aE; vYq=step(1.5,aS); transformed=deform(transformed,step(.5,aS)*step(aS,1.5));'
        : ''}`);
    sh.vertexShader = swap(sh.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    let f = sh.fragmentShader;
    f = swap(f, '#include <common>',
      `#include <common>\nvarying vec3 vP,vWp; varying vec2 vQ; ${creased ? 'varying vec3 vB; varying float vO;' : ''} ${garment ? 'varying float vT,vE,vYq; uniform float uOpen,uLapel;' : ''}\n${NOISE}\n${PATTERN}\n${bump}\nfloat slH=0.,slEdge=0.; vec3 slNap=vec3(0.);${m.userData.head || ''}`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\n{ ${garment ? CUT : ''} ${m.userData.slice || ''}
      float dd=distance(vWp,uWaves.xyz)+.5*(fb3(vWp*2.2)-.5), w=1.-smoothstep(uWaves.w-.12,uWaves.w+.02,dd), resolve=smoothstep(.28,0.,abs(dd-uWaves.w+.05))*step(.01,uWaves.w)*step(uWaves.w,8.9);
      vec2 q=vQ; float L=1.-smoothstep(.22,.62,max(fwidth(q.x),fwidth(q.y))*132.); float ha,hb; vec3 ra=weaving(aColor,aBlotch,aPale,aPattern,q,L,ha), rb=weaving(bColor,bBlotch,bPale,bPattern,q,L,hb);
      vec3 r=mix(ra,rb,w); slH=mix(ha,hb,w)*.0021; slNap=mix(aNap,bNap,w);
      ${lining ? `r=mix(aNap,bNap,w)*.16*(.8+.4*n3(vP*vec3(3.,1.,3.)));  slH=0.;` : ''}
      ${seam
        ? `float ch=smoothstep(.0065,.0,abs(vE-.045)), uz=smoothstep(.2,.5,abs(fract((vP.x+vP.y*1.31+vP.z*.7)*21.)-.5)*2.); r*=1.-.38*ch*(1.-uz*.4); slH-=.0032*ch*uz; float seamShade=smoothstep(.0,-.5,vE); r*=1.-.25*seamShade; slNap*=1.-.8*seamShade; slEdge=seamShade; r*=1.-.22*smoothstep(.02,.0,abs(vE)); ${SEAMS}`
        : ''}
      ${creased
        ? `float e=min(vB.x,min(vB.y,vB.z)), a=fwidth(e); float qr=(1.-smoothstep(.0,.022+a,e))*(1.-smoothstep(.02,.16,a)); r=mix(r,slNap*.30,qr*.34); r*=1.-.22*smoothstep(.14,.02,e)*(1.-qr); r*=vO;`
        : ''}
      diffuseColor.rgb=r+slNap*resolve*.35; }`);
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpNormal(normal,-vViewPosition,slH);');
    f = swap(f, '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>\nmaterial.sheenColor*=slNap*.55; material.specularF90*=1.-slEdge; material.specularColor*=1.-slEdge;');
    // thin cloth: light from behind passes a little, so the shaded side does not turn black
    if (flattened) f = swap(f, '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n{ vec3 ld=normalize((viewMatrix*vec4(-4.4,6.6,7.2,0.)).xyz); vec3 lb=normalize((viewMatrix*vec4(-5.5,5.5,-7.,0.)).xyz); reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(1.,.86,.68)*(.20+.42*max(0.,dot(-normal,ld)))+vec3(1.,.7,.4)*.55*max(0.,dot(-normal,lb)))+slNap*.012; }');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => ['cloth20', garment, flattened, creased, seam, lining, m.userData.name || ''].join();
  return m;
}
// seams on the suit: front dart, side seam, sleeve seam (in the base coordinate)
const SEAMS = `float ax=abs(vP.x); if(vYq<.5){ float v1=ax-(.40+.03*sin(vP.y*2.)), dartMask=smoothstep(.72,.80,vP.y)*smoothstep(2.0,1.8,vP.y)*step(0.,vP.z)*step(vT,9.);
  float yy=smoothstep(.010,.0,abs(v1))*dartMask; r*=1.-.50*yy; slH-=.0022*yy; }`;

// the shadow map must have the same shape
export function shadowMat() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    vertex(sh, true);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>',
      '#include <begin_vertex>\nvP=position; vT=aT; vE=aE; vYq=step(1.5,aS); transformed=deform(transformed,step(.5,aS)*step(aS,1.5));');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>',
      `#include <common>\nvarying vec3 vP; varying float vT,vE,vYq; uniform float uOpen,uLapel;\n${NOISE}`);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <map_fragment>', `#include <map_fragment>\n{ ${CUT} }`);
  };
  m.customProgramCacheKey = () => 'cloth20shadow';
  return m;
}
