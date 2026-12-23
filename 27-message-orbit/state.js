// State of the messages. "Read" and "problem resolved" are two separate marks; the counter is computed from this state
import { T, ARRIVAL, TOTAL } from './timeline.js';

export const MESSAGE = [
  { id: 'antenna', important: true, time: '18:45:12', problem: true },
  { id: 'sensor', important: false, time: '18:45:26', problem: false },
  { id: 'photo', important: false, time: '18:45:41', problem: false },
];
export const SIGNAL = '18:44:58';
const triple = (f) => [0, 1, 2].map(f);
export const fitsFilter = (filterBy, m) => filterBy === 'all' || (filterBy === 'urgent') === MESSAGE[m].important;

export function buildState(B) {
  const fresh = () => (
    {
      watching: false, isRead: triple(() => false), mark: triple(() => false), archived: triple(() => false), resolved: false, filterBy: 'all',
      chosen: null, shownDetail: null, activePane: 'message'
    }
  );
  // demo: every mark follows from v
  const demo = (v) => ({
    watching: v > T.turnOn - .3 && v < TOTAL - 1, isRead: triple((m) => v > (m ? T.markOne : T.openedNow)),
      mark: triple((m) => m > 0 && v > (m === 1 ? 21.9 : 22.6) && v < T.markOne),
    archived: triple(() => v > T.archive), resolved: false, filterBy: v > T.separate - .1 && v < 21.2 ? 'urgent' : 'all',
      chosen: v > T.separate ? 0 : null, shownDetail: v > T.openedNow && v < T.close + .2 ? 0 : null,
      activePane: v > T.archive && v < TOTAL - 1.2 ? 'archive' : 'message',
  });
  let U = fresh(), takenOver = false, old = 0, toOpen = null;
  const H = {
    s: fresh(), demo, within: true,   // within: the selected capsule sits in the port
    arrived: (v, m) => v > ARRIVAL[m] && v < TOTAL - .9,
    quantity: (v, s = H.s) => MESSAGE.filter((_, m) => H.arrived(v, m) && !s.isRead[m] && !s.archived[m]).length,
    takeOver() {
      if (!B.manual) {
        if (!takenOver) U = demo(B.v); if (U.chosen !== null && B.v > T.open && B.v < T.openedNow) toOpen = U.chosen;
      }
      takenOver = true; B.touch();
    },
    // ---------- actions ----------
    watch(turnOn) {
      H.takeOver();
      if (turnOn) {
        U.watching = true; if (B.v > T.turnOn + .1 || !B.continued('turnOn')) B.goTo(T.turnOn + .02);
      } else { U = fresh(); toOpen = null; B.goTo(0); }
    },
    filterBy(f) {
      H.takeOver();
      U.filterBy = f;
      U.shownDetail = null;
      U.activePane = 'message';
      U.mark = U.mark.map((b, m) => b && fitsFilter(f, m));
      if (
        f === 'urgent' && B.v > T.separate - .6 && B.v < T.separate + .1 && !U.isRead[0] && !U.archived[0]
      ) { U.chosen = 0; B.continued('separate'); }
    },
    // bring a message to the port, or open the one that is there
    dock(m) {
      if (!H.arrived(B.v, m) || H.s.archived[m]) return false; H.takeOver(); U.activePane = 'message';
      if (!fitsFilter(U.filterBy, m)) U.filterBy = 'all';   // the message in the port must be visible in the list
      if (U.chosen === m && B.v > T.separate && B.v < T.close - .1) {
        if (!H.within && B.v > T.open - .1) return true;
        if (B.v < T.open + 1.4) { toOpen = m; if (!B.continued('open')) B.goTo(T.open + .02); } else U.shownDetail = m; return true;
      }
      U.shownDetail = null;
      U.chosen = m;
      if (B.v < T.separate + .1) { if (!B.continued('separate')) B.goTo(T.separate + .02); } else B.goTo(T.open);
      return true;
    },
    list() {
      H.takeOver(); U.shownDetail = null; if (B.v > T.open + .1 && B.v < T.close + .3) { if (!B.continued('close')) B.goTo(T.close + .02); }
    },
    markOne(m, b) { H.takeOver(); U.mark[m] = b; },
    markRead(L) {   // mark several as read together
      if (!L.length) return;
      H.takeOver();
      for (const m of L) { U.isRead[m] = true; U.mark[m] = false; } U.shownDetail = null;
      if (U.chosen !== null && !U.isRead[U.chosen]) U.chosen = null;
      if (B.v < T.open && U.chosen !== null) U.chosen = null;
      if (B.v < T.markOne - .1) B.goTo(T.markOne + .02);
      else B.continued('markOne');
    },
    archiveRead() {
      const L = triple((m) => m).filter((m) => H.s.isRead[m] && !H.s.archived[m] && H.arrived(B.v, m));
      if (!L.length) return;
      H.takeOver();
      for (const m of L) U.archived[m] = true;
      if (U.chosen !== null && !U.isRead[U.chosen]) U.chosen = null;
      U.shownDetail = null;
      U.activePane = 'archive';
      if (B.v < T.archive - .1) B.goTo(T.archive + .02);
      else B.continued('archive');
    },
    activePane(b) { H.takeOver(); U.activePane = b; U.shownDetail = null; },
    resolved(b) { H.takeOver(); U.resolved = b; },
    restart() { H.takeOver(); if (B.v < T.again - .1) B.goTo(T.again + .02); else B.continued('again'); },
    // every frame: v is the current time; when the loop ends, everything starts again
    update(v, live) {
      if (!live) { takenOver = false; return (H.s = demo(v)); }
      if (old > TOTAL - 3 && v < 3) { U = fresh(); if (!B.manual) takenOver = false; else U.watching = false; }
      if (B.manual) {
        if (v > T.turnOn - .3 && v < TOTAL - 1 && old <= T.turnOn - .3) U.watching = true;
        if (U.chosen !== null && v >= T.openedNow && old < T.openedNow && v < T.close && toOpen !== null) {
          U.isRead[U.chosen] = true; U.mark[U.chosen] = false; U.shownDetail = U.chosen; U.activePane = 'message'; toOpen = null;
        }
        H.s = U;
      } else if (takenOver) {   // the visitor left: their choices are kept, the rest goes on as in the demo
        const N = demo(v);
        U.watching = N.watching;
        // when nothing is selected yet, the demo brings the first unread message to the port
        if (U.chosen === null && N.chosen !== null && v < 11.5) {
          const m = MESSAGE.findIndex((_, i) => !U.isRead[i] && !U.archived[i]);
          if (m >= 0) U.chosen = m;
        }
        U.isRead = U.isRead.map((b, m) => b || (N.isRead[m] && (m !== U.chosen || v > T.openedNow)));
        U.archived = U.archived.map((b, m) => b || N.archived[m]);
        U.mark = N.mark.map((b, m) => b && !U.isRead[m]);
        U.filterBy = N.filterBy;
        U.activePane = N.activePane;
        U.shownDetail = N.shownDetail !== null ? U.chosen : null;
        H.s = U;
      } else H.s = demo(v);
      old = v; return H.s;
    },
    get byHand() { return B.manual || takenOver; },
  };
  return H;
}
