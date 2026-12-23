// Shots: each is { c centre, w, h room to fit, az, el, f focus forward }. The distance comes from the free part of the screen.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';

const K = {
  size: { c: [.10, 1.66, 0], w: 3.1, h: 5.1, az: -.06, el: .035, f: .4 }, size2: { c: [.10, 1.70, 0], w: 3.0, h: 4.9, az: .07, el: .05, f: .4 },
  cloth: {
    c: [-1.95, .98, 1.0], w: 3.1, h: 2.75, az: -.20, el: .06, f: .2
  }, cloth2: { c: [-1.35, 1.30, .8], w: 4.0, h: 3.7, az: -.06, el: .05, f: .3 },
  cut: { c: [0, 1.72, 0], w: 3.7, h: 5.2, az: .10, el: .02, f: .6 }, cut2: { c: [0, 1.62, 0], w: 3.1, h: 4.9, az: -.20, el: .05, f: .6 },
  lapel: {
    c: [.02, 2.30, .3], w: 2.2, h: 1.95, az: -.16, el: .03, f: .5
  }, lapel2: { c: [.36, 2.32, .46], w: 1.16, h: 1.0, az: .20, el: .06, f: .10 },
  buttons: { c: [.19, 1.585, .50], w: .68, h: .60, az: -.42, el: .06, f: .105 }, buttons2: { c: [0, 1.30, .1], w: 2.5, h: 3.3, az: -.08, el: .03, f: .5 },
  summary: { c: [0, 1.66, 0], w: 2.9, h: 5.0, az: .16, el: .03, f: .5 }, summary2: { c: [0, 1.66, 0], w: 2.9, h: 4.9, az: -.14, el: .05, f: .5 },
};
const DEMO = [
  [0, 'size'], [3.5, 'size2'], [5.1, 'cloth'], [6.6, 'cloth'], [8.9, 'cloth2'], [10.0, 'cut'], [14.9, 'cut2'], [16.0, 'lapel'],
  [18.0, 'lapel'], [19.1, 'lapel2'], [20.9, 'lapel2'], [22.4, 'buttons'], [25.4, 'buttons'], [27.4, 'buttons2'], [29.2, 'summary'],
  [34.6, 'summary2'], [38, 'size']
];
const ABOVE = {
  1: { c: [.10, 1.75, 0], w: 3.7, h: 4.7, az: .10, el: .05, f: .7 }, 2: { c: [0, 1.75, 0], w: 2.5, h: 3.3, az: -.22, el: .04, f: .5 },
  3: K.cut2, 4: { ...K.lapel, h: 1.9 }, 5: { c: [.12, 1.27, .3], w: 1.25, h: 1.15, az: -.26, el: .05, f: .25 }, 6: K.summary
};
const S = ['w', 'h', 'az', 'el', 'f'], mix = (a, b, e, o) => {
  for (const k of S) o[k] = lerp(a[k], b[k], e);
  for (let i = 0; i < 3; i++) o.c[i] = lerp(a.c[i], b.c[i], e);
  return o;
}, blankShot = () => ({ c: [0, 0, 0] });

export function buildCamera(camera, calm) {
  const P = blankShot(), O = blankShot(), A = blankShot();
  let w = 0, active = false, turnT = 0, turn = 0;
  const L = { cx: .5, cy: .5, fw: 1, fh: 1, W: 1, H: 1 }, m = new THREE.Vector3(), C = {
    dragging(d) {
      turnT = Math.max(-.6, Math.min(.6, turnT + d));
      C.dragT = performance.now();
    }, dragT: -1e9, focus: 8,
    place(o) {
      Object.assign(L, o);
      camera.setViewOffset(L.W, L.H, (.5 - L.cx) * L.W, (.5 - L.cy) * L.H, L.W, L.H);
    },
    update(v, above, dt, live, wave) {
      let i = 0;
      while (i < DEMO.length - 2 && DEMO[i + 1][0] <= v) i++;
      const [t0, a] = DEMO[i], [t1, b] = DEMO[i + 1];
      mix(K[a], K[b], ease(t0, t1, v), P);
      if (!live) {
        w = 0;
        turnT = turn = 0;
      }
      if (above) {
        if (!active || w < .002) mix(ABOVE[above], ABOVE[above], 0, O);
        else mix(O, ABOVE[above], 1 - Math.exp(-dt * 3.2), O);
        active = true;
        w = Math.min(1, w + dt / 1.15);
      } else {
        w = Math.max(0, w - dt / 1.15);
        if (!w) active = false;
      }
      const e = w * w * (3 - 2 * w);
      mix(P, O.w ? O : P, e, A);
      if (live && performance.now() - C.dragT > 3500) turnT *= Math.exp(-dt * 1.2);
      turn += (turnT - turn) * (1 - Math.exp(-dt * 7));
      const halfFov = Math.tan(camera.fov * Math.PI / 360), d = Math.max(A.h / (2 * halfFov * L.fh), A.w / (2 * halfFov * L.H ** -1 * L.W * L.fw)),
        k = Math.min(1, d / 6) * (calm ? .3 : 1), az = A.az * (calm ? .4 : 1) + turn + .022 * wave(2) * k, el = A.el + .012 * wave(3, 1) * k;
      m.set(...A.c);
      camera.position.set(m.x + d * Math.sin(az) * Math.cos(el), m.y + d * Math.sin(el), m.z + d * Math.cos(az) * Math.cos(el));
      camera.up.set(0, 1, 0);
      camera.lookAt(m);
      C.focus = d - A.f;
    },
  };
  return C;
}
