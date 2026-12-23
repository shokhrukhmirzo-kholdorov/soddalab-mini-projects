// Movement of the three capsules: arrival, waiting orbit, entering the port, circling the station, moving to the archive
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';
import { buildCapsule, RK } from './capsule.js';
import { buildTail, buildDotted } from './trail.js';
import { fitsFilter } from './state.js';
import { T, ARRIVAL, entry, depth, unveiling, proximity, faceOn } from './timeline.js';

export const COLOR = [0xff2434, 0x16cfe6, 0x16cfe6];
const V3 = THREE.Vector3, ALL = [0, 1, 2], G = Math.PI / 180, triple = (a) => ALL.map(() => a),
  receipt = (x) => Math.min(1, Math.max(0, x)), QUEUE = [3, 1, 2];   // order of moving to the archive
// waiting places: wide shot, shot near the port (relative to its mouth: upper, lower)
const WIDE = {
  landscape: [[-4.55, .62, 2.3], [-5.35, 2.15, 1.5], [-5.2, -.85, 2.0]],
  upright: [[-4.15, 1.0, 2.3], [-3.7, 2.75, 1.3], [-4.45, -.75, 2.3]]
};
const NEAR = { landscape: [[-1.95, .82, -1.15], [-1.75, -.62, -.75]], upright: [[-1.62, 1.12, -2.1], [-1.42, -.62, -1.3]] };
// trails around the station: 0 middle (only when all are read together), 1 upper from behind, 2 lower in front
const PATH = [
  (k, o) => {
    const a = lerp(182, -8, k) * G; return o.set(Math.cos(a) * 6.45, .1 + .35 * Math.sin(k * 3.14), Math.sin(a) * 6.45);
  },
  (k, o) => {
    const a = lerp(176, 392, k) * G;
    return o.set(Math.cos(a) * 6.75, 1.35 + .55 * Math.cos(a - .5) + .25 * k, Math.sin(a) * 6.3);
  },
  (k, o) => {
    const a = lerp(168, -28, k) * G;
    return o.set(Math.cos(a) * 6.55, -1.15 - .35 * Math.sin(k * 3.14) + .25 * k, Math.sin(a) * 6.3);
  },
];

export function buildCapsules({ scene, Q, mat }) {
  const K = ALL.map((m) => buildCapsule({ mat, color: COLOR[m] })),
    tail = ALL.map((m) => buildTail({ Q, color: COLOR[m], seed: 11 + m })),
    trails = ALL.map((m) => buildDotted({ f: PATH[m], n: m === 0 ? 110 : 130 }));
  for (const m of ALL) scene.add(K[m].G, tail[m], trails[m]);
  const D = {
    dk: triple(0), trail: triple(0), ax: triple(0), fl: triple(1), isRead: triple(0), shift: ALL.map(() => new V3()), held: null,
    heldPlace: new V3(), watching: 1
  },
    place = ALL.map(() => new V3()), openness = triple(1), shrink = triple(1), entered = triple(0);
  const a = new V3(), b = new V3(), c = new V3(), p1 = new V3(), q0 = new THREE.Quaternion(), side = new V3(),
    e = new THREE.Euler();
  const stepToward = (x, n, q) => (x < n ? Math.min(n, x + q) : Math.max(n, x - q));

  // capsules do not pass through each other: when close they move aside, the one entering the port keeps its path
  function separate() {
    const GAP = RK * 2 + .10;
    for (let t = 0; t < 3; t++) for (const [m, n] of [[0, 1], [0, 2], [1, 2]]) {
      if (D.ax[m] > .7 || D.ax[n] > .7) continue;
      side.subVectors(place[n], place[m]);
      const d = side.length();
      if (d >= GAP) continue;
      side.y += .12 * (n - m);
      side.normalize().multiplyScalar(GAP - d);
      const wm = 1 - ease(.35, .8, entered[m]), wn = 1 - ease(.35, .8, entered[n]), j = Math.max(.001, wm + wn);
      place[m].addScaledVector(side, -wm / j);
      place[n].addScaledVector(side, wn / j);
    }
  }

  function states(v, s, live, dt) {
    const orb = (m) => s.isRead[m] && s.chosen !== m && v > T.markOne - .05;
    if (!live) {   // the pure demo
      const f = ease(8.9, 9.6, v) * (1 - ease(21.2, 21.9, v));
      for (const m of ALL) {
        D.dk[m] = s.chosen === m ? 1 : 0;
        D.trail[m] = orb(m) ? receipt((v - T.markOne) / 4.4) : 0;
        D.ax[m] = m === s.chosen ? ease(28, 28.7, v) : receipt((v - 29.7 - m * .3) / 2);
        D.fl[m] = m ? 1 - f : 1;
        D.isRead[m] = m ? ease(T.markOne, T.markOne + .7, v) : ease(T.openedNow, 17, v);
        D.shift[m].set(0, 0, 0);
      } return;
    }
    const t = 1 - Math.exp(-dt * 7);
    D.watching = v < 3.45 ? 1 : stepToward(D.watching, s.watching ? 1 : 0, dt * 5);   // when the watch is switched off, the capsules fade
    for (const m of ALL) {
      if (v < 3.45) { D.dk[m] = D.trail[m] = D.ax[m] = D.isRead[m] = 0; D.fl[m] = 1; }
      const busy = ALL.some((n) => n !== m && D.dk[n] > .12);
      D.dk[m] = stepToward(D.dk[m], s.chosen === m && !busy && (D.dk[m] > 0 || D.trail[m] < .04) ? 1 : 0, dt / 1.5);
      D.trail[m] = stepToward(D.trail[m], orb(m) ? 1 : 0, orb(m) ? dt / 4.4 : dt / 2.2);
      const inside = m === s.chosen;
      // to the archive in turn: first the circle around the station is finished, and the next one leaves when the one before has reached the capsule
      const queue = inside || (
        D.trail[m] === 1 && ALL.every((n) => QUEUE[n] >= QUEUE[m] || n === s.chosen || !s.archived[n] || D.ax[n] > .66)
      );
      const goAway = s.archived[m] && (D.ax[m] > 0 || (v > (inside ? 28 : [32.4, 29.7, 31.2][m]) && queue));
      D.ax[m] = stepToward(D.ax[m], goAway ? 1 : 0, dt * (v < 28 ? 3 : 1) / (inside ? .7 : 1.7));
      D.fl[m] += ((fitsFilter(s.filterBy, m) ? 1 : 0) - D.fl[m]) * t; D.isRead[m] += ((s.isRead[m] ? 1 : 0) - D.isRead[m]) * t * .6;
      if (D.held === m) D.shift[m].lerp(D.heldPlace, 1 - Math.exp(-dt * 16));
      else D.shift[m].multiplyScalar(Math.exp(-dt * 3.6));
    }
  }

  return {
    K, D, place, openness, RK,
    // which capsule is in the port (with its closeness 0..1)
    atPort() {
      let m = 0;
      for (const n of ALL) if (D.dk[n] > D.dk[m]) m = n;
      const x = D.dk[m];
      return { m, k: x * x * (3 - 2 * x) };
    },
    states,
    update({ v, s, wave, phase, M, portAxis, portQ, upright, archivePod, arkReady, px, cam }) {
      const J = upright ? 'upright' : 'landscape', yq = proximity(v), wide5 = ease(20.8, 23.4, v), goAway = ease(35.7, 37.7, v),
        P = this.atPort(), ignite = yq * P.k, dk1 = D.dk[1], dk2 = D.dk[2];
      for (const m of ALL) {
        // arrival
        const u = receipt((v - (ARRIVAL[m] - 3)) / 3), ut = 1 - (1 - u) ** 3; a.fromArray(WIDE[J][m]);
        const w = m === 0 ? (dk1 + dk2 > .001 ? dk2 / (dk1 + dk2) : 0) : m - 1;
        b.fromArray(NEAR[J][0]).lerp(c.fromArray(NEAR[J][1]), w).add(M);
        a.lerp(b, ignite);
        a.x -= 2.2 * faceOn(v) * P.k;
        a.lerp(PATH[m](0, c), wide5);
        a.y += Math.sin(Math.PI * wide5) * (m === 2 ? 1.35 : .5);
        a.x += .11 * wave(3, m * 2.1);
        a.y += .10 * wave(4, m * 1.7 + 1);
        a.z += .11 * wave(3, m * 2.1 + 1.57);
        const onTrail = ease(0, .22, D.trail[m]), kq = goAway * (1 - onTrail);   // a capsule on a trail does not fly away, it shrinks in place
        a.x -= (1 - ut) * 17 + kq * 19;
        a.y += (1 - ut) * (2.6 - m) + kq * 3;
        a.z -= (1 - ut) * 6 + kq * 7;
        // circling the station and moving to the archive
        const trail = D.trail[m], iu = trail * trail * (3 - 2 * trail); if (trail > 0) a.lerp(PATH[m](iu, c), onTrail);
        const ax = m === s.chosen ? 0 : D.ax[m];
        if (ax > 0) {
          const g = ax * ax * (3 - 2 * ax), h = Math.sin(Math.PI * g);
          a.lerp(archivePod, g);
          a.x *= 1 + .16 * h;
          a.z = a.z * (1 + .16 * h) + .5 * h;
        }
        a.add(D.shift[m]);
        // entering the port: to the front of the mouth, then inside along the axis
        const p = entry(v) * D.dk[m];
        if (p > 0) {
          p1.copy(M).addScaledVector(portAxis, 1.75);
          c.copy(M).addScaledVector(portAxis, depth(v));
          const q = p, r = 1 - q;
          a.multiplyScalar(r * r).addScaledVector(p1, 2 * r * q).addScaledVector(c, q * q);
        }
        place[m].copy(a);
        shrink[m] = D.watching * (1 - onTrail * Math.max(goAway, 1 - ease(6, 10, v)));
        entered[m] = p;
      }
      separate();
      for (const m of ALL) {
        a.copy(place[m]);
        const p = entered[m], trail = D.trail[m], iu = trail * trail * (3 - 2 * trail), u = receipt((v - (ARRIVAL[m] - 3)) / 3),
          ut = 1 - (1 - u) ** 3, k = K[m], g = k.G;
        g.position.copy(a);
        g.scale.setScalar(Math.max(.001, (1 - ease(.72, 1, D.ax[m])) * shrink[m]));
        g.visible = u > 0 && goAway < 1 && D.ax[m] < .995 && shrink[m] > .01;
        e.set(.25 * wave(1, m), .5 * wave(2, m * 2), .12 * wave(3, m));
        g.quaternion.setFromEuler(e);
        g.quaternion.slerp(portQ, ease(.3, .95, p));
        const open = unveiling(v) * ease(.9, 1, D.dk[m]), ray = lerp(.55, 1, D.fl[m]) * lerp(1, 1.12, p);
        k.update(open, ray, D.isRead[m] * (1 - unveiling(v) * D.dk[m]) * .8, phase + m);
        openness[m] = open;
        // tail: long on arrival, calm while waiting, gone in the port
        const du = tail[m].u, L = lerp(lerp(6.5, 3.6, ut), 2.6, ignite);
        du.uH.value.copy(a);
        du.uD.value.set(-1, .13 - .11 * m, -.30).lerp(c.set(-1, .10, -.10), ignite);
        du.uL.value = L * (1 - .55 * wide5) * (1 + 1.2 * goAway);
        du.uT.value = phase + m;
        du.uK.value = 1.25 * lerp(.4, 1, D.fl[m]) * (1 - ease(.12, .6, p)) * (1 - ease(0, .1, trail)) * (1 - ease(.0, .2, D.ax[m])) * lerp(1, .35, D.isRead[m]) * lerp(1, .8, ignite);
        tail[m].visible = g.visible && du.uK.value > .01;
        const iq = trails[m].u;
        iq.uB.value = iu;
        iq.uK.value = ease(0, .05, trail) * (1 - ease(33.2, 35, v)) * (1 - .45 * ease(29.7, 31.5, v));
        iq.uP.value = px;
        iq.uT.value = phase;
        trails[m].visible = iq.uK.value > .01;
      }
    },
  };
}
