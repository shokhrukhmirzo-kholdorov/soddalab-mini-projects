// Story time: left alone, the demo plays by itself; when a visitor steps in, every gate waits for their action.
// gates: [{ t, name }] in rising order. In manual mode time stops at a gate and the matching action opens it.
export function buildControls({ total, gate = [], calm = 25 }) {
  let started = false,
    old = 0,
    opened = -1,
    goal = null,
    touched = -1e9,
    clock = 0;
  const compute = (v) => {
    opened = -1;
    gate.forEach((d, i) => {
      if (d.t < v - 1e-3) opened = i;
    });
  };
  const B = {
    v: 0,
    dt: 0,
    manual: false,
    waiting: null,
    get onTheWay() {
      return goal !== null;
    },
    touch() {
      touched = clock;
      if (!B.manual) {
        B.manual = true;
        compute(B.v);
      }
    }, // on any action of the visitor
    proceed(title) {
      // the action of this step is done
      B.touch();
      const i = gate.findIndex((d) => d.title === title);
      if (i < 0) throw new Error('Gate not found: ' + title);
      if (i < opened || i > opened + 1) return false;
      if (B.v < gate[i].t - 0.05) goal = gate[i].t;
      opened = i;
      return true;
    },
    goTo(t) {
      B.touch();
      goal = Math.min(total - 0.01, Math.max(0, t));
    }, // a smooth move to any moment, forward or back
    drag(d) {
      B.goTo((goal ?? B.v) + d);
    }, // page scrolling, in seconds
    film() {
      B.manual = false;
      goal = null;
      B.waiting = null;
    },
    update(s) {
      // every frame, at the start of update(s)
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
      if (B.manual && clock - touched > calm) B.film();
      if (goal !== null) {
        const f = goal - B.v,
          q = Math.min(Math.abs(f), Math.max(dt * 1.5, Math.min(dt * 14, Math.abs(f) * (1 - Math.exp(-dt * 6)))));
        B.v += Math.sign(f) * q;
        if (Math.abs(goal - B.v) < 1e-3) {
          B.v = goal;
          goal = null;
          const o = opened;
          compute(B.v);
          if (o > opened && gate[o].t <= B.v + 0.06) opened = o;
        }
        return B.v;
      }
      let y = B.v + dt;
      const d = gate[opened + 1];
      if (B.manual && d && y >= d.t) {
        y = Math.max(B.v, d.t);
        B.waiting = d.title;
      }
      if (y >= total) {
        y -= total;
        opened = -1;
      }
      B.v = y;
      return y;
    },
  };
  return B;
}
