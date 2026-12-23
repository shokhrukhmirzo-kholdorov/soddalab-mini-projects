// Demo: the whole state is a function of v (event time) only. 6 stages and a smooth return to the start.
import { ease, keys, lerp } from '../shared/utils.js';
import { PLACES, PLACE } from './geo.js';
import { route, along, THREAD_N } from './needle.js';
import { CAMERA, screenKind } from './camera.js';

export const TOTAL = 38;
export const GATES = [{ t: 1, name: 'unroll' }, { t: 4.5, name: 'history' }, { t: 9.4, name: 'khiva' }, { t: 15.2, name: 'nature' }, { t: 21.2, name: 'charvak' }, { t: 28.2, name: 'book' }, { t: 34, name: 'openMap' }];
const ramp = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
export const N = PLACES.length, IX = Object.fromEntries(PLACES.map((j, i) => [j.id, i]));
export const freshState = () => ({
  unroll: 0, bookK: 0, h: new Float64Array(N), pin: new Float64Array(N), shot: new Float64Array(7), needle: new Float64Array(4),
  tail: 0, green: 0, present: 0, pt: new Float32Array(THREAD_N * 3), shine: new Float64Array(3), sparks: 0,
});

const X = PLACE.khiva;
const XC = route(['khiva', 'charvak']), HALF = .46;
export const demoLength = (v) => XC.length * (HALF * ease(11.1, 14.6, v) + (1 - HALF) * ease(21.4, 23.9, v)) * (1 - ease(33.9, 35, v));

const NEEDLE = [[0, [.55, 1.02, .62]], [.7, [.5, 1.05, .6]], [1.5, [1.4, 4.7, -.4]], [3.4, [.6, 4.6, 0]], [4.5, [-1.2, .95, 1.5]], [7, [-.9, 1, 1.9]], [9.3, [X.lx + .4, .8, X.lz + .1]], [9.9, [X.lx, 0, X.lz]], [10.3, [X.lx, 0, X.lz]], [11.1, [X.lx + .02, .16, X.lz]]];
const RESTING = [-2.6, .07, 5.45];
function needleDemo(v, I, ex, ez, L, wave) {
  I[3] = 0;
  if (v < 11.1) for (let i = 0; i < 3; i++) I[i] = keys(v, NEEDLE.map(([t, k]) => [t, k[i]]));
  else {   // moves with the tip of the thread: stitches, hangs in the air and in the end lies down on the table
    const move = Math.max(ease(11.1, 11.5, v) * (1 - ease(14.3, 14.7, v)), ease(21.4, 21.7, v) * (1 - ease(23.6, 23.9, v))), bob = Math.abs(Math.sin(L * 5.2)) * .3 * move, dangle = ease(14.4, 15.2, v) * (1 - ease(21, 21.5, v));
    I[0] = ex + .05 + dangle * .22; I[1] = .03 + bob + .13 * ease(11.1, 11.4, v) * (1 - ease(23.6, 23.9, v)) + dangle * .3; I[2] = ez + dangle * .1;
    const q = ease(24.1, 25.6, v), r = ease(35.6, 37.8, v);
    if (q) { for (let i = 0; i < 3; i++) I[i] = lerp(I[i], RESTING[i], q); I[1] += q * (1 - q) * 6; I[3] = q; }
    if (r) { for (let i = 0; i < 3; i++) I[i] = lerp(RESTING[i], NEEDLE[0][1][i], r); I[1] += r * (1 - r) * 8; I[3] = 1 - r; }
  }
  const hover = v < .8 || v > 37 || (v > 4.4 && v < 9.3) || (v > 15 && v < 21) ? 1 : .3; if (v < 9.6 || v > 10.6) I[1] += .045 * wave(9, .5) * (1 - I[3]) * hover;
}
export function demo(v, Z, wave, calm) {
  Z.unroll = ramp(1, 4.3, v) * (1 - ramp(35, 37.5, v)); Z.bookK = ramp(28.3, 30.7, v) * (1 - ramp(33.9, 35.2, v));
  const low = 1 - ramp(33.7, 34.9, v), grow = (id, a, b, c = 99, d = 100) => { Z.h[IX[id]] = ramp(a, b, v) * (1 - ramp(c, d, v)) * low; };
  grow('khiva', 4.9, 7.9); grow('bukhara', 6.4, 8.2, 15.3, 16.4); grow('samarkand', 6.8, 8.6, 15.5, 16.6); grow('charvak', 15.5, 19); grow('aydarkul', 17.4, 19, 24.3, 25.3); grow('ustyurt', 17.8, 19.4, 24.4, 25.5);
  Z.pin.fill(0); Z.pin[IX.khiva] = ramp(10, 11.2, v) * low; Z.pin[IX.charvak] = ramp(23.7, 24.8, v) * low;
  const K = CAMERA[screenKind()][calm ? 'calm' : 'path']; for (let i = 0; i < 7; i++) Z.shot[i] = keys(v, K.map(([t, k]) => [t, k[i]]));
  const L = demoLength(v), o = (THREAD_N - 1) * 3; Z.present = L > .002 ? 1 : 0; along(XC, L, Z.pt);
  Z.shine[0] = .5 + .15 * ease(24, 25, v); Z.shine[1] = ((v - 24) / 2.6 % 1 + 1) % 1 * 1.3 - .15; Z.shine[2] = ease(24, 24.6, v) * (1 - ease(33.2, 33.9, v));
  Z.sparks = Math.max(ease(11.1, 11.6, v) * (1 - ease(14.4, 15.2, v)), ease(21.4, 21.8, v) * (1 - ease(24, 24.8, v)));
  Z.tail = ease(10.9, 11.4, v) * (1 - ease(23.9, 24.5, v)); Z.green = v < 20 ? 1 - ease(.55, 1.5, v) : ease(37.2, 37.9, v);
  needleDemo(v, Z.needle, Z.pt[o], Z.pt[o + 2], L, wave); return Z;
}
// state of the interface: which filter, plan, book; pressed: the button being pressed in the demo
const PRESS = [['unroll', .95], ['history', 4.6], ['+khiva', 9.7], ['nature', 15.3], ['+charvak', 21.4], ['book', 28.3], ['book', 33.9]];
export function demoUI(v) {
  return {
    unrolled: v > 1 && v < 35, filter: v < 4.6 || v > 24.2 ? null : v < 15.3 ? 'history' : 'nature', plan: v < 9.9 || v > 34.4 ? [] : v < 21.5 ? ['khiva'] : ['khiva', 'charvak'], book: v > 28.3 && v < 33.9,
    pressed: PRESS.find(([, t]) => Math.abs(v - t) < .32)?.[0] || null,
  };
}
