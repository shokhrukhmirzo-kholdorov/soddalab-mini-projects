// The way of the star (line of code -> top of the tree -> line of code), and all the sparks that go with it
import * as THREE from 'three';
import { mulberry32, lerp, ease } from './utils.js';
import { TREE } from './island.js';
import { Sparks } from './sparks.js';

export const TIMES = { total: 16.5, wait: 5, press: 7.85, escape: .55, arrive: 3.9, jump: 8.05, burst: 8.8, descend: 12.5, land: 15.35 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), P2 = Math.PI * 2;
const ramp = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)));

export function buildPath(S) {   // S: its place in the line of code
  const U = V(TREE.x, TREE.y + TREE.h + .36, TREE.z), U2 = U.clone().add(V(0, .3, 0));
  const spiral = (h, a, q = 0) => { const y = TREE.y + .55 + h * (TREE.h - .35), r = TREE.r * (1 - h * .93) + .42 + q; return V(TREE.x + Math.sin(a) * r, y, TREE.z + Math.cos(a) * r); };
  const c1 = [S.clone(), S.clone().add(V(-.35, 1.1, .75)), V(-.6, 2.35, 4.7), V(.5, 2.75, 4.1), V(1.2, 1.9, 2.9)]; for (let i = 0; i <= 26; i++) { const h = i / 26; c1.push(spiral(h * .97, .75 + h * P2 * 2.795)); } c1.push(U.clone().add(V(-.12, .12, .1)), U.clone());
  const c2 = [U2.clone(), U2.clone().add(V(.3, .1, 0)), U2.clone().add(V(.56, -.22, .14))]; for (let i = 0; i <= 18; i++) { const h = 1 - i / 18; c2.push(spiral(h * .95 + .02, .9 - (1 - h) * P2 * 1.72, .12)); } c2.push(V(-1.9, 1.35, 2.4), S.clone().add(V(-.75, 1.35, .7)), S.clone().add(V(-.06, .55, .22)), S.clone());
  const e1 = new THREE.CatmullRomCurve3(c1, false, 'centripetal'), e2 = new THREE.CatmullRomCurve3(c2, false, 'centripetal'); e1.arcLengthDivisions = e2.arcLengthDivisions = 700;
  const E1 = (x) => lerp(1 - Math.pow(1 - x, 1.75), x, .35), E2 = (x) => lerp(x * x * (3 - 2 * x), x * x, .35);
  const at = (t, o = V()) => {
    if (t <= TIMES.escape || t >= TIMES.land) return o.copy(S);
    if (t < TIMES.arrive) return e1.getPointAt(E1(ramp(TIMES.escape, TIMES.arrive, t)), o);
    if (t < TIMES.descend) { const k = ramp(TIMES.jump, TIMES.burst, t); o.lerpVectors(U, U2, ease(0, 1, k)); o.y += .75 * Math.sin(Math.PI * k) * (1 - k * .2); return o; }
    return e2.getPointAt(E2(ramp(TIMES.descend, TIMES.land, t)), o);
  };
  // how high the tree is built: it follows the star
  const N = 240, q1 = [], q2 = [], p = V(), j1 = 1.3, TOP = 8.2; let m = -.4;
  for (let i = 0; i <= N; i++) { const t = lerp(j1, TIMES.arrive, i / N); at(t, p); m = Math.max(m, lerp(-.4, Math.min(p.y + .5, 7.2), ease(j1, 2.3, t))); q1.push(m); }
  m = -.4; for (let i = N; i >= 0; i--) { const t = lerp(TIMES.descend, 14.95, i / N); at(t, p); m = Math.max(m, p.y + .25 - (1 - ease(0, .12, 1 - i / N)) * .9); q2[i] = Math.min(m, TOP); }
  const lookup = (a, x) => { const k = Math.min(1, Math.max(0, x)) * N, i = Math.min(N - 1, Math.floor(k)); return lerp(a[i], a[i + 1], k - i); };
  const built = (t) => t < j1 ? -.4 : t < TIMES.arrive ? lookup(q1, (t - j1) / (TIMES.arrive - j1)) : t < 4.6 ? lerp(q1[N], TOP, ease(TIMES.arrive, 4.6, t)) : t < TIMES.descend ? TOP : t < 14.95 ? Math.min(lerp(TOP, q2[0], ease(TIMES.descend, TIMES.descend + .25, t)), lookup(q2, (t - TIMES.descend) / (14.95 - TIMES.descend))) : lerp(q2[N], -.4, ease(14.95, 15.3, t));
  return { at, built, U, U2, S };
}

export function buildSparks({ Q, path, braces, lineY }) {
  const u = new Sparks(TIMES.total), r = mulberry32(77), rn = () => r() * 2 - 1, A = V(), B = V(), H = V(), C = new THREE.Color();
  const gold = (k = 1) => C.setRGB(1.0 * k * 2.2, (.42 + r() * .28) * k * 2.2, (.07 + r() * .14) * k * 2.2), teal = (k = 1) => C.setRGB(.10 * k * 2, (.85 + r() * .3) * k * 2, (.62 + r() * .3) * k * 2);
  const randomDir = () => { do H.set(rn(), rn(), rn()); while (H.lengthSq() > 1 || H.lengthSq() < .02); return H.normalize(); };
  // sparks of the trail
  for (const [a, b, n] of [[TIMES.escape, TIMES.arrive, 1250], [TIMES.descend, TIMES.land, 1000], [TIMES.arrive, TIMES.jump, 220], [TIMES.burst, TIMES.descend, 380]]) for (let i = 0, N = Q.amount(n); i < N; i++) {
    const t = lerp(a, b, (i + r()) / N); path.at(t, A); path.at(t - .03, B); B.sub(A).multiplyScalar(6); randomDir().multiplyScalar(.25 + r() * .75); A.addScaledVector(H, .16); B.add(H); u.add(A, B, t, .5 + r() * r() * 1.7, gold(.6 + r() * .8), .0075 + r() * r() * r() * .017, .025, 2.4, .6);
  }
  // jump, landing, press
  const puff = (j, t, n, v, life, width, weight, up = 0, tint = gold) => { for (let i = 0, N = Q.amount(n); i < N; i++) { randomDir(); H.y += up; B.copy(H).multiplyScalar(v * (.35 + r() * .8)); u.add(j, B, t + r() * .05, life * (.5 + r() * .7), tint(.8 + r()), width * (.6 + r() * .8), .09, 2.4, weight); } };
  puff(path.S, TIMES.escape, 110, 3.2, .9, .018, 3.5, .7); puff(path.S, TIMES.land - .03, 120, 2.8, 1, .018, 3.5, .7); puff(path.U, TIMES.arrive, 70, 1.8, 1, .018, 1); puff(path.U, TIMES.jump, 60, 2, .8, .018, 1);
  puff(path.U2, TIMES.burst, 420, 7.5, 1.9, .028, 1.2); puff(path.U2, TIMES.burst, 160, 4, 1.6, .024, 1, 0, teal);
  // particles that build the tree and take it apart
  const timeAt = (y, a, b, rising) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; (path.built(m) > y) === rising ? b = m : a = m; } return (a + b) / 2; };
  for (let i = 0, N = Q.amount(1500); i < N; i++) {
    const h = 1 - Math.sqrt(r()), y = TREE.y + .3 + h * TREE.h * .95, a = r() * P2, R = TREE.r * (1 - h) * (.45 + r() * .6) + .04, life = .55 + r() * .5, t = timeAt(y, 1.3, 4.3, true);
    const k = 2.4, D = .7 + r() * 1.3, speed = 1 / ((1 - Math.exp(-k * life * .8)) / k); A.set(TREE.x + Math.sin(a) * R, y, TREE.z + Math.cos(a) * R); B.set(Math.sin(a + 1.1) * D, -.35 - r() * .7, Math.cos(a + 1.1) * D); A.add(B); B.multiplyScalar(-speed); u.add(A, B, t - life * .72, life, r() < .82 ? teal(.5 + r() * .8) : gold(.8), .011 + r() * .017, .05, k, 0);
    if (i % 3 < 2) { const t2 = timeAt(y, 12.6, 15.3, false); A.set(TREE.x + Math.sin(a) * R, y, TREE.z + Math.cos(a) * R); B.set(Math.sin(a - .8) * (.4 + r()), .5 + r() * 1.3, Math.cos(a - .8) * (.4 + r())); u.add(A, B, t2 + r() * .1, .7 + r() * .8, r() < .7 ? teal(.5 + r() * .7) : gold(.8), .011 + r() * .017, .05, 1.8, -.4); }
  }
  // the stream under the braces, and the way they dissolve
  for (const G of braces) { const x0 = G.group.position; for (let i = 0, N = Q.amount(230); i < N; i++) { const t = 1.9 + r() * 2.2; A.set(x0.x + rn() * .28, lineY + .1, x0.z + rn() * .3 + .3); B.set(-rn() * .3 - (A.x - x0.x) * .9, 2.2 + r() * 3.6, -.3); u.add(A, B, t, .7 + r() * .9, teal(.6 + r() * .8), .011 + r() * .015, .07, 1.5, 0); }
    for (let i = 0, N = Q.amount(420); i < N; i++) { G.curve.getPoint(r(), A); A.add(x0); randomDir().multiplyScalar(.4 + r() * 1.5); H.y += .8; H.z += .3; u.add(A, H, TIMES.press + .62 + r() * .45, .8 + r() * 1.2, teal(.6 + r() * .8), .012 + r() * .018, .05, 1.7, -.3); } }
  // fireworks
  const PALETTE = [[2.4, 1.15, .28], [.25, 2.1, 1.6], [1.35, .5, 2.6], [2.5, .55, .42], [2.4, 1.5, .5]], FIREWORKS = [[-3.4, 9.0, 9.0, 0], [3.5, 9.9, 9.45, 1], [-.9, 11.3, 9.95, 2], [-4.6, 7.4, 10.35, 1], [4.7, 7.7, 10.6, 0], [1.6, 11.0, 11.1, 3], [-3.3, 10.2, 11.45, 4], [3.6, 9.4, 11.95, 2]], flashes = [];
  FIREWORKS.forEach(([x, y, t, c], q) => { const J = V(x, y, -7 - (q % 3)), k = Q.amount(210), v0 = 4.6 + r() * 1.4; flashes.push([t, C.setRGB(...PALETTE[c]).clone(), J]);
    for (let i = 0; i < 26; i++) { const o = i / 26; A.set(x * (.55 + .45 * o), lerp(-1, y, 1 - (1 - o) ** 2), J.z); B.set(rn() * .3, -.4 + rn() * .2, 0); u.add(A, B, t - .75 + o * .72, .45, gold(.7), .024, .05, 1, .6); }
    for (let i = 0; i < k; i++) { const inner = i % 4 === 0; randomDir().multiplyScalar(v0 * (inner ? .5 : .9 + r() * .16)); C.setRGB(...PALETTE[inner ? (c + 1) % 5 : c]).multiplyScalar(.8 + r() * .7); u.add(J, H, t + r() * .02, 1.25 + r() * .8, C, .030 + r() * .02, .2, 1.65, 1.1); } });
  const mesh = u.build(); return { mesh, update: (s) => u.update(s), flashes };
}
