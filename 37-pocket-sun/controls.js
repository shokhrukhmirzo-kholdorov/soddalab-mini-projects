// Event time: the demo runs by itself until it is touched. After a touch, time stops at the visitor's stage and goes on after 25 s
export function buildControls({ total, calm = 25 }) {
  let started = false, old = 0, touched = -1e9, clock = 0;
  const B = {
    v: 0, dt: 0, manual: false,
    touch() { const fresh = !B.manual; touched = clock; B.manual = true; return fresh; },
    placeAt(v) { B.v = v; },                                        // the calm moment of a stage: the demo continues from here
    update(s) {
      clock = s.clock;
      if (!s.live) { B.v = s.t; B.dt = 0; B.manual = false; started = false; return B.v; }
      if (!started) { started = true; B.v = s.t; old = clock; }
      B.dt = Math.min(.06, Math.max(0, clock - old)); old = clock;
      if (B.manual && clock - touched > calm) B.manual = false;
      if (!B.manual) B.v = (B.v + B.dt) % total;
      return B.v;
    },
  };
  return B;
}
