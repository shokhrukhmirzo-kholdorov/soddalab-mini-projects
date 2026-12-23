// Estimate: the daily figure (nominal × hours × efficiency) and, apart from it, the power at this moment; path of the sun
import { V3, NORMAL, PANEL, panelPlace } from './size.js';
import { lerp } from '../shared/utils.js';

export const WATTS = 500, BASE = 8, MOST_MANY = PANEL.quantity, EFFICIENCY = .8, HOURS = { min: 1, max: 8, step: .5 };
const ice = (x) => Math.round(x * 100) / 100;
export const nominal = (n) => ice(n * WATTS / 1000);                    // kW
export const daily = (n, clock) => ice(nominal(n) * clock * EFFICIENCY);     // kWh
export const gap = (n, clock) => ice(daily(n, clock) - daily(BASE, clock));

// ---------- path of the sun: a tilted circle. u: 0 below the right horizon, .5 noon, 1 below the left horizon ----------
const F = 52 * Math.PI / 180, D = 32 * Math.PI / 180, GR = 180 / Math.PI, LOW = -5;
const sinT = (el) => (Math.sin(el / GR) - Math.sin(D) * Math.sin(F)) / (Math.cos(D) * Math.cos(F)), TA = Math.asin(sinT(LOW));
export const ARC = { r: 4.1, center: V3(0, .5, 0) };
export function sunDirection(u, out = V3()) {
  const t = lerp(TA, Math.PI - TA, u), q = Math.cos(D), k = Math.sin(D);
  return out.set(q * Math.cos(t), k * Math.sin(F) + q * Math.sin(t) * Math.cos(F), -k * Math.cos(F) + q * Math.sin(t) * Math.sin(F));
}
export const sunPlace = (u, out = V3()) => sunDirection(u, out).multiplyScalar(ARC.r).add(ARC.center);
const _y = V3();
export const height = (u) => Math.asin(sunDirection(u, _y).y) * GR;   // degrees
export const uElevation = (el) => (Math.asin(sinT(el)) - TA) / (Math.PI - 2 * TA);   // the same height on the right side

// ---------- shade: does a ray from points of the panel to the sun cross the branches of the tree (ellipsoids) ----------
const _p = V3(), _o = V3(), _d = V3();
function barrier(p, d, T) {
  for (const c of T) {
    _o.subVectors(p, c.m).divide(c.r); _d.copy(d).divide(c.r); const b = _o.dot(_d), a = _d.dot(_d);
    if (b < 0 && b * b - a * (_o.dot(_o) - 1) > 0) return true;
  }
  return false;
}
// power at this moment, kW: angle of the light on the panel, air mass and the shade of the tree. Approximate
export function instantPower(u, p, crowns) {
  const d = sunDirection(u, _y), el = Math.asin(d.y), cosine = Math.max(0, d.dot(NORMAL)); let n = 0, lit = 0;
  for (let i = 0; i < MOST_MANY; i++) {
    if (p[i] < .97) continue; n++; panelPlace(i, _p); const x = _p.x;
    for (const k of [-.3, 0, .3]) { _p.x = x + k * PANEL.breadth; if (!barrier(_p, d, crowns)) lit += 1 / 3; }
  }
  const shadow = n ? 1 - lit / n : 0; if (el <= 0 || !n) return { kw: 0, shadow, share: 0 };
  const air = 1 / (Math.sin(el) + .50572 * Math.pow(el * GR + 6.07995, -1.6364)), ray = 1.353 * Math.pow(.7, Math.pow(air, .678));
  const share = Math.min(1, ray * (cosine * (1 - shadow) + .1)); return { kw: nominal(n) * share * EFFICIENCY, shadow: cosine > 0 ? shadow : 1, share };
}
