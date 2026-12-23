// State of the page: values of the user and values of the demo. Nothing is stored or sent.
import { readLength, euTop, row, recommendation } from './chart.js';
import { WRITE, SAMPLE_LEFT, SAMPLE_RIGHT } from './times.js';
import { clip } from './curve.js';
import { EN } from './text.js';

const scaling = (eu) => 1 + (eu - 42) * .0234;   // one size differs by about 6.7 mm
export function buildState(B) {
  const U = { leftSide: '', rightSide: '', choice: null, quantity: 1, cart: [], cartViewing: false };
  let Lc = 2.62, Lo = 2.67, sc = 1, kw = 0, leftMm = SAMPLE_LEFT, rightMm = SAMPLE_RIGHT, oldManual = false;
  const typedPart = ([a, b, m], v) => (EN ? m.replace(',', '.') : m).slice(0, Math.floor(clip((v - a) / (b - a)) * m.length + .001));
  const H = {
    U,
    get leftSide() { return readLength(U.leftSide); }, get rightSide() { return readLength(U.rightSide); },
    recommendation: () => recommendation(H.leftSide.mm && !H.leftSide.error ? H.leftSide.mm : 0, H.rightSide.mm && !H.rightSide.error ? H.rightSide.mm : 0),
    eu: () => U.choice ?? H.recommendation(),
    // tells up to which moment the data of the visitor is enough
    border: () => (H.eu() && (U.choice || H.recommendation()) ? 21.05 : H.leftSide.error ? 9.55 : 15.35),
    // the values shown by the panel and the scene
    appearance(v) {
      if (B.manual) return { manual: true, leftSideM: U.leftSide, rightSideM: U.rightSide, leftSide: H.leftSide, rightSide: H.rightSide, advised: H.recommendation(), choice: U.choice, eu: H.eu(),
        quantity: U.quantity, cart: U.cart };
      const c = typedPart(WRITE.leftSide, v), o = typedPart(WRITE.rightSide, v), C = c.length === 4 ? readLength(c) : { error: 'empty' },
        O = o.length === 4 ? readLength(o) : { error: 'empty' }, t = recommendation(C.mm, O.mm);
      return { manual: false, leftSideM: c, rightSideM: o, leftSide: C, rightSide: O, advised: t, choice: null, eu: t ?? 42, quantity: 1,
        cart: U.cart.length ? U.cart : v > 30.65 ? [{ eu: 42, quantity: 1 }] : [] };
    },
    // the sizes in the scene change smoothly; exact values in the frames of the demo
    stage(s) {
      if (B.manual) {
        const eu = H.eu(), q = eu && row(eu), mid = q ? Math.round((q.a + q.b) / 2) : 0;
        if (!H.leftSide.error) leftMm = H.leftSide.mm; else if (U.choice && B.v > 21.1) leftMm = mid;
        if (!H.rightSide.error) rightMm = H.rightSide.mm; else if (U.choice && B.v > 21.1) rightMm = mid;
      } else { leftMm = SAMPLE_LEFT; rightMm = SAMPLE_RIGHT; }
      const eu = B.manual ? H.eu() ?? 42 : 42, m = [leftMm / 100, rightMm / 100, scaling(eu), leftMm > rightMm ? 1 : 0],
        e = !s.live ? 1 : 1 - Math.exp(-B.dt * 5);
      Lc += (m[0] - Lc) * e; Lo += (m[1] - Lo) * e; sc += (m[2] - sc) * e; kw += (m[3] - kw) * e; oldManual = B.manual;
      return { Lc, Lo, sc, kw, leftMm, rightMm, eu };
    },
    toCart(eu, quantity) { const q = U.cart.find((x) => x.eu === eu); if (q) q.quantity = Math.min(9, q.quantity + quantity); else U.cart.push({ eu, quantity }); },
  };
  return H;
}
export { euTop };
