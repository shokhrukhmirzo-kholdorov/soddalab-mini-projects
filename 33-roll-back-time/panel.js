// The comparison panel and the handle in the scene: real HTML, updated from the state every frame
import { TEXT } from './texts.js';

const el = (parent, kind, props = {}, text) => { const e = document.createElement(kind); for (const k in props) e.setAttribute(k, props[k]); if (text !== undefined) e.textContent = text; parent.append(e); return e; };

export function buildPanel({ lang, H, roll }) {
  const T = TEXT[lang]; document.title = T.title;
  const canvas = document.getElementById('stage'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', T.stage);
  const W = el(document.body, 'section', { id: 'panel', 'aria-label': T.panel });
  const start = el(W, 'header'); el(start, 'h1', {}, T.name); el(start, 'p', { class: 'sample' }, T.note);
  const tq = el(W, 'div', { class: 'comparison' }), row = el(tq, 'div', { class: 'caption' }); el(row, 'span', {}, T.before); const share = el(row, 'output', {}, ''); el(row, 'span', {}, T.today);
  const S = el(tq, 'input', { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': T.slider }), tips = el(tq, 'p', { class: 'hint', 'aria-live': 'polite' }, '');
  const dl = el(W, 'dl'), addRow = (n) => { const d = el(dl, 'div'); el(d, 'dt', {}, n); return el(d, 'dd', {}, ''); }, floor = addRow(T.floor), lit = addRow(T.bright), items = addRow(T.items);
  const action = el(W, 'div', { class: 'action' }), btn = el(action, 'button', { type: 'button', class: 'past', 'aria-pressed': 'false' }); el(btn, 'i', { 'aria-hidden': 'true' }); el(btn, 'span', {}, T.past);
  const vq = el(action, 'div', { class: 'time', role: 'radiogroup', 'aria-label': T.time }), day = el(vq, 'button', { type: 'button', role: 'radio' }, T.day), evening = el(vq, 'button', { type: 'button', role: 'radio' }, T.evening);
  const handle = el(document.body, 'div', { id: 'handle', 'aria-hidden': 'true', title: T.handle }); el(handle, 'i');

  // ---------- slider and keyboard ----------
  const step = (d) => H.roll(roll.rollForShare(Math.min(1, Math.max(0, roll.share(H.manual ? H.U.p : H.E.p) + d))), .16);
  S.addEventListener('input', () => H.roll(roll.rollForShare(S.value / 100), .10));
  const BUTTON = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: 1, ArrowDown: -1 };
  // the left arrow moves the layer to the left, so the share of the new room grows
  addEventListener('keydown', (e) => {
    if (H.holding && BUTTON[e.key]) { e.preventDefault(); const q = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; O.drag(q[0] * .07, q[1] * .07); return; }
    if (e.target.closest?.('.time') && BUTTON[e.key]) { e.preventDefault(); H.evening(); (H.U.evening ? evening : day).focus(); return; }
    if (BUTTON[e.key] && (e.target === S || !e.target.closest?.('button'))) { e.preventDefault(); step((e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? 1 : -1) * (e.shiftKey ? .1 : .03)); }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); H.roll(e.key === 'End' ? 1 : 0, .35); }
  });
  // ---------- the button that is held down ----------
  const O = { drag() {} }; let finger = null, bx = 0, by = 0;
  btn.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); btn.focus({ preventScroll: true }); finger = e.pointerId; bx = e.clientX; by = e.clientY; try { btn.setPointerCapture(finger); } catch { /* a synthetic event */ } H.press(); });
  btn.addEventListener('pointermove', (e) => { if (e.pointerId !== finger || !H.holding) return; O.dragPx(e.clientX - bx, e.clientY - by); });
  const put = (e) => { if (e.pointerId !== undefined && e.pointerId !== finger) return; finger = null; H.placed(); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(n, put);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) H.press(); } });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); H.placed(); } });
  btn.addEventListener('blur', () => { if (finger === null) H.placed(); }); addEventListener('blur', () => { finger = null; H.placed(); });
  day.addEventListener('click', () => H.evening(false)); evening.addEventListener('click', () => H.evening(true));

  // when the height of the panel changes, the space for the scene is measured again
  let before = 0; new ResizeObserver(() => { const y = W.offsetHeight * 1e4 + W.offsetWidth; if (before && y !== before) dispatchEvent(new Event('resize')); before = y; }).observe(W);
  const write = (e, t) => { if (e.textContent !== t) e.textContent = t; }, props = (e, n, q) => { if (e.getAttribute(n) !== q) e.setAttribute(n, q); };
  return Object.assign(O, {
    W, btn, handle, S,
    // space left for the scene (px)
    place() { const w = innerWidth, h = innerHeight, r = W.getBoundingClientRect(); return r.height > h * .8 ? { x: 0, y: 0, w: r.left, h } : { x: 0, y: 0, w, h: r.top }; },
    update(E, n) {
      const k = Math.round(roll.share(H.manual && !H.holding ? H.U.p : E.p) * 100); if (document.activeElement !== S || +S.value !== k) S.value = k; S.style.setProperty('--q', k + '%');
      write(share, T.value(k)); props(S, 'aria-valuetext', T.valueAria(k)); write(tips, T.tips[H.nextStep()]); W.dataset.nextStep = H.nextStep();
      write(floor, T.floorQ[k <= 0 ? 0 : k >= 100 ? 2 : 1]); write(lit, T.brightQ(n.lamp)); write(items, T.itemsQ(n.items));
      props(btn, 'aria-pressed', String(!!E.pressed)); const q = H.manual ? H.U.evening : E.o > .5; props(day, 'aria-checked', String(!q)); props(evening, 'aria-checked', String(q)); day.tabIndex = q ? -1 : 0; evening.tabIndex = q ? 0 : -1;
    },
    putHandle(x, y, visible) { handle.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; handle.classList.toggle('absent', !visible); },
  });
}
