// State of the demo and of the visitor. After a touch the roll, the porthole and the light obey the visitor; after 25 quiet seconds
// the demo goes on smoothly from exactly where the roll stands. Everything stays in memory only
import { TOTAL, film, timeFor, phase } from './script.js';

const STILL = 25, near = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau)), clip = (x, a, b) => Math.min(b, Math.max(a, x));

export function buildState() {
  const E = { p: 0, k: 0, cx: 0, cy: 0, o: 0, pressed: false }, U = { p: 0, cx: 0, cy: 0, evening: false };
  let v = 0, started = false, old = 0, clock = 0, touched = -1e9, tau = .06, w = 1, d0 = null, expected = false, history = { porthole: false, shifted: false };
  const H = {
    E, U, history, manual: false, fast: false, holding: false,
    get v() { return v; },
    touch() { touched = clock; if (H.manual) return; H.manual = true; Object.assign(U, { p: E.p, cx: E.cx, cy: E.cy, evening: E.o > .5 }); },
    // moving the roll: at once while dragging, softly on a click or a key
    roll(p, t = .06) { H.touch(); if (H.holding) return; U.p = clip(p, 0, 1); tau = t; expected = false; },
    evening(q) { H.touch(); U.evening = q ?? !U.evening; },
    press() { H.touch(); if (H.holding) return; H.holding = true; U.cx = U.cy = 0; tau = .3; U.p = 1; },
    placed() { if (!H.holding) return; H.touch(); H.holding = false; },
    portholeDrag(x, y, chX = 1, chY = 1) { H.touch(); U.cx = clip(x, -chX, chX); U.cy = clip(y, -chY, chY); if (Math.hypot(x, y) > .05) history.shifted = true; },
    update(s) {
      const f0 = film(s.t); clock = s.clock;
      if (!s.live) { v = s.t; H.manual = H.holding = false; started = false; w = 1; Object.assign(E, f0); return E; }
      if (!started) { started = true; v = s.t; old = clock; }
      const dt = clip(clock - old, 0, .06); old = clock;
      if (H.manual && !H.holding && clock - touched > STILL) { H.manual = false; v = timeFor(U.p); w = 0; d0 = { ...E }; }
      if (H.manual) {
        if (H.holding) touched = clock;
        if (E.k < .08 || U.p > E.p) E.p = near(E.p, U.p, dt, tau);   // first the porthole closes, then the roll moves
        if (Math.abs(E.p - U.p) < 2e-4) E.p = U.p;
        const open = H.holding && E.p > .985; E.k = near(E.k, open ? 1 : 0, dt, open ? .30 : .20); if (E.k < .002) E.k = 0; if (E.k > .998) E.k = 1; if (E.k > .9) history.porthole = true;
        E.cx = near(E.cx, U.cx, dt, .07); E.cy = near(E.cy, U.cy, dt, .07); E.o = near(E.o, U.evening ? 1 : 0, dt, .5); E.pressed = H.holding;
        v = E.k > .02 || H.holding ? 31 : timeFor(E.p);
      } else {
        v = (v + dt) % TOTAL; const f = film(v); Object.assign(E, f);
        if (w < 1) { w = Math.min(1, w + dt / 1.6); const q = 1 - w * w * (3 - 2 * w); for (const n of ['p', 'k', 'cx', 'cy', 'o']) E[n] = f[n] + (d0[n] - f[n]) * q; }
      }
      return E;
    },
    phase: () => phase(v),
    // what can be done now
    nextStep() { const p = E.p; return E.k > .02 || E.pressed ? 'porthole' : p < .05 ? 'edge' : p < .4 ? 'pull' : p < .66 ? 'half' : p < .985 ? 'drag' : 'today'; },
  };
  return H;
}
