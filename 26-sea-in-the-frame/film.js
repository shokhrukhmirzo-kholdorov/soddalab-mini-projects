// Demo: state and layout are a pure function of v
import { ease, lerp, keys } from '../shared/utils.js';
import { initialState, VQ, slotY, CARD, SPLICE_TIME } from './settings.js';
import { homePlace, place, spliceStages } from './layout.js';

export function filmState(v) {
  const L = initialState(),
    c = L.k[0],
    q = v < VQ.goBack;
  if (v >= VQ.lay && q) {
    c.lane = v >= VQ.put2 ? 2 : 1;
    c.slot = 1;
  }
  c.editor = v >= VQ.editor && q ? 0 : -1;
  c.sound = v >= VQ.sound && q;
  c.edit = v >= VQ.joined - 0.5 && q;
  c.joining = v >= VQ.edit && v < VQ.joined - 0.5;
  L.projection = v >= VQ.projection && v < VQ.erase ? 0 : -1;
  return L;
}
const A = {},
  B = {};
export function filmX(v, X, L) {
  const f0 = 1 - ease(4.6, 7.2, v) + ease(35.6, 37.6, v),
    f1 = ease(6.2, 8.6, v) * (1 - ease(28, 29.4, v)),
    f2 = ease(28.6, 30, v) * (1 - ease(34.8, 36.4, v));
  X.sf[0] = f0;
  X.sf[1] = f1;
  X.sf[2] = f2;
  X.pk = ease(30.1, 32.0, v) * (1 - ease(35.0, 36.7, v));
  X.ray = ease(31.7, 32.6, v) * (1 - ease(34.5, 35.2, v));
  X.projectedY = slotY(1);
  X.projectedCard = 0;
  X.refused = 0;
  const b = Math.min(1, Math.max(0, (v - 31.8) / 3.3)); // the reels make whole turns, so the loop has no seam
  X.turn = Math.PI * 4 * (b * 0.7 + b * b * (3 - 2 * b) * 0.3);
  X.target[0] = 0;
  X.target[1] = ease(5.2, 6.4, v) * (1 - ease(7.8, 8.4, v));
  X.target[2] = ease(28.4, 29.1, v) * (1 - ease(29.8, 30.4, v));
  X.k.forEach((k, i) => {
    k.d.x = k.d.y = k.d.z = k.d.w = k.d.s = 0;
    k.dv.x = k.dv.y = k.dv.z = k.dv.w = k.dv.s = 0;
    k.og = k.fi = k.E = k.vx = 0;
    const c = L.k[i];
    if (i) {
      k.kl = c.editor >= 0 ? 1 : 0;
      k.klR = Math.max(0, c.editor);
      k.ov = c.sound ? 1 : 0;
      k.mT = k.mk = c.edit ? 1 : 0;
      k.spill = c.lane === 1 && !c.edit ? 0.3 : 0;
    }
  });
  const k = X.k[0],
    y = 1 - ease(VQ.goBack, VQ.goBack + 0.9, v);
  k.kl = ease(VQ.editor, VQ.editor + 1.1, v) * y;
  k.klR = 0;
  k.ov = ease(VQ.sound + 0.1, VQ.sound + 2.7, v) * y;
  k.mT = v < VQ.atHome ? Math.min(1, Math.max(0, (v - VQ.edit) / SPLICE_TIME)) : 0;
  k.mk = ease(VQ.edit + 2.6, VQ.edit + 4.2, v) * y;
  k.spill = 0.34 * ease(5, 7.5, v) * (1 - k.mk) * (1 - ease(34, 34.1, v));
  const drag = (lane, slot, lane2, slot2, e, ey, ez) => {
    // e: share of the way, ey: sag, ez: forward
    const c = L.k[0];
    homePlace(lane, slot, X, A);
    homePlace(lane2, slot2, X, B);
    const o = c.lane === lane2 ? B : A;
    for (const n of ['x', 'y', 'z', 'w', 's']) k.d[n] = lerp(A[n], B[n], e) - o[n];
    k.d.y += ey;
    k.d.z += ez;
  };
  if (v > VQ.take && v < VQ.lay + 0.3) {
    const e = keys(v, [
      [4.3, 0],
      [4.75, -0.05],
      [5.35, 0.1],
      [6.15, 0.5],
      [6.7, 0.56],
      [7.45, 1.05],
      [8, 1],
    ]);
    drag(
      0,
      1,
      1,
      1,
      e,
      -0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, e))) + 0.07 * ease(4.3, 4.7, v) * (1 - ease(4.9, 5.6, v)),
      0.5 * ease(4.3, 4.8, v) * (1 - ease(7.4, 8.05, v)),
    );
  } else if (v > VQ.ol2 && v < VQ.put2 + 0.2) {
    const e = keys(v, [
      [28, 0],
      [28.3, -0.03],
      [29.45, 1.03],
      [29.9, 1],
    ]);
    drag(1, 1, 2, 1, e, 0.16 * Math.sin(Math.PI * Math.min(1, Math.max(0, e))), 0.5 * ease(28, 28.4, v) * (1 - ease(29.4, 29.95, v)));
  } else if (v > 35.5 && v < VQ.atHome + 0.1) {
    const e = ease(35.6, VQ.atHome, v);
    drag(2, 1, 0, 1, e, 0.3 * Math.sin(Math.PI * e), 0.75 * Math.sin(Math.PI * Math.min(1, e * 1.05)));
  }
  X.k.forEach((q) => {
    q.lift = 0;
  });
  k.lift = 1.25 * spliceStages(k.mT).forward;
  place(L, X);
  k.z += k.lift;
}
// the panel button being pressed (a visible press)
export const filmPress = (v) => {
  for (const [n, t] of [
    ['editor0', VQ.editor],
    ['sound', VQ.sound],
    ['edit', VQ.edit],
  ])
    if (v > t - 0.22 && v < t + 0.28) return n;
  return '';
};
export const dragFilm = (v) => (v > VQ.take && v < VQ.lay) || (v > VQ.ol2 && v < VQ.put2);
export const phase = (v) => (v < 4 ? 1 : v < 9 ? 2 : v < 15 ? 3 : v < 21 ? 4 : v < 28 ? 5 : 6);
export { CARD };
