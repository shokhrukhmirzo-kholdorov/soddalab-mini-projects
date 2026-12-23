// Visitor state and story: department, craft, exhibit, opening of the pattern, petal. The scene and the panel read from here.
import { buildControls } from './controls.js';
import { ease } from '../shared/utils.js';
import { DEPARTMENTS, POTTERY, PLACES } from './data.js';

export const TOTAL = 36, T = { menu: 3.9, department: 9.1, exhibit: 18.4, flower: 21.7, goBack: 27.7 };
const SAMPLE = { department: POTTERY, craft: 0, exhibit: 28 };
const smooth = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));

export function buildState(calm) {
  const B = buildControls({ total: TOTAL, curtain: calm ? [[13.2, 15.6], [29.2, 33]] : null, gate: Object.entries(T).map(([title, t]) => ({ title, t })) });
  let wait = null, waitE = null, G = null, opening = 0, journey = false, keepsake = 0, queue = false;
  const H = {
    B, v: 0, department: POTTERY, craft: 0, exhibit: SAMPLE.exhibit, k: { a: [POTTERY, 0], b: [POTTERY, 0], p: 1 },
    above: Array(7).fill(0), active: -1, unfolded: -1, ray: -1, rayK: 0, unfold: 0, keepsake: 0, over: false, pressedOne: -1,
    get journey() { return journey; }, drawn: () => true,       // drawn(department, craft): given by the scene
    // the department and craft needed soon
    get wanted() { return wait ? [wait[0], wait[1]] : H.k.p < 1 ? H.k.b : [H.department, H.craft]; }, get putFlower() { return G; },
    touch: () => B.touch(),
    indoors: () => H.v > 14.6 && H.v < 31,
    inHall: () => H.v > 15.2 && H.v < 21.2,
    onTable: () => H.v >= 21.2 && H.v < 28.1,
    menuOpened: () => H.over || (H.v > 4.1 && H.v < 9.35),

    // ---------- menu ----------
    menu(open) {
      B.touch();
      const present = H.menuOpened();
      if (open === undefined) open = !present;
      if (open === present && !(open && H.v < T.menu)) return;
      if (H.v >= 9.35 && H.v < 33) {
        H.over = open;
        H.unfolded = open ? H.department : -1;
        H.active = -1;
        return;
      }
      if (open) {
        H.unfolded = -1;
        H.active = -1;
        if (H.v > 33) B.goTo(TOTAL - .02);
        queue = !B.continued('menu');
      } else B.goTo(1.2);
    },
    toggleSection(i) {
      B.touch();
      H.unfolded = H.unfolded === i ? -1 : i;
      H.active = i;
    },
    gaze(i) { H.active = i; },
    select(b, d = 0) {
      B.touch();
      H.over = false;
      H.active = b;
      if (H.v <= 9.32) {
        put(b, d);
        H.unfolded = b;
        if (H.v < T.menu) B.continued('menu');
        else B.continued('department');
        wait = H.v < T.menu ? [b, d] : null;
        return;
      }
      if (b === H.department && H.v < 28) {
        if (H.v < 21) swap(b, d);
        else {
          wait = [b, d, 'innermost'];
          B.goTo(17);
        }
        if (H.v >= T.exhibit - .1 && H.v < 21 && !wait) B.goTo(17);
        return;
      }
      wait = [b, d];
      B.goTo(8.9);
    },

    // ---------- hall ----------
    look(i) {
      B.touch();
      H.ray = (i + PLACES) % PLACES;
    },
    obtain(i) {
      B.touch();
      if (H.v < 14.6 || H.v > 27.9) return false;
      H.ray = i;
      if (H.v <= T.exhibit + .08) {
        H.exhibit = i;
        G = null;
        return B.continued('exhibit');
      }
      if (i === H.exhibit && H.v > T.exhibit) return true;
      waitE = i;
      B.goTo(T.exhibit - .05);
      return true;
    },
    other() {
      G = null;
      B.goTo(17.2);
    },
    // ---------- pattern ----------
    open(x) {
      B.touch();
      if (H.v < 21) return;
      G = Math.min(1, Math.max(0, x));
      B.continued('flower');
    },
    pressFlower() {
      if (H.v < 21 || H.v > 28) return false;
      H.open(H.unfold > .5 ? 0 : 1);
      return true;
    },
    // ---------- return: "Museum" in the menu ----------
    museum() {
      B.touch();
      H.over = false;
      wait = waitE = null;
      if (H.v < 21) B.goTo(H.v < 1.5 ? 0 : .6);
      else if (H.v < 28.2) {
        G = H.unfold;
        B.goTo(28.2);
      }
    },

    update(s) {
      const v = H.v = B.update(s), dt = s.live ? B.dt : 0, film = !B.manual;
      if (queue && v < T.menu) queue = !B.continued('menu');
      if (!s.live) {
        Object.assign(H, { department: POTTERY, craft: 0, exhibit: SAMPLE.exhibit, k: { a: [POTTERY, 0], b: [POTTERY, 0], p: 1 }, over: false });
        wait = waitE = G = null;
        journey = false;
      }
      if (wait) {
        if (wait[2]) {
          if (v < 17.6) {
            swap(wait[0], wait[1]);
            wait = null;
          }
        } else if (v <= 9.1 && v > T.menu - .02) {
          put(wait[0], wait[1]);
          H.unfolded = H.active = wait[0];
          if (!B.busy() && B.continued('department')) wait = null;
        }
      }
      if (waitE !== null && v <= T.exhibit) {
        H.exhibit = waitE;
        G = null;
        if (!B.busy()) {
          B.continued('exhibit');
          waitE = null;
        }
      }
      // the demo goes back to its own choice only when nobody can see it
      if (film) {
        H.over = false;
        wait = waitE = null;
        if (v < 9 && (H.department !== POTTERY || H.craft)) put(POTTERY, 0);
        if (v < 18 || v > 31) H.exhibit = SAMPLE.exhibit;
        if (v < 21 || v > 30) G = null;
        const f = v > 6.3 && v < 7.2 ? 2 : v >= 7.2 && v < 9.4 ? POTTERY : -1;
        H.active = f;
        H.unfolded = v > 7.7 && v < 9.6 ? POTTERY : -1;
        H.ray = v > 16.4 && v < 17.4 ? 23 : v >= 17.4 && v < 18.7 ? SAMPLE.exhibit : -1;
      } else if (v < 21 || v > 30) {
        if (v < 20.5 || v > 30) G = null;
      }
      H.pressedOne = film && v > 8.75 && v < 9.2 ? 0 : -1;
      if (dt && (H.k.p > 0 || H.drawn(...H.k.b))) H.k.p = Math.min(1, H.k.p + dt / 1.7);
      // the lit department and places
      const w = (a, b, c, d) => ease(a, b, v) * (1 - ease(c, d, v)), f2 = w(6.3, 6.7, 7.05, 7.35), f3 = w(7.1, 7.5, 9.2, 9.7);
      for (let i = 0; i < 7; i++) {
        const m = film ? (i === 2 ? f2 : i === POTTERY ? f3 : 0) : (H.active >= 0 ? H.active : H.unfolded) === i ? 1 : 0;
        H.above[i] = s.live ? smooth(H.above[i], m, dt, 9) : m;
      }
      const nk = film ? Math.max(w(16.4, 16.7, 17.2, 17.4), w(17.4, 17.8, 18.5, 18.8)) : H.ray >= 0 && v < T.exhibit + .3 ? 1 : 0;
      H.rayK = s.live ? smooth(H.rayK, nk, dt, 8) : nk;
      // opening of the pattern: from the slider if it is used, otherwise from the story
      const demoOpening = ease(21.9, 26.0, v), close = 1 - ease(28.0, 30.0, v), m = (G === null ? demoOpening : G * ease(21, 21.6, v));
      opening = s.live ? (G === null && Math.abs(opening - m) < .02 ? m : smooth(opening, m, dt, G === null ? 5 : 4)) : m;
      H.unfold = Math.min(opening, 1) * close;
      H.travel = ease(18.7, 20.8, v) * (1 - ease(28.6, 30.3, v));
      H.table = ease(18.6, 20.3, v) * (1 - ease(29.0, 30.5, v));
      // the petal left from the journey
      if (v > 15.5 && v < 31) journey = true;
      const nv = ease(31.9, 33.9, v) * (1 - ease(34.7, 35.9, v));
      if (!s.live) keepsake = nv;
      else if (film) keepsake = Math.abs(keepsake - nv) < .05 ? nv : keepsake + Math.sign(nv - keepsake) * Math.min(Math.abs(nv - keepsake), dt / 1.6);
      else if (v > 14.6 && v < 31.8) keepsake = 0;
      else if (journey) keepsake = Math.min(1, keepsake + dt / 2.1);
      H.keepsake = keepsake;
      return v;
    },
  };
  function put(b, d) {
    H.department = b;
    H.craft = d;
    H.k = { a: [b, d], b: [b, d], p: 1 };
  }
  function swap(b, d) {
    if (b === H.department && d === H.craft) return;
    H.k = { a: [H.department, H.craft], b: [b, d], p: 0 };
    H.craft = d;
  }
  H.itemOf = () => DEPARTMENTS[H.department].craft[H.craft];
  return H;
}
