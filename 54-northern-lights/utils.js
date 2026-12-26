// Shared helpers: random, easing, GLSL noise, patterned materials
import * as THREE from 'three';

export function mulberry32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const ease = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, f) => a + (b - a) * f;
// keyframes: [[time, value], ...] with eased transitions
export function keys(t, q) {
  if (t <= q[0][0]) return q[0][1];
  for (let i = 1; i < q.length; i++) if (t < q[i][0]) return lerp(q[i - 1][1], q[i][1], ease(q[i - 1][0], q[i][0], t));
  return q[q.length - 1][1];
}
export function swap(s, a, b) { if (!s.includes(a)) throw new Error('Shader chunk not found: ' + a); return s.replace(a, () => b); }

export const NOISE = /* glsl */`
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb3(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
// wood: grain along y. x: rings, y: fine fibres
vec2 grain(vec3 p){
  float e=fb3(p*vec3(1.6,.35,1.6));
  float r=sin((length(p.xz+vec2(.35,.2))*1.6+e*1.5)*24.);
  float m=n3(p*vec3(70.,2.2,70.))*.6+n3(p*vec3(160.,5.,160.))*.4;
  return vec2(r*.5+.5,m);
}
// cracks: Voronoi edges
float crack(vec3 p){
  vec3 i=floor(p),f=fract(p); float a=9.,b=9.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(x,y,z); vec3 o=vec3(h13(i+g),h13(i+g+17.3),h13(i+g+41.7)); float d=length(g+o-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d; }
  return b-a;
}`;

// Adds a procedural pattern to a standard material. code: edits diffuseColor.rgb, hgt (height), rgh (roughness)
export function pattern(mat, name, code, { relief = 1, uniforms = {}, head = '' } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vNo=normal; vQ=uv;');
    let f = sh.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;\n${NOISE}\n${head}
      vec3 bumpN(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
        vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0., slR=1.;\n{ ${code} }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*slR,.05,1.);');
    f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=bumpN(normal,-vViewPosition,slH*${relief.toFixed(5)});`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => name;
  return mat;
}

const AXES = { x: 'vP.yxz', y: 'vP.xyz', z: 'vP.xzy' };
// lacquered wood; axis = grain direction
export function wood(tint, axis = 'y', { density = 1, dark = 0.45, r = 0.42, lacquer = 0.5 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: r, clearcoat: lacquer, clearcoatRoughness: 0.28 });
  return pattern(m, `wood-${axis}-${density}-${dark}`, `
    vec3 p=${AXES[axis]}*${density.toFixed(3)}; vec2 w=grain(p);
    float q=w.x*.55+w.y*.45; diffuseColor.rgb*=mix(${dark.toFixed(3)},1.25,q);
    diffuseColor.rgb*=.75+.5*fb3(p*1.3); slH=w.y*.006+w.x*.003; slR=1.25-.4*q;`);
}
