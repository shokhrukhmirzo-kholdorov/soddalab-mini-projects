// Camera: every phase has a view of its own. The distance follows from the space the panel leaves free, so the subject is complete in all three formats
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';

const V = THREE.Vector3;
export function buildCamera(camera) {
  const K = Array.from({ length: 6 }, () => ({ p: new V(), t: new V() })),
    P = new V(),
    Tt = new V(),
    wipe = { p: new V(), t: new V(), present: false },
    bJ = [0, 1, 0, 1];
  let present = false,
    nearL = 0,
    frameL = null;
  return {
    // R: the result of the structure; place: the free rectangle [x0, x1, y0, y1]; fly: share of the flight or -1
    lay(v, R, place, s, { dt = 0, calm = false, detail = 0, upright = false, toPlaque = null } = {}) {
      const W = innerWidth,
        H = innerHeight,
        k = s.live && present ? 1 - Math.exp(-dt * 7) : 1;
      for (let i = 0; i < 4; i++) bJ[i] = lerp(bJ[i], place[i], k);
      present = true;
      const th = Math.tan((camera.fov * Math.PI) / 360),
        tw = th * camera.aspect,
        fx = tw * (bJ[1] - bJ[0]),
        fy = th * (bJ[3] - bJ[2]),
        sk = calm && s.live ? 0 : 1,
        a = s.wave(1) * sk,
        b = s.wave(2, 1) * sk,
        { A, B } = R;
      const frame = (q, x, y, z, rx, ry, az, el) => {
        const d = Math.max(rx / fx, ry / fy);
        q.t.set(x, y, z);
        q.p
          .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
          .multiplyScalar(d)
          .add(q.t);
      };
      // 1 museum, 2 picture in the arch, 3 layers, 4 single frame, 5 side by side
      const near = ease(0, 4, v) * (1 - ease(33.8, 37, v)),
        wide = Math.min(1.5, Math.max(1, fx / fy / 1.6));
      frame(
        K[0],
        0,
        lerp(2.02, 1.93, near),
        0,
        upright ? lerp(2.42, 2.22, near) : 2.0,
        lerp(2.28, 2.1, near) / (wide > 1.2 ? 1.02 : 1),
        0.035 * a,
        -0.045 + 0.008 * b,
      );
      frame(K[1], 0, 1.72, 0, 1.52, 1.98, 0.05 * a - 0.03, -0.02 + 0.008 * b);
      frame(
        K[2],
        upright ? -0.3 : -0.62,
        1.78 + A.raise / 2,
        1.7,
        A.W / 2 + (upright ? 1.0 : 1.3),
        (upright ? 2.3 : 2.16) + A.raise * 0.85,
        -0.27 + 0.03 * a,
        0.02 + 0.01 * b,
      );
      // the frame fits completely, even while it is still raised and its plaque hangs down
      const low = Math.min(A.y, A.y + A.ly) - (A.y < 0 ? A.y : 0),
        top = A.H + (A.y < 0 ? 0 : A.y);
      const close = 1 - 0.05 * ease(22, 27, v);
      frame(
        K[3],
        0,
        (low + top) / 2 - 0.03,
        A.z,
        (A.W / 2 + 0.3) * close,
        ((top - low) / 2 + 0.36) * close,
        0.05 * a + 0.16 * ease(15.4, 17, v) * (1 - ease(17, 20.4, v)) * sk,
        -0.01 + 0.008 * b,
      );
      if (upright) frame(K[4], 0, 2.46, 1.7, R.Wk * 0.4 + 0.2, 2.54, 0.04 * a, 0 + 0.008 * b);
      else frame(K[4], 0, 1.52, 1.7, R.total / 2 + 0.26, 1.66, 0.045 * a, -0.01 + 0.008 * b);
      P.copy(K[0].p);
      Tt.copy(K[0].t);
      const qo = (q, w) => {
        P.lerp(q.p, w);
        Tt.lerp(q.t, w);
      };
      qo(K[1], ease(3.9, 7, v));
      qo(K[2], ease(9, 11.2, v));
      qo(K[3], ease(15.3, 17.8, v));
      qo(K[4], upright ? ease(27.7, 29.4, v) : ease(28, 30.6, v));
      qo(K[0], ease(33.9, 36.6, v));
      nearL = s.live ? lerp(nearL, toPlaque ? 1 : 0, 1 - Math.exp(-dt * 6)) : 0;
      if (toPlaque) frameL = toPlaque;
      if (nearL > 0.002 && frameL) {
        const F = frameL;
        frame(K[5], F.x, F.y + F.ly + F.hp / 2 + 0.12, F.z + F.lz, F.L.w / 2 + 0.34, F.hp / 2 + 0.3, 0.05 * a, 0);
        qo(K[5], nearL);
      }
      if (detail > 0) {
        const e = Math.sin(Math.PI * detail) * sk;
        P.y -= 0.25 * e;
        Tt.y -= 0.1 * e;
      }
      if (calm && s.live && wipe.present) {
        const q = 1 - Math.exp(-dt * 1.8);
        wipe.p.lerp(P, q);
        wipe.t.lerp(Tt, q);
      } else {
        wipe.p.copy(P);
        wipe.t.copy(Tt);
        wipe.present = true;
      }
      camera.position.copy(wipe.p);
      camera.position.y = Math.max(0.35, camera.position.y);
      camera.up.set(0, 1, 0);
      camera.lookAt(wipe.t);
      camera.setViewOffset(W, H, (0.5 - (bJ[0] + bJ[1]) / 2) * W, (0.5 - (bJ[2] + bJ[3]) / 2) * H, W, H);
      camera.updateMatrixWorld();
      return H / 2 / th / camera.position.distanceTo(wipe.t); // pixels / unit
    },
  };
}
