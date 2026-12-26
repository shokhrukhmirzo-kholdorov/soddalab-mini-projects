// Timeline: the poses of the sheet, the crane and the camera depend on t alone
import { ease, lerp } from './utils.js';

export const TOTAL = 20, WAIT = 6, PI = Math.PI;
// smooth curve: the speed never jumps between the keys and is zero at both ends
export function curve(t, K) {
  const n = K.length; if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1];
  let i = 0; while (t > K[i + 1][0]) i++; const d = (j) => (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]), m = (j) => { if (j <= 0 || j >= n - 1) return 0; const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m(i + 1);
}
export const T1 = 11.0, T2 = 18.5;   // moments when the sheet and the crane change places: the crane starts exactly in the shape of the folded sheet and returns to it
export function sheetPose(s, W) {   // W: half width of the big screen
  const t = s.t, q = t > 15 ? t - TOTAL : t, e = (...K) => curve(q, K), air = 1 - ease(.7, 1.7, q), start = q < 6 ? air : 0;
  const v = { shown: t < T1 || t >= T2 };
  v.x = e([-1.2, 0], [-.4, -.05], [.7, -.05], [1.8, 0]) + .05 * start * s.wave(2);
  v.y = e([-3, 5.5], [-1.65, 4.5], [-.35, 3.75], [.8, 3.75], [1.6, 4.5], [3.1, 7.35], [9.1, 7.35], [10.0, 6.0], [11, 4.9]) + .09 * start * s.wave(3, .4);
  v.z = e([-1.65, 1.2], [-.35, 1.2], [.8, 1.2], [3.0, -12.4], [9.1, -12.4], [10.2, 1.1], [11, 1.2]);
  v.rx = e([-1.5, 0], [-.35, -.30], [.7, -.30], [1.8, 0]) + .05 * start * s.wave(2, 1); v.rz = e([-1.5, 0], [-.35, .15], [.7, .15], [1.8, 0]) + .035 * start * s.wave(3, 2);
  v.ry = e([-1.55, -.5], [-.35, .36], [.7, .36], [1.8, 0], [10.5, 0], [11.5, -.42]) + .07 * start * s.wave(2, 2.4);
  v.curl = e([-.9, 0], [-.3, .74], [.6, .74], [1.35, 0]) + .06 * start * s.wave(4) * ease(-.7, -.3, q); v.bend = e([-1.0, 0], [-.3, .9], [.7, .9], [1.5, 0]);
  v.pleat = e([.9, 0], [1.75, 1.08], [2.1, 1.08], [3.3, .72], [8.95, .72], [9.55, 1.34], [9.7, 1.34], [10.25, 0]);
  v.k1 = e([-1.2, 1], [-.6, 0], [10.15, 0], [10.6, 1]); v.k2 = e([-1.5, 1], [-1.05, 0], [10.5, 0], [10.95, 1]);
  const S = 1.34, m = e([1.6, S], [2.4, W * .62], [3.3, W], [9.05, W], [10.0, 1.45], [11, 1.3]); v.sx = q < 1.6 ? e([-1.5, 1.3], [-.4, S]) : m; v.sz = v.sx; v.sy = q < 1.6 ? v.sx : e([1.6, S], [2.4, 2.5], [3.3, 3.3], [9.05, 3.3], [10.0, 1.45], [11, 1.3]);
  v.rim = q > 6 ? 1 - ease(10.6, 10.95, q) : ease(-1.45, -1.1, q); v.sz *= .1 + .9 * v.rim;   // the folded layers press together before the change
  return v;
}
// path of the crane: flies sideways from left to right, turns in front of the camera and comes back
const X = [[11.2, 0], [12.4, -.35], [15.2, 1.9], [16.3, 1.75], [18.2, 0]], Y = [[10, 6.0], [11, 4.9], [12.5, 7.1], [14.0, 7.45], [15.6, 7.2], [17.0, 6.6], [18.35, 4.5], [19.65, 3.75]], Z = [[11, 1.2], [13, .5], [14.8, .6], [16.0, 2.3], [17.3, 1.2]];
const TURNS = [[11, -.42], [11.5, -.42], [13.4, .12], [14.9, -.22], [16.0, -PI / 2 - .25], [16.9, -PI + .05], [18.15, -PI - .34], [18.6, -PI - .5]];
export function cranePlace(t, o) { o.set(curve(t, X), curve(t, Y), curve(t, Z)); return o; }
export const follow = (t) => .72 * curve(t, [[11.4, 0], [12.7, -.2], [15.6, 2.55], [16.5, 2.4], [18.6, 0]]);   // the camera travels next to the crane
export function cranePose(s) {
  const t = s.t, u = ease(11.35, 12.2, t) * (1 - ease(17.2, 17.9, t)), yaw = curve(t, TURNS);
  return { shown: t >= T1 && t < T2, form: ease(T1, T1 + .75, t) * (1 - ease(T2 - .75, T2, t)), white: ease(11.05, 11.65, t) * (1 - ease(17.85, 18.4, t)), open: curve(t, [[11, 0], [11.22, .5], [11.95, 1], [17.8, 1], [18.32, .55], [18.5, 0]]), yaw, flap: lerp(.35, .72 + .46 * s.wave(22), u), bend: lerp(-.04, -.03 - .17 * s.wave(22, -1.1), u), head: .06 * s.wave(11) * u, roll: .26 * u * Math.cos(yaw) - .6 * ease(17.3, 18.0, t) * (1 - ease(18.25, 18.48, t)), pitch: .12 * u * s.wave(3), size: curve(t, [[11, .68], [12.4, .96], [17.3, .96], [18.5, .68]]) };
}
export const villageOpen = (t) => curve(t, [[.55, 0], [1.4, .30], [2.2, .62], [4.3, 1], [17.35, 1], [18.9, 0]]);
