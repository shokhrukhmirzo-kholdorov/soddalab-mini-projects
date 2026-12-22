// Timeline: everything follows these clocks
import { ease, lerp, keys } from './utils.js';

export const TOTAL = 17.5, WAIT = 4.6, PRESS = WAIT + 2.85, STRIKE = PRESS + 1.15, RETURN = 14.1;
export const TAU = Math.PI * 2;

// world clock 0..1: frozen at first, wakes up while the visitor types, freezes again at the end
export const world = (t) => {
  if (t <= WAIT) return 0;
  const a = WAIT, b = TOTAL, u = (t - a) / (b - a);
  // slow start, fast middle, smooth stop at the end
  return u * u * u * (u * (u * 6 - 15) + 10);
};
// the movement: wakes up slowly, speeds up at midnight, then runs backwards to where it started
export const movement = (t) => { if (t <= 1.9) return 0; if (t < RETURN) { const k = (t - 1.9) / (RETURN - 1.9); return 2.2 * k * k * (3 - 2 * k); } const k = Math.min(1, (t - RETURN) / (TOTAL - .4 - RETURN)); return 2.2 * (1 - k * k * k * (k * (k * 6 - 15) + 10)); };
// second hand: trembles in the ice for 0-2 s, then runs, and turns back on the return
export const TICKS = [.12, .52, .92, 1.32, 1.72], SEC0 = 62 * Math.PI / 180;
export const tick = (t) => TICKS.reduce((a, b, i) => { const q = t - b; return q < 0 ? a : a + (1 + i * .35) * Math.exp(-q * 7) * Math.min(1, q * 30) * Math.cos(q * 34); }, 0) * (1 - ease(2.1, 2.6, t));
export const second = (t) => { const O = -TAU * 3; if (t < STRIKE) { const k = Math.max(0, t - 1.9) / (STRIKE - 1.9); return lerp(SEC0, O, k * k); } if (t < RETURN) return O - TAU * .8 * (1 - Math.pow(1 - (t - STRIKE) / (RETURN - STRIKE), 2)); return lerp(O - TAU * .8, SEC0, ease(RETURN, TOTAL - .4, t)); };
// ice layer: 1 fully frozen, 0 blown away
export const frozen = (t) => t < STRIKE ? 1 : ease(RETURN - .5, TOTAL - .5, t);
// heat: the golden light inside the clock
export const warm = (t) => keys(t, [[0, .22], [2, .22], [WAIT, .5], [PRESS, .8], [STRIKE, 1], [12.5, 1], [16.6, .22], [TOTAL, .22]]);
// age of the frozen fireworks in seconds: the same at the start and the end, with zero speed there
export const STILL = 1.18;
export const fireAge = (t) => t < 9 ? STILL + Math.pow(Math.max(0, t - WAIT), 2) * .34
  : (t < RETURN ? -1 : STILL * (1 - Math.pow(1 - Math.min(1, (t - RETURN) / (TOTAL - RETURN)), 3)));

// hands: [angle, length]. 11:58 -> 12:00
export const MIN0 = 12 * Math.PI / 180, HOUR0 = 1.6 * Math.PI / 180;
export { ease, lerp, keys };
