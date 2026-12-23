// State of the order: event time V + choices of the visitor -> values for the scene
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { CATALOG } from './order.js';

export const TOTAL = 38;
export const GATE = [
  ['size', 3.45], ['cloth', 5.1], ['cut', 9.6], ['lapel', 15.9], ['lapel2', 20.9], ['buttons', 22.6], ['buttons2', 28.0], ['bird', 30.4],
  ['newOrder', 34.6]
].map(([name, t]) => ({ name, t }));
const TIMES = { chest: 2.0, cloth: 5.15, cut: 9.65, lapel: 15.95, buttons: 22.65, opened: 30.45 },
  DEMO = { chest: 100, cloth: 'navy', cut: 'classic', lapel: 'peak', buttons: 'horn' };
const DG = { cloth: 'cloth', cut: 'cut', lapel: 'lapel', buttons: 'buttons' };
export const stepV = (v) => v < 4.4 || v > 36.9 ? 1 : v < 9.35 ? 2 : v < 15.4 ? 3 : v < 21.3 ? 4 : v < 28.4 ? 5 : 6;
export const BUILT_AT = 15.4;   // from here on the suit exists: steps open without moving time back
const widthOf = (c) => (c / 100 - 1) * .92;   // cm -> width factor

export function buildState() {
  const B = buildControls({ total: TOTAL, gate: GATE, calm: 25 }), H = {
    B, v: 0, clock: 0, choice: {}, viewing: null, opened: false, D: { k: 0, w: 0, l: 0 }, amount: 92,
    clothK: { a: 'navy', b: 'navy', p: 0 }, lapelK: { a: 'notch', b: 'notch', p: 0, bu: 0 }, buttonK: { a: 'horn', b: 'horn', p: 0 }, priceButton: null, hop: 0, round: 0,   // round: which order this is
  };
  let before = 0, shown = { cloth: 'navy', lapel: 'peak', buttons: 'horn' }, running = {}, turn = 0, turnHome = false, buttonWaits = false, D0 = null, hopTime = -9;
  H.take = (k) => H.choice[k] ?? (H.v >= TIMES[k] && H.v < 36.9 ? DEMO[k] : null);
  H.currentStep = () => H.viewing ?? stepV(H.v);
  H.reached = () => stepV(H.v);
  const clean = () => {
    H.choice = {};
    H.viewing = null;
    H.opened = false;
    shown = { cloth: 'navy', lapel: 'peak', buttons: 'horn' };
    running = {};
    turn = 0;
    turnHome = buttonWaits = false;
  };

  // ---------- actions of the visitor ----------
  H.touch = () => B.touch();
  H.setChest = (n) => {
    B.touch();
    H.choice.chest = n;
  };
  H.confirm = () => {
    B.touch();
    if (H.viewing) return H.resume();
    return B.proceed('size');
  };
  H.select = (k, id) => {
    B.touch();
    H.choice[k] = id;
    if (H.viewing) return;
    if (k === 'cut') {
      if (H.v < 9.62) {
        turnHome = true;
        if (H.v < 9.5) B.goTo(9.6);
      }
    }
    else if (k === 'lapel') {
      if (H.v < 15.96) {
        shown.lapel = id;
        B.proceed('lapel');
      } else if (H.v < 17.05) shown.lapel = id;
    }
    else if (k === 'buttons') { if (H.v < 22.65) buttonWaits = true; }
    else if (k === 'cloth') B.proceed(DG[k]);
  };
  H.proceed = () => {
    B.touch();
    if (H.viewing) return H.resume();
    if (H.v > 15.9 && H.v < 21.2) B.proceed('lapel2'); else if (H.v > 22.6 && H.v < 28.3) B.proceed('buttons2');
  };
  H.goTo = (n) => {   // go to a step
    B.touch();
    const y = H.reached();
    if (n > y) return;
    if (n === y) {
      H.viewing = null;
      return;
    }
    if (H.v >= BUILT_AT) {
      H.viewing = n;
      return;
    }
    H.viewing = null;
    B.goTo({ 1: 3.45, 2: 5.1, 3: 9.6 }[n]);
  };
  H.resume = () => {
    B.touch();
    H.viewing = null;
  };
  H.pressBird = () => {
    if (H.v < 29.3 || H.v > 34.9) return false;
    B.touch();
    H.viewing = null;
    H.opened = true;
    hopTime = H.clock;
    B.proceed('bird');
    return true;
  };
  H.newOrder = () => {
    B.touch();
    H.opened = false;
    H.viewing = null;
    if (!B.proceed('newOrder')) {
      B.proceed('bird');
      B.proceed('newOrder');
    }
  };

  // ---------- every frame ----------
  H.update = (s) => {
    const v = B.update(s), dt = s.live ? B.dt : 0;
    H.v = v;
    H.clock = s.clock;
    const T = s.clock;
    if (!s.live) clean();
    // new round: the docket opens at 36.9; a size typed after that stays when time returns to the start
    if (s.live && before <= 36.9 && v > 36.9) delete H.choice.chest;
    if (s.live && before > 35 && v < 3) {
      const typed = H.choice.chest;
      clean();
      if (typed) H.choice.chest = typed;
      H.round++;
    }
    before = v;
    if (!B.manual) H.viewing = null;
    if (v > 30.45 && v < 36.9) H.opened = H.opened || !B.manual || v > 30.5;
    if (v < 29) H.opened = false;
    H.waiting = B.waiting;
    // size and cut: smooth change
    const chestNow = H.choice.chest ?? lerp(92, 100, ease(1.5, 2.5, v) * (1 - ease(37.0, 37.8, v))), bc = CATALOG.cut[H.choice.cut ?? 'classic'],
      N = { k: widthOf(chestNow), w: bc.w, l: bc.l, amount: chestNow };
    if (!D0 || !s.live) D0 = { ...N }; else for (const k in N) D0[k] += (N[k] - D0[k]) * (1 - Math.exp(-dt * 5));
    H.D.k = D0.k;
    H.D.w = D0.w;
    H.D.l = D0.l;
    H.amount = D0.amount;
    H.chestCount = chestNow;
    // the color of the cloth spreads as a wave
    const clothNow = H.choice.cloth ?? 'navy';
    if (!running.cloth && shown.cloth !== clothNow) running.cloth = { a: shown.cloth, b: clothNow, t: T, place: v < 9.4 ? 0 : 1 };
    if (running.cloth) {
      const p = (T - running.cloth.t) / 1.7;
      H.clothK = { ...running.cloth, p: Math.min(1, p) };
      if (p >= 1) {
        shown.cloth = running.cloth.b;
        running.cloth = null;
      }
    } else H.clothK = { a: shown.cloth, b: shown.cloth, p: 0, place: 0 };
    // lapel: inside the event it follows V, later it refolds on a clock of its own
    const lapelNow = H.choice.lapel ?? 'peak', VY = (v - 15.95) / 2.7;
    if (VY <= 0) {
      running.lapel = null;
      H.lapelK = { a: 'notch', b: 'notch', p: 0 };
      if (v > 36.9 || v < 10) shown.lapel = 'peak';
    }
    else if (VY < 1) H.lapelK = { a: 'notch', b: shown.lapel, p: VY };
    else {
      if (!running.lapel && shown.lapel !== lapelNow && v < 34.9) running.lapel = { a: shown.lapel, b: lapelNow, t: T };
      if (running.lapel) {
        const p = (T - running.lapel.t) / 3.0;
        H.lapelK = { ...running.lapel, p: Math.min(1, p) };
        if (p >= 1) {
          shown.lapel = running.lapel.b;
          running.lapel = null;
        }
      } else H.lapelK = { a: shown.lapel, b: shown.lapel, p: 0 };
    }
    // the birds circle while they wait for a cut; after the choice the turn is completed to a full circle, then they land
    if (s.live && v > 9.3 && v < 9.7) {
      if (B.waiting === 'cut' && !turnHome) turn += dt * .95;
      else if (turnHome) {
        const n = Math.ceil(turn / 6.2832 - 1e-4) * 6.2832;
        turn = Math.min(n, turn + dt * Math.max(1.4, (n - turn) * 3.2));
        if (n - turn < 1e-3 && v > 9.5) {
          turn = 0;
          turnHome = false;
          B.proceed('cut');
        }
      }
    } else {
      turn = 0;
      if (v > 9.7) turnHome = false;
    }
    H.lapelK.bu = turn;
    // cycle of changing the buttons
    const buttonsNow = H.choice.buttons ?? 'horn';
    if (!running.buttons && shown.buttons !== buttonsNow && v > 22.2 && v < 34.9) running.buttons = { a: shown.buttons, b: buttonsNow, t: T, l: v < 23 ? 1.9 : 3.6 };
    if (running.buttons) {
      const p = (T - running.buttons.t) / running.buttons.l;
      H.buttonK = { ...running.buttons, p: Math.min(1, p) };
      if (p >= 1) {
        shown.buttons = running.buttons.b;
        running.buttons = null;
      }
    } else H.buttonK = { a: shown.buttons, b: shown.buttons, p: 0 };
    if (buttonWaits && !running.buttons && shown.buttons === buttonsNow && v >= 22.3) {
      buttonWaits = false;
      B.proceed('buttons');
    }
    H.priceButton = v >= 25.8 && v < 36.9 ? (running.buttons ? running.buttons.a : shown.buttons) : null;
    H.hop = Math.max(0, 1 - (T - hopTime) / .75);
    if (T < hopTime) H.hop = 0;
    H.hop = H.hop > 0 ? 1 - H.hop : 0;
    H.busy = !!(running.lapel || running.buttons || running.cloth);
    H.onScreen = { ...shown };
    return v;
  };
  return H;
}
