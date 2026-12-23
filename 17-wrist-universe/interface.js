// HTML part: choice panel, price, slider, link and hint line
import { PART, KEY, BASE, PHASE, READY, M, total, pulse, find, link } from './data.js';

const el = (kind, className, text, props = {}) => {
  const e = document.createElement(kind); if (className) e.className = className; if (text) e.textContent = text;
  for (const k in props) e.setAttribute(k, props[k]);
  return e;
};

export function buildInterface(work) {
  document.title = M.title;
  const canvas = document.getElementById('stage'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', M.stage);
  const head = el('header', 'head'), step = el('div', 'step'), stepCount = el('span', 'step-count'), stepTitle = el('h2'), stepNote = el('p');
  head.append(el('p', 'path', M.path), el('h1', '', M.name)); step.append(stepCount, stepTitle, stepNote);

  const panel = el('aside', 'panel', '', { 'aria-label': M.panel });
  const tabs = el('div', 'tabs', '', { role: 'tablist', 'aria-label': M.panel }), tab = {}, group = {}, insert = {};
  for (const k of KEY) {
    const b = tab[k] = el('button', '', PART[k].name, { type: 'button', role: 'tab', id: 'tab-' + k, 'aria-controls': 'kinds-' + k });
    b.addEventListener('click', () => work.tab(k)); tabs.append(b);
  }
  const slider = el('label', 'slider'), dragTitle = el('span'), drag = el('input', '', '', { type: 'range', min: 0, max: 100, step: 1, value: 0, id: 'slider' });
  slider.append(dragTitle, drag); drag.addEventListener('input', () => work.drag(drag.value / 100));
  const place = el('div', 'place');
  for (const k of KEY) {
    const g = group[k] = el('div', 'kinds', '', { role: 'radiogroup', 'aria-labelledby': 'tab-' + k, id: 'kinds-' + k }); insert[k] = {};
    for (const x of PART[k].kind) {
      const l = el('label', 'kind'), i = insert[k][x.id] = el('input', '', '', { type: 'radio', name: k, value: x.id }), b = el('i'); b.style.background = x.mark;
      l.append(i, b, el('span', 'name', x.name), el('span', 'price', x.price ? '+' + pulse(x.price).replace(/\u00a0\D+$/, '') : '0'));
      i.addEventListener('click', () => work.select(k, x.id)); g.append(l);
    }
    place.append(g);
  }
  const breakdown = el('dl', 'breakdown', '', { 'aria-label': M.breakdown }), row = {};
  const add = (n, a) => { const d = el('div'), t = el('dt', '', a), v = el('dd'); d.append(t, v); breakdown.append(d); row[n] = { t, v }; };
  add('base', M.base); row.base.v.textContent = pulse(BASE); for (const k of KEY) add(k, PART[k].name);
  const end = el('div', 'end'), totalQ = el('div', 'total'), totalS = el('output', '', '', { id: 'total', 'aria-live': 'off' }), action = el('div', 'action');
  totalQ.append(el('span', 'total-title', M.total), totalS, el('span', 'sample', M.sample));
  const primary = el('button', 'primary', '', { type: 'button', id: 'primary' }), again = el('button', 'again', M.startOver, { type: 'button', id: 'startOver' });
  primary.addEventListener('click', () => work.primary()); again.addEventListener('click', () => work.startOver()); action.append(primary, again); end.append(totalQ, action);
  const time = el('p', 'time'); panel.append(tabs, slider, place, breakdown, time, end);

  const low = el('div', 'low'), cue = el('p', 'cue'), savedLink = el('label', 'savedOne'), linkField = el('input', '', '', { type: 'text', readonly: '', id: 'link', 'aria-label': M.link });
  savedLink.append(el('span', '', M.link), linkField); linkField.addEventListener('focus', () => linkField.select()); low.append(cue, savedLink);
  document.body.append(head, step, low, panel);
  const message = document.getElementById('message'); let before = {}, messageT = 0;
  const fresh = (n, v, f) => { if (before[n] !== v) { before[n] = v; f(v); } };

  return {
    panel,
    say(m) { if (message) { message.textContent = ''; clearTimeout(messageT); messageT = setTimeout(() => { message.textContent = m; }, 40); } },
    async duplicate(t) {
      const u = link(t); linkField.value = u; let ok = false;
      try { await navigator.clipboard.writeText(u); ok = true; } catch { linkField.focus(); linkField.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } }
      return ok;
    },
    place() {   // the free rectangle left for the scene
      const W = innerWidth, H = innerHeight, r = panel.getBoundingClientRect(), side = r.height > H * .8, y0 = side ? (H < 500 ? 34 : 62) : Math.max(0, step.getBoundingClientRect().bottom - 8), x0 = side && H < 500 ? 128 : 0, x1 = side ? r.left : W, y1 = side ? H - (H < 500 ? 26 : 34) : r.top - 26;
      return { x: (x0 + x1) / 2 / W, y: (y0 + y1) / 2 / H, w: (x1 - x0) / W, h: (y1 - y0) / H, side };
    },
    update(h) {
      const b = PHASE[h.phase];
      fresh('press', h.phase + (h.ready ? 't' : '') + (h.name || ''), () => { stepCount.textContent = `${h.phase + 1} / ${PHASE.length}`; stepCount.setAttribute('aria-label', `${M.stepWord} ${h.phase + 1} / ${PHASE.length}`); stepTitle.textContent = h.ready ? READY.name : h.name || b.name; stepNote.textContent = b.note; });
      fresh('mainButton', h.duplicate ? M.copied : h.ready ? M.duplicate : h.completed || h.before ? M.next : b.mainButton, (v) => { primary.textContent = v; }); fresh('copied', !!h.duplicate, (v) => primary.classList.toggle('copied', v));
      fresh('again', h.ready, (v) => { again.hidden = !v; panel.classList.toggle('ready', v); });
      fresh('tab', h.tab, (v) => { for (const k of KEY) { const s = k === v; tab[k].setAttribute('aria-selected', s); group[k].hidden = !s; } });
      for (const k of KEY) fresh('t-' + k, h.choice[k], (v) => {
        for (const id in insert[k]) { insert[k][id].checked = id === v; insert[k][id].parentElement.classList.toggle('selected', id === v); }
        row[k].t.textContent = PART[k].name + (v ? ': ' + find(k, v).name : ''); row[k].v.textContent = v ? (find(k, v).price ? '+' + pulse(find(k, v).price) : M.included) : M.unselected; row[k].v.parentElement.classList.toggle('absent', !v);
      });
      fresh('total', pulse(h.price), (v) => { totalS.textContent = v; }); fresh('grow', h.price !== total(h.choice), (v) => totalS.classList.toggle('growing', v));
      fresh('drag', h.slider, (v) => { slider.hidden = !v; panel.classList.toggle('withSlider', !!v); dragTitle.textContent = v === 'mechanism' ? M.mechanism : M.pulling; });
      if (h.slider && document.activeElement !== drag) fresh('sliderValue', Math.round(h.dragQ * 100), (v) => { drag.value = v; }); if (h.slider) slider.style.setProperty('--q', h.dragQ.toFixed(3));
      fresh('time', h.time || '', (v) => { time.textContent = v; });
      fresh('cue', h.cue || '', (v) => { cue.textContent = v; cue.hidden = !v; });
      fresh('linkField', h.savedOne ? link(h.choice) : '', (v) => { savedLink.hidden = !v; if (v) linkField.value = v; });
    },
  };
}
