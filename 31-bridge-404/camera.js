// Camera: every step has its own shot. The distance follows from the space the panel leaves free, so the picture is complete in every format
import * as THREE from 'three';
import { ease, lerp, HOME, ISLAND, S0 } from './place.js';
import { walk, pathPoint } from './pose.js';
import { CAM_SIDE as CAM_SIDE_YAW } from './workshop.js';

const V = THREE.Vector3;
// the rectangle left free by the panel: [x0, x1, y0, y1] as parts of the screen (y down)
export function freePlace(w, h, degree) {
  const upright = w / h < 0.8,
    low = !upright && h < 520;
  if (upright) {
    const a = [0, 1, Math.min(0.46, 330 / h), 1],
      b = [0, 1, 0.07, 0.44];
    return a.map((x, i) => lerp(x, b[i], degree));
  }
  const a = [low ? 344 / w : Math.min(0.4, 444 / w), 1, 0, 1],
    b = [low ? 420 / w : Math.min(0.46, 612 / w), 1, 0, 1];
  return a.map((x, i) => lerp(x, b[i], degree));
}
const K = () => ({ p: new V(), t: new V() });
export function buildCamera(camera) {
  const A = Array.from({ length: 7 }, K),
    P = new V(),
    Tt = new V(),
    n = new V(),
    m = new V(),
    smooth = K();
  let present = false,
    upright = false,
    tw = 1,
    th = 1,
    W = 1,
    Hh = 1,
    place = [0, 1, 0, 1];
  const frame = (k, t, az, el, rx, ry) => {
    const d = Math.max(rx / (tw * (place[1] - place[0])), ry / (th * (place[3] - place[2])));
    k.t.copy(t);
    k.p
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(d)
      .add(t);
    return k;
  };
  // distance and center at which the points exactly fit the free space: the near robot and the far island are both in the shot
  const o = new V(),
    u = new V(),
    r = new V(),
    q = new V(),
    nk = Array.from({ length: 6 }, () => new V());
  const fit = (k, count, az, el, mx, my) => {
    o.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    r.set(Math.cos(az), 0, -Math.sin(az));
    u.crossVectors(o, r);
    k.t.set(0, 0, 0);
    for (let i = 0; i < count; i++) k.t.addScaledVector(nk[i], 1 / count);
    let d = 3 + nk[1].distanceTo(nk[2]);
    const X = tw * (place[1] - place[0]) * mx,
      Y = th * (place[3] - place[2]) * my;
    for (let i = 0; i < 30; i++) {
      k.p.copy(k.t).addScaledVector(o, d);
      let x0 = 9,
        x1 = -9,
        y0 = 9,
        y1 = -9,
        zm = 99;
      for (let j = 0; j < count; j++) {
        q.subVectors(nk[j], k.p);
        const z = Math.max(0.3, -q.dot(o)),
          x = q.dot(r) / z,
          y = q.dot(u) / z;
        zm = Math.min(zm, z);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      k.t.addScaledVector(r, ((x0 + x1) / 2) * zm * 0.9).addScaledVector(u, ((y0 + y1) / 2) * zm * 0.9);
      d = Math.max(d + 4.4 - zm, d * Math.min(1.5, Math.max(0.6, Math.max((x1 - x0) / 2 / X, (y1 - y0) / 2 / Y))) ** 0.8);
    }
    k.p.copy(k.t).addScaledVector(o, d);
    return k;
  };
  return {
    get upright() {
      return upright;
    },
    put(H, h, magnifier, s, dt, calm, island, atHome) {
      W = innerWidth;
      Hh = innerHeight;
      const v = H.v;
      upright = W / Hh < 0.8;
      const white = ease(28.3, 29.5, v) * (1 - ease(35.0, 35.8, v));
      place = freePlace(W, Hh, Math.max(white, island.k, upright ? ease(0, 1, atHome) : 0)); // on a phone the home page sits at the bottom, like a lesson
      th = Math.tan((camera.fov * Math.PI) / 360);
      tw = th * camera.aspect;
      const sway = s.wave(1) * 0.03,
        jo2 = s.wave(2, 1) * 0.02;
      // 1: broken road, 2: the magnifier comes out, 3: lens over the shoulder, 4: throw, 5: bridge, 6: workshop
      if (upright) frame(A[0], n.set(0.38, 0.95, -0.2), -0.1 + sway, 0.13 + jo2, 1.95, 1.7);
      else frame(A[0], n.set(1.55, 0.95, -0.2), -0.02 + sway, 0.13 + jo2, 3.1, 1.95);
      frame(A[1], n.set(HOME.x + (upright ? 0.42 : 0.42), 1.02, HOME.z), 0.16 + sway * 1.5 + 0.1 * Math.sin((v - 5) * 0.5), 0.06 + jo2, upright ? 1.02 : 1.28, upright ? 1.05 : 1.02);
      m.set(0, 0, 1).transformDirection(magnifier.G.matrixWorld);
      n.copy(magnifier.G.position);
      const D = Math.max((upright ? 0.55 : 0.66) / (tw * (place[1] - place[0])), 0.57 / (th * (place[3] - place[2])));
      A[2].t.copy(n).addScaledVector(m, 0.5);
      n.set(m.z, 0, -m.x).multiplyScalar(upright ? 0 : -0.1);
      A[2].t.add(n);
      A[2].p.copy(magnifier.G.position).add(n).addScaledVector(m, -D);
      A[2].p.y += 0.02 + jo2 * 0.4;
      A[2].p.addScaledVector(n, upright ? 0 : 1.4);
      if (upright) A[2].p.addScaledVector(u.set(m.z, 0, -m.x), -0.16);
      A[2].p.x += sway * 0.3;
      const N = H.n.pt;
      nk[0].set(HOME.x - 0.55, 0, HOME.z);
      nk[1].set(HOME.x, 1.75, HOME.z);
      nk[2].set(N.x, N.y + 1.5, N.z);
      nk[3].set(N.x, N.y - 0.3, N.z);
      nk[4].copy(N).addScaledVector(m.set(1, 0, 0), 0.9);
      nk[5].copy(N).addScaledVector(m, -0.9);
      // when the throw goes to another island, the camera looks the same way from the side
      const yn = Math.atan2(N.x - HOME.x, N.z - HOME.z),
        bk = upright ? 2.62 : 2.45,
        xz = H.n.id === 'servo' ? null : Math.atan2(Math.sin(yn - bk), Math.cos(yn - bk));
      fit(A[3], 6, (xz ?? (upright ? -0.52 : lerp(-0.24, -0.08, ease(17, 20, v)))) + sway, (upright ? 0.17 : 0.115) + jo2, upright ? 0.9 : 0.88, 0.8);
      const d = walk(v),
        y = ease(22.3, 27.4, v);
      pathPoint(d, n);
      m.copy(n).lerp(ISLAND.servo.p, upright ? 0.2 - 0.08 * y : 0.44 - 0.1 * y);
      m.y = lerp(m.y, n.y + 0.95, 0.55) + 0.1;
      if (upright) frame(A[4], m, lerp(-0.62, 0.5, y) + sway, lerp(0.3, 0.17, y), lerp(2.2, 1.7, y), 1.8);
      else frame(A[4], m, lerp(-0.1, 0.42, y) + sway, lerp(0.26, 0.16, y), lerp(3.5, 2.85, y), lerp(1.95, 1.6, y));
      n.set(h.x, h.y + 0.86, h.z);
      m.set(Math.cos(CAM_SIDE_YAW), 0, -Math.sin(CAM_SIDE_YAW));
      n.addScaledVector(m, upright ? 0.1 : 0.16);
      frame(A[5], n, CAM_SIDE_YAW + 0.1 + sway * 1.4 - 0.16 * ease(29, 35, v), 0.12 + jo2, upright ? 0.92 : 1.12, upright ? 0.86 : 0.8);
      P.copy(A[0].p);
      Tt.copy(A[0].t);
      const qo = (k, w) => {
        P.lerp(k.p, w);
        Tt.lerp(k.t, w);
      };
      qo(A[1], ease(4.1, 5.9, v));
      qo(A[2], H.kL);
      // on its way behind the magnifier the camera goes around the robot's head
      const yo = Math.sin(Math.PI * H.kL);
      if (yo > 0.001) {
        n.set(P.x - h.x, 0, P.z - h.z);
        const L = n.length() || 1,
          needed = (upright ? 2.9 : 3.1) * yo ** 0.8;
        P.addScaledVector(n, ((L ** 4 + needed ** 4) ** 0.25 - L) / L);
      }
      qo(A[3], H.kO);
      qo(A[4], ease(21.6, 23.4, v));
      qo(A[5], ease(26.9, 29.4, v));
      if (island.k > 0.001) {
        const o = ISLAND[island.id];
        frame(A[6], n.set(o.p.x, o.p.y + 0.5, o.p.z), -0.12 + sway * 2, 0.16 + jo2, 1.25, 1.15);
        const w = island.k;
        P.lerp(A[6].p, w);
        P.y += Math.sin(w * Math.PI) * 1.2;
        Tt.lerp(A[6].t, w);
      }
      const e = ease(34.95, 36, v);
      if (v > 30) {
        P.y += e * 2.6;
        P.z += e * 3.2;
        Tt.y += e * 1.2;
      }
      if (v < 0) {
        P.y += v * v * 1.1;
        P.z += v * v * 1.3;
      } // into the cloud and out of it
      if (calm && s.live && present) {
        const q = 1 - Math.exp(-dt * 1.7);
        smooth.p.lerp(P, q);
        smooth.t.lerp(Tt, q);
      } else {
        smooth.p.copy(P);
        smooth.t.copy(Tt);
        present = true;
      }
      camera.position.copy(smooth.p);
      camera.up.set(0, 1, 0);
      camera.lookAt(smooth.t);
      camera.setViewOffset(W, Hh, (0.5 - (place[0] + place[1]) / 2) * W, (0.5 - (place[2] + place[3]) / 2) * Hh, W, Hh);
      camera.updateMatrixWorld();
    },
  };
}
