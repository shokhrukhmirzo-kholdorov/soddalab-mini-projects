// One shader for everything: all solid objects use this program and differ only in uniforms and vertex colors
import * as THREE from 'three';
import { swap } from '../shared/utils.js';

export const KIND = { plain: 0, shell: 1, cream: 2, paper: 3, satin: 4, fruit: 5, stream: 6, walnut: 7, cocoa: 8, ground: 9, chocolate: 10, gold: 11 };
export const CLOCK = { value: 0 };

// Three noises serve every kind: the kind only picks their scale, so the shader stays short and compiles fast
const PATTERN = /* glsl */`
float slH=0., slR=1.; vec3 P=vP, slG=vec3(0.), s1=vec3(5.), s2=vec3(11.), s3=vec3(1.), q1=P, q2=P, q3=P; float et=smoothstep(.25,.6,vQ.y);
if(uKind==1){ float e=step(.4,vQ.y); s1=vec3(11.); s2=vec3(mix(27.,42.,e)); s3=vec3(mix(52.,84.,e)); }
else if(uKind==2){ s1=vec3(12.); s2=vec3(17.); }
else if(uKind==3){ s2=vec3(90.); }
else if(uKind==4){ float u=vQ.x*uUz; q1=q2=q3=vec3(vQ.y,u,1.); s1=vec3(2.6,1.1,1.); s2=vec3(5.,2.1,4.); s3=vec3(260.,3.,1.); }
else if(uKind==5){ s1=vec3(16.); s2=vec3(34.); }
else if(uKind==6){ q1=vec3(vQ.y,vQ.x-uWhite*.25,1.); q2=vec3(vQ.y,vQ.x-uWhite*.233,2.); s1=vec3(6.,4.,1.); s2=vec3(15.,6.,1.); }
else if(uKind==7){ s1=vec3(13.,42.,42.); s2=vec3(20.); }
else if(uKind==8){ s1=vec3(7.,26.,26.); s2=vec3(14.,52.,52.); }
else if(uKind==9){ s1=vec3(.5,1.,.9); s2=vec3(2.); }
else if(uKind==10){ q1=vec3(vQ.y,vQ.x-uWhite*.25,1.); q2=vec3(vQ.y,vQ.x-uWhite*.19,2.); s1=vec3(9.,4.,1.); s2=vec3(34.,7.,1.); }
vec4 A=noise(q1*s1+uSeed), B=noise(q2*s2+uSeed*.7), C=noise(q3*s3+3.);
if(uKind==1){                                   // macaron shell: soft, finely porous, with a crumbly foot
  float pore=smoothstep(.6,.85,C.x); slG=mix(A.yzw*s1*.010+B.yzw*s2*.0048-C.yzw*s3*.0022*smoothstep(.5,.7,C.x),B.yzw*s2*.022+C.yzw*s3*.012,et);
  diffuseColor.rgb*=mix(.9+.2*A.x-.12*pore,.74+.34*B.x+.3*C.x,et);
  float ch=A.x*.72+B.x*.38+length(P.xz)*.36, k=uEri*1.55, qi=step(uEri,.999); if(ch>k) discard;
  float qir=(1.-smoothstep(0.,.13,k-ch))*qi; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.68,.5),qir*.75); slG+=B.yzw*s2*.02*qir;
}else if(uKind==2){                             // piped cream: a slanted swirl that fills up as it turns
  float b=fract(atan(P.z,P.x)/6.28318+.5+P.y*.6); if(b>uEri*1.02) discard; diffuseColor.rgb*=.94+.12*A.x; slR=.92+.2*B.x;
}else if(uKind==3){ diffuseColor.rgb*=.9+.12*A.x+.11*B.x; slR=.95+.1*B.x;       // paper with a cloth texture
}else if(uKind==4){                             // satin ribbon with a gold thread along the edge
  float q=A.x*.7+B.x*.3; slH=q*.035; diffuseColor.rgb*=.86+.22*q+.05*C.x; slR=.9+.2*q+.12*C.x;
  float c=min(vQ.y,1.-vQ.y), w=fwidth(vQ.y), o=1.-smoothstep(.026-w*.5,.036+w,c); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.55,.2),o); uMetal=o*.85; slR=mix(slR,.75,o);
}else if(uKind==5){ float g=A.x*.65+B.x*.35; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.32,.36),smoothstep(.45,.8,g)*.35*vColor.r); slG=A.yzw*s1*.003; slR=.8+.7*g;   // raspberry
}else if(uKind==6){ float s=A.x*.72+B.x*.28; slH=s*.045; diffuseColor.rgb*=.84+.26*s; slR=.85+.3*s;   // stream of cream
}else if(uKind==7){ float s=A.x; slG=A.yzw*s1*.005; diffuseColor.rgb*=.7+.5*s; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.68,.62),smoothstep(.55,.85,B.x)*.55); slR=.85+.3*s;   // nut
}else if(uKind==8){ float s=A.x*.65+B.x*.35; slG=A.yzw*s1*.014+B.yzw*s2*.004; diffuseColor.rgb*=.42+1.1*s; slR=.7+.6*s;   // cocoa
}else if(uKind==9){ float w=sin(P.x*1.3+P.z*2.1+3.*A.x)*.5+.5; diffuseColor.rgb*=.92+.22*pow(w,5.); slR=.8+.35*B.x;   // floor: soft lanes of light
}else if(uKind==10){ slH=A.x*.03+B.x*.0012; diffuseColor.rgb*=.85+.3*A.x; slR=.9+.3*B.x;   // liquid chocolate
}else if(uKind==0){ float g=A.x*.65+B.x*.35; diffuseColor.rgb*=.82+.36*g; slR=.85+.3*g; }
`;

export function mat(kind, { color = 0xffffff, r = .6, metal = 0, round = 0, two = false, seed = 0, uz = 1, grown = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: metal, vertexColors: true, side: two ? THREE.DoubleSide : THREE.FrontSide });
  const u = m.u = { uKind: { value: kind }, uEri: { value: 1 }, uHead: { value: 9 }, uTail: { value: -9 }, uSoft: { value: round }, uWhite: { value: 0 }, uSeed: { value: seed }, uUz: { value: uz }, uLayer: { value: 1 }, uWave: { value: grown }, uClock: CLOCK };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = swap(v, '#include <common>', `#include <common>
      attribute vec3 center; uniform float uHead,uTail,uWave,uClock,uLayer; varying vec3 vP; varying vec2 vQ;`);
    v = swap(v, '#include <begin_vertex>', `#include <begin_vertex>
      vP=position; vQ=uv;
      float cone=smoothstep(0.,.14,uHead-uv.x)*smoothstep(0.,.14,uv.x-uTail); transformed=mix(center,transformed,sqrt(cone))*uLayer;
      transformed+=uWave*vec3(sin(uv.x*9.+uClock*1.75),sin(uv.x*11.-uClock*1.25),sin(uv.x*7.+uClock));`);
    f = swap(f, '#include <common>', `#include <common>
      uniform int uKind; uniform float uEri,uSoft,uWhite,uSeed,uUz; varying vec3 vP; varying vec2 vQ; float uMetal=0.;
      float hash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      // the value (x) together with its gradient (yzw)
      vec4 noise(vec3 p){ vec3 i=floor(p),w=fract(p),u=w*w*(3.-2.*w),d=6.*w*(1.-w); vec2 o=vec2(0.,1.);
       float a=hash(i),b=hash(i+o.yxx),c=hash(i+o.xyx),e=hash(i+o.yyx),f=hash(i+o.xxy),g=hash(i+o.yxy),h=hash(i+o.xyy),k=hash(i+o.yyy);
       float k1=b-a,k2=c-a,k3=f-a,k4=a-b-c+e,k5=a-c-f+h,k6=a-b-f+g,k7=-a+b+c-e+f-g-h+k;
       return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z, d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
      vec3 bumpNormal(vec3 N,vec3 vp,float h,vec3 g0){ vec3 dx=dFdx(vp),dy=dFdy(vp); vec3 r1=cross(dy,N),r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*((dFdx(h)+dot(g0,dFdx(vP)))*r1+(dFdy(h)+dot(g0,dFdy(vP)))*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\n${PATTERN}`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*slR,.08,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=max(metalnessFactor,uMetal);');
    // relief fades out where it gets smaller than a pixel at thin tips, so edges are not jagged
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uKind==4||uKind==6||uKind==10) slH*=1.-smoothstep(.1,.4,fwidth(vQ.y)*(uKind==10?14.:8.));\nnormal=bumpNormal(normal,-vViewPosition,slH,slG);\nvec3 sdN=fwidth(normal); roughnessFactor=min(1.,sqrt(roughnessFactor*roughnessFactor+min(.3,dot(sdN,sdN)*.7)));');
    f = swap(f, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float qr=1.-abs(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=diffuseColor.rgb*uSoft*(.35+1.1*qr*qr); }`);
    // a very bright point would turn an edge into a staircase: the light is capped
    f = swap(f, '#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,vec3(2.2));\n#include <opaque_fragment>');
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'macaron';
  return m;
}
