// Event time: when nobody touches the page, the demo runs by itself; when a visitor steps in, every gate waits for their action.
// gates: [{ t, name }] in rising order. In manual mode time stops at a gate; proceed(name) opens it.
export function buildControls({ total, gate = [], calm = 25, permission = null }) {
  let started = false, old = 0, opened = -1, goal = null, touched = -1e9, clock = 0;
  const compute = (v) => { opened = -1; gate.forEach((d, i) => { if (d.t < v - 1e-3) opened = i; }); };
  const B = {
    v: 0, dt: 0, manual: false, waiting: null,
    touch() { touched = clock; if (!B.manual) { B.manual = true; compute(B.v); } },          // on every visitor action
    continued(title) {                                                                     // the action of this step is done
      B.touch(); const i = gate.findIndex((d) => d.title === title); if (i < 0) throw new Error('Darvoza topilmadi: ' + title);
      if (i < opened || i > opened + 1) return false; if (B.v < gate[i].t - .05) goal = gate[i].t; opened = i; return true;
    },
    present(t) { B.touch(); goal = Math.min(total - .01, Math.max(0, t)); },              // smooth move to any moment, forward or back
    drag(d) { B.present((goal ?? B.v) + d); },                                          // page scroll, in seconds
    film() { B.manual = false; goal = null; B.waiting = null; },
    update(s) {                                                                     // every frame, at the start of update(s)
      clock = s.clock; if (!s.live) { B.v = s.t; B.dt = 0; B.manual = false; B.waiting = null; started = false; return B.v; }
      if (!started) { started = true; B.v = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old)); old = clock; B.waiting = null;
      if (B.manual && clock - touched > calm && (!permission || permission())) B.film();   // permission: has the scene returned to its starting state?
      if (goal !== null) {
        const f = goal - B.v, q = Math.min(Math.abs(f), Math.max(dt * 1.5, Math.abs(f) * (1 - Math.exp(-dt * 6)))); B.v += Math.sign(f) * q;
        if (Math.abs(goal - B.v) < 1e-3) { B.v = goal; goal = null; const o = opened; compute(B.v); if (o > opened && gate[o].t <= B.v + .06) opened = o; }
        return B.v;
      }
      let y = B.v + dt; const d = gate[opened + 1];
      if (B.manual && d && y >= d.t) { y = Math.max(B.v, d.t); B.waiting = d.title; }
      if (y >= total) { y -= total; opened = -1; } B.v = y; return y;
    },
  };
  return B;
}
