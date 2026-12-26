// Snowy paper land: a grid of sharp folds that opens row by row, with golden paths on top
import * as THREE from 'three';
import { mulberry32, ease, lerp, noise2 } from './utils.js';
import { Folded, paperMaterial, shadowMaterial } from './paper.js';
import { brightness } from './ridges.js';

const X0 = -19, Z0 = -14, NX = 34, NZ = 21, DX = 38 / NX, DZ = 1;
const baseHeight = (x, z) => {
  const away = Math.abs(x) - 2.2, rise = z > 1 ? .25 : z > -3 ? lerp(.25, 3.25, ease(1, -3, z)) : lerp(3.25, 4.0, ease(-3, -7, z));
  return rise + ease(0, 5, away) * .9 * ease(4, -1, z) + ease(2.6, 4.6, z) * (.95 + .5 * ease(.6, 3.5, Math.abs(x + .3)));
};
export function buildTerrain() {
  const r = mulberry32(8), T = [], open = { value: 0 };
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = X0 + (i + (r() - .5) * .62) * DX, z = Z0 + (j + (r() - .5) * .62) * DZ, front = ease(2.2, 4, z), calm = z > .2 && z < 3 && Math.abs(x) < 3 ? .25 : 1;
    T.push([x, baseHeight(x, z) + (r() - .5) * lerp(.56, 1.0, front) * calm + (noise2(x * .5, z * .5) - .5) * .5 * calm, z, (j % 2 ? 1 : -1) + .35 * (i % 2 ? 1 : -1)]);
  }
  const q = new Folded(90, .3), U = [], D = [], n = (i, j) => T[j * (NX + 1) + i];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = n(i, j), b = n(i + 1, j), c = n(i + 1, j + 1), d = n(i, j + 1); for (const t of (r() > .5 ? [[a, d, c], [a, c, b]] : [[a, d, b], [d, c, b]])) {
    U.push(t); const l = ease(.62, .96, Math.abs(brightness(...t))), w = lerp(.74, .97, l) * (.96 + .06 * r()), tone = lerp(.78, 1, l);
    if (r() > .85) q.shift(); q.tri(...t, [.52 * w * tone, .605 * w * lerp(tone, 1, .45), .69 * w], { g: r() > .93 ? .42 : 0 }); for (let k = 0; k < 3; k++) D.push(t[k][3]);
  } }
  const g = q.geo(); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1));
  const lit = { value: 0 }, m = new THREE.Mesh(g, paperMaterial({ tint: 0xffffff, open, lit, gold: .6, relief: 1.15, edge: .30 })); m.customDepthMaterial = shadowMaterial(open); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  // the exact height at (x,z), taken from the drawn triangle
  const y = (x, z) => { for (const [a, b, c] of U) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]), u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) return a[1] * u + b[1] * v + c[1] * (1 - u - v); } return baseHeight(x, z); };
  // golden path: a crumpled foil ribbon that lies on the land
  const foil = paperMaterial({ tint: 0xf2ab42, relief: 2.2, edge: .5, r: .34, fibre: 1.3 }); foil.metalness = .95; foil.polygonOffset = true; foil.polygonOffsetFactor = foil.polygonOffsetUnits = -4;
  const trail = (P, w, seed) => {
    const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z))), N = Math.round(c.getLength() / .13), k = new Folded(seed, 1.1), R = mulberry32(seed), H = [];
    for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N), d = c.getTangentAt(i / N), e = w * (.35 + .65 * Math.sin(Math.PI * Math.min(1, i / N * 1.1 + .05))) * (.75 + .5 * R()); H.push([-1, 0, 1].map((s) => { const x = p.x - d.z * e * s, z = p.z + d.x * e * s; return [x, y(x, z) + .028 + (s ? 0 : .02) + R() * .022, z]; })); }
    for (let i = 0; i < N; i++) for (const s of [0, 1]) k.quad(H[i][s], H[i][s + 1], H[i + 1][s + 1], H[i + 1][s], R() > .5 ? 0xffffff : 0xe8d8c0);
    const o = k.mesh(foil); o.castShadow = false; const count = o.geometry.attributes.position.count; // the last piece stretches slowly, so the path grows without steps
    const A = o.geometry.attributes.position, A0 = A.array.slice(); let old = -1;
    o.open = (p) => {
      const f = count / 12 * p, j = Math.min(Math.floor(f), count / 12 - 1), k = f - j; o.visible = p > 0; o.geometry.setDrawRange(0, (j + 1) * 12); if (f === old) return; old = f; A.array.set(A0);
      for (let q = j * 12; q < j * 12 + 12; q += 6) for (const [far, near] of [[2, 1], [4, 1], [5, 0]]) for (let e = 0; e < 3; e++) { const b = A0[(q + near) * 3 + e]; A.array[(q + far) * 3 + e] = b + (A0[(q + far) * 3 + e] - b) * k; } A.needsUpdate = true;
    }; return o;
  };
  const paths = [trail([[-3.6, 2.9], [-2.3, 3.2], [-1.75, 3.75], [-2.0, 4.3], [-1.2, 4.8], [-.1, 5.1], [.8, 5.6]], .17, 71), trail([[1.15, -4.6], [1.9, -3.8], [1.55, -3.1], [2.3, -2.4], [2.0, -1.6], [2.35, -.8], [1.7, .1], [.75, .7], [.45, 1.5], [-.4, 2.1], [-.75, 2.9]], .16, 72), trail([[-1.6, -3.0], [-2.4, -2.3], [-3.6, -2.2], [-4.4, -1.3], [-5.8, -1.0], [-7, .3]], .15, 73)];
  return { m, y, paths, update: (p) => { open.value = p; lit.value = .42 * (1 - ease(.45, .95, p)); m.visible = p > .001; paths.forEach((o, i) => o.open([ease(.66, .95, p), ease(.32, .72, p), ease(.28, .6, p)][i])); } };
}
