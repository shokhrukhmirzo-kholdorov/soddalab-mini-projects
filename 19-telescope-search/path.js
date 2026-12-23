// Timeline and camera path: only pure functions
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';

export const TOTAL = 37;
export const GATES = [{ t: 1.9, title: 'focus' }, { t: 4.5, title: 'write' }, { t: 9.2, title: 'select' }, { t: 14.6, title: 'enter' }, { t: 21, title: 'near' }, { t: 27.4, title: 'desk' }, { t: 34, title: 'turnBack' }];
export const D0 = .26;   // distance at the end of the flight (0 far, 1 near)
export const namoyishD = (v) => lerp(D0, 1, ease(21.2, 26, v));
export const NEAREST = 1.3;   // the closest camera in front of the lens: its rim is outside the frame

// Reduced motion: instead of flying through the lens the frame fades to dark and opens again. 1: fully dark
export const curtainK = (v) => Math.max(ease(16.2, 17.2, v) * (1 - ease(18.9, 19.9, v)), ease(27.5, 28.1, v) * (1 - ease(28.6, 29.5, v)), ease(35.6, 36.6, v), 1 - ease(.1, 1, v));
export const stillK = (v) => (v >= 17.4 && v < 28.3 ? 1 : 0);

// Distance from the camera to the lens: we come out of it at the start, enter at 15, reach the hall at 28, enter again at the end
export function lensDistance(v, z0) {
  if (v < 2) return lerp(NEAREST, z0, 1 - Math.pow(1 - v / 2, 3));
  if (v < 14.8) return z0 * (1 - .035 * Math.sin((v - 2) / 12.8 * Math.PI));
  if (v < 18.7) return lerp(z0, NEAREST, Math.pow((v - 14.8) / 3.9, 2.1));
  if (v < 28.3) return NEAREST;
  if (v < 30.2) return lerp(NEAREST, z0, 1 - Math.pow(1 - (v - 28.3) / 1.9, 2.6));
  if (v < 34.7) return z0;
  return lerp(z0, NEAREST, Math.pow((v - 34.7) / (TOTAL - 34.7), 1.7));
}
export const indoors = (v) => v >= 18.7 && v < 28.3;
export const inHall = (v) => v >= 18.7 && v < TOTAL;                 // the switch happens while the lens fills the screen
export const flightK = (v) => ease(14.9, 18.9, v) * (1 - ease(27.5, 29.7, v));   // 0: view of the lens, 1: next to the body
export const LENS_DEPTH = 90;                                              // how far away a body in the lens is

// The last point in front of Saturn's rings (in the ring plane, radius 10)
export const RING_CAMERA = new THREE.Vector3(Math.cos(2.25) * 17.2, .74, Math.sin(2.25) * 17.2);
export const RING_FORWARD = new THREE.Vector3(-RING_CAMERA.x, 0, -RING_CAMERA.z).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -.66);

const m = new THREE.Matrix4(), U = new THREE.Vector3(), N = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const look = (p, target, top, out) => out.setFromRotationMatrix(m.lookAt(p, target, top));
const NB = [[0, 60], [.26, 27.5], [1, 15]];
const between = (T, d) => { let i = 1; while (i < T.length - 1 && d > T[i][0]) i++; const [A, B] = [T[i - 1], T[i]];
  return lerp(A[1], B[1], (d - A[0]) / (B[0] - A[0])); };
const smooth = (T, d) => (d < T[1][0] ? Math.exp(lerp(Math.log(T[0][1]), Math.log(T[1][1]), Math.pow(d / T[1][0], .85))) : Math.exp(lerp(Math.log(T[1][1]), Math.log(T[2][1]), (d - T[1][0]) / (1 - T[1][0]))));

// d: distance 0..1. Result: place and turn of the camera relative to the centre of the body
export function bodyPose(o, d, { upright, quaternion, time }, place, turn) {
  const many = upright ? 1.55 : 1, reach = smooth(NB, d) * lerp(many, 1, ease(.2, .9, d));
  const f = ease(.18, 1, d), az = lerp(.02, .32, ease(0, 1, d));
  if (o.id !== 'saturn') {   // past the horizon of a planet, straight to a star or a nebula
    const edge = o.shape === 'planet' ? ease(.35, 1, d) : 0, deep = o.shape === 'planet' || o.shape === 'star' ? reach : smooth([[0, 62], [.26, 38], [1, 9]], d) * lerp(many, 1, d);
    place.set(Math.sin(az), .07 + .1 * d, Math.cos(az)).normalize().multiplyScalar(deep);
    if (o.shape === 'star') place.multiplyScalar(lerp(1, .62, ease(.2, 1, d)));
    a.set(5.5 * edge * (upright ? .5 : 1), 7.4 * edge, 0); look(place, a, b.set(-.12 * edge, 1, 0).normalize(), turn); return;
  }
  // Saturn: far pose -> pose above the rings
  place.set(-reach * .10, reach * .17, reach * .97); a.set(lerp(0, -5.6, ease(.05, .3, d)) * (upright ? .75 : 1), lerp(0, -1.6, ease(.05, .3, d)), 0);
  look(place, a, U.set(0, 1, 0), q1);
  N.set(0, 1, 0).applyQuaternion(quaternion); b.copy(RING_CAMERA); b.y += Math.pow(1 - f, 1.6) * 11.; b.x *= 1 + .25 * (1 - f); b.z *= 1 + .25 * (1 - f);
  b.applyQuaternion(quaternion);
  U.copy(RING_FORWARD).multiplyScalar(lerp(11, 6, f)).addScaledVector(RING_CAMERA, 1); U.y = RING_CAMERA.y - .62; U.applyQuaternion(quaternion); const t2 = a.copy(U);
  m.lookAt(b, t2, N); q2.setFromRotationMatrix(m); q2.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.17));
  const w = ease(.24, .66, d); place.lerp(b, w); turn.slerpQuaternions(q1, q2, ease(.20, .58, d));
  place.addScaledVector(N, .05 * Math.sin(time) * w);
}
// between the view in the lens (far, not tilted) and the pose next to the body: the distance is logarithmic
export function flightPose(k, far, place, turn) {
  if (k <= 0) { place.copy(far); turn.identity(); return; } if (k >= 1) return;
  const L = Math.exp(lerp(Math.log(far.length()), Math.log(place.length()), k)); a.copy(far).normalize(); b.copy(place).normalize();
  place.copy(a.lerp(b, k)).normalize().multiplyScalar(L); turn.slerpQuaternions(q1.identity(), q2.copy(turn), ease(.1, 1, k));
}

// The distance to show, in km or light-years
export function rangeValue(o, d, unitUz) {
  if (o.id === 'saturn') return { km: 10 ** between([[0, 5.75], [.26, 5.2], [.55, 4.0], [.78, 1.6], [1, -1.4]], d) };
  if (o.ly) return { ly: Math.max(.2, unitUz / 21 * o.ly) };
  return { km: Math.max(1, (unitUz / 10 - 1) * o.km) };
}
