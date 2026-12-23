// Shell of the room: floor, wooden wall, arched window, ceiling, lit shelves and a hanging plant
import * as THREE from 'three';
import { KIND, V3, place, cushion, box, smallPlank, lathe, wipe, pipe, foot, surface } from './geometry.js';
import { vase, book } from './furniture.js';
import { SHELVING } from './material.js';

export const WALL = { z: -1.9, left: -2.7, right: 1.0, low: .42, top: 2.5, shift: 2.62 };
const OIL = 0x85603f, BLACK = 0x17110e;
const arc = (sh, d = 0) => {                             // window opening: its upper right corner is a large arc
  const { left, right, low, top } = WALL; sh.moveTo(left - .2, low - d); sh.lineTo(right + d, low - d); sh.lineTo(right + d, 1.05);
  sh.bezierCurveTo(right + d, 1.05 + (top + d - 1.05) * .56, -.62 + (right + d + .62) * .56, top + d, -.62, top + d); sh.lineTo(left - .2, top + d); return sh;
};
export function shell(T) {
  const { z, left, right, low, top, shift } = WALL;
  T.add(new THREE.PlaneGeometry(9, 9), { kind: KIND.floor, color: 0x704e34, m: place(.4, 0, 1.6, -Math.PI / 2), move: false });
  T.add(new THREE.PlaneGeometry(9, 9), { kind: KIND.panel, color: 0x674a31, m: place(.4, shift, 1.6, Math.PI / 2), move: false });
  const s = new THREE.Shape(); s.moveTo(left - .3, 0); s.lineTo(1.9, 0); s.lineTo(1.9, shift); s.lineTo(left - .3, shift); s.closePath(); s.holes.push(arc(new THREE.Path()));
  T.add(new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false, curveSegments: 36 }), { kind: KIND.panel, color: OIL, m: place(0, 0, z - .2) });
  // border of the arch and the posts
  const h = arc(new THREE.Shape(), .075); h.closePath(); h.holes.push(arc(new THREE.Path())); T.add(new THREE.ExtrudeGeometry(h, { depth: .3, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 36 }), { kind: KIND.wood, color: 0x3f2a1b, m: place(0, 0, z - .24) });
  for (const x of [-1.5, -.28]) T.add(box(.042, top - low, .06, .004), { kind: KIND.black, color: BLACK, m: place(x, (top + low) / 2, z - .1) });
  T.add(box(4.2, .05, .06, .004), { kind: KIND.black, color: BLACK, m: place(-1.0, low + .02, z - .1) });
  T.add(box(4.45, .042, .3, .008), { kind: KIND.wood, color: 0x634329, white: 'x', m: place(-.92, low - .012, z + .12) });      // window sill
  T.add(box(4.45, low - .035, .05, .004), { kind: KIND.panel, color: 0x6b4a2f, m: place(-.92, (low - .035) / 2, z + .2) });
  // left wall: all window
  for (const k of [-.75, .5]) T.add(box(.06, top - low, .042, .004), { kind: KIND.black, color: BLACK, m: place(left + .02, (top + low) / 2, k) });
  T.add(box(.28, .042, 3.7, .008), { kind: KIND.wood, color: 0x634329, white: 'z', m: place(left + .12, low - .012, -.1) }); T.add(box(.05, low - .035, 3.7, .004), { kind: KIND.wood, color: 0x5a3d26, m: place(left + .2, (low - .035) / 2, -.1) });
  T.add(box(.16, shift - top + .06, 3.9, .01), { kind: KIND.wood, color: 0x3f2a1b, white: 'z', m: place(left, (shift + top) / 2, -.1) }); T.add(box(.16, shift, 2.6, .01), { kind: KIND.wood, color: OIL, m: place(left, shift / 2, 3.05) });
  T.add(new THREE.PlaneGeometry(6, shift), { kind: KIND.panel, color: OIL, m: place(2.93, shift / 2, 2.26, 0, -Math.PI / 2) });      // the right wall goes on
}

export function shelving(T, low) {
  const { breadth, y, depth } = SHELVING, r = T.r; T.into = place(SHELVING.x, 0, SHELVING.z, 0, SHELVING.angle);
  T.add(new THREE.PlaneGeometry(breadth + .1, WALL.shift), { kind: KIND.panel, color: 0x8a6442, m: place(breadth / 2, WALL.shift / 2, .012) });
  T.add(box(breadth, .84, .33, .006), { kind: KIND.wood, color: 0x4d3522, m: place(breadth / 2, .42, .17) });
  for (let i = 0; i < 4; i++) { T.add(box(breadth / 4 - .008, .74, .02, .004), { kind: KIND.wood, color: 0x775434, m: place(breadth / 8 + i * breadth / 4, .47, .345) }); T.add(box(.01, .12, .012, .003), { kind: KIND.metal, color: 0x8f6a3a, m: place(breadth / 8 + i * breadth / 4 + (i % 2 ? -1 : 1) * .2, .62, .36) }); }
  y.forEach((h, i) => { T.add(box(breadth, .032, i ? depth : .38, .005), { kind: KIND.wood, color: 0x7c5838, white: 'x', m: place(breadth / 2, h - .016, (i ? depth : .38) / 2) }); if (i) T.add(box(breadth - .08, .008, .012, .003), { kind: KIND.led, color: 0xffae5c, m: place(breadth / 2, h - .037, .034) }); });
  for (const x of [0, breadth]) T.add(box(.035, 1.4, depth, .005), { kind: KIND.wood, color: 0x684729, m: place(x, 1.54, depth / 2) });
  T.add(box(.024, .44, depth - .02, .004), { kind: KIND.wood, color: 0x684729, m: place(1.16, 1.54, depth / 2) });
  const COLOR = [0x5c3b2a, 0x7a6248, 0x3d4a4a, 0x8a6a45, 0x4b2a22, 0x9b8463, 0x2f3438, 0x6d4a30];
  const row = (x0, x1, h) => { let x = x0; while (x < x1) { const t = .018 + r() * .02, b = .2 + r() * .1, d = .15 + r() * .04, c = COLOR[Math.floor(r() * 8)], og = x + t * 2.5 > x1 ? .16 : 0; const m = place(x + t / 2, h + b / 2, .06 + d / 2, 0, 0, og);
    T.add(box(t, b, d, .003), { kind: KIND.paper, color: c, m }); T.add(smallPlank(t * .72, .004, d * .9), { kind: KIND.paper, color: 0xcfc0a2, m: m.clone().multiply(place(0, b / 2, -.004)) }); if (r() > .45) for (const k of [.32, .27, -.3]) T.add(smallPlank(t * 1.02, .004, .002), { kind: KIND.metal, color: 0xb98d4a, m: m.clone().multiply(place(0, b * k, d / 2)) }); x += t + .0015; } };
  row(.62, 1.05, y[0]); row(1.22, 1.62, y[1]); row(.12, .5, y[1]); row(.98, 1.4, y[2]);
  book(T, place(1.38, y[0], .19, 0, .15), .24, .17, .03, 0x6d5138); book(T, place(1.38, y[0] + .03, .19, 0, -.1), .22, .16, .024, 0x3f4745);
  vase(T, place(.28, y[0], .19), 1.45, 0xb8a086); vase(T, place(.44, y[0], .2), .95, 0x8c7660); vase(T, place(1.74, y[0], .19), 1.6, 0xc2ab8e); vase(T, place(.86, y[1], .17), 1.35, 0xa9927a);
  T.add(lathe([...wipe([[0, 0], [.05, 0], [.085, .04], [.09, .09], [.06, .13], [.035, .14]], 4), [.03, .135], [.03, .12]], 28), { kind: KIND.ceramic, color: 0xcab59a, m: place(1.0, y[1], .17) }); vase(T, place(1.78, y[1], .16), 1.2, 0x7b6653); vase(T, place(.2, y[2], .16), 1.25, 0x9a836b); vase(T, place(1.62, y[2], .17), 1.5, 0xb59d82);
  hanging(T, .64, y[2], .17, low ? 9 : 13, low);
  T.into = null;
}

// leaf: a heart folded along the middle; m: the stem is at 0, the tip points to +y
function leaf(T, m, s, color) {
  T.add(surface((u, v, o) => { const w = .52 * Math.sin(Math.PI * Math.min(1, v * .94 + .06) ** .62) ** .8 * (1 - v * .22), x = (u - .5) * 2; o.set(x * w * s, (v - .1 * (1 - Math.abs(x)) * (1 - v) * (v < .3 ? 1 : 0)) * s, (Math.abs(x) * .2 * w - v * v * .3) * s); }, 4, 5), { kind: KIND.leaf, color, uv: [1, 1], move: false, m });
}
const HIDE = [0x4f6b26, 0x3c5a22, 0x658032, 0x2f4a1f, 0x7a8f3c];
function hanging(T, x, y, z, count, low) {                   // stems hanging down from the pot
  const r = T.r; T.add(lathe([[0, 0], [.055, 0], [.062, .004], [.078, .1], [.08, .108], [.074, .108], [.07, .09], [0, .088]], 28), { kind: KIND.ceramic, color: 0x8d745c, m: place(x, y, z) });
  for (let i = 0; i < count; i++) {
    const a = (r() - .5) * 2.5, uz = i < 4 ? .8 + r() * .38 : .15 + r() * .55, ex = x + Math.sin(a) * (.09 + r() * .07), ez = .33 + r() * .05, n = [V3(x, y + .09, z), V3(x + Math.sin(a) * .06, y + .17 + r() * .04, z + .05), V3(ex, y + .07, ez), V3(ex + (r() - .5) * .05, y - uz * .5, ez + .012), V3(ex + (r() - .5) * .09, y - uz, ez + (r() - .5) * .04)], c = new THREE.CatmullRomCurve3(n);
    T.add(new THREE.TubeGeometry(c, 22, .0024, 5), { kind: KIND.leaf, color: 0x5d6a2c, uv: [1, 1] });
    const k = Math.round((6 + uz * 17) * (low ? .75 : 1)); for (let j = 0; j < k; j++) { const p = c.getPoint(.1 + .9 * (j + r() * .5) / k), b = (j % 2 ? 1 : -1) * (.5 + r() * .9), s = (.052 + r() * .034) * (1 - .3 * j / k); leaf(T, place(p.x, p.y, p.z, -2.5 + r() * .7, b, b * .8, s), 1, HIDE[Math.floor(r() * 5)]); }
  }
}
export function shelf(T, low) {                        // small things on the window sill
  const y = WALL.low + .009, r = T.r, m = place(-2.3, y, WALL.z + .13); T.add(lathe([[0, 0], [.07, 0], [.095, .13], [.1, .135], [.09, .135], [.085, .11], [0, .11]], 26), { kind: KIND.ceramic, color: 0x4d3a2d, m });
  for (let i = 0; i < (low ? 16 : 28); i++) { const a = r() * 6.283, h = .1 + r() * .2, e = .05 + r() * .13, p = V3(-2.3 + Math.cos(a) * e, y + .12 + h, WALL.z + .16 + Math.sin(a) * e * .7); T.add(pipe([[-2.3, y + .11, WALL.z + .13], [-2.3 + Math.cos(a) * e * .4, y + .12 + h * .7, WALL.z + .14], p], .002, 6, 4), { kind: KIND.leaf, color: 0x4d5a26, uv: [1, 1] }); leaf(T, place(p.x, p.y, p.z, -1.2 + r(), a, (r() - .5) * 1.2, .1 + r() * .04), 1, HIDE[Math.floor(r() * 4)]); }
  const s = place(.86, y, WALL.z + .11);                  // candle holder
  T.add(lathe([[0, 0], [.04, 0], [.052, .006], [.062, .04], [.06, .08], [.052, .1], [.049, .1], [.055, .08], [.056, .04], [.046, .012], [0, .01]], 40), { kind: KIND.candle, color: 0xffa443, m: s, uv: null, move: false, paint: null });
  T.add(new THREE.CylinderGeometry(.036, .036, .045, 20), { kind: KIND.led, color: 0x2a1205, m: s.clone().multiply(place(0, .034, 0)) });
}
export { foot, cushion };
