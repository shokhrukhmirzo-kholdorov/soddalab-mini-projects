// Interface: heading, filters, plan panel, map labels. Drawn from the state (H.ui), so it is live in the demo too.
import { PLACES, PLACE } from './geo.js';
import { TEXT } from './text.js';
import { smallScreen } from './camera.js';

// upright phone: the panel is collapsed (only stops and buttons) or open (with the list of days)
const CLOSED_H = 176, OPEN_H = 330;
let opening = 0, opened = false;
// the free area where the scene is visible (as a share of the screen): the same sizes as in panel.css
export function freeArea() {
  const w = innerWidth, h = innerHeight;
  if (w > h && h < 520) { const p = Math.min(300, Math.max(284, w * .36)); return { x: (w - p) / 2 / w, y: .525, w: (w - p) / w, h: .78 }; }
  if (w < 820) { const t = 68, b = CLOSED_H + (Math.min(OPEN_H, h * .5) - CLOSED_H) * opening; return { x: .5, y: (t + (h - b)) / 2 / h, w: 1, h: Math.max(.2, (h - t - b) / h) }; }
  return { x: (w - 372) / 2 / w, y: .53, w: (w - 372) / w, h: .92 };
}
const S = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  history: S('<path d="M8 20 9 6h6l1 14M7 20h10M9 9.5h6M8.7 13h6.6M3 20v-6h3M21 20v-6h-3"/>'), nature: S('<path d="m3 15 5-8 3 4 3-6 7 10M3 19c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0"/>'),
  up: S('<path d="m6 15 6-6 6 6"/>'), down: S('<path d="m6 9 6 6 6-6"/>'), remove: S('<path d="M7 7l10 10M17 7 7 17"/>'), add: S('<path d="M12 6v12M6 12h12"/>'), check: S('<path d="m6 12.5 4 4 8-9"/>'),
  swapIcon: S('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'), book: S('<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2ZM12 6v14"/>'), again: S('<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/>'),
};
// order of label positions: 0 above, 1 below, 2 on the right, 3 on the left
const SIDE = { charvak: [0, 3, 2, 1], bukhara: [3, 1, 0, 2], samarkand: [1, 2, 0, 3], aydarkul: [2, 0, 3, 1] };
const template = (L, lang) => `
  <header class="head"><div class="title"><p>${L.section}</p><h1>${L.title}</h1></div>
    <div class="filter" role="group" aria-label="${L.filter}">${['history', 'nature'].map((f) => `<button type="button" data-k="${f}" aria-pressed="false">${ICONS[f]}<span>${L[f]}</span></button>`).join('')}</div></header>
  <div class="labels" aria-hidden="true">${PLACES.map((j) => `<span data-j="${j.id}" class="${j.kind}"><b></b>${j[lang]}</span>`).join('')}</div>
  <p class="hint" role="status"></p>
  <button type="button" class="unrollButton" data-k="unroll">${L.unrollButton}</button>
  <aside class="plan" aria-label="${L.plan}">
    <div class="rb"><h2>${L.plan}</h2><em>${L.sample}</em><button type="button" class="icon expand" data-k="expand" aria-expanded="false" aria-label="${L.dayList}" title="${L.dayList}">${ICONS.up}</button><button type="button" class="icon" data-k="restart" aria-label="${L.restart}" title="${L.restart}">${ICONS.again}</button></div>
    <div class="stops" role="group" aria-label="${L.stops}"></div><ol class="list"></ol>
    <div class="total"><output></output><small></small></div>
    <div class="work"><button type="button" data-k="reverse" class="two">${ICONS.swapIcon}<span>${L.reverse}</span></button><button type="button" data-k="book" class="primary">${ICONS.book}<span>${L.book}</span></button></div>
    <p class="note">${L.disclaimer}</p></aside>`;

export function buildUi({ lang, H, B }) {
  const L = TEXT[lang], A = H.action, stage = document.getElementById('stage'); document.title = L.title; stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', L.mapLabel);
  const root = document.createElement('div'); root.id = 'ui'; root.innerHTML = template(L, lang); document.body.append(root);
  const $ = (q) => root.querySelector(q), plan = $('.plan'), list = $('.list'), stops = $('.stops'), hint = $('.hint'), unrollEl = $('.unrollButton'), message = document.getElementById('message');
  const LABELS = Object.fromEntries([...root.querySelectorAll('[data-j]')].map((e) => [e.dataset.j, e]));
  let keys = '', hovered = null, hintKey = '', order = [], pressedEl = null;

  const ACTIONS = { unroll: () => A.unroll(), history: () => A.filter('history'), nature: () => A.filter('nature'), stops: (id) => A.toggle(id), remove: (id) => A.remove(id), up: (id) => A.moveBy(id, -1), down: (id) => A.moveBy(id, 1), day: (id) => A.day(id), reverse: () => A.reverse(), book: () => A.book(), restart: () => A.restart(), expand: () => { opened = !opened; plan.classList.toggle('opened', opened); $('.expand').setAttribute('aria-expanded', opened); } };
  root.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b || b.disabled) return; const [k, id] = b.dataset.k.split(':'); ACTIONS[k]?.(id); draw(); });
  for (const t of ['pointerdown', 'keydown', 'focusin', 'wheel']) root.addEventListener(t, () => { if (B.manual) B.touch(); }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && H.ui.book) A.book(); });

  const row = (id, i, a, n, end) => {
    const j = PLACE[id], o = (k, label, icon, disabled) => `<button type="button" data-k="${k}:${id}" aria-label="${label}" ${disabled ? 'disabled' : ''}>${icon}</button>`;
    return `<li class="${j.kind}"><b>${i + 1}</b><div><strong>${j[lang]}</strong><span>${L.days(a, a + n - 1)}</span></div><button type="button" class="day" data-k="day:${id}" aria-label="${L.dayLabel(j[lang], n)}">${L.day(n)}</button>${o('up', L.up(j[lang]), ICONS.up, !i)}${o('down', L.down(j[lang]), ICONS.down, end)}${o('remove', L.remove(j[lang]), ICONS.remove)}</li>`;
  };
  function draw() {
    const u = H.ui, k = JSON.stringify([u.unrolled, u.filter, u.plan, u.book, u.plan.map((i) => H.day[i])]); if (k === keys) return;
    const f = document.activeElement?.dataset?.k, before = keys ? JSON.parse(keys)[2].length : 0; keys = k;
    root.classList.toggle('closed', !u.unrolled); plan.inert = !u.unrolled; unrollEl.disabled = u.unrolled;
    for (const t of ['history', 'nature']) $(`[data-k=${t}]`).setAttribute('aria-pressed', u.filter === t);
    const dayList = [...PLACES].sort((a, b) => u.filter ? (b.kind === u.filter) - (a.kind === u.filter) : 0);
    stops.innerHTML = dayList.map((j) => { const inPlan = u.plan.includes(j.id); return `<button type="button" data-k="stops:${j.id}" class="${j.kind}" aria-pressed="${inPlan}" aria-label="${inPlan ? L.remove(j[lang]) : L.add(j[lang])}" title="${j[lang === 'uz' ? 'noteUz' : 'noteEn']}">${inPlan ? ICONS.check : ICONS.add}<span>${j[lang]}</span></button>`; }).join('');
    let d = 1; list.innerHTML = u.plan.length ? u.plan.map((id, i) => { const n = H.day[id], a = d; d += n; return row(id, i, a, n, i === u.plan.length - 1); }).join('') : `<li class="empty-plan">${L.empty}</li>`;
    const h = H.tally(), ks = $('.primary'); $('.total output').textContent = u.plan.length ? L.total(u.plan.length, h.day) : L.noStops; $('.total').classList.toggle('absent', !u.plan.length); $('.total small').textContent = u.plan.length > 1 ? L.km(h.km.toLocaleString('en-US').replace(',', ' ')) : '';
    ks.disabled = !u.plan.length; ks.querySelector('span').textContent = u.book ? L.map : L.book; $('.two').disabled = u.plan.length < 2;
    PLACES.forEach((j) => { const n = u.plan.indexOf(j.id); LABELS[j.id].firstChild.textContent = n >= 0 ? n + 1 : ''; LABELS[j.id].classList.toggle('present', n >= 0); });
    order = [...u.plan, ...PLACES.filter((j) => !u.plan.includes(j.id)).sort((a, b) => (b.kind === u.filter) - (a.kind === u.filter)).map((j) => j.id)];
    if (u.plan.length > before) list.scrollTop = 1e4;
    // the keyboard focus is not lost when the list is redrawn
    if (f && (document.activeElement?.dataset?.k !== f || document.activeElement.disabled)) (root.querySelector(`[data-k="${f}"]:not(:disabled)`) || root.querySelector(`[data-k="stops:${f.split(':')[1]}"]`) || (u.unrolled ? $('[data-k=history]') : unrollEl))?.focus({ preventScroll: true });
  }
  let panelK = -1;
  function placePanel(unroll) {   // the panel comes with the map: it depends on time, not on a CSS transition
    const k = Math.round(Math.min(1, Math.max(0, (unroll - .55) / .42)) * 1000) / 1000, y = Math.max(0, 1 - unroll * 12), f = 1 - k * k * (3 - 2 * k), b = k + ' ' + y; if (b === panelK) return; panelK = b;
    plan.style.transform = f ? `translate(calc(var(--px) * ${f}), calc(var(--py) * ${f}))` : 'none'; plan.style.visibility = f > .999 ? 'hidden' : 'visible';
    unrollEl.style.opacity = y; unrollEl.style.visibility = y > .01 ? 'visible' : 'hidden';
  }
  // labels: stops in the plan first, then the filtered ones; overlapping ones are hidden
  function placeLabels(Z, SPOTS, ready, u) {
    const m = freeArea(), W = innerWidth, HH = innerHeight, x0 = (m.x - m.w / 2) * W + 4, x1 = (m.x + m.w / 2) * W - 4, y0 = (m.y - m.h / 2) * HH + 2, y1 = (m.y + m.h / 2) * HH - (smallScreen() ? 46 : 4), placed = [], view = ready && !(Z.bookK > .05 && Z.bookK < .97) && Z.shot[3] > 4.35;
    for (const id of order) {
      const e = LABELS[id], E = SPOTS[id], k = view && (u.plan.includes(id) || !u.book && ((!u.filter && !u.plan.length) || u.filter === PLACE[id].kind || hovered === id)); let ok = false;
      if (k) {
        const w = e.offsetWidth, h = e.offsetHeight;
        const NQ = [[E.t[0] - w / 2, E.t[1] - h - 6], [E.l[0] - w / 2, E.l[1] + 12], [E.m[0] + Math.max(14, E.r), E.m[1] - h / 2], [E.m[0] - Math.max(14, E.r) - w, E.m[1] - h / 2]];
        for (const n of SIDE[id] || [0, 1, 2, 3]) {
          const [x, y] = NQ[n];
          const X = Math.min(Math.max(x, x0), x1 - w); if (y < y0 || y + h > y1 || Math.abs(X - x) > w * .6) continue;
          if (placed.some((q) => X < q[2] + 4 && X + w > q[0] - 4 && y < q[3] + 3 && y + h > q[1] - 3)) continue;
          placed.push([X, y, X + w, y + h]); e.style.transform = `translate(${X.toFixed(1)}px,${y.toFixed(1)}px)`; ok = true; break;
        }
      }
      e.classList.toggle('shown', ok); e.classList.toggle('hovered', hovered === id);
    }
  }
  return {
    say(k) { const m = L.x[k] ?? L.x[k[0]]?.(PLACE[k.slice(1)][lang]); if (message && m) message.textContent = m; },
    above(id) { hovered = id; },
    update({ Z, SPOTS, ready }) {
      const d = (opened ? 1 : 0) - opening; if (d) opening = Math.abs(d) < .002 ? +opened : opening + d * (1 - Math.exp(-(B.dt || .016) * 9));
      draw(); const u = H.ui, bk = u.pressed && (u.pressed[0] === '+' ? 'stops:' + u.pressed.slice(1) : u.pressed), be = bk ? root.querySelector(`[data-k="${bk}"]`) : null;
      if (be !== pressedEl) { pressedEl?.classList.remove('pressed'); be?.classList.add('pressed'); pressedEl = be; }
      const mk = !u.unrolled ? 'unroll' : u.book ? 'book' : u.plan.length > 1 ? 'reverse' : u.plan.length ? 'next' : u.filter ? 'first' : 'filter'; if (mk !== hintKey) { hintKey = mk; hint.textContent = L.m[mk]; }
      placeLabels(Z, SPOTS, ready, u); placePanel(Z.unroll);
    },
  };
}
