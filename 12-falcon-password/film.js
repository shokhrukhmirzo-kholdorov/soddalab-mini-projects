// Times of the film and keys of the camera. All of it is pure functions of v.
import { ease, lerp, keys } from '../shared/utils.js';

export const TOTAL = 37;
export const T = { opening: 3.55, letter: 4.95, password: 9.0, signIn: 14.9, granted: 16.9, wing: 21.0, flight: 29.7, finale: 34.3 };
export const GATE = ['opening', 'letter', 'password', 'signIn', 'wing', 'flight', 'finale'].map((name) => ({ t: T[name], name }));
const between = (a, b, c, d, v) => ease(a, b, v) * (1 - ease(c, d, v));
const draw = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));

export const ui = (v) => ({
  welcome: v > 30 ? ease(36.0, 36.9, v) : 1 - ease(3.6, 4.15, v),
  ticket: between(3.95, 4.75, 18.1, 18.9, v),
  account: between(28.2, 29.1, 34.35, 35.1, v),
});
// typing in the demo: the login (soddalab), then the password; f: 0 login, 1 password, -1 no focus
export function writing(v) {
  const yo = v < 19.2;
  return { l: yo ? draw(5.0, 7.5, v) * 8 : 0, p: yo ? draw(10.5, 12.0, v) * 8 : 0, f: v > 4.7 && v < 9.0 ? 0 : v >= 9.0 && v < 12.4 ? 1 : -1 };
}
export const closing = (v) => Math.min(draw(9.1, 10.4, v), 1 - draw(14.95, 16.1, v));
export const peeking = (v) => Math.min(draw(12.5, 13.3, v), 1 - draw(14.2, 14.9, v));
export const waking = (v) => (v > 30 ? 0 : draw(4.98, 6.9, v));
export const spreading = (v) => (v > 30 ? 0 : draw(17.3, 19.5, v));
export const flap = (v) =>
  v > 30
    ? 0
    : keys(v, [
        [21.0, 0],
        [21.45, 0.3],
        [21.98, -0.8],
        [22.45, 0.12],
        [23.2, 0],
      ]);
export const stone = (v) => (v > 30 ? 0 : ease(16.9, 17.9, v) * (1 - ease(23.3, 24.4, v))); // the stone fades as well inside the vortex
export const stoneGlow = (v) => (v > 30 ? 0 : ease(17.2, 18.3, v) * (1 + 0.5 * between(21, 21.9, 22.2, 23, v)));
export const melt = (v) => (v < 22.4 || v > 36.9 ? -3 : v < 30 ? lerp(-0.7, 6.4, draw(22.5, 24.35, v)) : lerp(6.4, -1.2, draw(35.3, 36.75, v)));
export const fog = (v) => between(25.7, 26.8, 27.15, 28.5, v) + between(34.6, 35.3, 35.5, 36.35, v);
export const cloud = (v) => between(25.3, 26.3, 27.35, 28.9, v) + between(34.5, 35.25, 35.55, 36.5, v);
export const onMap = (v) => v > 26.97 && v < 35.42;
// the hull is built from nose to tail, and melts from tail to nose on the way back
export const construction = (v) => (v < 26 || v > 35.4 ? 9 : v < 31 ? lerp(3.9, -4.1, draw(26.6, 28.75, v)) : lerp(-4.1, 3.9, draw(34.45, 35.3, v)));
export const trail = (v) => (v > 36 ? 0 : ease(T.flight, 32.9, v));
export const izK = (v) => between(28.3, 29.4, 34.35, 34.9, v);

// camera: [time, distance, height of the look point, height of the camera]; an upright phone has its own table
const PC = [
  [0, 8.6, 1.42, 1.9],
  [3.5, 5.9, 1.55, 2.0],
  [4.9, 5.7, 1.7, 2.1],
  [6.9, 4.8, 3.12, 3.25],
  [8.9, 4.6, 3.18, 3.3],
  [10.5, 6.3, 2.75, 2.95],
  [15, 6.1, 2.8, 2.95],
  [17, 6.6, 2.7, 2.7],
  [19.6, 11.2, 2.55, 2.0],
  [22, 11.6, 2.6, 2.1],
  [25.2, 12.4, 2.9, 2.6],
  [27.0, 15.5, 2.4, 5.2],
  [29.2, 15.6, 1.15, 6.4],
  [34.4, 15.0, 1.15, 6.2],
  [35.4, 12, 2.2, 3.4],
  [37, 8.6, 1.42, 1.9],
];
const UPRIGHT = [
  [0, 10.2, 1.35, 2.0],
  [3.5, 8.0, 1.5, 2.1],
  [4.9, 8.0, 1.65, 2.1],
  [6.9, 7.7, 2.85, 3.0],
  [8.9, 7.5, 2.92, 3.1],
  [10.5, 8.5, 2.72, 2.9],
  [15, 8.3, 2.74, 2.9],
  [17, 8.6, 2.6, 2.7],
  [19.6, 17.4, 2.75, 2.2],
  [22, 17.6, 2.8, 2.3],
  [25.2, 16.0, 2.9, 2.6],
  [27.0, 18.5, 2.4, 5.6],
  [29.2, 15.5, 0.5, 13.5],
  [34.4, 15.0, 0.5, 13.0],
  [35.4, 14, 2.0, 3.4],
  [37, 10.2, 1.35, 2.0],
];
const take = (J, v, k) =>
  keys(
    v,
    J.map((q) => [q[0], q[k]]),
  );
export const cam = (v, upright) => {
  const J = upright ? UPRIGHT : PC;
  return [take(J, v, 1), take(J, v, 2), take(J, v, 3)];
};
// center of the frame: the interface is on the left (at the bottom on an upright phone), the hero stands in the free space
export function center(v, kind) {
  const h = ui(v),
    k = Math.max(h.welcome, h.ticket),
    b = h.account;
  const q = ease(18.6, 19.6, v) * (1 - ease(23, 25, v)); // there is room below for the flight button
  if (kind === 'upright') return [0.5, lerp(lerp(0.47, 0.335, k), 0.3, b)];
  return [lerp(0.5, kind === 'landscape' ? 0.69 : 0.655, Math.max(k, b)), lerp(0.5, 0.47, b) - 0.045 * q];
}
