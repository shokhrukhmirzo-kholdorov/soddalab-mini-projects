// The way of the coins: from the month to the circle, from the circle to the jars, the extra ones to the island and the table
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { T } from './timeline.js';
import { JARS, COINS_SPOT } from './island.js';
import { TR, TQ } from './coins.js';
import { BASE_H, JAR_H } from './jars.js';
import { splitCoins, MONTHS } from './prices.js';
import { MONTH_RING } from './wheel.js';
import { ZG, TABLE_Y } from './room.js';

const V = THREE.Vector3, A = new V(), B = new V(), C = new V(), D = new V(), E = new V();
export const LEAVE = (i) => T.compare + 1.0 + i * .17;   // the moment coin i leaves the circle
export const ON_GROUND = new V(COINS_SPOT.x, .04, COINS_SPOT.z);               // the place of the coins that stay on the island
const TABLE_SPOT = new V(), TABLE_K = 1.75;
const jarY = (v) => 9.5 * (1 - ease(T.compare + .1, T.compare + 1.25, v)) + 11 * Math.pow(ease(T.select + .15, T.select + 1.7, v), 1.5);
export const jarSpot = (k, v, out) => out.set(JARS[k].x, .065 + jarY(v), JARS[k].z);
export const APEX = new V(0, 4.0, -.75);

// from the circle to the top: first up, then inwards; a low coin goes round the front of the island
const pathPoint = (o, a, b, q) => { const inside = q * q, low = 1 - ease(-1.6, .6, a.y); return o.set(lerp(a.x, b.x, inside), lerp(a.y, b.y, 1 - (1 - q) * (1 - q)), lerp(a.z, b.z, inside) + Math.sin(q * 3.1416) * 2.3 * low); };

export function placeCoins(N, S) {
  const { v, J, wheel, turn, s, bill, swapK } = S, { whole, share } = splitCoins(bill.coin), [rx, ry, tilt] = J.orbit, OR = .5;
  const orbit = (i, o) => { const a = Math.PI / 2 - i / MONTHS * 6.28319 - turn; return o.set(Math.cos(a) * rx, Math.sin(a) * ry + .1, -Math.sin(a) * 1.5); };
  TABLE_SPOT.set(J.table[0], TABLE_Y, ZG + J.table[1]); const exit = ease(T.close + .2, T.close + 1.5, v);
  for (let i = 0; i < MONTHS; i++) {
    const t0 = T.months + .15 + i * .085, k = ease(t0, t0 + 1.7, v), er = wheel.erased[i] = Math.min(1, Math.max(0, (v - t0 - .35) / .8)), oa = i / MONTHS * 6.28319 + wheel.u.uY.value;
    // the moon disc is on the wheel and the coin is inside it
    A.set(Math.sin(oa) * MONTH_RING, Math.cos(oa) * MONTH_RING, .02).multiplyScalar(wheel.g.userData.R * wheel.sizeK).applyEuler(wheel.g.rotation).add(wheel.g.position); orbit(i, B); C.lerpVectors(A, B, k); C.z += Math.sin(k * 3.1416) * 2.2; C.y += Math.sin(k * 3.1416) * .5;
    const monthR = wheel.g.userData.R * .068 * wheel.sizeK, tr = lerp(monthR * .9, OR, k), rxx = lerp(1.35, tilt + 0, k) + .05 * s.wave(3, i), present = v > t0 + .3;
    wheel.placeMonth(i, C, monthR, er < 1 && wheel.u.uO.value > .02 || (er > 0 && er < 1));
    const ray = S.litMonth === i ? .2 : 0, u = ease(LEAVE(i), LEAVE(i) + 1.25, v), leavesAt = LEAVE(i), hop = Math.min(1, Math.max(0, (v - leavesAt) / 1.25));
    const dropIn = (n, jx, slotY, f, extraY, side) => {   // into the jar: an arc over the mouth, then straight down
      jarSpot(jx, v, D); const og = D.y + JAR_H + .38;
      if (hop <= .62) { const q = ease(0, .62, hop); E.set(D.x, og, D.z); pathPoint(A, C, E, q); A.y += Math.sin(q * 3.1416) * .55; A.z += Math.sin(q * 3.1416) * .7 * side; } else { const q = (hop - .62) / .38; A.set(D.x, lerp(og, D.y + BASE_H + slotY + f * TQ / 2, q * q), D.z); }
      A.y += extraY * (1 - ease(0, .4, hop)); N.put(n, A, present ? lerp(tr, TR, ease(0, .5, hop)) : 0, present ? lerp(tr / TR * TQ, TQ, ease(0, .5, hop)) * f : 0, lerp(rxx, 0, ease(0, .6, hop)), 0, 0, i, ray * (1 - u));
    };
    dropIn(i, 0, i * TQ, 1, 0, .3);
    // the second count: the yearly plan
    const keepAside = (n, level, f, extraY, flat) => {   // an extra coin: first above, then on the island, then on the table
      const q = ease(0, 1, hop), ground = ease(T.select + .5 + level * .1, T.select + 1.9 + level * .1, v), drop = ease(T.save, T.save + .7, v), st = ease(T.save + .5, 31.2, v), leftOver = bill.wholeExtra; B.copy(APEX); B.y += level * TQ + .05 * s.wave(2) - (flat ? 0 : 0); pathPoint(A, C, B, q); A.y += Math.sin(q * 3.1416) * .5 + extraY * (1 - ease(0, .4, hop));
      E.set(ON_GROUND.x + (level % 2 ? .03 : -.02), ON_GROUND.y + (level * TQ + f * TQ / 2) * .72, ON_GROUND.z + (level % 2 ? -.02 : .02)).multiplyScalar(1).add(S.island); if (ground > 0) { A.lerp(E, ground); A.z += Math.sin(ground * 3.1416) * 1.9; A.x += Math.sin(ground * 3.1416) * .5; }
      if (drop > 0) A.add(D.set(2.9, .7, .7).multiplyScalar(drop));   // goes out before the globe closes
      let sizeK = lerp(lerp(1, .72, ground), TABLE_K, st), rq = lerp(rxx, 0, ease(0, .6, hop)), ux = 0;
      if (st > 0) { const lean = flat && leftOver > 0 && f < 1; D.copy(TABLE_SPOT); if (lean) { D.z += TR * TABLE_K * 1.02; D.y += TR * TABLE_K * Math.sin(1.02) + .02; rq = lerp(rq, 1.02, st); } else D.y += (level + f / 2) * TQ * TABLE_K; if (!lean) D.x += level % 2 ? .1 : -.05; if (!lean && level === leftOver - 1 && leftOver === 1 && f === 1 && !share) ux = 0; A.lerp(D, st); A.y += Math.sin(st * 3.1416) * 2.6; A.x += Math.sin(st * 3.1416) * 1.2; }
      A.y += 15 * exit * exit + 9 * swapK * swapK; const shown = present && exit < .995 ? 1 : 0; N.put(n, A, shown * lerp(tr, TR, ease(0, .5, hop)) * sizeK, shown * lerp(tr / TR * TQ, TQ, ease(0, .5, hop)) * f * sizeK, rq, ux, 0, i, ray * (1 - u), st);
    };
    const doubled = v > leavesAt + .02;   // its twin is not drawn while both are in the same place on the circle
    if (!doubled) { N.put(12 + i, C, 0, 0); if (i === whole) N.put(24, C, 0, 0); } else if (i < whole) dropIn(12 + i, 1, i * TQ, 1, 0, 1); else if (i === whole && share > 0) { dropIn(12 + i, 1, i * TQ, share, -(1 - share) * TQ / 2, 1); keepAside(24, bill.wholeExtra, 1 - share, share * TQ / 2, true); } else keepAside(12 + i, i - (MONTHS - bill.wholeExtra), 1, 0, false);
  }
  if (!(share > 0)) N.put(24, C, 0, 0);
  if (v > T.select + 1.75) for (let i = 0; i < MONTHS; i++) { N.put(i, C, 0, 0); if (i <= whole && !(i === whole && !share)) N.put(12 + i, C, 0, 0); }   // the jars have left the frame
  N.finish();
}
