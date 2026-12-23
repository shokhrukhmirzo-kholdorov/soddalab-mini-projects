// Controls of the board: untouched, the demo loops; when a visitor touches it, the board exactly as it stands becomes theirs.
// The cards can be moved in any order, so in manual mode a state drives the scene, not the time.
import { TOTAL, CAPACITY, SPLICE_TIME, CARD, initialState, copy, slotY } from './settings.js';
import { filmState, filmX, phase } from './film.js';
import { freshX, place, spliceStages, homePlace, G } from './layout.js';
import { freshWater, waterStep, timetable, DROP_LIFETIME, DUST_LIFETIME } from './water.js';
import { mulberry32 } from '../shared/utils.js';

const CALM = 25,
  RETURNING = 4.2,
  AXES = ['x', 'y', 'z', 'w', 's'],
  A = {},
  C = {},
  stepToward = (a, b, h) => a + Math.max(-h, Math.min(h, b - a));

export function buildControls({ message = () => {}, slow = false } = {}) {
  const X = freshX(),
    random = mulberry32(9),
    J = { film: null, gx: 0 };
  let started = false,
    old = 0,
    touched = -1e9,
    clock = 0,
    goBack = -1,
    water = X.k.map(freshWater),
    particles = [],
    L = initialState();
  const makeTimetable = () => {
      // the water of the demo is computed once for this screen size
      const Y = freshX();
      J.gx = G.gx;
      J.film = timetable(
        TOTAL,
        (v) => {
          filmX(v, Y, filmState(v));
          return Y.k[0];
        },
        (v) => (v > 24 ? 0 : v < OPEN_TIME ? 0 : 1),
      );
    },
    OPEN_TIME = 4.4;

  const busy = () => B.manual && L.k.some((q) => q.joining);
  const B = {
    v: 0,
    dt: 0,
    manual: false,
    X,
    drag: null,
    time: 0,
    get L() {
      return B.manual || goBack >= 0 ? L : filmState(B.v);
    },
    get particles() {
      return particles;
    },
    get returning() {
      return goBack >= 0;
    },
    get waiting() {
      return B.manual ? B.next().title : null;
    },
    touch() {
      touched = clock;
      if (B.manual) return;
      if (goBack < 0) {
        L = copy(filmState(B.v));
        L.k.forEach((c) => {
          delete c.joining;
        });
        const k = X.k[0];
        if (k.mT > 0 && k.mT < 1) {
          L.k[0].joining = true;
          L.k[0].edit = false;
        }
        X.turnL += X.turn; // the angle of the reels carries over to manual mode
        X.turn = 0;
        particles = particles.concat(
          J.film.particles
            .filter((z) => {
              const t = B.v - z.t0;
              return t >= 0 && t < DUST_LIFETIME;
            })
            .map((z) => ({ ...z, t0: clock - (B.v - z.t0) })),
        );
        X.k.forEach((k) => {
          k.raise = 0;
          k.base = k.spill;
        });
        water.forEach((w, i) => {
          w.x = null;
          w.og = X.k[i].og;
          w.fi = X.k[i].fi;
          w.E = X.k[i].E;
        });
      }
      goBack = -1;
      B.manual = true;
    },
    // the next useful action (used by the hint line)
    next() {
      const L = B.L,
        i = L.choice,
        c = L.k[i];
      if (L.projection >= 0) return { title: 'watch', i };
      if (L.k.some((q) => q.joining)) return { title: 'join', i };
      if (B.drag) return { title: 'drag', i };
      if (c.lane === 2) {
        const n = L.k.findIndex((q) => q.lane < 2);
        return { title: 'projection', i, n };
      }
      if (c.lane === 0 && !(c.sound && c.edit)) return { title: 'pull', i };
      if (c.editor < 0) return { title: 'person', i };
      if (!c.sound) return { title: 'sound', i };
      if (!c.edit) return { title: 'edit', i };
      return { title: 'ready', i };
    },
    reason(i, lane) {
      // null: the move is allowed
      const c = L.k[i];
      if (lane === c.lane) return null;
      if (lane === 2 && !(c.sound && c.edit)) return !c.sound && !c.edit ? 'two' : c.sound ? 'edit' : 'sound';
      return L.k.filter((q) => q.lane === lane).length >= CAPACITY ? 'full' : null;
    },
    select(i) {
      B.touch();
      if (busy()) return; // the selection does not change until the splice is finished
      L.choice = i;
    },
    move(i, lane, slot = null) {
      // moves a card to another strip or frame
      B.touch();
      if (!busy()) L.choice = i;
      const c = L.k[i],
        s = busy() ? 'join' : B.reason(i, lane);
      if (s) {
        X.refused = 1;
        message('refused', s, i, lane);
        return false;
      }
      const owner = (n) => L.k.findIndex((q, j) => j !== i && q.lane === lane && q.slot === n),
        oldU = c.lane,
        oldS = c.slot;
      if (lane === oldU && (slot === null || slot === oldS)) return false;
      if (slot === null || (owner(slot) >= 0 && lane !== oldU))
        slot = [1, 0, 2].filter((n) => owner(n) < 0).sort((a, b) => (slot === null ? 0 : Math.abs(a - slot) - Math.abs(b - slot)))[0];
      const o = owner(slot);
      rehome(i, lane, slot);
      if (o >= 0) rehome(o, oldU, oldS); // within the same strip two cards swap places
      if (lane !== oldU) {
        L.projection = lane === 2 ? i : L.projection === i ? -1 : L.projection;
        message('moved', lane, i);
      }
      return true;
    },
    person(n) {
      B.touch();
      const c = L.k[L.choice];
      if (c.editor === n) return;
      c.editor = n;
      message('person', n, L.choice);
    },
    sound() {
      B.touch();
      const c = L.k[L.choice];
      c.sound = !c.sound;
      if (c.sound) message(c.edit ? 'sound2' : 'sound', 0, L.choice);
      else reopened(L.choice);
    },
    edit() {
      B.touch();
      const i = L.choice,
        c = L.k[i];
      if (busy()) return;
      if (c.edit) {
        c.edit = false;
        X.k[i].mT = 0;
        reopened(i);
        return;
      }
      if (c.editor < 0) {
        X.refused = 1;
        message('refused', 'person', i);
        return;
      }
      c.joining = true;
      X.k[i].mT = 0;
    },
    projection(i) {
      B.touch();
      if (i >= 0 && L.k[i].lane === 2) {
        L.projection = i;
        L.choice = i;
        message('projection', 0, i);
      } else L.projection = -1;
    },
    grab(i) {
      B.touch();
      if (L.projection >= 0 || X.pk > 0.02 || busy()) return false;
      L.choice = i;
      B.drag = { i, x: X.k[i].x, y: X.k[i].y, lane: L.k[i].lane };
      return true;
    },
    pull(x, y) {
      const s = B.drag;
      if (!s) return;
      touched = clock;
      s.x = x;
      s.y = y;
      s.lane = Math.max(0, Math.min(2, Math.round(x / G.gx) + 1));
    },
    lay() {
      const s = B.drag;
      if (!s) return;
      B.drag = null;
      touched = clock;
      const slot = [0, 1, 2].sort((a, b) => Math.abs(slotY(a) - s.y) - Math.abs(slotY(b) - s.y))[0];
      if (Math.abs(s.x - (s.lane - 1) * G.gx) < G.gx * 0.62) B.move(s.i, s.lane, slot);
    },
    cancelled() {
      // the drag was interrupted: the card returns to its frame
      B.drag = null;
      touched = clock;
    },
    amount(u) {
      return B.L.k.filter((c) => c.lane === u).length;
    },
    update(s) {
      if (J.gx !== G.gx) makeTimetable();
      clock = s.clock;
      B.time = clock;
      for (let i = 0; i < 3; i++) X.sway[i] = slow ? 0 : s.wave(3 + i, i * 2);
      if (!s.live) {
        B.v = s.t;
        B.dt = 0;
        B.manual = false;
        goBack = -1;
        started = false;
        film(s.t);
        return B.v;
      }
      if (!started) {
        started = true;
        B.v = s.t;
        old = clock;
      }
      const dt = (B.dt = Math.min(0.05, Math.max(0, clock - old)));
      old = clock;
      if (B.manual && clock - touched > CALM && !B.drag && !L.k.some((c) => c.joining)) {
        // the board returns smoothly to its first look
        const E = initialState();
        L.projection = -1;
        L.choice = 0;
        E.k.forEach((c, i) => {
          rehome(i, c.lane, c.slot);
          Object.assign(L.k[i], { editor: c.editor, sound: c.sound, edit: c.edit });
          if (!c.edit) X.k[i].mT = 0;
        });
        B.manual = false;
        goBack = 0;
        B.v = 0;
      }
      if (goBack >= 0) {
        goBack += dt;
        live(dt);
        if (goBack > RETURNING) {
          goBack = -1;
          B.v = 0;
        }
        return B.v;
      }
      if (B.manual) {
        live(dt);
        return B.v;
      }
      B.v += dt;
      if (B.v >= TOTAL) B.v -= TOTAL;
      film(B.v);
      return B.v;
    },
  };
  function reopened(i) {
    const c = L.k[i];
    if (c.lane !== 2) {
      message('reopened', 0, i);
      return;
    }
    if (L.projection === i) L.projection = -1;
    const freeLane = [1, 0].find((u) => L.k.filter((q) => q.lane === u).length < CAPACITY);
    rehome(
      i,
      freeLane,
      [1, 0, 2].find((n) => !L.k.some((q, j) => j !== i && q.lane === freeLane && q.slot === n)),
    );
    message('returned', freeLane, i);
  }
  function rehome(i, lane, slot) {
    // the card gets a new home, but stays where it is on screen and then travels smoothly
    const c = L.k[i],
      k = X.k[i];
    homePlace(c.lane, c.slot, X, A);
    homePlace(lane, slot, X, C);
    for (const n of AXES) k.d[n] += A[n] - C[n];
    c.lane = lane;
    c.slot = slot;
  }
  function film(v) {
    L = filmState(v);
    filmX(v, X, L);
    J.film.take(v, X.k[0]);
    if (slow) X.k[0].og *= 0.5;
    X.k[0].spill = Math.max(X.k[0].spill, X.k[0].E * (v < 24 ? 1 : 0));
    particles = J.film.particles;
    B.time = v;
  }
  function live(dt) {
    const e = 1 - Math.exp(-dt * 4),
      S = B.drag,
      isHome = X.k.every((k, i) => i !== L.projection || Math.hypot(k.d.x, k.d.y, k.d.z) < 0.08);
    for (let i = 0; i < 3; i++) {
      const t = L.projection < 0 && L.k[L.choice].lane === i && !S ? 1 : 0;
      X.sf[i] += (t - X.sf[i]) * e;
      X.target[i] += ((S && S.lane === i && S.lane !== L.k[S.i].lane ? 1 : 0) - X.target[i]) * (1 - Math.exp(-dt * 10));
    }
    X.refused *= Math.exp(-dt * 1.7);
    const mayProject = L.projection >= 0 && isHome;
    if (mayProject && X.ray < 0.01) X.projectedCard = L.projection;
    const yq = X.projectedCard === L.projection;
    if (L.projection >= 0) {
      const y = slotY(L.k[L.projection].slot);
      X.projectedY = X.pk < 0.01 ? y : X.projectedY + (y - X.projectedY) * e;
    }
    X.pk = stepToward(X.pk, mayProject ? 1 : X.ray > 0.3 ? X.pk : 0, dt / 2.1);
    X.ray = stepToward(X.ray, mayProject && yq && X.pk > 0.9 ? 1 : 0, dt / (mayProject && yq ? 1 : 0.6));
    X.turnL += X.ray * dt * 3;
    X.k.forEach((k, i) => {
      const c = L.k[i],
        hold = S && S.i === i,
        O = hold ? 17 : 6.2;
      homePlace(c.lane, c.slot, X, A);
      const yo = Math.hypot(k.d.x, k.d.y);
      const t = { x: hold ? S.x - A.x : 0, y: hold ? S.y - A.y : 0, z: hold ? 0.62 - A.z + 0.1 : 0, w: hold ? -A.w : 0, s: hold ? 1 - A.s : 0 };
      const n = Math.max(1, Math.ceil(dt / 0.012)),
        h = dt / n;
      for (let j = 0; j < n; j++)
        for (const q of AXES) {
          k.dv[q] += ((t[q] - k.d[q]) * O * O - 2 * O * k.dv[q]) * h;
          k.d[q] += k.dv[q] * h;
        }
      const M = spliceStages(k.mT);
      const lift = hold ? 0 : 0.55 * Math.min(1, Math.max(0, yo - 0.06) * 1.2); // on the way it passes in front of the other cards
      k.raise += (lift - k.raise) * (1 - Math.exp(-dt * 11));
      k.lift = k.raise + 1.25 * M.forward;
      if (c.joining) {
        k.mT = Math.min(1, k.mT + dt / SPLICE_TIME);
        if (k.mT >= 0.915 && !c.edit) {
          c.edit = true;
          message('edit', 0, i);
        }
        if (k.mT >= 1) c.joining = false;
      } else k.mT = c.edit ? 1 : 0;
      k.mk = stepToward(k.mk, k.mT > 0.55 ? 1 : 0, dt / 1.4);
      k.ov = stepToward(k.ov, c.sound ? 1 : 0, dt / (c.sound ? 2.4 : 0.6));
      if (c.editor >= 0 && k.kl < 0.02) k.klR = c.editor;
      k.kl = stepToward(k.kl, c.editor >= 0 && k.klR === c.editor ? 1 : 0, dt / 1.0);
    });
    place(L, X);
    X.k.forEach((k, i) => {
      // water: from the real movement of the card
      k.z += k.lift;
      const c = L.k[i],
        w = water[i];
      if (dt > 1e-4) waterStep(w, k, dt, 1 - k.mk, clock, random, (z) => particles.push(z));
      k.og = w.og * (slow ? 0.5 : 1);
      k.fi = w.fi;
      k.E = w.E;
      k.vx = w.vx;
      const tk = c.lane === 1 && k.mk < 0.5 ? 0.32 : 0;
      k.base = (k.base ?? k.spill) + (tk - (k.base ?? k.spill)) * e;
      k.spill = Math.max(k.base, k.E) * (1 - k.mk);
    });
    particles = particles.filter((z) => clock - z.t0 < (z.kind ? DUST_LIFETIME : DROP_LIFETIME));
  }
  Object.assign(B, { phase: () => phase(B.v), CARD });
  return B;
}
