// Camera: a mix of four views (box, air, placing, finale); the distance follows from the free space
import * as THREE from 'three';

export function buildCamera(camera) {
  const place = { x: 0, y: 0, w: 1, h: 1 }, P = new THREE.Vector3(), Q = new THREE.Vector3(); let H = [], distance = 5;
  const K = { narrow: false, wide: 1, J: null };
  K.spot = (r, W, Hh) => {
    Object.assign(place, r); const cx = r.x + r.w / 2, cy = r.y + r.h / 2, a = r.w / r.h, narrow = K.narrow = a < 1.25; K.wide = a < 1 ? .9 : 1; const low = Hh < 520;
    camera.setViewOffset(W, Hh, W / 2 - cx, Hh / 2 - cy, W, Hh);
    // [target x,y,z; elevation; half width, half height]
    H = narrow ? [[0, 1.55, -.1, .44, 2.1, 1.9], [0, 5.48, 0, .07, 1.13, 1.32], [0, 1.98, 0, .33, 2.12, 2.25], [0, 1.75, 0, .56, 2.12, 2.1]]
      : [[0, 1.4, -.1, .44, 2.7, 1.78], [0, 5.48, 0, .07, 1.5, 1.13], [.5, 1.62, 0, .34, 3.2, 1.82], [0, 1.82, 0, .56, 2.3, 2.14]];
    K.J = narrow ? { x: 0, y: 3.56, z: .55, rx: -.12, ry: 0, rz: .045, s: 1.38, sl: 1.15, lz: .66, dx: 3.6, dy: 1.2 } : { x: low ? 2.56 : 2.6, y: 2.3, z: .4, rx: -.1, ry: -.2, rz: low ? .07 : .11, s: low ? 1.28 : 1.14, sl: low ? 1.36 : 1.15, lz: low ? .64 : .66, dx: 2.6, dy: 1.6 };
    const tg = Math.tan(camera.fov * Math.PI / 360), fw = tg * W / Hh * (r.w / W), fh = tg * (r.h / Hh);
    H = H.map((h) => [...h, Math.max(h[4] / fw, h[5] / fh) + .55]);
  };
  K.update = (weight, wave, calm, opened) => {
    const x = [0, 0, 0, 0, 0];
    let assemble = 0;
    weight.forEach((w, i) => { assemble += w; x[0] += H[i][0] * w; x[1] += H[i][1] * w; x[2] += H[i][2] * w; x[3] += H[i][3] * w; x[4] += H[i][6] * w; });
    for (let i = 0; i < 5; i++) x[i] /= assemble;
    x[1] -= weight[0] * (1 - opened * opened * (3 - 2 * opened)) * (K.narrow ? .72 : .5);   // the closed box sits in the middle of the frame
    const az = calm ? 0 : wave(2) * .05, el = x[3] + (calm ? 0 : wave(3, 1) * .012); distance = x[4]; Q.set(x[0], x[1], x[2]);
    P.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(distance).add(Q);
    camera.position.copy(P);
    camera.lookAt(Q);
  };
  K.distance = () => distance; return K;
}
