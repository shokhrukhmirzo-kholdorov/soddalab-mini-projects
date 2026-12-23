// Event time: the demo runs by itself until it is touched; when the viewer steps in, every gate waits for their action
export function buildControls({ total, gate = [], calm = 25 }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0;
  const compute = (v) => {
    opened = -1;
    gate.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; });
  };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null, turned: false,
    touch() {
      touched = clock;
      if (!B.manual) { B.manual = true; compute(B.v); }
    },
    // the action of this stage is done: the gate opens, and when we are behind we catch up with it quickly
    proceed(heading) {
      B.touch();
      const i = gate.findIndex((d) => d.nameOf === heading);
      if (i < 0) throw new Error('Gate not found: ' + heading);
      if (i < opened || i > opened + 1) return false;
      if (B.v < gate[i].t - .05) goal = gate[i].t;
      opened = i;
      return true;
    },
    // a gate whose condition is already met opens without renewing the time of the last touch
    open(heading) { if (gate[opened + 1]?.nameOf === heading) opened++; },
    goTo(t) { B.touch(); goal = Math.min(total - .01, Math.max(0, t)); },
    film() { B.manual = false; goal = null; B.waiting = null; },
    update(s) {
      clock = s.clock;
      B.turned = false;
      if (!s.live) {
        B.v = s.t; B.dt = 0; B.manual = false; B.waiting = null; started = false;
        return B.v;
      }
      if (!started) { started = true; B.v = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old));
      old = clock;
      B.waiting = null;
      if (B.manual && clock - touched > calm) B.film();
      if (goal !== null) {
        const f = goal - B.v, q = Math.min(Math.abs(f), Math.max(dt * 1.5, Math.abs(f) * (1 - Math.exp(-dt * 6))));
        B.v += Math.sign(f) * q;
        if (Math.abs(goal - B.v) < 1e-3) {
          B.v = goal; goal = null;
          const o = opened;
          compute(B.v);
          if (o > opened && gate[o].t <= B.v + .06) opened = o;
        }
        return B.v;
      }
      let y = B.v + dt;
      const d = gate[opened + 1];
      if (B.manual && d && y >= d.t) { y = Math.max(B.v, d.t); B.waiting = d.nameOf; }
      if (y >= total) { y -= total; opened = -1; B.turned = true; }
      B.v = y;
      return y;
    },
  };
  return B;
}
