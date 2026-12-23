// Two foot lengths on one ruler: the same scale, every millimeter has its own line
import { M, EN } from './text.js';
import { euTop, row, smText } from './chart.js';
import { ease } from '../shared/utils.js';

const el = (t, c, parent) => { const e = document.createElement(t); if (c) e.className = c; parent?.append(e); return e; };
export function buildComparison() {
  const e = el('div', 'comparison'), head = el('div', 't-head', e), difference = el('b', '', head), busy = el('span', '', head), field = el('div', 't-field', e),
    eu = el('i', 't-eu', field), row2 = ['leftSide', 'rightSide'].map((n) => { const q = el('div', 't-path ' + n, field), c = el('i', '', q), m = el('span', '', q); return { q, c, m }; }),
    back = el('i', 't-gap', field), white = el('div', 't-white', field);
  e.setAttribute('role', 'img');
  let keys = '';
  function draw(a, b) {
    const k = a + '|' + b; if (k === keys) return; keys = k;
    const x0 = Math.floor((Math.min(a, b) - 8) / 10) * 10, x1 = Math.ceil((Math.max(a, b) + 4) / 10) * 10, f = (x) => (x - x0) / (x1 - x0) * 100, layer = Math.max(a, b), small = Math.min(a, b),
      t = euTop(layer), q = row(t);
    difference.textContent = a === b ? M.sameLength : M.differenceOf(smText(layer - small, EN)); busy.textContent = M.busy(t);
    e.setAttribute('aria-label', `${M.leftSide} ${smText(a, EN)} ${M.ease}, ${M.rightSide} ${smText(b, EN)} ${M.ease}. ${difference.textContent}`);
    const l = Math.max(0, f(q.a - .5)), r = Math.min(100, f(q.b + .5)); eu.style.left = l + '%'; eu.style.width = r - l + '%';
    [a, b].forEach((x, i) => { const y = row2[i]; y.c.style.width = f(x) + '%'; y.m.textContent = `${i ? M.rightSide : M.leftSide} ${smText(x, EN)}`; y.q.classList.toggle('long', x === layer); });
    back.style.left = f(small) + '%'; back.style.width = f(layer) - f(small) + '%'; back.classList.toggle('low', b >= a); back.hidden = a === b;
    white.replaceChildren(); const fine = x1 - x0 <= 50;
    for (let m = x0; m <= x1; m += fine ? 1 : 5) { const c = el('i', m % 10 ? m % 5 ? '' : 'o' : 'k', white); c.style.left = f(m) + '%'; if (m % 10 === 0 && m < x1) { const s = el('span', '', white); s.style.left = f(m) + '%'; s.textContent = m / 10; } }
    const s = el('span', 'unitLabel', white); s.textContent = M.ease;
  }
  return { e, update(D, v) {
    const present = !D.leftSide.error && !D.rightSide.error, k = present ? ease(16.9, 17.7, v) * (1 - ease(21.15, 21.45, v)) : 0; if (present) draw(D.leftSide.mm, D.rightSide.mm);
    e.style.opacity = k.toFixed(2); e.style.visibility = k > .01 ? 'visible' : 'hidden';
  } };
}
