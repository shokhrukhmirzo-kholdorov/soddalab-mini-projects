// Story time. Untouched, the demo loops by itself; once a visitor steps in, every gate waits for an action.
// gates: [{ t, title, until? }]. With `until` the interval only moves by dragging (it does not run by itself).
const FAST = 9;   // the highest speed of a smooth move: story seconds per second

export function buildControls({ total, gate = [], calm = 25 }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0;
  const compute = (v) => {
    opened = -1;
    gate.forEach((d, i) => { if ((d.until ?? d.t) < v - 1e-3) opened = i; });
  };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null, calm,
    get goal() { return goal ?? B.v; },
    touch() {
      touched = clock;
      if (!B.manual) { B.manual = true; compute(B.v); }
    },
    proceed(title) {   // the action of this step is done
      B.touch();
      const i = gate.findIndex((d) => d.name === title);
      if (i < 0) throw new Error('Gate not found: ' + title);
      if (i !== opened + 1) return false;
      goal = (gate[i].until ?? gate[i].t) + .02;
      return true;
    },
    goTo(t) { B.touch(); goal = Math.min(total - .01, Math.max(0, t)); },
    begin(v) { started = true; old = clock; B.v = v; goal = null; B.manual = true; touched = clock; compute(v); },
    film() { B.manual = false; goal = null; B.waiting = null; },
    update(s) {
      clock = s.clock;
      if (!s.live) {
        B.v = s.t; B.dt = 0; B.manual = false; B.waiting = null; started = false;
        return B.v;
      }
      if (!started) { started = true; B.v = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old));
      old = clock; B.waiting = null;
      if (B.manual && clock - touched > B.calm) B.film();
      const d0 = gate[opened + 1];
      if (goal !== null) {
        const f = goal - B.v, m = Math.abs(f), q = Math.min(m, dt * FAST, Math.max(dt * 1.5, m * (1 - Math.exp(-dt * 4.5))));
        B.v += Math.sign(f) * q;
        if (Math.abs(goal - B.v) < 1e-3) { B.v = goal; goal = null; compute(B.v); }
        if (d0?.until && B.v >= d0.t - .05 && B.v < d0.until) B.waiting = d0.name;
        return B.v;
      }
      let y = B.v + dt;
      if (B.manual && d0 && y >= d0.t) {
        y = Math.max(B.v, d0.t); B.waiting = d0.name;
      }
      if (y >= total) { y -= total; opened = -1; }
      B.v = y;
      return y;
    },
  };
  return B;
}
