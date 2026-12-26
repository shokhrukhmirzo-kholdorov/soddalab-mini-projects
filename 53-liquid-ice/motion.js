// How the water moves: ball -> capsules -> ice -> shatter -> ball again. Everything is a pure function of t
import * as THREE from 'three';
import { ease, lerp, keys, mulberry32 } from './utils.js';
import { LAKE_Y } from './lake.js';
import { SPLASHES } from './liquid.js';

export const TIMES = { total: 19, split: 3.1, freeze: 5.1, ready: 6.2, wait: 8.2, release: 10.65, press: 11.05, close: 12.75, shatter: 11.5, back: 16.1 };
export const BALL = new THREE.Vector3(0, .35, 0), RADIUS = 1.72;
export const SPOTS = [[1.55, 1.29, .46], [.35, 1.29, .46], [-.85, .73, .42]];
const spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-5 * t) * Math.cos(t * 9) * (1 - t));   // arrives like a spring

export function moveWater(t0, s, U) {
  const broken = t0 > TIMES.shatter && t0 < TIMES.back + .25, t = broken ? TIMES.shatter : t0;   // after the break the pieces keep showing the ice of that moment
  const breath = Math.sin(s.wave(3)) * .05, q = t < TIMES.back ? 1 : 0, ice = q * ease(TIMES.freeze, TIMES.freeze + 1.3, t);
  if (!q) { // the ball of water grows out of the core of the snowflake
    const u = spring((t - TIMES.back - .25) / 2.2); for (let i = 0; i < 3; i++) { U.uP.value[i].set(0, BALL.y + breath, 0); U.uH.value[i].set(0, 0, 0); }
    U.uR.value.setScalar(Math.max(.02, RADIUS * u)); U.uAmp.value = .06 * ease(0, .3, u) * (1 - ease(TIMES.back + .8, TIMES.total - .3, t)); U.uBlend.value = 0; U.uThin.value = 0;
  } else {
    const w = TIMES.split;
    for (let i = 0; i < 3; i++) { const [y, h, r] = SPOTS[i], d = i === 1 ? .12 : 0, a = ease(w + .12 + d, w + 1.15 + d, t), b = ease(w, w + .9, t), c = ease(w + .05, w + 1.05, t), e = spring((t - w - .35) / 1.9);
      U.uP.value[i].set(0, lerp(BALL.y, y, a) + breath * (1 - .6 * ice), 0); U.uH.value[i].set(h * lerp(b * .75, e, ease(w + .35, w + .85, t)), 0, 0); U.uR.value.setComponent(i, lerp(RADIUS, r, c)); }
    U.uBlend.value = keys(t, [[w, 0], [w + .3, .7], [w + .8, .5], [w + 1.2, .02], [w + 1.3, 0]]); U.uAmp.value = keys(t, [[0, 0], [w, 0], [w + .5, .085], [w + 1.5, .06], [TIMES.freeze + .9, 0]]);
    U.uThin.value = ease(w + .08, w + .9, t) * (1 - ice);
  }
  U.uBall.value = q && t > TIMES.split ? 0 : 1; U.uHeavy.value = q * (1 - ease(TIMES.split + .1, TIMES.split + .75, t));
  U.uRipple.value = .034 * (q ? 1 - ease(TIMES.split - .3, TIMES.split, t) : ease(TIMES.back + .3, TIMES.back + 1.2, t));
  U.uFlat.value = ice; U.uIce.value = ice; U.uRime.value = q * (.55 * ease(TIMES.split + .25, TIMES.split + 1.15, t) + .45 * ease(TIMES.split + 1.1, TIMES.ready + .5, t));
  U.uCobalt.value = q * ease(TIMES.freeze - .3, TIMES.ready, t); U.uCrack.value = q * ease(TIMES.press + .02, TIMES.shatter, t) * (1 - ease(TIMES.shatter + .05, TIMES.shatter + .8, t0));
  // large splashes: they shoot out of the end of a capsule and return along an arc
  const T = U.uT.value, A = U.uA.value; U.uSplash.value = 0;
  for (let i = 0; i < SPLASHES; i++) { const k = i === 8 ? 2 : i % 2, y = k === 1 ? -1 : 1, begin = TIMES.split + .32 + i * .05, u = (t - begin) / 1.95; if (!q || u <= 0 || u >= 1) { T[i].set(0, -50, 0, .01); A[i].w = 0; continue; } U.uSplash.value = 1;
    const p = U.uP.value[k], rk = U.uR.value.getComponent(k), hx = U.uH.value[k].x, g = [.85, .95, .30, .42, 1.32, 1.38, -.12, -.10, .6][i], o = 1 - Math.exp(-u * 4.2), L = o * (.72 + .26 * (i * 2 % 3)), x = hx * (g > 1 ? .75 : 1) + Math.cos(g) * (rk * .8 + L), yy = Math.sin(g) * (rk * .8 + L * 1.1) - u * u * .55;
    T[i].set(y * x, p.y + yy, .08 + .1 * o, (.044 + .016 * (i % 3)) * ease(0, .12, u) * (1 - ease(.82, 1, u)) + .0121);
    A[i].set(y * (hx * (g > 1 ? .75 : 1) + Math.cos(g) * rk * .72), p.y + Math.sin(g) * rk * .72, .04, .052 * (1 - ease(.55, .85, u))); }
  return !broken;
}

// small drops: some always float, others splash when the ball splits and when the ice breaks
export function dropPaths(count, seed = 31) {
  const r = mulberry32(seed), D = [], O = new THREE.Object3D();
  for (let i = 0; i < count; i++) { const y = r() < .5 ? -1 : 1;
    if (i < 14) D.push({ kind: 3, x: y * (.35 + r() * 1.9), z: -1.5 + r() * .7, k: .045 + r() * r() * .10, a: r(), n: 3 + (r() * 2 | 0) });
    else if (i < 50) D.push({ kind: 0, x: y * (1.95 + r() * (i < 34 ? .55 : 2.6)), y: -2.1 + r() * 5.6, z: -1.6 + r() * 2.4, k: .022 + r() ** 2.4 * .15, a: r() * 6.28, n: 1 + (r() * 3 | 0) });
    else if (i >= count - 18) { const an = -.5 + r() * 4.1; D.push({ kind: 4, x: Math.cos(an) * RADIUS * .97, y: BALL.y + Math.sin(an) * RADIUS * .97, z: .1 + r() * .3, vx: Math.cos(an) * (.5 + r() * .8), vy: Math.sin(an) * (.6 + r()) + .9, vz: r() * .5, k: .035 + r() * r() * .085, t0: -.25 + r() * 1.5 }); }
    else { const an = r() * 6.28; D.push({ kind: i % 5 === 0 ? 2 : 1, x: Math.cos(an) * (.9 + r()), y: BALL.y + Math.sin(an) * 1.1, z: (r() - .3) * .9, vx: Math.cos(an) * (1 + r() * 1.7), vy: 1.2 + r() * 2.6 + Math.sin(an), vz: (r() - .35) * 1.1, k: .022 + r() * r() * .075, t0: r() * .8 }); } }
  return (m, t, s) => { D.forEach((d, i) => { let x = d.x, y = d.y, z = d.z, k = d.k, stretch = 1;
    if (d.kind === 3) { const u = (s.f * d.n + d.a) % 1; y = LAKE_Y + u * 4.6; x *= 1 + .25 * u; k *= ease(0, .06, u) * (1 - ease(.7, 1, u)); stretch = 1 + .5 * (1 - ease(.02, .16, u)); }
    else if (d.kind === 0) { y += Math.sin(s.wave(d.n, d.a)) * .16; x += Math.sin(s.wave(d.n + 1, d.a * 2)) * .07; stretch = 1 + .05 * Math.sin(s.wave(7 + d.n * 2, d.a)); }
    else { const u = d.kind === 4 ? (t - d.t0 + TIMES.total) % TIMES.total : t - (d.kind === 1 ? TIMES.split + .3 : TIMES.back + .75) - d.t0; if (u < 0 || u > (d.kind === 4 ? 1.7 : 2.4)) k = 0; else { x += d.vx * u * .7; z += d.vz * u; y += d.vy * u - 2.6 * u * u; k *= ease(0, .15, u); if (d.kind === 4) k *= 1 - ease(1.4, 1.7, u); if (y < LAKE_Y) k = 0; const v = d.vy - 5.2 * u; stretch = 1 + Math.min(.35, Math.abs(v) * .05); } }
    O.position.set(x, y, z); O.scale.set(k / Math.sqrt(stretch), k * stretch, k / Math.sqrt(stretch)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; };
}

// the crystals: each one is born inside a piece of ice and flies with it; the piece shrinks while the crystal grows. The large ones show the village
export function shardPaths(pieces) {
  const r = mulberry32(77), B = [[-1.55, 2.95, .5, .74], [1.62, 2.35, .7, .80], [-1.70, -.50, .9, .70], [1.72, -.62, .5, .72], [.25, 3.45, -.6, .5], [-2.05, 1.05, -.4, .50], [2.1, .75, -.3, .46], [-3.9, 1.9, -.6, 1.0], [4.1, .6, -.4, 1.05], [-4.6, -.8, -1.2, .8], [3.2, 2.7, -1.2, .7], [5.2, 2.3, -1.6, .8], [-5.6, 2.8, -2, .8]], D = [], O = new THREE.Object3D(), core = new THREE.Vector3(0, .5, 0), a = new THREE.Vector3();
  for (let i = 0; i < 64; i++) { const big = i < B.length, y = r() < .5 ? -1 : 1, an = r() * 6.28, b = big ? B[i] : [Math.cos(an) * (1.5 + r() * 3.4), .5 + Math.sin(an) * (1.7 + r() * 1.9), -1.6 + r() * 3, .06 + r() * r() * .17];
    D.push({ big, T: new THREE.Vector3(b[0], b[1], b[2]), k: b[3], S: new THREE.Vector3((b[0] / 5.5 + (r() - .5) * .5) * 1.8, [1.55, .35, -.85][i % 3] + (r() - .5) * .6, .05), rz: big ? y * (.32 + r() * .62) : an, rx: (r() - .5) * (big ? .7 : 2), ry: (r() - .5) * (big ? .8 : 2), a: r() * 6.28, n: 1 + (r() * 2 | 0), t0: r() * .10, q: r() * .5 });
    }
  const K = new Float32Array(D.length * 4); D.forEach((d, i) => K.set([(r() - .5) * .16, (r() - .5) * .10, i % 2, d.big ? 1 : 0], i * 4));
  // every crystal gets the piece closest to its way; pieces left over fly on their own
  const owners = pieces.map(() => null);
  D.forEach((d) => { let best = 1e9, n = 0; pieces.forEach((b, i) => { const q = Math.hypot(b.c.x - d.T.x * .4, b.c.y - .3 - (d.T.y - .5) * .5) - (d.big ? b.area * 3 : 0) + (owners[i] ? 100 : 0); if (q < best) { best = q; n = i; } }); owners[n] ||= d; d.S.set(pieces[n].c.x, pieces[n].c.y, 0); });
  pieces.forEach((b, i) => { owners[i] ||= { big: false, S: b.c, T: new THREE.Vector3(b.c.x * (1.7 + r()), .4 + (b.c.y - .3) * (1.8 + r()), -.8 + r() * 2), rx: 0, ry: 0, rz: 0, a: r() * 6.28, n: 1, t0: r() * .10, q: 0, k: 0 }; });
  const start = new THREE.Quaternion(), shift = new THREE.Matrix4(), one = new THREE.Vector3();
  const fly = (d, i, T, s, z) => { const u = Math.max(0, T - d.t0), e = 1 - Math.exp(-(u - .1 * (1 - Math.exp(-u / .1))) * 2.3);   // breaks away slowly, flies fast, slows down again
    a.lerpVectors(d.S, d.T, e); a.lerp(core, z * z); O.position.copy(a); O.position.y += Math.sin(s.wave(d.n + 1, d.a)) * .07 * e; O.position.x += Math.sin(s.wave(d.n, d.a * 1.7)) * .04 * e;
    O.position.z += Math.sin(Math.min(1, e) * Math.PI) * (d.big ? 1.3 : .7);
    const turn = (b) => O.rotation.set(d.rx + Math.sin(s.wave(d.n, d.a)) * .13 + b * .6, d.ry + Math.sin(s.wave(d.n + 1, d.a)) * .22 + b * (i % 2 ? 1 : -1), d.rz + Math.sin(s.wave(1, d.a)) * .08 + b * .4); turn(5);
    start.copy(O.quaternion).invert(); turn((1 - e) * 5 + z * 3); return u; };
  // pieces of ice: at the moment of the break they are not turned and not moved
  const updatePieces = (t, s) => { const T = t - TIMES.shatter; pieces.forEach(({ m, c }, i) => { const u = fly(owners[i], i, T, s, 0), k = 1 - ease(.35, 1.3, u); m.visible = k > .001; O.quaternion.multiply(start); m.matrix.compose(O.position, O.quaternion, one.setScalar(Math.max(k, .001))).multiply(shift.makeTranslation(-c.x, -c.y, 0)); }); };
  return { count: D.length, K, updatePieces, update(m, t, s) { const T = t - TIMES.shatter; D.forEach((d, i) => { const z = ease(TIMES.back - .1 + d.q, TIMES.back + 1.1 + d.q, t);
    const u = fly(d, i, T, s, z);
    O.scale.setScalar(d.k * ease(.1, .95, u) * (1 - ease(.55, 1, z))); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}
