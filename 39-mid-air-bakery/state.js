// State: the demo is a pure function of v (0..38). When a visitor steps in, they fill a box of their own and the picture follows smoothly.
import { ease } from '../shared/utils.js';
import { TOTAL, SEAT, PRICE, LENGTH, PLACE_ORDER_OF, marks, trim } from './data.js';

const ch = (x) => Math.min(1, Math.max(0, x)), draw = (a, b, x) => ch((x - a) / (b - a));
// sweets of the demo: [start, flavor, perch, order of placing]
const PLAN = [[4.9, 0, 0, 0], [5.5, 0, 1, 1], [17.4, 2, 1, 2], [10.9, 1, 0, 3], [11.5, 1, 1, 4], [16.8, 2, 0, 5]];
const DEPARTURE = [9.0, 15.0, 21.0], BAKE = 2.5, FREEZE = [3, 8.5, 14.3, 20.4, 26.9, 33.6];
export const PHASE = [0, 4, 9, 15, 21, 28];
export const demoPhase = (v) => { let b = 0; PHASE.forEach((t, i) => { if (v >= t) b = i; }); return b; };

export function demo(v, text, calm = 1) {   // calm < 1: little motion, slow turns
  const slot = PLAN.map(([t, f, seat, n]) => ({ f, seat, p: draw(t, t + BAKE, v), q: draw(DEPARTURE[f] + seat * .25, DEPARTURE[f] + seat * .25 + 1.5, v), j: draw(28 + n * .16, 29.2 + n * .16, v), present: v >= t }));
  return {
    v, slot, o: Math.min(draw(1.15, 2.8, v), 1 - draw(35.5, 36.9, v)), tie: v < 3 ? 1 - draw(0, 1.7, v) : draw(29.4, 32.2, v), lie: v < 10 ? 1 : draw(35.0, 37.7, v),
    g: [draw(3.5, 5.3, v) * (1 - draw(8.7, 9.9, v)), draw(9.1, 11, v) * (1 - draw(14.7, 15.9, v)), draw(15.1, 16.8, v) * (1 - draw(20.8, 21.9, v))],
    turn: [v * .55 * calm, (v * .5 + 2.6 * ease(10.4, 14, v)) * calm, v * .9 * calm], pour: draw(15.4, 18.4, v), pair: 1, c: draw(22.2, 23.6, v), l: draw(28.5, 30.1, v), text: text.slice(0, Math.floor(draw(23.8, 26.4, v) * text.length + .001)),
    dust: ease(30.2, 32, v) * (1 - ease(35, 36.4, v)), over: ease(22.4, 23.6, v) * (1 - ease(28.2, 29.2, v)),
  };
}
// camera mix: weights of [box, air, placing, finale]
export function camWeight(v) {
  const h = ease(3.1, 4.9, v) * (1 - ease(20.9, 22.9, v)), j = ease(20.9, 22.9, v) * (1 - ease(27.8, 29.7, v)),
    y = ease(27.8, 29.7, v) * (1 - ease(35.3, 37.4, v));
  return [Math.max(0, 1 - h - j - y), h, j, y];
}

export function buildState(sample, say, calm = 1) {
  let started = false, old = 0, touched = -1e9, clock = 0, connected = true, camT = [1, 0, 0, 0], openedNow = -1, recent = 0;
  const U = { stepNow: 0, open: false, sorts: Array(SEAT).fill(-1), perch: Array(SEAT).fill(0), air: [], knot: false, text: '', f: 0, turn: 0, pour: 0, pouring: false, spin: 0 },
    shift = [0, 0, 0];
  const H = { v: 0, dt: 0, manual: false, U, D: null, busy: false, message: '' };
  const count = () => U.sorts.filter((f) => f >= 0).length;
  // ---------- a visitor steps in: the demo as it stands becomes theirs ----------
  H.touch = () => {
    touched = clock; H.busy = true; if (H.manual) return; H.manual = true; connected = false; const v = H.v, b = demoPhase(v), N = demo(v, sample);
    U.sorts = N.slot.map((s) => s.present ? s.f : -1);
    U.perch = N.slot.map((s) => s.seat);
    U.air = b >= 1 && b <= 3 ? N.slot.map((s, k) => s.present && s.f === b - 1 ? k : -1).filter((k) => k >= 0) : [];
    U.stepNow = b;
    U.f = b >= 1 && b <= 3 ? b - 1 : 0;
    U.open = v > .5;
    U.knot = b === 5 && v > 29.4;
    if (b === 5 && !U.knot) U.stepNow = 4;
    U.text = '';
    U.pour = 0;
    openedNow = b === 0 && U.open ? clock : -1;
    H.message = '';
  };
  H.film = () => {
    if (!H.manual) return; H.manual = false; connected = false; H.v = U.stepNow === 0 && !U.open ? 0 : FREEZE[U.stepNow]; U.pouring = false; H.message = '';
  };
  // ---------- actions ----------
  H.open = () => { H.touch(); if (U.open) return false; U.open = true; openedNow = clock; return true; };
  H.select = (f) => {
    H.touch(); U.open = true; if (U.stepNow !== f + 1) U.air = []; U.knot = false; U.stepNow = f + 1; U.f = f; U.pour = 0; openedNow = -1; H.message = '';
  };
  H.add = (f) => {
    H.touch(); const k = PLACE_ORDER_OF[f].find((i) => U.sorts[i] < 0); if (k === undefined) { H.message = 'full'; say('full'); return false; }
    H.select(f); U.sorts[k] = f; toPerch(k); return true;
  };
  const toPerch = (k) => {
    U.air = U.air.filter((i) => i !== k);
    if (U.air.length > 1) U.air.shift();
    U.perch[k] = U.air.length ? 1 - U.perch[U.air[0]] : 0;
    U.air.push(k);
  };
  H.take = (k) => {
    H.touch(); const f = U.sorts[k]; if (!(f >= 0) || U.knot) return false; if (U.stepNow < 4) { H.select(f); toPerch(k); }
    U.sorts[k] = -1; H.message = 'removed' + f; say('removed', f); return true;
  };
  H.fewer = (f) => {
    H.touch();
    const L = PLACE_ORDER_OF[f].filter((i) => U.sorts[i] === f), h = U.air.filter((i) => U.sorts[i] === f);
    const k = h.length ? h[h.length - 1] : L[L.length - 1];
    return k === undefined ? false : H.take(k);
  };
  H.arrange = () => {
    H.touch();
    if (!count()) { H.message = 'head'; say('head'); return false; } U.open = true;
    U.stepNow = 4;
    U.knot = false;
    U.air = [];
    H.message = '';
    return true;
  };
  H.tie = () => {
    H.touch();
    if (!count()) { H.message = 'head'; say('head'); return false; } U.open = true;
    U.stepNow = 5;
    U.knot = true;
    U.air = [];
    H.message = '';
    return true;
  };
  H.untie = () => { H.touch(); if (!U.knot) return false; U.knot = false; U.stepNow = 4; H.message = ''; return true; };
  H.fresh = () => { H.touch(); U.sorts.fill(-1); U.knot = false; U.air = []; U.text = ''; U.stepNow = 1; U.f = 0; U.open = true; H.message = ''; };
  H.write = (m) => { H.touch(); U.text = trim(m.replace(/\s+/g, ' '), LENGTH); if (U.stepNow < 4) H.arrange(); };
  H.rotateIt = (d) => {
    H.touch(); if (U.stepNow !== 2) return; U.turn += d; U.spin += Math.abs(d); if (U.spin >= Math.PI * 1.25) { U.spin = 0; H.add(1); }
  };
  H.pouring = (b) => { H.touch(); U.pouring = b && U.stepNow === 3; };
  H.amount = count;

  // ---------- what is on screen ----------
  const D = H.D = { slot: Array.from({ length: SEAT }, () => ({ f: 0, p: 0, q: 0, j: 0, seat: 0 })), g: [0, 0, 0], turn: [0, 0, 0], fewer: [1, 0, 0, 0], text: '' };
  let gap = 0; const move = (a, b, q) => { const f = b - a; gap = Math.max(gap, Math.abs(f)); return Math.abs(f) <= q ? b : a + Math.sign(f) * q; };
  const goal = () => {   // the target that follows from the visitor's choices
    const b = U.stepNow,
      T = { slot: U.sorts.map((f, k) => ({ f, p: f >= 0 ? 1 : 0, q: b >= 1 && b <= 3 && U.air.includes(k) ? 0 : 1, j: U.knot ? 1 : 0, seat: U.perch[k] })), o: U.open ? 1 : 0, tie: U.knot || !U.open ? 1 : 0, lie: U.open ? 0 : 1, g: [1, 2, 3].map((i) => b === i ? 1 : 0), c: b >= 4 ? 1 : 0, l: U.knot ? 1 : 0, text: U.text, dust: U.knot ? 1 : 0, over: b === 4 ? 1 : 0, pair: U.air.length > 1 ? 1 : 0, pour: 1 };
    T.pour = .72 + .28 * U.pour; T.fewer = [b === 0 ? 1 : 0, b >= 1 && b <= 3 ? 1 : 0, b === 4 ? 1 : 0, b === 5 ? 1 : 0]; return T;
  };
  const approach = (T, dt) => {
    gap = 0;
    D.slot.forEach((d, k) => {
      const m = T.slot[k], other = m.p > 0 && d.p > 0 && m.f !== d.f, absent = m.p <= 0 || other;
      if (absent && d.p > 0) {
        gap = 1;
        if (d.j > 0) d.j = move(d.j, m.j > 0 && !other ? 1 : 0, dt / .8);
        if (m.q < .5 && d.q > 0 && d.p === 1) d.q = move(d.q, 0, dt / .9);
        else d.p = move(d.p, 0, dt / 1.7);
        if (m.q < .5) d.seat = m.seat;
        return;
      }
      if (d.p === 0) { d.f = m.f; d.seat = m.seat; d.q = m.q >= .5 ? 1 : 0; d.j = 0; if (m.p <= 0) return; }
      if (d.q > .98) d.seat = m.seat; d.p = move(d.p, m.p, dt / 2.1);
      const q0 = d.p < .95 ? d.q : m.q; if (d.j > 0 && m.q < .5) d.j = move(d.j, 0, dt / .9); else d.q = move(d.q, q0, dt / 1.4);
      if (d.p < .95) gap = 1; if (d.q > .97 && d.p > .95) d.j = move(d.j, m.j, dt / 1.1); else if (m.j !== d.j) gap = 1;
    });
    // the lid only moves when the bow is out of the way
    const fallen = D.slot.every((d) => d.p === 0 || d.j > .85 || T.tie < .5);
    if (D.o !== T.o) {
      gap = 1; if (D.tie < .3 || (D.lie > .3 && D.lie < .7)) D.o = move(D.o, T.o, dt / 1.7); else if (T.tie > .5) D.lie = move(D.lie, .5, dt / 1.4);
    }
    else if (D.tie < .01) D.lie = T.lie; else if (T.tie > .5) D.lie = move(D.lie, T.lie, dt / 2);
    D.tie = move(D.tie, T.tie > .5 && !fallen ? Math.min(D.tie, T.tie) : T.tie, dt / (T.tie > D.tie ? 2.6 : 1.8));
    if (T.tie > .5 && !fallen) gap = 1;
    T.g.forEach((g, i) => { D.g[i] = move(D.g[i], g, dt / (g > D.g[i] ? 1.6 : 1.1)); });
    D.c = move(D.c, T.c, dt / 1.3);
    D.l = move(D.l, T.l, dt / 1.4);
    D.dust = move(D.dust, T.dust, dt / 1.6);
    D.over = move(D.over, T.over, dt / 1.2);
    D.pair = move(D.pair, T.pair, dt / .9);
    D.pour = move(D.pour, T.pour, dt / (U.pouring ? .25 : 1.2));
    const e = 1 - Math.exp(-dt * (calm < 1 ? 1.9 : 3.4));
    camT = camT.map((x, i) => x + (T.fewer[i] - x) * e);
    D.fewer = D.fewer.map((x, i) => x + (camT[i] - x) * e);
    gap = Math.max(gap, ...D.fewer.map((x, i) => Math.abs(x - T.fewer[i]) > .004 ? 1 : 0));
    // the text changes letter by letter
    if (D.text !== T.text) {
      gap = 1;
      recent += dt * 60;
      const n = Math.floor(recent);
      if (n > 0) {
        recent -= n;
        let m = D.text;
        for (let i = 0; i < n && m !== T.text; i++) {   // emoji are added and removed whole
          if (T.text.startsWith(m)) { let k = 0; for (const b of marks(T.text)) { k += b.length; if (k > m.length) break; } m = T.text.slice(0, k); } else m = marks(m).slice(0, -1).join('');
        }
        D.text = m;
      }
    } else recent = 0;
  };
  H.update = (s, isTyping = false) => {
    if (!s.live) {
      H.v = s.t;
      H.dt = 0;
      H.manual = false;
      started = false;
      connected = true;
      shift.fill(0);
      copyFrom(demo(s.t, sample, calm), s.t);
      H.busy = false;
      return D;
    }
    if (!started) { started = true; H.v = s.t; old = s.clock; clock = s.clock; }
    const dt = H.dt = Math.min(.06, Math.max(0, s.clock - old)); old = clock = s.clock;
    if (H.manual && clock - touched > (isTyping && U.text ? 90 : 25)) H.film();
    if (H.manual) {
      if (U.stepNow === 0 && openedNow >= 0 && clock - openedNow > 3.4) { U.stepNow = 1; U.f = 0; openedNow = -1; }
      if (U.pouring && U.stepNow === 3) {
        touched = clock;
        if (count() >= SEAT) { U.pouring = false; U.pour = 0; H.add(2); } else { U.pour += dt / 1.3; if (U.pour >= 1) { U.pour = 0; H.add(2); } }
      } else U.pour = Math.max(0, U.pour - dt * .8);
      if (U.spin && clock - touched > 3) U.spin = Math.max(0, U.spin - dt * 3);
      const bake = D.slot.reduce((a, d, k) => Math.max(a, U.air.includes(k) && U.sorts[k] >= 0 ? Math.sin(Math.min(1, d.p * 1.4) * Math.PI) : 0), 0),
        w = [.32 + 1.3 * bake, .22 + 1.2 * bake, .7];
      const T = goal();
      approach(T, dt);
      for (let i = 0; i < 3; i++) D.turn[i] += dt * w[i] * calm;
      D.turn[1] += U.turn;
      U.turn = 0;
      H.busy = gap > .002;
      H.v = U.stepNow === 0 && !U.open ? 0 : PHASE[U.stepNow] + 1;
      shift.forEach((_, i) => { shift[i] = D.turn[i] - demo(FREEZE[U.stepNow], sample, calm).turn[i]; }); return D;
    }
    if (!connected) {
      const N = demo(H.v, sample, calm);
      N.slot.forEach((d) => { if (!d.present) d.p = 0; });
      N.fewer = camWeight(H.v);
      approach(N, dt);
      D.turn = N.turn.map((x, i) => x + shift[i]);
      H.busy = true;
      if (gap < .012) { connected = true; H.busy = false; } return D;
    }
    H.v += dt; if (H.v >= TOTAL) { H.v -= TOTAL; shift.fill(0); } copyFrom(demo(H.v, sample, calm), H.v); H.busy = false; return D;
  };
  const copyFrom = (N, v) => {
    const s = D.slot;
    Object.assign(D, N);
    D.slot = s;
    N.slot.forEach((n, k) => { Object.assign(s[k], n); });
    D.fewer = camWeight(v);
    camT = [...D.fewer];
    D.turn = N.turn.map((x, i) => x + shift[i]);
  };
  copyFrom(demo(0, sample), 0);
  // the choice for the panel: the same shape in the demo and by hand
  H.choice = () => {
    const sorts = H.manual ? [...U.sorts] : demo(H.v, sample).slot.map((s) => s.present ? s.f : -1), n = sorts.filter((f) => f >= 0).length;
    return { sorts, amount: n, price: n * PRICE, flavor: [0, 1, 2].map((f) => sorts.filter((x) => x === f).length) };
  };
  H.phase = () => H.manual ? U.stepNow : demoPhase(H.v);
  H.isOpen = () => H.manual ? U.open : H.v > .5;
  H.isTied = () => H.manual ? U.knot : H.v > 29.4;
  H.text = () => H.manual ? U.text : D.text;
  H.waiting = () => {
    if (!H.manual) return null;
    if (!U.open) return 'open';
    if (U.stepNow === 0) return null;
    if (U.stepNow <= 3) return count() >= SEAT ? 'full' : ['raspberry', 'pistachio', 'chocolate'][U.stepNow - 1];
    if (U.stepNow === 4) return U.text ? 'tie' : 'greeting';
    return 'untie';
  };
  return H;
}
