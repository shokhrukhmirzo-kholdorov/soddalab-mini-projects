// Story time: untouched, the demo loops by itself; once a visitor steps in, every gate waits for an action.
// gates: [{ t, title }] in ascending order. In manual mode time stops at a gate, proceed(title) opens it.
export function buildControls({ total, gate = [], calm = 25, fastest = 5 }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0;
  const compute = (v) => {
    opened = -1;
    gate.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; });
  };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null,
    // on any action of the visitor
    touch() {
      touched = clock;
      if (!B.manual) { B.manual = true; compute(B.v); }
    },
    // the action of this step is done
    proceed(title) {
      B.touch();
      const i = gate.findIndex((d) => d.title === title);
      if (i < 0) throw new Error('Gate not found: ' + title);
      if (i < opened || i > opened + 1) return false;
      if (B.v < gate[i].t - .05) goal = gate[i].t;
      opened = i;
      return true;
    },
    // close an opened gate again: everything after it waits for the visitor once more
    close(title) {
      const i = gate.findIndex((d) => d.title === title);
      opened = Math.min(opened, i - 1);
      if (goal !== null && goal > gate[i].t) goal = gate[i].t;
    },
    // move smoothly to any moment (forward or back)
    goTo(t) { B.touch(); goal = Math.min(total - .01, Math.max(0, t)); },
    // jump to a moment that looks the same: not visible to the eye
    jump(t) { B.v = t; goal = null; compute(t); },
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
      if (B.manual && clock - touched > calm) B.film();
      if (goal !== null) {
        const f = goal - B.v, fast = Math.min(dt * fastest, Math.abs(f) * (1 - Math.exp(-dt * 6)));
        B.v += Math.sign(f) * Math.min(Math.abs(f), Math.max(dt * 1.5, fast));
        if (Math.abs(goal - B.v) < 1e-3) {
          B.v = goal; goal = null;
          const o = opened; compute(B.v);
          if (o > opened && gate[o].t <= B.v + .06) opened = o;
        }
        return B.v;
      }
      let y = B.v + dt;
      const d = gate[opened + 1];
      if (B.manual && d && y >= d.t) { y = Math.max(B.v, d.t); B.waiting = d.title; }
      if (y >= total) { y -= total; opened = -1; }
      B.v = y;
      return y;
    },
  };
  return B;
}
