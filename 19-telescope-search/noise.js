// A version of the shared noise functions that compiles fast. With a constant number of octaves
// the shader compiler unrolls the whole loop and the page opens slowly; when the number depends on an input, the loop stays a loop.
import { NOISE as ORIGINAL, pattern as patternOriginal } from '../shared/utils.js';

export const octaves = (n) => `int octaves=${n}+int(step(1e8,abs(p.x)));`;
const OLD = 'float fb3(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++)';
const LOOPED = `float fb3(vec3 p){ ${octaves(4)} float a=.5,s=0.; for(int i=0;i<octaves;i++)`;
export const NOISE = ORIGINAL.replace(OLD, LOOPED);

export function fastNoise(mat) {
  const original = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { original(sh, r); sh.fragmentShader = sh.fragmentShader.replace(OLD, LOOPED); };
  return mat;
}
export const pattern = (...a) => fastNoise(patternOriginal(...a));
