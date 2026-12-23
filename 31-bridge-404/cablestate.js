// State of the cable: in the hand, on the hook, thrown, connected, coming back and under the path
import * as THREE from 'three';
import { ease, lerp, RING } from './place.js';
import { lasso } from './pose.js';
import { DROP, height, dangle } from './cable.js';
import { pathShare } from './bridge.js';
const V = THREE.Vector3,
  G = 9.8;
export function buildCableCase() {
  const k = { K1: new V(), K2: new V(), detail: new V(), flank: new V(0, 0, 1), h: 0, ripple: 0, lie: 0, clock: 0 },
    a = new V(),
    b = new V(),
    c = new V(),
    A0 = new V(),
    kR = new V(),
    kL = new V(),
    il = new V(),
    B1 = new V(),
    vb = new V(),
    sy = new V(),
    count = new V();
  return (H, rob, servo) => {
    const { v, u, w, n } = H;
    rob.palm(1, kR);
    rob.palm(0, kL);
    rob.bodyWorld(0, -0.232, 0.268, il);
    k.h = 0;
    k.ripple = 0;
    k.lie = 0;
    // in the hand (step 1)
    k.K1.copy(kR);
    k.K2.copy(kL);
    rob.world(0, 0, 0, a);
    rob.world(0.62, 0.42, 0.8, b).sub(a).normalize();
    k.detail.copy(kL).addScaledVector(b, 0.24);
    k.flank.copy(b);
    // on the belt hook: the plug hangs down
    const hanging = (t) => {
      if (t <= 0) return;
      c.copy(il);
      c.y += 0.1;
      k.K1.lerp(c, t);
      k.K2.lerp(c, t);
      rob.world(0, -1, 0.28, b).sub(a).normalize();
      k.flank.lerp(b, t).normalize();
      c.copy(il).addScaledVector(b, 0.11);
      k.detail.lerp(c, t);
    };
    hanging(ease(4.25, 4.95, v));
    if (u > 0.3) {
      const [, z] = lasso(Math.min(u, DROP)),
        R = w > 0,
        t1 = ease(0.36, 0.58, u);
      k.K2.lerp(kR, t1);
      k.K1.lerp(kL, ease(0.5, 0.85, u));
      rob.world(...z, b);
      if (u < DROP) {
        k.detail.lerp(b, t1);
        c.subVectors(b, kR).normalize();
        k.flank.lerp(c, t1).normalize();
        k.ripple = 0.4 * ease(0.8, 1.1, u);
      } else {
        // flight: constant horizontal speed, height under gravity. The release point lies on the line to the target
        A0.copy(b);
        const t = u - DROP,
          T = n.T,
          q = Math.min(1, t / T),
          h0 = height(T);
        k.detail.lerpVectors(A0, n.hit, q);
        k.detail.y += 0.5 * G * T * T * q * (1 - q);
        k.flank.subVectors(n.hit, A0).divideScalar(T);
        k.flank.y += 0.5 * G * T * (1 - 2 * q);
        k.flank.normalize();
        k.h = height(Math.min(t, T));
        k.ripple = 1 - 0.55 * q;
        servo && sy.set(1, 0, 0).applyQuaternion(servo.q);
        if (n.kind === 'hookUp') k.flank.lerp(sy, ease(0.72, 1, q)).normalize();
        if (t > T && !R) {
          const l = t - T;
          k.h = dangle(l, h0, -0.2);
          k.ripple = 0.9 * Math.exp(-l * 2.2);
        }
        if (R) {
          // return: it bounces down, then the robot pulls it in
          const L0 = 0.5,
            y = Math.min(w, L0);
          vb.copy(n.d).multiplyScalar(n.kind === 'tooFar' ? -0.7 : -1.5);
          vb.y = n.kind === 'tooFar' ? -1.0 : 0.9;
          B1.copy(n.hit).addScaledVector(vb, y);
          B1.y -= 0.5 * G * y * y;
          k.detail.copy(B1);
          if (w > L0) {
            const z2 = Math.min(1, (w - L0) / 1.45),
              g = z2 * z2 * (3 - 2 * z2);
            count.copy(kR).addScaledVector(n.d, 0.16);
            count.y -= 0.16;
            const X = lerp(B1.x, count.x, g),
              Z = lerp(B1.z, count.z, g),
              uz = Math.hypot(X - count.x, Z - count.z),
              f = B1.y,
              low = lerp(f, count.y, Math.min(1, g * 1.12)) - 0.9 * Math.sin(Math.PI * Math.min(1, g * 1.35)) * (g < 0.74 ? 1 : 0);
            k.detail.set(X, Math.max(low, uz < 3.6 ? lerp(count.y - 0.05, 0.34, ease(0, 3, uz)) : -9), Z);
          }
          k.h = dangle(w * 1.4, h0, -0.3) * ease(0.2, 3.5, k.detail.distanceTo(kR));
          k.ripple = 1.1 * (1 - ease(0.6, 1.9, w));
          c.subVectors(k.detail, kR).normalize();
          k.flank.lerp(c, ease(0, 0.4, w)).normalize();
          hanging(ease(1.85, 2.25, w));
        }
      }
    }
    if (v > 21) {
      const t = ease(21.25, 21.6, v);
      k.K1.lerp(RING, t);
      k.K2.lerp(RING, t);
      k.h = lerp(k.h, 0.02, t);
      k.lie = pathShare(H.b);
      k.ripple *= 1 - t;
      c.set(-0.34, -0.09, 0).multiplyScalar(servo.o).applyQuaternion(servo.q).add(servo.p);
      k.detail.copy(c);
      k.flank.copy(sy);
    }
    return k;
  };
}
