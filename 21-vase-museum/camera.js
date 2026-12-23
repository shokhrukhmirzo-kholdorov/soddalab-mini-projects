// Camera path: the courtyard and the vase in vase units, the hall in hall meters (Z). The world scale k changes along with it.
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { U } from './materials.js';
import { THRESHOLD_Y, DOOR_Z } from './portal.js';
import { SHELF } from './vase.js';

const DOOR_Y = SHELF + THRESHOLD_Y, S = U.uS.value;
const Z = (x, y, z) => [x * S, DOOR_Y + y * S, DOOR_Z + z * S];
// [time, position, look-at, scale, zoom]
const WIDE = [
  [0, [0, 1.66, 8.3], [0, 2.24, 0], 3.4, 1], [3.6, [0, 1.80, 6.7], [0, 2.20, 0], 2.6, 1], [5.8, [.28, 2.10, 4.75], [0, 2.14, 0], 1.25, 1], [9.0, [-.22, 2.14, 4.45], [0, 2.14, 0], 1.2, 1],
  [11.3, [-.05, 1.92, 2.0], [0, 1.84, .4], 3, 1], [13.3, [0, 1.80, 1.36], [0, 1.77, .4], 6.4, 1], [14.6, [0, 1.735, .70], [0, 1.745, 0], 8, .92], [15.5, Z(0, 1.75, -.7), Z(0, 2.6, -12), 8, .68],
  [16.9, Z(-.25, 1.85, -1.2), Z(0, 6.0, -13), 8, .42], [18.5, Z(.2, 1.9, -1.7), Z(0, 5.6, -13), 8, .43], [20.8, Z(1.7, 2.75, -7.0), Z(0, 1.65, -11.2), 5, .82], [23.2, Z(2.35, 2.9, -8.35), Z(0, 1.85, -11.2), 4.4, 1.05],
  [26.4, Z(2.95, 2.95, -8.75), Z(0, 1.98, -11.2), 4.2, 1.07], [28.0, Z(2.6, 2.8, -8.0), Z(0, 2.0, -11.2), 4.4, 1.0], [29.8, Z(.3, 2.0, -2.2), Z(0, 4.6, -13), 8, .48], [30.9, Z(0, 1.8, 1.4), Z(0, 2.0, -10), 8, .84],
  [32.2, [0, 1.80, 1.60], [0, 1.79, .3], 6, 1], [34.2, [0, 1.70, 5.6], [0, 2.30, 0], 3.2, 1], [36, [0, 1.66, 8.3], [0, 2.24, 0], 3.4, 1],
];
const UPRIGHT = WIDE.map((q) => {
  const r = structuredClone(q), t = q[0];
  if (t < 1 || t > 35) {
    r[1] = [0, 1.62, 7.9];
    r[2] = [0, 2.55, 0];
  } else if (t === 3.6) r[1] = [0, 1.85, 7.2];
  else if (t === 5.8 || t === 9) {
    r[1] = [q[1][0], 2.25, 6.3];
    r[2] = [0, 2.02, 0];
  } else if (t === 11.3) r[1] = [-.05, 1.92, 2.5];
  else if (t === 13.3) r[1] = [0, 1.80, 1.62];
  else if (t === 16.9 || t === 18.5 || t === 29.8) {
    r[2] = Z(0, 5.6, -13);
    r[4] = .50;
  } else if (t >= 20.8 && t <= 28) {
    {
    const a = t < 21 ? .3 : t < 24 ? .62 : t < 27 ? .85 : .72, d = t < 21 ? 6.4 : 5.9;
    r[1] = Z(Math.sin(a) * d, 2.9, -11.2 + Math.cos(a) * d);
  }
    r[2] = Z(0, t < 21 ? 1.7 : 2.0, -11.2);
    r[4] = t < 21 ? .85 : .98;
  } else if (t === 32.2) r[1] = [0, 1.8, 2.1];
  return r;
});
const flattened = (q) => [q[0], ...q[1], ...q[2], Math.log(q[3]), Math.log(q[4])];
// monotone cubic: flows through the keys without stopping or overshooting
function curve(K) {
  const Q = K.map(flattened), n = Q.length, M = Q.map((_, i) => Q[0].map((__, c) => {
    if (!c || !i || i === n - 1) return 0;
    const h0 = Q[i][0] - Q[i - 1][0], h1 = Q[i + 1][0] - Q[i][0], d0 = (Q[i][c] - Q[i - 1][c]) / h0, d1 = (Q[i + 1][c] - Q[i][c]) / h1;
    return d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  }));
  return (v, o) => {
    let i = 0;
    while (i < n - 2 && Q[i + 1][0] <= v) i++;
    const h = Q[i + 1][0] - Q[i][0], t = Math.min(1, (v - Q[i][0]) / h), a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = 3 * t * t - 2 * t ** 3, d = t ** 3 - t * t;
    for (let j = 1; j < 9; j++) o[j - 1] = a * Q[i][j] + b * h * M[i][j] + c * Q[i + 1][j] + d * h * M[i + 1][j];
    return o;
  };
}
const E = [curve(WIDE), curve(UPRIGHT)];

export function buildCamera(camera, world, calm) {
  const o = [], p = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3();
  let yaw = 0, yawT = 0, upright = 0, pitch = 0, pitchT = 0, turn = 0, turnT = 0, cx = .5, cy = .5, raise = 0, present = false;
  const K = {
    k: 1, place: p, isUpright: false, tall: 0,          // high: height of the pattern on the piece on the table
    get turn() { return turn; },
    // dragging: looks around in the hall, turns the piece on the table, moves a little sideways in the courtyard
    drag(dx, dy, v) {
      if (v > 21 && v < 28.4) turnT += dx * .009;
      else {
        const inside = v > 14.8 && v < 31;
        yawT = Math.max(inside ? -.95 : -.42, Math.min(inside ? .95 : .42, yawT + dx * (inside ? .0032 : .0022)));
        pitchT = Math.max(inside ? -.30 : -.05, Math.min(inside ? .42 : .10, pitchT + dy * .0024));
      }
    },
    turnT(x) { turnT += x; },
    turnTo(a) { yawT = Math.max(-.8, Math.min(.8, a)); },
    zero() { yawT = pitchT = 0; },
    update(s, v, dt, L, W, H) {
      upright = W / H < .8 ? 1 : 0;
      K.isUpright = !!upright;
      E[upright](v, o);
      if (!s.live) {
        yaw = yawT = pitch = pitchT = turn = turnT = 0;
        present = false;
      }
      const f = 1 - Math.exp(-dt * 7), inside = v > 14.8 && v < 31, near = (v > 9.6 && v < 15.4) || v > 30;
      if (near || !s.live) yawT = pitchT = 0;
      yaw += (yawT - yaw) * f;
      pitch += (pitchT - pitch) * f;
      if (v < 20.5 || v > 29) turnT *= Math.exp(-dt * 3);
      turn += (turnT - turn) * f;
      const k = K.k = Math.exp(o[6]), zoom = Math.exp(o[7]);
      p.set(o[0], o[1], o[2]);
      q.set(o[3], o[4], o[5]);
      // with a tall piece the camera steps back and looks higher, so the flower fits too
      raise += (K.tall - raise) * (s.live ? 1 - Math.exp(-dt * 4) : 1);
      const bw = raise * ease(19.4, 22, v) * (1 - ease(28.4, 30, v));
      q.y += bw * .38 * S;
      // when the label leaves little room, the view moves back until the whole flower fits
      const narrow = upright ? 0 : Math.max(0, .98 / ((W - (H < 480 ? 330 : 408)) / H) - 1) * ease(19.4, 21.6, v) * (1 - ease(28.4, 30, v));
      p.sub(q).multiplyScalar((1 + bw * .40) * (1 + narrow)).add(q);
      const power = calm ? .25 : 1, uz = p.distanceTo(q), sh = s.live ? 1 : 0;
      X.set(uz, 0, 0);
      if (inside) {                                       // in the hall: looks around from where it stands
        const z = 1 - ease(18.9, 20.9, v);              // near the table the view returns to the piece: it neither leaves the frame nor jumps
        d.subVectors(q, p).applyAxisAngle(Y, -yaw * z);
        d.y += pitch * z * uz;
        p.x += (s.wave(2) * .012 + s.mouse.x * .03 * sh) * power * (.7 + .3 * z);
        p.y += s.wave(3, 1) * .004 * power;
        q.copy(p).add(d);
      } else {
        d.subVectors(p, q).applyAxisAngle(Y, -yaw - s.mouse.x * .05 * sh * power);
        d.y += (pitch + s.mouse.y * .02 * sh * power) * uz;
        d.x += s.wave(2) * .012 * uz * power * (near ? .3 : 1);
        p.copy(q).add(d);
        p.y = Math.max(.25, p.y);
      }
      world.scale.setScalar(k);
      U.uK.value = k;
      U.uCam.value.set(p.x / S, (p.y - DOOR_Y) / S, (p.z - DOOR_Z) / S);
      U.uInside.value = U.uCam.value.z < 0 ? 1 : 0;
      // the middle of the part that the interface leaves free
      const g = s.live && present ? 1 - Math.exp(-dt * 3.5) : 1;
      cx += (L.cx - cx) * g;
      cy += (L.cy - cy) * g;
      present = true;
      camera.position.copy(p).multiplyScalar(k);
      camera.up.set(0, 1, 0);
      camera.lookAt(X.copy(q).multiplyScalar(k));
      camera.zoom = zoom;
      camera.setViewOffset(W, H, (.5 - cx) * W, (.5 - cy) * H, W, H);
      camera.updateMatrixWorld();
    },
  };
  return K;
}
