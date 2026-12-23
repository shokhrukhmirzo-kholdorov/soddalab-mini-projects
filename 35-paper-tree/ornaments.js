// Objects on the table: a brass lattice sphere, a magnifier, a twig with white flowers
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, curve, Tube } from './tubes.js';
import { leafMat, flowerGeo, flowerDuplicate, copyFrom, DU } from './tree.js';

const lat = (P, n = 48) => new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), n);
const tubeGeo = (L, r, q = 6, closed = true) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, closed), L.length * 2, r, q, closed); return g; };
export function ball(brass) {
  const L = [], R = .74, D = [], f = (1 + Math.sqrt(5)) / 2; for (const a of [-1, 1]) for (const b of [-f, f]) D.push(V(0, a, b), V(a, b, 0), V(b, 0, a));   // corners of an icosahedron: the rings of the lattice
  const disc = (d, spread, r, ripple = 0, n = 30) => { const x = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), y = V().crossVectors(d, x), P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = spread * (1 + ripple * Math.cos(a * 5)); P.push(d.clone().multiplyScalar(Math.cos(b)).addScaledVector(x, Math.sin(b) * Math.cos(a)).addScaledVector(y, Math.sin(b) * Math.sin(a)).multiplyScalar(R)); } L.push(tubeGeo(P, r, 6)); };
  for (const d of D) { d.normalize(); disc(d, .553, .027); disc(d, .33, .021, .28, 40); disc(d, .12, .026, 0, 12); }
  const T = (r, y, q) => { const g = new THREE.TorusGeometry(r, q, 8, 60); g.rotateX(Math.PI / 2); g.translate(0, y, 0); L.push(g); }; T(R * 1.005, 0, .036);
  const G = new THREE.Group(), a = mergeGeometries(L); a.translate(0, 1.10, 0); const m = new THREE.Mesh(a, brass); m.castShadow = m.receiveShadow = true;
  const t = new THREE.Mesh(lat([[0, 0], [.56, 0], [.58, .04], [.55, .08], [.44, .11], [.46, .15], [.40, .19], [.27, .24], [.24, .30], [.33, .36], [.36, .41], [.28, .44], [0, .45]]), brass), u = new THREE.Mesh(lat([[.20, 1.76], [.21, 1.82], [.12, 1.86], [.07, 1.92], [.10, 1.98], [.07, 2.04], [0, 2.07]]), brass); for (const o of [t, u]) o.castShadow = o.receiveShadow = true; G.add(m, t, u); return G;
}
export function magnifier(brass) {
  const G = new THREE.Group(), y = .16, r = .92, h = new THREE.Mesh(lat([[r - .055, -.10], [r - .06, .0], [r - .055, .10], [r - .02, .125], [r + .03, .12], [r + .05, .08], [r + .035, .03], [r + .035, -.03], [r + .05, -.08], [r + .03, -.12], [r - .02, -.125], [r - .055, -.10]], 80), brass); h.position.y = y; h.castShadow = true; G.add(h);
  const sh = new THREE.Mesh(new THREE.SphereGeometry(3.2, 48, 10, 0, Math.PI * 2, 0, .275), new THREE.MeshStandardMaterial({ color: 0x9fd8d6, roughness: .03, metalness: 0, transparent: true, opacity: .22, envMapIntensity: 2.4, depthWrite: false })); sh.position.y = y - 3.2 * Math.cos(.275) + .03; sh.renderOrder = 3; G.add(sh);
  const P = [[0, 0], [.075, .0], [.09, .06], [.06, .10], [.06, .2], [.11, .25], [.12, .31], [.085, .36], [.09, .42], [.13, .55], [.155, .8], [.15, 1.05], [.115, 1.3], [.10, 1.36], [.13, 1.41], [.13, 1.47], [.09, 1.52], [.10, 1.6], [.075, 1.68], [0, 1.72]];
  const s = new THREE.Mesh(lat(new THREE.SplineCurve(P.map((p) => new THREE.Vector2(...p))).getPoints(110).map((p) => [Math.max(0, p.x), p.y]), 32), brass); s.rotation.z = -Math.PI / 2; s.position.set(r + .03, y, 0); s.castShadow = true; G.add(s); return G;
}
// twig with white flowers: leans over the table from the left
export function twig(stalk) {
  const G = new THREE.Group(), r = mulberry32(33), N = new Tube(), B = [], C = [], z = V(0, 0, 1);
  for (const [a, b, c] of [[V(-1.4, -1.6, -.8), V(-.5, .7, -.4), V(.85, 1.05, .25)], [V(-1.4, -1.6, -.8), V(-.8, 1.0, -.3), V(.25, 1.95, 0)], [V(-1.4, -1.6, -.8), V(-1, .5, .2), V(.1, .35, .55)]]) {
    const E = curve([a, a.clone().lerp(b, .5).add(V(0, .3, 0)), b, b.clone().lerp(c, .55).add(V(0, .16, 0)), c], 30); N.add(E, (u) => lerp(.055, .014, u), () => 0, 6);
    for (let i = 8; i <= 30; i++) { const p = E[i], t = V().subVectors(E[Math.min(30, i + 1)], E[i - 1]).normalize(), e = i % 2 ? 1 : -1, side = V().crossVectors(t, z).multiplyScalar(e); const d = t.clone().multiplyScalar(.6).add(side).add(V(0, (r() - .4) * .5, (r() - .3) * .9)).normalize(); if (i % 3) { const n = V(r() - .5, .6, .8); n.addScaledVector(d, -n.dot(d)).normalize(); B.push({ p, d, n, k: .42 + r() * .2, s: -1, phaseShift: r() * 6 }); } if (i > 11 && i % 2 === 0) { const q = p.clone().addScaledVector(d, .16); C.push({ p: q, d: V((r() - .5) * .9, .35 + r() * .5, .9).normalize(), k: .23 + r() * .06, s: -1, phaseShift: r() * 6 }); } }
  }
  const U = { uO: { value: 9 }, uF: { value: 0 }, uFit: { value: 1 }, uClock: DU.uClock }, q = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; G.add(o); };
  q(N.geo(), stalk); const bg = new THREE.PlaneGeometry(2, 1, 4, 8); { const p = bg.attributes.position, u = bg.attributes.uv; for (let i = 0; i < p.count; i++) { const v = u.getY(i), s = u.getX(i) * 2 - 1, w = .24 * Math.sin(Math.PI * v ** .85) ** .9 + .003; p.setXYZ(i, s * w, v, .25 * Math.abs(s * w) - .22 * v * v); u.setXY(i, s, v); } bg.computeVertexNormals(); }
  q(copyFrom(bg, B), leafMat(U, 3)); q(flowerDuplicate(flowerGeo(5, .95), C), leafMat(U, 2)); return G;
}
