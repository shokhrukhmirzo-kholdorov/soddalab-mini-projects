// Interface: heading, product, size finder, knitting progress, purchase and cart. Everything is drawn from v and the state.
import { M, EN, PRICE, price } from './text.js';
import { CHART, euTop, row, smText } from './chart.js';
import { KNIT, SOLE, LACE, SECTION } from './times.js';
import { buildComparison } from './comparison.js';
import { clip } from './curve.js';

const el = (t, c, m, x = {}) => { const e = document.createElement(t); if (c) e.className = c; if (m !== undefined) e.textContent = m;
  for (const k in x) e.setAttribute(k, x[k]); return e; };
const interval = (eu) => { const q = row(eu); return `${smText(q.a, EN)}–${smText(q.b, EN)}`; };
const write = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const atr = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v); };

export function buildPanel({ B, H, action, ringQuantity }) {
  const U = H.U, root = el('div', 'shop'); document.title = M.heading;
  // top bar
  const top = el('header', 'top'), title = el('div', 'shop-title', M.shop), path = el('nav', 'path', undefined, { 'aria-label': M.path });
  path.append(el('span', '', M.path), el('span', 'separate', '/'), el('span', 'current', M.model));
  const cartT = el('button', 'cart-t', undefined, { type: 'button' }), count = el('b', '', '0');
  cartT.append(el('span', '', M.cart), count);
  top.append(title, path, cartT);
  const panel = el('section', 'panel', undefined, { 'aria-label': M.ot }), split = {},
    stepBlock = (n) => { const b = el('div', 'stepBlock ' + n); panel.append(b); return (split[n] = b); };

  // 1. product
  const A = stepBlock('product'), dl = el('dl', 'specs'),
    props = (k, v, c) => { const d = el('div'); d.append(el('dt', '', k), v instanceof Node ? v : el('dd', c || '', v)); dl.append(d);
      return d.lastChild; };
  const color = el('dd', 'color');
  color.append(el('i', 'sample-color'), document.createTextNode(M.blue));
  props(M.color, color);
  props(M.size, M.noSize);
  props(M.price, price(PRICE), 'number');
  const finding = el('button', 'primary', M.finding, { type: 'button' }); A.append(el('h1', '', M.model), el('p', 'remark', M.description), dl, finding);

  // 2. size finder
  const O = stepBlock('size'), fieldsBox = el('div', 'fields'), inputs = {}, typedText = {}, errorTexts = {};
  for (const n of ['leftSide', 'rightSide']) {
    const q = el('div', 'field'), tag = el('label', '', M[n], { for: 'm-' + n }), o = el('div', 'box'),
      i = el('input', '', undefined,
        { id: 'm-' + n, type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: 8, placeholder: M.example, 'aria-describedby': 'x-' + n }),
      t = el('span', 'typedText', '', { 'aria-hidden': 'true' }), x = el('span', 'error', '', { id: 'x-' + n });
    o.append(i, t, el('span', 'unit', M.ease)); q.append(tag, o, x); fieldsBox.append(q); inputs[n] = i; typedText[n] = t; errorTexts[n] = x;
    i.addEventListener('focus', () => action.contact());
    i.addEventListener('input', () => action.typed(n, i.value));
    i.addEventListener('keydown',
      (e) => { if (e.key === 'Enter') { if (n === 'leftSide' && H.rightSide.error) inputs.rightSide.focus(); else if (H.eu()) action.confirm(); } });
  }
  const chart = el('div', 'chart', undefined, { role: 'radiogroup', 'aria-label': M.chart }),
    head = el('div', 'cell chartHead', undefined, { 'aria-hidden': 'true' });
  head.append(el('b', '', M.eu), el('span', '', M.footSm));
  chart.append(head);
  const layer = CHART.map((q,
    i) => { const k = el('button', 'cell', undefined, { type: 'button', role: 'radio', 'aria-checked': 'false', tabindex: i ? -1 : 0 });
    k.append(el('b', '', String(q.eu)), el('span', '', interval(q.eu))); k.addEventListener('click', () => action.select(q.eu));
    k.addEventListener('keydown',
      (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault();
        const j = (i + d + CHART.length) % CHART.length; layer[j].focus(); action.select(CHART[j].eu); });
    chart.append(k); return k; });
  const message = el('p', 'message', '', { role: 'status' }), confirm = el('button', 'primary', '', { type: 'button' });
  O.append(el('h2', '', M.ot), fieldsBox, chart, message, confirm);

  // 3. knitting
  const T = stepBlock('knitting'), knitTitle = el('h2'),
    ch = el('div', 'stripe', undefined, { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': M.ring }), chI = el('i'),
    loopsText = el('p', 'ring number'), oz1 = el('button', 'secondary', M.change, { type: 'button' });
  ch.append(chI);
  const stage = el('ul', 'phase'), stageRows = [KNIT, SOLE, LACE].map((t, i) => { const l = el('li'), h = el('span', 'case'); l.append(el('i', 'pt', undefined, { 'aria-hidden': 'true' }),
    el('b', '', M.phase[i]), h); stage.append(l); return { t, l, h }; });
  T.append(knitTitle, el('p', 'remark', M.knitNote), ch, loopsText, stage, oz1);

  // 4. purchase
  const X = stepBlock('purchase'), xD = el('dl', 'specs'), xR = el('dd', 'color'), xE = el('dd', 'number'),
    sq = el('div', 'quantity', undefined, { role: 'group', 'aria-label': M.quantity }), fewer = el('button', '', '−', { type: 'button', 'aria-label': M.fewer }),
    nS = el('output', 'number', '1'), many = el('button', '', '+', { type: 'button', 'aria-label': M.many }),
    add = el('button', 'primary', '', { type: 'button' }), oz2 = el('button', 'secondary', M.change, { type: 'button' }),
    xQ = (k, v) => { const d = el('div'); d.append(el('dt', '', k), v); xD.append(d); };
  xR.append(el('i', 'sample-color'), document.createTextNode(M.blue));
  xQ(M.color, xR);
  xQ(M.size, xE);
  sq.append(fewer, nS, many);
  const sD = el('dd');
  sD.append(sq);
  xQ(M.quantity, sD);
  X.append(el('h2', '', M.ready), xD, add, oz2);

  // 5. cart
  const S = stepBlock('cart'), sS = el('h2'), list = el('ul', 'list'), jm = el('p', 'total'), more = el('button', 'primary', '', { type: 'button' });
  S.append(sS, list, jm, more);
  const noteLine = el('p', 'note', M.note); panel.append(noteLine);
  const cue = el('p', 'cue'),
    parts = M.part.map((m, i) => { const e = el('span', 'part q' + i, m, { 'aria-hidden': 'true' }); root.append(e); return e; }),
    measure = ['leftSide', 'rightSide'].map((n) => { const e = el('span', 'measure ' + n, '', { 'aria-hidden': 'true' }); root.append(e); return e; });
  const comparisonView = buildComparison(); root.append(top, comparisonView.e, cue, panel); document.body.append(root);

  finding.onclick = () => action.finding();
  confirm.onclick = () => action.confirm();
  oz1.onclick = oz2.onclick = () => action.change();
  fewer.onclick = () => action.quantity(-1);
  many.onclick = () => action.quantity(1);
  add.onclick = () => action.add();
  more.onclick = () => action.more();
  cartT.onclick = () => action.openCart();
  let active = '', cartKey = '';
  const messageM = (D) => {
    const c = !D.leftSide.error, o = !D.rightSide.error, a = (m) => smText(m, EN);
    if (D.choice && !D.advised) return [M.noAdvice(D.choice, interval(D.choice)), ''];
    if (D.choice && D.choice !== D.advised) return [M.difference(D.choice, D.advised, D.choice > D.advised), 'attention'];
    if (c && o) { const m = Math.max(D.leftSide.mm, D.rightSide.mm);
      return [D.leftSide.mm === D.rightSide.mm ? M.equal(a(m), D.advised, interval(D.advised)) : M.path2(D.leftSide.mm > D.rightSide.mm ? M.leftSide : M.rightSide, a(m), D.advised,
        interval(D.advised)),
        'good'];
      }
    if (c) return [M.path1(a(D.leftSide.mm), euTop(D.leftSide.mm)), '']; if (o) return [M.path1b(a(D.rightSide.mm), euTop(D.rightSide.mm)), '']; return [M.path0, ''];
  };
  function drawCart(r) {
    const k = JSON.stringify(r); if (k === cartKey) return; cartKey = k; list.replaceChildren(); const n = r.reduce((a, x) => a + x.quantity, 0);
    write(sS, r.length ? M.inCart : M.head);
    if (!r.length) list.append(el('li', 'remark', M.emptyNote));
    for (const x of r) {
      const li = el('li', 'cartItem'), picture = el('i', 'cart-item-color', undefined, { 'aria-hidden': 'true' }), m = el('div', 'cart-item-m');
      m.append(el('b', '', M.model), el('span', '', `${M.blue}, EU ${x.eu}`), el('span', '', `${M.footSm.split(',')[0]} ${interval(x.eu)} ${M.ease}`), el('span', 'number', `${x.quantity} ${M.pair} × ${price(PRICE)}`));
      const o = el('button', 'erase', M.erase, { type: 'button', 'aria-label': M.eraseAria(x.eu) });
      o.onclick = () => action.erase(x.eu);
      li.append(picture, m, o);
      list.append(li);
    }
    jm.replaceChildren(el('span', '', M.total), el('b', 'number', price(n * PRICE)));
    jm.hidden = !r.length;
    write(count, String(n));
    atr(cartT, 'aria-label', M.cartAria(n));
    cartT.classList.toggle('present', n > 0);
    write(more, r.length ? M.more : M.proceed);
  }
  const tallness = {};
  // on an upright phone the panel is as high as its content and the freed space goes to the scene
  function tallOl() {
    P.upright = matchMedia('(orientation: portrait) and (max-width: 900px)').matches; P.most = P.upright ? Math.min(436, Math.max(404, innerHeight * .49)) : 0; if (!P.upright) { root.style.removeProperty('--ph'); return; }
    for (const n in split) { const k = [...split[n].children].filter((e) => !e.hidden), g = parseFloat(getComputedStyle(split[n]).rowGap) || 0;
      tallness[n] = n === 'size' ? P.most : Math.min(P.most, k.reduce((a, e) => a + (e === list ? list.scrollHeight : e.offsetHeight), 0) + g * (k.length - 1) + 60); }
  }
  let tallJ = 0;
  const tallV = (v) => { let h = tallness.product; SECTION.forEach(([n, t], i) => { if (i) h += (tallness[n] - h) * (v < t - .1 ? 0 : v > t + .5 ? 1 : (3 - 2 * (v - t + .1) / .6) * ((v - t + .1) / .6) ** 2); }); return h; };
  const P = {
    root, panel, inputs, parts, measure, comparisonView, tallOl, counter: () => active, focusOn(n) { inputs[n]?.focus({ preventScroll: true }); },
      clean() { inputs.leftSide.value = U.leftSide; inputs.rightSide.value = U.rightSide; },
    update(v, s) {
      const D = H.appearance(v),
        fresh = U.cartViewing && B.manual ? 'cart' : SECTION.findLast(([, t]) => v >= t)[0];
      if (fresh !== active) { const within = active && split[active].contains(document.activeElement); active = fresh;
        for (const n in split) { split[n].classList.toggle('active', n === fresh); split[n].inert = n !== fresh; } panel.dataset.stepBlock = fresh;
        if (within && B.manual) (fresh === 'size' ? inputs.leftSide : split[fresh].querySelector('button'))?.focus({ preventScroll: true }); }
      for (const n of ['leftSide', 'rightSide']) {
        write(typedText[n], D.manual ? '' : D[n + 'M']);
        const x = D.manual && D[n].error && D[n].error !== 'empty' ? M.error[D[n].error] : '';
        write(errorTexts[n], x);
        atr(inputs[n], 'aria-invalid', x ? 'true' : 'false');
        inputs[n].classList.toggle('demo', !D.manual && !!D[n + 'M']);
        atr(inputs[n], 'placeholder', !D.manual && D[n + 'M'] ? '' : M.example);
      }
      const eC = D.leftSide.error ? 0 : euTop(D.leftSide.mm), eO = D.rightSide.error ? 0 : euTop(D.rightSide.mm), tan = D.choice ?? D.advised;
      CHART.forEach((q, i) => { const k = layer[i], c = q.eu === eC, o = q.eu === eO, t = q.eu === D.advised, z = q.eu === tan && !!tan;
        k.className = 'cell' + (c || o ? ' foot' : '') + (t ? ' advised' : '') + (z ? ' tan' : ''); atr(k, 'aria-checked', String(z));
        atr(k, 'aria-label', M.cell(q.eu, interval(q.eu), (c ? M.noteLeft : '') + (o ? M.noteRight : '') + (t ? M.noteAdvised : '')));
        atr(k, 'tabindex', z || (!tan && !i) ? '0' : '-1'); });
      const [xm, xc] = messageM(D);
      write(message, xm);
      message.className = 'message ' + xc;
      const eu = D.manual ? D.eu : D.advised;
      write(confirm, eu ? M.confirm(eu) : M.confirm0);
      atr(confirm, 'aria-disabled', String(!eu));
      const e2 = D.eu ?? 42, k = clip((v - KNIT[0]) / (KNIT[1] - KNIT[0])), f = Math.round(k * 100);
      write(knitTitle, M.knit(e2));
      atr(ch, 'aria-valuenow', String(f));
      chI.style.transform = `scaleX(${k.toFixed(3)})`;
      write(loopsText,
        `${M.ring}: ${String(Math.round(k * ringQuantity)).replace(/\B(?=(\d{3})+$)/g, '\u00a0')} / ${String(ringQuantity).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}`);
      write(xE, `EU ${e2} (${interval(e2)} ${M.ease})`);
      write(nS, String(D.quantity));
      fewer.disabled = D.quantity <= 1;
      many.disabled = D.quantity >= 9;
      write(add, `${M.adding}, ${price(PRICE * D.quantity)}`);
      for (const { t, l, h } of stageRows) { const j = v < t[0] ? 0 : v < t[1] ? 1 : 2; if (l.dataset.j !== String(j)) l.dataset.j = j; write(h, j === 1 && t === KNIT ? `${f}%` : M.state[j]); }
      const sk = cartKey; drawCart(D.cart); if (sk !== cartKey || P.upright === undefined) tallOl();
      if (P.upright) { const m = s.live ? tallness[fresh] : tallV(v); tallJ = !s.live || !tallJ ? m : tallJ + (m - tallJ) * (1 - Math.exp(-B.dt * 7)); root.style.setProperty('--ph', tallJ.toFixed(1) + 'px'); }
      P.ph = P.upright ? tallJ : 0;
      comparisonView.update(D, v);
      const nm = v < 3.4 || v > 36.9 ? 'opening' : B.waiting === 'cart' ? 'cart' : v > 32.6 && v < 34 && D.cart.length ? 'finale' : '';
      write(cue, nm ? M.cue[nm] : '');
      cue.classList.toggle('present', !!cue.textContent);
    },
    arrange(e, x, y, k) { e.style.opacity = k.toFixed(2); e.style.visibility = k > .01 ? 'visible' : 'hidden';
      if (k > .01) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; },
  };
  return P;
}
