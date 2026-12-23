// Film time: untouched, the demo loops by itself; once a visitor steps in, every gate waits for their action.
// gates: [{ t, name }] in growing order. drag() leaves time standing where it was brought (hold), resume(name) opens a gate
export function buildControls({ total, gate = [], calm = 25, end = total - .01, free = 0 }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0, hold = false;
  const compute = (v) => { opened = -1; gate.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; }); };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null,
    touch() { touched = clock; if (!B.manual) { B.manual = true; compute(B.v); } },
    resume(title) {
      B.touch(); const i = gate.findIndex((d) => d.title === title);
      if (i < 0) throw new Error('Gate not found: ' + title);
      if (goal !== null) compute(B.v);   // on the way: gates already passed count as open
      if (i < opened || i > opened + 1) return false;
      hold = false; if (B.v < gate[i].t - .05) goal = gate[i].t;
      opened = i; return true;
    },
    goTo(t) { B.touch(); hold = false; goal = Math.min(end, Math.max(0, t)); },
    // scrolling: in seconds, it can stop anywhere
    drag(d) { if (B.v > end + .05) return; B.goTo((goal ?? B.v) + d); hold = true; },
    // go to an exact place and stand there: with commands in a row the previous target is not added
    goToAndHold(t) { if (B.v > end + .05) return; B.goTo(t); hold = true; },
    release() { hold = false; },
    film() { B.manual = false; goal = null; hold = false; B.waiting = null; },
    update(s) {
      clock = s.clock;
      if (!s.live) { B.v = s.t; B.dt = 0; B.manual = false; B.waiting = null; started = false; return B.v; }
      if (!started) { started = true; B.v = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old)); old = clock; B.waiting = null;
      if (B.manual && clock - touched > calm) B.film();
      if (goal !== null) {
        const f = goal - B.v, q = Math.min(Math.abs(f), dt * 13, Math.max(dt * 1.5, Math.abs(f) * (1 - Math.exp(-dt * 6))));
        B.v += Math.sign(f) * q;
        if (Math.abs(goal - B.v) < 1e-3) {
          B.v = goal; goal = null; const o = opened; compute(B.v);
          if (o > opened && gate[o].t <= B.v + .06) opened = o;
        }
        return B.v;
      }
      if (hold && B.v <= free) hold = false;
      let y = B.v + (hold ? 0 : dt); const d = gate[opened + 1];
      if (B.manual && d && y >= d.t) { y = Math.max(B.v, d.t); B.waiting = d.title; }
      if (y >= total) { y -= total; opened = -1; }
      B.v = y; return y;
    },
  };
  return B;
}
