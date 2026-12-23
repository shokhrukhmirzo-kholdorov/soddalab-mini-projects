// Event time: the demo runs by itself until someone touches the scene; after that every gate waits for the visitor's action.
// gates: [{ t, title }] in rising order. In manual mode time stops at a gate, proceed(title) opens it.
export function buildControls({ total, gates = [], calm = 25 }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0;
  const compute = (v) => { opened = -1; gates.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; }); };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null,
    touch() { touched = clock; if (!B.manual) { B.manual = true; compute(B.v); } },          // on any action of the visitor
    proceed(title) {                                                                     // the action of this phase is done
      B.touch(); const i = gates.findIndex((d) => d.title === title); if (i < 0) throw new Error('Gate not found: ' + title);
      if (i < opened || i > opened + 1) return false; if (B.v < gates[i].t - .05) goal = gates[i].t; opened = i; return true;
    },
    goTo(t) { B.touch(); goal = Math.min(total - .01, Math.max(0, t)); },              // smooth move to any moment (at most 8x speed, so a long way back looks like a flight)
    scrollBy(d) { B.goTo((goal ?? B.v) + d); },                                          // page scroll, in seconds
    film() { B.manual = false; goal = null; B.waiting = null; },
    update(s) {                                                                     // every frame, at the start of update(s)
      clock = s.clock; if (!s.live) { B.v = s.t; B.dt = 0; B.manual = false; B.waiting = null; started = false; return B.v; }
      if (!started) { started = true; B.v = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old)); old = clock; B.waiting = null;
      if (B.manual && clock - touched > calm) B.film();
      if (goal !== null) {
        const f = goal - B.v, q = Math.min(Math.abs(f), Math.max(dt * 1.5, Math.min(dt * 8, Math.abs(f) * (1 - Math.exp(-dt * 6))))); B.v += Math.sign(f) * q;
        if (Math.abs(goal - B.v) < 1e-3) { B.v = goal; goal = null; const o = opened; compute(B.v); if (o > opened && gates[o].t <= B.v + .06) opened = o; }
        return B.v;
      }
      let y = B.v + dt; const d = gates[opened + 1];
      if (B.manual && d && y >= d.t) { y = Math.max(B.v, d.t); B.waiting = d.title; }
      if (y >= total) { y -= total; opened = -1; } B.v = y; return y;
    },
  };
  return B;
}
