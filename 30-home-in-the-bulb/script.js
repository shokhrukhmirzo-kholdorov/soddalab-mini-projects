// Demo: the values of the settings at every moment, and the gates
import { ease, keys } from '../shared/utils.js';
export const TOTAL = 38;
export const GATE = [{ t: 2.4, step: 'room' }, { t: 5, step: 'light' }, { t: 10.2, step: 'bright' }, { t: 16.2, step: 'climate' }, { t: 24.2, step: 'schedule' }, { t: 27.8, step: 'save' }, { t: 33.6, step: 'preset' }, { t: 35.8, step: 'finish' }];
const ENDING = [3.3, 6.6, 12.9, 20.8, 27.1, 28.9, 35.6, 99];   // the section stays visible in the panel until this time
export const stepAt = (v) => GATE[ENDING.findIndex((t) => v < t)].step;
export const pulse = (a) => a < 0 || a > 1.6 ? 1 : 1 - .94 * ease(0, .3, a) * (1 - ease(.45, 1.35, a));
export const film = (v) => ({
  room: 0, picked: v >= 2.4 && v < 37.2, on: v >= 5 && v < 36.1, level: keys(v, [[0, 80], [10.2, 80], [12.3, 35], [36.6, 35], [37.7, 80]]), targetTemp: v < 16.2 || v >= 37 ? 24 : v < 17 ? 23 : 22, saved: v >= 27.8 && v < 37,
  climate: keys(v, [[0, 24], [16.4, 24], [20.4, 22], [36.4, 22], [37.7, 24]]), clock: keys(v, [[0, 22], [24.3, 22], [26.7, 20], [36.4, 20], [37.7, 22]]),
  glow: keys(v, [[0, 0], [5, 0], [5.1, .42], [5.2, .1], [5.42, .5], [5.5, .34], [6.7, 1], [36.1, 1], [37.2, 0]]) * pulse(v - 33.6), front: v < 37.2 ? ease(4.95, 6.2, v) * 1.1 : 0, unfold: ease(5.1, 7, v) * (1 - ease(36.3, 37.8, v)), haze: 1 - ease(2.3, 3.5, v) + ease(36.7, 37.8, v),
  airflow: ease(16.3, 17.1, v) * (1 - ease(20.3, 21.1, v)), flowHead: Math.max(0, Math.min(1, (v - 16.3) / 2.9)), hot: 0,
});
export const ringShown = (v) => ease(22.7, 24.1, v) * (1 - ease(28.1, 29.4, v));
