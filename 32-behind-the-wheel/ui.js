// Page interface: heading, chapter text, side indicator, layer picker and description card. All of it is real HTML.
import { TEXT } from './text.js';
import { CHAPTER, STOP, END } from './path.js';
import { ease } from '../shared/utils.js';

const make = (kind, className, parent, text = '', props = {}) => {
  const e = document.createElement(kind);
  if (className) e.className = className;
  for (const k in props) e.setAttribute(k, props[k]);
  if (text) e.textContent = text;
  parent?.append(e); return e;
};

export function buildUi({ lang, B, select, value }) {
  const L = TEXT[lang], finger = matchMedia('(pointer: coarse)').matches, message = document.getElementById('message');
  document.title = L.heading;
  const root = make('main', 'gl', document.body);
  const head = make('header', 'gl-head', root);
  make('h1', '', head, L.heading); make('p', '', head, L.kind);
  const chapter = make('section', 'gl-chapter', root), h2 = make('h2', '', chapter), note = make('p', '', chapter);

  // ---------- side indicator: click and drag ----------
  const nav = make('nav', 'gl-path', root, '', { 'aria-label': L.path }), trail = make('i', 'gl-iz', nav), pt = make('i', 'gl-point', nav);
  const curtain = make('div', 'gl-curtain', root, '', { 'aria-hidden': 'true' }), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let dragged = false, grab = null;
  function goTo(t) {
    if (!reduced.matches || Math.abs(t - B.v) < 2) return B.goTo(t);
    curtain.classList.add('close');   // with reduced motion: a fade through black instead of a flight
    setTimeout(() => { B.jump(t); setTimeout(() => { curtain.classList.replace('close', 'open'); setTimeout(() => curtain.classList.remove('open'), 300); }, 60); }, 260);
  }
  const buttons = L.chapter.map(([n], i) => {
    const b = make('button', '', nav, '', { type: 'button' });
    make('span', '', b, n); make('i', '', b, '', { 'aria-hidden': 'true' });
    b.addEventListener('click', () => { if (!dragged) { select(-1); goTo(STOP[i]); } });
    return b;
  });
  const placeV = (y) => {
    const a = buttons[0].getBoundingClientRect(), z = buttons[5].getBoundingClientRect(), y0 = a.y + a.height / 2, y1 = z.y + z.height / 2;
    const u = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))) * 5, i = Math.min(4, Math.floor(u));
    return STOP[i] + (STOP[i + 1] - STOP[i]) * (u - i);
  };
  nav.addEventListener('pointerdown', (e) => { grab = e.clientY; dragged = false; });
  addEventListener('pointermove', (e) => {
    if (grab === null) return;
    if (Math.abs(e.clientY - grab) > 6) dragged = true;
    if (dragged) { select(-1); B.goTo(placeV(e.clientY)); e.preventDefault(); }
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grab = null; if (dragged) setTimeout(() => { dragged = false; }, 0); });

  // ---------- layer picker and card ----------
  const group = make('div', 'gl-choice', root, '', { role: 'group', 'aria-label': L.select });
  const qt = L.layer.map((q, i) => { const b = make('button', '', group, q.title, { type: 'button', 'aria-pressed': 'false' }); b.addEventListener('click', () => select(i, true)); return b; });
  const card = make('article', 'gl-card', root, '', { 'aria-live': 'polite' }), kh = make('h3', '', card), kp = make('p', '', card), dl = make('dl', '', card);
  const kq = [0, 1, 2].map(() => { const d = make('div', '', dl); return [make('dt', '', d), make('dd', '', d)]; });
  make('small', '', card, L.sample);
  const close = make('button', 'gl-close', card, L.all, { type: 'button' });
  close.addEventListener('click', () => { const k = shownCard; select(-1); qt[Math.max(0, k)].focus({ preventScroll: true }); });
  const hint = make('p', 'gl-hint', root); hint.hidden = false;

  let shownCard = -1, shownChapter = -1, shownHint = '', ot = null;
  const appear = (e, k, passive) => {
    const o = k.toFixed(3); if (e._o === o) return;
    e._o = o; e.style.opacity = o; e.style.visibility = k < .02 ? 'hidden' : 'visible'; if (!passive) e.inert = k < .5;
  };
  function cardRipple(i) {
    if (i === shownCard) return;
    shownCard = i; const q = L.layer[i], z = value[i];
    kh.textContent = q.title; kp.textContent = q.description;
    kq.forEach(([a, b], k) => { a.textContent = q.r[k]; b.textContent = z[k] + (typeof z[k] === 'number' ? L.pieces : ''); });
  }
  return {
    // w: selection weight of the layers (0..1); the selected layer or -1
    update(v, h, w, active, black = 0) {
      if (curtain._q !== black) { curtain._q = black; curtain.style.setProperty('--q', black.toFixed(3)); }
      const b = h.end > .4 ? 0 : CHAPTER.reduce((a, t, i) => v >= t ? i : a, 0), mw = Math.max(...w);
      if (b !== shownChapter) {
        shownChapter = b; h2.textContent = L.chapter[b][0]; note.textContent = L.chapter[b][1];
        buttons.forEach((e, i) => { if (i === b) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); });
      }
      // the chapter text fades at the borders
      const a = CHAPTER[b], z = CHAPTER[b + 1] ?? 34.1;
      const k = h.end > .4 ? ease(34.6, 35.2, v) : (b ? ease(a, a + .4, v) : 1) * (1 - ease(z - .4, z - .02, v));
      appear(chapter, k * (1 - ease(.1, .5, mw)), true);
      // point of the indicator
      const t = Math.min(v, END); let u = 0;
      for (let i = 0; i < 5; i++) if (t >= STOP[i]) u = i + Math.min(1, (t - STOP[i]) / (STOP[i + 1] - STOP[i]));
      u *= 1 - h.end; pt.style.transform = `translateY(${(u * 20).toFixed(2)}%)`; trail.style.setProperty('--u', (u / 5).toFixed(4));
      // picker and card
      const tk = ease(28.6, 29.8, v) * (1 - ease(33.2, 34, v)); appear(group, tk);
      if (active >= 0) cardRipple(active);
      qt.forEach((e, i) => { const p = String(i === active); if (e.getAttribute('aria-pressed') !== p) e.setAttribute('aria-pressed', p); });
      appear(card, shownCard < 0 ? 0 : tk * ease(.35, .85, w[shownCard]));
      {
        const n = L.hint[finger ? 'finger' : 'mousePointer'][b]; if (n !== shownHint) { shownHint = n; hint.textContent = n; hint.toggleAttribute('data-high', b === 5); }
        appear(hint, (h.end > .05 && v < 35 ? 0 : 1) * (1 - ease(.1, .4, mw)), true);
      }
      if (B.manual && b !== ot && message) { ot = b; message.textContent = L.chapter[b].join('. '); }
    },
  };
}
