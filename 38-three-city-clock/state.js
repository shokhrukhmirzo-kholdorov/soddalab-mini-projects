// State of the planner: from v in the demo, from the viewer's choices after a touch
import { T, demo } from './timeline.js';
import { HOME, TRIO, CITIES, LATEST, compute, rows, icsText, nextWorkday } from './timezones.js';

export const MANY = 6;
export function buildState(B, { lang }) {
  const blank = () => ({ mark: false, city: [], minutes: 900, isOpen: false, approval: false, saved: false });
  let U = blank();
  // when the terms of a confirmed meeting change, the confirmation is dropped and the cities line up again
  const undoConfirm = () => {
    U.saved = false;
    if (!U.approval) return;
    U.approval = false;
    if (B.v > T.approval + .1) B.goTo(T.linedUp);
  };
  const H = {
    s: blank(), meetingDate: nextWorkday(), file: null, message: null,
    takeOver() { if (!B.manual) U = { ...demo(B.v) }; B.touch(); },
    tally: () => compute(H.meetingDate, H.s.city.length ? H.s.city : [HOME]),
    row: () => (H.s.mark ? rows(H.meetingDate, H.s.minutes, H.s.city) : []),
    everyoneFits: () => H.s.mark && H.row().every((q) => q.fit),
    // ---------- actions ----------
    markHome() {
      H.takeOver();
      if (U.mark) return;
      Object.assign(U, blank(), { mark: true, city: [HOME] });
      if (!B.proceed('mark')) B.goTo(T.mark + .05);
    },
    add(id) {
      H.takeOver();
      if (!CITIES[id] || U.city.includes(id) || U.city.length >= MANY) return;
      if (!U.mark) H.markHome();
      U.city = [...U.city, id];
      undoConfirm();
      // for a city of the story the camera goes to its stage; when the shared hours are already shown, it stays
      if (U.isOpen || !TRIO.includes(id)) return;
      if (B.waiting === id && B.proceed(id)) return;
      if (B.v < T[id] + .2) B.goTo(T[id] + .1);
    },
    take(id) {
      H.takeOver();
      if (id === HOME) return;
      if (!U.city.includes(id)) return;
      U.city = U.city.filter((x) => x !== id);
      undoConfirm();
    },
    open() {
      H.takeOver();
      if (!U.mark) H.markHome();
      U.isOpen = true;
      if (B.waiting !== 'isOpen' || !B.proceed('isOpen')) B.goTo(T.isOpen + .1);
    },
    time(d) {
      H.takeOver();
      if (!U.mark) H.markHome();
      const y = Math.min(LATEST, Math.max(0, Math.round(d / 30) * 30));
      if (y === U.minutes) return;
      U.minutes = y;
      U.saved = false;
      if (U.isOpen) {   // when the time changes, the cities line up again
        if (B.waiting === 'time') B.proceed('time');
        else if (U.approval || B.v > T.approval + .1) B.goTo(T.linedUp);
        U.approval = false;
      }
    },
    day(meetingDate) {
      if (!/^\d{4}-\d\d-\d\d$/.test(meetingDate) || !(Date.parse(meetingDate) > 0)) return false;
      H.takeOver();
      if (meetingDate !== H.meetingDate) { H.meetingDate = meetingDate; undoConfirm(); }
      return true;
    },
    confirm() {
      H.takeOver();
      U.isOpen = U.approval = true;
      if (B.waiting !== 'approval' || !B.proceed('approval')) B.goTo(T.approval + .1);
    },
    // a real calendar file
    save() {
      H.takeOver();
      const text = icsText({ meetingDate: H.meetingDate, minutes: U.minutes, ids: U.city, lang });
      const nameOf = `${lang === 'en' ? 'meeting' : 'uchrashuv'}-${H.meetingDate}-${String(U.minutes / 60 | 0).padStart(2, '0')}${String(U.minutes % 60).padStart(2, '0')}.ics`;
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url; a.download = nameOf;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      H.file = { nameOf, text };
      U.isOpen = U.approval = U.saved = true;
      if (B.waiting !== 'save' || !B.proceed('save')) B.goTo(T.save + .1);
    },
    again() { H.takeOver(); if (B.waiting !== 'fresh' || !B.proceed('fresh')) B.goTo(T.fresh + .1); },
    update(v, live) {
      if (B.turned) U = blank();
      H.s = live && B.manual ? U : demo(v);
      if (live && B.manual) {   // gates whose condition is met open by themselves
        const k = B.waiting;
        if (k === 'mark' && U.mark) B.open(k);
        else if (TRIO.includes(k) && (U.city.includes(k) || U.isOpen)) B.open(k);
        else if (k === 'isOpen' && U.isOpen) B.open(k);
        else if (k === 'time' && (U.approval || H.everyoneFits())) B.open(k);
        else if (k === 'approval' && U.approval) B.open(k);
        else if (k === 'save' && U.saved) B.open(k);
      }
      return H.s;
    },
  };
  return H;
}
