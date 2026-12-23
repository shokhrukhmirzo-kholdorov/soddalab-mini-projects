// Composition: camera, turn of the globe and places of the city rings at every stage. All of it is computed from v
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), G = Math.PI / 180, B = new THREE.Matrix4();
// y -> direction T, x -> side K
function turning(T, K) {
  const y = T.clone().normalize(), x = K.clone().addScaledVector(y, -K.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(B.makeBasis(x, y, x.clone().cross(y)));
}
function kind(n, old) {   // ring: its top points along n, its front towards the viewer
  const y = n.clone().normalize(), z = old.clone().addScaledVector(y, -old.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(B.makeBasis(y.clone().cross(z), y, z));
}
const I = new THREE.Quaternion(), 
  // turn of the glass globe at stages 2 and 3
  T3 = V(-.71, .65, .27).normalize(), K3 = V(-.12, .93, -.35).normalize(), Q3 = turning(T3, K3), Q2 = turning(V(-.52, .85, .06), V(.50, .84, .20));
const OLD = V(0, .25, 1);
// places on the surface of the globe (direction in the world, size): stages 1, 2 and 3. The rings slide along the surface
// third value: where the top of the ring points. The ring is tilted against the surface so the buildings look upright
const TM = V(-.24, 1, .16), KM = V(.26, 1, .22), DM = V(.13, 1, .24), SURFACE = {
  tashkent: [[V(0, 1, 0), 1, V(0, 1, 0)], [V(-.56, .83, .06), 1, TM], [V(-.66, .73, .10), .74, TM]],
  tokyo: [[V(.54, .82, .24), 1, KM], [V(.54, .82, .24), 1, KM], [V(-.05, .95, -.30), .8, V(-.02, 1, -.05)]],
  dubai: [[V(.52, .66, .54), 1, DM], [V(.52, .66, .54), 1, DM], [V(.52, .66, .54), 1, DM]],
};
// the smallest distance at which every point of the ring stays outside the glass
function distance(d, s, q) {
  let r = 2.04;
  const n = V();
  for (; r < 3.2; r += .01) {
    let most = 9;
    for (let i = 0; i < 48; i++) for (const y of [0, -.22]) {
      n.set(Math.cos(i / 24 * Math.PI) * .94, y, Math.sin(i / 24 * Math.PI) * .94).multiplyScalar(s).applyQuaternion(q).addScaledVector(d, r);
      most = Math.min(most, n.length());
    }
    if (most > 2.025) break;
  }
  return r;
}
for (const id in SURFACE) for (const x of SURFACE[id]) { x[0].normalize(); x[2] = kind(x[2], OLD); x[3] = distance(x[0], x[1], x[2]); }
const n0 = V();
function onSurface(id, v, out) {
  const [a, b, c] = SURFACE[id], k2 = ease(4.4, 5.8, v), k3 = ease(9.3, 10.5, v);
  rotary(a[0], b[0], k2, 0, n0); if (k3 > 0) rotary(n0.clone(), c[0], k3, 0, n0);
  out.q.copy(a[2]).slerp(b[2], k2).slerp(c[2], k3); out.s = lerp(lerp(a[1], b[1], k2), c[1], k3);
  out.p.copy(n0).multiplyScalar(lerp(lerp(a[3], b[3], k2), c[3], k3));
}
const red = (o) => ({ ...o, q: o.q || I });
function places(upright) {
  const a = (upright ? 50 : 76) * G, b = 34 * G;
  const side = (s, y, R, e) => V(Math.sin(a) * R * s, y, Math.cos(a) * R + e);
  return {
    4: { tashkent: red({ p: V(0, 3.42, 0), s: 1 }), tokyo: red({ p: side(-1, .95, 3.05, .2), s: .95, q: kind(V(.24, 1, .16), V(-.1, 0, 1)) }), dubai: red({ p: side(1, .62, 3.05, .2), s: .95, q: kind(V(-.2, 1, .16), V(.1, 0, 1)) }) },
    5: { tashkent: red({ p: V(-Math.sin(b) * 3.18, .55, Math.cos(b) * 3.18), s: .9, q: kind(V(0, 1, 0), V(-.25, 0, 1)) }), tokyo: red({ p: V(0, .55, 3.18), s: .9 }), dubai: red({ p: V(Math.sin(b) * 3.18, .55, Math.cos(b) * 3.18), s: .9, q: kind(V(0, 1, 0), V(.12, 0, 1)) }) },
    6: { tashkent: red({ p: V(-1.08, .36, .76), s: .58 }), tokyo: red({ p: V(0, .36, 1.24), s: .58 }), dubai: red({ p: V(1.08, .36, .76), s: .58 }) },
  };
}
const SIDE = V(-2.6, 1.7, -2.6), J = { true: places(true), false: places(false) };
const p1 = V(), p2 = V();
// a transition that goes around the center: direction and radius are separate, the path bends outwards when needed
function rotary(a, b, k, foldLine, out) {
  const ra = a.length(), rb = b.length(), d = p1.copy(a).normalize(), e = p2.copy(b).normalize(), t = Math.acos(THREE.MathUtils.clamp(d.dot(e), -1, 1));
  if (t < 1e-3) out.copy(d);
  else out.copy(d).multiplyScalar(Math.sin((1 - k) * t) / Math.sin(t)).addScaledVector(e, Math.sin(k * t) / Math.sin(t));
  return out.multiplyScalar(lerp(ra, rb, k) + foldLine * Math.sin(Math.PI * k));
}
export function globeTurn(v, out) {
  return out.copy(I).slerp(Q2, ease(4.4, 6.4, v)).slerp(Q3, ease(9.3, 11.4, v)).slerp(I, ease(15.3, 17.4, v));
}
// state of a ring in the world -> out {p, q, s}
export function ringPose(id, v, upright, out) {
  const X = J[upright], a = X[4][id], b = X[5][id], c = X[6][id];
  onSurface(id, v, out);
  const delayBy = { tashkent: 0, tokyo: .12, dubai: .24 }[id];
  const k4 = ease(id === 'tashkent' ? 15.6 : 15.3 + delayBy, id === 'tokyo' ? 18 : id === 'tashkent' ? 17.8 : 18.2, v), k5 = id === 'tashkent' ? ease(22.5, 25, v) : ease(21.3 + delayBy, 23.9 + delayBy, v), k6 = ease(28.1 + delayBy * .5, 29.7 + delayBy * .5, v);
  if (k4 > 0) {   // Tokyo goes around behind the globe to the left and makes way for Tashkent
    if (id === 'tokyo') {
      const o = out.p.clone();
      rotary(rotary(o, SIDE, k4, .3, V()), rotary(SIDE, a.p, k4, 0, V()), k4, 0, out.p);
    }
    else rotary(out.p.clone(), a.p, k4, id === 'dubai' ? .5 : .25, out.p);
    out.q.slerp(a.q, k4); out.s = lerp(out.s, a.s, k4); }
  if (k5 > 0) {
    rotary(out.p.clone(), b.p, k5, id === 'tashkent' ? .15 : .4, out.p);
    out.q.slerp(b.q, k5);
    out.s = lerp(out.s, b.s, k5);
  }
  if (k6 > 0) {
    const y = out.p.y;
    out.p.lerp(c.p, k6);
    out.p.y = lerp(y, c.p.y, ease(.55, 1, k6));
    out.q.slerp(c.q, k6);
    out.s = lerp(out.s, c.s, ease(0, .8, k6));
  }
  return out;
}
// ---------- camera: [time, angle az, height el, target, half width, half height] ----------
const WIDE_SHOTS = {   // wide screen
  a: [0, -4, 7, [0, .42, 0], 2.9, 3.1], b: [3.6, 4, 6, [0, .62, 0], 2.7, 2.95], c: [6.4, 0, 12, [.35, 2.05, .6], 2.75, 1.75], d: [9.2, 5, 13, [.4, 2.1, .6], 2.6, 1.7],
  e: [12, 0, 15, [.2, 1.8, .7], 2.75, 1.9], f: [15.2, -5, 14, [.2, 1.8, .7], 2.68, 1.86], g: [18, 0, 5, [0, 1.05, 0], 4.1, 3.75], h: [22, 5, 6, [0, 1.05, 0], 4.05, 3.7],
  i: [24.8, 0, 8, [0, .55, 1.4], 3.1, 2.3], j: [28, 3, 8, [0, .55, 1.4], 3.05, 2.25], k: [30.6, 0, 7, [.42, .42, .3], 2.95, 2.5], l: [33.4, 0, 7, [.42, .42, .3], 2.9, 2.46], m: [36, -4, 7, [0, .42, 0], 2.9, 3.1],
};
const TALL_SHOTS = {   // phone, upright: width is scarce, there is height
  ...WIDE_SHOTS, a: [0, -4, 8, [0, .3, 0], 2.62, 3.1], b: [3.6, 4, 7, [0, .5, 0], 2.5, 3.0], c: [6.4, 0, 14, [.2, 1.9, .6], 2.24, 2.0], d: [9.2, 5, 15, [.22, 1.95, .6], 2.2, 1.9],
  e: [12, 0, 17, [.18, 1.65, .7], 2.42, 2.1], f: [15.2, -5, 16, [.18, 1.65, .7], 2.36, 2.05], g: [18, 0, 7, [0, 1.05, 0], 3.35, 3.8], h: [22, 5, 8, [0, 1.05, 0], 3.3, 3.75],
  i: [24.8, 0, 10, [0, .45, 1.6], 3.08, 2.4], j: [28, 3, 10, [0, .45, 1.6], 3.05, 2.35], k: [30.6, 0, 8, [.05, .85, .2], 2.4, 3.1], l: [33.4, 0, 8, [.05, .85, .2], 2.36, 3.05], m: [36, -4, 8, [0, .3, 0], 2.62, 3.1],
};
const L = { true: Object.values(TALL_SHOTS), false: Object.values(WIDE_SHOTS) }, nq = V();
export const proximity = (v) => ease(4.6, 6.2, v) * (1 - ease(15.4, 17.4, v));   // close view of stages 2 and 3
export function putCamera(cam, v, { tg, upright, calm, wave }) {
  const l = L[upright]; let i = 1;
  while (i < l.length - 1 && v > l[i][0]) i++;
  const a = l[i - 1], b = l[i], k = ease(a[0], b[0], v), o = (j) => lerp(a[j], b[j], k);
  const az = (o(1) + (calm ? 0 : 2.2 * wave(2))) * G, el = o(2) * G, d = Math.max(o(4) / tg.x, o(5) / tg.y);
  nq.set(lerp(a[3][0], b[3][0], k), lerp(a[3][1], b[3][1], k), lerp(a[3][2], b[3][2], k));
  cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(nq);
  cam.up.set(0, 1, 0); cam.lookAt(nq);
  return { d, el, k2: proximity(v) };
}
// room: at 4-5.8 s the scene flies out of the window, at the end it comes back in
export const roomShift = (v) => 26 * (Math.pow(ease(3.9, 6.3, v), 1.4) - Math.pow(ease(33.3, 35.9, v), .8));
// place of the envelope
export const envelopePlace = (upright) => (upright ? V(1.42, 3.05, .9) : V(2.55, 1.8, .8));
// places of the extra small rings (in the group of the globe)
export const smallPlace = (k, v, out) => {   // in the close view they rise above the clock ring, otherwise they would be hidden
  const y = proximity(v), a = ([0, -27, 27][k] - 20 * y) * G;
  return out.set(Math.sin(a) * 2.72, -.66 + 1.5 * y, Math.cos(a) * 2.72);
};
