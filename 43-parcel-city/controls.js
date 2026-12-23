// Event time: untouched, the demo loops by itself; once a visitor steps in, every gate waits for an action.
// gates: [{ t, title }] in rising order. In manual mode time stops at a gate; proceed(title) opens it.
const MOST_FAST = 11;   // moving from one moment to another: at most this many event seconds per second

export function buildControls({ total, gates = [], calm = 25, mostFast = MOST_FAST }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0;

  const compute = (v) => {
    opened = -1;
    gates.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; });
  };

  const B = {
    v: 0, dt: 0, manual: false, waiting: null,

    // on any action of the visitor
    touch() {
      touched = clock;
      if (!B.manual) { B.manual = true; compute(B.v); }
    },
    // the action of this phase is done
    proceed(title) {
      B.touch();
      const i = gates.findIndex((d) => d.heading === title);
      if (i < 0) throw new Error('Gate not found: ' + title);
      if (i < opened || i > opened + 1) return false;
      if (B.v < gates[i].t - .05) goal = gates[i].t;
      opened = i;
      return true;
    },
    // a smooth move to any moment (forward or back)
    present(t) { B.touch(); goal = Math.min(total - .01, Math.max(0, t)); },
    isMoving: () => goal !== null,
    film() { B.manual = false; goal = null; B.waiting = null; },

    // every frame, at the start of update(s)
    update(s) {
      clock = s.clock;
      if (!s.live) { B.v = s.t; B.dt = 0; B.manual = false; B.waiting = null; started = false; return B.v; }
      if (!started) { started = true; B.v = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old));
      old = clock; B.waiting = null;
      if (B.manual && clock - touched > calm) B.film();
      if (goal !== null) {
        const f = goal - B.v, fast = Math.max(dt * 1.5, Math.abs(f) * (1 - Math.exp(-dt * 5)));
        B.v += Math.sign(f) * Math.min(Math.abs(f), fast, dt * mostFast);
        if (Math.abs(goal - B.v) < 1e-3) {
          B.v = goal; goal = null;
          const o = opened; compute(B.v);
          if (o > opened && gates[o].t <= B.v + .06) opened = o;
        }
        return B.v;
      }
      let y = B.v + dt;
      const d = gates[opened + 1];
      if (B.manual && d && y >= d.t) { y = Math.max(B.v, d.t); B.waiting = d.heading; }
      if (y >= total) { y -= total; opened = -1; }
      B.v = y;
      return y;
    },
  };
  return B;
}
