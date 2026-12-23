// Blossoming trees, bushes and flying petals
import * as THREE from 'three';
import { mat, part, unite, mesh, crossSectionPath, box } from './materials.js';
import { mulberry32 } from '../shared/utils.js';

const PINK = [0xf49ab4, 0xe87a9c, 0xfbc0cc, 0xf08aa6, 0xffd9dc], GREEN = [0x5d7d46, 0x7a9456, 0x486a3c, 0x90a866];
function flowerGeo() {   // a slightly cupped flower with five petals
  const P = [], N = [], U = [], v = (x, y, z) => { P.push(x, y, z); U.push(0, 0); };
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, f = (r, d, y) => [Math.cos(a + d) * r, y, Math.sin(a + d) * r], o = [0, 0, 0], l = f(.62, -.5, .26), r = f(.62, .5, .26), t = f(1, 0, .30); v(...o); v(...r); v(...l); v(...l); v(...r); v(...t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); for (let i = 0; i < P.length; i += 3) { const x = P[i] * .7, z = P[i + 2] * .7, l = Math.hypot(x, 1, z); N.push(x / l, 1 / l, z / l); } g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return unite([part(g)]);
}
// list: [x, y, z, height, seed, kind ('d' tree | 'p' pink bush | 'y' green bush)]
export function buildTrees(scene, places, Q) {
  const body = [], flower = [], O = new THREE.Vector3(0, 1, 0), count = (n) => Q.amount(n);
  for (const [X, Y, Z, h, seed, kind = 'd'] of places) {
    const r = mulberry32(seed), detail = [];
    if (kind === 'd') {
      const branch = (p, d, l, q, k) => {
        const e = p.clone().addScaledVector(d, l), w = new THREE.Vector3(r() - .5, r() * .3, r() - .5).multiplyScalar(l * .35), o = p.clone().lerp(e, .5).add(w), c = new THREE.QuadraticBezierCurve3(p, o, e);
        body.push(part(crossSectionPath((u, v) => c.getPoint(u, v), k ? 4 : 7, Array.from({ length: k > 1 ? 4 : 7 }, (_, i, a = i / (k > 1 ? 4 : 7) * 6.283) => [Math.cos(a) * q, Math.sin(a) * q]), (u) => 1 - .4 * u, new THREE.Vector3(1, 0, .2)), k ? 0x8a6250 : 0x7a5444));
        if (k >= 2) { detail.push(c.getPoint(.6), e); return; }
        const n = k ? 3 : 4; for (let i = 0; i < n; i++) { const a = (i + r() * .7) / n * 6.283, y = .45 + r() * .5; branch(e, new THREE.Vector3(Math.cos(a), y, Math.sin(a)).normalize(), l * (.62 + r() * .22), q * .6, k + 1); }
      };
      branch(new THREE.Vector3(X, Y - .05, Z), new THREE.Vector3((r() - .5) * .25, 1, (r() - .5) * .2).normalize(), h * .38, h * .034, 0);
      const n = count(24); for (const u of detail) for (let i = 0; i < n; i++) flower.push([u.x + (r() + r() - 1) * h * .16, u.y + (r() + r() - 1) * h * .12, u.z + (r() + r() - 1) * h * .16, h * (.021 + r() * .018), r, 0]);
    } else {
      const n = count(kind === 'p' ? 620 : 300), y = kind === 'y';
      for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.acos(1 - r()), k = h * (.62 + .38 * r()) * (.86 + .14 * Math.sin(a * 5 + seed)); flower.push([X + Math.cos(a) * Math.sin(b) * k, Y + Math.cos(b) * k * (y ? 1.15 : .85), Z + Math.sin(a) * Math.sin(b) * k, h * (y ? .085 : .062) * (.7 + r() * .6), r, y ? 1 : r() < .10 ? 1 : 0]); }
    }
  }
  if (body.length) scene.add(mesh(unite(body), mat('plain', { r: .85 })));
  const im = new THREE.InstancedMesh(flowerGeo(), mat('plain', { r: .75, env: .9 }), flower.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), d = new THREE.Vector3(), c = new THREE.Color();
  flower.forEach(([x, y, z, o, r, t], i) => { d.set(r() - .5, r() * .9 - .1, r() - .35).normalize(); q.setFromUnitVectors(O, d); im.setMatrixAt(i, M.compose(p.set(x, y, z), q, s.set(o, o * (.8 + r() * .8), o))); im.setColorAt(i, c.set((t ? GREEN : PINK)[Math.floor(r() * (t ? 4 : 5))]).multiplyScalar(.82 + r() * .3)); });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
}
// petals in the air: their path fits the loop a whole number of times
export function buildPetal(scene, count) {
  const g = unite([part(new THREE.CircleGeometry(.05, 5).scale(1, .7, 1))]), m = new THREE.InstancedMesh(g, mat('plain', { r: .8 }), count), r = mulberry32(9), c = new THREE.Color(); m.frustumCulled = false; scene.add(m);
  const q = Array.from({ length: count }, (_, i) => { m.setColorAt(i, c.set(PINK[i % 5])); return { x: -18 + r() * 40, z: -22 + r() * 22, a: r(), n: 1 + Math.floor(r() * 2), b: r() * 6.28, k: 1 + Math.floor(r() * 5), o: .6 + r() * .9 }; }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  return { update({ f, wave }) { q.forEach((p, i) => { const h = (f * p.n + p.a) % 1; P.set(p.x + h * 5 + wave(p.k, p.b) * .4, 9 - h * 11.4, p.z + wave(p.k + 1, p.b) * .4); E.set(wave(p.k + 4, p.b) * 2, p.b + h * 9, wave(p.k + 3, p.b * 2) * 1.5); m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.setScalar(p.o))); }); m.instanceMatrix.needsUpdate = true; } };
}
export function flowerPlanter(l, x, y, z, w = 1.2, h = .5, d = .8) { l.push(part(box(w, h, d, .05), 0xfff4ec, { p: [x, y + h / 2, z] }), part(box(w + .08, .08, d + .08, .03), 0xfff8f2, { p: [x, y + h - .03, z] })); }
