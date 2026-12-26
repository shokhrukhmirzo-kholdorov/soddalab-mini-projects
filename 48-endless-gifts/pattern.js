// Fast noise: it is read from a 3D texture, so the shaders compile several times faster
import * as THREE from 'three';
import { swap, mulberry32 } from './utils.js';

const N = 32, r = mulberry32(910), d = new Uint8Array(N * N * N); for (let i = 0; i < d.length; i++) d[i] = r() * 256;
const TX = new THREE.Data3DTexture(d, N, N, N);
TX.format = THREE.RedFormat; TX.minFilter = TX.magFilter = THREE.LinearFilter; TX.wrapS = TX.wrapT = TX.wrapR = THREE.RepeatWrapping; TX.unpackAlignment = 1; TX.needsUpdate = true;
export const uNoise = { value: TX };
export const NOISE = /* glsl */`
uniform highp sampler3D uNoise;
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(uNoise,(i+f+.5)/32.).r; }
float fb3(vec3 p){ return .5*n3(p)+.25*n3(p*2.03+7.1)+.125*n3(p*4.12+21.5)+.0625*n3(p*8.37+50.7); }`;

// Same arguments as pattern() in utils.js, and slE changes the glow
export function pattern(mat, name, code, { uniforms = {}, head = '' } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uNoise });
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;'), '#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vNo=normal; vQ=uv;');
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;\n${NOISE}\n${head}
      vec3 bumpN(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
        vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0., slR=1.; vec3 slE=vec3(1.);\n{ ${code} }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*slR,.05,1.);');
    f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=slE;');
    sh.fragmentShader = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(normal,-vViewPosition,slH);');
  };
  mat.customProgramCacheKey = () => name;
  return mat;
}
