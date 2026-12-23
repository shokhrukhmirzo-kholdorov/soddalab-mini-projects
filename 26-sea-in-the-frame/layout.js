// Layout of the strips and frames: on the board or in the projector gate
import { ease, lerp } from '../shared/utils.js';
import { slotY, GATE } from './settings.js';

export const G = { gx: 2.2, upright: false, narrow: false }; // changes with the shape of the screen

// strip i: X.sf comes forward, X.pk moves to the projector, X.ekrS place of the frame in the projector
export function stripPlace(i, X, o = {}) {
  const f = X.sf[i];
  o.x = (i - 1) * G.gx + X.sway[i] * 0.012;
  o.y = 0.06;
  o.z = f * (G.upright ? 0.42 : 0.72);
  o.yaw = -(i - 1) * (G.upright ? 0.1 : 0.2) * (1 - 0.35 * f);
  o.sc = 1;
  o.eg = 0;
  if (i === 2 && X.pk > 0) {
    const u = ease(0, 1, X.pk);
    o.x = lerp(o.x, GATE.x, u);
    o.z = lerp(o.z, GATE.z, u) + Math.sin(Math.PI * u) * 0.9;
    o.y = lerp(o.y, GATE.y - X.projectedY * GATE.sc, u);
    o.yaw = lerp(o.yaw, GATE.yaw, u);
    o.sc = lerp(1, GATE.sc, u);
    o.eg = u;
  }
  return o;
}
const T = {};
export function homePlace(lane, slot, X, o = {}) {
  // place of the card in its own frame
  stripPlace(lane, X, T);
  const y = slotY(slot) * T.sc,
    z = 0.034 * T.sc;
  o.x = T.x + Math.sin(T.yaw) * z;
  o.y = T.y + y;
  o.z = T.z + Math.cos(T.yaw) * z;
  o.w = T.yaw;
  o.s = T.sc;
  return o;
}
export const freshX = () => ({
  k: [0, 1, 2, 3].map(() => ({
    x: 0,
    y: 0,
    z: 0,
    w: 0,
    s: 1,
    d: { x: 0, y: 0, z: 0, w: 0, s: 0 },
    dv: { x: 0, y: 0, z: 0, w: 0, s: 0 },
    og: 0,
    fi: 0,
    E: 0,
    vx: 0,
    spill: 0,
    raise: 0,
    kl: 0,
    klR: 0,
    ov: 0,
    mT: 0,
    mk: 0,
  })),
  sf: [1, 0, 0],
  sway: [0, 0, 0],
  pk: 0,
  ray: 0,
  projectedY: 0,
  projectedCard: 0,
  target: [0, 0, 0],
  refused: 0,
  turn: 0,
  turnL: 0,
});
export function place(L, X) {
  // card = its home + an offset
  L.k.forEach((c, i) => {
    const q = X.k[i];
    homePlace(c.lane, c.slot, X, q);
    q.x += q.d.x;
    q.y += q.d.y;
    q.z += q.d.z;
    q.w += q.d.w;
    q.s += q.d.s;
  });
}
// the splice: the card leaves the strip, its halves open, the film ends arrive and are welded together
export const spliceStages = (m) => ({
  forward: ease(0, 0.2, m) * (1 - ease(0.84, 1, m)),
  interval: 0.105 * ease(0.1, 0.24, m) * (1 - ease(0.38, 0.5, m)),
  tips: ease(0.18, 0.38, m) * (1 - ease(0.82, 0.95, m)),
  seam: ease(0.46, 0.74, m),
  ray: ease(0.44, 0.5, m) * (1 - ease(0.76, 0.93, m)),
  closeUp: ease(0.0, 0.24, m) * (1 - ease(0.82, 1, m)),
  active: m > 0 && m < 1,
});
