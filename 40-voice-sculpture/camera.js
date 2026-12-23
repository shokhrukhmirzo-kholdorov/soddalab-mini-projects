// Camera: every view is given by the half width and half height that must fit; the distance follows from the shape of the screen
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { XA } from './hall.js';
import { D, TOTAL } from './state.js';

export const SLOW = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const KO = { tx: .87, ty: .345 };                                // half tangents of the free area (written by main.js on resize)
const og = (a, b, k) => { const o = {}; for (const n in a) o[n] = n === 'd' ? Math.exp(lerp(Math.log(a.d), Math.log(b.d), k)) : lerp(a[n], b[n], k); return o; };
const view = (x, y, w, h, yaw = 0, p = .1) => ({ x, y, z: 0, yaw, p, d: Math.max(w / KO.tx, h / KO.ty) });

// st: { y, height, upright, xb (place of the right edge) }
export function cameraTally(v, st, wave) {
  const { y, upright, xb, sx0 } = st, e = SLOW ? .25 : 1;
  const A = upright ? view(XA + .25, 2.05, 2.15, 2.5, -.05, .07) : view(XA + 1.25, 1.72, 3.2, 2.25, .03, .06);
  A.x = Math.min(A.x, -3 - A.d * KO.tx);                                  // on a very wide screen the cassette on the second podium stays out of the picture, so the loop has no seam
  const A2 = { ...A, d: A.d * .93, x: A.x + .25 };
  const Bk = upright ? view(0, y - .55, 4.45, st.tall + 1.6, 0, .07) : view(0, y - .42, 4.95, 2.5, 0, .055), B2 = { ...Bk, d: Bk.d * .95, x: upright ? .1 : -.8, yaw: upright ? -.2 : 0 };
  const I = upright ? view(xb - .02, .50, .60, .80, .20, .13) : view(xb + .01, .315, .92, .455, .20, .10), I2 = { ...I, d: I.d * .95, yaw: I.yaw + .05 };
  const S = upright ? view(sx0, y - .3, 2.7, st.tall + 1.5, .0, .06) : view(sx0, y - .36, 3.4, 2.45, 0, .05), S2 = { ...S, d: S.d * .95 };
  const K = upright ? view(0, 1.45, 2.42, 1.9, -.10, .06) : view(0, 1.33, 2.7, 1.80, -.10, .045), K2 = { ...K, yaw: .10, d: K.d * .97 };
  let k;
  if (v < 1.9) k = og(A, A2, ease(0, 2.2, v)); else if (v < 5.3) k = og(og(A, A2, ease(0, 2.2, v)), Bk, ease(1.9, 5.3, v)); else if (v < D.innermost) k = og(Bk, B2, ease(6, 11.5, v));
  else if (v < 16.6) k = og(B2, I, ease(D.innermost, 16.6, v)); else if (v < 21) k = og(I, I2, ease(16.6, 21, v)); else if (v < 22.9) k = og(I2, S, ease(21, 22.9, v));
  else if (v < 27.4) k = og(S, S2, ease(22.9, 27.4, v)); else if (v < 29.8) k = og(S2, K, ease(27.4, 29.8, v)); else if (v < D.goingBack) k = og(K, K2, ease(29.8, D.goingBack + .8, v));
  else k = og(og(K, K2, ease(29.8, D.goingBack + .8, v)), A, ease(D.goingBack, TOTAL, v));
  if (upright) k.d *= Math.exp(.32 * Math.sin(Math.PI * ease(1.9, 5.3, v)) + .72 * Math.sin(Math.PI * ease(D.goingBack, TOTAL, v)));      // on an upright screen there is no empty picture between the two podiums
  k.yaw += wave(1) * .022 * e; k.p += wave(2, 1) * .007 * e; return k;
}
const f = new THREE.Vector3();
export function putCamera(c, k) {
  f.set(Math.sin(k.yaw) * Math.cos(k.p), Math.sin(k.p), Math.cos(k.yaw) * Math.cos(k.p)); c.position.set(k.x, k.y, k.z).addScaledVector(f, k.d);
  c.position.y = Math.max(.25, c.position.y); c.up.set(0, 1, 0); c.lookAt(k.x, k.y, k.z);
}
