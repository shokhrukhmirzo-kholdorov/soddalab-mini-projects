// One single state: palette, locks, mixture. The 3D scene, the panel and the copy button all read from here.
import { buildControls } from './controls.js';
import { group, select } from './palette.js';
import { mixed, chroma } from './color.js';
import { ease, keys } from '../shared/utils.js';

export const TOTAL = 36;
export const D = { separate: 3.6, lock: 14.6, mixed: 20.6, put: 26.8, fresh: 34 };
export const B = buildControls({ total: TOTAL, gates: Object.entries(D).map(([title, t]) => ({ t, title })) });
export const PHASE = [0, D.separate + .05, 9.2, D.lock + .05, D.mixed + .05, 27.9];         // the start of every phase
const JUMPS = [.4, null, 10.6, 16.4, 24, 32];
export const phase = (v) => { let k = 0; PHASE.forEach((t, i) => { if (v >= t) k = i; }); return v > 35 ? 0 : k; };
const SHARE = .35;

// L: the logical state (the visitor's). H: the state shown on screen
export const L = { photo: null, original: null, history: [], lock: [false, false, false, false, false], a: 3, b: 4, share: SHARE, placed: false, ready: false, found: 5, focal: 0, seen: [] };   // seen: HEX values that "Other colors" has already shown
export const H = {
  clock: 0, lock: [0, 0, 0, 0, 0], front: [0, 0, 0, 0, 0], left: [0, 0, 0, 0, 0], right: [0, 0, 0, 0, 0], fullness: [0, 0, 0, 0, 0], share: SHARE, swap: 1, over: -1, result: '#808080', colors: null, logic: null,
  tone: Array.from({ length: 5 }, () => ({ old: '#808080', fresh: '#808080', k: 1 })), message: null, messageT: -99,
};
let sample = null, N = null, oldManual = false, swapPhoto = null;   // sample: the ready photo of the model, N: the palettes of the demo
const say = (kind) => { H.message = kind; H.messageT = H.clock; };
const P = [false, false, false, false, false];

export function buildDemo(photo) {
  const p0 = select(photo.G), R = p0.colors;
  // roles in the demo: the colors closest to blue and pink are mixed, the one closest to teal is locked
  const role = (tone, edge) => {
    let e = -1, d = 9;
    R.forEach((r, i) => {
      if (edge.includes(i)) return;
      const h = Math.atan2(r.lab[2], r.lab[1]) * 180 / Math.PI, f = Math.abs(((h - tone) % 360 + 540) % 360 - 180) / 180 + (chroma(r.lab) < .04 ? 1 : 0);
      if (f < d) { d = f; e = i; }
    });
    return e;
  };
  const a = role(262, []), b = role(5, [a]), focal = role(180, [4, a, b]), p1 = select(photo.G, R.map((r, i) => (i === focal ? r : null)), R.filter((_, i) => i !== focal).map((r) => r.hex));
  return { photo, p0: R, p1: p1.colors, found: p0.found, a, b, focal, mix: (u) => mixed(R[a].hex, R[b].hex, u) };
}
export function putPhoto(canvas, pixel, title, self) {   // a new photo is analysed and appears above the table
  const s = { canvas, title, self, G: group(pixel) };
  if (!s.G.length) return 'empty';
  if (!self) sample = s;
  L.photo = s; L.ready = false; N = buildDemo(s);
  if (!H.colors) { H.result = N.mix(SHARE); }
  return null;
}

// the demo: a pure function of v
function demo(v) {
  const share = keys(v, [[0, SHARE], [22.6, SHARE], [24.1, .64], [25.9, SHARE], [TOTAL, SHARE]]), q = v >= 15 && v < 33;
  return { original: v >= 17 && v < 19 ? N.p1 : N.p0, lock: P.map((_, i) => i === N.focal && q), a: N.a, b: N.b, share, placed: v >= 27.5, focal: N.focal };
}
const PACE = [[17, 'p0', 'p1'], [19, 'p1', 'p0']];

function takeOver() {   // the first touch of a visitor: the state of the demo becomes theirs
  if (L.ready) return;
  const n = demo(B.v); L.original = n.original.slice(); L.lock = n.lock.slice(); L.a = n.a; L.b = n.b; L.share = n.share; L.placed = n.placed; L.focal = n.focal; L.history = []; L.found = N.found; L.ready = true;
}
export const touch = () => { B.touch(); takeOver(); };
const resultL = () => mixed(L.original[L.a].hex, L.original[L.b].hex, L.share);
const currentColors = () => L.original.map((r, i) => (i === 4 && L.placed ? { hex: resultL(), share: 0, mixed: true } : r));
const absorb = () => { if (L.placed) { L.original = currentColors(); L.placed = false; } };

const markOld = (a) => a.map((r) => ({ ...r, old: true }));      // a (locked) color left from the previous photo

export const action = {
  separate() {   // locked colors are kept, the rest is taken from the photo
    if (B.v > D.separate + .1 && B.v < 35) return false;
    touch(); const r = select(L.photo.G, L.original.map((x, i) => (L.lock[i] ? x : null))); L.original = r.colors; L.found = r.found; L.history = []; L.seen = []; L.placed = false;
    H.message = null; if (r.found + L.lock.filter(Boolean).length < 5) say('fewer');
    return B.proceed('separate');
  },
  lockIt(i) {
    if (B.v < 8.6 || B.v > 34.4) return false;
    touch(); L.lock = L.lock.map((q, k) => (k === i ? !q : q)); if (L.lock[i]) { L.focal = i; if (B.v < D.lock + .1) B.proceed('lock'); } H.message = null; return true;
  },
  unlocked() { touch(); return B.proceed('lock'); },
  other() {   // other colors of the photo for the unlocked flasks
    if (B.v < 8.6 || B.v > D.mixed + .1) return false;
    touch(); if (L.lock.every(Boolean)) { say('all'); return false; }
    // a color shown before does not repeat; when the colors of the photo and their tones run out, the list starts again
    const lock = L.original.map((x, i) => (L.lock[i] ? x : null)), now = L.original.map((r) => r.hex);
    L.seen = [...new Set([...L.seen, ...now])]; let r = select(L.photo.G, lock, L.seen, true), x = null;
    if (!r.whole) { L.seen = now; r = select(L.photo.G, lock, now, true); x = 'turned'; } else if (r.colors.some((c, i) => !L.lock[i] && c.derived)) x = 'tones';
    L.history = [...L.history, L.original].slice(-12); L.original = r.colors; H.message = null; if (x) say(x); return true;
  },
  returnIt() { touch(); const e = L.history.at(-1); if (!e) return false; L.history = L.history.slice(0, -1); L.original = L.original.map((x, i) => (L.lock[i] ? x : e[i])); H.message = null; return true; },
  toMix() { touch(); if (B.v < D.lock) B.proceed('lock'); return B.proceed('mixed') || (B.present(24), true); },
  source(side, i) { if (B.v > D.put + .1) return false; touch(); if (i === (side === 'a' ? L.b : L.a)) return false; L[side] = i; H.message = null; return true; },
  share(u) { if (B.v > D.put + .1) return false; touch(); L.share = Math.min(1, Math.max(0, u)); H.message = null; return true; },
  put() {
    if (B.v < D.mixed || B.v > D.put + .1) return false; touch();
    if (L.lock[4]) { say('lock5'); return false; }
    L.placed = true; H.message = null; return B.proceed('put');
  },
  unlock5() { touch(); L.lock = L.lock.map((q, i) => (i === 4 ? false : q)); H.message = null; },
  toCode() { touch(); H.message = null; return B.proceed('put'); },     // without placing the mixture
  fresh() { touch(); if (B.v < 30) return false; return B.proceed('fresh'); },
  toPhase(k) {
    if (k === 1) return action.separate();
    touch();
    if (k && k <= 4) L.placed = false;
    if (k && B.v < 5 && !L.lock.every(Boolean)) action.separate();
    H.message = null; B.present(JUMPS[k]); return true;
  },
  photo(canvas, pixel, title) {
    if (L.ready) absorb(); const present = L.ready && L.original, old = { original: L.original, lock: L.lock };
    const x = putPhoto(canvas, pixel, title, true); if (x) return x;
    touch(); if (present) { L.original = markOld(old.original); L.lock = old.lock; } else { L.lock = P.slice(); }
    L.history = []; L.placed = false; swapPhoto = H.clock; H.message = null; B.present(B.v < D.separate ? Math.max(.4, B.v) : .4); return null;
  },
  toSample() {
    if (!sample || L.photo === sample) return;
    if (L.ready) absorb();
    const e = L.ready ? { original: L.original, lock: L.lock } : null;
    L.photo = sample; L.ready = false; N = buildDemo(sample); touch();
    if (e) { L.original = markOld(e.original); L.lock = e.lock; }
    L.history = []; swapPhoto = H.clock; H.message = null; B.present(.4);
  },
  touch,
};

const move = (a, i, goal, fast, live) => { a[i] = live ? a[i] + Math.sign(goal - a[i]) * Math.min(Math.abs(goal - a[i]), B.dt * fast) : goal; };
let oldV = 0;
export function updateState(s) {
  const v = B.update(s), live = s.live; H.clock = s.clock;
  if (B.manual && !oldManual) takeOver(); oldManual = B.manual;
  if (B.manual && oldV > 35.4 && v < 1) absorb(); oldV = v;       // the loop started again
  const n = B.manual && L.original ? { original: currentColors(), lock: L.lock, a: L.a, b: L.b, share: L.share, placed: L.placed, focal: L.focal } : demo(v);
  if (!live) n.photo = sample;
  const result = mixed(B.manual && L.original ? L.original[n.a].hex : n.original[n.a].hex, B.manual && L.original ? L.original[n.b].hex : n.original[n.b].hex, n.share);
  H.logic = n; H.result = result; H.shareExact = n.share;
  H.share = live ? H.share + (n.share - H.share) * (1 - Math.exp(-B.dt * 9)) : n.share;
  H.colors = n.original.map((r, i) => (i === 4 && n.placed ? { hex: result, share: 0, mixed: true } : r));
  // the color in a flask: changes from old to new with a vortex
  H.tone.forEach((t, i) => {
    const m = H.colors[i].hex;
    if (!live) {
      t.k = 1; t.old = t.fresh = m;
      if (i !== N.focal) for (const [q, x, y] of PACE) if (v >= q && v < q + 1.7) { t.old = N[x][i].hex; t.fresh = N[y][i].hex; t.k = (v - q) / 1.7; }
      if (i === 4 && v >= 27.5 && v < 28.9) { t.old = N.p0[4].hex; t.fresh = m; t.k = (v - 27.5) / 1.4; }
      return;
    }
    if (m !== t.fresh) { if (t.k > .5) t.old = t.fresh; t.fresh = m; t.k = v < 4.2 && !n.lock[i] ? 1 : 0; }
    t.k = Math.min(1, t.k + B.dt / 1.6);
  });
  const forward = ease(14.7, 16, v) * (1 - ease(20.5, 21.6, v));
  for (let i = 0; i < 5; i++) {
    const q = n.lock[i] ? 1 : 0;
    if (live) move(H.lock, i, q, 1 / .95, true); else H.lock[i] = i !== N.focal ? 0 : ease(0, 1, (v - 15) / .95) * (1 - ease(0, 1, (v - 33) / .95));
    move(H.front, i, i === n.focal && (n.lock[i] || !B.manual) ? 1 : 0, 1.3, live);
    move(H.left, i, i === n.a ? 1 : 0, 1.15, live); move(H.right, i, i === n.b ? 1 : 0, 1.15, live);
    move(H.fullness, i, B.manual && n.lock[i] ? 1 : 0, .8, live);       // a locked flask stays completely full with a new photo too
  }
  H.forward = forward; H.swap = swapPhoto === null || !live ? 1 : Math.min(1, (H.clock - swapPhoto) / 1.3);
  H.photo = live ? L.photo : sample; if (!live) H.message = null;
  if (H.message && H.clock - H.messageT > 9) H.message = null;
  return v;
}
