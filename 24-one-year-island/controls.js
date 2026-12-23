// Event time: untouched, the demo runs by itself; once the visitor steps in, every gate waits for their action.
// gate: [{ t, gateName }] in rising order. In manual mode the time stops at a gate, and resume(gateName) opens it.
export function buildControls({ total, gate = [], calm = 25, speed = Infinity }) {
  let started = false, old = 0, opened = -1, goal = null, after = null, touched = -1e9, clock = 0;
  const compute = (v) => { opened = -1; gate.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; }); };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null,
    touch() { touched = clock; if (!B.manual) { B.manual = true; compute(B.v); } },          // on any action of the visitor
    resume(gateName) {                                                                     // the action of a step is done
      B.touch(); const i = gate.findIndex((d) => d.gateName === gateName); if (i < 0) throw new Error('Gate not found: ' + gateName);
      if (i < opened || i > opened + 1) return false; if (B.v < gate[i].t - .05) goal = gate[i].t; opened = i; return true;
    },
    goTo(t) { B.touch(); goal = Math.min(total - .01, Math.max(0, t)); },              // smooth move to any moment (forward or back)
shift(d) { B.goTo((goal ?? B.v) + d); },                                          // page scrolling, in seconds
    inNextLoop(gateName) { B.touch(); after = gateName; },                                     // pressed at the end of the loop: done as soon as the loop starts again
    film() { B.manual = false; goal = after = null; B.waiting = null; },
    update(s) {                                                                     // every frame, at the start of update(s)
      clock = s.clock; if (!s.live) { B.v = s.t; B.dt = 0; B.manual = false; B.waiting = null; started = false; return B.v; }
      if (!started) { started = true; B.v = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old)); old = clock; B.waiting = null;
      if (B.manual && clock - touched > calm) B.film();
      if (goal !== null) {
        const f = goal - B.v, q = Math.min(Math.abs(f), dt * speed, Math.max(dt * 1.5, Math.abs(f) * (1 - Math.exp(-dt * 6)))); B.v += Math.sign(f) * q;
        if (Math.abs(goal - B.v) < 1e-3) { B.v = goal; goal = null; const o = opened; compute(B.v); if (o > opened && gate[o].t <= B.v + .06) opened = o; }
        return B.v;
      }
      let y = B.v + dt; const d = gate[opened + 1];
      if (B.manual && d && y >= d.t) { y = Math.max(B.v, d.t); B.waiting = d.gateName; }
      if (y >= total) { y -= total; opened = -1; B.v = y; if (after) { const n = after; after = null; B.resume(n); } } B.v = y; return y;
    },
  };
  return B;
}
