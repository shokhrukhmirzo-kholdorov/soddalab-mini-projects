// Clear cassette: two shells, inner ribs, gold reels and screws. Center at 0, size 4.4 x 2.8
import * as THREE from 'three';
import { glassMat, Faces } from './glass.js';
import { mat, part, unite, lathe, MIRROR } from './materials.js';
import { ease, lerp } from '../shared/utils.js';
import { D } from './state.js';

export const CASSETTE = { w: 4.4, h: 2.8, gx: 1.32, gy: .16, pane: [1.06, .84] };
const disc = (r, x, y, n = 40, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const trimmed = (w, h, f) => [[-w + f, -h], [w - f, -h], [w, -h + f], [w, h - f], [w - f, h], [-w + f, h], [-w, h - f], [-w, -h + f]];

// stretches an outline along z: flat front and back, beveled edges; the holes are beveled too
function slab(Y, cone, hole, z0, z1, f = .035) {
  const v = (q) => q.map(([x, y]) => new THREE.Vector2(x, y)), field = (q) => THREE.ShapeUtils.area(v(q)); if (field(cone) < 0) cone = cone.slice().reverse();
  const drag = (q, d) => q.map((p, i) => { const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], n = ([x0, y0], [x1, y1]) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1; return [(y1 - y0) / l, -(x1 - x0) / l]; }, n1 = n(a, p), n2 = n(p, b), k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return [p[0] + (n1[0] + n2[0]) / k * d, p[1] + (n1[1] + n2[1]) / k * d]; });
  const H2 = hole.map((t) => (field(t) > 0 ? t.slice().reverse() : t)), inside = drag(cone, -f), insideT = H2.map((t) => drag(t, -f)), everyone = [inside, ...insideT].flat(), detail = THREE.ShapeUtils.triangulateShape(v(inside), insideT.map(v));
  for (const [a, b, c] of detail) { const A = everyone[a], Bb = everyone[b], C = everyone[c]; Y.triangle([...A, z1], [...Bb, z1], [...C, z1], 0); Y.triangle([...A, z0], [...C, z0], [...Bb, z0], 0); }
  for (const [q, i] of [[cone, inside], ...H2.map((t, k) => [t, insideT[k]])]) for (let n = 0; n < q.length; n++) {
    const m = (n + 1) % q.length, a = q[n], b = q[m], c = i[m], d = i[n];
    Y.quad([...a, z1 - f], [...b, z1 - f], [...c, z1], [...d, z1], 1); Y.quad([...b, z0 + f], [...a, z0 + f], [...d, z0], [...c, z0], 1); if (z1 - z0 > 2.2 * f) Y.quad([...a, z0 + f], [...b, z0 + f], [...b, z1 - f], [...a, z1 - f], .25);
  }
}
const stick = (Y, a, b, en, z0, z1, f = .018) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * en / 2, (b[0] - a[0]) / l * en / 2]; slab(Y, [[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]], [], z0, z1, f); };

function shell(front) {
  const Y = new Faces(), W = CASSETTE.w / 2, HH = CASSETTE.h / 2, z = front ? [.17, .25] : [-.25, -.17], [ow, oh] = CASSETTE.pane;
  const hole = [disc(front ? .64 : .30, -CASSETTE.gx, CASSETTE.gy, 64), disc(front ? .64 : .30, CASSETTE.gx, CASSETTE.gy, 64), ...[-.98, -.55, .55, .98].map((x) => disc(.095, x, -1.10, 24))];
  slab(Y, trimmed(W, HH, .13), hole, z[0], z[1], .04);
  const d = front ? [0.02, .17] : [-.17, -.02];                                       // side walls: two halves
  for (const [a, b] of [[[-W + .13, HH - .06], [W - .13, HH - .06]], [[-W + .13, -HH + .06], [W - .13, -HH + .06]], [[-W + .06, -HH + .13], [-W + .06, HH - .13]], [[W - .06, -HH + .13], [W - .06, HH - .13]]]) stick(Y, a, b, .10, ...d);
  if (front) {
    slab(Y, [[-1.62, -HH + .03], [1.62, -HH + .03], [1.36, -.60], [-1.36, -.60]], hole.slice(2), .25, .34, .04);   // trapezoid on the front
    slab(Y, trimmed(ow / 2 + .07, oh / 2 + .07, .04).map(([x, y]) => [x, y + CASSETTE.gy]), [trimmed(ow / 2, oh / 2, .03).map(([x, y]) => [x, y + CASSETTE.gy])], .25, .29, .014);
    slab(Y, trimmed(2.03, .74, .16).map(([x, y]) => [x, y + CASSETTE.gy]), [trimmed(1.975, .685, .14).map(([x, y]) => [x, y + CASSETTE.gy])], .25, .275, .010);   // trim of the middle panel
    for (const s of [-1, 1]) for (const t of [-1, 1]) stick(Y, [s * (W - .10), t * (HH - .50)], [s * (W - .52), t * (HH - .10)], .05, .02, .16);
  } else for (const s of [-1, 1]) { stick(Y, [s * 1.98, -.55], [s * 1.55, -1.2], .06, -.17, .0); stick(Y, [s * 2.0, .55], [s * 1.62, 1.12], .06, -.17, .0); stick(Y, [s * .3, 1.22], [s * 1.5, .98], .035, -.17, -.05); stick(Y, [s * 2.06, .2], [s * 1.9, -.4], .035, -.17, -.05); }
  return Y.geo();
}
function spool() {
  const g = lathe([[.265, -.10], [.59, -.10], [.61, -.08], [.61, .20], [.59, .225], [.555, .23], [.54, .205], [.43, .18], [.415, .205], [.395, .215], [.375, .205], [.345, .16], [.31, .16], [.295, .19], [.27, .19], [.262, .17], [.262, -.10]], 80).rotateX(Math.PI / 2), q = [part(g, 0xffb45a)];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; q.push(part(new THREE.BoxGeometry(.10, .085, .24), 0xffb860, { r: [0, 0, a], p: [Math.cos(a) * .225, Math.sin(a) * .225, 0] })); }
  return unite(q);
}
function screw() {
  const g = lathe([[.05, -.22], [.05, 0], [.105, 0], [.115, .012], [.108, .04], [.08, .062], [.001, .075]], 32).rotateX(Math.PI / 2), q = [part(g, 0xffb75a)];
  for (const a of [.5, .5 + Math.PI / 2]) q.push(part(new THREE.BoxGeometry(.12, .022, .02), 0x2a1206, { r: [0, 0, a], p: [0, 0, .068] })); return unite(q);
}

export function buildCassette() {
  const G = new THREE.Group(), body = [false, true].map((front) => { const g = shell(front), o = new THREE.Group(); [glassMat({ back: true, power: .8 }), glassMat()].forEach((m, i) => { const e = new THREE.Mesh(g, m); m.depthWrite = i === 1; e.renderOrder = front ? 9 + i : 1 + i; o.add(e); }); G.add(o); return o; });
  const golden = mat('plain', { r: .30, m: 1, env: 2.1 }), gg = spool(), vg = screw(), turnOf = [-1, 1].map((s) => { const o = new THREE.Mesh(gg, golden); o.userData.s = s; G.add(o); return o; });
  const vj = [[-1.96, 1.16], [1.96, 1.16], [-1.96, -1.16], [1.96, -1.16], [0, -.82]], vin = vj.map(([x, y], i) => { const o = new THREE.Mesh(vg, golden); o.userData = { x, y, z: i === 4 ? .345 : .255 }; G.add(o); return o; });
  return {
    G,
    // v: event time, angle: turn of the reels
    update(v, angle, y, pressed) {
      const k = D.cassette, on = v > k - .1; G.visible = on; if (!on) return; G.position.set(0, y, 0); G.scale.setScalar(1 - .025 * pressed);
      const o = ease(k, k + 1.5, v), f = ease(k + .9, k + 2.5, v);
      body[0].position.set(lerp(11, 0, o), 0, lerp(-1.6, 0, ease(k + 1.35, k + 2.1, v))); body[0].rotation.y = -(1 - o) * .4;
      body[1].position.set(0, lerp(8.5, 0, f), lerp(1.1, 0, ease(k + 1.7, k + 2.7, v))); body[1].rotation.set((1 - f) * .35, 0, (1 - f) * .12);
      for (const g of turnOf) { const q = ease(k + .5, k + 1.9, v); g.position.set(g.userData.s * CASSETTE.gx, CASSETTE.gy + (1 - q) * 7.5, 0); g.rotation.z = angle + (1 - q) * 9; }
      vin.forEach((n, i) => { const q = ease(k + 2.5 + i * .16, k + 3.5 + i * .16, v), u = n.userData; n.position.set(u.x * lerp(3.2, 1, ease(0, .6, q)), u.y * lerp(2.4, 1, ease(0, .6, q)), u.z + (1 - q) * 1.6); n.rotation.z = (1 - q) * 14; n.scale.setScalar(ease(0, .02, q)); });
    },
  };
}
