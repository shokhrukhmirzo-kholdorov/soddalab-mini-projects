// One single material: the city, the box, the thread, the van and the things on the table share one shader. Folding happens here as well (the same for the shadow).
import * as THREE from 'three';
import { NOISE, swap } from '../shared/utils.js';
import { PATTERN, CODE } from './glsl.js';

export const BENT = 1.518;                 // the corner of a completely folded wall (87 degrees)
export const LIMIT = 2.13;                  // half width of the board (z)
export const U = {
  uCity: { value: 1 }, uSpin: { value: new THREE.Vector4(1, 0, 1, 0) }, uIz: { value: 1 }, uIpH: { value: 1 },
};

// Pop-up: every building lies forward (+z) from the line at its base. The back one stands up first, the front one lies down first:
// the rays always stay apart, so buildings never pass through each other.
export function bending(z0, k) {
  const n = (z0 + LIMIT) / (2 * LIMIT), x = Math.min(1, Math.max(0, k * 1.55 - n * .55));
  return (1 - x * x * (3 - 2 * x)) * BENT;
}
const FOLD = /* glsl */`
float bend(float z0){ float x=clamp(uCity*1.55-(z0+${LIMIT})/${(2 * LIMIT).toFixed(3)}*.55,0.,1.); return (1.-x*x*(3.-2.*x))*${BENT}; }`;
const HEAD = `attribute vec3 aT; attribute vec2 aB; uniform float uCity;${FOLD}`;
const PLACE = `if(aT.y<50. && transformed.y>0.){ float f=bend(aT.y); transformed.x+=aB.x*sin(f); transformed.z+=aB.y*smoothstep(0.,.45,f)+transformed.y*sin(f); transformed.y*=cos(f); }`;

export function buildMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    let v = swap(sh.vertexShader, '#include <common>', `#include <common>\n${HEAD}\nvarying vec3 vP; varying vec2 vQ; varying vec3 vT;`);
    v = swap(v, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      if(aT.y<50. && position.y>0.){ float f=bend(aT.y), cf=max(cos(f),.05); objectNormal=normalize(vec3(objectNormal.x,(objectNormal.y-sin(f)*objectNormal.z)/cf,objectNormal.z)); }`);
    v = swap(v, '#include <begin_vertex>', `#include <begin_vertex>\nvP=position; vQ=uv; vT=aT;\n${PLACE}`);
    sh.vertexShader = v;
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>
      varying vec3 vP; varying vec2 vQ; varying vec3 vT; uniform vec4 uSpin; uniform float uIz,uIpH;\n${NOISE}\n${PATTERN}
      vec3 bumpNormal(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp), r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
        vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0., slR=1., slM=0.; vec3 slE=vec3(0.);\n{ ${CODE} }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*slR,.05,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=slM;');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat slK=length(dFdx(vViewPosition))/max(length(dFdx(vP)),1e-7); normal=bumpNormal(normal,-vViewPosition,slH*clamp(slK,0.,1.));');
    f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=slE;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'parcel-all';

  const shadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  shadow.onBeforeCompile = (sh) => {
    sh.uniforms.uCity = U.uCity;
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', `#include <common>\n${HEAD}`);
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n${PLACE}`);
  };
  shadow.customProgramCacheKey = () => 'parcel-shadow';
  return { mat: m, shadow };
}
