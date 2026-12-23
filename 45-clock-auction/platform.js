// The platform of the lot: a velvet cover, a table with a brass border, a rising column and a fixed base
import * as THREE from 'three';
import { Assemble, KIND, slab, lathe, place } from './geo.js';
import { GOLDEN, BRASS } from './gears.js';

export const OIL = 0x3a0f0a, OIL2 = 0x240a06, VELVET = 0x3d0712, D2 = Math.PI * 2;
function velvet() {   // a cloth, flat on top, falling in folds from the edge
  const NA = 330, S = [], R = 1.30;
  for (let i = 0; i <= 8; i++) S.push([R * i / 8, 0, 0]);
  for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; S.push([R + .07 * Math.sin(a), -.07 * (1 - Math.cos(a)), .12 * i / 6]); }
  for (let i = 1; i <= 9; i++) S.push([R + .07 + .045 * i / 9, -.07 - .40 * i / 9, .12 + .88 * (i / 9) ** .8]);
  const p = [], ix = [], fold = (a) => .5 * Math.sin(a * 34 + 1.7 * Math.sin(a * 5)) + .3 * Math.sin(a * 53 + 2 * Math.sin(a * 3 + 1)) + .2 * Math.sin(a * 21 + .6);
  for (const [r, y, k] of S) for (let j = 0; j < NA; j++) { const a = j / NA * D2, q = r + (.10 * k) * (fold(a) - .45); p.push(q * Math.sin(a), y + .008 * k * fold(a + .4), q * Math.cos(a)); }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA, c = a + NA, d = b + NA; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
export function buildPlatform(mat) {
  const G = new THREE.Group(), over = new Assemble(), tag = new Assemble();
  over.add(velvet(), VELVET, KIND.velvet);
  over.add(new THREE.TorusGeometry(1.462, .024, 10, 160), 0xd9a24a, KIND.rope, place(0, -.462, 0, Math.PI / 2));
  // upper table: brass border and wood
  over.add(lathe([[1.52, -.50], [1.50, -.485], [0, -.485]], 120), OIL, KIND.wood);
  over.add(lathe([[1.40, -.80], [1.66, -.77], [1.70, -.74], [1.70, -.715], [1.66, -.70], [1.68, -.66], [1.76, -.62], [1.79, -.585], [1.79, -.555], [1.76, -.525], [1.70, -.515], [1.66, -.53], [1.60, -.50], [1.52, -.485], [1.48, -.49]], 128), GOLDEN, KIND.brass);
  // fluted column
  const chute = []; for (let i = 0; i < 40; i++) { const a = i / 40 * D2; for (let b = 0; b < 9; b++) { const c = a + b / 9 * D2 / 40, r = 1.27 + .05 * Math.abs(Math.sin(b / 9 * Math.PI)) ** .7; chute.push([r * Math.cos(c), r * Math.sin(c)]); } }
  over.add(slab(chute, [], 1.7, 0), BRASS, KIND.brass, place(0, -1.62, 0, Math.PI / 2));
  // fixed base
  tag.add(lathe([[1.62, -3.4], [1.62, -1.18], [1.66, -1.16], [1.66, -1.10], [1.62, -1.08], [1.62, -.98]], 96), OIL, KIND.wood);
  tag.add(lathe([[1.62, -.99], [1.70, -.975], [1.73, -.94], [1.73, -.905], [1.70, -.87], [1.64, -.86], [1.62, -.84], [1.36, -.835], [1.34, -.85], [1.34, -1.0]], 128), GOLDEN, KIND.brass);
  tag.add(lathe([[1.625, -1.30], [1.665, -1.285], [1.665, -1.24], [1.625, -1.225]], 96), BRASS, KIND.brass);
  for (let i = 0; i < 18; i++) { const a = (i + .5) / 18 * D2; tag.add(lathe([[.055, -1.9], [.055, -1.36], [.075, -1.34], [.075, -1.31], [.05, -1.29], [.03, -1.25], [0, -1.24]], 14), GOLDEN, KIND.brass, place(1.66 * Math.sin(a), 0, 1.66 * Math.cos(a))); }
  const u = new THREE.Mesh(over.ready(), mat), t = new THREE.Mesh(tag.ready(), mat);
  for (const o of [u, t]) o.castShadow = o.receiveShadow = true;
  const K = new THREE.Group(); K.add(u); G.add(K, t);
  return { G, lift: K };
}
