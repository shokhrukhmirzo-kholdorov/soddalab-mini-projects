// Event time: untouched, the demo loops by itself; once a visitor steps in, every stop waits for an action
export function buildControls({ total, stopping = [], calm = 25 }) {
  let started = false,
    old = 0,
    clock = 0,
    touched = -1e9,
    goal = null,
    fast = 3;
  const B = {
    v: 0,
    dt: 0,
    manual: false,
    waiting: null,
    get goal() {
      return goal;
    },
    touch() {
      touched = clock;
      B.manual = true;
    },
    // a smooth move to any moment, forward or back
    present(t, most = 3.2) {
      B.touch();
      goal = Math.min(total - 0.01, Math.max(0, t));
      fast = Math.max(most, Math.abs(goal - B.v) / 2.6);
    },
    film() {
      B.manual = false;
      goal = null;
      B.waiting = null;
    },
    update(s) {
      clock = s.clock;
      if (!s.live) {
        B.v = s.t;
        B.dt = 0;
        B.manual = false;
        B.waiting = null;
        started = false;
        return B.v;
      }
      if (!started) {
        started = true;
        B.v = s.t;
        old = clock;
      }
      const dt = (B.dt = Math.min(0.06, Math.max(0, clock - old)));
      old = clock;
      B.waiting = null;
      if (goal !== null) {
        const f = goal - B.v,
          a = Math.abs(f);
        B.v += Math.sign(f) * Math.min(a, dt * Math.min(fast, 0.5 + a * 3.2));
        if (Math.abs(goal - B.v) < 1e-3) {
          B.v = goal;
          goal = null;
        }
        return B.v;
      }
      if (B.manual) {
        const d = stopping.find((x) => x.t > B.v - 1e-3);
        if (d) {
          B.v = Math.min(d.t, B.v + dt);
          if (d.t - B.v < 1e-3) B.waiting = d.title;
          return B.v;
        }
      }
      B.v += dt;
      if (B.v >= total) B.v -= total;
      return B.v;
    },
    untouched: () => clock - touched > calm,
  };
  return B;
}
