// Grass, flowers and bushes: all of them are instances that grow from the surface of the planet
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { M, KIND, Builder, markOut } from './materials.js';
import { V3, surface, surfaceNormal, pole, noise } from './size.js';
import { head } from './planet.js';

const UP = V3(0, 1, 0);
// geometry from a list of triangles; normals point almost up, so the grass is lit softly
function rawGeometry(P, U, C, kind, r) {
  const g = new THREE.BufferGeometry(), n = P.length / 3, N = new Float32Array(n * 3), v = V3();
  for (let i = 0; i < n; i++) { v.set(P[i * 3] * 1.2, .1, P[i * 3 + 2] * 1.2).normalize().lerp(UP, .6).normalize(); N.set([v.x, v.y, v.z], i * 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return markOut(g, 0xffffff, { t: kind, r });
}
function soil(seed, quantity) {
  const r = mulberry32(seed), P = [], U = [];
  for (let i = 0; i < quantity; i++) {
    const a = r() * 6.28, q = r() * .55, x = Math.cos(a) * q, z = Math.sin(a) * q, h = .6 + r() * .55, b = r() * 6.28, bx = Math.cos(b) * .055, bz = Math.sin(b) * .055, e = .22 + r() * .35, dx = Math.cos(a + r() - .5) * e, dz = Math.sin(a + r() - .5) * e;
    const A = [x - bx, 0, z - bz], B = [x + bx, 0, z + bz], C = [x + dx * .35 - bx * .8, h * .58, z + dz * .35 - bz * .8], D = [x + dx * .35 + bx * .8, h * .58, z + dz * .35 + bz * .8], T = [x + dx, h, z + dz];
    P.push(...A, ...B, ...C, ...B, ...D, ...C, ...C, ...D, ...T); U.push(0, 0, 1, 0, 0, .58, 1, 0, 1, .58, 0, .58, 0, .58, 1, .58, .5, 1);
  }
  return rawGeometry(P, U, null, KIND.leaf, .95);
}
// tuft of leaves: for the crown of the tree and the bushes
export function leafTuft(seed = 3, quantity = 11) {
  const r = mulberry32(seed), P = [], U = [], v = V3(), a = V3(), b = V3(), o = V3();
  for (let i = 0; i < quantity; i++) {
    v.set(r() - .5, r() * .75, r() - .5).normalize(); a.set(r() - .5, r() - .5, r() - .5).cross(v).normalize(); b.crossVectors(v, a); o.set(r() - .5, r() * .6, r() - .5).multiplyScalar(.9);
    const n = (l, w, h) => [o.x + v.x * l + a.x * w + b.x * h, o.y + v.y * l + a.y * w + b.y * h, o.z + v.z * l + a.z * w + b.z * h], u = .45 + r() * .5;
    const A = n(0, 0, 0), B = n(.32, .17, .05), C = n(.32, -.17, .05), T = n(.72, 0, -.04); P.push(...A, ...B, ...T, ...A, ...T, ...C); U.push(0, u * .7, 1, u, .5, u + .15, 0, u * .7, .5, u + .15, 0, u);
  }
  return rawGeometry(P, U, null, KIND.leaf, .8);
}
function flowerGeo() {
  const P = [], U = [], C = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, b = a + .42, c = a - .42; P.push(0, 1, 0, Math.cos(c) * .42, 1.08, Math.sin(c) * .42, Math.cos(a) * .62, 1.02, Math.sin(a) * .62, 0, 1, 0, Math.cos(a) * .62, 1.02, Math.sin(a) * .62, Math.cos(b) * .42, 1.08, Math.sin(b) * .42); for (let k = 0; k < 6; k++) { U.push(.5, .92); C.push(1, 1, 1); } }
  for (let i = 0; i < 4; i++) { const a = i * 1.57, b = a + 1.57; P.push(0, 1.12, 0, Math.cos(a) * .16, 1.07, Math.sin(a) * .16, Math.cos(b) * .16, 1.07, Math.sin(b) * .16); for (let k = 0; k < 3; k++) { U.push(.5, .92); C.push(1.4, .75, .12); } }
  P.push(-.03, 0, 0, .03, 0, 0, 0, 1, 0); U.push(0, 0, 0, 0, 0, .4); for (let k = 0; k < 3; k++) C.push(.3, .5, .12); return rawGeometry(P, U, C, KIND.leaf, .8);
}

export function buildPlant({ Q, lite, cliffs }) {
  const G = new THREE.Group(), r = mulberry32(21), d = V3(), p = V3(), n = V3(), s = V3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), c = new THREE.Color();
  const duplicate = (geo, L, mat, shadow) => { const I = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((o, i) => { q.setFromUnitVectors(UP, o.n).multiply(qa.setFromAxisAngle(UP, o.b)); I.setMatrixAt(i, m.compose(o.p, q, s.set(o.o, o.o * (o.h ?? 1), o.o))); I.setColorAt(i, o.c); }); I.castShadow = shadow; I.receiveShadow = true; I.frustumCulled = false; G.add(I); return I; };
  const spotAt = (az, polar) => { pole(az, polar, d); surface(d, p); surfaceNormal(d, n); return { p: p.clone(), n: n.clone() }; };
  // grass: dense on the visible top and front
  const grass = [], total = lite ? 10500 : 24000;
  for (let i = 0; grass.length < total && i < total * 4; i++) {
    const y = 1 - r() * 1.32; const a = r() * 6.2832, k = Math.sqrt(Math.max(0, 1 - y * y)); d.set(Math.sin(a) * k, y, Math.cos(a) * k); if (y < .1 && r() > .2 + (y + .32) * 1.6) continue; if (d.z < -.35 && r() > .2) continue; surface(d, p); if (!head(p)) continue;
    const z = noise(d.x * 5 + 3, d.y * 5, d.z * 5 + 7), o = .05 + r() * .05 + z * .035; surfaceNormal(d, n); n.x += (r() - .5) * .5; n.z += (r() - .5) * .5; if (y < .2) n.y -= .25; n.normalize();
    grass.push({ p: p.clone(), n: n.clone(), b: r() * 6.28, o: o * (lite ? 1.45 : 1.08), h: (.85 + r() * .7) * (y < .25 ? 1.5 : 1), c: c.clone().setHSL(.235 + z * .05 - r() * .03, .62, .12 + z * .09 + r() * .06) });
  }
  duplicate(soil(4, 7), grass, M.leaf, false);
  // bushes: tufts of leaves beside the rocks and on the edge of the planet
  const bu = [], flower = [];
  const heap = (o, quantity, wide, tone) => { for (let i = 0; i < quantity; i++) { const t = r() * 6.28, k = Math.sqrt(r()) * wide, y = Math.sqrt(1 - (k / wide) ** 2) * wide * .7; const e = V3(Math.cos(t) * k, y * (.35 + r() * .7), Math.sin(t) * k), nn = e.clone().normalize(); e.applyQuaternion(q.setFromUnitVectors(UP, o.n)); nn.applyQuaternion(q); bu.push({ p: e.add(o.p), n: nn, b: r() * 6.28, o: .05 + r() * .045, c: c.clone().setHSL(tone + r() * .04, .5, .15 + r() * .13) }); } };
  for (const j of cliffs) { if (j.p.y < -3.4 || r() < .2) continue; const e = V3(r() - .5, r() * .3, r() - .5).cross(j.n).normalize().multiplyScalar(j.o * 1.02).add(j.p).sub(V3(0, -3.02, 0)).normalize(); surface(e, p); if (!head(p, .12)) continue; surfaceNormal(e, n); heap({ p: p.clone(), n: n.clone() }, lite ? 26 : 60, .12 + r() * .13, .22 + r() * .06); }
  for (let i = 0; i < 70; i++) { const o = spotAt(r() * 360, 36 + r() * 58); if (head(o.p, .25)) heap(o, lite ? 14 : 34, .09 + r() * .1, .2 + r() * .08); }
  duplicate(leafTuft(9, 9), bu, M.leaf, true);
  // flowers: white and violet clumps
  const CLUMPS = [[-32, 48, .34], [-26, 40, .22], [-46, 45, .3], [-8, 57, .34], [6, 60, .25], [26, 55, .28], [43, 42, .3], [52, 52, .3], [-66, 47, .3], [66, 40, .26], [31, 34, .16], [-60, 32, .2], [-14, 49, .2], [80, 46, .3], [-84, 44, .3]];
  for (const [a, b, k] of CLUMPS) { const white = r() > .35, quantity = Math.round((lite ? 26 : 46) * k * 2.3); for (let i = 0; i < quantity; i++) { const t = r() * 6.28, w = Math.sqrt(r()) * k * 17; const o = spotAt(a + Math.cos(t) * w * 1.3, b + Math.sin(t) * w); if (!head(o.p, .02)) continue; const v = white ? r() > .16 : r() > .75; flower.push({ ...o, b: r() * 6.28, o: .026 + r() * .016, h: 2.1 + r() * 1.7, c: v ? c.clone().setRGB(.86, .84, .8) : c.clone().setHSL(.71 + r() * .05, .5, .5) }); } }
  duplicate(flowerGeo(), flower, M.leaf, false); return { group: G };
}
