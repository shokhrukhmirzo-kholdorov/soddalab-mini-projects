// Marble table: veins, a smooth reflection (flasks, tiles and photo are reflected by calculation) and colored patches of light
import * as THREE from 'three';
import { pattern, swap } from '../shared/utils.js';
import { COMMON, U } from './glsl.js';
import { NOISE } from '../shared/utils.js';

export const SPHERE = 7;
const v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, -50, 0, .01)), v3 = (n) => Array.from({ length: n }, () => new THREE.Vector3(1, 1, 1));
export const MU = {
  uSf: { value: v4(SPHERE) }, uSr: { value: v3(SPHERE) }, uSt: { value: new Float32Array(SPHERE) },     // flasks: center+radius, color, how full
  uPl: { value: v4(5) }, uPr: { value: v3(5) }, uPq: { value: new Float32Array(5) },                 // tiles
  uRm: { value: new THREE.Matrix4() }, uRt: { value: null }, uRk: { value: 0 }, uCubeK: { value: 0 }, // photo
};

const HEAD = /* glsl */`
uniform vec4 uSf[${SPHERE}]; uniform vec3 uSr[${SPHERE}]; uniform float uSt[${SPHERE}]; uniform vec4 uPl[5]; uniform vec3 uPr[5]; uniform float uPq[5];
uniform sampler2D tStone; uniform mat4 uRm; uniform sampler2D uRt; uniform float uRk,uCubeK; varying vec3 vPlace;
${COMMON.replace(NOISE, '')}
`;
// the veins are drawn into a texture once (a: strength of the vein)
const DOMAIN = [-7, -4.8, 14, 8.4];
function stoneTexture(renderer, small) {
  const w = small ? 2048 : 4096, rt = new THREE.WebGLRenderTarget(w, w / 2, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vU; ${NOISE}
    void main(){ vec3 p=vec3(${DOMAIN[0].toFixed(1)}+vU.x*${DOMAIN[2].toFixed(1)},0.,${DOMAIN[1].toFixed(1)}+vU.y*${DOMAIN[3].toFixed(1)});
      float a=fb3(p*.9), b=fb3(p*2.6+a*2.), t1=abs(fb3(p*vec3(.75,1.,1.25)+a*1.1)-.47), t2=abs(fb3(p*2.1+b*.8+9.)-.47);
      float ty=smoothstep(.030,.0,t1)*.55+smoothstep(.018,.0,t2)*.35; vec3 c=mix(vec3(.80,.66,.55),vec3(.93,.84,.76),smoothstep(.25,.70,a*.6+b*.4));
      gl_FragColor=vec4(mix(c,vec3(.52,.36,.26),ty*.65),ty); }` });
  const g = new THREE.PlaneGeometry(2, 2), k = new THREE.Scene(), o = new THREE.Mesh(g, m); o.frustumCulled = false; k.add(o);
  renderer.setRenderTarget(rt); renderer.render(k, new THREE.Camera()); renderer.setRenderTarget(null); m.dispose(); g.dispose(); return rt.texture;
};

const MIRROR = /* glsl */`
{ vec3 P=vPlace, V=normalize(P-cameraPosition), Nw=normalize(vec3((n3(P*6.)-.5)*.010,1.,(n3(P*6.+5.)-.5)*.010)), R=reflect(V,Nw);
  float top=step(.5,normalize(vNo).y);
  if(top>.5){
   const vec3 uYo=vec3(-.05,.60,-.48);        // light that passed through a tile falls almost straight ahead
   float f=schlick(-V.y)*.92, stream=1.; vec3 ran=vec3(0.), tone=vec3(1.); vec3 mirror=mix(vec3(.30,.27,.25),cube(P,R,2.6),uCubeK); float layer=1.;
   for(int i=0;i<${SPHERE};i++){ vec4 s=uSf[i]; if(s.y<-20.) continue; vec3 o=s.xyz-P; float h=dot(o,uQ);
     float d=length(o-uQ*h)/s.w, q=uSt[i], inside=1.-smoothstep(.72,1.12,d);
     tone*=mix(vec3(1.),mix(vec3(.86),uSr[i]*.42+.08,q),inside*step(0.,h));                                   // colored shadow
     if(d<2.6){ float nz=n3(vec3(P.xz*7.,uClock*.35+float(i)*4.)), draw=pow(max(0.,1.-abs(dot(o-uQ*h,normalize(cross(uQ,vec3(0.,1.,0.)))))/s.w*3.4),2.);
     ran+=mix(vec3(.55),uSr[i]+.04,q)*(1.5*exp(-d*d*7.)*(.6+.8*nz)+draw*.8*inside)*step(0.,h)*(.35+.65*q); }   // the bright spot of a lens
     stream*=1.-.55*exp(-dot(o.xz,o.xz)/(s.w*s.w)*3.2)*smoothstep(s.w*2.2,s.w*.8,s.y);
     float b=dot(o,R), c2=dot(o,o)-b*b; float yu=.012+b*.05, k=smoothstep(s.w*(1.+yu),s.w*(1.-yu),sqrt(max(c2,0.)))*step(0.,b);
     if(k>0.){ vec3 n=(P+R*(b-sqrt(max(s.w*s.w-c2,0.)))-s.xyz)/s.w; float over=smoothstep(.25,.38,n.y); vec3 g=mix(mix(vec3(.42,.39,.36),uSr[i]*(.62+.35*n.y+.25*max(dot(n,uQ),0.)),q),vec3(.62,.58,.55),max(over,0.)*.7);
       mirror=mix(mirror,g,k*exp(-b*.30)*mix(.55,.92,q)); } }
   for(int i=0;i<5;i++){ if(uPq[i]<=0.) continue; vec4 s=uPl[i];
     float t=(s.z-P.z)/uYo.z; vec3 h=P+uYo*t; vec2 e=abs(h.xy-s.xy)/vec2(s.w,s.w*1.08); float m=max(e.x,e.y), inside=(1.-smoothstep(.90,1.10,m))*step(0.,t)*uPq[i];
     tone*=mix(vec3(1.),uPr[i]*.55+.14,inside); vec2 l=(h.xy-s.xy)/s.w; float ch=pow(max(0.,1.-abs(l.x-l.y*.55)*1.6),3.)+pow(max(0.,1.-abs(l.x+l.y*.8-.3)*2.6),3.)*.7; ran+=(uPr[i]+.03)*inside*(.40+1.7*ch);
     t=(s.z-P.z)/R.z; h=P+R*t; e=abs(h.xy-s.xy)/vec2(s.w,s.w*1.08); m=max(e.x,e.y); mirror=mix(mirror,uPr[i]*(.8+.5*smoothstep(.75,.95,m)),(1.-smoothstep(.93,1.07,m))*step(0.,t)*uPq[i]*.85); }
   if(uRk>0.){ vec3 a=(uRm*vec4(P,1.)).xyz, d=(uRm*vec4(R,0.)).xyz; float t=-a.z/d.z; vec2 h=a.xy+d.xy*t; vec2 e=abs(h); float m=(1.-smoothstep(.98,1.03,e.x))*(1.-smoothstep(.97,1.05,e.y))*step(0.,t); vec2 uv=clamp(h*.5/.94+.5,0.,1.); vec3 g=textureLod(uRt,uv,3.).rgb; g=mix(g,vec3(.85),step(.94,max(e.x,e.y))); mirror=mix(mirror,g,m*uRk*.8); }
   outgoingLight*=tone*stream; outgoingLight+=ran*diffuseColor.rgb*.95; outgoingLight=mix(outgoingLight,mirror,clamp(f*1.05,0.,.62));
  } }
`;

export function buildMarble(scene, renderer, Q) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .34, envMapIntensity: .55 });
  pattern(mat, 'marble', `vec4 wave=texture2D(tStone,(vPlace.xz+vec2(0.,vPlace.y)-vec2(${DOMAIN[0].toFixed(1)},${DOMAIN[1].toFixed(1)}))/vec2(${DOMAIN[2].toFixed(1)},${DOMAIN[3].toFixed(1)})); diffuseColor.rgb*=wave.rgb; slR=1.+wave.a*.6;`, { relief: 0, uniforms: { ...U, ...MU, tStone: { value: stoneTexture(renderer, Q.low) } }, head: HEAD });
  const front = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    front(sh, r);
    sh.vertexShader = swap(sh.vertexShader, 'vP=position;', 'vP=position; vPlace=(modelMatrix*vec4(position,1.)).xyz;').replace('varying vec3 vP;', 'varying vec3 vP; varying vec3 vPlace;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <opaque_fragment>', MIRROR + '\n#include <opaque_fragment>');
  };
  // a slab with rounded edges
  const s = new THREE.Shape(), W = 7, r = .05, D = [-3.4, 4.6];
  s.moveTo(D[0], -.42); s.lineTo(D[1], -.42); s.lineTo(D[1], -r); s.absarc(D[1] - r, -r, r, 0, Math.PI / 2); s.lineTo(D[0] + r, 0); s.absarc(D[0] + r, -r, r, Math.PI / 2, Math.PI); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W * 2, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -W); g.rotateY(-Math.PI / 2);
  const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.castShadow = true; scene.add(o);
  return o;
}
