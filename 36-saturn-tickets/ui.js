// Interface: showings, seating plan, booking and ticket. All of it is drawn from the state H.
import { ease, keys } from '../shared/utils.js';
import { SHOWINGS, ROW, COLUMN, TOTAL_SEAT, PRICE, seatName, isTaken, freeCount, price, ticketNumberOf } from './data.js';
import { D } from './state.js';

const el = (type, className = '', text = '', props = {}) => {
  const e = document.createElement(type); if (className) e.className = className; if (text) e.textContent = text;
  for (const k in props) e.setAttribute(k, props[k]); return e;
};
const add = (o, ...b) => { o.append(...b); return o; };
const mat = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const button = (className, text, press, props = {}) => { const b = el('button', className, text, { type: 'button', ...props }); b.onclick = press; return b; };
const ARMCHAIR = '<svg viewBox="0 0 36 38" aria-hidden="true"><path class="s" d="M8 20V9.5C8 5.4 10.6 3 14.4 3h7.2C25.4 3 28 5.4 28 9.500V20"/><path class="q" d="M3.500 17.500c0-1.600 1-2.500 2.300-2.500S8 16 8 17.500V24h20v-6.500c0-1.500.9-2.500 2.200-2.500s2.300.9 2.300 2.500V29c0 3.200-1.800 5-5 5h-19c-3.200 0-5-1.800-5-5z"/><path class="x" d="M11 8l14 20M25 8L11 28"/></svg>';
const MARK = '<svg viewBox="0 0 40 28" aria-hidden="true"><circle cx="20" cy="14" r="8"/><path d="M11.500 16.500C5 20 1.500 22.600 2.500 24.200c1.300 2.100 11-1.300 20-6.700S38.700 6.300 37.500 4.200c-.9-1.500-5.200-.7-10.300 1.500"/></svg>';
const PAIR = '<svg viewBox="0 0 34 18" aria-hidden="true"><path d="M3 16V6.500C3 4 4.500 2.500 7 2.500h4c2.500 0 4 1.500 4 4V16M19 16V6.500C19 4 20.500 2.500 23 2.500h4c2.500 0 4 1.500 4 4V16M1.500 16h31"/></svg>';

// center of the scene (share of the screen): it moves into the space the panel leaves free
const CENTER = {
  upright: { showing: [.5, .37], hall: [.5, .262], near: [.5, .262], booking: [.5, .42], opened: [.5, .5], ticket: [.5, .40] },
  pc: { showing: [.5, .45], hall: [.345, .53], near: [.345, .53], booking: [.5, .43], opened: [.5, .5], ticket: [.41, .51] },
  landscape: { showing: [.5, .40], hall: [.265, .53], near: [.265, .60], booking: [.5, .42], opened: [.5, .5], ticket: [.34, .5] },
};

export function buildUi(T, action) {
  const root = el('main', 'page'), head = el('header', 'head'), mark = el('div', 'mark'), path = el('ol', 'path', '', { 'aria-label': T.pathTitle });
  mark.innerHTML = MARK; add(mark, add(el('span'), el('b', '', T.cinema), ' ' + T.theater));
  const step = T.path.map((m) => { const l = el('li', '', m); path.append(l); return l; }); add(head, mark, path);

  // ---------- showings ----------
  const sS = el('section', 'panel showing', '', { 'aria-label': T.today }), film = add(el('div', 'film'), el('h1', '', T.film), el('p', '', T.description), el('small', 'sample', T.sample));
  const showingList = el('div', 'list', '', { role: 'group', 'aria-label': T.today });
  const showingT = SHOWINGS.map((s) => {
    const n = freeCount(s), b = button('time', '', () => action.openShowing(s.id), { 'aria-label': T.showingAria(s, n), 'data-s': s.id }), draw = el('i', 'fiber'); draw.style.setProperty('--t', 1 - n / TOTAL_SEAT);
    showingList.append(add(b, el('strong', '', s.id), el('span', '', T.hallN(s.hall)), draw, el('span', '', T.head(n)))); return b;
  });
  add(sS, film, showingList);

  // ---------- seating plan ----------
  const sZ = el('section', 'panel hall', '', { 'aria-label': T.plan }), back = button('back', '', () => action.toShowings(), { 'aria-label': T.toShowingsAria }), sB1 = el('b'), sB2 = el('small');
  back.innerHTML = '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>'; add(back, add(el('span'), sB1, sB2));
  const adjacent = button('adjacent', '', () => action.pair(), { 'aria-label': T.adjacentAria }); adjacent.innerHTML = PAIR; adjacent.append(el('span', '', T.adjacent));
  // phone, upright: the plan stays folded, the whole 3D hall is visible
  const arc = button('arc', '', () => { action.plan(!planOpen); }, { 'aria-expanded': 'false', 'aria-label': T.openPlan, title: T.openPlan }); let planOpen = false; arc.innerHTML = '<svg viewBox="0 0 24 26" aria-hidden="true"><path class="n" d="M4 13h3M10.500 13h3M17 13h3M4 18.500h3M10.500 18.500h3M17 18.500h3M4 24h3M10.500 24h3M17 24h3"/><path class="u" d="M7 7l5-5 5 5"/></svg>';
  const grid = el('div', 'cell', '', { role: 'group', 'aria-label': T.plan }), seat = []; let fk = 0;
  const focusOn = (i) => { seat[fk].tabIndex = -1; fk = i; seat[i].tabIndex = 0; };
  for (let q = 0; q < ROW.length; q++) {
    grid.append(el('span', 'letter', ROW[q], { 'aria-hidden': 'true' }));
    for (let j = 0; j < COLUMN; j++) {
      const i = q * COLUMN + j, b = button('seat', '', () => { focusOn(i); if (!action.toggle(i)) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } }, { 'data-i': i, tabindex: i ? -1 : 0 });
      b.innerHTML = ARMCHAIR; b.append(el('span', '', String(j + 1))); seat.push(b); grid.append(b);
    }
  }
  grid.addEventListener('keydown', (e) => {
    const o = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMN, ArrowDown: COLUMN }[e.key]; if (!o) return; e.preventDefault();
    const n = fk + o; if (n < 0 || n >= TOTAL_SEAT || (Math.abs(o) === 1 && Math.floor(n / COLUMN) !== Math.floor(fk / COLUMN))) return; focusOn(n); seat[n].focus();
  });
  const note = el('div', 'note'); T.mark.forEach((m, k) => { const s = el('span', 'b' + k); s.innerHTML = ARMCHAIR; s.append(m); note.append(s); }); note.append(el('span', '', T.side));
  const hq = el('small'), hj = el('strong'), takeBtn = button('primary takeSeats', '', () => action.takeSeats()), clearBtn = button('textual clean', T.clean, () => action.clean());
  add(sZ, add(el('div', 'top'), back, adjacent, arc), add(el('div', 'plan'), el('div', 'screen', T.screen), grid, note), add(el('div', 'low'), add(el('div', 'tally', '', { 'aria-live': 'polite' }), hq, hj), clearBtn, takeBtn));

  // ---------- booking ----------
  const sB = el('section', 'panel booking', '', { 'aria-label': T.booking }), bJ = el('strong'), bS = el('small'), bP = el('strong'), bH = el('small'), confirmBtn = button('primary confirm', T.confirm, () => action.confirm());
  add(sB, add(el('div', 'bI'), bS, bJ), add(el('div', 'bN'), bH, bP), button('textual change', T.change, () => action.change()), confirmBtn);

  // ---------- ticket ----------
  const sC = el('section', 'panel ticketP', '', { 'aria-label': T.ticket }), dl = el('dl'), code = el('div', 'code', '', { 'aria-hidden': 'true' }), rq = el('span', 'rq'), D2 = {};
  for (const [k, n] of [['seat', T.seats], ['hall', T.hall], ['time', T.time], ['price', T.price]]) { D2[k] = el('dd'); dl.append(add(el('div', 'd-' + k), el('dt', '', n), D2[k])); }
  const left = add(el('div', 'left'), add(el('div', 'k-top'), el('span', '', `${T.cinema} ${T.theater}`), el('span', 'badge', T.exemplary)), el('h2', '', T.film), dl);
  add(sC, add(el('div', 'card'), left, add(el('div', 'stub'), code, rq)), add(el('div', 'c-low'), el('p', 'remind', T.reminder), button('primary fresh', T.fresh, () => action.fresh())));

  const cueLine = el('p', 'cue', '', { role: 'status', 'aria-live': 'polite' }), tags = Array.from({ length: 4 }, () => el('span', 'tag', '', { 'aria-hidden': 'true' }));
  add(root, ...tags, head, sS, sZ, sB, sC, cueLine); document.body.append(root);

  // keyboard: focus left in a closed panel moves to the main button of the next one; a held Enter does not confirm step after step
  const primary = { showing: showingT[2], hall: adjacent, booking: confirmBtn, ticket: sC.querySelector('.fresh') }; let focusAwaits = false;
  root.addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
  let tall = [innerWidth, innerHeight], seatK = null, betweenK = 0; let type = 'upright', phase = 'showing', keyS = ''; const oldK = {}, P = { showing: sS, hall: sZ, booking: sB, ticket: sC };

  function barcode(m) {                                       // decorative lines from the ticket number
    let x = 7, p = 0; const g = []; for (const c of m) x = x * 31 + c.charCodeAt(0) >>> 0;
    for (let i = 0; i < 34; i++) { x = Math.imul(x, 1103515245) + 12345 >>> 0; const q = 1 + (x >>> 16) % 3; g.push(`${i % 2 ? '#0000' : '#1a120c'} ${p}px ${p + q}px`); p += q; }
    code.style.setProperty('--code', g.join(',')); code.style.setProperty('--en', p + 'px');
  }
  function draw(H) {
    const s = H.showing, t = H.chosen, n = t.length, name = t.map(seatName).join(', '), ks = `${s?.id}|${t}`; if (ks === keyS) return; keyS = ks;
    const sum = `${price(n * PRICE)} ${T.currency}`;
    showingT.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === s?.id)));
    if (s) { mat(sB1, `${T.filmTitle}, ${s.id}`); mat(sB2, `${T.hallN(s.hall)}, ${T.head(freeCount(s))}`); }
    seat.forEach((b, i) => {
      const taken = isTaken(s, i), tan = t.includes(i), h = taken ? 'taken' : tan ? 'selected' : 'head'; if (b.dataset.h === h) return;
      b.dataset.h = h; b.setAttribute('aria-pressed', String(tan)); b.setAttribute('aria-disabled', String(taken)); b.setAttribute('aria-label', T.seatAria(seatName(i), T.state[h]));
    });
    mat(hq, n ? `${name}: ${T.tally(n)}` : T.unselected); mat(hj, `${T.total} ${sum}`); mat(takeBtn, T.take(n)); takeBtn.setAttribute('aria-disabled', String(!n)); clearBtn.classList.toggle('absent', !n);
    if (!n || !s) return;
    mat(bS, `${T.film}, ${s.id}, ${T.hallN(s.hall)}`); mat(bJ, `${T.seats}: ${name}`); mat(bH, T.tally(n)); mat(bP, `${T.total} ${sum}`);
    mat(D2.seat, name); mat(D2.hall, T.hallN(s.hall)); mat(D2.time, `${T.todayS}, ${s.id}`); mat(D2.price, sum); mat(rq, `${T.number} ${ticketNumberOf(s, t)}`); barcode(ticketNumberOf(s, t));
  }
  const messageM = (X) => X.variety === 'taken' ? T.message.taken(seatName(X.i)) : X.variety === 'found' ? T.message.found(...X.j) : T.message[X.variety];

  return {
    phase: () => phase,
    resize(w, h) { type = h > w ? 'upright' : h <= 520 ? 'landscape' : 'pc'; root.dataset.variety = type; root.classList.toggle('short', type === 'upright' && h < 700); tall = [w, h]; seatK = null; },
    // the space (px) the panel leaves free for the view of the hall
    freeArea() {
      if (seatK) return seatK; const [w, h] = tall;
      if (type === 'upright') { const o = planOpen; root.classList.remove('planOpen'); seatK = { x0: 8, x1: w - 8, y0: 60, y1: h - sZ.offsetHeight - 14 }; root.classList.toggle('planOpen', o); }
      else seatK = type === 'pc' ? { x0: 16, x1: w - 500, y0: 122, y1: h - 22 } : { x0: 8, x1: w - 404, y0: 34, y1: h - 84 };
      return seatK;
    },
    center(v, Z, o) {
      const [w, h] = tall, M0 = CENTER[type], ar = (a, b) => a.map((x, i) => x + (b[i] - x) * o), M = { ...M0, hall: ar([Z.mx / w, Z.my / h], M0.hall), near: type === 'upright' ? ar([.5, (this.freeArea().y1 + 96) / 2 / h], M0.near) : M0.near }, q = (i) => keys(v, [[0, M.showing[i]], [3, M.showing[i]], [5.4, M.hall[i]], [10.2, M.hall[i]], [12.4, M.near[i]], [15, M.near[i]], [17.4, M.booking[i]], [20.6, M.booking[i]], [22.4, M.opened[i]], [27.5, M.opened[i]], [30, M.ticket[i]], [34, M.ticket[i]], [36, .5], [38, M.showing[i]]]);
      return { x: q(0), y: q(1) };
    },
    // seat number above a 3D armchair: [{x, y, m, k}]
    tag(L) { tags.forEach((e, i) => { const a = L[i], k = a ? +a.k.toFixed(2) : 0; e.style.opacity = k; if (k > 0) { mat(e, a.m); e.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px) translate(-50%,-100%)`; } }); },
    update(v, H, B, Z) {
      if (H.plan !== planOpen) { planOpen = H.plan; root.classList.toggle('planOpen', planOpen); const m = planOpen ? T.closePlan : T.openPlan; arc.setAttribute('aria-expanded', String(planOpen)); arc.setAttribute('aria-label', m); arc.title = m; }
      const between = type !== 'pc' && !planOpen && v > 4.9 && v < 10.6 ? Math.round(Z.between) : 0; if (between !== betweenK) { betweenK = between; cueLine.style.setProperty('--between', between + 'px'); cueLine.classList.toggle('midway', between > 0); }
      const K = {
        showing: v < 20 ? 1 - ease(D.showing + .15, D.showing + 1, v) : ease(36.7, 37.6, v),
        hall: ease(4.6, 5.6, v) * (1 - ease(D.takeSeats + .05, D.takeSeats + .8, v)),
        booking: ease(17.6, 18.7, v) * (1 - ease(D.confirm + .1, D.confirm + .8, v)),
        ticket: ease(29.4, 31, v) * (1 - ease(D.fresh + .2, D.fresh + 1, v)),
      };
      phase = v < D.showing + .3 || v > 36.6 ? 'showing' : v < D.takeSeats + .3 ? 'hall' : v < D.confirm + .3 ? 'booking' : v < D.fresh + .4 ? 'ticket' : 'endOf';
      draw(H); root.dataset.b = phase;
      for (const n in P) {
        const k = +K[n].toFixed(3), e = P[n]; if (oldK[n] === k) continue; oldK[n] = k;
        e.style.setProperty('--k', Math.max(.001, k)); const opened = k > .6; if (e.inert === !opened) continue;
        if (!opened && e.contains(document.activeElement)) focusAwaits = true; e.inert = !opened; e.classList.toggle('active', opened);
        if (opened && focusAwaits) { focusAwaits = false; if (B.manual && document.activeElement === document.body) primary[n].focus({ preventScroll: true }); }
      }
      const qa = phase === 'showing' ? 0 : phase === 'hall' || phase === 'booking' ? 1 : 2;
      step.forEach((l, i) => { l.classList.toggle('now', i === qa); if (i === qa) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
      // the demo shows which button is being pressed
      for (const [e, t] of [[showingT[2], D.showing - .05], [adjacent, D.pair - .05], [takeBtn, D.takeSeats - .1], [confirmBtn, D.confirm - .1]]) e.classList.toggle('pressed', !B.manual && Math.abs(v - t) < .24);
      const X = H.message, I = T.cue, i = phase === 'showing' ? I.showing : phase === 'hall' && v > 5 ? (H.chosen.length ? I.takeSeats : I.seat) : phase === 'booking' && v > 18 ? I.confirm : phase === 'ticket' && v > 31 ? I.fresh : '', m = X ? messageM(X) : i;
      if (m) mat(cueLine, m); cueLine.classList.toggle('present', !!m); cueLine.classList.toggle('warning', !!X && X.variety !== 'found');
    },
  };
}
