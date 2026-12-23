// Fast noise: a 32x32x32 random texture instead of arithmetic. The functions have the same names as in NOISE (n3, fb3, h13, h12, crack)
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';

const N = 32, r = mulberry32(63), D = new Float32Array(N ** 3 * 4);
for (let i = 0; i < D.length; i++) D[i] = r();
const H = new Uint16Array(D.length); for (let i = 0; i < D.length; i++) H[i] = THREE.DataUtils.toHalfFloat(D[i]);
const t = new THREE.Data3DTexture(H, N, N, N);
Object.assign(t, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true });
export const shU = { tSh: { value: t } };

export const SH = /* glsl */`
uniform highp sampler3D tSh;
vec4 nearest(vec3 i){ return textureLod(tSh,(i+.5)/32.,0.); }
float h13(vec3 p){ return nearest(floor(p)).g; }
float h12(vec2 p){ return nearest(vec3(floor(p),floor(p.x/32.)*3.+floor(p.y/32.)*7.)).b; }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(tSh,(i+f+.5)/32.,0.).r; }
float fb3(vec3 p){ return .5*n3(p)+.25*n3(p*2.03+7.1)+.125*n3(p*4.12+21.5)+.0625*n3(p*8.37+50.7); }
float crack(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec3 g=vec3(x,y,0.); float d=length((g+nearest(i+g).gba-f)*vec3(1.,1.,.35)); b=min(b,max(a,d)); a=min(a,d); }
  return b-a; }`;
