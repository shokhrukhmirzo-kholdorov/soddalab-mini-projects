// The "video" camera: a path that depends only on the lesson time (L). The pause and bookmark views are added on top of it.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { anchor } from './ribbon.js';

// L, camera, target, wide (where the whole board has to be seen: it stands further away on a narrow screen)
const PATH = [
  [0, 20, 60, 98, 0, 3, -7, 1],
  [18, 10, 45, 82, 3, 2, -3, .9],
  [40, -18, 25, 50, -14, 3, -5, .35],
  [60, -50, 26, 33, -14, 4, -10, .1],
  [72, -58, 10, 4, 0, 4.5, -9, 0],
  [80, -47, 3.5, -4.7, 33, 8, -9, 0],
  [87.2, -23, 3, -6.7, 33, 8.4, -9, 0],
  [92, -7, 2.7, -9, 33, 9.2, -9, 0],
  [96, 4.5, 2.5, -9, 33, 9.6, -9, 0],
  [104, 6.5, 4, -6.5, 33, 9.4, -9, 0],
  [116, 11, 10.5, 9, 33, 9, -9, 0],
  [134, 30, 15, 21, 32, 8, -9, 0],
  [150, 40, 20, 19, 25, 6, -9, 0],
  [165, 8, 25, 33, 17, 5, -7, 0],
  [180, -38, 21, 33, 9, 6.4, -5, 0],
  [205, -21, 18.5, 30, 20, 6, -7, 0],
  [225, 3, 14, 26, 32, 7, -9, 0],
  [238, 22, 11.5, 20, 32, 7, -9, 0],
  [250, 29, 10.8, 17.5, 31.5, 6.8, -9, 0],
  [260, 20, 24, 48, 20, 3, -6, .4],
  [270, 20, 60, 98, 0, 3, -7, 1],
];
// monotone cubic: no overshoot in the turns, continuous speed
const TG = PATH[0].slice(1).map((_, c) => {
  const d = [], m = [];
  for (let i = 0; i + 1 < PATH.length; i++) d.push((PATH[i + 1][c + 1] - PATH[i][c + 1]) / (PATH[i + 1][0] - PATH[i][0]));
  for (let i = 0; i < PATH.length; i++) {
    const a = d[i - 1], b = d[i];
    m.push(a === undefined || b === undefined ? 0 : a * b <= 0 ? 0 : 2 * a * b / (a + b));
  }
  return m;
});
function alongPath(L, o) {
  let i = 0;
  while (i < PATH.length - 2 && L > PATH[i + 1][0]) i++;
  const A = PATH[i], B = PATH[i + 1], h = B[0] - A[0], t = Math.min(1, Math.max(0, (L - A[0]) / h)), t2 = t * t, t3 = t2 * t;
  for (let c = 0; c < 7; c++) o[c] = (2 * t3 - 3 * t2 + 1) * A[c + 1] + (t3 - 2 * t2 + t) * h * TG[c][i] + (3 * t2 - 2 * t3) * B[c + 1] + (t3 - t2) * h * TG[c][i + 1];
  return o;
}
// board (0) <-> city (1)
export const cityMixAt = (L) => ease(62, 77.5, L) * (1 - ease(237, 247, L));

export function buildCamera(calm) {
  const o = [], p = new THREE.Vector3(), n = new THREE.Vector3(), p2 = new THREE.Vector3(), n2 = new THREE.Vector3(), d = new THREE.Vector3();
  const K = {
    p, n, F: 100, ko: 1, tan: .4,
    update({ L, toDesk, mark, pause, near, wave }) {
      alongPath(L, o);
      p.set(o[0], o[1], o[2]);
      n.set(o[3], o[4], o[5]);
      const uz = Math.max(1, .47 / K.tan);   // narrow screen
      p.sub(n).multiplyScalar(lerp(1, uz * 1.02, o[6])).add(n);
      // pause: a slow turn around the frozen moment (the video is stopped, the eye is alive)
      const cityMix = cityMixAt(L), sway = pause * (1 - toDesk) * (calm ? .25 : 1);
      const closeUp = Math.exp(-(((L - 96) / 7) ** 2)) * ease(0, 1, near);
      if (closeUp > .001) {   // moves closer to the diode while a bookmark is being placed
        p.lerp(p2.set(10.8, 3.9, -4.6), closeUp);
        n.lerp(n2.set(33, 10.7, K.tan > .4 ? -11.6 : -9.8), closeUp);
      }
      if (sway > .001) {
        d.subVectors(p, n);
        const a = (wave(3) * .075 + wave(5, 1) * .02) * sway, c = Math.cos(a), s = Math.sin(a);
        p.set(n.x + d.x * c - d.z * s, Math.max(1.5, p.y + wave(4, 2) * sway * .03 * d.length() * .4), n.z + d.x * s + d.z * c);
      }
      if (toDesk > 0) {   // the real part on the desk: rises back and up on the way out
        const a = anchor(mark), e = ease(0, 1, toDesk), y = Math.sin(Math.PI * e), narrow = Math.max(1, .36 / K.tan);
        if (a.diode) {
          p2.set(a.x - 3.6, 10.6, a.z + 26.5 * narrow);
          n2.set(a.x - 2.2 / narrow, 7.3, a.z);
        } else {
          p2.set(a.x - 1, a.h + 11, a.z + 42 * narrow);
          n2.set(a.x - 3 / narrow, a.h * .5, a.z);
        }
        p2.x += wave(2) * .9;
        p2.y += wave(3, 1) * .3;
        p.lerp(p2, e);
        n.lerp(n2, e);
        p.y += y * 20 * cityMix;
        p.z += y * 16 * cityMix;
      }
      d.subVectors(n, p);
      K.F = d.length();
      if (toDesk < .5 && cityMix > .5) K.F = Math.min(K.F, 60);
      const M = cityMix * (1 - ease(0, .62, toDesk)), kt = .2 * (27 / K.F) ** .62;
      K.M = M;
      K.ko = Math.exp(lerp(Math.log(kt), 0, ease(0, 1, M)));
      return K;
    },
  };
  return K;
}
