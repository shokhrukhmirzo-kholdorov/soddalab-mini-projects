// Demo: the whole state depends only on v (event time)
import { keys } from '../shared/utils.js';
import { ramp } from './sizes.js';
import { CAMERA, screenKindOf } from './camera.js';

export const TOTAL = 37;
export const GATE = [{ t: 2.5, title: 'open' }, { t: 10.2, title: 'code' }, { t: 15.1, title: 'check' }, { t: 21.4, title: 'record' }, { t: 28.3, title: 'fresh' }, { t: 33.8, title: 'sheet' }];
// 0..1 values: sink = socket open, keyIn = key arrived, close = key close to the socket, settle = key in place, red and teal light, scan = checking wave, glass, roots, rootGlow = root strength, searched = search progress, matched, noMatch, grow = tree, flatten = tree sinks into the sheet, v2 = second sheet, swap = sheets change places
export const LEVELS = ['sink', 'keyIn', 'nearby', 'settle', 'red', 'teal', 'scan', 'glass', 'roots', 'rootGlow', 'searched', 'matched', 'noMatch', 'grow', 'flatten', 'v2', 'swap'];
export const emptyState = () => ({ ...Object.fromEntries(LEVELS.map((k) => [k, 0])), err: new Float64Array(8), view: new Float64Array(7) });

export function demo(v, Z) {
  const o = (a, b, c = 98, d = 99) => ramp(a, b, v) * (1 - ramp(c, d, v));
  Z.sink = o(3.1, 4.3, 16, 17); Z.keyIn = o(3.6, 5.3, 15.6, 17); Z.nearby = o(6.9, 7.8, 16.6, 17); Z.settle = o(11, 12.2, 15.25, 15.9);
  Z.red = o(7, 7.7, 10.3, 10.9); Z.teal = o(11.8, 12.6, 16.2, 17.4); Z.scan = o(15.7, 17.7, 28.4, 30.2); Z.glass = o(15.8, 17.4, 24.2, 26.6);
  Z.roots = v < 27 ? ramp(16.4, 19.2, v) : 0; Z.rootGlow = 1 - ramp(22.4, 25.4, v); Z.searched = v < 27 ? ramp(17.7, 20.3, v) : 0; Z.matched = o(20.3, 21, 24.5, 26); Z.noMatch = 0;
  Z.grow = v < 31.4 ? ramp(21.6, 26.6, v) : 0; Z.flatten = v < 36.6 ? ramp(28.4, 31.3, v) : 0; Z.v2 = v < 36.6 ? ramp(29.4, 31.7, v) : 0; Z.swap = v < 36.6 ? ramp(33.8, 36.55, v) : 0;
  Z.err.fill(0); Z.err[5] = o(6.5, 7, 10.25, 10.85);
  const K = CAMERA[screenKindOf()].path; for (let i = 0; i < 7; i++) Z.view[i] = keys(v, K.map(([t, k]) => [t, k[i]])); return Z;
}
// interface: which phase, which code, which button is being pressed
const WRITE = 'DEMO-O42', T0 = 4.7, STEP = .235;
export function demoUI(v) {
  const n = Math.max(0, Math.min(8, Math.floor((v - T0) / STEP) + 1)), code = v < 10.2 ? WRITE.slice(0, n) : v < 28.3 ? 'DEMO-042' : '';
  return {
    phase: v < 2.5 ? 'closed' : v < 15.1 ? 'typing' : v < 20.4 ? 'searching' : v < 21.4 ? 'found' : v < 28.3 ? 'opened' : v < 34.4 ? 'fresh' : 'closed', code, rec: 1,
    pressed: [['fix', 10.05], ['primary', 15], ['primary', 21.3], ['primary', 28.2], ['primary', 2.4]].find(([, t]) => Math.abs(v - t) < .22)?.[0] || null, typingNow: v > T0 - .3 && v < 10.6,
  };
}
