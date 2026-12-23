// Scroll controls: left alone, the demo plays by itself. When a visitor scrolls, time only follows them
// (forward and back) and slows down with inertia. After a long pause the demo goes on from where it stands.
export function buildControls({ total, end, calm = 25 }) {
  let started = false, old = 0, clock = 0, touched = -1e9, fast = 0, goal = null;
  const B = {
    v: 0, dt: 0, manual: false, aim: 0, holdingOn: false,
    touch() {
      touched = clock;
      if (B.manual) return;
      B.manual = true; fast = 0; goal = null;
      // when the demo is putting the car back together: go to the nearer side
      B.aim = B.v > end ? (B.v < 35.2 ? end : total) : B.v;
    },
    drag(d) { B.touch(); goal = null; B.aim = clip(B.aim + d); },           // in seconds
    push(t) { B.touch(); fast = Math.max(-16, Math.min(16, t)); },                  // the speed left when the finger lets go
    goTo(t) { B.touch(); fast = 0; B.aim = Math.min(end, Math.max(0, t)); goal = B.aim; },
    jump(t) { B.touch(); fast = 0; goal = null; B.aim = Math.min(end, Math.max(0, t)); B.v = B.aim; },
    film() { B.manual = false; fast = 0; goal = null; },
    update(s) {
      clock = s.clock;
      if (!s.live) { B.v = s.t; B.aim = s.t; B.dt = 0; B.manual = false; started = false; return B.v; }
      if (!started) { started = true; B.v = B.aim = s.t; old = clock; }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old)); old = clock;
      if (B.holdingOn) touched = clock;
      if (B.manual && clock - touched > calm) B.film();
      if (!B.manual) { B.v += dt; if (B.v >= total) B.v -= total; B.aim = B.v; return B.v; }
      if (fast) { B.aim = clip(B.aim + fast * dt); fast *= Math.exp(-dt * 2.6); if (Math.abs(fast) < .02) fast = 0; }
      // following: soft when close, with a speed limit on long moves
      const f = B.aim - B.v, receipt = goal === null ? 11 : 9, q = Math.min(Math.abs(f) * (1 - Math.exp(-dt * 5.2)), receipt * dt);
      B.v += Math.sign(f) * q; if (Math.abs(f) < 2e-3) B.v = B.aim;
      if (B.v >= total - 2e-3 && B.aim >= total) { B.v = 0; B.aim = 0; }
      return B.v;
    },
  };
  const clip = (x) => B.aim > end ? Math.max(end, Math.min(total, x)) : Math.min(end, Math.max(0, x));
  return B;
}
