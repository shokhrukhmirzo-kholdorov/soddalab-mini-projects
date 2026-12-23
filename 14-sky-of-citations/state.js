// Page state D (what is selected) and the stages q (0..1) that follow from it. In the demo D comes from time, live it comes from the visitor.
import { order, CITING, WORKS, COUNT } from './data.js';

export const TOTAL = 37, SAMPLE = 6;                 // SAMPLE: the paper selected in the demo
export const PAIR = CITING[SAMPLE][3];              // the link opened in the demo
const IDLE = 25;                                   // the demo returns after this many seconds without a touch
export const DURATION = { open: 2.1, sorting: 2.4, column: 2.2, statusFilter: 1.7, mapK: 2.7, pair: 1.0, seal: 6.4, binding: 4.9, leave: 2.3, high: 1.5, near: .9 };
const START = { open: .5, sorting: 4.6, column: 6.75, statusFilter: 9.5, mapK: 15.4, pair: 18.5, seal: 21.7, binding: 28.5, leave: 34.4 }, PAIR_CLOSE = 20.5, ZERO = START.leave + DURATION.leave;
const clamp = (x) => Math.min(1, Math.max(0, x));

export const ORIGINAL = () => ({ page: 'closed', sort: { k: 'number', descending: false }, statusFilter: 'all', id: SAMPLE, pair: -1, standing: {} });
export function filmD(v) {
  const D = ORIGINAL(); if (v < START.open || v >= START.leave) return D;
  D.page = v >= START.binding ? 'book' : v >= START.mapK ? 'paper' : 'tableView';
  if (v >= START.sorting) D.sort = { k: 'citation', descending: true };
  if (v >= START.statusFilter) D.statusFilter = 'inReview';
  if (v >= START.pair && v < PAIR_CLOSE) D.pair = PAIR;
  if (v >= START.seal) D.standing = { [SAMPLE]: 'revising' };
  return D;
}
function filmQ(v) {
  const q = {}; for (const n in START) q[n] = v >= ZERO ? 0 : clamp((v - START[n]) / DURATION[n]);
  q.high = 0; q.near = Math.min(clamp(q.seal / .19), 1 - clamp((q.seal - .89) / .11)); if (v > PAIR_CLOSE) q.pair = v >= ZERO ? 0 : 1 - clamp((v - PAIR_CLOSE) / DURATION.pair); if (v >= ZERO) q.sorting = 1; return q;
}
// the element pressed in the demo: [time, selector]
export const PRESSES = [[START.open, '#opening'], [START.sorting, '[data-sort=citation]'], [START.statusFilter, '[data-status-filter=inReview]'], [START.mapK, `[data-id="${SAMPLE}"]`], [START.pair, `[data-pair="${PAIR}"]`], [PAIR_CLOSE, `[data-pair="${PAIR}"]`], [START.seal, '[data-standing=revising]'], [START.binding, '#saving']];

export function controls(lang) {
  const status1 = (D, i) => D.standing[i] ?? WORKS[i].standing, sorting = (D) => order(D.sort, lang, (i) => status1(D, i)), keys = (D) => D.sort.k + D.sort.descending + (D.sort.k === 'standing' ? JSON.stringify(D.standing) : '');
  const zero = () => { const q = {}; for (const n in DURATION) q[n] = 0; q.sorting = 1; return q; };
  const base = sorting(ORIGINAL()), S = {
    v: 0, manual: false, D: ORIGINAL(), q: zero(), filterK: new Float32Array(COUNT), sealK: new Float32Array(COUNT), sealStatus: Array(COUNT).fill('revising'), spot: Array.from({ length: COUNT }, () => [0, 1]), oldOrder: base, newOrder: base, active: SAMPLE, pairId: PAIR, present: false, colorFrom: 'revising', color: 'revising', colorP: 1, clock: 0,
    statusOf: (i) => status1(S.D, i), orderOf: () => sorting(S.D),
    // ---------- visitor actions ----------
    touch() { touched = S.clock; if (!S.manual) { S.manual = true; S.D = JSON.parse(JSON.stringify(S.D)); if (waitingTime) S.D = ORIGINAL(); waitingTime = false; } },
    open() { S.touch(); S.D.page = 'tableView'; }, shut() { S.touch(); S.D.page = 'closed'; S.D.pair = -1; },
    sortBy(k) { S.touch(); const s = S.D.sort; S.D.sort = s.k === k ? { k, descending: !s.descending } : { k, descending: k === 'citation' || k === 'year' }; },
    filterBy(f) { S.touch(); S.D.statusFilter = f; },
    enter(id) { S.touch(); S.D.id = id; S.D.page = 'paper'; S.D.pair = -1; }, goBack() { S.touch(); S.D.page = 'tableView'; S.D.pair = -1; },
    link(j) { S.touch(); S.D.pair = S.D.pair === j ? -1 : j; },
    setStatus(h) { S.touch(); const id = S.D.id; if (status1(S.D, id) === h) return; S.D.standing[id] = h; S.D.pair = -1; },
    save() { S.touch(); S.D.page = 'book'; S.D.pair = -1; },
    update(s) {
      S.clock = s.clock;
      if (!s.live) return film(s.t);
      const dt = Math.min(.05, Math.max(0, s.clock - (oldClock ?? s.clock))); oldClock = s.clock;
      if (S.manual && s.clock - touched > IDLE) { S.manual = false; waitingTime = true; S.v = TOTAL - .1; }   // once everything is back in place the demo starts from the beginning
      if (!S.manual) { if (!waitingTime) { S.v += dt; if (S.v >= TOTAL) S.v -= TOTAL; } S.D = filmD(S.v); }
      advance(dt); if (waitingTime && S.q.open === 0 && S.q.mapK === 0 && S.q.binding === 0 && S.q.column === 0) { waitingTime = false; S.v = 0; }
    },
  };
  let touched = -1e9, waitingTime = false, oldClock = null, tKey = keys(S.D), hKey = '';

  function place(D) {   // the line of sheets that passed the filter
    const o = S.newOrder.filter((i) => D.statusFilter !== 'all' && status1(D, i) === D.statusFilter); o.forEach((i, j) => { S.spot[i] = [j, o.length]; });
    return new Set(o);
  }
  function film(v) {
    S.v = v; const D = S.D = filmD(v), q = S.q = filmQ(v); S.oldOrder = base;
    S.newOrder = v >= START.sorting && v < ZERO ? sorting({ ...ORIGINAL(), sort: { k: 'citation', descending: true } }) : base;
    const o = place(v >= START.statusFilter && v < ZERO ? { ...D, statusFilter: 'inReview', standing: {} } : D);
    for (let i = 0; i < COUNT; i++) S.filterK[i] = o.has(i) ? q.statusFilter : 0; S.sealK.fill(0);
    S.active = SAMPLE; S.pairId = PAIR; S.present = false; S.color = S.colorFrom = 'revising'; S.colorP = 1; tKey = ''; hKey = '';
  }
  function seals(dt) {   // the seals on the desk sheets grow and fade
    for (let i = 0; i < COUNT; i++) {
      const h = S.D.standing[i]; if (h) S.sealStatus[i] = h;
      if (i === S.active && (S.q.mapK > 0 || (S.q.seal > 0 && S.q.seal < 1))) S.sealK[i] = S.present ? 1 : 0;
      else S.sealK[i] = Math.min(1, Math.max(0, S.sealK[i] + (h ? 1 : -1) * dt / .5));
    }
  }
  function advance(dt) {   // each stage moves to its goal at its own speed: no jumps
    const { D, q } = S, stepTo = (n, m, fast = 1) => { const d = dt / DURATION[n] * fast; q[n] = q[n] < m ? Math.min(m, q[n] + d) : Math.max(m, q[n] - d); };
    const k = keys(D);
    if (k !== tKey && q.sorting >= 1) { tKey = k; const n = sorting(D); if (n.some((x, i) => x !== S.newOrder[i])) { S.oldOrder = S.newOrder; S.newOrder = n; q.sorting = q.open > 0 ? 0 : 1; } }
    stepTo('sorting', 1, k !== tKey ? 2 : 1);
    const book = D.page === 'book', within = book || D.page === 'paper', busy = q.seal > 0 && q.seal < 1, other = q.mapK > 0 && S.active !== D.id, hk = D.id + ':' + status1(D, D.id);
    seals(dt);
    if (q.binding > 0 && (!book || q.leave > 0 || S.active !== D.id || hk !== hKey)) {   // the book returns to the hall and the sheets to the desk; the same happens first when another work or status is selected
      stepTo('binding', 1, 3); if (q.binding >= 1) stepTo('leave', 1);
      if (q.leave >= 1) { Object.assign(q, zero()); S.filterK.fill(0); S.sealK.fill(0); S.oldOrder = S.newOrder = sorting(D); tKey = keys(D); S.present = false; }
      return;
    }
    if (q.mapK === 0 && !busy && (!within || S.active !== D.id || hKey === '')) { S.active = D.id; q.seal = 0; S.present = !!D.standing[D.id]; if (S.present) { S.color = S.colorFrom = D.standing[D.id]; S.colorP = 1; } hKey = D.id + ':' + status1(D, D.id); }
    // the status changed: a seal
    if (within && !other && hk !== hKey && S.colorP >= 1) { hKey = hk; const r = status1(D, D.id); if (S.present || busy) { S.colorFrom = S.color; S.colorP = 0; } else S.colorFrom = r; S.color = r; if (!busy) { q.seal = 1e-4; } }
    if (q.seal > 0) { stepTo('seal', 1, book || !within || other ? 5 : 1); if (q.seal >= 1) S.present = true; }
    const near = q.seal > 0 && q.seal < .89 && within && !book && !other; stepTo('near', near ? 1 : 0, near ? .74 : 1);   // close shot of the seal: the camera returns smoothly even when the visitor leaves
    if (S.colorP < 1 && (q.seal > .3 || q.seal === 0)) S.colorP = Math.min(1, S.colorP + dt / 1.2);
    stepTo('mapK', within && !other && !(q.open < .9) ? 1 : (busy || q.near > .3 ? q.mapK : 0), other ? 2.6 : within ? 1 : 1.5);
    const jb = D.pair >= 0 && within && !other && !book && !busy; if (q.pair === 0 && jb) S.pairId = D.pair;
    stepTo('pair', jb && S.pairId === D.pair && q.mapK > .75 ? 1 : 0, jb && S.pairId !== D.pair ? 2 : 1.2);
    if (book && !other && hk === hKey && q.mapK >= 1 && !(q.seal > 0 && q.seal < 1) && q.near < .3 && q.pair < .3) stepTo('binding', 1);
    stepTo('high', D.page === 'tableView' && D.sort.k === 'citation' && !D.sort.descending ? 1 : 0);   // tall columns stand in front: the camera looks from above
    const closed = D.page === 'closed'; stepTo('open', closed ? 0 : 1, closed && (q.column > .3) ? 0 : 1);
    stepTo('column', D.sort.k === 'citation' && !closed && q.open >= 1 && q.sorting > .9 ? 1 : (D.sort.k === 'citation' && !closed ? q.column : 0), closed ? 2 : 1.4);
    const F = !closed && q.open >= 1 ? D : { ...D, statusFilter: 'all' }, o = place(F);
    for (let i = 0; i < COUNT; i++) { const m = o.has(i) && q.sorting > .5 ? 1 : 0, d = dt / DURATION.statusFilter; S.filterK[i] = S.filterK[i] < m ? Math.min(m, S.filterK[i] + d) : Math.max(m, S.filterK[i] - d); }
    stepTo('statusFilter', o.size ? 1 : 0);
  }
  return S;
}
