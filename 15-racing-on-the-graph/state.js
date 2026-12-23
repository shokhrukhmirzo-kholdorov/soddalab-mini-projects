// State of the visitor: the selected driver, brake pressure, the dragged cursor, the restart. On the way back to the demo everything fades out smoothly.
import { buildControls } from './controls.js';
import { TOTAL, GATE, LOOP, CURSOR } from './camera.js';
import { L, SAMPLE, MEASURE_AT } from './data.js';

const approach = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
export function buildState({ D }) {
  const B = buildControls({ total: TOTAL, gate: GATE, calm: 25 });
  const depths = {}; const depth = (n, p) => depths[n + p.toFixed(2)] ??= D[n].findDepth(p);
  const U = { lead: 'A', yk: 0, bar: null, barH: SAMPLE.A, su: 0, mix: 0, mixM: 0, holdUntil: 0, veil: 0, restarting: null, sCam: 0, S: 0 };
  let v = 0, wasManual = false;
  const next = () => GATE.find((d, i) => (B.waiting ? d.itemName === B.waiting : d.t > v + .001))?.itemName || 'more';
  const step = () => GATE.filter((d) => d.t < v - .001).length;                // number of gates passed
  const clear = () => { U.lead = 'A'; U.queuedLead = null; U.bar = null; U.mix = U.mixM = 0; };
  const passGate = (itemName) => { if (itemName === 'more') { U.mixM = 0; } if (itemName !== 'measure') { U.holdUntil = 0; if (U.mixM && itemName !== 'speed') U.mixM = 0; } return B.resume(itemName); };

  // a quick double press does not open the next stage by accident
  let lastTap = -1e9; const fast = () => { const t = performance.now(), q = t - lastTap < 450; if (!q) lastTap = t; return q; };
  const visitorActions = {
    pickDriver(n) {
      B.touch(); if (fast()) return; if (step() < 1 || v > LOOP) { U.lead = n; passGate('select'); return; }
      if (step() === 1) { if (n !== U.lead) { U.queuedLead = n; B.goTo(.85); } return; }      // the line is gathered up and drawn again from the other lane
      if (n === U.lead) return; if (step() >= 4) { U.mixM = 0; B.goTo(14.9); } else if (step() === 3) passGate('add');
    },
    primary() { if (fast()) { B.touch(); return; } const k = next(); if (k === 'measure') { B.touch(); if (!U.mixM) U.su = U.S; U.mixM = 1; U.target = MEASURE_AT; return; } passGate(k); },
    pressure(p) { B.touch(); if (step() < 3) return; U.bar = p; },
    cursor(s) { B.touch(); U.target = null; if (!U.mixM) U.mixM = 1; U.su = Math.max(0, Math.min(L, s)); if (U.mix < .02) U.mix = .02; U.held = true; },
    cursorEnded() { U.held = false; if (Math.abs(U.su - MEASURE_AT) < 9) { U.su = MEASURE_AT; if (next() === 'measure') { U.holdUntil = 23.4; B.resume('measure'); } } },
    restart() { B.touch(); if (!U.restarting) U.restarting = { u: 0 }; },
  };
  return {
    U, visitorActions, B, next, step,
    update(s) {
      v = B.update(s); const dt = s.live ? B.dt : 0;
      if (!s.live) { clear(); U.yk = 0; U.barH = SAMPLE.A; U.veil = 0; U.S = U.sCam = CURSOR(v > LOOP ? 0 : v); return v; }
      if (U.queuedLead && Math.abs(v - .85) < .06) { U.lead = U.queuedLead; U.queuedLead = null; }
      if (wasManual && !B.manual) U.mixM = 0; wasManual = B.manual;
      // restart: the veil of cloud closes and time returns to the beginning behind it
      if (U.restarting) { U.restarting.u += dt / .55; U.veil = Math.min(1, U.restarting.u); if (U.restarting.u >= 1) { B.film(); B.v = v = LOOP + .02; U.restarting = null; B.update({ ...s }); B.touch(); clear(); U.yk = 0; U.barH = SAMPLE.A; } } else U.veil = Math.max(0, U.veil - dt * 1.4);
      if (v > LOOP - .04 && v < LOOP + .3) { clear(); U.yk = 0; U.barH = SAMPLE[U.lead]; }
      if (!B.manual) { U.bar = null; if (v < .7) U.lead = 'A'; }
      U.yk = Math.max(0, Math.min(1, U.yk + (U.lead === 'B' ? dt : -dt) / 1.3)); if (v < 1 && U.bar === null) U.barH = SAMPLE[U.lead];
      U.barH = approach(U.barH, U.bar ?? SAMPLE[U.lead], dt, 7); if (Math.abs(U.barH - (U.bar ?? SAMPLE[U.lead])) < .03) U.barH = U.bar ?? SAMPLE[U.lead];
      // cursor: moves smoothly between the film path and the place chosen by the visitor
      if (U.target != null) { const f = U.target - U.su; U.su += Math.sign(f) * Math.min(Math.abs(f), dt * Math.max(20, Math.abs(f) * 3.2)); if (Math.abs(U.target - U.su) < .05) { U.su = U.target; U.target = null; visitorActions.cursorEnded(); } }
      if (U.holdUntil && v >= U.holdUntil) { U.holdUntil = 0; U.mixM = 0; }
      U.mix = U.mixM ? approach(U.mix, 1, dt, 16) : approach(U.mix, 0, dt, 3.2); if (U.mix < .001 && !U.mixM) U.mix = 0;
      const sf = v > LOOP ? 0 : CURSOR(v); U.S = sf + (U.su - sf) * U.mix; U.sCam = U.mix > .01 ? approach(U.sCam, U.S, dt, U.held ? 3.2 : 6) : U.S; return v;
    },
    depth,
  };
}
