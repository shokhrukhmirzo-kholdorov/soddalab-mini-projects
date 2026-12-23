// The old tree beside the house: twisted trunk, spread branches, flat layers of the crown
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { M, KIND, markOut } from './materials.js';
import { V3, surface, headed } from './size.js';
import { TREE } from './planet.js';
import { leafTuft } from './plant.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function branch(pt, r0, r1, seg = 22, q = 9) {
  const C = new THREE.CatmullRomCurve3(pt), F = C.computeFrenetFrames(seg), P = [], U = [], ix = [], p = V3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, r = lerp(r0, r1, Math.pow(t, .75)) * (i === 0 ? 1.12 : 1); C.getPointAt(t, p);
    for (let j = 0; j <= q; j++) { const a = j / q * 6.2832, k = r * (1 + .16 * Math.sin(a * 3 + t * 9) + .07 * Math.sin(a * 5 - t * 21)); P.push(p.x + (F.normals[i].x * Math.cos(a) + F.binormals[i].x * Math.sin(a)) * k, p.y + (F.normals[i].y * Math.cos(a) + F.binormals[i].y * Math.sin(a)) * k, p.z + (F.normals[i].z * Math.cos(a) + F.binormals[i].z * Math.sin(a)) * k); U.push(j / q, t); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, b = a + q + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const LAYER = 1.14;
// layers of the crown: center and radii relative to the base of the trunk
const CROWN = [[-.44, 1.93, .04, .34, .17, .3], [-.18, 2.22, -.1, .38, .19, .34], [.2, 2.36, .06, .4, .2, .36], [.55, 2.14, -.06, .36, .18, .34], [.86, 1.86, .1, .33, .16, .3], [.12, 2.02, .4, .36, .17, .28], [-.2, 1.8, .36, .27, .13, .23], [.5, 1.84, .42, .3, .15, .26], [.18, 1.98, -.42, .36, .17, .3], [.66, 1.7, -.36, .28, .14, .26], [.98, 1.56, -.12, .23, .11, .21]];

export function buildTree({ lite }) {
  const G = new THREE.Group(), r = mulberry32(77), base = surface(headed(...TREE)); G.position.copy(base); G.scale.setScalar(LAYER);
  const T = [], add = (n, a, b, s, q) => T.push(branch(n, a, b, s, q)), B = V3(.02, 1.0, .02), C = V3(-.1, 1.28, -.02), D = V3(.3, 1.3, .03);
  add([V3(.05, -.2, 0), V3(.02, .12, .02), V3(-.1, .42, .05), V3(.06, .74, -.02), B], .19, .105, 40, 13);
  add([B, V3(-.05, 1.15, 0), C, V3(-.2, 1.55, .02)], .095, .06); add([B, V3(.14, 1.16, .03), D, V3(.46, 1.5, .02)], .09, .055);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .3; add([V3(.03, .16, .01), V3(Math.cos(a) * .17, .02, Math.sin(a) * .17), V3(Math.cos(a) * .36, -.1, Math.sin(a) * .36)], .085, .02, 10, 7); }
  const crowns = [];
  for (const [x, y, z, a, b, c] of CROWN) {
    const head = x < 0 ? V3(-.2, 1.55, .02) : x > .4 ? V3(.46, 1.5, .02) : (z > 0 ? C.clone() : D.clone()), detail = V3(x, y - b * .35, z), o = head.clone().lerp(detail, .5); o.y -= .05; o.x += (r() - .5) * .08; add([head, o, detail], .05, .014, 14, 7);
    for (let k = 0; k < 5; k++) { const t = r() * 6.28; add([o.clone().lerp(detail, .55), detail.clone().add(V3(Math.cos(t) * a * .4, 0, Math.sin(t) * c * .4)), detail.clone().add(V3(Math.cos(t) * a * .8, b * .3, Math.sin(t) * c * .8))], .015, .005, 6, 5); }
    crowns.push({ m: V3(x, y, z).multiplyScalar(LAYER).add(base), r: V3(a, b, c).multiplyScalar(.98 * LAYER) });
  }
  const body = new THREE.Mesh(markOut(mergeGeometries(T), 0x6b5138, { t: KIND.barkSkin, r: .95 }), M.base); body.castShadow = body.receiveShadow = true; G.add(body);

  const L = [], n = V3(), item = lite ? 210 : 470;
  for (const [x, y, z, a, b, c] of CROWN) for (let i = 0; i < Math.round(item * a / .34); i++) {
    n.set(r() - .5, r() * 1.25 - .42, r() - .5).normalize(); const k = Math.pow(r(), .33) * (.86 + .2 * Math.sin(n.x * 7 + n.z * 5)); L.push([x + n.x * a * k, y + n.y * b * k, z + n.z * c * k, n.x * .8, n.y + .55, n.z * .8, k]);
  }
  const I = new THREE.InstancedMesh(leafTuft(5, 10), M.leaf, L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), s = V3(), p = V3(), UP = V3(0, 1, 0), color = new THREE.Color();
  L.forEach((l, i) => { q.setFromUnitVectors(UP, n.set(l[3], l[4], l[5]).normalize()).multiply(qa.setFromAxisAngle(UP, r() * 6.28)); const o = .062 + r() * .036; I.setMatrixAt(i, m.compose(p.set(l[0], l[1], l[2]), q, s.setScalar(o))); I.setColorAt(i, color.setHSL(.225 + r() * .045, .58, (.09 + .15 * Math.pow(l[6], 2)) * (.8 + r() * .5) * (l[4] > .3 ? 1.1 : .62))); });
  I.castShadow = I.receiveShadow = true; I.frustumCulled = false; G.add(I); return { group: G, crowns };
}
