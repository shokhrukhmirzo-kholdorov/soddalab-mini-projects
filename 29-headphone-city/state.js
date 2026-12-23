// State: the demo (a pure function of time) or the choices of the visitor. The 3D values move smoothly towards this state
import { LOCKER, SAMPLE_LOCKER } from './data.js';

export const TOTAL = 37, IDLE = 25;
export const V = { open: 1.0, checkout: 3.6, courier: 4.7, pickup: 9.4, continue1: 14.9, locker: 18.4, continue2: 20.8, payment: 22.9, continue3: 27.7, confirm: 28.9, finish: 34.9 };
const fresh = () => ({ stepNow: 0, basket: false, deliveryBy: null, timeSlot: null, locker: null, payment: null, sent: false });

// ---------- demo ----------
export function demoState(t) {
  const h = fresh(); if (t >= V.finish + .5) return h;
  h.basket = t >= V.open; h.stepNow = t < V.checkout ? 0 : t < V.continue1 ? 1 : t < V.continue2 ? 2 : t < V.continue3 ? 3 : 4;
  h.deliveryBy = t < V.courier ? null : t < V.pickup ? 'courier' : 'pickup';
  if (t >= V.locker) h.locker = SAMPLE_LOCKER; if (t >= V.payment) h.payment = 'payLater'; h.sent = t >= V.confirm; return h;
}
const PRESSES = { open: 'cta', checkout: 'cta', courier: 'courier', pickup: 'pickup', continue1: 'cta', locker: 'locker', continue2: 'cta', payment: 'payLater', continue3: 'cta', confirm: 'cta' };
export const pressAt = (t) => { for (const n in PRESSES) if (t > V[n] - .22 && t < V[n] + .1) return PRESSES[n]; return null; };

const ch = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
// path: the way of the headphones. 0 in the basket, 1 above the basket, 2 on the slab, 3 above the box, 4 in the box, 5 wrapped, 6 arrived
const PATH = [[0, 0], [1.0, 0], [2.6, 1], [3.7, 1], [5.4, 2], [20.9, 2], [22.6, 3], [23.3, 3], [24.7, 4], [27.0, 5], [28.95, 5], [31.2, 6], [99, 6]];
const piece = (t, q) => { for (let i = 1; i < q.length; i++) if (t < q[i][0]) return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * ch(t, q[i - 1][0], q[i][0]); return q.at(-1)[1]; };
// kg/kb growth/break-up of the courier road, sc scooter, yg mint road, pk locker cabinet, bk station, e doors, tn/tm/tf coin, fo lanterns
export function demo(t) {
  return {
    road: t < 35.6 ? piece(t, PATH) : 0, kg: t < 12.2 ? ch(t, 5.4, 7.7) : 0, kb: t < 12.2 ? ch(t, 9.7, 12.2) : 0, sc: t < 36.2 ? ch(t, 6.7, 10.5) : 0,
    yg: ch(t, 10.3, 12.9) * (1 - ch(t, 35.3, 36.7)), pk: ch(t, 10.2, 12.6) * (1 - ch(t, 35.6, 36.95)), bk: ch(t, 15.3, 17.9) * (1 - ch(t, 35.5, 36.9)),
    e: LOCKER.map((_, i) => i === SAMPLE_LOCKER ? ch(t, V.locker + .1, V.locker + 1.2) * (1 - ch(t, V.finish, V.finish + .6)) : 0),
    tn: t < 36.2 ? ch(t, V.payment + .1, V.payment + 1.7) : 0, tm: 0, tf: t < 36.2 ? ch(t, 28.95, 31.4) : 0, fo: 1.5,
  };
}
// camera: when, to which shot, in how many seconds
const SHOTS = [[-9, 'basket', 1], [3.75, 'courier', 1.9], [9.5, 'pickup', 1.7], [15.0, 'station', 2.0], [20.9, 'box', 1.9], [29.0, 'locker', 2.2], [35.1, 'basket', 1.85]];
export function demoShot(t) {
  let i = SHOTS.length - 1; while (SHOTS[i][0] > t) i--;
  return { a: SHOTS[Math.max(0, i - 1)][1], b: SHOTS[i][1], k: i ? ch(t, SHOTS[i][0], SHOTS[i][0] + SHOTS[i][2]) : 1 };
}

// ---------- visitor ----------
const FAST = { kg: .43, kb: .42, sc: .27, yg: .42, pk: .45, bk: .42, e: 1, tn: .66, tm: .8, tf: .42, fo: 2 }, PATH_SPEED = [.62, .55, .60, .72, .44, .44];
const stepBy = (x, m, q) => Math.abs(m - x) <= q ? m : x + Math.sign(m - x) * q;

export class State {
  constructor() { Object.assign(this, { v: 0, manual: false, h: fresh(), p: demo(0), shot: { a: 'basket', b: 'basket', k: 1 }, freeze: 0, clearing: false, inSync: true, scM: 0, lockerPlace: SAMPLE_LOCKER, clock: 0, touchedAt: -1e9, hasStarted: false }); }
  get state() { return this.manual ? this.h : demoState(this.v); }
  touch() {
    this.touchedAt = this.clock; if (this.manual) return;
    this.h = demoState(this.v); this.manual = true; this.inSync = false; this.scM = this.p.sc > 0 ? 1 : 0; if (this.p.road >= 6 && !this.h.sent) this.clearing = true;
  }
  // choices change the state at once
  deliveryBy(u) { this.touch(); const h = this.h; if (h.sent) return; h.deliveryBy = u; if (h.stepNow > 1) h.stepNow = 1; }
  timeSlot(i) { this.touch(); if (!this.h.sent) this.h.timeSlot = i; }
  locker(i) { this.touch(); if (this.h.sent || LOCKER[i].taken) return false; this.h.locker = i; return true; }
  payment(m) { this.touch(); if (this.h.sent) return; if (this.p.tn < .02) this.p.tm = m === 'payNow' ? 1 : 0; this.h.payment = m; }
  isReady(b) { const h = this.state; return [h.basket, !!h.deliveryBy, h.deliveryBy === 'pickup' ? h.locker !== null : h.timeSlot !== null, !!h.payment, true][b]; }
  canGo(b) { if (this.state.sent) return false; for (let i = 0; i < b; i++) if (!this.isReady(i)) return false; return true; }
  goTo(b) { this.touch(); if (this.canGo(b)) this.h.stepNow = b; }
  mainAction() {
    this.touch(); const h = this.h; if (h.sent) return this.newOrder();
    if (h.stepNow === 0 && !h.basket) { h.basket = true; return; }
    if (h.stepNow === 4) { if (!this.canGo(4)) return; h.sent = true; if (h.locker !== null) this.lockerPlace = h.locker; return; }
    this.goTo(h.stepNow + 1);
  }
  newOrder() { this.touch(); this.h = fresh(); if (this.p.road > 5) this.clearing = true; }
  // after a long pause the demo goes on from the moment that matches this step
  resumeDemo() {
    const h = this.h, P = h.deliveryBy === 'pickup'; if (this.clearing) return;
    if (h.sent) { this.newOrder(); this.touchedAt = this.clock - IDLE + 5; return; }
    this.v = [h.basket ? 2.7 : 0, !h.deliveryBy ? 4.2 : P ? 13 : 7.9, !P ? 7.9 : h.locker === null ? 17.9 : 20, !P ? 7.9 : h.payment ? 27 : 22.6, P ? 27.9 : 7.9][h.stepNow]; this.manual = false; this.inSync = false;
  }
  move(n, m, k = 1) { this.p[n] = stepBy(this.p[n], m, FAST[n] * k * this.dt); }
  movePath(m, k = 1) { const p = this.p, i = Math.max(0, Math.min(5, Math.floor(p.road - (m < p.road ? 1e-6 : 0)))); p.road = stepBy(p.road, m, PATH_SPEED[i] * k * this.dt); }
  moveDoors(f, k = 1) { this.p.e = this.p.e.map((x, i) => stepBy(x, f(i), FAST.e * k * this.dt)); }
  // the camera moves smoothly into a new shot from wherever it is
  moveTo(b) { if (this.shot.b !== b || !this.shot.oz) { this.shot = { a: 'freeze', b, k: 0, oz: true }; this.freeze++; } this.shot.k = Math.min(1, this.shot.k + this.dt / 1.9); }

  update(s) {
    if (!s.live) { Object.assign(this, { manual: false, inSync: true, clearing: false, v: s.t, p: demo(s.t), shot: demoShot(s.t), lockerPlace: SAMPLE_LOCKER, hasStarted: false }); return; }
    if (!this.hasStarted) Object.assign(this, { hasStarted: true, v: s.t, clock: s.clock, touchedAt: -1e9 });
    this.dt = Math.min(.06, Math.max(0, s.clock - this.clock)); this.clock = s.clock;
    if (this.manual && this.clock - this.touchedAt > IDLE) this.resumeDemo();
    this.manual ? this.inManual() : this.inDemo();
  }
  inDemo() {
    this.v += this.dt; if (this.v >= TOTAL) this.v -= TOTAL;
    const n = demo(this.v), kd = demoShot(this.v); if (this.v < 28) this.lockerPlace = SAMPLE_LOCKER;
    if (this.inSync) { this.p = n; this.shot = kd; return; }
    for (const k in FAST) if (k !== 'e') this.move(k, n[k], 1.7); this.movePath(n.road, 1.7); this.moveDoors((i) => n.e[i], 1.7); this.moveTo(kd.b);
    this.inSync = this.shot.k >= 1 && kd.k >= 1 && Object.keys(n).every((k) => k === 'e' ? n.e.every((x, i) => x === this.p.e[i]) : n[k] === this.p[k]);
  }
  inManual() {
    const { p, h } = this, K = h.deliveryBy === 'courier', P = h.deliveryBy === 'pickup', b = h.stepNow;
    if (this.clearing) {   // new order: the locker closes, the camera leaves, then new headphones wait in the basket
      this.moveDoors(() => 0, 1.6); this.moveTo('basket');
      if (p.e.every((x) => x === 0) && this.shot.k > .55) { p.road = p.tn = p.tf = p.tm = 0; this.clearing = false; } return;
    }
    const landed = p.road >= 1.98;   // the headphones have landed on the slab
    if (K) {
      if (p.kb >= 1) p.kb = p.kg = 0;
      if (p.kb > 0) this.move('kb', 0);
      else if (landed && p.yg < .2 && p.bk < .05) { const e = p.kg; this.move('kg', 1); if (e < 1 && p.kg === 1) this.scM = p.sc > .5 ? 0 : 1; }
    } else if (p.kg > 0) {   // the scooter gets off the road first, then the road breaks up behind it
      this.scM = p.sc > 0 ? 1 : 0; this.move('kb', p.sc > 0 && p.sc < 1 ? Math.max(p.kb, p.sc * .75 - .1) : 1); if (p.kb >= 1) p.kg = p.kb = 0;
    }
    if (h.sent && K) this.scM = 1;
    if (p.kg === 1 || p.sc > 0) this.move('sc', this.scM);
    const yp = P && landed && (p.kg === 0 || p.kb > .3); this.move('yg', yp ? 1 : P && b >= 3 ? p.yg : 0);
    this.moveDoors((i) => P && b >= 2 && h.locker === i && p.pk > .95 ? 1 : 0);
    this.move('pk', yp ? 1 : P || p.e.some((x) => x > .02) ? p.pk : 0); this.move('bk', P && b >= 2 && p.kg === 0 ? 1 : 0);
    // coin: stays outside for "pay on collection", drops into the box before it closes for "pay now"
    const on = h.payment === 'payNow' ? 1 : 0, opened = p.road <= 4.02;
    if (h.payment && b >= 3) { if (p.tm !== on) { if (opened) this.move('tm', on); } else if (p.road >= 2.98) this.move('tn', 1); } else this.move('tn', 0);
    const inPlace = !h.payment || (p.tm === on && (p.tn === 1 || !on));
    let y = [h.basket ? 1 : 0, 2, 2, h.payment ? 5 : 3, h.sent ? 6 : 5][b]; if (y > 4 && !inPlace) y = 4; this.movePath(y);
    this.move('tf', h.sent && p.road > 5 ? 1 : 0); this.move('fo', h.timeSlot === null || !K ? 1.5 : h.timeSlot === 0 ? 3.4 : .12);
    // even after a quick confirmation the camera waits until the box is wrapped, then leaves together with it
    this.moveTo(b === 0 ? 'basket' : b === 1 ? (P ? 'pickup' : 'courier') : b === 2 ? (P ? 'station' : 'house') : h.sent && p.road >= 5 ? (P ? 'locker' : 'atHome') : 'box');
  }
  // has the box really landed (not counted while the old order is still being cleared)
  get arrived() { return this.state.sent && this.p.road >= 6 && !this.clearing; }
  get waiting() { if (!this.manual) return null; const h = this.h; return h.sent ? 'fresh' : ['basket', 'deliveryBy', h.deliveryBy === 'pickup' ? 'locker' : 'timeSlot', 'payment', 'confirm'][h.stepNow]; }
}
