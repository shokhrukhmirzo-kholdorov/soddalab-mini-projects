// A synchronous graph: speed above, brake pressure below, one shared distance axis. The SVG is drawn 1:1 in pixels, so the labels never shrink.
import { L, N, STEP, CORNER } from './data.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (parent, kind, props = {}, text = '') => { const e = document.createElementNS(NS, kind); for (const k in props) e.setAttribute(k, props[k]); if (text !== '') e.textContent = text; parent.append(e); return e; };
const V_MIN = 80, V_MAX = 150, B_MAX = 80;

export function buildGraph(box, { D, T, take, ended }) {
  const svg = el(box, 'svg', { 'aria-hidden': 'true' }), J = { W: 10, H: 10, x0: 34, x1: 0, y0: 18, y1: 0, b0: 0, b1: 0 };
  let parts = null, oldKeys = {}, latest = {};
  const X = (s) => J.x0 + (J.x1 - J.x0) * s / L, Y = (v) => J.y1 - (J.y1 - J.y0) * (v - V_MIN) / (V_MAX - V_MIN), B = (b) => J.b1 - (J.b1 - J.b0) * Math.min(1, b / B_MAX);
  function resize() {
    const r = box.getBoundingClientRect(); J.W = Math.max(120, Math.round(r.width)); J.H = Math.max(80, Math.round(r.height)); J.x1 = J.W - 12;
    const low = J.H < 150; J.b1 = J.H - 20; J.b0 = J.b1 - (low ? 24 : 40); J.y0 = 20; J.y1 = J.b0 - (low ? 6 : 20);
    svg.setAttribute('width', J.W); svg.setAttribute('height', J.H);
    svg.setAttribute('viewBox', `0 0 ${J.W} ${J.H}`); svg.replaceChildren(); oldKeys = {}; latest = {};
    const mark = [], df = el(svg, 'defs'), grid = el(svg, 'g', { class: 'grid' });
    const turn = el(svg, 'rect', { class: 'turning', x: X(CORNER.a), y: J.y0, width: X(CORNER.b) - X(CORNER.a), height: J.b1 - J.y0 });
    for (const v of low ? [100, 140] : [100, 120, 140]) { el(grid, 'line', { x1: J.x0, x2: J.x1, y1: Y(v), y2: Y(v) }); el(grid, 'text', { x: J.x0 - 6, y: Y(v) + 4, 'text-anchor': 'end' }, v); }
    el(grid, 'line', { x1: J.x0, x2: J.x1, y1: J.b1, y2: J.b1, class: 'base' });
    if (!low) { el(grid, 'line', { x1: J.x0, x2: J.x1, y1: J.b0, y2: J.b0 }); el(grid, 'text', { x: J.x0 - 6, y: J.b0 + 5, 'text-anchor': 'end' }, B_MAX); }
    for (let s = 0; s <= L; s += J.W < 460 ? 400 : 200) {
      el(grid, 'line', { x1: X(s), x2: X(s), y1: J.y0, y2: J.b1, class: 'vertical' });
      mark.push([X(s) + (s === L ? -20 : s ? 0 : 3), s === L ? 32 : s ? 23 : 14, el(grid, 'text', { x: X(s), y: J.H - 5, 'text-anchor': s === L ? 'end' : s ? 'middle' : 'start' }, s + (s === L ? ' m' : ''))]);
    }
    el(svg, 'text', { x: J.x0, y: 13, class: 'itemName' }, T.speed);
    if (!low) el(svg, 'text', { x: J.x0, y: J.b0 - 5, class: 'itemName' }, T.brake);
    else el(svg, 'text', { x: J.x1, y: 13, class: 'itemName', 'text-anchor': 'end' }, T.brake + ' ↓');
    parts = { turn, C: {}, mark };
    for (const n of ['B', 'A']) {
      const c = el(el(df, 'clipPath', { id: 'clip' + n }), 'rect', { x: J.x0 - 2, y: 0, width: 0, height: J.H }), g = el(svg, 'g', { class: 'stripe ' + n, 'clip-path': `url(#clip${n})` });
      parts.C[n] = { c, v: el(g, 'path', { class: 'v' }), m: el(g, 'path', { class: 'field' }), b: el(g, 'path', { class: 'b' }) };
    }
    const k = parts.cursorLine = el(svg, 'g', { class: 'cursor' }); el(k, 'line', { x1: 0, x2: 0, y1: J.y0 - 4, y2: J.b1 });
    parts.gap = el(k, 'line', { class: 'gap', x1: 0, x2: 0 });
    parts.dots = { B: el(k, 'circle', { class: 'B', r: 5 }), A: el(k, 'circle', { class: 'A', r: 5 }) };
    el(k, 'path', { class: 'gripShape', d: `M-9 ${J.b1 - 4}h18v9l-9 9l-9-9z` });
  }
  const path = (m, f) => { let d = ''; for (let i = 0; i <= N; i += 2) d += (i ? 'L' : 'M') + X(i * STEP).toFixed(1) + ' ' + f(m[i % N]).toFixed(1); return d; };
  function update({ s, opened, turning, gap }) {
    if (!parts) return; const S = Math.max(0, Math.min(L, s));
    for (const n of ['A', 'B']) {
      const C = parts.C[n], d = D[n].d.toFixed(2), w = Math.max(0, X(Math.max(0, Math.min(L, opened[n]))) - J.x0 + (opened[n] > 0 ? 3 : 0)).toFixed(1);
      if (oldKeys[n] !== d) { oldKeys[n] = d; C.v.setAttribute('d', path(D[n].v, Y)); const b = path(D[n].bar, B); C.b.setAttribute('d', b); C.m.setAttribute('d', `${b}L${X(L)} ${J.b1}L${X(0)} ${J.b1}Z`); }
      if (latest[n] !== w) { latest[n] = w; C.c.setAttribute('width', w); }
      const q = parts.dots[n]; q.style.opacity = opened[n] > S ? 1 : 0; q.setAttribute('cy', Y(D[n].speed(S)).toFixed(1));
    }
    parts.turn.style.opacity = turning; parts.cursorLine.setAttribute('transform', `translate(${X(S).toFixed(1)} 0)`);
    for (const [x, w, e] of parts.mark) e.style.opacity = Math.abs(X(S) - x) < w ? 0 : 1;                // a number under the grip is hidden
    parts.gap.style.opacity = gap; parts.gap.setAttribute('y1', Y(D.A.speed(S))); parts.gap.setAttribute('y2', Y(D.B.speed(S)));
  }
  // dragging and the keyboard
  let held = false; const place = (e) => { const r = svg.getBoundingClientRect(); return Math.max(0, Math.min(L, (e.clientX - r.left - J.x0) / (J.x1 - J.x0) * L)); };
  box.addEventListener('pointerdown', (e) => { held = true; box.setPointerCapture(e.pointerId); box.focus({ preventScroll: true }); take(place(e)); e.preventDefault(); });
  box.addEventListener('pointermove', (e) => { if (held) take(place(e)); });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { if (held) { held = false; ended(); } });
  box.addEventListener('keydown', (e) => {
    const q = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 50, PageDown: -50 }[e.key], s = +box.getAttribute('aria-valuenow');
    if (q) take(Math.max(0, Math.min(L, s + q * (e.shiftKey ? .2 : 1)))); else if (e.key === 'Home') take(0); else if (e.key === 'End') take(L); else return;
    ended(); e.preventDefault();
  });
  return { resize, update };
}
