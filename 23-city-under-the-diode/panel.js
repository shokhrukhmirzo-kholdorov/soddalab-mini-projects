// Player interface: timeline, buttons, lists of chapters and bookmarks (real HTML)
import { LESSON, CHAPTERS, SPEED, clockText, chapterIndex } from './time.js';
import { MAX_MARKS, MAX_LENGTH } from './state.js';
import { TEXT } from './text.js';

const ICONS = {
  playing: '<path d="M7 4.5v15l13-7.5z"/>', pause: '<path d="M6 4.5h4.4v15H6zM13.6 4.5H18v15h-4.4z"/>', previous: '<path d="M5 5h2.6v14H5zM20 5v14L9 12z"/>', next: '<path d="M16.4 5H19v14h-2.6zM4 5v14l11-7z"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.6L6 21z"/>', erase: '<path d="M5.6 4.2 12 10.6l6.4-6.4 1.4 1.4L13.4 12l6.4 6.4-1.4 1.4L12 13.4l-6.4 6.4-1.4-1.4L10.6 12 4.2 5.6z"/>',
  sound1: '<path d="M3 9v6h4l6 5V4L7 9zm12.5-1.8v9.6c1.9-.8 3-2.6 3-4.8s-1.1-4-3-4.8z"/>', sound0: '<path d="M3 9v6h4l6 5V4L7 9zm12.3.7L17.6 12l-2.3 2.3 1.2 1.2 2.3-2.3 2.3 2.3 1.2-1.2L20 12l2.3-2.3-1.2-1.2-2.3 2.3-2.3-2.3z"/>',
  fullscreen: '<path d="M4 4h6v2.2H6.2V10H4zm10 0h6v6h-2.2V6.2H14zM4 14h2.2v3.8H10V20H4zm13.8 0H20v6h-6v-2.2h3.8z"/>', back: '<path d="M15 5v14l-9-7z"/>', forward: '<path d="M9 5v14l9-7z"/>',
};
ICONS.fullscreenOff = '<path d="M7.8 4H10v6H4V7.8h3.8zM14 4h2.2v3.8H20V10h-6zM4 14h6v6H7.8v-3.8H4zm10 0h6v2.2h-3.8V20H14z"/>';
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

export function buildPanel({ H, lang, sound }) {
  const T = TEXT[lang], $ = (s) => root.querySelector(s), root = document.createElement('div');
  document.title = T.heading;
  root.id = 'player';
  root.innerHTML = `
  <header class="head"><p>${T.subject}</p><h1>${T.lesson}</h1><p id="hint" class="hint" aria-live="polite"></p></header>
  <button id="tag" class="tag" type="button" hidden><b></b><span></span></button>
  <section class="transport" aria-label="${T.lesson}">
    <div class="timeline"><div class="trace" aria-hidden="true">${CHAPTERS.map((b, i) => `<i style="left:${b.t / LESSON * 100}%;right:${100 - (CHAPTERS[i + 1]?.t ?? LESSON) / LESSON * 100}%"><u></u></i>`).join('')}</div>
      <input id="time" type="range" min="0" max="${LESSON}" step="0.1" value="0" aria-label="${T.time}"><div class="flags"></div><output class="cursor" hidden></output></div>
    <div class="buttons"><button type="button" id="previous" aria-label="${T.previous}">${svg('previous')}</button><button type="button" id="playing" class="primary"></button><button type="button" id="next" aria-label="${T.next}">${svg('next')}</button>
      <p class="clock"><b id="now">00:00</b><span> / ${clockText(LESSON)}</span></p><button type="button" id="speed"></button><button type="button" id="sound"></button><button type="button" id="fullscreen" aria-label="${T.fullscreen}">${svg('fullscreen')}</button>
      <button type="button" id="bookmark" class="red">${svg('bookmark')}<span>${T.addShort}</span></button></div>
  </section>
  <aside class="notebook">
    <div class="tabs" role="tablist"><button type="button" role="tab" id="tab0" aria-controls="page0">${T.chapters}</button><button type="button" role="tab" id="tab1" aria-controls="page1">${T.bookmarks} <b id="markCount"></b></button></div>
    <section id="page0" aria-labelledby="title0"><h2 id="title0">${T.chapters}</h2><ol class="chapters">${CHAPTERS.map((b, i) => `<li><button type="button" data-chapter="${i}"><span class="title">${T.chapter[i][0]}</span><time>${clockText(b.t)}</time><small>${T.chapter[i][1]}</small></button></li>`).join('')}</ol></section>
    <section id="page1" aria-labelledby="title1"><h2 id="title1">${T.bookmarks}</h2>
      <form id="form" hidden novalidate><label for="text"></label><div class="row"><button type="button" id="back" aria-label="${T.back}">${svg('back')}</button><input id="text" type="text" maxlength="${MAX_LENGTH}" autocomplete="off" placeholder="${T.example}" aria-describedby="error"><button type="button" id="forward" aria-label="${T.forward}">${svg('forward')}</button></div>
        <p id="error" class="error" role="alert"></p><div class="row"><button type="submit" id="save" class="red">${T.save}</button><button type="button" id="cancel">${T.cancel}</button></div></form>
      <ul class="marks"></ul><p class="noMarks">${T.noMarks}</p></section>
    <p class="sample">${T.sample}</p>
  </aside>`;
  document.body.append(root);
  const E = Object.fromEntries(['hint', 'tag', 'time', 'playing', 'now', 'speed', 'sound', 'fullscreen', 'bookmark', 'markCount', 'form', 'text', 'error', 'save', 'next', 'previous', 'tab0', 'tab1', 'page0', 'page1', 'back', 'forward', 'cancel'].map((n) => [n, $('#' + n)]));
  const cursor = $('.cursor'), timeline = $('.timeline'), flagRow = $('.flags'), markList = $('.marks'), noMarks = $('.noMarks'), filled = [...root.querySelectorAll('.trace u')], chapter = [...root.querySelectorAll('[data-chapter]')], message = document.getElementById('message');
  const setText = (e, m) => { if (e.textContent !== m) e.textContent = m; }, setAttr = (e, n, q) => { if (e.getAttribute(n) !== String(q)) e.setAttribute(n, q); };
  const say = (m) => { if (message) message.textContent = m; };

  // ---------- actions ----------
  let tab = 0, scrubbing = null, writeFocus = false;
  const setTab = (n) => {
    tab = n;
    for (const i of [0, 1]) {
      setAttr(E['tab' + i], 'aria-selected', i === n);
      E['page' + i].classList.toggle('opened', i === n);
    }
  };
  E.tab0.onclick = () => { H.touch(); setTab(0); };
  E.tab1.onclick = () => { H.touch(); setTab(1); };
  E.playing.onclick = () => H.setPlaying();
  E.previous.onclick = () => H.next(-1);
  E.next.onclick = () => H.next(1);
  E.speed.onclick = () => H.putSpeed();
  E.sound.onclick = () => { H.touch(); sound.toggle(); };
  if (!document.documentElement.requestFullscreen) E.fullscreen.hidden = true;
  E.fullscreen.onclick = () => {
    H.touch();
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  };
  document.addEventListener('fullscreenchange', () => {
    const t = !!document.fullscreenElement;
    E.fullscreen.innerHTML = svg(t ? 'fullscreenOff' : 'fullscreen');
    setAttr(E.fullscreen, 'aria-label', t ? T.fullscreenOff : T.fullscreen);
  });
  const openForm = () => {
    H.openForm();
    E.text.value = '';
    setText(E.error, '');
    E.text.removeAttribute('aria-invalid');
    setTab(1);
    draw();
    E.text.focus({ preventScroll: true });
  };
  E.bookmark.onclick = () => (H.manual && H.form ? E.text.focus() : openForm());
  E.cancel.onclick = () => { H.closeForm(); draw(); E.bookmark.focus(); };
  E.back.onclick = () => H.seek(Math.max(0, Math.floor(H.L) - 1), { quick: true });
  E.forward.onclick = () => H.seek(Math.min(LESSON, Math.floor(H.L) + 1), { quick: true });
  E.text.addEventListener('focus', () => { if (!H.manual) openForm(); });   // text typed by the demo is not left to the visitor: the field opens empty
  E.text.oninput = () => { H.touch(); setText(E.error, ''); E.text.removeAttribute('aria-invalid'); };
  E.form.onsubmit = (e) => {
    e.preventDefault();
    const n = H.save(E.text.value), t = clockText(H.L);
    if (n === 'empty' || n === 'tooMany') {
      setText(E.error, T[n]);
      setAttr(E.text, 'aria-invalid', true);
      E.text.focus();
      return;
    }
    say(T.say[n](t));
    draw();
    E.bookmark.focus({ preventScroll: true });
  };
  H.isWriting = () => document.activeElement === E.text && E.text.value.trim() !== '';
  for (const b of chapter) b.onclick = () => H.chapter(+b.dataset.chapter);
  // timeline: playback waits while it is dragged and goes on when it is released
  E.time.addEventListener('pointerdown', () => {
    H.touch();
    scrubbing = { playing: H.playing };
    H.playing = false;
  });
  E.time.addEventListener('input', () => H.seek(+E.time.value, { quick: true }));
  const released = () => {
    if (!scrubbing) return;
    const s = scrubbing;
    scrubbing = null;
    if (s.playing && H.L < LESSON) H.setPlaying(true);
  };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, released);
  timeline.addEventListener('pointermove', (e) => {
    const r = E.time.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left - 8) / (r.width - 16)));
    if (e.pointerType === 'touch' && !scrubbing) return;
    cursor.hidden = false;
    cursor.textContent = `${clockText(f * LESSON)}  ${T.chapter[chapterIndex(f * LESSON)][0]}`;
    cursor.style.left = `clamp(62px, ${(f * 100).toFixed(2)}%, calc(100% - 62px))`;
  });
  for (const n of ['pointerleave', 'pointerup']) timeline.addEventListener(n, () => { cursor.hidden = true; });
  // keyboard: as in a real player
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target === E.text) {
      if (e.key === 'Escape') E.cancel.click();
      return;
    }
    if (e.target.role === 'tab' && /^Arrow(Left|Right)$/.test(e.key)) {   // the arrow keys switch the tabs
      e.preventDefault();
      E['tab' + (1 - tab)].click();
      E['tab' + tab].focus();
      return;
    }
    const button = e.target.tagName === 'BUTTON', k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const action = {
      ' ': () => H.setPlaying(), k: () => H.setPlaying(), ArrowLeft: () => H.seek(H.L - 5), ArrowRight: () => H.seek(H.L + 5), j: () => H.seek(H.L - 10), l: () => H.seek(H.L + 10),
      Home: () => H.seek(0), End: () => H.seek(LESSON), b: openForm, x: openForm, m: () => E.sound.click(), '>': () => E.speed.click(), 1: () => H.chapter(0), 2: () => H.chapter(1), 3: () => H.chapter(2), 4: () => H.chapter(3),
      Escape: () => H.form && E.cancel.click(),
    }[k];
    if (!action || (button && (k === ' ' || k === 'Enter'))) return;
    e.preventDefault();
    if (e.repeat && !k.startsWith('Arrow')) return;
    action();
  });
  addEventListener('pointerdown', () => { if (H.manual) H.touch(); });
  E.tag.onclick = () => H.openMark(+E.tag.dataset.id);

  // ---------- list ----------
  let listKey = '';
  function list() {
    const R = H.list(), k = R.map((b) => b.id + b.text + b.t).join('|');
    if (k === listKey) return;
    listKey = k;
    const active = document.activeElement?.closest?.('.marks') ? 1 : 0;
    markList.replaceChildren(...R.map((b) => {
      const li = document.createElement('li'), a = document.createElement('button'), o = document.createElement('button'), n = document.createElement('span'), t = document.createElement('time');
      a.type = o.type = 'button';
      a.dataset.mark = b.id;
      o.dataset.erase = b.id;
      a.setAttribute('aria-label', T.returnLabel(clockText(b.t), b.text));
      o.setAttribute('aria-label', T.erase(b.text));
      n.textContent = b.text;
      t.textContent = clockText(b.t);
      o.innerHTML = svg('erase');
      a.append(t, n);
      a.onclick = () => { H.openMark(b.id); say(T.say.mark(clockText(b.t))); };
      o.onclick = () => H.erase(b.id);
      li.append(a, o);
      return li;
    }));
    flagRow.replaceChildren(...R.map((b) => {
      const a = document.createElement('button');
      a.type = 'button';
      a.dataset.flag = b.id;
      a.style.left = `calc(8px + (100% - 16px) * ${b.t / LESSON})`;
      a.setAttribute('aria-label', T.returnLabel(clockText(b.t), b.text));
      a.title = `${clockText(b.t)}  ${b.text}`;
      a.onclick = () => H.openMark(b.id);
      return a;
    }));
    noMarks.hidden = R.length > 0;
    setText(E.markCount, R.length ? String(R.length) : '');
    if (active) E.bookmark.focus({ preventScroll: true });
  }
  function hintKey() {   // what can be done now
    if (H.form) return 'write';
    if (H.toDesk > .5 && H.toDeskGoal) return 'resume';
    const R = H.list();
    if (R.length) {
      if (R.some((b) => Math.abs(b.t - H.L) < 6)) return H.L < 180 ? 'next' : 'ribbon';
      return 'ribbon';
    }
    if (H.L >= 95.9 && H.L < 97 && !H.playing) return 'bookmark';
    if (H.L >= 79.9 && H.L < 97) return 'pause';
    if (H.L < 80) return !H.playing && H.L < .1 ? 'begin' : 'connecting';
    return H.playing ? 'connecting' : 'bookmark';
  }

  // ---------- every frame ----------
  let oldH = {}, hadForm = false;
  function draw() {
    const t = clockText(H.L), n = chapterIndex(H.L);
    setText(E.now, t);
    if (!scrubbing) E.time.value = H.L.toFixed(1);
    setAttr(E.time, 'aria-valuetext', T.ofTotal(t, clockText(LESSON)) + ', ' + T.chapter[n][0]);
    root.style.setProperty('--p', H.L / LESSON);
    CHAPTERS.forEach((b, i) => {
      const o = CHAPTERS[i + 1]?.t ?? LESSON, f = Math.min(1, Math.max(0, (H.L - b.t) / (o - b.t)));
      filled[i].style.transform = `scaleX(${f.toFixed(4)})`;
      chapter[i].style.setProperty('--f', f.toFixed(3));
      if (i === n) setAttr(chapter[i], 'aria-current', 'true');
      else chapter[i].removeAttribute('aria-current');
    });
    if (oldH.playing !== H.playing) {
      E.playing.innerHTML = svg(H.playing ? 'pause' : 'playing');
      setAttr(E.playing, 'aria-label', H.playing ? T.pause : T.playing);
    }
    if (oldH.speed !== H.speed) {
      setText(E.speed, String(H.speed).replace('.', lang === 'en' ? '.' : ',') + '×');
      setAttr(E.speed, 'aria-label', `${T.speed}: ${H.speed}×`);
    }
    if (oldH.sound !== sound.lit) {
      E.sound.innerHTML = svg(sound.lit ? 'sound1' : 'sound0');
      setAttr(E.sound, 'aria-label', sound.lit ? T.musicOff : T.musicOn);
      setAttr(E.sound, 'aria-pressed', sound.lit);
    }
    oldH = { playing: H.playing, speed: H.speed, sound: sound.lit };
    const f = !!H.form;
    if (f !== hadForm) {
      E.form.hidden = !f;
      hadForm = f;
      root.classList.toggle('isTyping', f);
    }
    if (!H.manual) {   // in the demo the interface moves as well
      if (f) E.text.value = H.text;
      setTab(H.v > 13.2 && H.v < 20.8 || H.v > 27.6 && H.v < 34.1 ? 1 : 0);
    }
    if (f) setText(E.form.querySelector('label'), T.noteFor(t));
    list();
    root.classList.toggle('full', H.list().length >= MAX_MARKS);
    const b = H.pressed, pressable = {
      playing: E.playing, speed: E.speed, bookmark: E.bookmark, save: E.save, tag: E.tag, chapter0: chapter[0], chapter1: chapter[1], chapter2: chapter[2], erase: markList.querySelector('[data-erase]'),
    };
    for (const n2 in pressable) pressable[n2]?.classList.toggle('pressed', b === n2);
    for (const a of markList.querySelectorAll('[data-mark]')) {
      const m = H.toDesk > .3 && H.selected && +a.dataset.mark === H.selected.id;
      if (m) setAttr(a, 'aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    setText(E.hint, H.manual || H.v < 36 ? T.hint[hintKey()] : T.hint.begin);
  }
  setTab(0);
  let area = null;
  return {
    T, draw,
    // the rectangle where the video is seen
    videoArea() {
      const W = innerWidth, h = innerHeight, d = $('.notebook').getBoundingClientRect(), b = $('.transport').getBoundingClientRect(), upright = d.left < 4;
      area = { x: 0, y: upright ? 34 : 0, w: upright ? W : d.left, h: upright ? b.top - 34 : h - 70 * Math.min(1, h / 810), lower: upright ? b.top : b.top, top: $('.head').getBoundingClientRect().bottom };
      return area;
    },
    tag(b, x, y, shown) {
      if (!b || !shown || !area) {
        if (!E.tag.hidden) E.tag.hidden = true;
        return;
      }
      if (E.tag.hidden) E.tag.hidden = false;
      E.tag.dataset.id = b.id;
      setText(E.tag.children[0], clockText(b.t));
      setText(E.tag.children[1], b.text);
      setAttr(E.tag, 'aria-label', T.returnLabel(clockText(b.t), b.text));
      const w = E.tag.offsetWidth, h = E.tag.offsetHeight;
      E.tag.style.transform = `translate(${Math.round(Math.min(area.w - w - 10, Math.max(10, x - w / 2)))}px,${Math.round(Math.min(area.lower - h - 8, Math.max(area.top + 4, y)))}px)`;
    },
  };
}
