// The board, in millimeters (100 x 70). The same geometry becomes the city:
// copper traces are streets, capacitors are towers, chips are blocks.
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { circle, roundedBox, prism, disk, traceShape, roundCorners, offsetLine, leg, put, merge } from './shapes.js';
import { DIODE } from './materials.js';

export const PW = 100, PD = 70;
// x, z, radius, height
export const CAPACITORS = [[-36, -22.5, 5, 13], [-24.5, -23.5, 5, 15], [-13.5, -21.6, 3.3, 9], [-5, -26, 4, 12], [6, -23, 3.3, 9.5], [20, -28.5, 3.6, 10.5], [45, -25, 3.6, 12],
  [-31, 14, 5, 13], [-42, 19.5, 4.4, 10.5], [44, 13, 3, 8], [15, 13.5, 2.6, 7], [-46.2, -14.5, 2.4, 7.5]];
// x, z, body length (x), width (z), legs, height
const SOIC = [[-37, -13.6, 9.6, 3.9, 8, 1.9], [-3.5, -17.6, 9.6, 3.9, 8, 1.9], [13.5, -18.2, 5, 3.9, 4, 1.7], [-36.5, 4, 9.6, 3.9, 8, 1.9], [-11.5, 27, 15, 7.4, 12, 2.6],
  [10.5, 26, 13, 7.4, 10, 2.6], [26, 2.4, 5, 3.9, 4, 1.7], [31, -21.5, 5, 3.9, 4, 1.7], [46, -4, 3, 3.9, 2, 1.7]];
export const QUAD_CHIP = { x: -2, z: 8.6, w: 14.4, h: 2, n: 16, step: .84 };
const QUARTZ = [25, 20.5], HOLES = [[-46, -31], [46, -31], [-46, 31], [46, 31]];
const COILS = [[-23.5, 27.5, 4.6], [36, 7, 3.6], [-27, -10.2 + 13.6, 3.2], [37.5, 27, 4.2], [-46, 7, 3.4], [-34, 28.5, 3.4]];
// main street: two bundles of copper traces lead to the tower at the diode
export const MAIN_A = [[-50, -7.6], [-29, -7.6], [-25, -11.6], [24.2, -11.6]], MAIN_B = [[-50, -1.8], [-17, -1.8], [-12.4, -6.4], [24.2, -6.4]];

const R = 4, GX = PW * R, GZ = PD * R;
function occupancy() {   // map of taken places, .25 mm
  const a = new Uint8Array(GX * GZ), ix = (x, z) => [Math.floor((x + PW / 2) * R), Math.floor((z + PD / 2) * R)];
  return {
    isTaken(x, z) {
      const [i, j] = ix(x, z);
      return i < 4 || j < 4 || i >= GX - 4 || j >= GZ - 4 || a[j * GX + i] > 0;
    },
    fillIn(x, z, w, d) {
      const [i0, j0] = ix(x - w / 2, z - d / 2), [i1, j1] = ix(x + w / 2, z + d / 2);
      for (let j = Math.max(0, j0); j <= Math.min(GZ - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GX - 1, i1); i++) a[j * GX + i] = 1;
    },
    isFree(x, z, w, d) {
      for (let u = x - w / 2; u <= x + w / 2; u += .25) for (let v = z - d / 2; v <= z + d / 2; v += .25) if (this.isTaken(u, v)) return false;
      return true;
    },
  };
}

export function capacitor(r, h, seed, n = 44) {
  return {
    sleeve: prism(circle(r, n), [[.16, 0], [.16, .5], [0, .75], [0, h * .1 + .5], [.2, h * .1 + .75], [.2, h * .1 + 1], [0, h * .1 + 1.25], [0, h - .5], [.12, h - .16], [.42, h]], { smooth: true, seed, top: false }),
    cap: disk(r - .4, h - .05, n),
  };
}

export function buildBoard(Q) {
  const g = { copper: [], sleeve: [], cap: [], black: [], silver: [], ceramic: [], gilt: [], silkscreen: [] }, r = mulberry32(6907), T = occupancy(), via = [];
  // ---------- large parts ----------
  CAPACITORS.forEach(([x, z, q, h], i) => {
    const k = capacitor(q, h, i + 1, Q.low ? 32 : 48);
    g.sleeve.push(put(k.sleeve, x, z, i * 1.7));
    g.cap.push(put(k.cap, x, z, i * 1.7));
    g.black.push(put(prism(roundedBox(q * 2.06, q * 2.06, q * .3), [[0, 0], [0, .42], [.1, .5]], {}), x, z));
    T.fillIn(x, z, q * 2.3, q * 2.3);
  });
  const legShapes = [leg(.46, 1.05, .8, .85), leg(.4, 1.02, .75, .8)];
  let seed = 20;
  for (const [x, z, w, d, n, h] of SOIC) {
    g.black.push(put(prism(roundedBox(w, d, .22, 2), [[.32, .16], [0, h * .52], [.03, h * .56], [.3, h - .1], [.42, h]], { seed: seed++ }), x, z));
    g.black.push(put(disk(.32, h - .012, 14), x - w / 2 + 1, z + d / 2 - 1));
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      g.silver.push(put(legShapes[0].clone(), x + (i - (n - 1) / 2) * 1.24, z + s * d / 2, -s * Math.PI / 2));
      g.gilt.push(put(prism(roundedBox(.66, 1.3, .1, 1), [[0, .0], [.03, .07]]), x + (i - (n - 1) / 2) * 1.24, z + s * (d / 2 + 1.35)));
    }
    T.fillIn(x, z, w + .8, d + 4.4);
  }
  const K = QUAD_CHIP;
  g.black.push(put(prism(roundedBox(K.w, K.w, .5, 2), [[.3, .16], [0, K.h * .5], [.03, K.h * .55], [.3, K.h - .1], [.42, K.h]], { seed: seed++ }), K.x, K.z));
  g.black.push(put(disk(.55, K.h - .012, 18), K.x - K.w / 2 + 1.6, K.z + K.w / 2 - 1.6));
  T.fillIn(K.x, K.z, K.w + 4, K.w + 4);
  // quartz crystal: an oval metal can
  const oval = (q) => Array.from({ length: 44 }, (_, i) => {
    const a = i / 44 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), rr = 2.25 - q;
    return [Math.sign(c) * 3.1 + c * rr, s * rr];
  });
  g.silver.push(put(prism(oval, [[-.45, .1], [-.45, .42], [0, .55], [0, 2.9], [.18, 3.25], [.55, 3.4]], { smooth: true }), ...QUARTZ, .06));
  T.fillIn(...QUARTZ, 12, 6);
  for (const [x, z, w] of COILS) {   // square coils
    g.ceramic.push(put(prism(roundedBox(w * .86, w * .86, .5, 3), [[0, .12], [0, w * .42], [.2, w * .5]], { seed: seed++ }), x, z));
    for (const s of [-1, 1]) g.silver.push(put(prism(roundedBox(w * .16, w * .6, .1, 1), [[0, 0], [0, w * .3], [.08, w * .34]]), x + s * w * .46, z));
    T.fillIn(x, z, w + .8, w + .4);
  }
  for (const [x, z] of HOLES) {
    g.gilt.push(put(merge([ring(1.7, 3.1, .1)]), x, z));
    T.fillIn(x, z, 7, 7);
  }
  T.fillIn(DIODE.x, DIODE.z, 17, 17);
  // ---------- main street ----------
  const softA = roundCorners(MAIN_A, 2.5), softB = roundCorners(MAIN_B, 2.5);
  let u = 1;
  for (const y of [softA, softB]) for (let i = -2; i <= 2; i++) g.copper.push(traceShape(offsetLine(y, i * 1.02), .74, .1, { seed: u++ }));
  // the traces end in contact holes, and two of them reach the legs of the diode
  for (const [route, s] of [[softA, 1], [softB, -1]]) for (let i = -2; i <= 2; i++) {
    const z = route[route.length - 1][1] + i * 1.02;
    g.gilt.push(put(ring(.2, .5, .13, 14), 24.4, z));
    if (i === s) g.copper.push(traceShape(roundCorners([[24.6, z], [28.4, z], [28.4 + Math.abs(DIODE.z - z) * .55, DIODE.z - s * .3], [DIODE.x - s * 1.27, DIODE.z]], .6, 3), .62, .1, { seed: u++ }));
  }
  for (const y of [softA, softB]) for (let i = 0; i + 1 < y.length; i++) {
    const [a, b] = [y[i], y[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
    for (let k = 0; k <= n; k++) T.fillIn(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 5.6, 5.6);
  }
  // ---------- traces that spread from the chip ----------
  const runTrace = (x, z, heading, w, uz, turnAfter) => {   // runs up to an obstacle, with 45 degree turns
    const n = [[x, z]];
    let [px, pz] = [x, z], a = heading, travelled = 0, nextTurn = turnAfter();
    while (travelled < uz) {
      const nx = px + Math.cos(a) * .25, nz = pz + Math.sin(a) * .25, o = w / 2 + .28, c = -Math.sin(a) * o, s = Math.cos(a) * o;
      if (T.isTaken(nx + Math.cos(a) * .5, nz + Math.sin(a) * .5) || T.isTaken(nx + c, nz + s) || T.isTaken(nx - c, nz - s)) break;
      px = nx;
      pz = nz;
      travelled += .25;
      if (travelled >= nextTurn) {
        n.push([px, pz]);
        a += (Math.abs(a - heading) > .1 ? Math.sign(heading - a) : (r() < .5 ? -1 : 1)) * Math.PI / 4;
        nextTurn = travelled + turnAfter();
      }
    }
    n.push([px, pz]);
    if (travelled < 1.6) return false;
    const q = n.filter((p, i) => !i || Math.hypot(p[0] - n[i - 1][0], p[1] - n[i - 1][1]) > .01);
    g.copper.push(traceShape(roundCorners(q, .5, 2), w, .07, { seed: u++ }));
    for (let i = 0; i + 1 < q.length; i++) {
      const l = Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]), m = Math.ceil(l * 4);
      for (let k = 0; k <= m; k++) T.fillIn(q[i][0] + (q[i + 1][0] - q[i][0]) * k / m, q[i][1] + (q[i + 1][1] - q[i][1]) * k / m, w + .2, w + .2);
    }
    via.push([px, pz]);
    return true;
  };
  for (let i = 0; i < K.n; i++) for (let s = 0; s < 4; s++) {
    const o = (i - (K.n - 1) / 2) * K.step, a = s * Math.PI / 2, c = Math.cos(a), e = Math.sin(a), d = K.w / 2;
    g.silver.push(put(legShapes[1].clone(), K.x + c * d - e * o, K.z + e * d + c * o, -a));
    const b = d + 1.75, x = K.x + c * (b + .35) - e * o, z = K.z + e * (b + .35) + c * o;
    const q = Math.sign(o) * (s % 2 ? 1 : 1), n = [1.2 + Math.abs(o) * .34, 2.4];
    let nav = 0;
    if (r() < .9) runTrace(x, z, a, .3, 7 + r() * 11, () => (nav++ === 0 ? n[0] : nav === 2 ? n[1] * (1.4 - Math.abs(o) * .08) : 6 + r() * 8) + (q < 0 ? 0 : .01));
  }
  for (const [x, z, , d, n] of SOIC) for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    if (r() < .85) runTrace(x + (i - (n - 1) / 2) * 1.24, z + s * (d / 2 + 2.35), s * Math.PI / 2, .34, 2 + r() * 9, () => 1.4 + r() * 3.4);
  }
  // ---------- small parts: in the free places, in one direction ----------
  for (let i = 0, count = 0; i < 1500 && count < 84; i++) {
    const large = r() < .3, w = large ? 3.1 : 2, d = large ? 1.7 : 1.25, upright = r() < .5, x = Math.round((r() - .5) * 90), z = Math.round((r() - .5) * 62), W = upright ? d : w, D = upright ? w : d;
    if (!T.isFree(x, z, W + 1.3, D + 1.3)) continue;
    count++;
    const h = large ? 1.5 : .8 + r() * .3, a = upright ? Math.PI / 2 : 0, qz = r() < .5;
    g[qz ? 'ceramic' : 'black'].push(put(prism(roundedBox(w * .62, d * .96, .08, 1), [[0, .08], [0, h - .06], [.06, h]], { seed: seed++ }), x, z, a));
    for (const s of [-1, 1]) {
      g.silver.push(put(prism(roundedBox(w * .22, d, .1, 1), [[0, .04], [0, h - .02], [.08, h + .04]]), x + Math.cos(a) * s * w * .4, z - Math.sin(a) * s * w * .4, a));
      g.silver.push(put(prism(roundedBox(w * .36, d * 1.12, .12, 1), [[0, 0], [.1, .16]]), x + Math.cos(a) * s * w * .56, z - Math.sin(a) * s * w * .56, a));
    }
    T.fillIn(x, z, W + .6, D + .5);
    for (const s of [-1, 1]) if (r() < .85) runTrace(x + Math.cos(a) * s * (w * .74 + .5), z - Math.sin(a) * s * (w * .74 + .5), (s > 0 ? 0 : Math.PI) - a, .34, 3 + r() * 13, () => 2 + r() * 5);
  }
  for (let i = 0; i < 260; i++) {
    const x = (r() - .5) * 94, z = (r() - .5) * 64;
    if (!T.isFree(x, z, 1.4, 1.4)) continue;
    const a = Math.floor(r() * 4) * Math.PI / 2;
    if (runTrace(x, z, a, .32, 5 + r() * 16, () => 2.5 + r() * 6)) via.push([x, z]);
  }
  for (const [x, z] of via) g.gilt.push(put(ring(.17, .46, .085, 12), x, z));
  // white print: frames of the parts
  const frame = (x, z, w, d) => {
    const p = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
    for (let i = 0; i < 4; i++) {
      const a = p[i], b = p[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = Math.min(.22, 2 / l);
      const q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      g.silkscreen.push(traceShape([a, q(f)], .13, .03), traceShape([q(1 - f), b], .13, .03));
    }
  };
  for (const [x, z, w, d] of SOIC) frame(x, z, w + 1, d + 4.6);
  frame(K.x, K.z, K.w + 4.2, K.w + 4.2);
  frame(...QUARTZ, 12.4, 6.6);
  for (const [x, z, q] of CAPACITORS) g.silkscreen.push(put(ring(q * 1.13, q * 1.13 + .13, .03, 40), x, z));
  return { slab: slab(), part: Object.fromEntries(Object.entries(g).map(([n, a]) => [n, merge(a)])), via };
}

export function ring(inner, outer, h, n = 28) {
  const g = new THREE.LatheGeometry([[inner, 0], [inner, h * .8], [inner + .03, h], [outer - .03, h], [outer, 0]].map((p) => new THREE.Vector2(...p)), n);
  return g;
}
// slab: rounded corners, four holes, the top is y = 0
function slab() {
  const s = new THREE.Shape(), w = PW / 2, d = PD / 2, q = 3;
  s.moveTo(-w + q, -d);
  s.lineTo(w - q, -d); s.absarc(w - q, -d + q, q, -Math.PI / 2, 0);
  s.lineTo(w, d - q); s.absarc(w - q, d - q, q, 0, Math.PI / 2);
  s.lineTo(-w + q, d); s.absarc(-w + q, d - q, q, Math.PI / 2, Math.PI);
  s.lineTo(-w, -d + q); s.absarc(-w + q, -d + q, q, Math.PI, Math.PI * 1.5);
  for (const [x, z] of HOLES) {
    const p = new THREE.Path();
    p.absarc(x, -z, 1.7, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 1, curveSegments: 20 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -1.55, 0);
  return g;
}
