// Demo: the full frame state from v (seconds). Nothing accumulates, any v always gives the same frame
import * as THREE from 'three';
import { ease, keys } from '../shared/utils.js';
import { Model, START, indexOf } from './model.js';
import { boxInCell, cellFront } from './warehouse.js';
import { facingPoint, boxAppearance, assemblingCamera, descent, returning, SCREEN } from './shots.js';

export const TOTAL = 38, C02 = indexOf('C-02'), C04 = indexOf('C-04');
export const VQ = { grab: 4.4, trial: 11.3, turn: 16.2, turnT: 18.8, lay: 19.7, landed: 22.6, assemble: 28.1, cube: 31.0, card: 31.7, undone: 33.7, returned: 35.2, open: 35.1, openT: 37.7 };
const V = THREE.Vector3, E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
export const freshH = () => ({ M: null, th: 0, f: 0, cube: { turn: -.62, bend: -.30 }, p: new V(), q: new THREE.Quaternion(), sk: new V(1, 1, 1), cam: new V(), target: new V(), red: { i: -1, k: 0 }, green: { i: -1, k: 0 }, yellow: { i: -1, k: 0 }, old: { i: -1, k: 0 }, fresh: { i: -1, k: 0 }, waves: null, dust: null, trail: null, arc: { cameFrom: START, goesTo: C04, k: 0, u: 0 }, card: false, cursor: null, chip: null, message: null });
// ---- the path of the box through the air ----
const PATH = [[4.4, null], [6.4, [1.35, 1.42, 1.15]], [8.7, [.95, 1.5, 1.0]], [11.3, [-1.95, 1.5, .5]], [12.5, [-.30, 1.62, .15]], [14.8, [-.15, 1.35, .2]], [16.6, [.05, .25, .2]], [19.7, [.15, .55, .0]]].map(([t, p]) => [t, p && new V(...p)]);
const TURN = [[4.4, E(0, -Math.PI / 2, 0)], [6.4, E(.16, -.72, .10)], [8.7, E(.10, -.55, .06)], [11.3, E(.04, .55, -.06)], [12.4, E(.30, .95, .62)], [14.8, E(.12, .75, .16)], [16.6, E(.10, .6, -.05)], [19.7, E(.20, .55, .06)]];
const ap = new V(), bp = new V(), cp = new V(), aq = new THREE.Quaternion(), bq = new THREE.Quaternion(), KU0 = { turn: 0, bend: 0 };
const floating = (p, q, v, k) => { p.y += k * .05 * Math.sin(v * 1.9); p.x += k * .025 * Math.sin(v * 1.3 + 1); q.multiply(aq.setFromEuler(new THREE.Euler(k * .05 * Math.sin(v * 1.4), k * .06 * Math.sin(v * 1.1 + 2), k * .04 * Math.sin(v * 1.7 + 1)))); };
function inAir(v, p, q) {
  let i = 1; while (i < PATH.length - 1 && v > PATH[i][0]) i++; const [t0, A] = PATH[i - 1], [t1, B] = PATH[i];
  if (i === 1) { boxInCell(START, false, 0, 0, KU0, ap, bq); cellFront(START, .75, 0, 0, KU0, cp); const u = (v - t0) / (t1 - t0), e = ease(0, 1, u); cp.y = ap.y + .16; p.copy(ap).multiplyScalar((1 - e) ** 2).addScaledVector(cp, 2 * e * (1 - e)).addScaledVector(B, e * e); q.slerpQuaternions(bq, TURN[1][1], ease(.25, 1, u)); }
  else { const u = (v - t0) / (t1 - t0), e = i === 4 ? 1 - (1 - u) ** 3 : i === 3 ? u * u * (1.6 - .6 * u) : ease(0, 1, u); p.lerpVectors(A, B, e); if (i === 3) p.z += .5 * Math.sin(Math.PI * e); q.slerpQuaternions(TURN[i - 1][1], TURN[i][1], e); }
  floating(p, q, v, ease(5.2, 6.4, v) * (1 - ease(10.4, 11.2, v) * (1 - ease(12, 13, v))));
}
const M0 = new Model();
function model(v) {
  const m = M0.duplicate(); if (v < VQ.grab) return m; m.grab(); if (v >= VQ.turn) m.turn(1);
  if (v >= VQ.landed) m.arrange(C04, 74); if (v >= VQ.undone) m.undo(); if (v >= VQ.open) m.k = 0; return m;
}
const l1 = new V(), p1 = new V(), p2 = new V(), l2 = new V();
function cam(v, H) {
  const K = [[0, 'q'], [3.4, 'q'], [6.0, 'u'], [8.6, 'u'], [11.0, 'c'], [14.6, 'c'], [17.4, 't'], [20.2, 't'], [22.4, 'y'], [24.6, 'y'], [27.4, 'z'], [TOTAL, 'z']], upright = SCREEN.upright;
  const take = (n, p, l) => {
    if (n === 'q') { boxAppearance(START, 0, p, l); const s = Math.sin(v / TOTAL * Math.PI * 2); p.z -= .5 * s; p.x += .22 * s; }
    else if (n === 'u') { p.set(...(upright ? [-1.75, 1.42, 4.6] : [-1.25, 1.45, 3.85])); l.set(...(upright ? [1.55, 1.3, .3] : [1.5, 1.32, -.2])); p.x += (v - 6) * .05; }
    else if (n === 'c') { p.set(...(upright ? [1.15, 1.4, 5.0] : [.35, 1.42, 3.05])); l.set(...(upright ? [-1.12, 1.35, .1] : [-1.75, 1.36, -.25])); p.z += (v - 11) * .04; }
    else if (n === 't') { if (upright) { p.set(-.35, -1.75, 4.1); l.set(.95, 1.45, -.8); } else facingPoint('top', p, l); p.x += (v - 17) * .06; }
    else { boxAppearance(C04, -Math.PI / 2, p, l, n === 'y' ? 1 : 0); if (n === 'y') p.z -= (v - 22) * .05; else if (upright) { l.y -= .7; } else { p.z += .3; l.y -= .35; l.x -= .4; } }
  };
  let i = 1; while (i < K.length - 1 && v > K[i][0]) i++; take(K[i - 1][1], p1, l1); take(K[i][1], p2, l2); const e = ease(K[i - 1][0], K[i][0], v); H.cam.lerpVectors(p1, p2, e); H.target.lerpVectors(l1, l2, e);
  if (v > VQ.open - .01) { boxAppearance(START, 0, H.cam, H.target); const s = Math.sin(v / TOTAL * Math.PI * 2); H.cam.z -= .5 * s; H.cam.x += .22 * s; }
  assemblingCamera(H.f, H.cam, H.target);
}
const impulse = (v, t, a, b, c) => ease(t, t + a, v) * (1 - ease(t + b, t + b + c, v));
export function film(v, H) {
  const Q = VQ, M = H.M = model(v);
  H.th = v >= Q.open ? 0 : -Math.PI / 2 * keys(v, [[Q.turn, 0], [Q.turnT - .35, 1.03], [Q.turnT, 1]]);
  H.f = ease(Q.assemble, Q.cube, v) * (1 - ease(Q.open, Q.openT, v)); H.cube.turn = keys(v, [[28, -.95], [31.4, -.58], [33.6, -.70], [35.4, -.98], [38, -.95]]); H.cube.bend = -.30;
  H.trail = null; H.phase = 'cell'; H.u = 0;
  if (v < Q.grab) boxInCell(START, false, H.th, H.f, H.cube, H.p, H.q, H.sk);
  else if (v < Q.lay) { H.phase = 'air'; H.sk.setScalar(1); inAir(v, H.p, H.q); }
  else if (v < Q.landed) { inAir(Q.lay, bp, bq); H.phase = 'fall'; H.u = (v - Q.lay) / (Q.landed - Q.lay); const k = descent(H.p, H.q, bp, bq.clone(), C04, H.u, H.th, 0, H.cube); H.sk.setScalar(1); H.trail = { k, flank: cellFront(C04, 0, H.th, 0, H.cube, cp, new V()) && new V(0, 1, 0) }; }
  else if (v < Q.undone) boxInCell(C04, true, H.th, H.f, H.cube, H.p, H.q, H.sk);
  else if (v < Q.returned) { H.phase = 'goBack'; H.u = (v - Q.undone) / (Q.returned - Q.undone); boxInCell(C04, true, H.th, H.f, H.cube, bp, bq, cp); returning(H.p, H.q, H.sk, bp, bq.clone(), cp, C04, START, false, H.u, H.th, H.f, H.cube); }
  else boxInCell(START, false, H.th, H.f, H.cube, H.p, H.q, H.sk);
  H.old.i = START; H.old.k = ease(Q.grab + .5, Q.grab + 1.4, v) * (1 - ease(Q.undone + .3, Q.undone + 1, v)) * (v > 23.4 && v < Q.cube ? 0 : 1);
  H.red.i = C02; H.red.k = impulse(v, Q.trial - .55, .5, 3.4, .8); H.waves = v > Q.trial && v < Q.trial + 2.2 ? { i: C02, age: v - Q.trial } : null;
  H.green.i = C04; H.green.k = impulse(v, 18.4, .8, 7.6, 1.2); H.yellow.i = -1; H.fresh.i = C04; H.fresh.k = impulse(v, Q.card, .4, 1.7, .3);
  H.dust = v > Q.grab && v < Q.grab + 2.6 ? { p: cellFront(START, -.05, 0, 0, H.cube, new V(), l1), n: l1.clone(), age: v - Q.grab, g: -1 } : v > Q.trial && v < Q.trial + 2.6 ? { p: cellFront(C02, .55, 0, 0, H.cube, new V(), l1), n: l1.clone(), age: v - Q.trial, g: -1 } : null;
  H.arc.cameFrom = START; H.arc.goesTo = C04; H.arc.k = H.fresh.k; H.arc.u = ease(Q.card + .2, Q.card + 1.2, v); H.card = v > Q.card && v < Q.undone;
  cam(v, H);
  // pointer and tags
  H.cursor = v > 2.9 && v < 4.4 ? { p: H.p, k: ease(2.9, 3.5, v), press: 0 } : v >= 4.4 && v < Q.lay + .5 ? { p: H.p, k: 1 - ease(Q.lay, Q.lay + .4, v), press: v < Q.lay ? 1 : 0 } : v > Q.cube - .1 && v < Q.card + .7 ? { p: H.p, k: ease(Q.cube - .1, Q.cube + .3, v) * (1 - ease(Q.card + .3, Q.card + .7, v)), press: Math.abs(v - Q.card) < .16 ? 1 : 0 } : null;
  H.chip = v > .4 && v < 3.9 ? { i: START, kind: 'yellow' } : v > Q.trial - .6 && v < 14.4 ? { i: C02, kind: 'taken' } : v > 18.6 && v < Q.landed ? { i: C04, kind: v < Q.lay ? 'ok' : 'fall' } : v >= 24.4 && v < Q.assemble ? { i: C04, kind: 'fresh' } : null;
  H.mark = H.card;
  H.message = v < Q.grab ? 'grabIt' : v < Q.trial ? 'tryIt' : v < Q.turn ? 'taken' : v < Q.turnT ? 'turningNow' : v < Q.landed ? 'letGo' : v < Q.assemble ? 'placed' : v < Q.card ? 'assembled' : v < Q.undone ? 'history' : 'undone';
  return H;
}
