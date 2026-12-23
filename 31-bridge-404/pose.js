// Movement of the robot: the whole pose follows from one story time. The state comes from state.js
import * as THREE from 'three';
import { keys } from '../shared/utils.js';
import { HOME, E0, S0, STAND_AT, SIDE, ISLAND, PLATFORM, LAYER, onTheWay, ease, lerp } from './place.js';
import { CAM_SIDE } from './workshop.js';
import { SERVO_LOW } from './servo.js';
import { DROP } from './cable.js';

const V = THREE.Vector3,
  PI = Math.PI;
export const MAGNIFIER = new V(0.6, 1.14, 0.66),
  TILT = 0.4,
  SLANTED = -0.56; // place of the magnifier in the robot's own space, its tilt and its turn
export const angleTo = (x, z) => {
  let a = Math.atan2(x - HOME.x, z - HOME.z);
  if (a < -0.6) a += 2 * PI;
  return a;
};
export const LENS_YAW = 2.29 - SLANTED;
// ---------- running path ----------
const PATH = [];
{
  const p = new V();
  for (let i = 0; i <= 8; i++) PATH.push(new V().lerpVectors(HOME, E0, i / 8));
  for (let i = 1; i <= 60; i++)
    PATH.push(
      onTheWay(i / 60, p)
        .clone()
        .add(new V(0, 0.022, 0)),
    );
  for (let i = 1; i <= 8; i++) PATH.push(new V().lerpVectors(S0, STAND_AT, i / 8));
}
const UZ = [0];
for (let i = 1; i < PATH.length; i++) UZ.push(UZ[i - 1] + PATH[i].distanceTo(PATH[i - 1]));
export const PATH_L = UZ.at(-1),
  D0 = UZ[8],
  D1 = UZ[68];
export function pathPoint(d, o) {
  d = Math.max(0, Math.min(PATH_L - 1e-4, d));
  let i = 1;
  while (UZ[i] < d) i++;
  return o.lerpVectors(PATH[i - 1], PATH[i], (d - UZ[i - 1]) / (UZ[i] - UZ[i - 1]));
}
const MOVE = [23.25, 27.75]; // the run, in story time
export function walk(v) {
  const T = MOVE[1] - MOVE[0],
    t = Math.max(0, Math.min(T, v - MOVE[0])),
    a = 0.55,
    b = 0.75,
    m = PATH_L / (T - a / 2 - b / 2);
  return t < a ? (m * t * t) / 2 / a : t < T - b ? m * (t - a / 2) : PATH_L - (m * (T - t) ** 2) / 2 / b;
}
const STEP = 0.98;

const p1 = new V(),
  p2 = new V(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  e1 = new THREE.Euler();
const ar = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const delay = { taking: [28.15, 29.15], turning: [28.95, 30.1] };

// ---------- throw: the hand and the end of the rope in the robot's own space. u: clock, released at 1.9 ----------
export function lasso(u) {
  // [right hand, plug]
  const g = ease(0.55, 1.0, u),
    a = -1.2 + Math.max(0, u - 0.75) * 8.6,
    w = ease(0.75, 1.05, u),
    t = ease(1.62, DROP, u);
  const q = ar([-0.1, 0.52, 0.36], [-0.56 - 0.04 * Math.cos(a), 1.02 + 0.05 * Math.sin(a), 0.02 + 0.06 * Math.cos(a)], g),
    z = ar(q, [-0.3, 1.1, 0.46], t);
  const R = 0.44 * w,
    v = [z[0] - 0.1 * w * (1 - t), z[1] + Math.sin(-a) * R * (1 - t) + 0.02, z[2] + Math.cos(-a) * R * (1 - t) + 0.16 * t + 0.1 * (1 - w)];
  return [z, v];
}

const head = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  crouch: 0,
  bend: 0,
  flank: 0,
  turn: 0,
  by: 0,
  bp: 0,
  br: 0,
  sx: 0,
  sz: 0,
  manual: [{}, {}],
  foot: [
    { x: 0.15, y: 0, z: 0 },
    { x: -0.15, y: 0, z: 0 },
  ],
  eye: {},
});
export function pose(H, s, h = head()) {
  const { v, u, w } = H,
    wave = s.wave,
    nf = wave(12) * 0.5 + 0.5,
    ot = u > -5,
    R = w >= 0;
  const search = ease(4.15, 5.2, v),
    ot1 = ot ? ease(-0.1, 0.8, u) * (R ? 1 - ease(2.0, 3.1, w) : 1) : 0,
    pull = ot ? ease(DROP + 0.15, DROP + 0.55, u) * (R ? 1 - ease(0.0, 0.5, w) : 1) * (1 - ease(21.0, 21.5, v)) : 0;
  const running = ease(23.0, 23.45, v) * (1 - ease(27.35, 27.85, v)),
    pipes = ease(21.4, 22.1, v),
    finale = ease(28.9, 30.0, v),
    d = walk(v);
  // ---------- place and turn ----------
  let yaw =
    keys(v, [
      [0, 0.62],
      [4.2, 0.62],
      [5.6, 1.12],
      [8.7, 1.12],
      [10.0, LENS_YAW],
    ]) +
    0.16 * Math.sin((v - 5.6) * 1.9) * ease(5.6, 6.2, v) * (1 - ease(8.1, 8.9, v));
  if (ot) yaw = lerp(yaw, H.targetYaw, ot1);
  if (v > 21) {
    const y0 = Math.atan2(E0.x - HOME.x, E0.z - HOME.z),
      dd = Math.min(PATH_L - 0.3, d + 0.25);
    pathPoint(dd, p1);
    pathPoint(dd - 0.3, p2);
    const yy = d > 0.1 ? Math.atan2(p1.x - p2.x, p1.z - p2.z) : y0;
    yaw = lerp(yaw, lerp(y0, yy, ease(0, 0.5, d)), ease(21.2, 22.0, v));
    yaw = lerp(yaw, CAM_SIDE, ease(...delay.turning, v));
  }
  pathPoint(d, p1);
  h.x = p1.x;
  h.y = p1.y;
  h.z = p1.z;
  h.yaw = yaw;
  // ---------- body ----------
  const breath = 0.008 * nf,
    drop = ot ? ease(1.55, DROP, u) * (1 - ease(DROP, DROP + 0.5, u)) : 0,
    behind = ot ? ease(0.8, 1.5, u) * (1 - ease(1.55, DROP, u)) * (R ? 0 : 1) : 0;
  const shake = R ? ease(0.1, 0.35, w) * (1 - ease(0.35, 0.8, w)) : 0; // the cable pulls tight and jerks
  const fz = d / STEP,
    jump = Math.cos(4 * PI * (fz - 0.21));
  h.crouch =
    0.012 +
    breath +
    0.02 * search * (1 - pipes) +
    0.055 * pull +
    0.05 * drop +
    running * (0.022 + 0.042 * jump) +
    0.1 * ease(21.15, 21.5, v) * (1 - ease(21.7, 22.2, v)) +
    0.05 * ease(27.7, 28.2, v) * (1 - ease(28.4, 29, v));
  h.bend =
    0.05 * (1 - search) +
    0.02 * search * (1 - ot1) -
    0.13 * behind +
    0.24 * drop -
    0.16 * pull +
    0.1 * shake +
    0.17 * running +
    0.55 * ease(21.1, 21.5, v) * (1 - ease(21.75, 22.3, v)) +
    0.2 * ease(27.75, 28.2, v) * (1 - ease(28.5, 29.1, v)) -
    0.07 * finale;
  h.turn = -0.3 * behind + 0.3 * drop + 0.1 * pull + running * 0.16 * Math.sin(2 * PI * fz) + 0.35 * running * -0.4;
  h.flank = 0.03 * wave(3) * (1 - running) + running * 0.05 * Math.sin(2 * PI * fz) + 0.04 * wave(5) * finale;
  h.sz = -0.05 * pull + 0.05 * drop - 0.05 * behind;
  h.sx = 0;
  // ---------- head ----------
  const look = keys(v, [
    [0, 0],
    [0.7, -0.55],
    [1.9, -0.55],
    [2.5, 0.55],
    [3.4, 0.55],
    [4.1, 0.15],
    [4.8, 0],
    [8.6, 0],
    [9.6, 0.05],
  ]);
  h.by =
    look * (1 - ot1) -
    0.3 * ot1 * (R ? 0 : 1) * (1 - ease(21, 21.4, v)) +
    running * -0.86 +
    0.55 * ease(22.1, 22.5, v) * (1 - running) * -1 * (1 - ease(27.5, 28, v)) +
    0.1 * wave(4) * finale;
  h.bp =
    keys(v, [
      [0, 0.2],
      [0.7, 0.26],
      [1.9, 0.26],
      [2.5, -0.05],
      [3.5, -0.08],
      [4.2, 0.02],
      [5.2, 0.06],
      [8.6, 0.06],
      [9.8, 0.0],
    ]) +
    0.1 * pull -
    0.1 * drop +
    0.22 * ease(21.1, 21.5, v) * (1 - ease(21.8, 22.3, v)) -
    0.1 * running +
    0.26 * ease(27.6, 28.1, v) * (1 - ease(28.8, 29.4, v)) +
    finale * (-0.02 + 0.03 * wave(6)) +
    running * 0.05 * jump;
  h.br = 0.05 * wave(2) * (1 - running) + finale * (0.17 + 0.035 * wave(4, 1)) + running * (0.1 + 0.05 * Math.sin(2 * PI * fz));
  if (R) {
    const k = ease(0.55, 0.9, w) * (1 - ease(2.1, 2.7, w));
    h.by += 0.42 * Math.sin((w - 0.55) * 8.4) * k;
    h.bp += 0.2 * k;
    h.flank += 0.05 * Math.sin((w - 0.55) * 8.4) * k;
  }
  h.by += (H.glanceX || 0) * 0.35;
  h.bp += (H.glanceY || 0) * 0.18;
  h.crouch -= 0.16 * (H.jump || 0);
  h.y += 0.3 * (H.jump || 0);
  // ---------- legs ----------
  const turn =
    v < 21
      ? ease(4.2, 4.6, v) * (1 - ease(5.3, 5.7, v)) +
        ease(8.7, 9.0, v) * (1 - ease(9.7, 10.1, v)) +
        (ot ? ease(-0.1, 0.1, u) * (1 - ease(0.6, 0.85, u)) + (R ? ease(2.0, 2.2, w) * (1 - ease(2.9, 3.1, w)) : 0) : 0)
      : ease(29.0, 29.2, v) * (1 - ease(29.9, 30.1, v)) + ease(21.2, 21.4, v) * (1 - ease(21.8, 22, v));
  const stride = 0.16 * Math.max(pull, drop, behind * 0.8),
    c = Math.cos(yaw),
    si = Math.sin(yaw);
  h.foot.forEach((f, i) => {
    const g = i ? -1 : 1,
      D = 0.5,
      st = yaw / D + i * 0.5,
      k = st - Math.floor(st);
    f.x = g * (0.15 + stride * 0.25);
    f.z = -g * stride + 0.01;
    f.y = 0.055 * Math.sin(PI * ease(0.15, 0.85, k)) * turn;
    f.p = 0;
    if (running > 0) {
      // the sole stays on the ground while the body moves over it
      const z = fz + i * 0.5,
        n = Math.floor(z),
        q = z - n,
        t = q < 0.42 ? 0 : ease(0.42, 1, q),
        dd = (n + 0.21 - i * 0.5 + t) * STEP;
      pathPoint(dd, p1);
      const px = p1.x - h.x,
        pz = p1.z - h.z,
        lx = px * c - pz * si,
        lz = px * si + pz * c,
        ko = q < 0.42 ? 0 : Math.sin((PI * (q - 0.42)) / 0.58);
      f.x = lerp(f.x, lx + g * 0.105, running);
      f.z = lerp(f.z, Math.max(-0.34, Math.min(0.34, lz)), running);
      f.y = lerp(f.y, p1.y - h.y + 0.17 * ko, running);
      f.p = running * (q < 0.42 ? 0 : 0.75 * Math.sin((PI * 2 * (q - 0.42)) / 0.58) * (q < 0.71 ? 1 : 0.6));
    }
  });
  // ---------- arms ----------
  const gesture = 0.03 * wave(6),
    L1 = [0.3, 0.6 + gesture * 0.5, 0.33],
    R1 = [-0.3, 0.57 - gesture * 0.3, 0.3];
  const R2 = [-0.26, 0.6, 0.27],
    L2 = [MAGNIFIER.x + Math.sin(TILT) * 0.68 * Math.sin(-SLANTED) - 0.01, MAGNIFIER.y - Math.cos(TILT) * 0.68, MAGNIFIER.z - Math.sin(TILT) * 0.68 * Math.cos(SLANTED)];
  const belt = ease(4.2, 4.65, v) * (1 - ease(4.75, 5.3, v));
  let L = ar(ar(L1, [0.06, 0.47, 0.32], belt), L2, ease(4.75, 5.4, v)),
    Rr = ar(R1, [-0.24, 0.6, 0.34], ease(4.2, 4.7, v));
  Rr = ar(Rr, R2, ease(4.75, 5.35, v));
  let Ls = lerp(0.95, 0.85, ease(4.7, 5.3, v)),
    Rs = lerp(0.95, 0.35, ease(4.2, 5, v));
  if (ot) {
    const [q] = lasso(u),
      L3 = [0.1, 0.64, 0.4],
      T1 = [-0.16, 0.86, 0.47],
      T2 = [0.1, 0.7, 0.36],
      k = R ? 1 - ease(1.9, 2.7, w) : 1;
    let r3 = q,
      l3 = ar([0.1, 0.52, 0.34], L3, ease(0.5, 1.0, u));
    r3 = ar(r3, [-0.2, 1.02, 0.5], ease(DROP, DROP + 0.15, u));
    r3 = ar(r3, T1, pull);
    l3 = ar(l3, T2, pull);
    if (R) {
      const c2 = ease(0.5, 0.8, w) * (1 - ease(1.6, 1.95, w)),
        y = Math.sin(w * 11) * 0.13 * c2;
      r3 = ar(r3, [-0.14, 0.76, 0.42 - y], ease(0.4, 0.8, w));
      l3 = ar(l3, [0.12, 0.7, 0.36 + y], ease(0.4, 0.8, w));
      r3 = ar(r3, [-0.1, 0.5, 0.36], ease(1.75, 2.1, w));
      l3 = ar(l3, [0.1, 0.5, 0.36], ease(1.75, 2.1, w));
    }
    const b1 = ease(-0.2, 0.45, u) * (R ? 1 - ease(2.15, 2.9, w) : 1);
    L = ar(L, l3, b1 * k);
    Rr = ar(Rr, r3, b1 * k);
    Rs = lerp(Rs, 0.95, b1);
    Ls = lerp(Ls, 0.95, b1);
    if (!R) {
      const e = ease(DROP - 0.02, DROP + 0.1, u) * (1 - ease(DROP + 0.5, DROP + 0.8, u));
      Rs = lerp(Rs, 0.15, e);
    }
  }
  if (v > 21) {
    const il = ease(21.05, 21.5, v) * (1 - ease(21.75, 22.2, v));
    Rr = ar(ar(Rr, [-0.05, 0.3, 0.62], il), [-0.36, 0.62, 0.12], ease(21.75, 22.4, v));
    L = ar(ar(L, [0.18, 0.36, 0.56], il), [0.36, 0.62, 0.12], ease(21.75, 22.4, v));
    Rs = lerp(Rs, 0.25, ease(21.6, 21.9, v));
    Ls = lerp(Ls, 0.25, ease(21.6, 21.9, v));
    const sv = ease(22.2, 22.6, v) * (1 - ease(22.9, 23.2, v));
    Rr = ar(Rr, [-0.62, 1.02 + 0.05 * Math.sin(v * 16), 0.16], sv);
    L = ar(L, [0.62, 1.02 + 0.05 * Math.sin(v * 16 + 1), 0.16], sv); // joy
    const x = Math.sin(2 * PI * fz);
    Rr = ar(Rr, [-0.54, 0.84 - 0.1 * x, -0.44 + 0.1 * x], running);
    L = ar(L, [0.46, 0.92 + 0.1 * x, 0.54 - 0.08 * x], running);
    Rs = lerp(Rs, 0.06, running);
    Ls = lerp(Ls, 0.06, running);
  }
  const Qo = h.manual;
  Object.assign(Qo[0], { x: L[0], y: L[1], z: L[2], squeeze: Ls, turn: 0, flank: null, inside: null, pole: null });
  Object.assign(Qo[1], { x: Rr[0], y: Rr[1], z: Rr[2], squeeze: Rs, turn: 0, flank: null, inside: null, pole: null });
  // ---------- servo: from the platform into the hands ----------
  const X = H.servo,
    k = ease(...delay.taking, v),
    a0 = Math.atan2(-SIDE.z, SIDE.x);
  X.p.copy(ISLAND.servo.p);
  X.p.y += PLATFORM + SERVO_LOW * LAYER;
  X.q.setFromEuler(e1.set(0, a0, 0));
  X.o = LAYER;
  if (v > 27.8) {
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw),
      qx = 0.14 + 0.015 * wave(3),
      qy = 0.55 - h.crouch + 0.012 * wave(6),
      qz = 0.4;
    p2.set(h.x + qx * cs + qz * sn, h.y + qy, h.z - qx * sn + qz * cs);
    q2.setFromEuler(e1.set(0.1, yaw - 0.3, 0.05 * wave(3) - 0.03, 'YXZ'));
    e1.order = 'XYZ';
    X.p.lerp(p2, k);
    X.p.y += 0.16 * Math.sin(PI * k);
    X.q.slerp(q2, k);
    X.o = lerp(LAYER, 0.7, ease(28.2, 28.95, v));
    const g = ease(27.75, 28.15, v);
    q1.copy(X.q);
    Qo.forEach((q, i) => {
      const t = i ? -1 : 1;
      p1.set(lerp(-0.12, i ? -0.24 : 0.37, k), lerp(-0.1, i ? -0.02 : -0.03, k), lerp(-t * 0.19, i ? 0.26 : -0.1, k))
        .multiplyScalar(X.o)
        .applyQuaternion(X.q)
        .add(X.p);
      p1.x -= h.x;
      p1.y -= h.y;
      p1.z -= h.z;
      const lx = p1.x * cs - p1.z * sn,
        lz = p1.x * sn + p1.z * cs;
      q.x = lerp(q.x, lx, g);
      q.y = lerp(q.y, p1.y, g);
      q.z = lerp(q.z, lz, g);
      q.squeeze = lerp(q.squeeze, i ? lerp(0.45, 0.12, k) : 0.45, g);
      if (g > 0.5) {
        q.flank = i ? [lerp(0.1, 1, k), -0.15, lerp(1, -0.15, k)] : [-0.35 * k, lerp(-0.15, 0.1, k), 1];
        if (i) q.inside = [lerp(1, 0, k), 0, lerp(0.35, -1, k)];
        q.pole = [t * 1.0, -0.55, -0.25];
      }
    });
  }
  // ---------- face ----------
  const smile = Math.max(ease(22.1, 22.4, v), ot && !R ? ease(DROP + H.T + 0.1, DROP + H.T + 0.35, u) * (1 - ease(21, 21.2, v)) : 0, H.jump ? 1 : 0),
    frown = Math.max(ease(4.5, 5, v) * (1 - ease(8.8, 9.6, v)), ot ? ease(0.3, 0.7, u) * (1 - ease(DROP + H.T, DROP + H.T + 0.2, u)) : 0) * 0.9,
    sad = Math.max((1 - ease(3.9, 4.4, v)) * 0.85, R ? ease(0.3, 0.7, w) * (1 - ease(2.4, 3, w)) : 0);
  let open = 1;
  for (const b of [1.35, 2.75, 5.35, 7.3, 11.6, 13.4, 14.6, 20.6, 21.7]) open = Math.min(open, Math.abs(v - b) / 0.09);
  open = Math.max(0.04, Math.min(1, open));
  if (R) open = Math.min(1, Math.max(0.04, Math.abs(w - 1.3) / 0.09));
  h.eye = {
    x: 0.035 * Math.sin(h.by * 1.6) * 0.8 + 0.02 * search * Math.sin(v * 2.1) * (1 - smile),
    y: -0.02 * ease(0.1, 0.25, h.bp) + (H.glanceY || 0) * -0.02,
    o: open * lerp(1, 0.92, sad),
    k: smile,
    j: frown * (1 - smile),
    g: sad * (1 - smile),
  };
  return h;
}
