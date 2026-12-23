// Booking state: the plan of the demo or the choice of the visitor. The scene and the interface only read from here.
import { buildControls } from './controls.js';
import { ease } from '../shared/utils.js';
import { TOTAL, GATE, COUNT, angle } from './measures.js';
import { SAMPLE, chart, nextFree, rival } from './data.js';

const TAU = Math.PI * 2;
export const near = (a, b) => a + Math.round((b - a) / TAU) * TAU;          // the angle equal to a that is closest to b
// a value without jumps: when its key changes, it moves smoothly from the old view to the new one
export function smooth() {
  let keys = null, x = 0, gap = 0, t0 = 0, duration = 1, live = false;
  return {
    get value() { return x; },
    finished: (clock) => clock - t0 >= duration,
    take(s, k, target, proceed = 1) {
      if (!s.live) { live = false; keys = null; return (x = target); }
      if (!live) { live = true; keys = k; gap = 0; x = target; t0 = -1e9; }
      if (k !== keys) { keys = k; gap = x - target; t0 = s.clock; duration = Math.max(.001, typeof proceed === 'function' ? proceed(Math.abs(gap)) : proceed); }
      return (x = target + gap * (1 - ease(0, 1, (s.clock - t0) / duration)));
    },
  };
}

export function buildState() {
  const B = buildControls({ total: TOTAL, gate: GATE, calm: 25 });
  const fresh = (active) => ({ active, j: null, day: null, h: null, red: -1, clash: false, settled: false });
  let st = fresh(false), queue = null, oldV = 0, clock = 0, count = 0;
  const takenHours = [];                                                        // hours another student got first (only while the page is open)
  const H = {
    B, v: 0, choice: st, message: null, drag: null, plan: null, recommendation: -1,
    busy(j, d) { const a = chart(j, d).slice(); for (const o of takenHours) if (o.j === j && o.d === d) a[o.k] = 1; return a; },
    get j() { return H.choice.j ?? 0; }, get d() { return H.choice.day ?? SAMPLE.day; },
    offer() { const t = H.choice; return t.red >= 0 ? nextFree(H.busy(H.j, H.d), t.red) : -1; },
  };
  const demo = (v) => ({
    active: false, j: v >= 2.9 && v < 36 ? SAMPLE.j : null, day: v >= 3.8 && v < 36 ? SAMPLE.day : null,
    h: v >= 8.8 && v < 36 ? (v >= 21 ? SAMPLE.b : SAMPLE.a) : null, red: v >= 15 && v < 36 ? SAMPLE.a : -1, clash: v >= 15, settled: v >= 15,
  });
  const message = (kind, k = null) => { H.message = { kind, k, clock, n: ++count }; };
  // on the first touch the exact state of the demo passes to the visitor
  function touch() {
    if (!st.active) {
      st = { ...demo(B.v), active: true };
      if (st.red >= 0 && !takenHours.some((o) => o.j === st.j && o.d === st.day && o.k === st.red)) takenHours.push({ j: st.j, d: st.day, k: st.red });
      H.choice = st;
    }
    B.touch();
  }
  const wait = (until, work) => { queue = { until, work }; };
  const cancel = () => { queue = null; H.waiting = false; H.plan = null; };
  // accept a new choice: the hour gate closes again, the chosen steps open
  function accept() {
    const r = H.plan; H.plan = null;
    Object.assign(st, { j: r.j, day: r.day, h: r.h, red: -1, clash: false, settled: false });
    B.close('clock'); B.proceed('equipment');
    if (st.day !== null) B.proceed('day');
    if (st.h !== null) B.proceed('clock');
  }
  // if the choice changes after the robot has started, it goes back first; the panel shows the new plan at once
  function change(plan) {
    cancel(); H.message = null; H.plan = plan;
    if (B.v >= 34) B.goTo(TOTAL - .01);                                        // the pass has been taken: a new booking starts with this choice
    else if (B.v > (st.h === null ? 8.92 : 8.87)) { B.goTo(8.85); wait(() => B.v <= 8.87, accept); } else accept();
  }

  H.equipment = (j) => {
    touch(); const c = H.plan ?? st;
    if (B.v >= 34 && !H.plan) return change({ j, day: null, h: null });
    if (c.j === j) return void B.proceed('equipment');
    change({ j, day: c.day, h: null });
  };
  H.day = (d) => {
    touch(); const c = H.plan ?? st;
    if (B.v >= 34 && !H.plan) return change({ j: st.j ?? 0, day: d, h: null });
    if (c.day === d && c.j !== null) { B.proceed('equipment'); B.proceed('day'); return; }
    change({ j: c.j ?? 0, day: d, h: null });
  };
  // choosing an hour slot: both a press and a drop arrive here
  H.clock = (k) => {
    touch(); const c = H.plan ?? st;
    if (c.day === null) return false;
    if (!H.plan && B.v >= 27.9) { if (B.v < 34.3) message('finished'); return false; }
    const b = H.busy(c.j ?? 0, c.day);
    if (b[k]) { H.recommendation = nextFree(b, k); message('busy', k); return false; }
    H.recommendation = -1; H.message = null;
    if (H.plan) { H.plan.h = k; return true; }
    if (st.h === k) { if (queue && !H.waiting) queue = null; return true; }
    if (st.h === null) { cancel(); st.h = k; B.proceed('clock'); return true; }
    if (st.clash) {
      cancel();
      if (B.v < 21.05) { const work = () => { st.h = k; B.proceed('next'); }; if (B.v < 17.7) wait(() => B.v >= 17.7, work); else work(); return true; }
      B.goTo(21.1); wait(() => B.v <= 21.12, () => { st.h = k; });              // a change of mind while placing: the robot lifts the block again
      return true;
    }
    if (!st.settled && B.v >= 13.5) { cancel(); st.h = k; return true; }          // the block is in the gripper: the robot carries it above the new slot
    change({ j: st.j, day: st.day, h: k });
    return true;
  };
  H.warning = (k) => { const n = nextFree(H.busy(H.j, H.d), k); H.recommendation = n; message('busy', k); };
  const confirm = () => {
    st.settled = true; st.clash = rival(H.j, H.d) === st.h && !H.busy(H.j, H.d)[st.h];
    if (st.clash) { takenHours.push({ j: H.j, d: H.d, k: st.h }); st.red = st.h; if (B.manual) B.proceed('confirm'); } else B.jump(22.95);
  };
  H.confirm = () => {
    touch(); if (st.h === null || st.settled || H.waiting || H.plan) return;
    H.waiting = true; wait(() => B.v >= 14.9 && H.inPlace(), () => { H.waiting = false; confirm(); });
  };
  H.next = () => { const n = H.offer(); if (n >= 0) H.clock(n); };
  H.pass = () => { touch(); if (B.v >= 27.4 && !H.plan) B.proceed('pass'); };
  H.fresh = () => { touch(); if (B.v >= 31 && B.v < 34.5) cancel(), B.proceed('fresh'); };
  H.inPlace = () => true;                                                     // filled in by the scene: has the arm stopped above the slot
  H.touch = touch;

  // a choice left alone still comes to its end
  function autoFill(v) {
    if (v >= 2.95 && st.j === null) st.j = 0;
    if (v >= 3.85 && st.day === null) st.day = SAMPLE.day;
    if (v >= 8.85 && st.h === null) { const b = H.busy(H.j, H.d); st.h = b[SAMPLE.a] ? nextFree(b, SAMPLE.a) : SAMPLE.a; }
    if (v >= 14.93 && !st.settled) confirm();
    if (v >= 20.98 && st.clash && st.h === st.red) st.h = H.offer();
  }
  H.update = (s) => {
    clock = s.clock;
    let v = B.update(s);
    if (!s.live) { st = fresh(false); cancel(); takenHours.length = 0; H.message = null; H.choice = demo(v); oldV = v; return (H.v = v); }
    if (v < oldV - 20) { const r = H.plan; cancel(); st = fresh(B.manual); H.message = null; H.recommendation = -1; takenHours.length = 0; if (r && B.manual) { H.plan = r; accept(); } }
    if (queue && queue.until()) { const f = queue.work; queue = null; f(); }
    if (st.active && !B.manual) { autoFill(v); if (queue && v > 15) queue = null; }
    if (H.message && clock - H.message.clock > 7) { H.message = null; }
    H.choice = st.active ? st : demo(B.v); oldV = B.v;
    return (H.v = B.v);
  };
  // number of free hours that day: the hour just taken is subtracted, and after the pass the visitor's own hour too
  H.countFree = (j, d) => { const t = H.choice, a = H.busy(j, d); if (!H.plan && t.red >= 0 && t.j === j && t.day === d) a[t.red] = 1; if (!H.plan && t.settled && t.h !== null && H.v > 25 && t.j === j && t.day === d) a[t.h] = 1; return a.filter((x) => !x).length; };
  // angle of the slot under the arm: from time in the demo, from the choice of the visitor otherwise
  H.slot = (v) => (H.choice.active ? angle(H.choice.h ?? SAMPLE.a) : angle(SAMPLE.a) + (angle(SAMPLE.b) - angle(SAMPLE.a)) * ease(21.05, 22.85, v));
  H.stepOf = (v) => { let i = 0; for (const d of GATE) if (v > d.t + .001) i++; return i; };
  return H;
}
export { COUNT };
