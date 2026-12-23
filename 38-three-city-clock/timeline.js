// Times of the events and values of the demo. All of them are pure functions of v
import { ease, keys } from '../shared/utils.js';
import { TRIO, EXTRA_CITIES } from './timezones.js';

export const TOTAL = 36;
export const T = {
  mark: .9, tokyo: 4.4, dubai: 9.3, isOpen: 15.2, time: 20.9, linedUp: 25.4, approval: 27.6, save: 31.2, fresh: 33.4,
};
export const GATE = ['mark', 'tokyo', 'dubai', 'isOpen', 'time', 'approval', 'save', 'fresh'].map((nameOf) => ({ t: T[nameOf], nameOf }));

// growth of the cities (0 -> 1): the ring comes out, the buildings rise, at the end all gather in the center of the globe
const GROWN = { tashkent: [.9, 3.5], tokyo: [5.5, 7.9], dubai: [10.5, 13.1] };
export const growth = (v, id) => {
  const o = GROWN[id];
  return o ? Math.min(Math.max((v - o[0]) / (o[1] - o[0]), 0), 1) * (1 - ease(33.7, 35.1, v)) : 0;
};
// even when a viewer adds a city early, its ring comes out only when its place is free
export const allowed = (v, id) => (GROWN[id] ? Math.min(Math.max((v - GROWN[id][0]) / (GROWN[id][1] - GROWN[id][0]), 0), 1) : 1);
export const minute = (v) => keys(v, [[0, 900], [21.2, 900], [23.4, 720], [34, 720], [35.9, 900], [TOTAL, 900]]);
// state of the demo: the panel and the 3D scene read from here
export const demo = (v) => {
  const present = v > T.mark && v < 35;
  return {
    mark: present, city: TRIO.filter((id, i) => present && (i === 0 || v > GROWN[id][0] - .3)),
    minutes: Math.round(minute(v) / 30) * 30, isOpen: v > T.isOpen + .1 && v < 35,
    approval: v > 27.9 && v < 35, saved: v > T.save + .5 && v < 35,
  };
};
// gap between the two halves of the glass
export const split = (v) => keys(v, [[0, 0], [16, 0], [18.1, .62], [21.4, .62], [23.6, 0], [27.7, 0], [28.7, 1.25], [29.5, 1.25], [30.5, 0], [TOTAL, 0]]);
// weights of the moods: dusk, night, gold, clouds, clear sky
export function moods(v) {
  const a = ease(4.3, 5.8, v), b = ease(9.4, 11, v), c = ease(15.3, 16.9, v), d = ease(21.2, 23.2, v), e = ease(33.5, 35.5, v);
  return [1 - a + e, a * (1 - b), b * (1 - c), c * (1 - d), d * (1 - e)];
}
export const SHOWN_CITIES = [...TRIO, ...EXTRA_CITIES];
