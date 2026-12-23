// Time and actions: the demo loops by itself; when a visitor steps in, the very same auction passes into their hands
import { newAuction, offer, move, leader, price, lowestBid, ownBid, HEAD, STEP, MOST, TIME } from './auction.js';
import { TOTAL, T, demoAuction, demoPrice, appearanceV } from './script.js';

const CALM = 25, VIEWING = 8, clock = () => performance.now() / 1000;
const step = (n) => Math.min(MOST, Math.max(HEAD, Math.round(n / STEP) * STEP));
export function buildControls() {
  let started = false, old = 0, t0 = 0, touched = 0, endedOne = 0, round = -1;
  const B = {
    v: 0, dt: 0, heritage: null, manual: false, live: false, h: newAuction(0), e: 0, slider: HEAD, unsnapped: HEAD, lock: false, appearance: 'lot', finished: false, message: null, swapped: 0,
    // the visitor touched: the auction of the demo goes on from exactly this state (no jump)
    touch() {
      touched = clock();
      if (B.manual || !B.live) return;
      if (B.v >= T.wayBack) { B.begin(); return; }
      readDemo(B.v); t0 = clock() - B.v; endedOne = B.v >= TIME ? t0 + TIME : 0; B.h = structuredClone(B.h); B.manual = true; B.swapped++;
    },
    begin() {   // a new auction: 35 seconds, 800,000 UZS
      const t = clock();
      if (!B.manual) B.swapped++;
      B.heritage = null; round++; touched = t0 = t; endedOne = 0; B.h = newAuction(round);
      Object.assign(B, { manual: true, e: 0, slider: HEAD, unsnapped: HEAD, lock: false, appearance: 'lot', finished: false, message: null });
    },
    // price slider and lever: a choice only, no bid is sent
    slide(n, exact = null) {
      B.touch(); if (B.finished || !Number.isFinite(+n)) return;
      B.slider = step(+n); B.unsnapped = exact ?? B.slider; B.message = null; B.appearance = 'auction';
      if (B.slider !== ownBid(B.h, 'you') || exact !== null) B.lock = false;
    },
    view(title) { B.touch(); B.appearance = title; },
    approve() {   // the only way to send a bid
      B.touch(); B.e = clock() - t0;
      const n = B.slider, j = offer(B.h, B.e, n);
      B.message = j; if (j !== 'finished') B.appearance = 'auction';
      if (j === 'ok') { B.lock = true; B.unsnapped = n; }
      return j;
    },
    remaining: () => Math.max(0, TIME - B.e),
    update(s) {
      if (!s.live) { B.live = B.manual = false; B.v = s.t; B.dt = 0; started = false; readDemo(B.v); return B.v; }
      const t = clock();
      if (!started) { started = true; B.v = s.t; old = t; }
      B.live = true; const dt = Math.max(0, t - old); old = t; if (dt > 2) oldView = t;   // a page that was paused for long still gets time to show the result
      B.dt = Math.min(.06, dt);
      if (!B.manual) { B.v = (B.v + dt) % TOTAL; readDemo(B.v); return B.v; }   // the demo runs in real seconds too
      B.e = t - t0; const before = B.h.offers.length; move(B.h, B.e);
      if (B.h.offers.length > before) B.message = null;
      if (!B.finished && B.e >= TIME) { B.finished = true; if (B.message !== 'finished') B.message = null; endedOne ||= t0 + TIME; B.appearance = 'finale'; B.slider = B.unsnapped = Math.max(HEAD, ownBid(B.h, 'you')); }
      if (B.finished && t - touched > CALM && t - Math.max(endedOne, oldView) > VIEWING) { B.heritage = B.h; B.manual = false; B.v = T.wayBack; B.swapped++; readDemo(B.v); }
      return B.v;
    },
    state: () => ({ price: price(B.h), leader: leader(B.h), lowestBid: lowestBid(B.h) }),
  };
  let oldView = 0; document.addEventListener('visibilitychange', () => { if (!document.hidden) oldView = clock(); });   // the result stays visible after coming back
  function readDemo(v) {
    const q = v > T.wayBack + 1; if (q || v < T.wayBack) B.heritage = null;
    Object.assign(B, { h: demoAuction(v), e: q ? 0 : Math.min(v, TIME), unsnapped: demoPrice(v), slider: step(demoPrice(v)), lock: v >= T.confirm && v < T.wayBack + .5, appearance: appearanceV(v), finished: v >= TIME && !q, message: null });
    // coming back from the visitor's auction: the screen closes their own result, not the one of the demo
    if (B.heritage) { B.h = B.heritage; B.slider = Math.max(HEAD, ownBid(B.h, 'you')); }
  }
  return B;
}
