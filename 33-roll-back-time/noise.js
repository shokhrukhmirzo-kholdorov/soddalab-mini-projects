// Noise is read from a ready-made volume texture: the shader is much shorter and the page opens fast
import * as THREE from 'three';

const N = 64, fr = (x) => x - Math.floor(x);
function node(x, y, z) {
  let a = fr(x * .1031), b = fr(y * .1031), c = fr(z * .1031); const d = a * (c + 31.32) + b * (b + 31.32) + c * (a + 31.32);
  a += d; b += d; c += d; return fr((a + b) * c);
}
export const UN = { value: null };
export function buildNoise() {
  const m = new Uint8Array(N ** 3), i = (k) => k < N / 2 ? k : k - N;   // continuous for negative positions too
  for (let z = 0, k = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m[k++] = node(i(x), i(y), i(z)) * 255;
  const t = new THREE.Data3DTexture(m, N, N, N); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; UN.value = t;
}
export const NOISE = `uniform highp sampler3D uN;
  float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uN,(i+f+.5)/${N}.,0.).r; }
  float fb3(vec3 p){ float s=.5*n3(p); p=p*2.03+7.1; s+=.25*n3(p); p=p*2.03+7.1; s+=.125*n3(p); p=p*2.03+7.1; return s+.0625*n3(p); }`;
