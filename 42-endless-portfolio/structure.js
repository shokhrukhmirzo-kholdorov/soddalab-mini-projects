// Size and place of the frames: computed from time, title and arch width. The height of the plaque comes from the real lines of the text
import { phase, PX } from './state.js';
import { plaque, wordSpot, breadth } from './writing.js';
import { pane } from './photo.js';
import { lerp, ease } from '../shared/utils.js';

export const unit = (px) => 1.25 + (px - PX.narrow) * 0.002753,
  pixel = (w) => PX.narrow + (w - 1.25) / 0.002753;
const tall = (px) => lerp(2.62, 2.08, Math.min(1, Math.max(0, (px - PX.narrow) / (PX.wide - PX.narrow))));
const archBreadth = (m) => Math.min(3.05, Math.max(2.25, breadth(m) * 0.183 + 0.46));

// a word on its way to a new line fades halfway, so it never covers another word. u: the share of the way that is left
const soft = (u) => 4 * u * (1 - u);
// words glide to their new line and the plaque grows smoothly. film: the average of earlier moments, live: exponential
class Soft {
  constructor() {
    this.hp = 0;
    this.wa = 0;
    this.J = [];
    this.present = false;
  }
  live(L, dt) {
    const typed = L.m !== this.m;
    this.m = L.m;
    const N = wordSpot(L),
      k = this.present ? 1 - Math.exp(-dt * 9) : 1;
    this.hp = lerp(this.hp, L.h, k);
    this.present = true;
    this.J = N.map((n, i) => {
      const e = this.J[i],
        u = !e || typed ? 0 : e.k !== n.k ? 1 : (e.u || 0) * (1 - k) < 0.01 ? 0 : e.u * (1 - k);
      return e && (e.m === n.m || (Math.abs(e.m.length - n.m.length) < 2 && i === N.length - 1))
        ? { m: n.m, k: n.k, u, soft: soft(u), x: typed && Math.abs(e.y - n.y) < 0.02 ? n.x : step(lerp(e.x, n.x, k), n.x), y: step(lerp(e.y, n.y, k), n.y) }
        : n;
    });
    return this;
  }
  film(R, S = R) {
    // R: the plaque at earlier moments, S: the present text at earlier widths
    const N = S.map(wordSpot),
      b = N[0];
    this.hp = R.reduce((a, L) => a + L.h, 0) / R.length;
    this.present = false;
    this.J = b.map((n, i) => {
      let x = 0,
        y = 0,
        u = 0;
      for (const q of N) {
        const e = q[i] && q[i].m === n.m ? q[i] : n;
        x += e.x;
        y += e.y;
        if (e.k !== n.k) u += 1 / N.length;
      }
      return { m: n.m, k: n.k, soft: soft(u), x: x / N.length, y: y / N.length };
    });
    return this;
  }
}
const step = (a, b) => (Math.abs(a - b) < 0.002 ? b : a);

export function buildStructure() {
  const YA = new Soft(),
    YB = new Soft();
  let wa = 2.25,
    pxS = null,
    started = false;
  // the sizes of the frame for one moment
  const measure = (v, W0, px) => {
    const s = phase(v),
      wB = unit(s.sideBySide > 0 ? lerp(px, PX.narrow, s.sideBySide) : px),
      hB = tall(s.sideBySide > 0 ? lerp(px, PX.narrow, s.sideBySide) : px);
    return { s, W: lerp(lerp(2.2, W0, s.exit), wB, s.sh), H: lerp(lerp(3.28, 2.5, s.exit), hB, s.sh) };
  };
  const pxFilm = (v) => lerp(PX.wide, PX.narrow, ease(16.7, 18.9, v));
  return {
    YA,
    YB,
    // o: time, text, places of the words, cursor, selection, the plaque in editing or null, px: the visitor's width or null, live, dt, upright, P and the text of the demo
    tally(o) {
      const { v, P, upright } = o,
        seat = o.seat;
      let pxT = o.px ?? pxFilm(v);
      if (o.live) {
        const k = 1 - Math.exp(-o.dt * 5.5);
        if (!started) {
          wa = archBreadth(o.text);
          pxS = pxT;
          started = true;
        }
        wa = lerp(wa, archBreadth(o.text), k);
        pxS = Math.abs(pxT - pxS) < 0.5 ? pxT : lerp(pxS, pxT, o.px === null && !o.manual ? Math.max(k, 0.25) : k);
      } else {
        started = false;
        pxS = pxT;
        wa = 0;
        for (let j = 0; j < 8; j++) wa += archBreadth(o.filmText(v + 0.56 - j * 0.08)) / 8;
      }
      const single = lerp(pxS, PX.narrow, 0),
        { s, W, H } = measure(v, wa, single),
        y0 = s.sideBySide,
        editingA = o.inEdit === 'single' || o.inEdit === 'narrow';
      const Wl = lerp(W, Math.max(W, archBreadth(o.text)), s.exit * (1 - s.sh)),
        LA = plaque(o.text, Wl, H, seat, editingA ? o.cursor : -1);
      if (o.live) YA.live(LA, o.dt);
      else {
        const old = Array.from({ length: 6 }, (_, j) => {
          const w = v - (j + 1) * 0.06;
          return [w, measure(w, wa, pxFilm(w))];
        });
        YA.film(
          [LA, ...old.map(([w, q]) => plaque(o.filmText(w), q.W, q.H, seat))],
          [LA, ...old.map(([, q]) => plaque(o.text, q.W, q.H, seat))],
        );
      }
      const dock = ease(0.25, 0.95, s.sh),
        inside = 1 - s.exit * (1 - dock),
        e = s.exit * (1 - s.before),
        l1 = LA.f * 1.24 + 2 * LA.absent + 0.15,
        arch = 1 - s.sh,
        sunk = (1 - s.lift) * 4.6;
      const r1 = lerp(W / 2, 0.17, s.sh),
        rb = 0.17 * s.sh,
        sc = 1,
        widePx = Math.max(640, o.px !== null && o.px >= 640 ? pxS : PX.wide),
        Wk = unit(widePx),
        Wt = unit(PX.narrow);
      const total = Wk + Wt + 0.42,
        u1 = ease(0, 0.62, y0),
        u2 = ease(0.18, 1, y0);
      const raise = Math.max(0, YA.hp - 0.66); // the arch rises too, so a tall plaque does not touch the water
      const A = {
        raise,
        x: upright ? lerp(0, 0.5, u1) : lerp(0, total / 2 - Wt / 2, u1),
        y: lerp(lerp(0, 1.0 + raise, s.exit), 0.27, s.sh) - sunk,
        z: lerp(-0.12, 1.75, s.exit) + 0.85 * e,
        ry: 0.36 * e,
        sc,
        W,
        H,
        rt: r1,
        rb,
        arch,
        zz: -2.8 * e,
        L: LA,
        hp: YA.hp,
        places: YA.J,
        lx: 0,
        ly: lerp(-(YA.hp + 0.2), 0.1, inside),
        lz: lerp(0.4, 0.045, inside),
        lrx: -0.1 * (1 - inside),
        lry: -0.36 * (1 - inside),
        cursor: editingA ? o.cursorView : -1,
        choice: editingA ? o.choice : null,
        view: s.lift > 0.001,
      };
      const lt = lerp(0.05, 0.1 + YA.hp + 0.05, inside);
      A.o = pane(P, W, H, lt, lerp(0.05, l1, inside), arch, ease(1.2, 3.6, W));
      A.inside = inside;
      // the wide copy comes out from behind the phone view and moves beside it (above it on an upright screen)
      const wB = lerp(W * 0.9, Wk, u2),
        hB = lerp(H * 0.86, tall(widePx), u2),
        editingB = o.inEdit === 'wide',
        LB = plaque(o.text, wB, hB, seat, editingB ? o.cursor : -1);
      if (o.live) YB.live(LB, o.dt);
      else YB.film([LB]);
      const l1b = LB.f * 1.24 + 2 * LB.absent + 0.15;
      const B = {
        x: upright ? 0 : lerp(A.x, -total / 2 + Wk / 2, u1),
        y: upright ? lerp(0.4, 0.27 + 2.62 + 0.24, u1) - sunk : 0.27 + (1 - u2) * 0.16 - sunk,
        z: lerp(1.45, 1.7, ease(0.8, 1, y0)),
        ry: 0,
        sc: upright ? lerp(1, 0.8, y0) : 1,
        W: wB,
        H: hB,
        rt: 0.17,
        rb: 0.17,
        arch: 0,
        zz: 0,
        view: y0 > 0.004 && s.lift > 0.001,
        L: LB,
        hp: YB.hp,
        places: YB.J,
        lx: 0,
        ly: 0.1,
        lz: 0.045,
        lrx: 0,
        lry: 0,
        cursor: editingB ? o.cursorView : -1,
        choice: editingB ? o.choice : null,
        inside: 1,
      };
      B.o = pane(P, wB, hB, 0.15 + YB.hp, l1b, 0, ease(1.2, 3.6, wB));
      return {
        s,
        e,
        A,
        B,
        Q: { W, H, e, seam: s.seam, zr: A.zz, side: s.lift * ease(0.05, 0.5, e), view: s.seam < 0.999 && s.lift > 0.001 },
        Wk,
        Wt,
        total,
        px: s.sh > 0.5 ? pixel(W) : null,
      };
    },
  };
}
