// Actions of the visitor: typing, choosing, confirming, the cart, dragging to rotate
import { clip } from './curve.js';
import { M } from './text.js';

export function buildAction({ B, H }) {
  const U = H.U; let P = null, twisting = 0, target = 0, speed = 0, drag = null, returning = 0;
  // stepping in during the demo: goes back to the phase that the entered data allows
  const stepIn = () => { const edi = B.manual; B.touch(); if (!edi) { const c = H.border(); if (B.v > c && !(U.cart.length && B.v > 30.7)) B.present(c); } };
  const backward = () => { if (B.v > 21.15) B.present(Math.min(20.95, H.border())); };
  const A = {
    connect(p) { P = p; },
    contact() { stepIn(); U.cartViewing = false; },
    finding() { stepIn(); U.cartViewing = false; if (B.v > 34) B.present(3.4); B.proceed('opening');
      if (matchMedia('(pointer: fine)').matches) setTimeout(() => P.focusOn('leftSide'), 700); },
    typed(n, m) { stepIn(); U[n] = m; U.choice = null; backward(); },
    select(eu) { stepIn(); U.choice = eu === H.recommendation() ? null : eu; backward(); },
    confirm() { stepIn(); if (!H.eu()) { P.focusOn(H.leftSide.error ? 'leftSide' : 'rightSide'); return; } U.quantity = 1; if (B.waiting === 'confirm') B.proceed('confirm');
      else if (B.v < 21.3) B.present(21.2); },
    change() { stepIn(); U.cartViewing = false; backward(); },
    quantity(d) { stepIn(); U.quantity = clip(U.quantity + d, 1, 9); },
    add() { stepIn(); const eu = H.eu(); if (!eu || B.v < 28.4) return; H.toCart(eu, U.quantity); U.quantity = 1; if (!B.proceed('cart')) B.present(30.8); },
    erase(eu) { stepIn(); U.cart = U.cart.filter((x) => x.eu !== eu); if (!U.cart.length && !U.cartViewing) U.cartViewing = true; },
    more() { stepIn(); const viewing = U.cartViewing; U.cartViewing = false;
      if (viewing) { if (!H.eu() && B.v < 3.3) B.proceed('opening'); else if (B.v > 30.7) B.present(H.eu() ? 29.7 : 9.5); return; } U.leftSide = U.rightSide = '';
      U.choice = null; P.clean(); if (!B.proceed('finale')) B.present(33.95); },
    openCart() { stepIn(); U.cartViewing = !U.cartViewing; },
    frame(s) {   // every frame
      if (!s.live) { twisting = target = speed = 0; return; }
      if (B.manual) { if (B.waiting === 'leftSide' && !H.leftSide.error) B.proceed('leftSide'); if (B.waiting === 'rightSide' && !H.rightSide.error) B.proceed('rightSide'); }
      else U.cartViewing = false;
      if (!drag) { target += speed * B.dt; speed *= Math.exp(-B.dt * 3); if (s.clock > returning) target *= Math.exp(-B.dt * .9); }
      twisting += (target - twisting) * (1 - Math.exp(-B.dt * 14)); A.clock = s.clock; if (drag) returning = s.clock + 5;
    },
    twisting: () => twisting,
    connectStage(k) {
      k.tabIndex = 0; k.setAttribute('role', 'img');
      k.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, n: target, t: performance.now() }; speed = 0; });
      addEventListener('pointermove',
        (e) => { if (!drag || e.pointerId !== drag.id) return; const t = performance.now(), y = drag.n + (e.clientX - drag.x) * .0085;
          speed = clip((y - target) / Math.max(.008, (t - drag.t) / 1000), -4, 4) * .5; drag.t = t; target = y; if (B.manual) B.touch(); });
      for (const n of ['pointerup', 'pointercancel']) addEventListener(n,
        () => { if (drag) { const a = Math.round(target / (2 * Math.PI)) * 2 * Math.PI; target -= a; twisting -= a; drag = null;
          returning = (A.clock || 0) + 4; } });
      k.addEventListener('keydown',
        (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); target += d * .35; returning = (A.clock || 0) + 5;
          if (B.manual) B.touch(); });
      k.setAttribute('aria-label', M.stage);
    },
  };
  return A;
}
