// State of the visitor: which berth, which cargo, the turn, the marked row, what has been shipped. In the demo all of it comes from time.
import { ease, lerp } from '../shared/utils.js';
import { DEFAULT, BASE_COUNT, TOTAL, BERTH, T, YB } from './setting.js';
import { namoyishYaw } from './event.js';

export function buildChoice({ B }) {
  const h = { pr: DEFAULT.berth, yk: DEFAULT.cargo, pr0: DEFAULT.berth, prK: 1, ykK: 1, z0: null, yaw: YB, pitch: 0, orb: 0, orbP: 0, row: -1, tracking: false, touching: [], liveK: [1, 1, 1, 1], roomT: [0, 0], giveWay: [0, 0] };
  const u = { yaw: YB, pitch: 0, fast: 0, w: 0, orb: 0, orbP: 0, row: null },
    shippedIds = new Set();
  let pending = null, oldV = 0, clock = 0, message = () => {};
  const firstWaiting = (i) => { const j = BERTH[i].cargoes.findIndex((y) => !shippedIds.has(y.id)); return j; };
  const swapPr = (i, j) => { if (i !== h.pr) { h.pr0 = h.pr; h.pr = i; h.prK = B.v < 4.3 ? 1 : 0; } h.yk = j; u.row = null; };
  const afterReturn = (work) => { pending = work; B.goTo(T.cargo); };           // first back to the moment of the list, then the new choice
  const H = {
    current: h, u, shippedIds, B, connectMessage(f) { message = f; },
    amount: (v) => BASE_COUNT + (shippedIds.size),
    isShipped: (id) => shippedIds.has(id),
    selectShip(i) {
      B.touch(); const j = firstWaiting(i); if (j < 0) return false; const v = B.v;
      if (v > TOTAL - 1.4) { pending = () => H.selectShip(i); return true; }   // end of the loop: the choice is made at the start
      if (v <= T.ship + .06) { swapPr(i, j); return B.resume('ship'); }
      if (v <= T.cargo + .06) { swapPr(i, j); return true; } if (v < 21.9) { afterReturn(() => { swapPr(i, j); }); return true; } return false;
    },
    selectCargo(j) {
      B.touch();
      const p = BERTH[h.pr], v = B.v;
      if (!p.cargoes[j] || shippedIds.has(p.cargoes[j].id) || v < T.ship || v > 21.9) return false;
      const pickIt = () => { h.yk = j; u.row = null; B.resume('cargo'); };
      if (v <= T.cargo + .06) { pickIt(); return true; } if (j === h.yk) return true; afterReturn(pickIt); return true;
    },
    contents() { B.touch(); return B.v > T.cargo + .1 && B.v <= T.contents + .06 ? B.resume('contents') : false; },
    close() { if (B.v > T.contents && B.v <= T.track + .06) { u.row = null; B.goTo(T.contents); return true; } return false; },
    track() { B.touch(); return B.v > T.contents + .1 && B.v <= T.track + .06 ? B.resume('track') : false; },
    gate() { B.touch(); return B.v > 27 && B.v <= T.gate + .06 ? B.resume('gate') : false; },
    backward() {
      if (B.v > T.cargo + .1 && B.v < 21.9) B.goTo(T.cargo);
      else if (B.v > T.ship && B.v <= T.cargo + .1) B.goTo(0);
      else return false;
      return true;
    },
    next() { if (B.v < T.passed + .3) return false; B.goTo(TOTAL - .01); return true; },
    selectRow(i) { B.touch(); u.row = u.row === i ? -1 : i; },
    drag(dx, dy, dt = .016) {
      B.touch();
      if (H.indoor()) {
        u.orb = Math.max(-.6, Math.min(.6, u.orb - dx * .0042));
        u.orbP = Math.max(-.12, Math.min(.35, u.orbP + dy * .003));
      } else {
        if (u.w < .02) { u.yaw = h.yaw; u.pitch = h.pitch; u.w = 1; } u.yaw += dx * .0075;
        u.pitch = Math.max(-.10, Math.min(.42, u.pitch + dy * .0035));
        u.fast = dx * .0075 / Math.max(dt, .008);
      }
    },
    spinBy(d) {
      B.touch();
      if (H.indoor()) { u.orb = Math.max(-.6, Math.min(.6, u.orb + d * .18)); return; } if (u.w < .02) { u.yaw = h.yaw; u.w = 1; } u.fast = d * 1.9;
    },
    indoor: () => B.v > 6.4 && B.v < 22.5,
    touching(x, y, z) { h.touching.unshift({ x, y, z, t: clock }); h.touching.length = Math.min(3, h.touching.length); },
    update(s, v) {
      clock = s.clock; const dt = B.dt, e = (k) => 1 - Math.exp(-dt * k);
      if (!s.live) {
        Object.assign(h, { pr: DEFAULT.berth, yk: DEFAULT.cargo, prK: 1, ykK: 1, roomT: [0, 0], giveWay: [0, 0], pitch: 0, orb: 0, orbP: 0, yaw: namoyishYaw(v), touching: [] });
        h.liveK = h.liveK.map((_, i) => (i === h.pr ? 1 - ease(4, 7, v) + ease(35.6, TOTAL, v) : 1));
        h.row = v > 18.1 && v < 20.7 ? Math.min(2, Math.floor((v - 18.1) / .867)) : -1; h.tracking = v > T.track && v < 36; return;
      }
      if (v < oldV - 20) {
        if (!B.manual) { shippedIds.clear(); swapPr(DEFAULT.berth, DEFAULT.cargo); h.prK = 1; } else if (firstWaiting(h.pr) >= 0) h.yk = firstWaiting(h.pr);
        u.row = null;
      }   // a new loop
      if (v >= T.passed && oldV < T.passed && v - oldV < 5) {
        const id = BERTH[h.pr].cargoes[h.yk].id;
        if (!shippedIds.has(id)) { shippedIds.add(id); message(id); }
      }
      oldV = v;
      if (pending && v <= T.cargo + .02) { const k = pending; pending = null; k(); } if (!B.manual) pending = null;
      if (!B.manual && v > T.ship && v < T.cargo && shippedIds.has(BERTH[h.pr].cargoes[h.yk].id)) { const j = firstWaiting(h.pr); if (j < 0) shippedIds.clear(); else h.yk = j; }
      h.prK = Math.min(1, h.prK + dt / 1.5);
      u.w += ((B.manual ? u.w > .02 ? 1 : 0 : 0) - u.w) * e(2.2);
      u.yaw += u.fast * dt;
      u.fast *= Math.exp(-dt * 2.6);
      const us = 1 - ease(7.2, 8.6, v) * (1 - ease(34.4, 36.4, v));
      const yq = Math.atan2(Math.sin(u.yaw), Math.cos(u.yaw));
      h.yaw = YB + (lerp(u.w > .02 && B.manual ? YB : namoyishYaw(v), yq, u.w > .02 ? (B.manual ? 1 : u.w) : 0) - YB) * us;
      h.pitch = u.pitch * u.w * us;
      if (v > 21.2 || v < 6 || !B.manual) { u.orb *= Math.exp(-dt * 3); u.orbP *= Math.exp(-dt * 3); } h.orb += (u.orb - h.orb) * e(9);
      h.orbP += (u.orbP - h.orbP) * e(9);
      if (Math.abs(h.orb) < 1e-4) h.orb = 0;
      h.liveK.forEach((x, i) => {
        h.liveK[i] = x + ((i === h.pr && v > 4.1 && v < 35.8 ? 0 : 1) - x) * e(2.4);
      });
      // with berth 02 chosen the crane of 01 makes room, with 04 the ship and cranes of 03 do: the camera passes there
      [1, 3].forEach((pr, i) => {
        h.roomT[i] = Math.min(1, Math.max(0, h.roomT[i] + (h.pr === pr && v > 4.1 && v < 25.4 ? dt : -dt) / 1.7));
        h.giveWay[i] = ease(0, 1, h.roomT[i]);
      });
      h.tracking = v > T.track + .005 && v < 36;
      h.row = v > T.contents + 1 && v < T.track + .3 ? u.row ?? (!B.manual && v > 18.1 && v < 20.7 ? Math.min(BERTH[h.pr].cargoes[h.yk].contents.length - 1, Math.floor((v - 18.1) / .867)) : -1) : -1;
      if (v < T.contents || v > T.track + .3) u.row = null;
    },
  };
  return H;
}
