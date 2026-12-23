// Noise comes from a table of random numbers: the shader compiles and runs much faster than with computed noise
import * as THREE from 'three';
import { mulberry32, NOISE, swap } from '../shared/utils.js';

// every texel keeps the values of four neighbor cells: (0,0) (1,0) (0,1) (1,1)
const T = 256, r = mulberry32(2024), A = Float32Array.from({ length: T * T }, () => r()), D = new Uint8Array(T * T * 4);
for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => { D[(y * T + x) * 4 + k] = A[((y + b) % T) * T + (x + a) % T] * 255; });
const noiseTable = new THREE.DataTexture(D, T, T); noiseTable.needsUpdate = true;
export const uNoise = { value: noiseTable };
export const TABLE_NOISE = /* glsl */`
uniform sampler2D uNoise;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 slot(ivec3 i){ return texelFetch(uNoise,(i.xy+ivec2(37,17)*i.z)&255,0); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); ivec3 q=ivec3(i); vec4 a=mix(slot(q),slot(q+ivec3(0,0,1)),f.z); a.xy=mix(a.xz,a.yw,f.x); return mix(a.x,a.y,f.y); }
float fb3(vec3 p){ return .5*n3(p)+.25*n3(p*2.03+7.1)+.125*n3(p*4.1209+21.513)+.0625*n3(p*8.365427+50.77139); }
`;
export const useTableNoise = (sh) => { sh.uniforms.uNoise = uNoise; sh.fragmentShader = swap(sh.fragmentShader, NOISE, TABLE_NOISE); };
