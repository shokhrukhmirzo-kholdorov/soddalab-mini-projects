// Order panel: real HTML, drawn from the state both in the demo and by hand
import { TEXT, PRICE, SEAT, LENGTH, price } from './data.js';

const el = (kind, className, props = {}, ...inside) => {
  const e = document.createElement(kind);
  if (className) e.className = className;
  for (const k in props) props[k] === true ? e.setAttribute(k, '') : e.setAttribute(k, props[k]);
  e.append(...inside);
  return e;
};
const picture = (f) => {   // a small macaron icon
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 36 30'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'mk t' + f);
  s.innerHTML = '<path class="q" d="M3 12.5C3 6 10 2.5 18 2.5S33 6 33 12.5z"/><path class="e" d="M3.4 12.5h29.2v2.6H3.4z"/><path class="k" d="M4.6 15.1h26.8v3.6H4.6z"/><path class="e" d="M3.4 18.7h29.2v2.4H3.4z"/><path class="q" d="M3 21.1h30c0 4.4-6 6.4-15 6.4S3 25.5 3 21.1z"/>';
  return s;
};

export function buildPanel(H, lang) {
  const M = TEXT[lang], en = lang === 'en'; document.title = M.title;
  const head = el('header', 'head39', {}, el('p', 'path', {}, ...M.path.flatMap((y, i) => i ? [el('span', '', { 'aria-hidden': 'true' }, '/'), y] : [y])), el('h1', '', {}, M.title));
  const stepTab = M.stepTab.map((n, i) => {
    const b = el('button', 'stepTab', { type: 'button' }, el('i', '', { 'aria-hidden': 'true' }, String(i + 1)), el('span', '', {}, n));
    b.onclick = () => [() => H.select(H.U.f), H.arrange, H.tie][i]();
    return b;
  });
  const ribbon = el('nav', 'steps', { 'aria-label': M.steps }, ...stepTab);
  const flavor = M.flavor.map((n, f) => {
    const title = el('button', 'flavor-title', { type: 'button', 'aria-label': M.select(n), 'aria-pressed': 'false' }, picture(f), el('span', 'tn', {}, el('b', '', {}, n), el('small', '', {}, M.ingredients[f])));
    const fewer = el('button', 'pm', { type: 'button', 'aria-label': M.fewer(n) }, '−'), amount = el('output', '', { 'aria-label': n }, '0'),
      add = el('button', 'pm add', { type: 'button', 'aria-label': M.add(n) }, '+');
    title.onclick = () => H.select(f); fewer.onclick = () => H.fewer(f); add.onclick = () => H.add(f);
    return { e: el('div', 'flavor t' + f, { role: 'group', 'aria-label': n }, title, el('div', 'counter', {}, fewer, amount, add)), title, fewer, amount, add };
  });
  const seat = Array.from({ length: SEAT }, (_, k) => { const b = el('button', 'seat', { type: 'button' }); b.onclick = () => H.take(k); return b; });
  const busy = el('p', 'busy', { 'aria-live': 'polite' }),
    box = el('div', 'box', {}, el('div', 'seats', { role: 'group', 'aria-label': M.seats }, ...seat), busy);
  const field = el('textarea', '', { id: 'greeting39', rows: 2, maxlength: LENGTH, autocomplete: 'off', spellcheck: 'false', placeholder: M.greetingNote, 'aria-describedby': 'charsLeft39' }),
    charsLeft = el('small', '', { id: 'charsLeft39' });
  field.addEventListener('focus', () => { if (!H.manual) field.value = ''; H.touch(); });
  field.addEventListener('input', () => H.write(field.value));
  field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); field.blur(); } });
  const greeting = el('div', 'greeting', {}, el('label', '', { for: 'greeting39' }, M.greeting), field, charsLeft);
  const receiptR = el('dl'), receipt = el('div', 'receipt', {}, el('h2', '', {}, M.ready), receiptR);
  const tally = el('output', 'tally'), total = el('strong', 'total'), primary = el('button', 'primary', { type: 'button' }),
    two = el('button', 'two', { type: 'button' });
  primary.onclick = () => { const b = H.phase(); if (!H.isOpen()) H.open(); else if (b < 4) H.arrange(); else if (b === 4) H.tie(); else H.untie(); };
  two.onclick = () => { if (H.phase() === 5) { H.fresh(); field.value = ''; } else H.select(H.U.f); };
  const sheet = el('section', 'sheet', { 'aria-label': M.path[1] }, ribbon, el('div', 'flavors', {}, ...flavor.map((t) => t.e)), greeting, receipt, box,
    el('div', 'tag', {}, el('p', 'price', {}, tally, total), el('div', 'buttons', {}, two, primary)), el('p', 'note39', {}, M.note));
  const cueText = el('span'), cueBar = el('i', 'cueBar', { 'aria-hidden': 'true' }, el('b')), cue = el('p', 'cue', { role: 'status' }, cueText, cueBar);
  document.body.append(head, sheet, cue);
  document.body.classList.add('s39');

  // system keyboard on a phone: the field stays above it, the other parts fold away
  const vv = window.visualViewport; let whole = innerHeight, breadth = innerWidth;
  const keyboard = () => {
    const h = Math.min(vv ? vv.height * vv.scale : innerHeight, innerHeight), write = document.activeElement === field;
    if (!write || breadth !== innerWidth) { whole = innerHeight; breadth = innerWidth; }
    const present = write && matchMedia('(pointer: coarse)').matches && whole - h > 110;
    sheet.classList.toggle('keyboard', present); document.body.classList.toggle('keyboard39', present);
    sheet.style.setProperty('--keyboard', present ? Math.max(0, innerHeight - h - (vv ? vv.offsetTop : 0)) + 'px' : '0px');
  };
  vv?.addEventListener('resize', keyboard); vv?.addEventListener('scroll', keyboard); addEventListener('resize', keyboard);
  field.addEventListener('focus', keyboard); field.addEventListener('blur', () => setTimeout(keyboard, 60));

  let keys = '', ik = '', xT = -1, clock = 0;
  const write = (e, m) => { if (e.textContent !== m) e.textContent = m; };
  const PN = { sheet, head };
  PN.spot = (W, h) => {   // free space for the 3D scene
    const r = sheet.getBoundingClientRect(), b = head.getBoundingClientRect(), upright = W / h < .8 || sheet.classList.contains('keyboard');
    return upright ? { x: 0, y: b.bottom + 2, w: W, h: Math.max(120, r.top - b.bottom - (44)) } : h < 520 ? { x: 0, y: 34, w: r.left, h: h - 44 } : { x: 0, y: 84, w: r.left + 10, h: h - 104 };
  };
  PN.isTyping = () => document.activeElement === field;
  PN.update = (s) => {
    clock = s.clock;
    const T = H.choice(), b = H.phase(), open = H.isOpen(), knot = H.isTied(), text = H.text(),
      view = b <= 3 ? 'a' : b === 4 ? 'b' : 'c', wait = H.waiting();
    const k = [T.sorts, b, open, knot, H.manual, H.U.f, H.message, text].join('|');
    if (k !== keys) {
      keys = k; if (sheet.dataset.look !== view) sheet.dataset.look = view;
      const q = b <= 3 ? 0 : b === 4 ? 1 : 2;
      stepTab.forEach((e, i) => {
        e.classList.toggle('active', i === q);
        e.classList.toggle('past', i < q);
        i === q ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current');
        e.disabled = i > 0 && !T.amount;
      });
      const full = T.amount >= SEAT, active = b >= 1 && b <= 3 ? b - 1 : -1;
      flavor.forEach((t, f) => {
        write(t.amount, String(T.flavor[f]));
        t.fewer.disabled = !T.flavor[f];
        t.add.disabled = full;
        t.e.classList.toggle('active', f === active);
        t.title.setAttribute('aria-pressed', String(f === active));
      });
      seat.forEach((e, i) => {
        const f = T.sorts[i];
        if (e.dataset.f !== String(f)) { e.dataset.f = f; e.replaceChildren(...(f >= 0 ? [picture(f)] : [])); } e.disabled = f < 0 || knot;
        e.setAttribute('aria-label', M.seat(i + 1, f >= 0 ? M.flavor[f] : ''));
      });
      const x = H.message;
      write(busy, x === 'full' || (full && b <= 3) ? M.full : x === 'head' ? M.head : x.startsWith('removed') ? M.removed(M.flavor[+x.slice(-1)]) : M.busy(T.amount));
      busy.classList.toggle('accent', x === 'head' || (full && b <= 3));
      write(tally, `${T.amount} × ${price(PRICE, en)}`); write(total, price(T.price, en)); total.setAttribute('aria-label', `${M.total}: ${price(T.price, en)}`);
      write(primary, !open ? M.open : b <= 3 ? M.arrange : b === 4 ? M.tie : M.untie);
      primary.disabled = open && !T.amount;
      write(two, b === 5 ? M.fresh : M.backTo);
      two.hidden = b < 4;
      if (!PN.isTyping() && field.value !== text) field.value = text;
      write(charsLeft, M.charsLeft(LENGTH - (PN.isTyping() ? field.value.length : text.length)));
      receiptR.replaceChildren(...T.flavor.flatMap((n, f) => n ? [el('dt', '', {}, picture(f), M.flavor[f]), el('dd', '', {}, `${n} × ${price(PRICE, en)}`), el('dd', 'assemble', {}, price(n * PRICE, en))] : []), el('dt', 'km', {}, M.greetingCard), el('dd', 'km2', {}, text || M.noText));
    }
    const title = wait || (!H.manual ? [open ? 'raspberry' : 'open', 'raspberry', 'pistachio', 'chocolate', 'greeting', 'untie'][b] : 'raspberry'),
      kr = open && b === 0 ? '' : M.cue[title] + '';
    if (kr !== ik) {
      ik = kr;
      if (kr) write(cueText, kr);
      cue.classList.toggle('hide', !kr);
      s.camera && canvas.setAttribute('aria-label', M.stage + (M.buttons[title] || ''));
    }
    const u = H.manual && b === 3 ? H.U.pour : H.manual && b === 2 ? H.U.spin / (Math.PI * 1.25) : 0; cueBar.style.opacity = u > .01 ? 1 : 0; cueBar.firstChild.style.transform = `scaleX(${Math.min(1, u).toFixed(3)})`;
  };
  const canvas = document.getElementById('stage'); canvas.tabIndex = 0; canvas.setAttribute('role', 'application');
  const X = document.getElementById('message'); PN.say = (n, f) => { if (X) X.textContent = n === 'removed' ? M.removed(M.flavor[f]) : M[n]; };
  return PN;
}
