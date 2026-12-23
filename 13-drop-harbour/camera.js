// Path of the camera: around the desk -> film of water -> berth -> container -> water road -> gate on the desk. The result is in desk coordinates.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { K, HANG_SPOT, place } from './setting.js';

const V = THREE.Vector3, Y = new V(0, 1, 0);
// kd: kind of screen (0 wide, 1 upright)
// where the camera enters the other berths: an angle not blocked by the next ship or the cranes (local), [wide, upright]
const ENTRY = {
  '01': { p: [[30, 15, 36], [32, 20, 44]], l: [[0, 13, 0], [0, 12, 0]] },
  '02': { p: [[42, 16, 48], [44, 22, 54]], l: [[-2, 15, 4], [0, 13, 6]] },
  '04': { p: [[-15, 19, 40], [-13, 24, 46]], l: [[4, 14, 0], [3, 12, 0]] },
};
const OUTER = { p: [[0, 3.0, 7.9], [0, 3.2, 10.4]], l: [[0, 1.96, 0], [0, 1.98, 0]] };
const PATH = { p: [[.9, 4.7, 9.0], [.8, 5.4, 12.4]], l: [[.30, 1.55, 1.1], [.30, 1.5, 1.2]] };
const GATE = { p: [[4.9, 1.30, 7.2], [4.7, 1.65, 8.3]], l: [[1.75, .92, 2.4], [2.0, .72, 2.9]] };
const END = { p: [[5.5, 1.12, 7.9], [5.5, 1.5, 9.0]], l: [[2.55, .72, 3.2], [3.15, .50, 3.9]] };

// light: the reduced motion mode. The camera does not fly, it jumps behind a veil
export function buildCamera(waterDrop, lite = false) {
  const a = new V(), b = new V(), p = new V(), l = new V(), d = new V(),
    heading = new V(), A = { p: new V(), l: new V() }, B = { p: new V(), l: new V() };
  const toWorld = (P, x, y, z, out) => place(P, x, y, z, out);
  // points inside a berth (local coordinates)
  const innermost = (itemName, P, z, kd, o) => {
    const enter = ENTRY[P.number];
    if (itemName === 'ship' && enter) { toWorld(P, ...enter.p[kd], o.p); toWorld(P, ...enter.l[kd], o.l); }
    else if (itemName === 'ship') { toWorld(P, 3 + kd * 2, 15 + kd * 7, P.long / 2 + 52 + kd * 24, o.p); toWorld(P, .5 + kd * 5.5, 17 - kd * 2, 8, o.l); }
    else if (itemName === 'crane') { toWorld(P, -9 + (P.number === '04' ? .5 : 4) * kd, 6.2, z + 36 + kd * 14, o.p); toWorld(P, 6.4 - kd * .5, 26.8, z, o.l); }
    else if (itemName === 'layer') { toWorld(P, HANG_SPOT.x + 10.5, 25.4, z + 36 + kd * 20, o.p); toWorld(P, HANG_SPOT.x + .3, 28.2, z, o.l); }
    else { toWorld(P, 9 - kd * 6, 19, z + 50 + kd * 12, o.p); toWorld(P, -6, 15, z + 4, o.l); } return o;
  };
  const desk = (n, kd, o) => { o.p.set(...n.p[kd]); o.l.set(...n.l[kd]); return o; };
  // the distance is logarithmic, the direction soft, the target follows the distance
  function interval(X, Z, w, out) {
    if (w <= 0) { out.p.copy(X.p); out.l.copy(X.l); return; } if (w >= 1) { out.p.copy(Z.p); out.l.copy(Z.l); return; }
    a.subVectors(X.p, X.l);
    b.subVectors(Z.p, Z.l);
    const da = a.length(), db = b.length(), r = Math.exp(lerp(Math.log(da), Math.log(db), w)),
      q = Math.abs(da / db - 1) < .4 ? w : (da - r) / (da - db);
    a.divideScalar(da);
    b.divideScalar(db);
    const c = Math.min(1, Math.max(-1, a.dot(b))), t = Math.acos(c);
    if (t > .02) {
      const s = Math.sin(t);
      d.copy(a).multiplyScalar(Math.sin((1 - w) * t) / s).addScaledVector(b, Math.sin(w * t) / s);
    } else d.lerpVectors(a, b, w);
    d.normalize();
    out.l.lerpVectors(X.l, Z.l, q); out.p.copy(out.l).addScaledVector(d, r);
  }
  const NQ = [['drop', 0], ['drop', 4], ['ship', 6.9], ['ship', 9.3], ['crane', 13], ['crane', 15], ['layer', 17.2], ['layer', 21], ['departure', 22.5], ['road', 25.2], ['road', 26.4], ['gatePoint', 28.1], ['gatePoint', 28.4], ['end', 30.4], ['end', 33.2], ['drop', 36.6], ['drop', 37]];
  const N2 = { drop: OUTER, road: PATH, gatePoint: GATE, end: END }, exit = { p: new V(), l: new V() };
  function point(itemName, h, o) {
    if (N2[itemName]) { desk(N2[itemName], h.kd, o); return o; }
    innermost(itemName, h.P, h.z, h.kd, o);
    if (h.k <= 0) innermost(itemName, h.P0, h.z0, h.kd, o);
    else if (h.k < 1) {
      innermost(itemName, h.P0, h.z0, h.kd, C2);
      const e = ease(0, 1, h.k);
      const y = Math.sin(e * Math.PI) * 26;
      o.p.lerpVectors(C2.p, o.p, e);
      o.p.y += y;
      o.l.lerpVectors(C2.l, o.l, e);
    }
    if (h.orb || h.orbP) {
      d.subVectors(o.p, o.l).applyAxisAngle(Y, h.orb);
      d.y += h.orbP * d.length();
      o.p.copy(o.l).add(d);
      o.p.y = Math.max(2.4, o.p.y);
    }
    waterDrop.toDesk(o.p, h.yaw); waterDrop.toDesk(o.l, h.yaw); return o;
  }
  const C2 = { p: new V(), l: new V() };
  // h: { P, P0, k, z, z0, kd, yaw, pitch, orb, orbP }
  return (v, h) => {
    let i = 0;
    exit.curtain = 0;
    if (lite) { if (h.k < 1) exit.curtain = 1 - ease(.1, .5, Math.abs(h.k - .5)); h.k = h.k < .5 ? 0 : 1; }
    while (i < NQ.length - 2 && v >= NQ[i + 1][1]) i++;
    const [n0, t0] = NQ[i], [n1, t1] = NQ[i + 1];
    point(n0, h, A);
    point(n1, h, B);
    let w = ease(t0, t1, v);
    if (n0 === 'drop' && n1 === 'ship') { const x = (v - t0) / (t1 - t0); w = 1 - (1 - ease(0, 1, x)) ** 1.35; }
    if (lite && n0 !== n1) {
      const o = (t0 + t1) / 2;
      w = v < o ? 0 : 1;
      exit.curtain = Math.max(exit.curtain, 1 - ease(.08, .5, Math.abs(v - o)));
    }
    interval(A, B, w, exit);
    if (n0 === 'ship' && n1 === 'crane' && h.P.number === '02') exit.p.addScaledVector(Y, 15 / K * Math.sin(w * Math.PI));   // passes over the neighbouring ship
    if (h.P.number === '04' && ((n0 === 'drop' && n1 === 'ship') || n0 === 'departure')) exit.p.addScaledVector(Y, 34 / K * Math.sin(w * Math.PI));   // passes above the cranes of berth 03
    if (h.P.number === '02' && n0 === 'departure') exit.p.addScaledVector(Y, 50 / K * Math.sin(w * Math.PI));
    const tk = (n0 === 'drop' ? 1 - w : 0) + (n1 === 'drop' ? w : 0);
    if (h.pitch && tk > 0) {
      d.subVectors(exit.p, exit.l);
      heading.crossVectors(Y, d).normalize();
      d.applyAxisAngle(heading, -h.pitch * Math.min(1, tk));
      exit.p.copy(exit.l).add(d);
      exit.p.y = Math.max(.35, exit.p.y);
    }
    exit.toDrop = (n0 === 'drop' ? 1 - w : 0) + (n1 === 'drop' ? w : 0); return exit;
  };
}
