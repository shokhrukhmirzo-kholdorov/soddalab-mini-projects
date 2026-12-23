// State of the visitor: text, choice, distance, ring turn. Untouched, the demo values are used
import { search, topId } from './catalog.js';
import { GATES, D0, namoyishD } from './path.js';

const typedAt = (v) => (v < 5 || v > 34.5 ? '' : v < 5.5 ? 'S' : 'Sa');
const demoActive = (v) => (v > 9.3 && v < 34.5 ? 0 : -1);
const demoTurned = (v) => (v > 33.2 && v < 35.5 ? -1.9 * Math.min(1, (v - 33.2) / .95) : 0);
const saturn = topId('saturn');

export function buildState(B) {
  const H = {
    text: '', result: [], active: -1, obj: saturn, dUser: null, turned: 0, owned: false, back: false, backFrom: 0,
    work: { focusField() {}, blurField() {} },
    takeOver() {   // taken over in the middle of the demo: go on from the state on screen
      B.touch(); if (H.owned) return;
      const v = B.v; H.owned = true; H.text = typedAt(v); H.result = search(H.text); H.active = demoActive(v); H.obj = saturn;
      H.dUser = v > 21 && v < 28 ? namoyishD(v) : null; H.turned = 0;
    },
    openGate(title) { B.touch(); for (const d of GATES) { B.proceed(d.title); if (d.title === title) break; } },
    onFocus() {
      if (B.v >= 14.9) return;
      H.takeOver(); if (B.v < 4.4) H.openGate('focus');
    },
    typeText(m) { H.takeOver(); if (B.v < 6) H.back = false; H.text = m; H.result = search(m); H.active = -1; H.openGate(H.result.length ? 'write' : 'focus'); },
    moveChoice(q) {
      H.takeOver(); const n = H.result.length; if (!n) return;
      H.active = H.active < 0 ? (q > 0 ? 0 : n - 1) : (H.active + q + n) % n; H.openGate('select');
    },
    select(i) { H.takeOver(); if (i === H.active) { H.fly(); return; } H.active = i; H.openGate('select'); },
    fly() {
      H.takeOver(); if (!H.result.length) return;
      if (H.active < 0) H.active = 0; H.obj = H.result[H.active]; H.dUser = null; H.turned = 0; H.openGate('enter'); H.work.blurField();
    },
    setDistance(d) { if (B.v < 18.6 || B.v > 28) return; H.takeOver(); H.dUser = Math.min(1, Math.max(0, d)); H.openGate('near'); },
    toDesk() { if (B.v < 18.6 || B.v > 28.2) return; H.takeOver(); H.openGate('desk'); },
    goBack() {   // to the search: flying back out of space, or from the desk through the lens
      H.takeOver(); if (H.back) return; H.back = true; H.backFrom = B.v;
      if (B.v >= 27.5) H.openGate('turnBack'); else { H.text = ''; H.result = []; H.active = -1; B.goTo(4.3); }
    },
    clean() { H.takeOver(); H.text = ''; H.result = []; H.active = -1; },

    // every frame: the values to show
    stateNow(v, live) {
      if (!live) return { text: typedAt(v), result: search(typedAt(v)), active: demoActive(v), obj: saturn, d: namoyishD(v), turned: demoTurned(v) };
      if (!B.manual && v < 1.8 && !H.back) Object.assign(H, { owned: false, text: '', result: [], active: -1, obj: saturn, dUser: null, turned: 0 });
      if (H.back && v < 6) {
        H.turned = 0; H.dUser = null; if (H.backFrom >= 27.5) { H.text = ''; H.result = []; H.active = -1; }
        if (B.waiting === 'focus') B.proceed('focus');
        if (v > 2 && v < 4.6) { H.back = false; H.work.focusField(); }
      }
      const user = B.manual || (H.owned && H.result.length > 0);
      if (!B.manual && user && v > 9.4 && v < 14.8) { if (H.active < 0) H.active = 0; H.obj = H.result[H.active]; }
      if (!user && v > 9.3 && v < 15) H.obj = saturn;
      const d = v < 20.9 ? D0 : B.manual ? H.dUser ?? (v < 21.2 ? D0 : namoyishD(v)) : namoyishD(v);
      return user
        ? { text: H.text, result: H.result, active: H.active, obj: H.obj, d, turned: B.manual ? H.turned : demoTurned(v) }
        : { text: typedAt(v), result: search(typedAt(v)), active: demoActive(v), obj: H.obj, d, turned: demoTurned(v) };
    },
  };
  return H;
}
