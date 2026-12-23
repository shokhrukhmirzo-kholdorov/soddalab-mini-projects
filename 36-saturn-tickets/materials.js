// One shared material: velvet, gold, lacquer, stone, metal. They differ only in uniforms, so there is one shader.
import * as THREE from 'three';
import { swap } from '../shared/utils.js';
import { NOISE, uNz } from './noise.js';

export const TYPE = { velvet: 0, gold: 1, lacquer: 2, stone: 3, metal: 4 };
// shared uniforms: clock, portal in the screen (half width, half height, center y, plane z), haze of the planet
export const U = {
  uClock: { value: 0 }, uPortal: { value: new THREE.Vector4(5.2, 2.5, 4.6, -20) }, uHaze: { value: 0 }, uStarN: { value: 1 },
  uSky: { value: null }, uSaturnT: { value: null }, uRing: { value: null }, uS: { value: new THREE.Vector4(0, 0, -10, 1) }, uN: { value: new THREE.Vector3(-.34, .9, .19).normalize() },
  uL: { value: new THREE.Vector3(-.8, .38, .36).normalize() }, uPx: { value: .002 }, uNz,
};
export const PORTAL = /* glsl */`
uniform vec4 uPortal; uniform float uHaze;
bool inPortal(vec3 w){ float zp=uPortal.w; if(cameraPosition.z<zp) return true; float dz=w.z-cameraPosition.z; if(dz>-.001) return false; float k=(zp-cameraPosition.z)/dz; if(k>1.) return false;
  vec2 p=mix(cameraPosition.xy,w.xy,k)-vec2(0.,uPortal.z); return abs(p.x)<uPortal.x&&abs(p.y)<uPortal.y; }
vec3 mistColor(vec3 d){ return mix(vec3(.46,.35,.19),vec3(.06,.13,.095),smoothstep(-.02,.34,d.y))*(.62+.5*smoothstep(.5,-.4,d.x)); }`;

export function base(type, color, { r = .5, metal = 0, ray = 0x000000, portal = 0, scaling = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: metal, emissive: ray });
  const u = { uType: { value: TYPE[type] }, uPlanet: { value: portal }, uM: { value: scaling } }; m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uClock: U.uClock, uPortal: U.uPortal, uHaze: U.uHaze, uNz });
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = swap(v, '#include <common>', '#include <common>\nattribute vec3 aCase; varying vec3 vP,vW,vCase; varying vec2 vQ; varying vec3 vNo;');
    v = swap(v, '#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vQ=uv; vNo=normal; vCase=aCase;');
    v = swap(v, '#include <project_vertex>', `#include <project_vertex>
      { vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w;
      #endif
      vW=(modelMatrix*w).xyz; }`);
    f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vP,vW,vCase,vNo; varying vec2 vQ; uniform int uType; uniform float uPlanet,uClock,uM;\n${NOISE}\n${PORTAL}
      vec3 bumpNormal(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }
      vec3 slBump3(vec3 N, vec3 vp, vec3 h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*((h.y-h.x)*r1+(h.z-h.x)*r2); return normalize(abs(d)*N-g); }
      // height of the stone; q: layers for the color. Read at three points, so no 2x2 pixel stairs appear
      float stoneH(vec3 p, float fine, out vec4 q){ float a=fb3(p*.8), b=fb3(p*3.1+a*2.), k=crack(p*vec3(.9,.55,.9)+b*.7), st=n3(vec3(a*3.,p.y*2.6+b*1.4,1.)); q=vec4(a,b,k,st); return (b*.55+st*.2-(1.-smoothstep(0.,.12,k))*.22+n3(p*13.)*.09*fine)*.44; }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      float slH=0., slR=1.; vec3 slU=vec3(0.); vec3 qRay=vec3(0.);
      if(uPlanet>.5 && !inPortal(vW)) discard;
      { vec3 nn=normalize(vNormal); float ndv=abs(dot(nn,normalize(vViewPosition)));
      if(uType==0){            // velvet: direction of the nap, bright sheen at the edge, darker seam grooves
        float q=fb3(vP*vec3(7.,4.,7.)+vW*.6), t=mix(.5,n3(vP*vec3(300.,190.,300.)),smoothstep(.007,.002,length(fwidth(vP))));
        float ch=abs(fract(vQ.x)-.5)*2., groove=smoothstep(.80,1.,ch);
        diffuseColor.rgb*=(.46+.62*q)*(.82+.36*t)*mix(1.,.30,groove)*mix(.30,1.,vQ.y);
        diffuseColor.rgb*=1.-.55*vCase.y; float sheen=pow(1.-ndv,2.4);
        diffuseColor.rgb+=vec3(.27,.010,.018)*sheen*(.55+.6*q)*mix(.35,1.,vQ.y)*(1.-.6*vCase.y);
        qRay=vec3(.30,.035,.008)*vCase.x*(.12+sheen*.9); slH=t*.0012+q*.004;
      } else if(uType==1){     // gold plating
        float a=fb3(vP*14.), b=n3(vP*90.); diffuseColor.rgb*=mix(.62,1.1,smoothstep(.2,.62,a)); slR=mix(1.6,.85,smoothstep(.25,.6,a)); slH=b*.0006;
        diffuseColor.rgb*=1.-.45*vCase.y; qRay=vec3(1.7,.72,.15)*vCase.x*(.80+.20*sin(uClock*2.6))*(.22+.95*pow(clamp(1.-ndv*.75,0.,1.),1.6));
      } else if(uType==2){     // dark lacquer
        float a=fb3(vP*vec3(5.,40.,5.)); diffuseColor.rgb*=.7+.6*a; slR=.85+.4*a; qRay=vec3(.03,.012,.003)*vCase.x;
      } else if(uType==3){     // stone: layers, cracks, dust
        vec3 p=vW*uM, px=dFdx(vW)*uM, py=dFdy(vW)*uM; vec4 z,z2; float my=1.-smoothstep(.02,.09,length(px)+length(py)); slU.x=stoneH(p,my,z); slU.y=stoneH(p+px,my,z2); slU.z=stoneH(p+py,my,z2); slU/=uM; float a=z.x, b=z.y, k=z.z, st=z.w, yu=smoothstep(.35,.9,normalize(vNo).y);
        diffuseColor.rgb*=mix(.35,1.35,b)*mix(.55,1.,smoothstep(.0,.10,k))*(.78+.36*st); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.32,1.16,.92)+.010,yu*a*1.1);
        slR=1.05-.35*b;
      } else {                // old metal: dirt, scratches
        float a=fb3(vP*3.4), b=n3(vP*46.), c=n3(vec3(vP.x*190.,vP.y*9.,vP.z*9.)); diffuseColor.rgb*=mix(.45,1.18,smoothstep(.22,.66,a))*(.86+.24*c);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,.92,.55),smoothstep(.5,.75,fb3(vP*2.1+4.))*.45); slR=mix(1.6,.70,smoothstep(.25,.62,a))+.2*c; slH=a*.0022;
      } }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*slR,.06,1.);');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=uType==3?slBump3(normal,-vViewPosition,slU):bumpNormal(normal,-vViewPosition,slH);');
    f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=qRay;');
    f = swap(f, '#include <opaque_fragment>', `#include <opaque_fragment>
      if(uPlanet>.5){ vec3 d=vW-cameraPosition; float l=length(d); d/=l; float low=exp(-max(0.,vW.y+6.)*.22), h=1.-exp(-l*(.0030+.0052*low)); gl_FragColor.rgb=mix(gl_FragColor.rgb,mistColor(d)*.9,clamp(h,0.,.97)); }`);
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'saturn-base';
  return m;
}
// evenly glowing (frame, lamp): one simple shader
export const radiant = (r, g, b, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), ...o });

export function seed(n) { let a = n; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
