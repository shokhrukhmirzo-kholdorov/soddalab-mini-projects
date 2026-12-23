// Motion: paths of the headphones, wire, scooter, gift and coin (all pure functions of the progress values)
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { COURIER, WIRE_LENGTH } from './road.js';
import { BASKET, BOX, STAND, CABINET, SHO } from './city.js';
import { lockerPlace, KH } from './lockers.js';
import { HOUSE, DOCK } from './house.js';

const v = (...a) => new THREE.Vector3(...a), W = v(), a1 = v(), a2 = v(), dir = v(), X = v(1, 0, 0), Yo = v(0, 1, 0), Zo = v(0, 0, 1);
const q1 = new THREE.Quaternion(), PI = Math.PI, arc = (k) => Math.sin(k * PI);

// ---------- headphones: basket -> slab -> box ----------
const inBasket = v(BASKET[0], 1.70, BASKET[2]), air = v(BASKET[0], 2.42, BASKET[2]), platform = v(STAND[0], STAND[1] + 1.045, STAND[2]), top = v(BOX[0], 2.95, BOX[2]), inside = v(BOX[0], .57, BOX[2] + .01);
export function moveHeadphones(g, y, wave) {
  let turn = .62, lean = 0, lying = 0; const s = wave(3);
  if (y <= 1) { const k = ease(0, 1, y); g.position.lerpVectors(inBasket, air, k); g.position.y += wave(9) * .045 * k; turn += s * .14 * k; }
  else if (y <= 2) { const k = ease(1, 2, y); g.position.lerpVectors(air, platform, k); g.position.y += arc(k) * 1.5 + wave(9) * .045 * (1 - k); turn += arc(k) * .5 + s * .14 * (1 - k); lean = -arc(k) * .16; }
  else if (y <= 3) { const k = ease(2.12, 3, y); g.position.lerpVectors(platform, top, k); g.position.y += arc(k) * 2.2 + wave(9) * .05 * k; turn += -arc(k) * .6 + s * .12 * k; lean = -arc(k) * .18; }
  else { const k = ease(3, 3.5, y), d = ease(3.35, 4, y); g.position.lerpVectors(top, inside, d); g.position.y += .35 * arc(k) + wave(9) * .05 * (1 - k); turn = (turn + s * .12) * (1 - k) + .5 * k; lying = k; }
  g.quaternion.setFromAxisAngle(Yo, turn).multiply(q1.setFromAxisAngle(X, -PI / 2 * lying)).multiply(q1.setFromAxisAngle(Zo, lean)); g.visible = y < 4.42;
}

// ---------- wire: hangs beside the basket; once the headphones land it matches the start of the road exactly ----------
const GROUND = [null, [-9.02, 1.42, -2.92], [-8.62, .75, -2.45], [-8.45, .07, -2.35], [-7.75, .06, -2.75], [-7.1, .06, -3.9], [-6.55, .0, -5.6], [-5.9, -.25, -7.6]];
const hanging = Array.from({ length: 9 }, () => v()), HANGING = new THREE.CatmullRomCurve3(hanging, false, 'centripetal'), VACANT = hanging.map((_, i) => COURIER.getPointAt(WIRE_LENGTH / COURIER.getLength() * i / 8));
export function moveWire(wire, detail, y, place, side) {   // place, side: the end of the wire and its direction
  const q = ease(1.05, 1.96, y), open = lerp(.34, 1, ease(.1, 1, y));
  hanging[0].copy(detail); hanging[1].set(detail.x + .12, detail.y - .20, detail.z + .42); for (let i = 1; i < 8; i++) hanging[i + 1].set(...GROUND[i]);
  hanging.forEach((o, i) => { if (i) o.lerp(VACANT[i], q); }); hanging[0].lerp(VACANT[0], ease(1.9, 1.97, y)); HANGING.updateArcLengths();
  wire.update((u, o) => HANGING.getPointAt(u * open, o)); HANGING.getPointAt(open, place); HANGING.getTangentAt(open, side);
}

// ---------- scooter: leaves its stand, drives along the road and stops at the house ----------
export function moveScooter(sk, k, reversed) {
  const u = lerp(.275, .915, ease(0, 1, k) * .35 + k * .65), t = COURIER.getTangentAt(u, dir), q = ease(0, .13, k), side = .16 * (1 - ease(.86, 1, k)); COURIER.getPointAt(u, W);
  a1.set(DOCK[0] - .1, DOCK[1], DOCK[2] + .05); a2.set(W.x - t.z * side, W.y + .005, W.z + t.x * side); sk.G.position.lerpVectors(a1, a2, q);
  sk.G.rotation.y = lerp(1.9, Math.atan2(-t.z, t.x), q) + reversed * PI; sk.move(k * 26);
}

// ---------- gift: gets wrapped, then flies to the locker or to the door ----------
export function moveGift(G, y, homeward, locker) {
  const g = G.G, k = Math.min(1, Math.max(0, y - 5)); G.update(Math.min(1, Math.max(0, y - 4))); g.position.set(...BOX); g.scale.setScalar(1); g.rotation.set(0, .5, 0); if (!k) return;
  if (homeward) a2.set(HOUSE[0] + .05, HOUSE[1] + .10, HOUSE[2] + .60); else { const [x, yy] = lockerPlace(locker); a2.set(CABINET[0] + (x + .02) * SHO, CABINET[1] + (yy - KH / 2 + .075) * SHO, CABINET[2] - .56 * SHO); }
  a1.copy(a2); a1.y += .10; a1.z += 1.9; const f = ease(0, .74, k), o = ease(.68, 1, k);
  g.position.lerp(a1, f); g.position.y += arc(f) * (homeward ? 2.4 : 3.1); g.position.lerp(a2, o); g.scale.setScalar(lerp(1, homeward ? .44 : .43 * SHO, ease(.05, .6, k))); g.rotation.y = .5 * (1 - f) + arc(f) * 1.2;
}

// ---------- coin: lies on the slab, rises into the air or drops into the box, ends up on the floor ----------
const LYING = v(BOX[0] + 1.95, .37, BOX[2] + 1.15), AIR = v(BOX[0] + 1.62, 3.35, BOX[2] - .1), INSIDE = v(BOX[0] + .60, 1.10, BOX[2] + .38), Tk = v();
export function moveCoin(t, p, homeward, locker, wave) {
  const n = ease(0, 1, p.tn), m = ease(0, 1, p.tm), enter = ease(.25, .8, p.tn); W.lerpVectors(LYING, AIR, n); W.y += arc(n) * .5 + wave(7) * .05 * n;
  Tk.lerpVectors(LYING, INSIDE, enter); Tk.y += arc(p.tn) * 3.2; W.lerp(Tk, m); W.y += arc(m) * 1.6 * n;
  let ay = -.55 + n * ((1 - m) * (6.4 + wave(5) * .35) + m * 9), ax = -.34 + n * ((1 - m) * .30 + m * 1.7 * enter), az = .12 + n * .3; const f = ease(0, 1, p.tf) * (1 - m);
  if (f > 0) {
    const [kx, ky] = lockerPlace(locker);
    if (homeward) a2.set(HOUSE[0] - .70, HOUSE[1] + .17, HOUSE[2] + 1.16);
    else if (ky < 1) a2.set(CABINET[0] + (Math.max(-.35, kx) * .9 - 1.95) * SHO, CABINET[1] + .178 * SHO, CABINET[2] + 1.35 * SHO);
    else a2.set(CABINET[0] + (kx - 1.32) * SHO, CABINET[1] + (ky - .42 + wave(7) * .04) * SHO, CABINET[2] + SHO);   // at the upper lockers the floor is out of view: the coin floats beside the door
    W.lerp(a2, f); W.y += arc(f) * 2.6; ay = lerp(ay, 18.35, f); ax = lerp(ax, -.34, f); az = lerp(az, .3, f); }
  t.position.copy(W); t.rotation.set(ax, ay, az, 'YXZ'); t.scale.setScalar(lerp(1.18, homeward ? .54 : .54 * SHO, f)); t.visible = !(m > .99 && p.road > 4.45);
}
// trails of light behind the coin
export function moveIz(trail, material, p, t) {
  const n = ease(0, 1, p.tn), k = (arc(p.tn) * .6 + n * .4 * (1 - ease(4.5, 5, p.road))) * (1 - p.tm) * (1 - ease(0, .1, p.tf)); material.opacity = k;
  trail.forEach((o, i) => { o.visible = k > .01; if (o.visible) o.update((u, q) => q.set(lerp(BOX[0] + .35 + i * .12, t.x - .1, u), lerp(2.1 + i * .34, t.y - .12 + i * .1, u) + arc(u) * (.10 + i * .14) * (i === 1 ? -1 : 1), lerp(BOX[2] + .3, t.z, u))); });
}
