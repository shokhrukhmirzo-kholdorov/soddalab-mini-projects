// Camera with three shots: board, close-up of the splice, projector. The shot is fitted to the space the panel leaves free.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { spliceStages, homePlace, G } from './layout.js';

const V = THREE.Vector3;
export function buildCamera(camera, slow) {
  let W = 1,
    H = 1,
    R = { x: 0, y: 0, w: 1, h: 1 },
    tg = 0.3;
  const p = new V(),
    l = new V(),
    a = new V(),
    b = new V(),
    u = {},
    K = {};
  K.resize = (w, h, r) => {
    W = w;
    H = h;
    R = r;
    tg = Math.tan((camera.fov * Math.PI) / 360);
    camera.setViewOffset(W, H, W / 2 - (R.x + R.w / 2), H / 2 - (R.y + R.h / 2), W, H);
  };
  const D = (hw, hh) => Math.max((hw * H) / (R.w * tg), (hh * H) / (R.h * tg));
  K.update = (s, B) => {
    const X = B.X,
      upright = G.upright,
      i = X.k.findIndex((k) => k.mT > 0 && k.mT < 1),
      M = i >= 0 ? spliceStages(X.k[i].mT) : null,
      wave = s.wave,
      sk = slow ? 0 : 1;
    // board
    l.set(0, upright ? 0.18 : 0.25, 0);
    p.set(l.x + wave(1) * 0.22 * sk, l.y + 0.12 + wave(2, 1) * 0.05 * sk, D(upright ? 1.93 : 3.32, upright ? 1.95 : 2.0) + wave(1, 2) * 0.1 * sk);
    // splice
    if (M) {
      const k = B.L.k[i],
        q = M.closeUp * (slow ? 0.7 : 1);
      homePlace(k.lane, k.slot, X, u);
      a.set(u.x, u.y + 0.02, u.z + 1.25);
      l.lerp(a, q);
      b.set(a.x + 0.12 + wave(2) * 0.05 * sk, a.y - 0.05, a.z + D(upright ? 0.62 : 1.0, 0.6));
      p.lerp(b, q);
    }
    // projector
    if (X.pk > 0) {
      const q = ease(0.05, 1, X.pk);
      if (upright) {
        a.set(6.8, 1.02, 0);
        b.set(6.95, 0.7, D(1.42, 2.25));
      } else if (G.narrow) {
        a.set(7.42, 0.3, 0);
        b.set(7.15, 0.18, D(2.42, 1.9));
      } else {
        a.set(7.72, 0.24, 0);
        b.set(7.35, 0.12, D(3.05, 1.78));
      }
      b.x += wave(1, 1) * 0.12 * sk;
      b.z -= 0.35 * X.ray * sk;
      l.lerp(a, q);
      p.lerp(b, q);
      p.z += Math.sin(Math.PI * q) * 0.8;
    }
    camera.position.copy(p);
    camera.lookAt(l);
    if (s.live && !slow) {
      const m = p.distanceTo(l) * 0.022;
      a.setFromMatrixColumn(camera.matrixWorld, 0);
      camera.position.addScaledVector(a, s.mouse.x * m);
      camera.position.y += s.mouse.y * m * 0.5;
      camera.lookAt(l);
    }
    camera.updateMatrixWorld();
    K.focal = M
      ? lerp(p.distanceTo(l), p.z - (u.z + 1.25), M.closeUp)
      : lerp(p.distanceTo(l) - 0.3, 2 / (1.15 / Math.max(1, p.z - 0.62) + 0.85 / (p.z + 2.8)), X.pk);
    return K;
  };
  const v = new V();
  K.toScreen = (x, y, z) => {
    v.set(x, y, z).project(camera);
    return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
  };
  const rc = new THREE.Raycaster(),
    n = new THREE.Vector2();
  K.onPlane = (sx, sy, z) => {
    n.set((sx / W) * 2 - 1, 1 - (sy / H) * 2);
    rc.setFromCamera(n, camera);
    const o = rc.ray.origin,
      d = rc.ray.direction,
      t = (z - o.z) / d.z;
    return [o.x + d.x * t, o.y + d.y * t];
  };
  return K;
}
