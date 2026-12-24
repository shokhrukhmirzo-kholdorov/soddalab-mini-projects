// Ornament geometry: a golden shard, a faceted star, a gift box, and the cap of a glass ball
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mulberry32 } from './utils.js';

// folded golden shard: a long rhombus of triangles along x with a ridge in the middle (length 1)
export function shardGeometry(seed, width = .13) {
  const r = mulberry32(seed), k = .1 + r() * .16, A = [-.5, 0, 0], B = [.5, 0, 0], U = [-k, width * (.9 + r() * .3), -.03], D = [k * .4, -width * (.75 + r() * .3), -.03], C = [-k * .3, .012, .085], K = [k * .2, 0, -.07], v = [];
  const tri = (a, b, c) => v.push(...a, ...b, ...c);
  tri(A, C, U); tri(C, B, U); tri(A, D, C); tri(D, B, C); tri(A, U, K); tri(U, B, K); tri(A, K, D); tri(K, B, D); return finish(v);
}
function finish(v) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); return g;
}
// five-pointed star, raised in the middle (radius 1)
export function starGeometry(inner = .46, thick = .24) {
  const v = [], p = (i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? inner : 1; return [Math.cos(a) * q, Math.sin(a) * q, 0]; };
  for (let i = 0; i < 10; i++) { v.push(...p(i), ...p(i + 1), 0, 0, thick); v.push(...p(i + 1), ...p(i), 0, 0, -thick); }
  return finish(v);
}
const plain = (g) => { const a = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(a.attributes)) if (!['position', 'normal', 'uv'].includes(k)) a.deleteAttribute(k); return a; };
export const boxGeometry = () => new RoundedBoxGeometry(1, .92, 1, 2, .045);
export function ribbonGeometry() {
  const q = [], add = (g) => q.push(plain(g));
  add(new THREE.BoxGeometry(.17, .945, 1.02)); add(new THREE.BoxGeometry(1.02, .945, .17));
  for (const s of [-1, 1]) {
    const h = new THREE.TorusGeometry(.17, .045, 6, 18); h.scale(1.25, .8, 1.5); h.rotateZ(s * .55); h.translate(s * .2, .6, 0); add(h);
    const k = new THREE.TorusGeometry(.13, .04, 6, 16); k.scale(1.2, .8, 1.5); k.rotateZ(s * .4); k.rotateY(Math.PI / 2); k.translate(0, .57, s * .17); add(k);
  }
  const m = new THREE.SphereGeometry(.09, 10, 8); m.translate(0, .55, 0); add(m); return mergeGeometries(q);
}
export function capGeometry() {
  const a = new THREE.CylinderGeometry(.2, .23, .2, 12), b = new THREE.TorusGeometry(.1, .025, 6, 14); a.translate(0, 1.04, 0); b.translate(0, 1.2, 0);
  return mergeGeometries([plain(a), plain(b)]);
}
