// Plum branches: rough twigs with snow on top and red paper flowers. Also the paper snowflakes
import * as THREE from 'three';
import { mulberry32, lerp } from './utils.js';
import { Folded, paperMaterial } from './paper.js';

const V3 = THREE.Vector3;
function twig(q, snow, P, r0, r1, rnd) {   // a tube with sharp edges: every ring is slightly crooked
  const N = 6, H = P.map((p, i) => { const f = i / (P.length - 1), d = new V3().subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(0, i - 1)]).normalize(), a = new V3(0, 0, 1).cross(d).normalize(), b = d.clone().cross(a), r = lerp(r0, r1, f) * (1 + (i % 2 ? .22 : -.08)); return { p, a, b, r }; });
  const at = (h, k, m = 1, dy = 0) => { const u = k / N * Math.PI * 2 + .4; return [h.p.x + (h.a.x * Math.cos(u) + h.b.x * Math.sin(u)) * h.r * m, h.p.y + (h.a.y * Math.cos(u) + h.b.y * Math.sin(u)) * h.r * m + dy, h.p.z + (h.a.z * Math.cos(u) + h.b.z * Math.sin(u)) * h.r * m]; };
  for (let i = 0; i + 1 < H.length; i++) for (let k = 0; k < N; k++) q.quad(at(H[i], k), at(H[i], k + 1), at(H[i + 1], k + 1), at(H[i + 1], k), rnd() > .5 ? 0x6b3f2c : 0x55301f);
  // small heaps of snow, uneven along the twig
  for (let i = 0; i + 1 < H.length; i++) if (rnd() > .1) { const a = H[i], b = H[i + 1], M = 5, w = .8, c = (h, k, e) => { const u = (k / M - .5) * 2.9, r = h.r * (1 + e * w); return [h.p.x + Math.sin(u) * r * .25, h.p.y + h.r * .12 + Math.cos(u) * r * (.85 + e * .75), h.p.z + Math.sin(u) * r]; };
    for (let s = 0; s < 4; s++) { const e0 = Math.sin(s / 4 * Math.PI) * .8 + .28, e1 = Math.sin((s + 1) / 4 * Math.PI) * .8 + .28, A = { p: a.p.clone().lerp(b.p, s / 4), r: lerp(a.r, b.r, s / 4) }, B = { p: a.p.clone().lerp(b.p, (s + 1) / 4), r: lerp(a.r, b.r, (s + 1) / 4) }; for (let k = 0; k < M; k++) snow.quad(c(A, k, e0), c(A, k + 1, e0), c(B, k + 1, e1), c(B, k, e1), 0xf2f5f8); } }
}
export function flowerGeometry(seed) {   // a flower with 5 cupped petals and golden stamens
  const q = new Folded(seed, 1.2), r = mulberry32(seed + 5);
  for (let n = 0; n < 5; n++) { const a = n / 5 * 6.283 + .3, ca = Math.cos(a), sa = Math.sin(a), N = 5, W = [.07, .24, .42, .47, .38, .17], cup = .16 + r() * .1, zb = n % 2 * .03;
    const p = (i, k) => { const f = i / N, l = .10 + f * .92, w = W[i] * k, z = zb + cup * f * f * 1.6 + Math.abs(k) * .13 * Math.sin(f * 3) + (k === 0 ? -.04 : 0) + (i === N ? -.05 : 0); return [ca * l - sa * w, sa * l + ca * w, z]; };
    for (let i = 0; i < N; i++) for (const [k, m] of [[-1, 0], [0, 1]]) q.quad(p(i, k), p(i + 1, k), p(i + 1, m), p(i, m), i < 1 ? 0x8f0d16 : k < 0 ? 0xc41822 : 0xd8232c); }
  for (let n = 0; n < 11; n++) { const a = n / 11 * 6.283, l = .20 + r() * .16, x = Math.cos(a) * l, y = Math.sin(a) * l, z = .20 + r() * .10, d = .012, e = .038; q.tri([-y * .05, x * .05, .02], [x + d, y, z], [x - d, y, z], 0xffc24a); q.tri([x - e, y - e, z], [x + e, y - e, z], [x, y + e, z + .02], 0xffc23a); q.tri([x + e, y - e, z], [x, y, z + .06], [x, y + e, z + .02], 0xffe08a); }
  q.tri([-.07, -.05, .05], [.07, -.05, .05], [0, .08, .07], 0xe09a20); return q.geo();
}
export function buildBranches(Q) {
  const G = new THREE.Group(), barkMat = paperMaterial({ relief: 1.4, edge: .25 }), snowMat = paperMaterial({ relief: .7, edge: .1 }), petalMat = paperMaterial({ relief: .7, edge: .3 }); snowMat.emissive.set(0x9fb8c8); snowMat.emissiveIntensity = .34;
  const v = (...a) => new V3(...a), branch = (twigs, g, k, seed) => {   // twigs, g: flowers [x,y,z,size,tilt], k: buds
    const o = new THREE.Group(), q = new Folded(seed, 1.5), s = new Folded(seed + 1, 1.2), r = mulberry32(seed); for (const [P, a, b] of twigs) twig(q, s, P, a, b, r);
    for (const [x, y, z, e] of k) { const c = new THREE.IcosahedronGeometry(e, 1).getAttribute('position'); for (let i = 0; i < c.count; i += 3) q.tri(...[0, 1, 2].map((j) => [x + c.getX(i + j), y + c.getY(i + j) * 1.15, z + c.getZ(i + j)]), i % 2 ? 0xc41822 : 0xa8121b); }
    o.add(q.mesh(barkMat, false), s.mesh(snowMat, false)); const gg = [flowerGeometry(seed + 2), flowerGeometry(seed + 3)]; o.flowers = g.map(([x, y, z, e, a, b], i) => { const m = new THREE.Mesh(gg[i % 2], petalMat); m.position.set(x, y, z); m.scale.setScalar(e); m.userData.q = [a, b, i]; o.add(m); return m; }); G.add(o); return o;
  };
  // top left: from the corner (0,0) to the right and down
  const a = branch([[[v(-.35, .12, 0), v(-.12, -.04, .02), v(.06, -.1, 0), v(.22, -.23, .03), v(.36, -.26, .02), v(.52, -.36, .05), v(.68, -.36, .05)], .055, .022], [[v(.22, -.23, .03), v(.32, -.12, .05), v(.45, -.09, .06), v(.6, .02, .08)], .032, .014], [[v(-.12, -.04, .02), v(-.05, -.22, .03), v(.04, -.36, .05), v(.06, -.52, .06), v(.15, -.64, .08)], .036, .012], [[v(.52, -.36, .05), v(.6, -.44, .06), v(.72, -.47, .08)], .018, .009], [[v(.68, -.36, .05), v(.80, -.31, .06), v(.90, -.33, .08)], .02, .008]],
    [[.40, -.13, .13, .125, .3, -.2], [.60, -.32, .13, .105, -.2, .35], [.03, -.42, .13, .115, .35, .2], [.10, -.10, .12, .10, -.3, -.3]], [[.62, .02, .08, .03], [.92, -.33, .08, .028], [.74, -.48, .08, .026], [.16, -.66, .08, .03], [.80, -.29, .08, .02], [.22, -.36, .1, .018]], 301);
  // bottom right: from the corner to the left
  const b = branch([[[v(.30, .02, 0), v(.10, .10, .02), v(-.05, .20, 0), v(-.20, .22, .03), v(-.36, .16, .03), v(-.52, .17, .04), v(-.68, .11, .05)], .05, .016], [[v(-.05, .20, 0), v(-.08, .34, .03), v(-.01, .44, .04), v(-.05, .56, .05)], .026, .010], [[v(-.36, .16, .03), v(-.44, .27, .05), v(-.55, .31, .06)], .018, .008]],
    [[-.24, .27, .11, .135, .3, .25], [-.48, .16, .12, .115, -.2, -.3], [-.01, .40, .12, .10, .2, .3]], [[-.70, .11, .05, .03], [-.57, .32, .06, .028], [-.05, .59, .05, .03], [-.13, .38, .06, .022], [-.62, .16, .06, .02]], 401);
  // fixed to the camera frame: hw, hh are half of the screen at distance d
  G.update = (s, hw, hh, d, k) => { G.position.copy(s.camera.position); G.quaternion.copy(s.camera.quaternion); a.scale.setScalar(k); b.scale.setScalar(k); a.position.set(-hw, hh, -d); b.position.set(hw, -hh, -d); a.rotation.z = .018 * s.wave(5) + .008 * s.wave(9, 1); b.rotation.z = .016 * s.wave(4, 2) + .008 * s.wave(11);
    for (const o of [a, b]) for (const m of o.flowers) { const [x, y, i] = m.userData.q; m.rotation.set(x + .06 * s.wave(7, i), y + .07 * s.wave(6, i * 2), i * 1.3 + .05 * s.wave(8, i)); } };
  return G;
}
// a paper snowflake with six arms
export function flakeGeometry(kind) {
  const q = new Folded(500 + kind, 1.5), h = .05, k = kind ? [[.38, .30], [.66, .24]] : [[.30, .20], [.52, .32], [.76, .18]];
  for (let n = 0; n < 6; n++) { const a = n / 6 * 6.283, c = Math.cos(a), s = Math.sin(a), p = (x, y, z = 0) => [c * x - s * y, s * x + c * y, z];
    const bar = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w, A = [x0 + nx, y0 + ny], B = [x0 - nx, y0 - ny], C = [x1 - nx * .7, y1 - ny * .7], D = [x1 + nx * .7, y1 + ny * .7], o = 0xf6f8fb;
      for (const e of [1, -1]) { const f = (...z) => e > 0 ? q.quad(...z, o) : q.quad(z[3], z[2], z[1], z[0], o); f(p(...B, 0), p(...C, 0), p(x1, y1, h * e), p(x0, y0, h * e)); f(p(x0, y0, h * e), p(x1, y1, h * e), p(...D, 0), p(...A, 0)); } };
    bar(0, 0, 1, 0, .055); for (const [x, l] of k) for (const e of [1, -1]) bar(x, 0, x + l * .55, l * .8 * e, .042); }
  return q.geo();
}
