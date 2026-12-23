// Player state: lesson time, playback, speed, bookmarks. Untouched it is demo(v), touched it is a real player.
import { buildControls } from './controls.js';
import { TOTAL, LESSON, CHAPTERS, SPEED, RIBBON_TIME, DESK_TIME, demo, clamp, chapterIndex, clockText } from './time.js';
import { cityMixAt } from './camera.js';

export const MAX_MARKS = 6, MAX_LENGTH = 40;
export function buildState({ text, calm }) {
  const B = buildControls({ total: TOTAL });
  const H = {
    B, L: 0, Lv: 0, playing: false, speed: 1, marks: [], form: null, text: '', toDesk: 0, toDeskGoal: 0, selected: null, pause: 1, near: 0, rush: 0, pressed: null, tied: 0,
    manual: false, soft: 0,
  };
  let gap = 0, gapSpeed = 0, w = 3.2, nextId = 1, prevLv = 0, wasManual = false, toDeskGap = 0, sampleMark = null;
  const messages = [];
  H.listen = (f) => messages.push(f);
  const say = (n, x) => messages.forEach((f) => f(n, x));

  function jump(L, quick = false) {
    L = clamp(L, 0, LESSON);
    const f = H.L - L;
    gap += f;
    w = quick ? 7 : Math.abs(gap) > 24 ? 3.2 : 5;
    H.L = L;
    if (calm && Math.abs(gap) > 12) {   // reduced motion: a short blur instead of a flight
      gap = gapSpeed = 0;
      H.soft = 1;
    }
  }
  function takeOver() {   // from the demo to the player: the state of this moment goes on
    if (!H.manual) {
      H.manual = true;
      if (H.form) {   // the demo form was open: it stays open for the visitor, and the lesson waits at this second
        H.form = { fresh: true };
        H.playing = false;
      }
      H.toDeskGoal = H.toDesk > .5 ? 1 : 0;
      gap = H.Lv - H.L;
      gapSpeed = -.6 * w * gap;
    }
    B.touch();
  }
  H.touch = takeOver;
  H.setPlaying = (h) => {
    takeOver();
    const y = h ?? !H.playing;
    if (y && H.L >= LESSON - .05) jump(0);
    H.playing = y;
    if (y) {
      H.toDeskGoal = 0;
      H.form = null;
    }
    say('playing', y);
  };
  H.seek = (L, { quick = false } = {}) => {
    takeOver();
    H.toDeskGoal = 0;
    jump(L, quick);
  };
  H.chapter = (i) => {
    H.seek(CHAPTERS[i].t);
    H.form = null;
    H.playing = true;
    say('chapter', i);
  };
  H.next = (d) => {
    const n = chapterIndex(H.L);
    if (d > 0) return n + 1 < CHAPTERS.length ? H.chapter(n + 1) : H.seek(LESSON);
    H.chapter(H.L - CHAPTERS[n].t > 3 ? n : Math.max(0, n - 1));
  };
  H.putSpeed = (t) => {
    takeOver();
    H.speed = t ?? SPEED[(SPEED.indexOf(H.speed) + 1) % SPEED.length];
  };
  H.openForm = () => {
    takeOver();
    H.playing = false;
    H.toDeskGoal = 0;
    H.form = { fresh: true };
    say('form');
  };
  H.closeForm = () => {
    takeOver();
    H.form = null;
  };
  const activeMarks = () => H.marks.filter((b) => !b.leaving);
  H.list = () => activeMarks().sort((a, b) => a.t - b.t);
  function findSlot() {   // ribbon slot: old ribbons that have already fallen free their place
    for (let i = 0; i < MAX_MARKS; i++) if (!H.marks.some((b) => b.slot === i)) return i;
    const k = H.marks.findIndex((b) => b.leaving);
    if (k < 0) return -1;
    return H.marks.splice(k, 1)[0].slot;
  }
  function addMark(t, m, sample = false) {
    const slot = findSlot();
    if (slot < 0) return null;
    const b = { id: nextId++, t, text: m, arrival: 0, leaving: false, slot, sample };
    H.marks.push(b);
    return b;
  }
  H.save = (m) => {
    takeOver();
    m = m.trim().slice(0, MAX_LENGTH);
    if (!m) return 'empty';
    const existing = activeMarks().find((b) => clockText(b.t) === clockText(H.L));
    if (existing) {
      existing.text = m;
      existing.sample = false;
      H.form = null;
      return 'updated';
    }
    if (activeMarks().length >= MAX_MARKS) return 'tooMany';
    H.latest = addMark(H.L, m);
    H.form = null;
    say('saved', H.latest);
    return 'added';
  };
  H.erase = (id) => {
    takeOver();
    const b = H.marks.find((q) => q.id === id);
    if (!b) return;
    b.leaving = true;
    if (H.selected === b) H.toDeskGoal = 0;
  };
  H.openMark = (id) => {   // bookmark: the player returns exactly to the saved time and the camera comes out to the desk
    takeOver();
    const b = H.marks.find((q) => q.id === id && !q.leaving);
    if (!b) return;
    H.form = null;
    jump(b.t);
    H.playing = false;
    H.selected = b;
    H.toDeskGoal = 1;
    say('mark', b);
  };

  function fromDemo(v, live) {
    const D = demo(v, text);
    if (calm) {   // reduced motion: the demo blurs as well instead of flying
      D.Lv = D.L;
      H.soft = Math.max(live ? H.soft : 0, 1 - D.sinceJump / .5);
    }
    if (live && wasManual) {   // a smooth return from manual to the demo: the gaps fade out
      gap = H.Lv - D.Lv;
      gapSpeed = 0;
      w = 3.2;
      toDeskGap = H.toDesk - D.toDesk;
      for (const b of H.marks) if (b.sample) b.leaving = true;
      sampleMark = null;
    }
    H.L = D.L;
    H.playing = D.playing;
    H.speed = D.speed;
    H.form = D.form ? { fresh: false } : null;
    H.text = D.text;
    H.pressed = D.pressed;
    H.pause = live ? H.pause : D.pause;
    H.near = live ? H.near : D.near;
    H.D = D;
    if (!live) {
      if (!sampleMark) sampleMark = { id: 0, t: 96, text, arrival: 0, leaving: false, slot: 0, sample: true };
      sampleMark.arrival = D.arrival;
      sampleMark.leaving = !D.mark;
      H.marks = D.arrival > 0 ? [sampleMark] : [];
    } else {
      if (D.mark && (!sampleMark || sampleMark.leaving || !H.marks.includes(sampleMark))) {
        const existing = activeMarks().find((b) => clockText(b.t) === '01:36');
        sampleMark = existing || addMark(96, text, true) || activeMarks()[0];
      }
      if (!D.mark && sampleMark) {
        if (sampleMark.sample) sampleMark.leaving = true;
        sampleMark = null;
      }
    }
    if (D.mark) H.selected = sampleMark;
    return D;
  }

  H.update = (s) => {
    const v = B.update(s), dt = s.live ? B.dt : 0;
    // while the lesson plays or a note is being written the visitor is busy: the 25 s are counted from the pause
    if (H.manual && s.live && (H.playing || H.isWriting?.())) B.touch();
    if (s.live && H.manual && !B.manual) {   // untouched for 25 s: the demo from the start
      H.manual = false;
      wasManual = true;
      B.v = 0;
    }
    let toDesk;
    if (!s.live) H.manual = false;
    if (!H.manual) {
      const D = fromDemo(s.live ? B.v : v, s.live);
      wasManual = false;
      toDesk = D.toDesk;
      if (s.live) {
        settle(dt);
        toDeskGap *= Math.exp(-dt * 2.4);
        H.Lv = D.Lv + gap;
        toDesk = clamp(D.toDesk + toDeskGap);
      } else H.Lv = D.Lv;
    } else {
      H.pressed = null;
      if (H.playing) {
        H.L = Math.min(LESSON, H.L + dt * H.speed);
        if (H.L >= LESSON) {
          H.playing = false;
          say('finished');
        }
      }
      settle(dt);
      H.Lv = H.L + gap;
      toDesk = H.toDesk + clamp(H.toDeskGoal - H.toDesk, -dt / DESK_TIME, dt / DESK_TIME);
      if (H.selected?.leaving && H.toDesk < .01) H.selected = null;
    }
    H.Lv = clamp(H.Lv, 0, LESSON);
    H.toDesk = toDesk;
    if (s.live) {
      const move = (n, m, time) => { H[n] += clamp(m - H[n], -dt / time, dt / time); };
      move('pause', H.playing ? 0 : 1, 1.2);
      const shouldBeNear = H.manual ? Math.abs(H.L - 96) < 9 && !H.playing && (!!H.form || H.marks.some((b) => Math.abs(b.t - H.L) < 1)) : H.D.near > 0;
      move('near', shouldBeNear ? 1 : 0, 2.4);
      for (const b of H.marks) b.arrival = clamp(b.arrival + (b.leaving ? -dt / 2.4 : dt / RIBBON_TIME));
      H.marks = H.marks.filter((b) => !(b.leaving && b.arrival <= 0));
      H.soft = Math.max(0, H.soft - dt / .5);
      H.rush = clamp((dt > 0 ? Math.abs(H.Lv - prevLv) / dt : 0) / 14 - .25);
    } else {
      const o = demo(Math.max(0, v - .03), text);
      H.rush = clamp(Math.abs(H.Lv - o.Lv) / .03 / 14 - .25);
    }
    prevLv = H.Lv;
    H.M = cityMixAt(H.Lv);
    H.v = B.v;
    return H;
  };
  function settle(dt) {   // critical damping: after a jump the camera flies to catch up and the gap ends at exactly 0
    if (gap === 0 && gapSpeed === 0) return;
    const e = Math.exp(-w * dt), q = gapSpeed + w * gap;
    gap = (gap + q * dt) * e;
    gapSpeed = (gapSpeed - w * q * dt) * e;
    if (Math.abs(gap) < .004 && Math.abs(gapSpeed) < .05) gap = gapSpeed = 0;
  }
  return H;
}
