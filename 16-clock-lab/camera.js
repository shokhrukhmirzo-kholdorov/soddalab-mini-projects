// Camera: a wide view and a close view beside the slot. A shot is given by the width and height it needs, the distance adapts to the screen.
import * as THREE from 'three';
import { keys, lerp, ease } from '../shared/utils.js';
import { R_SLOT } from './measures.js';
const G = Math.PI / 180, CALM_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function buildCamera(camera) {
  const target = new THREE.Vector3(); let W = 1, H = 1, place = { x: 0, y: 0, w: 1, h: 1 }, original = place, passJ = place, upright = false, tg = .268, viewShift = null;
  return {
    target, calmMotion: CALM_MOTION,
    resize(w, h, j, jt) {
      W = w; H = h; place = original = j; passJ = jt; upright = j.w < j.h * .95; tg = Math.tan(camera.fov * Math.PI / 360);
      if (viewShift) camera.setViewOffset(w, h, ...viewShift, w, h);                      // the view stays in place when the quality level changes
    },
    update(v, { near, phi, base, wide, wave, pass }) {
      const J = {}; for (const n in original) J[n] = lerp(original[n], passJ[n], pass); place = J;
      viewShift = [W / 2 - (J.x + J.w / 2), H / 2 - (J.y + J.h / 2)]; camera.setViewOffset(W, H, ...viewShift, W, H);
      const c = near * (1 - .72 * wide) * (CALM_MOTION ? .6 : 1);         // closeness; the direction always faces the chosen slot
      const az = keys(v, [[0, -7], [4, 5], [9, -3], [28, -3], [33.5, 5], [38, -7]]) * G + wave(2) * .012;
      const el = keys(v, [[0, 19], [4, 21], [7, 27], [28, 27], [31, 21], [34.5, 21], [38, 19]]), y = keys(v, [[0, 1.2], [4, 1.15], [7, .7], [28, .75], [31, 1.35], [34, 1.35], [38, 1.2]]);
      const breadth = keys(v, [[0, 12], [4, 11.6], [7.2, 13.7], [28, 13.7], [32, 13.4], [35, 13.7], [38, 12]]) * (upright ? .93 : 1), tallness = keys(v, [[0, 8.6], [4, 8.2], [7, 8.8], [28, 8.8], [32, 8.4], [38, 8.6]]);
      const strike = ease(15.2, 16.2, v) * (1 - ease(17, 18.2, v)), placed = ease(23, 24.4, v) * (1 - ease(25.6, 27, v)), y2 = Math.max(strike, placed);
      const A = lerp(base + az, phi + 4 * G + wave(1) * .02, near), E = lerp(el, 47, c) * G, r = (R_SLOT - .3) * c, a = lerp(base, phi, near);
      const e2 = Math.exp(lerp(Math.log(breadth), Math.log(6.6 - .8 * y2), c)), b2 = Math.exp(lerp(Math.log(tallness), Math.log(5 - .6 * y2), c));
      const d = Math.max(e2 / place.w, b2 / place.h) * H / (2 * tg);
      target.set(Math.sin(a) * r, lerp(y, .75, c), Math.cos(a) * r);
      camera.position.set(target.x + Math.sin(A) * Math.cos(E) * d, target.y + Math.sin(E) * d, target.z + Math.cos(A) * Math.cos(E) * d);
      camera.up.set(0, 1, 0); camera.lookAt(target);
    },
  };
}
