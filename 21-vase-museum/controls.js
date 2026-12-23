// Story time: left alone, the demo goes round by itself; once a visitor steps in, every gate waits for their action.
// gates: [{ t, name }] in ascending order. In manual mode the time stops at a gate until it is opened by name.
// curtain: with reduced motion, the flight and the long transitions of these spans are replaced by a fade to dark
export function buildControls({ total, gate = [], calm = 25, fast = 6.5, curtain = null }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0, speed = 0;
  const compute = (v) => {
    opened = -1;
    gate.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; });
  };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null, curtain: 0,
    touch() {
      touched = clock;
      if (!B.manual) {
        B.manual = true;
        compute(B.v);
      }
    },
    continued(title) {
      B.touch();
      const i = gate.findIndex((d) => d.title === title);
      if (i < 0) throw new Error('Gate not found: ' + title);
      if (i < opened || i > opened + 1) return false;
      if (B.v < gate[i].t - .05) goal = gate[i].t;
      opened = i;
      return true;
    },
    // a smooth move to any moment: the speed grows gently and is limited
    goTo(t) {
      B.touch();
      goal = Math.min(total - .01, Math.max(0, t));
    },
    busy: () => goal !== null,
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
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old));
      old = clock;
      B.waiting = null;
      if (B.manual && clock - touched > calm) B.film();
      if (curtain) {
        const uz = goal !== null && Math.abs(goal - B.v) > 1.2, z = goal === null && curtain.find(([a, b]) => B.v >= a && B.v < b - .05);
        B.curtain = Math.min(1, Math.max(0, B.curtain + (uz || z ? dt / .3 : -dt / .4)));
        if (uz || z) {
          if (B.curtain >= 1) B.v = uz ? goal : z[1];
          else if (z) B.v += dt * .5;
          return B.v;
        }
      }
      if (goal !== null) {
        const f = goal - B.v, needed = Math.min(fast, Math.max(1, Math.abs(f) * 3.5));
        speed += (needed - speed) * (1 - Math.exp(-dt * 5));
        B.v += Math.sign(f) * Math.min(Math.abs(f), speed * dt);
        if (Math.abs(goal - B.v) < 1e-3) {
          B.v = goal;
          goal = null;
          speed = 0;
          const o = opened;
          compute(B.v);
          if (o > opened && gate[o].t <= B.v + .06) opened = o;
        }
        return B.v;
      }
      speed = 1;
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
