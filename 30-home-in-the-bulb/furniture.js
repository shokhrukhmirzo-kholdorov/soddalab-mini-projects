// Armchair, the knitted throw and the pillow on it, side table, coffee table
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { KIND, V3, place, cushion, box, lathe, wipe, pipe, foot, surface } from './geometry.js';

export const TABLE = { x: .86, z: -.2, y: .52 };         // the side table that holds the bulb
const LEATHER = 0x96532b, OIL = 0x5c3d26, IP = 0xb9a184;
const manual = (z) => .585 + .05 * ease(.3, -.34, z);        // top line of the armrest
const outer = (y) => .43 + .035 * ease(.25, .6, y);      // outer face of the armrest (wider towards the top)

export function armchair(T) {
  const shadow = (p, n, c) => c.multiplyScalar(lerp(.5, 1, ease(-.06, .05, p.y)));
  T.add(cushion(.7, .15, .7, .035, [10, 4, 10]), { kind: KIND.leather, color: 0x743f20, m: place(0, .275, .0) });
  // seat cushion: raised in the middle, rounded at the front
  T.add(cushion(.59, .15, .66, .055, [22, 8, 22], (p) => { const k = Math.max(0, 1 - (p.x / .3) ** 2) * Math.max(0, 1 - (p.z / .34) ** 2); if (p.y > 0) p.y += .026 * k; p.y -= .012 * ease(.2, .36, p.z); }), { kind: KIND.leather, color: LEATHER, m: place(0, .405, .045), paint: (p, n, c) => c.multiplyScalar(lerp(.42, 1, ease(-.36, -.14, p.z)) * lerp(.6, 1, ease(.3, .24, Math.abs(p.x)))) });
  for (const y of [.458, .345]) T.add(pipe([[-.27, y, .36], [-.1, y + .002, .374], [.1, y + .002, .374], [.27, y, .36], [.288, y, .3], [.29, y, 0]].map((p) => V3(p[0], p[1], p[2] + .002)), .0065, 60, 6), { kind: KIND.leather, color: 0x5e311a });
  // back: buttoned dimples with slanted folds between them
  const btn = []; for (let j = 0; j < 2; j++) for (let i = 0; i < (j ? 2 : 3); i++) btn.push([(i - (j ? .5 : 1)) * .19, j ? .03 : .16]);
  T.add(cushion(.72, .66, .17, .07, [44, 36, 8], (p) => {
    p.x *= 1 + .05 * ease(-.3, .33, p.y); p.y += .022 * Math.cos(p.x * 4.2) * ease(.1, .33, p.y);
    if (p.z > .02) { let b = .02 * (1 - (p.x / .36) ** 2); for (const [x, y] of btn) { const dx = p.x - x, dy = p.y - y, r = Math.hypot(dx, dy); b -= .03 * Math.exp(-r * r / .0013); const turn = Math.abs(Math.abs(dx) - Math.abs(dy) * .75); b -= .011 * Math.exp(-turn * turn / .00012) * ease(.24, .03, r); } p.z += b; }
  }), { kind: KIND.leather, color: LEATHER, m: place(0, .73, -.325, -.2), paint: (p, n, c) => { let k = lerp(.5, 1, ease(-.3, -.1, p.y)); for (const [x, y] of btn) k *= 1 - .4 * Math.exp(-((p.x - x) ** 2 + (p.y - y) ** 2) / .0011) * (p.z > 0 ? 1 : 0); c.multiplyScalar(k); } });
  for (const [x, y] of btn) T.add(new THREE.SphereGeometry(.0125, 10, 6), { kind: KIND.leather, color: 0x6d391d, m: new THREE.Matrix4().multiplyMatrices(place(0, .73, -.325, -.2), place(x, y, .077, 0, 0, 0, V3(1, 1, .5))) });
  for (const s of [-1, 1]) {
    T.add(cushion(.125, .42, .76, .05, [8, 14, 22], (p) => { const Y = p.y + .39; p.y += (manual(p.z) - .6) * ease(-.15, .2, p.y); p.x += (outer(Y) - .4305) * ease(-.02, .06, p.x + .02) + .012 * ease(0, .2, p.y); p.z += .022 * ease(-.2, .16, p.y) * ease(.1, .38, p.z) - .05 * ease(.05, .21, p.y) * ease(.2, .38, p.z) * ease(.1, .21, p.y); }),
      { kind: KIND.leather, color: LEATHER, m: place(s * .368, .39, .0, 0, 0, 0, V3(s, 1, 1)), paint: (p, n, c) => { shadow(p, n, c.multiplyScalar(1)); if (n.x < -.5) c.multiplyScalar(lerp(.5, 1, ease(.04, .16, p.y))); } });
    T.add(pipe([[s * .315, .2, .386], [s * .32, .5, .4], [s * .345, .572, .386], [s * .4, .578, .384], [s * .44, .52, .396], [s * .425, .2, .386]], .005, 50, 6), { kind: KIND.leather, color: 0x5e311a });
    T.add(foot([s * .3, .215, .29], [s * .345, 0, .36], .023, .012), { kind: KIND.wood, color: OIL }); T.add(foot([s * .29, .215, -.28], [s * .33, 0, -.37], .023, .012), { kind: KIND.wood, color: OIL });
  }
}

// the throw goes over the right armrest and hangs almost to the floor; tassels at the bottom
export function throwBlanket(T, low) {
  const L = 1.06, W = .37, path = (s, z, o) => {          // s: metres along the yarn
    const a = manual(z) + .017, inside = .29, tx = .372, R = outer(.55) + .02;
    if (s < .2) { const k = s / .2; o.set(lerp(.235, inside - .012, k), .487 + .006 * k + .012 * ease(.12, 0, s), z); }
    else if (s < .33) { const k = (s - .2) / .13; o.set(inside - .006 * k, lerp(.5, a - .035, k), z); }
    else if (s < .5) { const k = (s - .33) / .17 * Math.PI; o.set(tx - Math.cos(k) * (tx - inside + .006 + (R - tx - (tx - inside + .006)) * ease(0, Math.PI, k)), a - .035 + Math.sin(k) * .042, z); }
    else { const h = s - .5, Y = a - .035 - h; o.set(Math.max(outer(Y), .43) + .02 + .035 * ease(.1, .5, h), Y, z); }
  };
  const f = (u, v, o) => {
    const s = v * L, z0 = (u - .5) * W + .165; path(s, Math.max(-.02, Math.min(.35, z0)), o); const os = ease(.45, L, s);
    o.z = lerp(z0, .165 + (z0 - .165) * (1.0 + .16 * os), 1) + .03 * os * Math.sin(v * 5.); const b = Math.sin(u * 17 + v * 3) * .55 + Math.sin(u * 31 - v * 4 + 1) * .3; o.x += b * (.005 + .017 * os) + .008 * os; if (s < .45) o.y += Math.max(0, b) * .008; else o.x = Math.max(o.x, Math.max(outer(o.y), .43) + .012);
    o.y += .02 * os * Math.sin(u * 6 + .6);
  };
  const g = surface(f, low ? 34 : 60, low ? 54 : 100), P = g.attributes.position, N = g.attributes.normal, t = g.attributes.uv;   // the columns stand out: the knit shows from the edge too
  for (let k = 0; k < P.count; k++) { const u = t.getX(k) * 11, h = Math.sqrt(Math.abs(Math.sin(u * Math.PI))) * .008; P.setXYZ(k, P.getX(k) + N.getX(k) * h, P.getY(k) + N.getY(k) * h, P.getZ(k) + N.getZ(k) * h); }
  T.add(g, { kind: KIND.textile, color: IP, uv: [11, 27], move: false });
  const o = V3(), n = low ? 16 : 26; for (let i = 0; i < n; i++) { f((i + .5) / n, 1, o); const r = T.r, l = .07 + r() * .03, e = (r() - .5) * .02; T.add(pipe([[o.x, o.y + .012, o.z], [o.x + .003, o.y - l * .4, o.z + e * .5], [o.x + .006 + e * .4, Math.max(.022, o.y - l), o.z + e]], .0052, 5, 5), { kind: KIND.textile, color: 0xb59c7e, uv: [2, 5] }); }
}

export function throwPillow(T, m, o = .37, color = 0xc2ac92) {
  T.add(cushion(o, o, .13, .05, [22, 22, 8], (p) => { const e = (Math.abs(p.x) / (o / 2)) ** 2.4, f = (Math.abs(p.y) / (o / 2)) ** 2.4; p.z *= (1 - .72 * Math.max(e, f)) * 1.25; p.x *= 1 - .055 * (1 - f); p.y *= 1 - .055 * (1 - e); p.z += .006 * Math.sin(p.x * 23 + 1) * Math.cos(p.y * 19); }), { kind: KIND.boucle, color, m });
  const c = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), k = 1 / Math.max(Math.abs(x), Math.abs(y)) ** .82, q = o * .478; const e = Math.min(1, Math.abs(x * k)) ** 2.4, f = Math.min(1, Math.abs(y * k)) ** 2.4; c.push(V3(x * k * q * (1 - .04 * (1 - f)), y * k * q * (1 - .04 * (1 - e)), 0)); }
  T.add(pipe(c, .0055, 90, 6, true), { kind: KIND.boucle, color: 0xa89176, m });
}

export function sideTable(T) {
  const { x, z, y } = TABLE, m = place(x, 0, z);
  T.add(lathe([[0, y], [.225, y], [.233, y - .003], [.237, y - .012], [.234, y - .022], [.226, y - .027], [0, y - .028]], 56), { kind: KIND.wood, color: 0x5a3a20, white: 'x', m });
  T.add(lathe([[.17, y - .028], [.17, y - .06], [.16, y - .06], [.16, y - .028]], 36), { kind: KIND.wood, color: 0x4d3420, m });
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + .5; T.add(foot([Math.cos(a) * .145, y - .03, Math.sin(a) * .145], [Math.cos(a) * .215, 0, Math.sin(a) * .215], .018, .011), { kind: KIND.wood, color: 0x5c3d26, m }); }
}

export const vase = (T, m, b, color) => T.add(lathe([...wipe([[0, 0], [.03, 0], [.045, .008], [.068, .05], [.07, .09], [.05, .13], [.027, .155], [.026, .172], [.034, .182]], 3), [.03, .183], [.022, .17], [.022, .15]], 30), { kind: KIND.ceramic, color, m: m.clone().scale(V3(b, b, b)) });

export function coffeeTable(T, low) {
  const m = place(-1.1, 0, 1.05), y = .4;
  T.add(lathe([[0, y], [.37, y], [.38, y - .004], [.384, y - .014], [.38, y - .026], [.368, y - .032], [0, y - .032]], 64), { kind: KIND.wood, color: 0x724d2e, white: 'x', m });
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .6; T.add(foot([Math.cos(a) * .27, y - .03, Math.sin(a) * .27], [Math.cos(a) * .34, 0, Math.sin(a) * .34], .023, .014), { kind: KIND.wood, color: 0x553823, m }); }
  book(T, m.clone().multiply(place(-.06, y, .12, 0, .22)), .24, .17, .026, 0x7b6a56); book(T, m.clone().multiply(place(-.055, y + .026, .125, 0, .12)), .22, .16, .022, 0xa38d70);
  // mug
  const k = m.clone().multiply(place(.18, y, .1, 0, -.5));
  T.add(lathe([[0, .004], [.03, .001], [.036, .006], [.0385, .04], [.039, .085], [.037, .088], [.0345, .085], [.034, .03], [0, .022]], 32), { kind: KIND.ceramic, color: 0xa79a89, m: k });
  T.add(pipe([[.036, .07, 0], [.055, .073, 0], [.066, .055, 0], [.06, .032, 0], [.037, .022, 0]], .0055, 20, 8), { kind: KIND.ceramic, color: 0xa79a89, m: k }); T.add(lathe([[0, .074], [.0345, .074]], 20), { kind: KIND.ceramic, color: 0x2a1408, m: k });
  // vase with blossoming branches
  const g = m.clone().multiply(place(-.1, y, -.13)); vase(T, g, 1.05, 0xb09a83); const r = T.r;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283 + r() * .5, e = .1 + r() * .16, h = .26 + r() * .2, N = [[0, .12, 0], [Math.cos(a) * .02, .2, Math.sin(a) * .02], [Math.cos(a) * e * .55, .2 + h * .5, Math.sin(a) * e * .55], [Math.cos(a) * e, .2 + h, Math.sin(a) * e]], c = new THREE.CatmullRomCurve3(N.map((p) => V3(...p)));
    T.add(new THREE.TubeGeometry(c, 12, .0022, 5), { kind: KIND.wood, color: 0x3d2415, m: g });
    for (let j = 0; j < (low ? 9 : 14); j++) { const p = c.getPoint(.42 + .58 * j / 13 * (low ? 1.5 : 1)), b = r() * 6.283, l = .012 + r() * .022, q = p.clone().add(V3(Math.cos(b) * l, .008 + r() * .014, Math.sin(b) * l)); T.add(pipe([p, p.clone().lerp(q, .5), q], .0012, 3, 4), { kind: KIND.wood, color: 0x3d2415, m: g }); flower(T, q, .0085 + r() * .006, g, low); }
  }
}
function flower(T, p, s, m, low) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + T.r() * .4; T.add(new THREE.SphereGeometry(s * .62, low ? 5 : 6, low ? 3 : 4), { kind: KIND.ceramic, color: i % 5 ? 0xe9dccb : 0xf4e8d2, m: m.clone().multiply(place(p.x + Math.cos(a) * s * .62, p.y + (i % 2) * s * .3, p.z + Math.sin(a) * s * .62, 0, 0, 0, V3(1, .8, 1))) }); } T.add(new THREE.SphereGeometry(s * .3, 5, 4), { kind: KIND.ceramic, color: 0xc08a3a, m: m.clone().multiply(place(p.x, p.y + s * .35, p.z)) }); }

// m: lower centre of the book; when it lies flat the cover faces up along y
export function book(T, m, w, d, h, color) {
  T.add(box(w, .003, d, .0014), { kind: KIND.paper, color, m: m.clone().multiply(place(0, .0015, 0)) }); T.add(box(w, .003, d, .0014), { kind: KIND.paper, color, m: m.clone().multiply(place(0, h - .0015, 0)) });
  T.add(cushion(.006, h, d, .0028, [2, 5, 2]), { kind: KIND.paper, color, m: m.clone().multiply(place(-w / 2, h / 2, 0)) }); T.add(box(w - .012, h - .006, d - .014, .001), { kind: KIND.paper, color: 0xcdbd9e, m: m.clone().multiply(place(-.001, h / 2, 0)) });
}

export function carpet(T, low) {                          // round, thick rug with an uneven edge
  const R = 1.32, g = surface((u, v, o) => { const a = u * 6.28319, r = v * (R + .012 * Math.sin(a * 23) + .008 * Math.sin(a * 41 + 1)), c = Math.max(0, (v - .965) / .035); o.set(Math.cos(a) * r, .021 * Math.sqrt(Math.max(0, 1 - c * c)) + .0025 * Math.sin(r * 60 + Math.sin(a * 3) * 2) * (1 - c), Math.sin(a) * r); }, low ? 90 : 170, low ? 34 : 64);
  T.add(g, { kind: KIND.boucle, color: 0xb39a7c, m: place(.05, .002, .3) });
}
