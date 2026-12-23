// The railway line: edge of the cliff s=0, 100 MB s=44, station door s=53. x forward, y up, z towards the viewer
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';

export const CHUNK_MB = 4, CHUNKS = 25, FILE_MB = CHUNK_MB * CHUNKS;   // MB
export const UNIT = .44, PACE = CHUNK_MB * UNIT, END = FILE_MB * UNIT;   // length of 1 MB, length of one chunk
export const ISLAND = 48, DOOR = 53.4, STATION = 51.2;   // edge of the island, door of the depot, the place where the train stops

export const SUN = new THREE.Vector3(.49, .47, .74).normalize();
const S0 = -16, S1 = 68, D = .1, N = Math.round((S1 - S0) / D) + 1;
export const angle = (s) => lerp(-.5, 1.06, ease(-3, 19, s));
const height = (s) => 4.4 * ease(0, END, s);
const P = new Float64Array(N * 3), n0 = Math.round(-S0 / D);
for (let i = n0 + 1; i < N; i++) { const a = angle(S0 + (i - .5) * D);
  P[i * 3] = P[i * 3 - 3] + Math.cos(a) * D;
  P[i * 3 + 2] = P[i * 3 - 1] - Math.sin(a) * D; }
for (let i = n0 - 1; i >= 0; i--) { const a = angle(S0 + (i + .5) * D);
  P[i * 3] = P[i * 3 + 3] - Math.cos(a) * D;
  P[i * 3 + 2] = P[i * 3 + 5] + Math.sin(a) * D; }
for (let i = 0; i < N; i++) P[i * 3 + 1] = height(S0 + i * D);

export function point(s, o) {
  const q = Math.min(N - 1.001, Math.max(0, (s - S0) / D)), i = Math.floor(q), f = q - i, a = i * 3;
  return o.set(P[a] + (P[a + 3] - P[a]) * f, P[a + 1] + (P[a + 4] - P[a + 1]) * f, P[a + 2] + (P[a + 5] - P[a + 2]) * f);
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// a straight axis from a to b: a piece of track, or a wagon on its two wheels
export function axisMatrix(a, b, m, mid = false) {
  point(a, A); point(b, B); X.subVectors(B, A).normalize(); Z.crossVectors(X, UP).normalize(); Y.crossVectors(Z, X); m.makeBasis(X, Y, Z);
  if (mid) A.add(B).multiplyScalar(.5); return m.setPosition(A);
}
// a point relative to the track: s along it, y up (from the track), z to the side
export function trackPoint(s, y, z, o) { point(s, o); const a = angle(s); o.x += Math.sin(a) * z; o.z += Math.cos(a) * z; o.y += y; return o; }
