// One state for everything: event time, showing and chosen seats. The 3D hall and the HTML seating plan both read from here.
import { buildControls } from './controls.js';
import { findShowing, isTaken, bestPair, seatName, TOTAL_SEAT, MANY } from './data.js';

export const TOTAL = 38;
export const D = { showing: 1.4, pair: 10.2, takeSeats: 15, confirm: 20.6, fresh: 33.6 };
export const DEMO = '19:30', CLEAN = 36.4;   // CLEAN: from this moment on, a new booking
export const B = buildControls({ total: TOTAL, gate: Object.entries(D).map(([name, t]) => ({ t, name })) });

export const H = { showing: null, chosen: [], message: null, messageT: -99, plan: false, clock: 0, inherited: false, queue: null, gold: new Float32Array(TOTAL_SEAT), taken: new Float32Array(TOTAL_SEAT) };
const say = (x) => { H.message = x; H.messageT = H.clock; };
const NS = findShowing(DEMO), NJ = bestPair(NS);
const demo = (v) => ({ showing: v >= D.showing && v < CLEAN ? NS : null, chosen: v >= D.pair + .05 && v < CLEAN ? NJ : [] });

export const action = {
  openShowing(id) {
    B.touch(); H.inherited = true; if (B.v > CLEAN) { H.queue = id; B.goTo(TOTAL - .02); return; }   // pressed at the end of the loop: it opens after passing the start
    const s = findShowing(id); if (s !== H.showing) H.chosen = []; H.showing = s; B.proceed('showing');
  },
  toggle(i) {
    B.touch(); H.inherited = true; if (!H.showing || B.v >= D.takeSeats + .1) return false;
    if (isTaken(H.showing, i)) { say({ variety: 'taken', i }); return false; }
    if (H.chosen.includes(i)) H.chosen = H.chosen.filter((x) => x !== i);
    else if (H.chosen.length >= MANY) { say({ variety: 'many' }); return false; }
    else H.chosen = [...H.chosen, i].sort((a, b) => a - b);
    H.message = null; if (H.chosen.length) B.proceed('pair'); return true;
  },
  closed() { B.touch(); H.inherited = true; say({ variety: 'closed' }); },
  pair() {
    B.touch(); H.inherited = true; if (!H.showing || B.v >= D.takeSeats + .1) return false; const j = bestPair(H.showing);
    if (!j) { say({ variety: 'absent' }); return false; }
    H.chosen = j; say({ variety: 'found', j: j.map(seatName) }); B.proceed('pair'); return true;
  },
  clean() { B.touch(); H.inherited = true; if (B.v < D.takeSeats + .1) { H.chosen = []; H.message = null; if (B.v > D.pair) B.goTo(D.pair - .1); } },      // the whole hall is visible again
  plan(k) { B.touch(); H.inherited = true; H.plan = k; },
  toShowings() { B.goTo(.9); H.inherited = true; H.message = null; },
  takeSeats() { B.touch(); H.inherited = true; if (!H.showing || !H.chosen.length || B.v < 4 || B.v > D.takeSeats + .1) return false; H.message = null; B.proceed('pair'); return B.proceed('takeSeats'); },
  change() { B.goTo(13.2); H.inherited = true; },
  confirm() { B.touch(); H.inherited = true; return B.proceed('confirm'); },
  fresh() { B.touch(); H.inherited = true; return B.proceed('fresh'); },
};

export function updateState(s) {
  const v = B.update(s), live = s.live; H.clock = s.clock;
  if (!live) { H.inherited = false; H.message = H.queue = null; }
  if (H.queue && v < D.showing + .05) { const id = H.queue; H.queue = null; H.showing = null; H.chosen = []; action.openShowing(id); }
  if (H.inherited && B.manual) { if (v > CLEAN) { H.chosen = []; H.showing = null; } }
  else if (H.inherited && v > D.takeSeats && v < CLEAN && H.showing && H.chosen.length) { /* the viewer's choice is kept until this loop ends */ }
  else { const n = demo(v); H.inherited = false; H.showing = n.showing; H.chosen = n.chosen; }
  if (!B.manual || v < D.showing + .1 || v > D.takeSeats + .6) H.plan = false;
  if (H.message && H.clock - H.messageT > 4.5) H.message = null;
  // gold and taken levels: from v in the demo, smoothed on the live page
  const e = 1 - Math.exp(-B.dt * 7), nq = Math.min(1, Math.max(0, (v - D.pair - .05) / .7));
  for (let i = 0; i < TOTAL_SEAT; i++) {
    const o = H.chosen.includes(i) ? 1 : 0, b = isTaken(H.showing, i) ? 1 : 0;
    if (live) { H.gold[i] += (o - H.gold[i]) * e; H.taken[i] += (b - H.taken[i]) * e; } else { H.gold[i] = o * nq * nq * (3 - 2 * nq); H.taken[i] = b; }
  }
  return v;
}
