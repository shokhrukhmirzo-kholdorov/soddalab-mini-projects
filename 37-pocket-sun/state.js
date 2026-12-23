// State of the scene: demo values come from v, visitor values from their own state, with a smooth change between the two
import { ease, lerp, keys } from '../shared/utils.js';
import { BASE, MOST_MANY, HOURS, height, uElevation } from './tally.js';
import { VIEW, filmCamera, KP } from './camera.js';

export const TOTAL = 38, REST = [0, 2, 8.8, 14, 19.8, 26, 33.4];
export const STEP = ['sun', 'panel', 'noon', 'house', 'sundown'];
const DAWN = uElevation(8), DUSK = uElevation(4.2), SUN = [[0, DAWN], [4.2, DAWN], [6.7, uElevation(31)], [8.9, .73], [15.2, .73], [18.4, .5], [27.6, .5], [31.6, DUSK], [35.2, DUSK], [36.6, 0], [38, DAWN]];
const PRESS_AT = (i) => 9.5 + i * .42;                             // four more panels: the moments when the button is pressed

export function film(v, E) {
  E.u = keys(v, SUN); E.dusk = ease(20, 27, v) * (1 - ease(36.2, 37.2, v)); E.opening = ease(21.4, 23.6, v) * (1 - ease(28.1, 29.8, v)); E.n = BASE;
  for (let i = 0; i < MOST_MANY; i++) {
    const j = i - BASE; if (j < 0) { E.p[i] = 1; continue; } if (j > 3) { E.p[i] = 0; continue; }
    E.p[i] = Math.min(1, Math.max(0, (v - PRESS_AT(j)) / 2.5)) * (1 - Math.min(1, Math.max(0, (v - 35.1 - (3 - j) * .28) / 1.7)));
    if (v >= PRESS_AT(j) && v < 35.1 + (3 - j) * .28) E.n++;
  }
  E.clock = keys(v, [[0, 4], [16.6, 4], [17.7, 2.5], [18, 2.5], [19.2, 4], [38, 4]]);
  E.spread = Math.max(ease(3.4, 4.6, v) * (1 - ease(9, 10.2, v)), ease(14.6, 16, v) * (1 - ease(20.8, 22, v)), .8 * ease(28.2, 29.4, v) * (1 - ease(34.6, 36, v)));
  filmCamera(v, E.fewer); return E;
}
const fresh = () => ({ u: DAWN, dusk: 0, opening: 0, n: BASE, p: new Array(MOST_MANY).fill(0), clock: 4, spread: 0, fewer: {} });
const duplicate = (a, b) => { const { p, fewer } = a; Object.assign(a, b); a.p = p; a.fewer = fewer; b.p.forEach((q, i) => { p[i] = q; }); Object.assign(fewer, b.fewer); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function buildState(B) {
  const X = fresh(), F = fresh(), E = film(0, fresh()), amount = { n: BASE, clock: 4 };
  let w = 0, uM = DAWN, openingM = 0, phase = 1, head = DAWN, highest = 0, completed = new Set(), drag = false;
  const touch = () => { if (B.touch()) { duplicate(X, E); X.n = amount.n; X.clock = amount.clock; uM = X.u; openingM = X.opening > .5 ? 1 : 0; w = 1; completed = new Set(); head = uM; highest = E.dusk > .5 ? 70 : height(X.u); phase = stageAt(B.v); } };
  const present = (b) => { phase = b; B.placeAt(REST[b]); };
  const H = {
    duskU: () => (H.uGoal() > .52 ? 1 - DUSK : DUSK),
    E, amount, isDragging: () => drag, phase: () => (B.manual ? phase : stageAt(B.v)), isOpen: () => (B.manual ? openingM : E.opening) > .5, uGoal: () => (B.manual ? uM : E.u),
    waiting: () => (B.manual ? STEP.find((q) => !completed.has(q)) || 'end' : null), completed: () => [...completed],
    grab(h) { touch(); if (drag && !h && height(uM) > 60) completed.add('noon'); drag = h; if (h) head = uM; },
    moveSun(u) {
      touch(); uM = clamp(u, 0, 1); const el = height(uM); highest = Math.max(highest, el);
      if (Math.abs(uM - head) > .06) completed.add('sun');
      if (el > 60 && !drag) completed.add('noon');               // dragging past does not count, leaving the sun here does
      if (el < 8 && highest > 18) completed.add('sundown');
      present(el > 60 ? 4 : el < 9 && highest > 18 ? 6 : 2);
    },
    setPanels(n) { touch(); n = clamp(n, 1, MOST_MANY); if (n === X.n) return false; X.n = amount.n = n; completed.add('panel'); present(3); return true; },
    setHours(q) { touch(); X.clock = amount.clock = clamp(Math.round(q / HOURS.step) * HOURS.step, HOURS.min, HOURS.max); if (phase === 1) present(2); },
    opening(k) { touch(); openingM = k ? 1 : 0; if (k) { completed.add('house'); present(5); } else if (phase === 5) present(height(uM) > 60 ? 4 : 2); },
    restart() { touch(); uM = DAWN; head = DAWN; openingM = 0; X.n = amount.n = BASE; X.clock = amount.clock = 4; highest = 0; completed.clear(); X.dawn = true; present(1); },
    update(v, dt) {
      if (drag) B.touch();                                        // a held slider is an action too: the demo does not cut in
      film(v, F);
      if (!B.manual) {
        w = Math.max(0, w - dt / 2.6); const k = ease(0, 1, w); duplicate(E, F);
        if (k > 0) { for (const q of ['u', 'dusk', 'opening', 'clock', 'spread']) E[q] = lerp(F[q], X[q], k); E.p.forEach((_, i) => { E.p[i] = lerp(F.p[i], X.p[i], k); }); for (const q of KP) E.fewer[q] = lerp(F.fewer[q], X.fewer[q], k); }
        amount.n = k > .5 ? X.n : F.n; amount.clock = Math.round((k > .5 ? X.clock : F.clock) * 2) / 2; return E;
      }
      const e = (r) => 1 - Math.exp(-dt * r);
      X.u += (uM - X.u) * e(drag ? 16 : 4); X.opening += Math.sign(openingM - X.opening) * Math.min(Math.abs(openingM - X.opening), dt / 1.5);
      // the evening color comes only when the sun sinks after it was high; "Start over" brings back the morning
      const el = height(X.u); if (X.dawn && el < 9) X.dawn = false; const dusk = !X.dawn && highest > 18 ? 1 : 0; X.dusk += (dusk - X.dusk) * e(X.dawn ? 3 : 1.2);
      for (let i = 0; i < MOST_MANY; i++) {                        // panels come down and go up one after another
        const m = i < X.n ? 1 : 0, queue = m ? i === 0 || X.p[i - 1] > .17 : i === MOST_MANY - 1 || X.p[i + 1] < .83;
        if (queue || (X.p[i] > 0 && X.p[i] < 1)) X.p[i] += Math.sign(m - X.p[i]) * Math.min(Math.abs(m - X.p[i]), dt / (m ? 2.2 : 1.5));
      }
      X.spread += ((phase === 3 || phase === 5 ? 0 : 1) - X.spread) * e(3);
      const K = VIEW(phase, X.u); for (const q of KP) X.fewer[q] += (K[q] - X.fewer[q]) * e(drag ? 1.1 : 2.1);
      duplicate(E, X); amount.n = X.n; amount.clock = X.clock; return E;
    },
  };
  return H;
}
export const stageAt = (v) => (v < 4 ? 1 : v < 9 ? 2 : v < 15 ? 3 : v < 21 ? 4 : v < 28 ? 5 : 6);
