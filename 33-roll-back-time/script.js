// Demo: the roll p, the porthole k and the evening o. Everything is a function of v only
import { ease, keys } from '../shared/utils.js';

export const TOTAL = 37;
const P = [[0, 0], [1, 0], [3.4, .115], [4.3, .115], [7.6, .34], [9, .34], [12.4, .55], [15, .55], [19.6, .87], [21, .87], [23, 1], [33.6, 1], [36.7, 0], [TOTAL, 0]];

export function film(v) {
  const shift = ease(30.6, 31.6, v) - ease(31.6, 32.9, v);
  return {
    p: keys(v, P),
    k: ease(28.5, 30.1, v) * (1 - ease(32.9, 33.9, v)),
    cx: -.42 * shift, cy: -.12 * shift,
    o: ease(23.6, 25.2, v) * (1 - ease(26.4, 27.9, v)),
    pressed: v > 28.4 && v < 32.9,
  };
}
// demo time for a state of the roll: after a visitor the demo goes on from exactly this place
export function timeFor(p) {
  if (p >= .999) return 23; if (p <= .001) return 1;
  let a = 1, b = 23; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (keys(m, P) < p) a = m; else b = m; } return b;
}
export const phase = (v) => v < 4.3 ? 1 : v < 9 ? 2 : v < 15 ? 3 : v < 21 ? 4 : v < 28 ? 5 : 6;
