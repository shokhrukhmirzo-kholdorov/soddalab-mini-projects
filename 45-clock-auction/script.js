// The demo: hand movements over V (0..41 s). The auction state itself is computed by the rules module.
// The timer runs in real seconds: 35 at second 0, 0 at second 35. Then comes the result and a smooth return.
import { ease, lerp } from '../shared/utils.js';
import { newAuction, offer, move, ownBid, coin, price, leader, HEAD, MOST, TIME } from './auction.js';
import { angle } from './lever.js';

export const TOTAL = 41, T = { lensAt: 4, price: 9, slideOver: [10.4, 13.2], confirm: 16.2, finale: 28.6, wayBack: 39 };
const OWN = 850000;

// turning back: at the end the speed joins smoothly the time that flows forward
const rewind = (u) => { const a = u * u, b = a * u; return TIME * (2 * b - 3 * a + 1) + (TOTAL - T.wayBack) * (b - a); };
export const timeK = (v) => (v < TIME ? v : v < T.wayBack ? TIME : rewind((v - T.wayBack) / (TOTAL - T.wayBack)));

export function demoAuction(v) {
  const h = newAuction(0);
  if (v > T.wayBack + 1) return h;
  if (v >= T.confirm) offer(h, T.confirm, OWN);
  return move(h, Math.min(v, TIME));
}
export const wayBack = (v) => 1 - ease(T.wayBack, T.wayBack + 1.7, v);
export const demoPrice = (v) => lerp(HEAD, OWN, ease(...T.slideOver, v) * wayBack(v));   // where the lever is
export const appearanceV = (v) => (v < 3.7 || v > T.wayBack ? 'lot' : v < 8.4 ? 'lens' : v < T.finale ? 'auction' : 'finale');

export const liftOf = (n) => .72 * (1 - Math.exp(-(n - HEAD) / 60000));   // the height of the platform follows the current price

// targets of the scene from the auction state. The live mode and the demo share this one calculation.
export function target({ h, e, slider, lock, finished, appearance }) {
  const y = leader(h), mine = ownBid(h, 'you');
  return {
    e, domeDown: ease(30.6, 34.9, e), tooth: h.offers.length, priceK: (slider - HEAD) / (MOST - HEAD), lock: lock ? 1 : 0,
    gold: coin(finished ? mine : Math.max(mine, slider)), silver: coin(ownBid(h, 'rival')), lift: liftOf(price(h)),
    amber: y === 'you' ? 1 : 0, red: y === 'rival' && !finished ? 1 : 0, desk: appearance === 'auction' ? 1 : 0,
  };
}
// smooth targets for the demo: a pure function
export function demoTarget(v) {
  const q = wayBack(v), h = demoAuction(Math.min(v, TIME)), [a, b] = [h.offers[0], h.offers[1]], f = (x, d0, d1) => (x ? ease(x.t + d0, x.t + d1, v) : 0), n = demoPrice(v);
  const s = f(a, 0, .7), r = f(b, 0, .7);
  return {
    e: timeK(v), domeDown: v < T.wayBack ? ease(30.6, 34.9, v) : 1 - ease(T.wayBack, T.wayBack + 1.3, v), tooth: (s + r) * q, priceK: (n - HEAD) / (MOST - HEAD), lock: f(a, 0, .45) * q, gold: coin(n), silver: (b ? coin(b.price) : 0) * f(b, .1, 1.9) * q,
    lift: (a ? lerp(liftOf(a.price) * f(a, .15, 1.9), liftOf(b?.price ?? a.price), f(b, .3, 1.6)) : 0) * q,
    amber: s * (1 - r), red: r * (1 - ease(28.4, 30.5, v)), desk: ease(8.5, 10.2, v) * (1 - ease(28.2, 29.8, v)),
  };
}
export const leverAngle = (K) => angle(K.priceK, K.lock);
