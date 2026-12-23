// HTML interface: search (combobox), distance panel, result card. It only reads the state and passes actions to H
import { CATALOG, kindName, topId } from './catalog.js';
import { texts, formatNumber } from './text.js';

const el = (tag, props = {}, ...child) => {
  const e = document.createElement(tag);
  for (const k in props) e.setAttribute(k, props[k]);
  e.append(...child); return e;
};
const mark = (drawing, o = 20) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', o], ['height', o], ['aria-hidden', 'true']]) s.setAttribute(k, v);
  s.innerHTML = drawing; return s;
};
const IK = {
  brand: '<circle cx="12" cy="12" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M1.8 12h4M18.2 12h4M12 18.2v2.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="14" cy="10.4" r="1.3" fill="currentColor"/>',
  x: '<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  toSearch: '<path d="M8 4.5A8.5 8.5 0 1 1 3.6 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8.6 9V4.3H3.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
};
const TONE = { saturn: '#d9a35c', jupiter: '#c9a27c', mars: '#c0623a', venus: '#dcc089', mercury: '#8f8883', uranus: '#8fd3da', neptune: '#4a78d8', moon: '#b9b8b2', titan: '#d98f36' };
const tone = (o) => TONE[o.id] || (o.shape === 'star' ? (o.K < 4500 ? '#ff9a5c' : o.K < 6500 ? '#ffe0a3' : '#b9d2ff') : '#c79bff');

function buildSearchBar(M) {
  const input = el('input', {
    id: 'searchField', type: 'text', role: 'combobox', 'aria-label': M.searchBar, 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': 'suggestions',
    autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go', maxlength: '28', placeholder: M.place,
  });
  const kbd = el('kbd', { 'aria-hidden': 'true' }, '/'), clearButton = el('button', { type: 'button', class: 'clearButton', 'aria-label': M.clearing }, mark(IK.x));
  const suggestions = el('ul', { id: 'suggestions', role: 'listbox', 'aria-label': M.suggestions }), noMatch = el('div', { class: 'noMatch' }), resultStatus = el('p', { class: 'offscreen', role: 'status' });
  const field = el('div', { class: 'field' }, kbd, input, clearButton);
  return { box: el('section', { class: 'searchBar', role: 'search', 'aria-label': M.searchBar }, field, suggestions, noMatch, resultStatus), input, kbd, clearButton, suggestions, noMatch, resultStatus, field };
}
function buildPanel(M) {
  const title = el('h2', { class: 'objectName' }), distanceLabel = el('label', { for: 'distance' }), valueText = el('output', { for: 'distance', class: 'distanceValue' }), stateText = el('p', { class: 'distanceState' });
  const slider = el('input', { id: 'distance', type: 'range', min: '0', max: '1000', step: '1', value: '260' });
  const near = el('button', { type: 'button', class: 'roundButton', 'aria-label': M.near }, '+'), far = el('button', { type: 'button', class: 'roundButton', 'aria-label': M.far }, '−');
  const deskButton = el('button', { type: 'button', class: 'primary' }, M.bringToDesk), backButton = el('button', { type: 'button', class: 'secondary' }, mark(IK.toSearch, 18), el('span', {}, M.toSearch));
  const box = el('section', { class: 'observing', 'aria-label': M.observing },
    el('div', { class: 'panelTop' }, title, el('div', { class: 'panelDistance' }, distanceLabel, valueText)), el('div', { class: 'panelSlider' }, far, slider, near), stateText, el('div', { class: 'panelButtons' }, backButton, deskButton));
  return { box, title, distanceLabel, valueText, stateText, slider, near, far, deskButton, backButton };
}
function buildCard(M) {
  const title = el('h2', { id: 'cardName' }), note = el('p', { class: 'cardNote' }), kind = el('p', { class: 'cardKind' }), d = el('dl'), fact = el('p', { class: 'cardFact' });
  const arc = el('i', { class: 'arc', 'aria-hidden': 'true' }), back = el('button', { type: 'button', class: 'primary back' }, arc, mark(IK.toSearch, 18), el('span', {}, M.toSearch));
  return { box: el('article', { class: 'card', 'aria-labelledby': 'cardName' }, kind, title, note, d, fact, back, el('p', { class: 'source' }, M.source)), title, note, kind, d, fact, arc, back };
}

export function buildInterface(H, B, lang) {
  const M = texts(lang), en = lang === 'en', finger = matchMedia('(pointer: coarse)').matches ? 1 : 0; document.title = M.heading;
  const url = new URL(location.href); if (en) url.searchParams.delete('lang'); else url.searchParams.set('lang', 'en');
  const topBar = el('header', { class: 'topBar' }, el('p', { class: 'brand' }, mark(IK.brand, 26), el('span', {}, M.brand)), el('p', { class: 'objectCount' }, M.objectCount(CATALOG.length)),
    el('a', { class: 'lang', href: url.pathname + url.search, lang: en ? 'uz' : 'en', 'aria-label': M.langName }, M.toLang));
  const S = buildSearchBar(M), P = buildPanel(M), N = buildCard(M), { input, suggestions, noMatch } = S;
  const tag = [0, 1, 2, 3].map(() => el('span', { class: 'tag', 'aria-hidden': 'true' })), hintLine = el('p', { class: 'hint', role: 'status' });
  const black = el('div', { class: 'black', 'aria-hidden': 'true' }); document.body.append(black, topBar, ...tag, S.box, P.box, N.box, hintLine);
  const curtain = document.getElementById('loading'); if (curtain) document.body.append(curtain);   // the loading curtain stays on top

  // ---------- actions ----------
  let dNow = .26;
  const step = (q) => H.setDistance((B.manual ? H.dUser ?? dNow : dNow) + q);
  H.work.focusField = () => { S.box.inert = false; S.box.style.visibility = 'visible'; input.value = H.text; input.focus({ preventScroll: true }); };
  H.work.blurField = () => input.blur();
  input.addEventListener('focus', () => { H.onFocus(); input.value = H.text; input.select(); });
  input.addEventListener('input', () => H.typeText(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return; B.touch();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); H.moveChoice(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter') { e.preventDefault(); H.fly(); }
    else if (e.key === 'Escape') { e.preventDefault(); if (H.text) { H.clean(); input.value = ''; } else input.blur(); }
  });
  S.clearButton.addEventListener('click', () => { H.clean(); input.value = ''; input.focus(); });
  S.field.addEventListener('pointerdown', (e) => { if (e.target !== input && !S.clearButton.contains(e.target)) { e.preventDefault(); input.focus(); } });
  suggestions.addEventListener('mousedown', (e) => e.preventDefault());   // the focus stays in the field
  suggestions.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) H.select(+li.dataset.i); });
  noMatch.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { input.focus(); input.value = b.textContent;
      H.typeText(b.textContent); } });
  P.slider.addEventListener('input', () => H.setDistance(P.slider.value / 1000));
  P.near.addEventListener('click', () => step(.1)); P.far.addEventListener('click', () => step(-.1));
  P.deskButton.addEventListener('click', () => H.toDesk()); P.backButton.addEventListener('click', () => H.goBack());
  N.back.addEventListener('click', () => H.goBack());
  addEventListener('keydown', (e) => {
    const active = document.activeElement; if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || active === input) return;
    if (e.key === '/' || e.code === 'Slash') { e.preventDefault(); if (B.v >= 14.9) H.goBack(); else H.work.focusField(); }
    else if (e.key === 'Escape' && B.v >= 14.9) H.goBack();
    else if (B.v > 19 && B.v < 28 && active !== P.slider) {
      const q = ['ArrowUp', '+', '='].includes(e.key) ? .06 : ['ArrowDown', '-'].includes(e.key) ? -.06 : 0;
      if (q) { e.preventDefault(); step(q); } else if (e.key === 'Enter' && active === document.body) H.toDesk();
    } else if (B.v > 31.6 && B.v < 34.1 && e.key === 'ArrowLeft') { e.preventDefault(); H.turnBy(-.45); }
  });

  // ---------- update ----------
  let keyR = null, objE = null, activeE = null, gateE = null;
  const put = (e, k, v) => { if (e[k] !== v) e[k] = v; };
  const appear = (e, k) => { const n = k < .02 ? 0 : Math.round(k * 50) / 50; if (e._k === n) return; e._k = n; e.style.opacity = n;
    e.style.visibility = n ? 'visible' : 'hidden'; e.inert = n < .2; };
  const row = (o, i, m) => {
    const n = o.title[lang], u = m.length, startsSame = n.toLowerCase().startsWith(m.toLowerCase());
    return el('li', { role: 'option', id: 'suggestion' + i, 'data-i': i, 'aria-selected': 'false' }, el('i', { class: 'dot ' + o.shape, style: `--r:${tone(o)}`, 'aria-hidden': 'true' }),
      el('span', { class: 'tn' }, ...(startsSame ? [el('b', {}, n.slice(0, u)), n.slice(u)] : [n])), el('span', { class: 'tt' }, o.note[lang]), el('span', { class: 'flyMark', 'aria-hidden': 'true' }, M.flying));
  };
  function drawList(h) {
    const m = h.text.trim(), k = m + '|' + h.result.map((o) => o.id).join(); if (k === keyR) return; keyR = k; activeE = null;
    const noResult = m && !h.result.length; suggestions.replaceChildren(...h.result.map((o, i) => row(o, i, m))); suggestions.hidden = !h.result.length;
    suggestions.scrollTop = 0;
    noMatch.hidden = !noResult; if (noResult) noMatch.replaceChildren(el('p', {}, M.noMatch(m)), el('p', { class: 'samples' }, M.tryIt, ...['saturn', 'vega', 'andromeda'].map((id) => el('button', { type: 'button' }, topId(id).title[lang].split(' ')[0]))));
    S.resultStatus.textContent = !m ? '' : noResult ? M.noMatch(m) : M.found(h.result.length); input.setAttribute('aria-expanded', String(h.result.length > 0));
  }
  function drawActive(i) {
    if (activeE === i) return; activeE = i;
    [...suggestions.children].forEach((li, j) => li.setAttribute('aria-selected', String(i === j)));
    const li = suggestions.children[i]; if (!li) { input.removeAttribute('aria-activedescendant'); return; }
    input.setAttribute('aria-activedescendant', li.id); const a = li.offsetTop, b = a + li.offsetHeight;
    if (a < suggestions.scrollTop) suggestions.scrollTop = a; else if (b > suggestions.scrollTop + suggestions.clientHeight) suggestions.scrollTop = b - suggestions.clientHeight;
  }
  function drawObj(o) {
    if (objE === o) return; objE = o;
    P.title.textContent = N.title.textContent = o.title[lang]; N.kind.textContent = kindName(o, lang); N.note.textContent = o.note[lang];
    N.fact.textContent = o.fact[lang];
    N.d.replaceChildren(...o.d.map(([a, b]) => el('div', {}, el('dt', {}, a[lang]), el('dd', {}, b[lang]))));
    P.distanceLabel.textContent = M.distance[o.id === 'saturn' ? 'saturn' : ['planet', 'star'].includes(o.shape) ? o.shape : 'far'];
    P.stateText.hidden = o.id !== 'saturn';
  }
  const readout = (q) => {
    if (q.ly !== undefined) return [formatNumber(q.ly, lang), M.ly]; const k = q.km;
    if (k < 1) return [formatNumber(Math.max(1, k * 1000), lang), M.m];
    for (const [c, n] of [[1e9, M.billion], [1e6, M.million]]) if (k >= c) return [formatNumber(k / c, lang), n + ' ' + M.km];
    return [formatNumber(k, lang), M.km];
  };
  function hint(v, h, focused) {
    if (v < 14.9) return !(focused || (H.owned && v > 2)) ? 'focus' : !h.text.trim() ? 'write' : !h.result.length ? 'noMatch' : h.active < 0 ? 'select' : 'enter';
    if (v > 19.8 && v < 28) return B.waiting === 'desk' && h.d > .6 ? 'desk' : 'near';
    return v > 31.6 && v < 34.1 ? 'turnBack' : 'flight';
  }

  return {
    P, N, S, curtain: (k) => { black.style.opacity = k.toFixed(3); },
    // k: visibility of {search, panel, card} 0..1; tags: [{x, y, text, k}] labels on the screen
    update(v, h, k, labels, distance, live) {
      dNow = h.d; const focused = document.activeElement === input;
      appear(S.box, k.searchField); appear(P.box, k.panel); appear(N.box, k.card); drawList(h); drawActive(h.active); drawObj(h.obj);
      if (input.value.trim() !== h.text.trim()) input.value = h.text; put(S.clearButton, 'hidden', !h.text);
      S.box.classList.toggle('opened', focused || (v > 1.9 && v < 15)); S.kbd.classList.toggle('pressed', !B.manual && v > 1.6 && v < 2);
      const [q, b] = readout(distance), mt = `≈ ${q} ${b}`;
      if (P.valueText.textContent !== mt) { P.valueText.replaceChildren('≈ ', el('b', {}, q), ' ' + b); P.slider.setAttribute('aria-valuetext', mt); }
      const sv = String(Math.round((B.manual && H.dUser !== null ? H.dUser : h.d) * 1000)); if (P.slider.value !== sv) P.slider.value = sv;
      P.slider.style.setProperty('--q', `calc(14px + (100% - 28px) * ${(+sv / 1000).toFixed(3)})`);
      if (!P.stateText.hidden) put(P.stateText, 'textContent', M.phases[h.d < .45 ? 0 : h.d < .66 ? 1 : h.d < .85 ? 2 : 3]);
      N.arc.style.transform = `scaleX(${Math.min(1, Math.max(0, -h.turned / 1.7)).toFixed(3)})`;
      tag.forEach((e, i) => { const y = labels[i]; appear(e, y ? y.k : 0); if (y) { put(e, 'textContent', y.text);
          e.style.transform = `translate(${y.x.toFixed(1)}px,${y.y.toFixed(1)}px) translate(-50%,0)`; } });
      document.body.classList.toggle('inSpace', v > 18 && v < 28.4); document.body.classList.toggle('atResult', v >= 28.4);
      if (!live) return;
      const n = hint(v, h, focused); put(hintLine, 'textContent', M.hints[n][finger]); hintLine.classList.toggle('quiet', n === 'flight' || n === 'noMatch');
      if (B.manual && B.waiting !== gateE) {   // the keyboard focus moves to the next control
        gateE = B.waiting; const freeFocus = focused || document.activeElement === document.body;
        if (freeFocus && gateE === 'near') P.slider.focus({ preventScroll: true });
        if (freeFocus && gateE === 'turnBack') N.back.focus({ preventScroll: true });
      }
    },
  };
}
