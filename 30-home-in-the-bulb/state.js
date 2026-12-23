// The settings of the visitor blend smoothly with the values of the demo. Everything stays in memory only
import { ease } from '../shared/utils.js';
import { film, pulse } from './script.js';

const INITIAL = () => [{ on: false, level: 80, targetTemp: 24, clock: 22 }, { on: false, level: 60, targetTemp: 21, clock: 22.5 }, { on: false, level: 90, targetTemp: 23, clock: 18 }];
const MORNING = { id: 'wakeUp', on: true, level: 70, targetTemp: 23, clock: 7 };
const approach = (a, b, k) => a + (b - a) * k, hoursBetween = (a, b) => ((b - a) % 24 + 36) % 24 - 12;
const VALUES = ['level', 'climate', 'glow', 'front', 'unfold', 'haze', 'airflow', 'flowHead', 'hot'];

export function buildState(B) {
  let U = null, S = null, w = 0, clock = 0, manual = false; const doneSteps = new Set(), E = { ...film(0), swap: 1, shownRoom: 0 };
  let sinceOn = 0, pulseTime = -9, swapTime = -9, swapTo = 0;
  const H = {
    E, doneSteps,
    get U() { return U; },
    begin() {                                           // first touch: the values on the screen become the values of the visitor
      B.touch(); if (manual && U) return; manual = true; const f = film(B.v), x = INITIAL(); x[0] = { on: f.on, level: Math.round(f.level), targetTemp: f.targetTemp, clock: Math.round(f.clock * 2) / 2 };
      U = { room: f.picked ? 0 : -1, rooms: x, preset: f.saved ? [{ id: 'mine', on: true, level: 35, targetTemp: 22, clock: 20 }] : [], applied: f.saved ? 'mine' : null }; S = {}; for (const n of VALUES) S[n] = E[n]; S.clock = E.clock; sinceOn = f.on ? 9 : 0; doneSteps.clear();
    },
    get x() { return U.rooms[Math.max(0, U.room)]; },
    complete(step) { doneSteps.add(step); if (B.waiting === step || step !== 'finish') B.proceed(step); },
    markChanged() { doneSteps.delete('save'); doneSteps.delete('preset'); U.applied = null; },
    room(i) { H.begin(); if (U.room !== i) { U.room = i; U.applied = null; } H.complete('room'); },
    light(on) { H.begin(); on = on ?? !H.x.on; if (H.x.on !== on) { H.x.on = on; sinceOn = 0; H.markChanged(); } if (on) H.complete('light'); },
    level(f) { H.begin(); H.x.level = Math.max(5, Math.min(100, Math.round(f))); H.markChanged(); if (H.x.on) H.complete('bright'); },
    climate(d) { H.begin(); const t = Math.max(16, Math.min(28, H.x.targetTemp + d)); if (t !== H.x.targetTemp) { H.x.targetTemp = t; H.markChanged(); } H.complete('climate'); },
    clock(h, snap = true) { H.begin(); h = ((h % 24) + 24) % 24; H.x.clock = snap ? Math.round(h * 2) / 2 % 24 : h; H.markChanged(); H.complete('schedule'); },
    save() { H.begin(); const { on, level, targetTemp, clock: s } = H.x; U.preset = [{ id: 'mine', on: true, level, targetTemp, clock: s }]; U.applied = on ? 'mine' : null; doneSteps.delete('preset'); if (on) for (const n of ['bright', 'climate', 'schedule']) doneSteps.add(n); H.complete('save'); },   // someone who saved is happy with the values: they are not asked for again
    applyPreset(id) { H.begin(); const r = id === 'wakeUp' ? MORNING : U.preset.find((q) => q.id === id); if (!r) return; const { id: _, ...q } = r; const same = H.x.on && H.x.level === q.level && H.x.targetTemp === q.targetTemp && H.x.clock === q.clock; if (!H.x.on) sinceOn = 0; else pulseTime = clock; Object.assign(H.x, q); U.applied = id; H.complete('preset'); return same; },
    startOver() { H.begin(); const x = INITIAL(); x[0].on = false; U.rooms = x; U.room = -1; U.preset = []; U.applied = null; doneSteps.clear(); B.proceed('finish'); },
    update(v, dt, st, live) {
      clock = st; const f = film(v); if (!live) { U = S = null; w = 0; manual = false; sinceOn = 0; Object.assign(E, f, { swap: 1, shownRoom: 0 }); swapTime = pulseTime = -9; swapTo = 0; return E; }
      if (manual && !B.manual) { manual = false; } w = manual ? 1 : Math.max(0, w - dt / 1.6);
      if (S) {
        const x = H.x, t = manual && U.room < 0; sinceOn += dt; const a = sinceOn, m = x.on ? (a < .1 ? .42 : a < .2 ? .08 : a < .42 ? .5 : 1) : 0;
        S.glow = approach(S.glow, m, 1 - Math.exp(-dt * (x.on ? (a < .45 ? 26 : 4) : 5))); S.front = x.on ? Math.min(1.1, S.front + dt / 1.1) : S.glow < .02 ? 0 : S.front; S.unfold = approach(S.unfold, x.on ? 1 : 0, 1 - Math.exp(-dt * (x.on ? 2.6 : 1.7))); S.level = approach(S.level, x.level, 1 - Math.exp(-dt * 9));
        const d = x.targetTemp - S.climate; S.climate += Math.sign(d) * Math.min(Math.abs(d), dt * .62); const active = Math.abs(d) > .03; if (active) S.hot = approach(S.hot, d > 0 ? 1 : 0, S.airflow < .05 ? 1 : 1 - Math.exp(-dt * 4)); S.airflow = approach(S.airflow, active ? 1 : 0, 1 - Math.exp(-dt * (active ? 3 : 1.6))); if (S.airflow < .02 && !active) S.flowHead = 0; else S.flowHead = Math.min(1, S.flowHead + dt / 2.6);
        S.clock = ((S.clock + hoursBetween(S.clock, x.clock) * (1 - Math.exp(-dt * 7))) % 24 + 24) % 24; S.haze = approach(S.haze, t ? 1 : 0, 1 - Math.exp(-dt * 3.4));
        const k = ease(0, 1, w); for (const n of VALUES) E[n] = approach(f[n], S[n], k); E.clock = ((f.clock + hoursBetween(f.clock, S.clock) * k) % 24 + 24) % 24; E.glow *= pulse(clock - pulseTime);
        for (const n of ['on', 'targetTemp']) E[n] = manual ? x[n] : f[n]; if (w <= 0) S = null;
      } else Object.assign(E, f);
      // changing the room: the old one folds away, then the new one grows
      const needed = manual && U.room >= 0 ? U.room : manual ? E.shownRoom : 0; if (clock - swapTime > 1.5 && needed !== E.shownRoom) { swapTime = clock; swapTo = needed; }
      const a = clock - swapTime; if (a < 1.5) { if (a > .55) E.shownRoom = swapTo; const q = Math.min(1, Math.max(0, (a - .6) / .85)); E.swap = a <= .55 ? 1 - ease(0, .55, a) : 1 + 1.7 * (q - 1) ** 3 * (q > 0 ? 1 : 1) + .7 * (q - 1) ** 2; } else E.swap = 1;
      return E;
    },
    // values shown in the panel
    display(v) {
      const f = film(v); if (!manual) return { room: f.picked ? 0 : -1, on: f.on, level: Math.round(E.level), targetTemp: f.targetTemp, now: E.climate, clock: E.clock, preset: f.saved ? [{ id: 'mine', on: true, level: 35, targetTemp: 22, clock: 20 }] : [], applied: f.saved ? 'mine' : null };
      return { room: U.room, on: H.x.on, level: H.x.level, targetTemp: H.x.targetTemp, now: E.climate, clock: H.x.clock, preset: U.preset, applied: U.applied };
    },
  };
  return H;
}
export { MORNING };
