// Settings panel: real HTML. On a computer all sections are open, on a phone one at a time
import { texts, hourText } from './texts.js';
import { stepAt } from './script.js';
import { MORNING } from './state.js';

const el = (into, kind, props = {}, text = '') => { const e = document.createElement(kind); for (const k in props) e.setAttribute(k, props[k]); if (text) e.textContent = text; into?.append(e); return e; };
const setText = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const setClass = (e, n, x) => { if (e.classList.contains(n) !== x) e.classList.toggle(n, x); };
const attr = (e, n, x) => { if (e.getAttribute(n) !== x) e.setAttribute(n, x); };
const SECTION = ['light', 'bright', 'climate', 'schedule', 'preset'];

// the hint always names the next thing to do: what is done is not asked for again
const nextHint = (b, k) => {
  const evening = k.clock >= 17 || k.clock < 5, save = evening ? 'save' : 'saveOther';
  if (b !== 'finish' && k.applied === 'mine') return 'preset';   // already saved
  if (b === 'room') return k.room < 0 ? 'room' : k.on ? 'bright' : 'light';
  if (b === 'light') return k.on ? 'bright' : 'light';
  if (b === 'bright') return !k.on ? 'light' : Math.abs(k.level - 35) < 2 ? 'entry' : 'bright';
  if (b === 'climate') return k.targetTemp <= 22 && k.now < 22.4 ? 'watchAir' : 'climate';
  if (b === 'schedule') return Math.abs(k.clock - 20) < .01 ? 'save' : 'schedule';
  return b === 'save' ? save : b;
};

export function buildPanel({ lang, H, B }) {
  const M = texts(lang), D = document, count = (x) => lang === 'en' ? x : x.replace('.', ','), button = (into, props, m) => el(into, 'button', { type: 'button', ...props }, m);
  const canvas = D.getElementById('stage'); D.title = M.heading; canvas.setAttribute('aria-label', M.heading); canvas.setAttribute('role', 'img');
  const P = el(D.body, 'main', { id: 'panel', 'aria-label': M.panel }), h = el(P, 'header'); el(h, 'p', { class: 'path' }, M.path); el(h, 'h1', {}, M.head); el(h, 'span', { class: 'sample' }, M.sample);

  // rooms: a radio group, the arrow keys change it too
  const X = el(P, 'div', { class: 'rooms', role: 'radiogroup', 'aria-label': M.roomsLabel });
  const room = M.rooms.map((n, i) => {
    const b = button(X, { role: 'radio', 'aria-checked': 'false' }, n); b.onclick = () => H.room(i);
    b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + 3) % 3; room[j].focus(); H.room(j); } }; return b;
  });

  // section buttons on the phone
  const N = el(P, 'div', { class: 'tabs', role: 'group', 'aria-label': M.tabsLabel }), tab = {}, settingSection = {}; let choice = null, oldStep = '', swap = false, touchTime = 0, wasUsed = false;
  for (const n of SECTION) { const b = button(N, { 'aria-controls': 'b-' + n }); el(b, 'span', {}, M.tab[n]); tab[n] = { b, q: el(b, 'b') }; b.onclick = () => { H.begin(); choice = n; touchTime = performance.now(); oldStep = stepAt(B.v); swap = wasUsed = false; }; }
  for (const n of ['pointerdown', 'keydown', 'input']) P.addEventListener(n, (e) => { touchTime = performance.now(); if (J.contains(e.target)) wasUsed = true; });

  const J = el(P, 'div', { class: 'sections' }), build = (n) => { const s = el(J, 'section', { id: 'b-' + n, class: 'settingSection ' + n, 'aria-labelledby': 't-' + n }); el(s, 'h2', { id: 't-' + n }, M.tab[n]); settingSection[n] = s; return s; };
  let s = build('light'); const lightText = el(s, 'p', { class: 'note' }), lightButton = button(s, { role: 'switch', class: 'toggle', 'aria-checked': 'false', 'aria-label': M.lightLabel }); el(lightButton, 'i'); lightButton.onclick = () => H.light();
  s = build('bright'); const yq = el(s, 'output', { class: 'large' }), yr = el(s, 'input', { type: 'range', min: 5, max: 100, step: 1, 'aria-label': M.brightnessLabel }); yr.oninput = () => H.level(+yr.value); yr.onpointerdown = () => H.begin();
  s = build('climate'); const hq = el(s, 'output', { class: 'large' }), hi = el(s, 'p', { class: 'note' }); let z = el(s, 'div', { class: 'pair' }); const hk = button(z, { 'aria-label': M.lowerLabel }, '−'), ho = button(z, { 'aria-label': M.raise }, '+'); hk.onclick = () => H.climate(-1); ho.onclick = () => H.climate(1);
  s = build('schedule'); const jq = el(s, 'output', { class: 'large' }); el(s, 'p', { class: 'note' }, M.scheduleNote); z = el(s, 'div', { class: 'pair' }); const jk = button(z, { 'aria-label': M.earlier }, '‹'), jo = button(z, { 'aria-label': M.later }, '›'), drag = (d) => { H.begin(); H.clock(H.x.clock + d); }; jk.onclick = () => drag(-.5); jo.onclick = () => drag(.5);
  s = build('preset'); const rs = button(s, { class: 'primary' }), rb = button(s, { class: 'startOver' }, M.startOver), rl = el(s, 'div', { class: 'presets', role: 'group', 'aria-label': M.presets }); rs.onclick = () => H.save(); rb.hidden = true; rb.onclick = () => { choice = null; H.startOver(); room[0].focus({ preventScroll: true }); }; el(s, 'p', { class: 'note latest' }, M.note);
  const chip = ['mine', 'wakeUp'].map((id) => { const b = button(rl, { class: 'preset-button', 'data-id': id, 'aria-pressed': 'false' }), n = el(b, 'strong'), t = el(b, 'time'), q = el(b, 'small'); b.onclick = () => H.applyPreset(id); return { id, b, n, t, q }; });

  const Y = el(D.body, 'output', { id: 'moment', 'aria-label': M.ring }), I = el(D.body, 'p', { id: 'hint', role: 'status' }), W = el(D.body, 'div', { id: 'curtain', 'aria-hidden': 'true' });
  // ring numerals: crisp labels that face the camera
  const SR = el(D.body, 'div', { id: 'numerals', 'aria-hidden': 'true' }), numeral = Array.from({ length: 12 }, (_, i) => ({ e: el(SR, 'span', {}, String(i * 2).padStart(2, '0')), a: -1 }));
  const drawPresets = (k, v) => {
    const mine = k.preset[0], isSaved = !!mine && mine.clock === Math.round(k.clock * 2) / 2 % 24 && mine.level === k.level && mine.targetTemp === k.targetTemp;
    setText(rs, isSaved ? M.saved : M.title(k.clock) === M.title(20) ? M.saveEvening : M.save); setClass(rs, 'done', isSaved); setText(tab.preset.q, M.item(k.preset.length + 1));
    for (const c of chip) {
      const r = c.id === 'wakeUp' ? MORNING : mine; if (c.b.hidden !== !r) c.b.hidden = !r; if (!r) continue; const n = c.id === 'wakeUp' ? M.wakeUp : M.title(r.clock), t = hourText(r.clock);
      setText(c.n, n); setText(c.t, t); setText(c.q, `${r.level}%, ${r.targetTemp}°`); attr(c.b, 'aria-label', `${M.presetLabel(n, t)}, ${r.level}%, ${r.targetTemp}°`); attr(c.b, 'aria-pressed', String(k.applied === c.id)); setClass(c.b, 'pressed', !B.manual && c.id === 'mine' && v > 33.45 && v < 34);
    }
  };
  return {
    W,
    // space left for the 3D scene (as shares)
    place() { const r = P.getBoundingClientRect(), w = innerWidth, q = innerHeight; return r.width > w * .8 ? { x: .5, y: r.top / 2 / q } : { x: r.left / 2 / w, y: .5 }; },
    update(v, E) {
      const k = H.display(v), b = stepAt(v), film = !B.manual; if (b !== oldStep) { if (choice === oldStep && wasUsed) choice = null; oldStep = b; swap = true; }
      if (swap && (film || !choice || performance.now() - touchTime > 4000)) { choice = null; swap = false; }   // a section the visitor has opened does not change under their hand
      const active = choice || (b === 'room' ? 'light' : b === 'save' || b === 'finish' ? 'preset' : b), time = hourText(k.clock), level = k.level + '%', watts = count((8 * k.level / 100).toFixed(1));
      room.forEach((x, i) => { attr(x, 'aria-checked', String(k.room === i)); x.tabIndex = k.room === i || k.room < 0 && !i ? 0 : -1; }); setClass(X, 'upNext', b === 'room'); attr(P, 'data-step-at', b);
      for (const n of SECTION) { setClass(settingSection[n], 'active', n === active); attr(tab[n].b, 'aria-pressed', String(n === active)); }
      attr(lightButton, 'aria-checked', String(!!k.on)); setText(lightText, k.on ? M.lit(watts) : M.off); setText(tab.light.q, k.on ? watts + ' W' : M.off);
      setText(yq, level); setText(tab.bright.q, level); if (+yr.value !== k.level) yr.value = k.level; yr.style.setProperty('--q', (k.level - 5) / 95);
      setText(hq, k.targetTemp + '°'); setText(tab.climate.q, k.targetTemp + '°'); setText(hi, M.now(count(k.now.toFixed(1)))); setClass(settingSection.climate, 'cold', E.airflow > .1 && E.hot < .5); setClass(settingSection.climate, 'warm', E.airflow > .1 && E.hot >= .5); hk.disabled = k.targetTemp <= 16; ho.disabled = k.targetTemp >= 28;
      setText(jq, time); setText(tab.schedule.q, time); drawPresets(k, v); const isHidden = !(B.manual && b === 'finish'); if (rb.hidden !== isHidden) rb.hidden = isHidden;
      setClass(rs, 'pressed', film && v > 27.7 && v < 28.2); setClass(lightButton, 'pressed', film && v > 4.85 && v < 5.3); setClass(hk, 'pressed', film && (v > 16.1 && v < 16.4 || v > 16.9 && v < 17.2));
      if (I) setText(I, M.hint[nextHint(b, k)]);
    },
    drawNumeral(i, k, x, y) { const r = numeral[i], a = k < .02 ? 0 : Math.round(k * 50) / 50; if (a !== r.a) { r.a = a; r.e.style.opacity = a; r.e.style.visibility = a ? 'visible' : 'hidden'; } if (a) r.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; },
    timeLabel(k, x, y, text) { Y.style.opacity = k; Y.style.visibility = k > .02 ? 'visible' : 'hidden'; if (k > .02) { setText(Y, text); Y.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,16px)`; } },
  };
}
