// Timeline: from v (0..37) to the state of the camera and of every part. A pure function, the same forward and backward.
import { ease, keys, lerp } from '../shared/utils.js';
import { G_OLD, G_R } from './shape.js';
import { TUNNEL } from './tunnel.js';

export const TOTAL = 37, END = 30.2;            // the furthest place a visitor can scroll to
export const CHAPTER = [0, 4, 9, 15, 21, 28];       // where the chapters begin
export const STOP = [2.6, 6.6, 12.7, 17.6, 24.4, END];   // places the side indicator leads to
export const T_INSIDE = 15.75, T_CABIN = 21.25;    // from the wheel to the real tunnel; from the tunnel to the cabin

// monotone Hermite curve: the speed is continuous between the keys and never overshoots
export function lane(K) {
  const n = K.length, m = K[0].length - 1, S = K.map(() => new Float64Array(m));
  for (let j = 0; j < m; j++) for (let i = 1; i < n - 1; i++) {
    const h0 = K[i][0] - K[i - 1][0], h1 = K[i + 1][0] - K[i][0], d0 = (K[i][j + 1] - K[i - 1][j + 1]) / h0, d1 = (K[i + 1][j + 1] - K[i][j + 1]) / h1;
    if (d0 * d1 > 0) { const a = 2 * h1 + h0, b = h1 + 2 * h0; S[i][j] = (a + b) / (a / d0 + b / d1); }
  }
  return (t, o) => {
    let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
    const h = K[i + 1][0] - K[i][0], u = Math.min(1, Math.max(0, (t - K[i][0]) / h)), u2 = u * u, u3 = u2 * u;
    for (let j = 0; j < m; j++) o[j] = (2 * u3 - 3 * u2 + 1) * K[i][j + 1] + (u3 - 2 * u2 + u) * h * S[i][j] + (3 * u2 - 2 * u3) * K[i + 1][j + 1] + (u3 - u2) * h * S[i + 1][j];
    return o;
  };
}
// camera key: [v, target x, y, z, azimuth, elevation, distance, tangent of the vertical angle]. Azimuth 0 is the +z side, negative is the side of the nose
const FEE = (a) => TUNNEL.xEnd + TUNNEL.L - a;        // distance in the tunnel -> real x
const Z = (a) => TUNNEL.z0 - a * TUNNEL.k - .84;        // distance from the center of the wheel
const Y = TUNNEL.y;
const DROP = {
  landscape: [
    [0, -.10, .80, 0, .02, .035, 8.8, .235], [2.2, -.06, .76, 0, -.05, .045, 8.5, .235], [4.4, -.05, .68, 0, -.42, .06, 8.2, .25], [6.6, -.12, .70, 0, -.74, .070, 6.5, .275], [8.8, -.45, .60, .1, -.66, .065, 5.3, .275],
    [10.8, G_OLD, G_R + .03, .84, -.20, .03, 2.9, .24], [12.2, G_OLD, G_R, .84, 0, 0, 2.1, .235], [13.6, G_OLD, G_R, .84, 0, 0, 1.45, .27], [14.7, G_OLD, G_R, .84, 0, 0, .62, .42], [15.3, G_OLD, G_R, .84, 0, 0, Z(.1), .56], [T_INSIDE, G_OLD, G_R, .84, 0, 0, Z(1.5), .60]],
  upright: [
    [0, .04, .92, 0, .02, .03, 13.6, .455], [2.2, .04, .88, 0, -.10, .04, 12.8, .475], [4.4, -.06, .70, -.10, -.80, .09, 11.0, .52], [6.6, -.14, .66, -.26, -1.02, .12, 10.4, .535], [8.0, -.12, .64, -.06, -.98, .115, 9.8, .49], [9.5, -.80, .50, .3, -.60, .08, 5.6, .37],
    [10.8, G_OLD, G_R + .02, .84, -.20, .03, 3.5, .34], [12.2, G_OLD, G_R, .84, 0, 0, 2.6, .33], [13.6, G_OLD, G_R, .84, 0, 0, 1.7, .38], [14.7, G_OLD, G_R, .84, 0, 0, .66, .58], [15.3, G_OLD, G_R, .84, 0, 0, Z(.1), .74], [T_INSIDE, G_OLD, G_R, .84, 0, 0, Z(1.5), .78]],
};
const P2 = Math.PI / 2;
const INNERMOST = {
  landscape: [
    [T_INSIDE, 0, Y, 0, P2, 0, FEE(1.5), .60], [17.2, 0, Y, 0, P2, 0, FEE(5.0), .60], [19, 0, Y, 0, P2, 0, FEE(9.3), .60], [20.3, 0, Y + .01, 0, P2, .002, FEE(12.3), .61], [21.4, 0, 1.02, 0, P2, .015, 1.02, .62],
    [22.6, 0, 1.01, .02, P2 - .03, .03, .99, .64], [24.4, 0, 1.0, .01, P2 - .01, .025, .98, .64], [25.8, 0, 1.0, 0, P2 + .02, .05, .99, .64], [27.0, 0, 1.13, .02, P2 - .06, .19, 1.12, .60], [27.8, .05, 1.17, .10, P2 - .62, .05, 2.2, .54], [28.6, .05, 1.20, .1, .10, .08, 6.0, .36],
    [29.5, .0, 1.18, 0, -.52, .085, 8.8, .275], [END, .0, 1.15, 0, -.66, .09, 8.9, .275], [33.0, .0, 1.15, 0, -.62, .095, 8.9, .275], [35.0, -.05, 1.0, 0, -.26, .06, 9.2, .25], [TOTAL, -.10, .80, 0, .02, .035, 8.8, .235]],
  upright: [
    [T_INSIDE, 0, Y, 0, P2, 0, FEE(1.5), .78], [17.2, 0, Y, 0, P2, 0, FEE(5.0), .78], [19, 0, Y, 0, P2, 0, FEE(9.3), .78], [20.3, 0, Y + .01, 0, P2, .002, FEE(12.3), .80], [21.4, 0, 1.03, .06, P2, .02, 1.08, .86],
    [22.6, 0, .97, .15, P2 + .02, .065, 1.00, .88], [24.4, 0, .95, .13, P2 + .03, .08, .98, .88], [25.8, 0, .97, .10, P2 + .03, .08, .98, .88], [27.0, 0, 1.12, .04, P2 - .06, .03, 1.10, .86], [27.8, .05, 1.17, .10, P2 - .62, .05, 2.3, .76], [28.6, .05, 1.25, .1, .10, .09, 6.6, .50],
    [29.4, .05, 1.46, 0, -.70, .10, 10.4, .50], [END, .05, 1.48, 0, -.92, .10, 10.4, .49], [33.0, .05, 1.48, 0, -.88, .10, 10.4, .49], [35.0, .04, 1.0, 0, -.30, .06, 12.4, .48], [TOTAL, .04, .92, 0, .02, .03, 13.6, .455]],
};
// close-up of a selected layer: body, cabin, wheel
export const NEAR = {
  landscape: [[-.92, 2.30, -.08, -.62, .17, 5.9, .275], [.12, 1.42, .05, -.42, .36, 3.9, .275], [-1.42, .40, .48, -.52, .10, 3.1, .275]],
  upright: [[-.30, 1.28, .1, -.80, .16, 8.4, .36], [.05, .50, .05, -.62, .36, 6.0, .36], [-1.32, -.22, .5, -.55, .13, 4.2, .36]],
};
const yT = { landscape: [lane(DROP.landscape), lane(INNERMOST.landscape)], upright: [lane(DROP.upright), lane(INNERMOST.upright)] };
const A = new Float64Array(7), B = new Float64Array(7);
// 0 wide screen .. 1 phone held upright
export function cameraKey(v, upright, o) {
  const i = v < T_INSIDE ? 0 : 1; yT.landscape[i](v, A); yT.upright[i](v, B);
  for (let j = 0; j < 7; j++) o[j] = lerp(A[j], B[j], upright);
  return o;
}

// Reduced motion: the camera does not fly. It stands in one place in every chapter while the story goes on, and the screen fades through black between chapters.
// returns: [story time, camera time, darkness 0..1]
const CALM = [[0, 4, .5, 3.7, 2.4], [4, 9, 4.3, 8.6, 6.6], [9, 15, 10.7, 13.4, 12.4], [15, 21, 17.0, 18.6, 17.6], [21, 28, 22.4, 25.5, 24.4], [28, 35.2, 29.7, 35.2, END], [35.2, TOTAL, 36.75, TOTAL, 2.4]];
export function calm(v, o) {
  const q = CALM.find((k) => v < k[1]) || CALM[6], [a, b, c, d, cam] = q;
  o[0] = c + (d - c) * (v - a) / (b - a); if (a === 28) o[0] = v < 30 ? lerp(29.7, 30, (v - 28) / 2) : v;
  o[1] = cam; o[2] = 1 - Math.min(a ? ease(0, .32, v - a) : 1, b < TOTAL ? ease(0, .32, b - v) : 1);
  return o;
}

export function state(v) {
  const end = ease(33.3, 35.2, v);                                             // putting the car back together
  const apart = (a, b) => ease(a, b, v) * (1 - ease(33.2, 35.0, v));
  return {
    lit: keys(v, [[0, .07], [3.6, .13], [6.4, 1], [35.0, 1], [36.8, .07], [TOTAL, .07]]),
    line: keys(v, [[0, -2.35], [3.6, 2.7], [35.4, 2.7], [35.5, -2.35], [TOTAL, -2.35]]),
    linePower: ease(0, .35, v) * (1 - ease(5.2, 7.4, v)),
    coat: v > 30 ? 1 - ease(34.6, 36.7, v) : keys(v, [[4.2, 0], [7.5, .99], [7.9, 1]]),
    headlight: .55 + .45 * ease(6.6, 7.6, v) * (1 - ease(35.4, 36.8, v)),
    amberGlow: keys(v, [[0, .34], [5, .8], [35, .8], [TOTAL, .34]]),
    open: ease(11.4, 14.2, v) * (1 - ease(16.4, 17.0, v)),
    orb: ease(10.6, 13.4, v) * (1 - ease(14.3, 15.1, v)),
    disc: ease(10.6, 13.4, v) * (1 - ease(15.35, 15.75, v)),                       // warm light inside the wheel
    spread: ease(13.6, 17.0, v),                                                   // the discs line up into the tunnel
    within: v > 12.2 && v < T_CABIN,                                          // the tunnel is visible
    real: v >= T_INSIDE,
    inCabin: ease(14.0, 15.3, v) * (1 - ease(27.2, 28.4, v)),
    deepInside: v >= T_INSIDE && v < 27.7,                                           // the camera is inside the cabin or the tunnel
    carBody: apart(26.0, 27.8), tub: apart(27.9, 29.6), ring: apart(28.2, 29.8),
    tiny: keys(v, [[21.0, 0], [23.6, .5], [25.4, .5], [26.8, 1]]),           // comes in from the side, stops, then leaves
    demoChosen: ease(30.6, 31.7, v) * (1 - ease(32.5, 33.5, v)), end,
    chapter: CHAPTER.reduce((a, b, i) => v >= b ? i : a, 0),
  };
}
