// The noise is read from a small 3D texture: the shader compiles several times faster than with computed noise
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';

const N = 32, d = new Uint8Array(N ** 3 * 4), r = mulberry32(4082); for (let i = 0; i < d.length; i++) d[i] = Math.floor(r() * 256);
const tex = new THREE.Data3DTexture(d, N, N, N); tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
export const uNz = { value: tex };
export const NOISE = /* glsl */`
uniform highp sampler3D uNz;
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uNz,(i+f+.5)/32.,0.).r; }
float fb3(vec3 p){ return .5*n3(p)+.25*n3(p*2.03+7.1)+.125*n3(p*4.12+21.5)+.0625*n3(p*8.37+50.7); }
float crack(vec3 p){ vec3 i=floor(p),f=p-i; float a=9.,b=9.; ivec3 I=ivec3(i);
  for(int k=0;k<27;k++){ ivec3 g=ivec3(k%3,(k/3)%3,k/9)-1; vec3 o=texelFetch(uNz,(I+g)&31,0).gba; float d=length(vec3(g)+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }`;
