// The auction page: heading, price, timer, slider, confirming, history. Everything is drawn from one auction state.
import { HEAD, STEP, MOST, TIME, lowestBid, price, leader, ownBid } from './auction.js';
import { texts } from './text.js';

export function buildInterface(B, lang) {
  const M = texts(lang), P = M.money; document.title = M.heading;
  const el = (kind, props = {}, ...inside) => { const e = document.createElement(kind); for (const k in props) { if (k === 'class') e.className = props[k]; else e.setAttribute(k, props[k]); } e.append(...inside); return e; };
  document.getElementById('stage').setAttribute('aria-label', M.stage); document.getElementById('stage').setAttribute('role', 'img');
  const again = el('button', { type: 'button', class: 'again', id: 'again' }), sampleMark = el('span', { class: 'mark' }, M.sample);
  const head = el('header', { class: 'head' }, el('p', { class: 'path' }, el('span', {}, M.path1), el('i', { 'aria-hidden': 'true' }, '/'), el('span', {}, M.path2)), el('h1', {}, M.lot), el('p', { class: 'description' }, M.description(P(HEAD), P(STEP))));
  const viewButtons = {}, tab = el('div', { class: 'appearance', role: 'group', 'aria-label': M.viewN });
  for (const k of ['lot', 'lens', 'auction']) { const b = viewButtons[k] = el('button', { type: 'button', 'data-view': k }, M.view[k]); b.addEventListener('click', () => B.view(k)); tab.append(b); }

  const priceY = el('span', { class: 'tag' }), priceS = el('strong', { id: 'price' }), leaderText = el('span', { id: 'leader' });
  const timeS = el('strong', { id: 'countdown', role: 'timer', 'aria-label': M.remaining }), path = el('i', { class: 'timeBar' });
  const range = el('input', { type: 'range', id: 'slider', min: HEAD, max: MOST, step: STEP, value: HEAD, 'aria-label': M.youT }), chosenOut = el('output', { id: 'choice', for: 'slider' });
  const fewer = el('button', { type: 'button', id: 'fewer', 'aria-label': M.fewer }, '−'), many = el('button', { type: 'button', id: 'many', 'aria-label': M.many }, '+');
  const confirmText = el('span'), confirmPrice = el('b'), confirm = el('button', { type: 'button', id: 'confirm' }, confirmText, confirmPrice), state = el('p', { id: 'state', role: 'status', 'aria-live': 'polite' });
  const body = el('tbody', { id: 'history' }), chart = el('table', {}, el('caption', {}, M.history), el('thead', {}, el('tr', {}, ...[M.who, M.offer, M.time].map((x) => el('th', { scope: 'col' }, x)))), body);
  const panel = el('section', { class: 'panel', 'aria-label': M.panel },
    el('div', { class: 'over' }, el('div', { class: 'price' }, priceY, priceS, leaderText), el('div', { class: 'time' }, el('span', { class: 'tag' }, M.remaining), timeS)), el('div', { class: 'lane', 'aria-hidden': 'true' }, path),
    el('div', { class: 'choice' }, el('div', { class: 'tq' }, el('label', { for: 'slider' }, M.youT), chosenOut), el('div', { class: 'sq' }, fewer, range, many)),
    confirm, state, el('div', { class: 'history', role: 'region', tabindex: 0, 'aria-label': M.history }, chart), el('div', { class: 'under' }, el('p', { class: 'note' }, M.note), again));
  document.body.append(head, sampleMark, tab, panel);

  range.addEventListener('input', () => B.slide(range.value));
  const step = (y) => { B.touch(); const n = B.slider + y * STEP; B.slide(y > 0 ? Math.max(n, Math.min(MOST, lowestBid(B.h))) : n); };
  fewer.addEventListener('click', () => step(-1)); many.addEventListener('click', () => step(1));
  confirm.addEventListener('click', () => B.approve()); again.addEventListener('click', () => B.begin());

  const moneyK = (n) => { const [, a, b] = P(n).match(/^(.*)(\u00a0\D+)$/); return el('td', {}, a, el('span', { class: 'pb' }, b)); };   // the currency is hidden on a narrow screen
  const old = {}, write = (k, q, f) => { if (old[k] !== q) { old[k] = q; f(q); } };
  function statusText(y) {
    const H = M.h, can = B.slider >= lowestBid(B.h), path2 = true;
    if (B.finished && B.message !== 'finished') return y === 'you' ? H.youWin(P(price(B.h))) : y ? H.rivalWins(P(price(B.h))) : H.nobodyWins;
    if (B.message === 'low') return H.low(P(lowestBid(B.h)));
    if (B.message === 'high') return H.high(P(MOST));
    if (B.message === 'finished') return H.finished;
    if (B.message === 'leader') return H.alreadyLeading;
    if (B.message === 'badStep') return H.badStep;
    if (!B.manual && path2) return H.demo;
    if (y === 'you') return H.leader;
    if (can) return path2 ? H.wait : H.waitV;
    if (y === 'rival') return path2 ? H.outbid(P(price(B.h)), P(lowestBid(B.h))) : H.outbidDemo(P(price(B.h)));
    return path2 ? H.opened(P(lowestBid(B.h))) : H.openedV;
  }
  return {
    update() {
      const h = B.h, y = leader(h), q = Math.ceil(B.remaining() - 1e-6), can = !B.finished && y !== 'you' && B.slider >= lowestBid(h);
      write('ny', B.finished ? M.finalPrice : y ? M.current : M.head, (t) => { priceY.textContent = t; }); write('n', P(price(h)), (t) => { priceS.textContent = t; });
      write('k', y ? (y === 'you' ? M.you : M.rival) + (B.finished ? ', ' + M.winner : '') : M.head0, (t) => { leaderText.textContent = t; }); write('kc', y || '', (t) => { panel.dataset.who = t; });
      write('t', q, (t) => { timeS.textContent = `0:${String(t).padStart(2, '0')}`; panel.classList.toggle('ownBid', t <= 7 && t > 0); panel.classList.toggle('finished', t === 0); });
      path.style.transform = `scaleX(${(B.remaining() / TIME).toFixed(4)})`;
      write('s', B.slider, (t) => { range.value = t; range.setAttribute('aria-valuetext', P(t)); range.style.setProperty('--k', (t - HEAD) / (MOST - HEAD)); });
      write('so', B.finished && !h.offers.some((x) => x.who === 'you') ? M.noBid : P(B.slider), (t) => { chosenOut.textContent = t; });
      write('sd', B.finished, (t) => { range.disabled = t; fewer.disabled = many.disabled = t; });
      write('tt', B.finished ? M.closed : y === 'you' ? M.sent : M.confirm, (t) => { confirmText.textContent = t; }); write('tn', B.finished ? '' : P(y === 'you' ? ownBid(h, 'you') : B.slider), (t) => { confirmPrice.textContent = t; });
      write('tm', !can, (t) => { confirm.setAttribute('aria-disabled', t); }); confirm.classList.toggle('pressed', !B.manual && Math.abs(B.v - 16.2) < .16);
      write('g', statusText(y), (t) => { state.textContent = t; }); write('gc', ['low', 'high', 'finished', 'badStep'].includes(B.message), (t) => { state.classList.toggle('error', t); });
      write('q', B.manual ? M.again : M.open, (t) => { again.textContent = t; }); write('qa', B.finished || (!B.manual), (t) => { again.classList.toggle('primary', t); });
      write('nb', B.manual ? M.sample : `${M.sample} · ${M.demo}`, (t) => { sampleMark.textContent = t; });
      write('tr', h.offers.map((x) => x.who + x.price).join() + B.finished, () => {
        body.replaceChildren(...(h.offers.length ? [...h.offers].reverse().map((x, i) => el('tr', { 'data-who': x.who, class: !i && B.finished ? 'winner' : '' }, el('td', {}, x.who === 'you' ? M.you : M.rival, ...(!i && B.finished ? [el('span', { class: 'gb' }, `, ${M.winner}`)] : [])), moneyK(x.price), el('td', {}, M.seconds(Math.ceil(TIME - x.t))))) : [el('tr', { class: 'head0' }, el('td', { colspan: 3 }, M.head0))]));
        body.parentElement.parentElement.scrollTop = 0;
      });
      for (const k in viewButtons) write('v' + k, B.appearance === k || (k === 'lot' && B.appearance === 'finale'), (t) => viewButtons[k].setAttribute('aria-pressed', t));
    },
    // the free space for the 3D view: [x0, y0, x1, y1]
    field(W, H) {
      this.update();
      document.documentElement.style.setProperty('--panel', panel.offsetHeight + 'px'); const p = panel.getBoundingClientRect(), b = head.getBoundingClientRect(), t = tab.getBoundingClientRect(), upright = p.width > W * .8, side = t.left >= p.left;   // on a phone held sideways the view buttons are inside the panel
      return upright ? [0, b.bottom, W, t.top + 4] : [0, H > 500 ? b.bottom * .55 : 0, p.left, side && !upright ? H : t.top + 14];
    },
  };
}
