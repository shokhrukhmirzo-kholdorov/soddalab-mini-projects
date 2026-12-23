// The centre of the other two rooms: the bed and the desk. The shell, the side table and the bulb stay the same
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { KIND, V3, place, cushion, box, lathe, foot, surface, pipe } from './geometry.js';
import { book, throwPillow } from './furniture.js';

export function bed(T, low) {
  const X = -.27, W = 1.3, z0 = -1.36, z1 = .5, L = z1 - z0, zc = (z0 + z1) / 2;
  T.add(box(W + .06, .16, L, .02), { kind: KIND.wood, color: 0x633619, white: 'x', m: place(X, .2, zc) });
  T.add(cushion(W + .1, .82, .08, .03, [20, 14, 4]), { kind: KIND.wood, color: 0x6d3d1f, white: 'x', m: place(X, .6, z0 - .04, -.05) });
  for (const x of [-1, 1]) for (const z of [z0 + .06, z1 - .06]) T.add(foot([X + x * (W / 2 - .05), .13, z], [X + x * (W / 2 - .03), 0, z], .024, .015), { kind: KIND.wood, color: 0x4a2815 });
  T.add(cushion(W, .18, L - .03, .06, [16, 6, 18]), { kind: KIND.linen, color: 0xb5a690, m: place(X, .37, zc) });
  // blanket: sides hang down, with soft folds
  const k = surface((u, v, o) => { const a = (u - .5) * 2, s = Math.abs(a), z = lerp(-.72, z1 + .035, v), e = Math.max(0, s - .82) / .18, q = Math.max(0, v - .9) / .1, os = Math.max(e, q * .85); const x = a / Math.max(s, 1e-4) * Math.min(s, .82) / .82 * (W / 2 + .004) + Math.sign(a) * e * .028; const b = Math.sin(z * 15 + a * 5) * .5 + Math.sin(z * 7 - a * 11 + 2) * .5; o.set(X + x + Math.sign(a) * os * .012 * b * (e > 0 ? 1 : 0), .492 + .012 * b * (1 - os) + .014 * (1 - s * s) - os * os * .24 - .008 * Math.sin(e * 3.14), z + q * .02 + .012 * q * Math.sin(a * 21)); }, low ? 50 : 90, low ? 40 : 70);
  T.add(k, { kind: KIND.linen, color: 0xa08a72, paint: (p, n, c) => c.multiplyScalar(lerp(.6, 1, ease(.25, .45, p.y))) });
  T.add(cushion(W - .02, .05, .2, .022, [30, 4, 8], (p) => { p.y += .006 * Math.sin(p.x * 19); }), { kind: KIND.linen, color: 0xcbbba4, m: place(X, .517, -.7) });
  for (const x of [-.31, .31]) T.add(cushion(.56, .15, .4, .07, [22, 8, 18], (p) => { p.y *= 1 - .55 * (Math.abs(p.x) / .28) ** 3; p.y += .006 * Math.sin(p.x * 21 + p.z * 13); }), { kind: KIND.linen, color: 0xcdbfaa, m: place(X + x, .59, -1.08, .5) }); throwPillow(T, place(X + .2, .64, -.82, -.62, -.12, .06), .34, 0xb79a78);
  // knitted throw at the foot of the bed
  const f = (u, v, o) => { const a = (u - .5) * 2, s = Math.abs(a), e = Math.max(0, s - .72) / .28, z = lerp(-.02, .36, v) + .012 * Math.sin(a * 9); o.set(X + Math.sign(a) * (Math.min(s, .72) / .72 * (W / 2 + .02) + .034 * Math.min(1, e * 5) + .012 * Math.sin(v * 14) * e), .525 + .012 * (1 - s) + .004 * Math.sin(a * 23 + v * 5) - e * .34 - .012 * Math.sin(Math.min(1, e * 4) * 1.57), z); };
  T.add(surface(f, low ? 70 : 130, low ? 18 : 34), { kind: KIND.textile, color: 0xa8957a, uv: [40, 9], move: false });
}

export function desk(T, low) {
  const X = -.15, Z = -.24, y = .73;
  T.add(cushion(1.16, .036, .6, .012, [14, 3, 8]), { kind: KIND.wood, color: 0x74421f, white: 'x', m: place(X, y - .018, Z) }); T.add(box(1.02, .09, .48, .006), { kind: KIND.wood, color: 0x55301a, white: 'x', m: place(X, y - .08, Z) });
  T.add(box(.4, .07, .012, .004), { kind: KIND.wood, color: 0x7a4623, white: 'x', m: place(X + .2, y - .08, Z + .242) }); T.add(new THREE.SphereGeometry(.012, 12, 8), { kind: KIND.metal, color: 0xb08a4c, m: place(X + .2, y - .08, Z + .256) });
  for (const a of [-1, 1]) for (const b of [-1, 1]) T.add(foot([X + a * .46, y - .1, Z + b * .2], [X + a * .52, 0, Z + b * .25], .026, .014), { kind: KIND.wood, color: 0x4f2c17 });
  // folded blanket for the cat
  T.add(cushion(.56, .034, .38, .015, [30, 4, 22], (p) => { p.y += .003 * Math.sin(p.x * 40) * Math.sin(p.z * 31); }), { kind: KIND.boucle, color: 0xb09a80, m: place(X - .2, y + .017, Z + .06) });
  // laptop: closed, with a notebook on top
  T.add(cushion(.33, .017, .23, .007, [10, 3, 8]), { kind: KIND.metal, color: 0x6c6a68, m: place(X + .34, y + .0085, Z + .08, 0, -.14) }); book(T, place(X + .33, y + .017, Z + .07, 0, .1), .2, .14, .018, 0x5a3324);
  T.add(lathe([[0, 0], [.036, 0], [.038, .004], [.038, .1], [.034, .1], [.034, .01], [0, .01]], 26), { kind: KIND.ceramic, color: 0x8c7a66, m: place(X + .44, y, Z - .18) });
  for (let i = 0; i < 6; i++) { const a = i * 1.05, c = [0xc98a3a, 0x33424e, 0x8a3a24][i % 3]; T.add(foot([X + .44 + Math.cos(a) * .045, y + .19 + (i % 3) * .012, Z - .18 + Math.sin(a) * .04], [X + .44 + Math.cos(a) * .016, y + .012, Z - .18 + Math.sin(a) * .016], .0038, .0038, 6), { kind: KIND.wood, color: c }); }
  for (let i = 0; i < 5; i++) { const t = .028 + (i % 3) * .008; book(T, place(X + .1, y + [0, .03, .055, .092, .118][i], Z - .18, 0, (i % 2 ? .1 : -.06)), .2 - i * .008, .14, t, [0x6b4a30, 0x3b4a4c, 0x8a6e4a, 0x54281f, 0x9a8462][i]); }
  // stool: leather seat, bent wood, no back
  const kx = -.05, kz = .42; T.add(lathe([[0, .45], [.13, .452], [.165, .44], [.172, .42], [.165, .4], [0, .398]], 36), { kind: KIND.leather, color: 0x8f4319, m: place(kx, 0, kz) });
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785; T.add(foot([kx + Math.cos(a) * .11, .41, kz + Math.sin(a) * .11], [kx + Math.cos(a) * .185, 0, kz + Math.sin(a) * .185], .016, .011), { kind: KIND.wood, color: 0x5a3118 }); }
  T.add(pipe(Array.from({ length: 12 }, (_, i) => V3(kx + Math.cos(i / 12 * 6.283) * .15, .16, kz + Math.sin(i / 12 * 6.283) * .15)), .008, 40, 6, true), { kind: KIND.metal, color: 0x8f6a3a });
}
export { V3 };
