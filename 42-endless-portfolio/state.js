// The flow of events: demo time and the visitor's state. The title, the chosen project, the view and the draft live here
import { buildControls } from './controls.js';
import { PROJECT, TEXT } from './texts.js';
import { ORDER } from './photo.js';
import { graphemes, adapting } from './characters.js';
import { ease, lerp } from '../shared/utils.js';

export const TOTAL = 37,
  PX = { narrow: 390, wide: 1280, most0: 320, most1: 1440 };
export const PLACE = { museum: 3.9, open: 8.9, write: 14.9, single: 20.9, sideBySide: 33.6 };
const KEY = 'arch-studio-draft';

// ---------- text of the demo: who types what depends on time only ----------
export function filmText(v, lang) {
  const M = TEXT[lang],
    A = PROJECT.courtyard[lang][0],
    typed = (s, a, b) => s.slice(0, Math.floor(Math.min(1, Math.max(0, (v - a) / (b - a))) * s.length + 0.001));
  if (v < 10.75 || v > 36.4) return { text: A, write: false };
  if (v < 11.2) return { text: A, write: true, choice: [0, A.length] };
  if (v < 14) return { text: typed(M.long, 11.2, 13.6), write: true };
  if (v < 21.8) return { text: M.long, write: false };
  if (v < 22.4) return { text: M.long, write: true, choice: [0, M.long.length] };
  if (v < 24.1) return { text: typed(M.short, 22.4, 23.7), write: true };
  return { text: M.short, write: false };
}
// movements of the scene: all of them smooth functions of v
export function phase(v) {
  return {
    ray: ease(3.9, 5.3, v) * (1 - ease(9.6, 10.6, v)),
    lift: ease(4.6, 6.9, v) * (1 - ease(34, 35.9, v)),
    exit: ease(9.1, 11, v),
    seam: ease(15.0, 16.7, v),
    before: ease(16.3, 17.3, v),
    sh: ease(16.7, 18.9, v),
    sideBySide: ease(28.1, 30.9, v),
    close: ease(34, 35.9, v),
    ring:
      v > 4.8 && v < 9
        ? [(v - 4.8) * 1.15, Math.exp(-(v - 4.8) * 0.75) * ease(4.8, 5.4, v)]
        : v > 34.2
          ? [(v - 34.2) * 1.3, Math.exp(-(v - 34.2) * 0.9) * ease(34.2, 34.8, v)]
          : [9, 0],
  };
}

export class Stream {
  constructor(lang, calm = false) {
    this.lang = lang;
    this.calm = calm;
    this.M = TEXT[lang];
    this.titles = {};
    for (const id of ORDER) this.titles[id] = this.original(id);
    this.B = buildControls({
      total: TOTAL,
      stopping: [
        { t: PLACE.museum, title: 'open' },
        { t: PLACE.open, title: 'edit' },
        { t: PLACE.write, title: 'en' },
        { t: PLACE.single, title: 'short' },
        { t: PLACE.sideBySide, title: 'close' },
      ],
      calm: 25,
    });
    this.seat = 0;
    this.interval = 0;
    this.flight = null;
    this.later = null;
    this.text = this.original('courtyard');
    this.edit = null;
    this.px = null;
    this.above = -1;
    this.again = false;
    this.savedOne = {};
    this.message = 'onlyHere';
    this.undoData = null;
    this.live = false;
    this.letterT = 0;
  }
  original(id) {
    return PROJECT[id][this.lang][0];
  }
  get v() {
    return this.B.v;
  }
  get id() {
    return ORDER[((this.seat % 4) + 4) % 4];
  }
  get isOpen() {
    return this.v > 4.05 && this.v < 35.5 && !this.flight;
  }
  // ---------- draft ----------
  readDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.title && typeof d.title === 'object')
        for (const id of ORDER)
          if (Object.hasOwn(d.title, id) && typeof d.title[id] === 'string') {
            const m = adapting(d.title[id]).m.trim();
            if (m === this.original(id)) continue;
            this.titles[id] = this.savedOne[id] = m;
            this.message = 'restored';
          }
    } catch {
      /* a damaged draft is ignored */
    }
  }
  hasChanged() {
    return ORDER.some((id) => this.titles[id] !== (this.savedOne[id] ?? this.original(id)));
  }
  save() {
    this.touch();
    if (this.edit) this.finish(true);
    const title = {};
    for (const id of ORDER) if (this.titles[id] !== this.original(id)) title[id] = this.titles[id];
    try {
      localStorage.setItem(KEY, JSON.stringify({ title }));
      this.savedOne = title;
      this.message = 'saved';
      this.undoData = null;
    } catch {
      this.message = 'error';
    }
  }
  clean() {
    this.touch();
    if (this.edit) this.finish(false);
    if (this.undoData) {
      this.titles = this.undoData;
      this.undoData = null;
      this.message = this.hasChanged() ? 'changed' : 'onlyHere';
      return;
    }
    this.undoData = { ...this.titles };
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* not permitted */
    }
    this.savedOne = {};
    for (const id of ORDER) this.titles[id] = this.original(id);
    this.message = 'cleared';
  }
  // ---------- actions of the visitor ----------
  touch() {
    const B = this.B;
    if (!B.manual) {
      const v = this.v;
      this.again = false; // the demo title on screen goes on from here; a saved draft takes precedence
      if (v > 10.75 && v < 35 && this.savedOne.courtyard === undefined && this.titles.courtyard === this.original('courtyard') && !this.undoData) {
        this.titles.courtyard = v < 21.8 ? this.M.long : this.M.short;
        this.message = 'changed';
      }
      if (v > 21 && v < 28) B.present(PLACE.single);
      else if (v > 28 && v < 34) B.present(PLACE.sideBySide);
      else if (v >= 34) B.present(PLACE.museum, 9);
    }
    B.touch();
  }
  open(id) {
    this.touch();
    if (this.edit) this.finish(true);
    const n = (ORDER.indexOf(id) - ORDER.indexOf(this.id) + 4) % 4;
    if (!n && !this.flight) {
      this.later = null;
      if (this.v < 4.05 || this.v > 33.7) {
        if (this.v > 33.7) {
          this.B.present(PLACE.museum, 9);
          this.later = { n: 0 };
        } else this.B.present(PLACE.open);
      }
      return;
    }
    this.later = { id };
    if (this.v > 4) this.B.present(PLACE.museum, 6);
  }
  close() {
    this.touch();
    if (this.edit) this.finish(true);
    this.later = null;
    this.B.present(PLACE.museum - 0.4, 5);
  }
  select(kind) {
    // wide | narrow | side by side
    this.touch();
    this.later = null;
    if (this.edit) this.finish(true);
    if (!this.isOpen) return;
    if (kind === 'sideBySide') {
      if (this.px !== null && this.px < 640) this.px = null;
      this.B.present(PLACE.sideBySide);
      return;
    }
    this.px = PX[kind];
    this.B.present(PLACE.single);
  }
  width(px) {
    this.touch();
    if (!this.isOpen) return;
    this.later = null;
    this.px = Math.round(Math.min(PX.most1, Math.max(PX.most0, px)));
    if (this.v < PLACE.single - 0.1) this.B.present(PLACE.single);
    else if (this.appearance === 'sideBySide') this.px = Math.max(640, this.px);
  }
  get appearance() {
    return this.v > 29 || this.B.goal === PLACE.sideBySide
      ? 'sideBySide'
      : this.nowPx < 640 && (this.v > 16.7 || this.px !== null)
        ? 'narrow'
        : 'wide';
  }
  get nowPx() {
    return this.px ?? (this.B.manual ? (this.v < 15 ? PX.wide : PX.narrow) : lerp(PX.wide, PX.narrow, ease(16.7, 18.9, this.v)));
  }
  begin(which) {
    this.touch();
    // editing does not open while the frame sinks into the water
    if (!this.isOpen || this.edit || (this.B.goal !== null && this.B.goal < 4.05)) return false;
    const id = this.id;
    this.edit = { id, old: this.titles[id], which: which || (this.appearance === 'sideBySide' ? 'narrow' : 'single') };
    this.text = this.titles[id];
    this.undoData = null;
    if (this.v < 15.5) this.B.present(PLACE.write);
    return true;
  }
  // result: { m, cursor, cutOff }; the visitor is told when a surplus was cut
  write(m, cursor) {
    this.touch();
    const t = this.edit;
    if (!t) return { m, cursor, cutOff: false };
    const y = adapting(m, cursor);
    t.cutOff = y.cutOff;
    this.titles[t.id] = this.text = y.m;
    if (y.m !== t.old) this.message = y.cutOff ? 'cutOff' : 'changed';
    return y;
  }
  finish(save) {
    const t = this.edit;
    if (!t) return;
    this.edit = null;
    if (!save) this.titles[t.id] = t.old;
    else this.titles[t.id] = this.titles[t.id].trim();
    this.B.touch();
    if (!this.hasChanged()) this.message = Object.keys(this.savedOne).length ? 'saved' : 'onlyHere';
    else this.message = save && t.cutOff ? 'cutOff' : 'changed';
  }
  // ---------- every frame ----------
  update(s) {
    const B = this.B;
    if (!s.live) {
      B.update(s);
      this.seat = this.interval = 0;
      this.live = false;
      const f = filmText(s.t, this.lang);
      this.text = f.text;
      return f;
    }
    if (!this.live) {
      this.live = true;
      this.readDraft();
    }
    B.update(s);
    const dt = B.dt;
    if (B.manual && B.untouched()) this.gone();
    // from project to project: the frame sinks into the water and the camera flies through the arches to the next one
    if (this.later && B.v <= 4.0 && B.goal === null) {
      if (this.later.n === 0) {
        this.later = null;
        B.present(PLACE.open);
      } else {
        const n = (ORDER.indexOf(this.later.id) - ORDER.indexOf(this.id) + 4) % 4;
        this.flight = { a: this.seat, n, u: 0, T: this.calm ? 1 : 0.9 + n * 0.55, film: this.later.film };
        this.later = null;
        if (!n) {
          this.flight = null;
          B.present(PLACE.open);
        }
      }
    }
    if (this.flight) {
      const U = this.flight;
      if (!U.film) B.touch();
      U.u = Math.min(1, U.u + dt / U.T);
      // with reduced motion there is no flight through the arches: the change happens behind a curtain
      this.interval = U.a + U.n * (this.calm ? +(U.u >= 0.5) : ease(0, 1, U.u));
      if (U.u >= 1) {
        this.seat = this.interval = U.a + U.n;
        this.flight = null;
        this.px = null;
        this.text = B.manual ? this.titles[this.id] : this.original('courtyard');
        if (U.film) {
          B.film();
        } else B.present(PLACE.open);
      }
    }
    const F = filmText(B.v, this.lang),
      manual = B.manual && !this.again,
      goal = manual ? this.titles[this.id] : F.text;
    if (this.edit) this.text = this.titles[this.edit.id];
    else if (this.text !== goal) {
      // the title changes letter by letter
      this.letterT += dt;
      while (this.letterT > 0.022 && this.text !== goal) {
        this.letterT -= 0.022;
        const H = graphemes(this.text),
          N = graphemes(goal);
        let k = 0;
        while (k < N.length && H[k] === N[k]) k++;
        this.text = (k < H.length ? H.slice(0, Math.max(k, H.length - 2)) : N.slice(0, k + 1)).join('');
      }
    } else this.letterT = 0;
    return manual ? { text: this.text, write: !!this.edit } : { ...F, text: this.text };
  }
  gone() {
    if (this.edit) this.finish(true);
    this.px = null;
    if (this.id === 'courtyard' && !this.flight) {
      this.B.film();
      return;
    }
    if (this.later?.film || this.flight) return;
    this.B.present(PLACE.museum, 6);
    this.later = { id: 'courtyard', film: true };
  }
}
