// Low paper ridges in the foreground: sharp folds, blue-green shaded sides and gold foil on the crest. They rise during the flight
import * as THREE from 'three';
import { mulberry32, ease, lerp, ramp } from './utils.js';
import { Folded, between, minus, cross, unit } from './paper.js';

export const SUN = unit([-8.5, 12, 12.5]);
export const brightness = (a, b, c) => { const n = unit(cross(minus(b, a), minus(c, a))); return n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]; };

// x0..x1: length, z: crest line, y: base, h: height
function ridge({ x0, x1, z, y, h, n, seed, foil }, m) {
  const q = new Folded(seed, .4), g = new Folded(seed + 1, .9), r = mulberry32(seed), Q = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n, x = lerp(x0, x1, f), b = i % 2 ? 1 : .56, H = h * b * Math.pow(Math.sin(Math.PI * lerp(.07, .93, f)), .7) * (.82 + .36 * r()), k = (v) => (r() - .5) * v, d = .75 + .5 * h;
    Q.push([[x + k(.2), -.3, -d * .8], [x + k(.3), H, k(.35)], [x + k(.35), H * (i % 2 ? .52 : .30) + k(.08), d * .42 + k(.2)], [x + k(.4), H * (i % 2 ? .16 : .05), d * .85 + k(.2)], [x + k(.3), -2.4, d * 1.35]]);
  }
  const face = (a, b, c, below) => { const l = brightness(a, b, c); q.tri(a, b, c, l > .78 ? 0xe4eaee : l > .55 ? 0xc6d5de : below ? 0x5f8c9b : 0x86aab8, { g: l > .78 && r() > .8 ? .4 : 0 }); };
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = Q[i][j], b = Q[i + 1][j], c = Q[i + 1][j + 1], d = Q[i][j + 1]; q.shift(); if ((i + j) % 2) { face(d, c, a, j > 1); face(c, b, a, j > 1); } else { face(d, b, a, j > 1); face(d, c, b, j > 1); } }
  const o = new THREE.Group(); o.add(q.mesh(m.mountain));
  // a strip of foil along the crest
  for (let i = foil[0]; i < foil[1]; i++) { const N = 5, u = (v) => [v[0], v[1] + .02, v[2] + .03]; let e0 = null; for (let s = 0; s <= N; s++) { const f = s / N, T = between(Q[i][1], Q[i + 1][1], f), P = between(T, between(Q[i][2], Q[i + 1][2], f), .16 + r() * .22); if (e0) g.quad(u(e0[1]), u(P), u(T), u(e0[0]), s % 2 ? 0xffffff : 0xeed9b8); e0 = [T, P]; } }
  const z1 = g.mesh(m.foil); z1.castShadow = false; o.add(z1); o.position.set(0, y, z); return o;
}
export function buildRidges(m) {
  const G = new THREE.Group(), L = [
    { x0: -6.6, x1: -.5, z: .5, y: 1.75, h: 1.75, n: 9, seed: 811, foil: [3, 7] }, { x0: .3, x1: 7.4, z: 1.2, y: 1.95, h: 1.5, n: 10, seed: 823, foil: [2, 5] },
    { x0: -4.6, x1: 2.7, z: 2.9, y: 2.35, h: 1.1, n: 11, seed: 837, foil: [4, 7] }, { x0: 2.0, x1: 8.6, z: 3.2, y: 2.4, h: 1.15, n: 9, seed: 851, foil: [2, 4] }, { x0: -11.5, x1: -4.4, z: 2.2, y: 2.0, h: 1.7, n: 9, seed: 863, foil: [4, 6] }, { x0: 6.6, x1: 13, z: 1.8, y: 1.9, h: 1.7, n: 9, seed: 877, foil: [3, 5] },
  ].map((a) => { const o = ridge(a, m); o.y0 = a.y; G.add(o); return o; });
  G.update = (t) => { G.visible = t > 10.7 && t < 18; if (G.visible) L.forEach((o, i) => { const e = ease(0, 1, ramp(t, 10.75 + i * .1, 11.75 + i * .1)) * (1 - ease(0, 1, ramp(t, 16.7 + i * .08, 17.5 + i * .08))); o.visible = e > .002; o.position.y = lerp(-.6, o.y0, e); o.scale.set(lerp(.55, 1, e), Math.max(.002, e * (1 + .12 * Math.sin(e * Math.PI))), lerp(1.5, 1, e)); }); };
  return G;
}
