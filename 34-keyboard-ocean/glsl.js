// Shared by all materials: the shape of the wave, the view through water, caustics and the theme uniforms
import * as THREE from 'three';
import { swap } from '../shared/utils.js';

export const U = {
  uT: { value: 0 }, uF: { value: 15 }, uQ: { value: 0 }, uSnow: { value: 0 }, uW: { value: 0 }, uO: { value: 0 }, uM: { value: 0 }, uFlow: { value: 0 },
  uSun: { value: new THREE.Vector3(.2, .09, -1).normalize() }, uSide: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uPx: { value: 800 },
};
export const ZN = 3.7;
export const LIB = /* glsl */`
uniform float uT,uF,uQ,uSnow,uW,uO,uM,uFlow; uniform vec3 uSun; uniform vec4 uSide[2];
const float ZN=${ZN.toFixed(2)};
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
// surface of the wave: a foamy skirt on the left, then a steep rise, deep water on the right
float skirt(float z){ return .8*sin(z*.33+1.)*smoothstep(-22.,-4.,z); }   // far away the skirt flattens so that its edge is not jagged
float profile(vec2 p){
  float d=p.x-uF-skirt(p.y)-.22*sin(p.y*1.5+uT*1.7)*smoothstep(-9.,1.,p.y);
  float k=clamp((d-1.1)/8.5,0.,1.);
  float arrive=smoothstep(0.,.16,uW);   // the wave rises from the ground at the horizon
  return -2.4+1.75*arrive*smoothstep(-.4,1.2,d)+mix(4.9*arrive,10.5,smoothstep(.68,.94,uW))*k*k*(3.-2.*k)+(.16*sin(p.x*1.25+uT*2.3)+.1*sin(p.x*2.7-uT*1.6+p.y))*smoothstep(.2,2.,d);
}
float damp(vec3 P){ return profile(P.xz)-P.y; }
float caustics(vec2 p){ p=mod(p*2.1,6.28318)-250.; vec2 i=p; float c=1., t=uT*.55+23.; for(int n=0;n<4;n++){ float s=t*(1.-3.5/float(n+1)); i=p+vec2(cos(s-i.x)+sin(s+i.y),sin(s-i.y)+cos(s+i.x)); c+=1./length(vec2(p.x/(sin(i.x+s)/.005),p.y/(cos(i.y+s)/.005))); } c=1.17-pow(c/4.,1.4); return min(pow(abs(c),8.),1.6); }
// does the line of sight pass through the front section of the water: x is the sign at the section (positive: in water), y the path in water
vec2 waterO(vec3 P){ vec3 c=cameraPosition, r=P-c; float k=P.z<ZN?(ZN-c.z)/r.z:1.; vec3 q=c+r*k; return vec2(profile(q.xz)-q.y, max(length(P-q),max(0.,P.z-ZN+1.))); }
vec3 waterColor(vec3 col, vec3 P){
  if(uW<=0.) return col; vec2 o=waterO(P); float inside=smoothstep(-.02,.02,o.x); if(inside<=0.&&o.x<-.5) return col;
  float dy=normalize(P-cameraPosition).y; vec3 fog=mix(vec3(.004,.045,.065),vec3(.010,.20,.235),smoothstep(-.12,.30,dy));
  vec3 s=col*exp(-o.y*vec3(.075,.030,.028))*vec3(.85,1.08,1.1)+fog*(1.-exp(-o.y*.066));
  vec3 q=cameraPosition+(P-cameraPosition)*(P.z<ZN?(ZN-cameraPosition.z)/(P.z-cameraPosition.z):1.);
  float many=n2(q.xy*vec2(5.,7.)+vec2(uT*1.3,-uT))*.6+n2(q.xy*17.-uT*2.)*.4, low=1.-smoothstep(1.,7.,q.y);
  float ch=smoothstep(.42*many*low+.03,0.,abs(o.x+.05));
  s=mix(s,vec3(.10,.62,.66),.35*exp(-max(o.x,0.)*1.6));
  return mix(col,s,inside)+ch*vec3(.62,.86,.88)*(.35+.65*low);
}
vec3 sandColor(){ return mix(vec3(.62,.33,.105),vec3(.70,.79,.92),uSnow); }
vec3 air(vec3 col, vec3 P){ float d=length(P-cameraPosition); vec3 h=mix(vec3(.004,.007,.018),mix(vec3(.62,.25,.075),vec3(.36,.48,.66),uSnow),uQ); return mix(col,h,(1.-exp(-max(d-13.,0.)*mix(.05,.0105,uQ)))); }
`;
// Adds parts to the standard material: vertex code, color, relief (gH), light (emissive) and the final color
export function patch(mat, title, { vStart = '', v = '', head: start = '', color = '', relief = 0, ray = '' }) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    let a = sh.vertexShader, f = sh.fragmentShader;
    a = swap(a, '#include <common>', `#include <common>\n${LIB}\nvarying vec3 vL; varying vec3 vW; varying vec3 vNl; ${vStart}`);
    a = swap(a, '#include <begin_vertex>', `#include <begin_vertex>\nvNl=normal; ${v}\nvL=transformed;\n{ vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w=instanceMatrix*w;\n#endif\n vW=(modelMatrix*w).xyz; }`);
    f = swap(f, '#include <common>', `#include <common>\n${LIB}\nvarying vec3 vL; varying vec3 vW; varying vec3 vNl; ${start}
      vec3 relief(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp), r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat gR=1., gH=0.; vec3 gN=vec3(0.);\n{ ${color} }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*gR,.05,1.);');
    if (relief) f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=relief(normal,-vViewPosition,gH*${relief.toFixed(4)});`);
    f = swap(f, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gN;\n{ ${ray} }`);
    f = swap(f, '#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=waterColor(air(gl_FragColor.rgb,vW),vW);');
    sh.fragmentShader = f;
    sh.vertexShader = a;
  };
  mat.customProgramCacheKey = () => 'ocean-' + title;
  return mat;
}
export const profileJS = (x, z) => {   // the same as prof in GLSL, for the fish and the particles
  const t = U.uT.value,
    s = (a, b, y) => {
      y = Math.min(1, Math.max(0, (y - a) / (b - a)));
      return y * y * (3 - 2 * y);
    },
    d = x - U.uF.value - .8 * Math.sin(z * .33 + 1) * s(-22, -4, z) - .22 * Math.sin(z * 1.5 + t * 1.7) * s(-9, 1, z),
    w = U.uW.value,
    arrive = s(0, .16, w),
    k = s(.68, .94, w);
  return -2.4 + 1.75 * arrive * s(-.4, 1.2, d) + (4.9 * arrive * (1 - k) + 10.5 * k) * s(1.1, 9.6, d);
};
