// Camera: every step has its own point, fitted to the free space outside the editor
import { ease, lerp } from '../shared/utils.js';

export const slowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const CAMERA_AT = { halfw: 3.4, dist: 10, mintg: .42 };
export function buildCamera({ camera, B }) {
  let place = { x: .7, y: .5, w: .6, h: 1 }, d0 = 13, upright = false, shift = 0, goal = 0, manual = 0, soft = null;
  return {
    get upright() { return upright; }, get shift() { return shift; },
    resize() {
      const W = innerWidth, H = innerHeight, r = document.querySelector('.editor').getBoundingClientRect(),
        low = Math.min(1, document.getElementById('work').getBoundingClientRect().bottom / H);   // the space above the system keyboard
      upright = W / H < 1 || W <= 560;
      place = upright ? { x: .5, y: (r.bottom / H + low) / 2, w: 1, h: Math.max(.2, low - r.bottom / H) } : { x: (r.right / W + 1) / 2, y: low / 2, w: 1 - r.right / W, h: low };
      camera.setViewOffset(W, H, (.5 - place.x) * W, (.5 - place.y) * H, W, H);
      const tg = Math.tan(camera.fov * Math.PI / 360), A = W / H;
      d0 = Math.max((upright ? 3.5 : 4.3) / (tg * A * place.w), (upright ? 2.6 : 2.7) / (tg * place.h));
    },
    follow(x) {
      const c = upright ? 3 : 3.8;
      goal = Math.abs(x - shift) > c ? x - Math.sign(x - shift) * c * .6 : goal;
      manual = 4;
    },
    drag(dx) {
      goal = shift = Math.max(-4.6, Math.min(4.6, shift - dx * 2 * d0 * Math.tan(camera.fov * Math.PI / 360) / innerHeight));
      manual = 6;
    },
    update(s, P) {
      const { o, m, q, w } = P, dn = w * (1 - P.y), low = ease(.10, .36, w) * (1 - ease(.70, .95, w)), t = s.wave, k = slowMotion ? 0 : 1;
      if (!s.live) shift = 0;
      else {
        manual -= B.dt;
        if (manual < 0 || !B.manual) goal = 0;
        shift += (goal - shift) * (1 - Math.exp(-B.dt * 3.2));
      }
      const calmShare = 1 - Math.max(o, m),
        D = d0 * (1 + .02 * t(1) * k) * lerp(1, .96, o) * (1 + (.05 * q + .10 * w - .02 * dn) * calmShare),
        pitch = lerp(lerp(upright ? .40 : .27, upright ? .20 : .22, q * calmShare), (upright ? .34 : .27) + .10 * dn, w * calmShare) * (1 - .62 * low),
        ty = lerp(lerp(lerp(.32, upright ? 1.5 : 1.05, q), lerp(1.75, .72, dn), w), 2.35, o),
        yaw = (.03 * t(1, .6) + .012 * t(2)) * k * (1 - .4 * m);
      let a = lerp(lerp(pitch, .13, o), .02, m);
      const T = [lerp(.15, .2, o) + shift * (1 - Math.max(o, m)), lerp(ty, 7.4, m), lerp(.7, .4, m)];
      let R = lerp(D, d0 * .66, m);
      if (slowMotion && s.live) {   // reduced motion is requested: the camera moves slowly and without shaking
        const N = [...T, R, a], uz = soft ? Math.hypot(...soft.map((x, i) => x - N[i])) : 0,
          f = Math.min(1 - Math.exp(-B.dt * 1.8), 1.5 * B.dt / Math.max(uz, 1e-4));   // its speed is limited as well
        soft = soft ? soft.map((x, i) => x + (N[i] - x) * f) : N;
        [T[0], T[1], T[2], R, a] = soft;
      }
      camera.position.set(T[0] + Math.sin(yaw) * R, T[1] + Math.sin(a) * R, T[2] + Math.cos(a) * Math.cos(yaw) * R);
      camera.lookAt(...T);
      return { T, focusOn: m > .5 ? 'scenery' : 'knob' };
    },
  };
}
