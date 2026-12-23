// Gears: their shape, chain and rotation. Meshing: distance between the centers = sum of the radii,
// ratio of the speeds = ratio of the teeth, a tooth of one wheel falls into the gap of the other.
import * as THREE from 'three';
import { Assemble, KIND, slab, lathe, circle, place, arcProfile } from './geo.js';

const D2 = Math.PI * 2;
export const BRASS = 0xb98d4e, GOLDEN = 0xd6a552, BRONZE = 0x80603a;

export function toothOutline(z, m, r = m * z / 2) {
  const q = [], p = D2 / z, tipR = r + m * .92, under = r - m * 1.12, h = (k) => p * .25 * .93 * k;
  for (let i = 0; i < z; i++) {
    const a = i * p;
    for (const [R, b] of [[under, -h(1.36)], [r - m * .35, -h(1.12)], [r + m * .3, -h(.86)], [tipR, -h(.54)], [tipR, h(.54)], [r + m * .3, h(.86)], [r - m * .35, h(1.12)], [under, h(1.36)]])
      q.push([R * Math.cos(a + b), R * Math.sin(a + b)]);
  }
  return q;
}
// holes between the spokes
function holes(n, r0, r1, w) {
  const T = [];
  for (let k = 0; k < n; k++) {
    const a0 = k / n * D2, a1 = (k + 1) / n * D2, q = [], side = (r, f) => Math.asin(Math.min(.95, w * f / 2 / r)), N = 12;
    const rr = (r1 - r0) * .10;   // the corners are rounder
    q.push([r0 + rr, a0 + side(r0 + rr, 1.25)], [r1 - rr, a0 + side(r1 - rr, .9)]);
    for (let i = 0; i <= N; i++) q.push([r1, a0 + side(r1, .9) + rr * .8 / r1 + (a1 - a0 - 2 * side(r1, .9) - rr * 1.6 / r1) * i / N]);
    q.push([r1 - rr, a1 - side(r1 - rr, .9)], [r0 + rr, a1 - side(r0 + rr, 1.25)]);
    for (let i = 0; i <= 6; i++) q.push([r0, a1 - side(r0, 1.25) - rr * .8 / r0 - (a1 - a0 - 2 * side(r0, 1.25) - rr * 1.6 / r0) * i / 6]);
    T.push(q.map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]));
  }
  return T;
}
const cache = new Map();
export function wheelGeo({ z, m, d = .2, spoke = 6, color = BRASS }) {
  const title = [z, m, d, spoke, color].join();
  if (cache.has(title)) return cache.get(title);
  const r = m * z / 2, Y = new Assemble(), rr = r - m * 1.12 - Math.max(.05, r * .10), r0 = Math.max(.1, r * .20), equal = r > .42;
  Y.add(slab(toothOutline(z, m), equal ? holes(spoke, r0, rr, r * .15) : [circle(r * .32, 20)], d, Math.min(.014, m * .16)), color, KIND.toothed);
  const flattened = (l, c, zz, s = 1) => Y.add(lathe(l, 56), c, KIND.brass, place(0, 0, zz, s * Math.PI / 2, 0, 0));
  if (equal) {
    for (const s of [1, -1]) {   // raised rim and hub
      flattened([[rr + .008, 0], [rr + .02, .022], [r - m * 1.35, .022], [r - m * 1.25, 0]], color, s * d / 2, s);
      flattened([[r0 * 1.02, 0], [r0 * .98, .05], [r0 * .72, .06], [r0 * .66, .13], [r0 * .5, .16], ...arcProfile(r0 * .42, .17, 8, 0, Math.PI / 2, .8)], GOLDEN, s * d / 2, s);
    }
    for (let k = 0; k < spoke; k++) { Y.add(lathe([[.032, 0], [.03, .02], [.018, .03], [0, .032]], 12), GOLDEN, KIND.brass, place(Math.cos(k / spoke * D2) * (rr + r) * .47, Math.sin(k / spoke * D2) * (rr + r) * .47, d / 2 + .018, Math.PI / 2)); }
  } else flattened([[r * .36, -d - .08], [r * .36, .04], [r * .30, .07], [0, .09]], GOLDEN, d / 2);
  const g = Y.ready(); cache.set(title, g);
  return g;
}

// chain: [{ id, z, parent?, side?(degrees), x?, y? }]. The root has x and y, the others mesh with their parent at the side angle.
export function buildChain(l, m, phase0 = 0) {
  const B = {};
  const q = l.map((o) => {
    const g = { ...o, m, r: m * o.z / 2 };
    if (o.parent) {
      const a = B[o.parent], f = o.side * Math.PI / 180;
      g.x = a.x + Math.cos(f) * (a.r + g.r); g.y = a.y + Math.sin(f) * (a.r + g.r); g.f = f; g.ot = a;
    }
    return (B[o.id] = g);
  });
  // tooth: by how many teeth the root wheel has moved. Every wheel moves by the same number of teeth.
  const angle = (tooth) => {
    for (const g of q) {
      if (!g.ot) { g.a = phase0 + tooth * D2 / g.z; continue; }
      const p = (g.f - g.ot.a) * g.ot.z / D2;
      g.a = g.f + Math.PI - (.5 - p) * D2 / g.z;
    }
    return q;
  };
  angle(0);
  return { q, angle };
}
// check: for every pair the error of the distance and of the tooth-to-gap phase (in shares of a tooth)
export function meshing(Z) {
  return Z.q.filter((g) => g.ot).map((g) => {
    const o = g.ot, s = (g.f - o.a) * o.z / D2 + (g.f + Math.PI - g.a) * g.z / D2 - .5;
    return { pair: o.id + '-' + g.id, distance: Math.abs(Math.hypot(g.x - o.x, g.y - o.y) - g.r - o.r), phase: Math.abs(s - Math.round(s)), a: g.a, oa: o.a, z: g.z, ownBid: o.z };
  });
}
export function gearTrain(l, m, mat, { zz = 0, d = .2, phase = 0, shadow = true, layer = 0 } = {}) {
  const Z = buildChain(l, m, phase), G = new THREE.Group(), M = Z.q.map((g) => {
    const o = new THREE.Mesh(wheelGeo({ z: g.z, m, d, spoke: g.spoke, color: g.color }), mat);
    o.position.set(g.x, g.y, zz); o.castShadow = o.receiveShadow = shadow; o.layers.set(layer); G.add(o);
    return o;
  });
  return { Z, G, update(t) { Z.angle(t).forEach((g, i) => { M[i].rotation.z = g.a; }); } };
}
