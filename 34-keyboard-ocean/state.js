// State of the story. In the demo everything is a pure function of v; when a visitor steps in, the state passes to them from that point.
// P: how far Ctrl and K are lifted, the key with a landscape, sand, snow instead of sand, travel of the wave, the open palette, the stream of grains
import { ease, lerp } from '../shared/utils.js';
import { filter } from './theme.js';

export const TOTAL = 37;
const CALM = 25, WRITE = [9.4, 9.9, 10.4], ENTER = 28.2;
const draw = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));

export function demoP(v) {
  return {
    o: ease(4.75, 6.7, v) * (1 - ease(15.2, 16.9, v)),
    m: ease(10.7, 12.7, v) * (1 - ease(15.15, 17, v)),
    q: ease(15.7, 19.6, v) * (v < 28 ? 1 : 0),
    snow: 0,
    w: lerp(draw(21.4, 27.4, v), ease(21.4, 27.4, v), .5) * (1 - lerp(draw(32.4, 36.7, v), ease(32.4, 36.7, v), .6)),
    y: ease(5, 5.5, v) * (1 - ease(ENTER + .1, ENTER + .5, v)),
    white: ease(15.4, 16.2, v) * (1 - ease(20.6, 22.6, v)),
  };
}
// keys pressed in the demo: [key, start, end]
export const pressDemo = (word) => [['ControlRight', 4.05, 4.75], ['KeyK', 4.3, 4.75], ...[...word].map((h, i) => ['Key' + h.toUpperCase(), WRITE[i], WRITE[i] + .22]), ['ArrowDown', 15.08, 15.3], ['ArrowDown', 21.15, 21.38], ['Enter', ENTER - .06, ENTER + .2]];
function demoU(v, word) {
  const n = WRITE.filter((t) => v >= t + .06).length;
  return {
    isOpen: v >= 5 && v < ENTER + .1,
    word: v >= 5 && v < 33 ? word.slice(0, n) : '',
    chosen: v < 15.15 || v > ENTER + .6 ? null : v < 21.2 ? 'desert' : 'sea',
    savedOne: v >= ENTER + .05 && v < 33 ? 'sea' : 'night'
  };
}

export function buildState(M) {
  let started = false, old = 0, clock = 0, touched = 0, returning = false, P = demoP(0), U = demoU(0, M.word);
  const X = { w: .2, q: .3, o: .7, m: .62, snow: .5, y: 2.6, white: .9 }, listeners = {};
  const message = (n, a) => listeners[n]?.(a);
  const themeMi = (id) => id && ['desert', 'sea', 'snow', 'night'].includes(id);
  const B = {
    v: 0, dt: 0, manual: false,
    get P() { return P; }, get U() { return U; },
    on(n, f) { listeners[n] = f; },
    list: () => filter(M, U.word),
    touch() {
      touched = clock;
      returning = false;
      if (!B.manual) {
        B.manual = true;
        U = { ...U };
      }
    },
    open() {
      B.touch();
      U.isOpen = true;
      U.word = '';
      U.chosen = null;
      message('openedNow');
    },
    close(save) {   // Esc: the previous theme; Enter: the selected one stays
      B.touch();
      const before = U.chosen;
      if (!U.isOpen) return;
      if (save && themeMi(U.chosen)) U.savedOne = U.chosen;
      U.isOpen = false;
      U.word = '';
      U.chosen = null;
      message('shutNow', { save, previewed: themeMi(before) ? before : null, savedOne: U.savedOne });
    },
    write(s) {
      B.touch();
      if (!U.isOpen) return;
      U.word = s;
      if (!B.list().some((b) => b.id === U.chosen)) U.chosen = null;
    },
    choose(id) {
      B.touch();
      U.chosen = id;
    },
    step(d) {
      B.touch();
      const r = B.list();
      if (!r.length) return;
      const i = r.findIndex((b) => b.id === U.chosen);
      U.chosen = r[i < 0 ? (d > 0 ? 0 : r.length - 1) : (i + d + r.length) % r.length].id;
    },
    enter() {
      B.touch();
      if (!U.isOpen) return;
      const r = B.list(), b = r.find((x) => x.id === U.chosen) || r[0];
      if (!b) return;
      U.chosen = b.id;
      B.close(true);
      if (!b.theme) message('command', b.id);
    },
    // the theme on the screen now and the theme of the tiny landscape
    get theme() { return U.isOpen && themeMi(U.chosen) ? U.chosen : U.savedOne; },
    get scenery() {
      if (!B.manual) return B.v > 5 && B.v < 21 ? 'desert' : 'sea';
      return U.isOpen && !themeMi(U.chosen) ? B.list().find((b) => b.theme)?.id || null : null;
    },
    get phase() {
      if (!U.isOpen) return 'open';
      if (U.chosen) return themeMi(U.chosen) ? 'choose' : 'execute';
      const r = B.list();
      return !r.length ? 'offCommand' : r.every((b) => b.theme) ? 'low' : 'write';
    },
    get waiting() { return B.manual && !returning ? B.phase : null; },
    update(s) {
      clock = s.clock;
      if (!s.live) {
        B.v = s.t;
        B.dt = 0;
        B.manual = false;
        started = false;
        P = demoP(B.v);
        U = demoU(B.v, M.word);
        return B.v;
      }
      if (!started) {
        started = true;
        B.v = s.t;
        old = clock;
      }
      const dt = B.dt = Math.min(.06, Math.max(0, clock - old));
      old = clock;
      if (!B.manual) {
        B.v = (B.v + dt) % TOTAL;
        P = demoP(B.v);
        U = demoU(B.v, M.word);
        return B.v;
      }
      if (!returning && clock - touched > CALM) {
        returning = true;
        if (U.isOpen) message('shutNow', { quiet: true });
        U = { isOpen: false, word: '', chosen: null, savedOne: 'night' };
      }
      const mz = B.theme, view = U.isOpen && themeMi(U.chosen), G = { y: U.isOpen ? 1 : 0 };
      G.m = U.isOpen && !view && U.word.trim().length >= 3 && B.scenery ? 1 : 0;
      G.o = U.isOpen && !view ? 1 : 0;
      G.w = mz === 'sea' ? 1 : 0;
      const sandy = mz === 'desert' || mz === 'snow';
      G.q = sandy ? 1 : mz === 'sea' && P.w < .985 ? P.q : 0;
      G.snow = mz === 'snow' ? 1 : mz === 'desert' ? 0 : P.snow;
      G.white = sandy && P.w < .5 ? (P.q < .97 ? 1 : .3) : 0;
      const Y = { ...P };
      if (P.q < .03) Y.snow = G.snow;
      if (mz === 'sea' && P.w >= .985) Y.q = 0;
      for (const n in X) {
        const f = G[n] - Y[n];
        Y[n] = Math.abs(f) < 4e-4 ? G[n] : Y[n] + Math.sign(f) * Math.min(Math.abs(f), Math.min(X[n], Math.abs(f) * 3.2 + .004) * dt);
      }
      P = Y;
      B.v = 0;
      if (returning && ['o', 'm', 'q', 'w', 'y', 'white'].every((n) => P[n] < .004)) {
        B.manual = false;
        returning = false;
      }
      return B.v;
    },
  };
  return B;
}
