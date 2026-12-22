// Builders of the houses, the church and the trees (unit: meter, front at +z)
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { Kit, cushion, T } from './kit.js';

const icicle = new THREE.ConeGeometry(.5, 1, 6, 1), cylinder = new THREE.CylinderGeometry(.5, .5, 1, 14), globe = new THREE.SphereGeometry(.5, 12, 8);
export const GEO = { icicle, cylinder, globe };

// window: deep frame, cross bars, sill, snow, shutters
export function window(Y, x, y, z, w, h, o = {}) {
  const { turn = 0, casing = '#4a2c18', shutters = null, us = .6, k = false, bars = [2, 3] } = o, raw = Y.base.clone();
  Y.base.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
  Y.box(w, h, .03, T.GLASS, '#ffd9a0', [0, 0, .02], undefined, us, 0);
  const r = .09; for (const s of [-1, 1]) { Y.box(r, h + r * 2, .14, T.WOOD, casing, [s * (w + r) / 2, 0, .05], undefined, us); Y.box(w, r, .14, T.WOODX, casing, [0, s * (h + r) / 2, .05], undefined, us); }
  for (let i = 1; i < bars[0]; i++) Y.box(.035, h, .05, T.WOOD, casing, [w * (i / bars[0] - .5), 0, .05], undefined, us, 0);
  for (let i = 1; i < bars[1]; i++) Y.box(w, .035, .05, T.WOODX, casing, [0, h * (i / bars[1] - .5), .05], undefined, us, 0);
  Y.box(w + .42, .08, .28, T.WOODX, casing, [0, -h / 2 - .13, .1], undefined, us);
  Y.add(cushion(w + .38, .13, .26, { a: k ? 4 : 10, b: 2, c: k ? 2 : 4, seed: us * 9 }), T.SNOW, '#ffffff', [0, -h / 2 - .035, .12]);
  if (shutters) for (const s of [-1, 1]) { const a = s * .22, X = s * (w / 2 + r + w * .24); Y.box(w * .46, h + .08, .05, T.PAINT, shutters, [X, 0, .1], [0, -a, 0], us); if (!k) for (const q of [-1, 0, 1]) Y.box(w * .4, .06, .03, T.PAINT, shutters, [X, q * h * .36, .14], [0, -a, 0], us); }
  Y.base.copy(raw);
}
// wall lamp
export function lantern(Y, x, y, z, m = 1) {
  Y.box(.05, .05, .3 * m, T.COPPER, '#3a2a1c', [x, y + .3 * m, z + .12 * m], undefined, .5, 0);
  Y.box(.15 * m, .22 * m, .15 * m, T.GLOW, '#ffb45a', [x, y + .06 * m, z + .25 * m], undefined, .5);
  for (const a of [-1, 1]) for (const b of [-1, 1]) Y.box(.025 * m, .27 * m, .025 * m, T.COPPER, '#2a1d14', [x + a * .085 * m, y + .06 * m, z + (.25 + b * .085) * m], undefined, .5, 0);
  Y.add(new THREE.ConeGeometry(.17 * m, .13 * m, 4, 1), T.COPPER, '#2a1d14', [x, y + .25 * m, z + .25 * m], [0, Math.PI / 4, 0]); Y.box(.2 * m, .03 * m, .2 * m, T.COPPER, '#2a1d14', [x, y - .08 * m, z + .25 * m], undefined, .5, 0);
}
export function house(Y, o = {}) {
  const { w = 6, d = 7, h = 5, roof = 3.6, wall = '#b99a78', kind = T.PLASTER, wood = '#3b2415', roofColor = '#5a3a2c', seed = 1, tiers = 2, timbered = true, shutters = '#7a2a20', k = false, door = true, snow = .32, side = true } = o;
  const R = mulberry32(seed * 977 + 5), W = w / 2;
  // body: a five-sided profile
  const sh = new THREE.Shape(); sh.moveTo(-W, 0); sh.lineTo(W, 0); sh.lineTo(W, h); sh.lineTo(0, h + roof); sh.lineTo(-W, h); sh.closePath();
  Y.add(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), kind, wall, [0, 0, -d], undefined, 1, R());
  Y.box(w + .24, .75, d + .24, T.STONE, '#8d8580', [0, .3, -d / 2], undefined, R(), .1);
  const qh = h / tiers, z = .04;
  if (timbered) { // timber frame
    const B = (x, y, L, a, q = .2) => Y.box(q, L, .14, T.WOOD, wood, [x, y, z], [0, 0, a], R(), .14);
    for (const s of [-1, 1]) B(s * (W - .1), h / 2 + .3, h - .5, 0, .24);
    for (let i = 1; i <= tiers; i++) Y.box(w + .1, .24, .2, T.WOODX, wood, [0, qh * i, z], undefined, R());
    const n = Math.max(2, Math.round(w / 1.9)); for (let q = 0; q < tiers; q++) for (let i = 1; i < n; i++) B(-W + w * i / n, qh * (q + .5) + .1, qh - .25, 0);
    for (let q = 1; q < tiers; q++) for (const s of [-1, 1]) B(s * (W - w / n / 2), qh * (q + .5), Math.hypot(w / n, qh) * .82, s * Math.atan2(w / n, qh), .15);
    B(0, h + roof * .42, roof * .8, 0); Y.box(w * .52, .2, .16, T.WOODX, wood, [0, h + roof * .46, z], undefined, R());
    for (const s of [-1, 1]) B(s * w * .2, h + roof * .24, roof * .46, s * .5, .15);
    if (side) for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) Y.box(.12, h - .4, .22, T.WOOD, wood, [s * (W + .02), h / 2 + .3, -d * i / 4 + (i ? 0 : -.12)], undefined, R(), .12);
  }
  // windows
  const n = Math.max(1, Math.round(w / 2.3)), dx = w / n, ey = Math.floor(n / 2);
  for (let q = 0; q < tiers; q++) for (let i = 0; i < n; i++) { if (q === 0 && door && i === ey) continue; const x = -W + dx * (i + .5); window(Y, x, qh * (q + .55) + .12, .06, Math.min(.95, dx * .42), Math.min(1.3, qh * .5), { shutters, us: R() < .16 ? .1 : .3 + R() * .7, k, casing: wood }); }
  window(Y, 0, h + roof * .3, .06, .7, .8, { us: .35 + R() * .6, k, bars: [2, 2], casing: wood });
  if (side) for (const s of [-1, 1]) for (let q = 0; q < tiers; q++) for (let i = 0; i < 2; i++) window(Y, s * (W + .04), qh * (q + .55) + .12, -d * (.3 + .4 * i), .85, Math.min(1.2, qh * .5), { turn: s * Math.PI / 2, us: R() < .2 ? .1 : .3 + R() * .7, k, casing: wood });
  if (door) { const x = -W + dx * (ey + .5); Y.box(1.15, 2.15, .12, T.WOOD, '#5b2c1a', [x, 1.25, .05], undefined, R()); for (const s of [-1, 1]) Y.box(.16, 2.4, .24, T.WOOD, wood, [x + s * .66, 1.3, .08]); Y.box(1.6, .2, .3, T.WOODX, wood, [x, 2.5, .1]); Y.box(.42, .42, .06, T.GLASS, '#ffd9a0', [x, 1.8, .11], undefined, .9, 0); Y.box(1.7, .2, .7, T.STONE, '#8d8580', [x, .1, .4]); Y.add(globe, T.COPPER, '#c99a4a', [x + .4, 1.15, .15], undefined, .09);
    Y.add(cushion(1.9, .22, .62, { a: k ? 4 : 10, b: 2, c: 4, seed: seed + 3 }), T.SNOW, '#fff', [x, 2.7, .28]); lantern(Y, x + .95, 1.9, .08); }
  // roof: two slanted boards, a cushion of snow, edge boards, icicles
  const L = Math.hypot(W, roof) + .75, al = Math.atan2(roof, W), D = d + 1.1, zc = -d / 2 + .05;
  for (const s of [-1, 1]) {
    const cx = s * (W / 2 + .2), cy = h + roof / 2 - .2 * roof / W + .1;
    Y.box(L, .16, D, T.ROOF, roofColor, [cx, cy, zc], [0, 0, -s * al], R(), .1);
    const nx = Math.sin(al) * s, ny = Math.cos(al), q = snow * (1 + .25 * R());
    if (k) Y.add(cushion(L + .12, q, D + .14, { a: 9, b: 3, c: 9, waves: .3, seed: seed * 2 + s }), T.SNOW, '#ffffff', [cx + nx * (q / 2 + .05), cy + ny * (q / 2 + .05), zc], [0, 0, -s * al]);
    // the snow has slid down in places: the tiles show through
    else for (const [m, b, n, qa] of [[-.36, .24, 1, 1], [-.02, .30, 2, .62], [.37, .25, 1, 1.25]]) for (let i = 0; i < n; i++) {
      const l = D / n * (n > 1 ? .62 + .22 * R() : 1.01), z = zc + (n > 1 ? (i + .5) / n * D - D / 2 + (R() - .5) * D / n * .25 : 0), e = L * b * (.85 + .3 * R()), f = q * qa, w0 = L * m + (R() - .5) * .3;
      Y.add(cushion(e, f, l, { a: 9, b: 3, c: n > 1 ? 14 : 28, waves: .55, r: .5, seed: seed * 2 + s + i * 3 + m * 9 }), T.SNOW, '#ffffff', [cx + s * Math.cos(al) * w0 + nx * (f * .32 + .05), cy - Math.sin(al) * w0 + ny * (f * .32 + .05), z], [0, 0, -s * al]); }
    Y.box(L, .26, .09, T.WOODX, wood, [cx, cy - .06, zc + D / 2], [0, 0, -s * al], R(), .1);
    if (!k) { const ex = s * (W + .6 * Math.cos(al)), eyy = h - .6 * Math.sin(al); for (let i = 0; i < d * 3; i++) { const l = .1 + R() * R() * .55; Y.add(icicle, T.PAINT, '#cfe4f5', [ex + s * .04, eyy - l / 2 + .02, zc + (R() - .5) * D], [Math.PI, 0, 0], [.05, l, .05]); }
      for (let i = 0; i < w * 2.2; i++) { const u = R(), l = .08 + R() * R() * .4; Y.add(icicle, T.PAINT, '#cfe4f5', [s * (W + .5) * (1 - u), h - .42 * roof / W + (roof + .3) * u - l / 2 - .02, zc + D / 2 + .02], [Math.PI, 0, 0], [.045, l, .045]); } }
  }
  Y.add(cushion(.7, snow * .8, D + .1, { a: 4, b: 3, c: k ? 6 : 22, r: .5, seed: seed + 11 }), T.SNOW, '#fff', [0, h + roof + .3, zc]);
  // chimney
  const mx = W * .45 * (R() < .5 ? -1 : 1), my = h + roof * .55 + .9; Y.box(.75, 2.2, .75, T.STONE, '#7d6258', [mx, my, -d * .6], undefined, R(), .08); Y.box(.92, .16, .92, T.STONE, '#8d8580', [mx, my + 1.1, -d * .6]); Y.add(cushion(.96, .24, .96, { a: 5, b: 3, c: 5, seed }), T.SNOW, '#fff', [mx, my + 1.28, -d * .6]);
  return { chimney: new THREE.Vector3(mx, my + 1.4, -d * .6) };
}
export function church(Y) {
  const D = '#cbb9a4', T1 = '#54616e';
  house(Y, { w: 6, d: 10, h: 4.6, roof: 4, wall: D, kind: T.STONE, timbered: false, k: true, door: false, tiers: 1, shutters: null, roofColor: T1, seed: 41, side: true });
  Y.box(3.4, 11, 3.4, T.STONE, D, [0, 5.5, 1.2], undefined, .3, .04); Y.box(3.8, .35, 3.8, T.STONE, '#a99a8a', [0, 11, 1.2]); Y.box(3.7, .25, 3.7, T.STONE, '#a99a8a', [0, 7.2, 1.2]);
  Y.add(new THREE.ConeGeometry(2.55, 7.6, 4, 1), T.ROOF, T1, [0, 14.9, 1.2], [0, Math.PI / 4, 0]); Y.add(new THREE.ConeGeometry(2.0, 5.2, 4, 3), T.SNOW, '#fff', [-.12, 16.3, 1.2], [0, Math.PI / 4, .03]);
  Y.box(.12, 1.7, .12, T.COPPER, '#e0b050', [0, 19.4, 1.2], undefined, .5, 0); Y.box(.8, .12, .12, T.COPPER, '#e0b050', [0, 19.6, 1.2], undefined, .5, 0);
  for (const [a, x, z] of [[0, 0, 2.92], [Math.PI / 2, 1.72, 1.2], [-Math.PI / 2, -1.72, 1.2]]) { window(Y, x, 9.1, z, .9, 1.9, { turn: a, us: .95, k: true }); window(Y, x, 5.2, z, .7, 1.3, { turn: a, us: .8, k: true }); }
  Y.box(1.5, 2.6, .2, T.WOOD, '#5b2c1a', [0, 1.3, 2.95]); Y.add(cylinder, T.GLASS, '#ffd9a0', [0, 3.4, 2.92], [Math.PI / 2, 0, 0], [1.1, .1, 1.1], .95);
}
// miniature spruce: sawtooth skirts with snow on the tips
export function smallTree(seed = 1, tiers = 7, teeth = 11) {
  const Y = new Kit(), R = mulberry32(seed * 131); Y.box(.32, 1.4, .32, T.WOOD, '#3a2618', [0, .6, 0], undefined, .5, 0);
  for (let q = 0; q < tiers; q++) {
    const u = q / tiers, r = 1.75 * Math.pow(1 - u, .85) + .22, y0 = .75 + u * 5.6, hh = 1.75 - u * .7, P = [], N = [], I = [], a0 = R() * 6;
    for (let i = 0; i <= teeth * 2; i++) { const a = a0 + i % (teeth * 2) / (teeth * 2) * 6.2832, tip = i % 2 === 0, j = tip ? 1 + .16 * Math.sin(i * 7.7 + q * 3 + seed) : .62, c = Math.cos(a), s = Math.sin(a); for (const [k, yy] of [[.06, hh], [.5, hh * .48], [1, tip ? -.12 : .1]]) { P.push(c * r * (k === 1 ? j : k * (tip ? 1.1 : .8)), y0 + yy, s * r * (k === 1 ? j : k * (tip ? 1.1 : .8))); N.push(c * .75, .62, s * .75); } }
    for (let i = 0; i < teeth * 2; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = a + 1, c = a + 3, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); Y.add(g, T.LEAF, '#17342f', undefined, undefined, 1, q / tiers);
  }
  return Y.geo();
}
