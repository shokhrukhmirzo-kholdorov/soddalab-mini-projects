// Camera views. Separate ones for a computer and an upright phone: on a phone the map is tilted and the models are larger.
// view: [target x, y, z, needed width, needed height, tilt, turn]
import { PLACES, PLACE, REACH } from './geo.js';

const X = PLACE.khiva, C = PLACE.charvak;
const closeUp = (id, y, w, h, q, b) => [PLACE[id].x, y, PLACE[id].z, w, h, q, b];
const small = {
  bukhara: closeUp('bukhara', .34, 2.8, 2, 30, 8), samarkand: closeUp('samarkand', .28, 2.7, 1.8, 32, -4),
  aydarkul: closeUp('aydarkul', .1, 2.4, 1.6, 36, 4), ustyurt: closeUp('ustyurt', .2, 2.8, 1.9, 30, 10),
};

const WIDE = {
  folded: [.05, .2, .5, 6.3, 5.5, 47, 16], unrolling: [0, .7, .1, 11.5, 9.4, 52, 5], map: [0, .3, -.05, 13.3, 8.9, 54, 0],
  wholePlan: [0, .3, -.1, 13.2, 8.6, 57, 0], book: [0, .6, 0, 13, 9.2, 52, 0],
  history: [-1.35, .4, .5, 7.2, 5, 38, 4], khiva: [X.x, .62, X.z + .2, 4, 2.7, 24, 9], charvak: [C.x + .3, .62, C.z - .3, 5.1, 3.5, 22, -6], ...small,
};
const PORTRAIT = {
  folded: [.05, .2, .5, 5.9, 5.5, 47, 16], unrolling: [0, .5, .1, 11.2, 9.4, 50, -4], map: [0, .3, .1, 10.9, 9, 50, -16],
  wholePlan: [.12, .35, -.3, 7.6, 7, 46, -34], book: [0, .6, 0, 12.2, 9.2, 54, 0],
  history: [-1.35, .3, .6, 6.7, 5, 42, -6], khiva: [X.x, .75, X.z + .25, 3.5, 3, 30, 9], charvak: [C.x + .22, .55, C.z - .25, 4.4, 3.8, 27, -8], ...small,
};

const path = (K, portrait) => [
  [0, K.folded], [.9, [.05, .2, .5, 6, 5.2, 45, 11]], [2.7, K.unrolling], [4.3, K.map], [6.1, K.khiva],
  [9.2, [X.x + .3, .6, X.z + .2, portrait ? 3.9 : 4.5, 2.9, 27, -9]],
  [11.3, portrait ? [-1.9, .5, .5, 5, 4, 36, -20] : [-1.35, .5, .3, 6.6, 4.3, 32, -8]],
  [14.8, portrait ? [-1.2, .4, .3, 6, 5, 40, -24] : [-.6, .4, .2, 7.6, 5, 37, 2]],
  [17.3, K.charvak], [21, [C.x + .1, .6, C.z - .15, portrait ? 4.8 : 5.6, 3.8, 26, 5]],
  [23.6, portrait ? [.12, .4, -.1, 8, 7, 42, -26] : [0, .4, -.05, 11.4, 7.4, 45, 0]], [25.6, K.wholePlan],
  [28.2, portrait ? [.1, .35, -.2, 8.2, 7, 48, -27] : [0, .3, -.1, 12.5, 8.6, 55, 2]],
  [30.4, K.book], [33.6, [0, .6, 0, portrait ? 12 : 12.5, 9, 47, -3]], [35.2, K.unrolling], [38, K.folded]];
const calmPath = (K) => [[0, K.folded], [1, K.folded], [4, K.map], [22, K.map], [25, K.wholePlan], [28, K.wholePlan], [31, K.book], [33.5, K.book], [35.5, K.map], [38, K.folded]];

export const CAMERA = {
  wide: { K: WIDE, path: path(WIDE, false), calm: calmPath(WIDE) },
  portrait: { K: PORTRAIT, path: path(PORTRAIT, true), calm: calmPath(PORTRAIT) },
};
export const screenKind = () => (innerHeight > innerWidth && innerWidth < 820 ? 'portrait' : 'wide');
export const smallScreen = () => screenKind() === 'portrait' || innerHeight < 520;

// on a small screen the map moves closer to the stops that matter: the plan and the active filter fit completely
export function fitPlan(plan, filter) {
  const id = PLACES.filter((j) => plan.includes(j.id) || j.kind === filter).map((j) => j.id); if (!id.length) return null;
  const portrait = screenKind() === 'portrait', b = portrait ? (id.length > 2 ? -28 : -33) : -10, q = portrait ? 46 : 44, r = b * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  let u0 = 99, u1 = -99, f0 = 99, f1 = -99;
  for (const i of id) {
    const [x, z, d] = REACH[i], u = x * c - z * s, f = x * s + z * c;
    u0 = Math.min(u0, u - d); u1 = Math.max(u1, u + d); f0 = Math.min(f0, f - d); f1 = Math.max(f1, f + d);
  }
  const u = (u0 + u1) / 2, f = (f0 + f1) / 2;
  return [u * c + f * s, .35, -u * s + f * c, Math.max(4.6, u1 - u0 + (portrait ? .3 : 1)), Math.max(3.4, (f1 - f0) * Math.sin(q * Math.PI / 180) + (portrait ? 1 : 2.2)), q, b];
}
