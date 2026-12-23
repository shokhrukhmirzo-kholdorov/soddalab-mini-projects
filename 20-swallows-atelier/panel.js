// Order docket (HTML): tape of steps, size field, choices, price and summary. The state lives only in state.js.
import { CATALOG, LIMITS, BUTTON_QUANTITY, POCKET_SQUARE, tally, check, texts, formatNumber, formatMetres, sizeNumber } from './order.js';
import * as mark from './icons.js';

const el = (kind, props = {}, ...inside) => {
  const e = document.createElement(kind);
  for (const k in props) {
    if (k === 'html') e.innerHTML = props[k];
    else if (k === 'cls') e.className = props[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]);
    else e.setAttribute(k, props[k]);
  }
  e.append(...inside);
  return e;
};
const setText = (e, m) => { if (e.textContent !== m) e.textContent = m; };

export function buildPanel(H, lang) {
  const M = texts(lang), en = lang === 'en', L = (o) => o[en ? 'en' : 'uz'], price = (n) => `${formatNumber(n, lang)} ${M.currency}`, B = H.B;
  document.title = M.heading;
  const head = el('header', { cls: 'head' }, el('h1', {}, M.heading), el('p', {}, M.tagline));

  // ---------- tape: steps ----------
  const number = M.phases.map((n, i) => el('button',
    { type: 'button', 'aria-label': `${i + 1}. ${n}`, title: n, onclick: () => { H.goTo(i + 1); } }, el('b', {}, String(i + 1)),
    el('span', {}, n)));
  const tape = el('nav', { cls: 'tape', 'aria-label': M.path }, ...number);
  const question = el('h2', { tabindex: '-1' }), note = el('p', { cls: 'remark' }), body = el('div', { cls: 'body' });

  // ---------- 1: size ----------
  let owner = false, errorT = 0;
  const message = el('p', { cls: 'message', id: 'ox20', role: 'status' });
  const field = el('input',
    { type: 'text', inputmode: 'decimal', id: 'ok20', maxlength: '6', autocomplete: 'off', placeholder: M.example, 'aria-describedby': 'ox20' });
  const slider = el('input', { type: 'range', min: LIMITS.min, max: LIMITS.max, step: 1, value: 92, 'aria-label': M.slider });
  const still = (m) => {
    setText(message, m);
    message.classList.remove('error');
    field.removeAttribute('aria-invalid');
  };
  const showMatch = (n) => still(M.match(sizeNumber(n), formatMetres(tally({ chest: n, cut: H.take('cut') }).metres, lang)));
  const error = (m) => {
    setText(message, m);
    message.classList.add('error');
    field.setAttribute('aria-invalid', 'true');
  };
  // the field is emptied when the demo value passes to the visitor
  const accept = () => {
    if (owner) return;
    owner = true;
    if (H.choice.chest) return;
    const n = H.v > 3.5 ? H.take('chest') : null;
    field.value = n ?? '';
    if (!n) still(M.limits);
  };
  const put = (n) => {
    accept();
    n = Math.min(LIMITS.max, Math.max(LIMITS.min, n));
    field.value = n;
    slider.value = n;
    H.setChest(n);
    clearTimeout(errorT);
    showMatch(n);
  };
  const current = () => check(field.value, lang).amount || H.take('chest') || LIMITS.usual;
  const nudge = (d) => {
    H.touch();
    accept();
    put(current() + d);
  };
  const confirm = () => {
    H.touch();
    accept();
    clearTimeout(errorT);
    const r = check(field.value, lang);
    if (!r.amount) {
      error(r.error);
      field.focus();
      return;
    }
    put(r.amount);
    H.confirm();
  };
  field.addEventListener('focus', () => {
    H.touch();
    accept();
  });
  field.addEventListener('input', () => {
    H.touch();
    owner = true;
    clearTimeout(errorT);
    const r = check(field.value, lang);
    if (r.amount) {
      slider.value = r.amount;
      H.setChest(r.amount);
      showMatch(r.amount);
      return;
    }
    delete H.choice.chest;
    still(M.limits);
    if (field.value.trim()) errorT = setTimeout(() => error(r.error), 650);
  });
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') confirm();
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      nudge(e.key === 'ArrowUp' ? 1 : -1);
    }
  });
  slider.addEventListener('input', () => {
    H.touch();
    put(+slider.value);
  });
  const s1 = el('div', { cls: 'size' }, el('label', { for: 'ok20' }, M.chest),
    el('div', { cls: 'line' }, el('button', { type: 'button', cls: 'pm', 'aria-label': M.fewer, onclick: () => nudge(-1) }, '−'),
      el('div', { cls: 'box' }, field, el('span', {}, M.cm)),
      el('button', { type: 'button', cls: 'pm', 'aria-label': M.more, onclick: () => nudge(1) }, '+')), slider, message);

  // ---------- 2-5: choices ----------
  const group = (k, price) => {
    const t = {}, g = el('div', { cls: `${'choices'} t-${k}`, role: 'group', 'aria-label': M.line[k] });
    for (const [id, o] of Object.entries(CATALOG[k])) {
      const [a, b] = L(o);
      t[id] = el('button', { type: 'button', cls: 'choice', 'aria-pressed': 'false', 'data-id': id, onclick: () => H.select(k, id) },
        el('i', { html: mark[k](id) }), el('strong', {}, a), el('small', {}, b), el('em', {}, price(o)));
      g.append(t[id]);
    }
    g.t = t;
    return g;
  };
  const G = {
    cloth: group('cloth', (o) => `${formatNumber(o.price, lang)} ${M.perMetre}`), cut: group('cut', (o) => price(o.price)),
    lapel: group('lapel', (o) => price(o.price)), buttons: group('buttons', (o) => `${formatNumber(o.price, lang)} ${M.item}`),
  };

  // ---------- 6: summary ----------
  const qt = {}, rows = Object.entries(M.line).map(([k, n]) => {
    const a = el('td'), b = el('td', { cls: 'amount' });
    qt[k] = [a, b];
    return el('tr', {}, el('th', { scope: 'row' }, n), a, b);
  });
  const chart = el('table', {}, el('caption', { cls: 'hide' }, M.chart), el('tbody', {}, ...rows)),
    open = el('button', { type: 'button', cls: 'primary', onclick: () => H.pressBird() }, M.open), s6 = el('div', { cls: 'summary' }, chart, open);
  const section = [s1, G.cloth, G.cut, G.lapel, G.buttons, s6];
  body.append(...section);

  const primary = el('button', {
    type: 'button', cls: 'primary', onclick: () => {
      const b = H.currentStep();
      if (b === 1) confirm(); else if (b === 6) H.newOrder(); else H.proceed();
    }
  });
  const totalN = el('span'), total = el('output'),
    foot = el('footer', {}, el('div', { cls: 'tally' }, el('div', {}, totalN, el('small', { cls: 'sample' }, M.sample)), total), primary,
      el('p', { cls: 'note' }, M.note));
  const sheet = el('section', { cls: 'sheet', 'aria-label': M.panel }, tape, el('div', { cls: 'inside' }, question, note, body, foot)),
    hint = el('p', { cls: 'hint' });
  const bird = el('button', { type: 'button', cls: 'bird20', 'aria-label': M.bird, title: M.open, onclick: () => H.pressBird() });
  sheet.addEventListener('pointerdown', () => H.touch());
  document.body.append(head, sheet, hint, bird);

  // ---------- update of every frame (only what changed) ----------
  let oldB = 0, round = 0, cost = 0, keys = '', hintKey = '';
  const putStep = (b, film) => {
    const within = body.contains(document.activeElement) || document.activeElement === primary;
    section.forEach((x, i) => { x.hidden = i !== b - 1; });
    setText(question, M.question[b - 1]);
    setText(note, M.remark[b - 1]);
    sheet.dataset.stepNumber = b;
    number.forEach((r, i) => { if (i === b - 1) r.setAttribute('aria-current', 'step'); else r.removeAttribute('aria-current'); });
    if (b === 1 && !film) {
      owner = false;
      field.value = H.choice.chest ?? '';
      accept();
      if (field.value) {
        showMatch(+field.value);
        slider.value = field.value;
      }
    }
    if (within && oldB) question.focus({ preventScroll: true });
    oldB = b;
  };
  const writeChart = (T) => {
    const n = tally(T), O = CATALOG, q = (k, a, c) => {
      setText(qt[k][0], a);
      setText(qt[k][1], c);
    };
    if (T.chest) q('chest', `${T.chest} ${M.cm}, ${en ? 'size ' + sizeNumber(T.chest) : sizeNumber(T.chest) + '-razmer'}`, '');
    if (T.cloth) q('cloth', `${L(O.cloth[T.cloth])[0]}, ${formatMetres(n.metres, lang)} m`, formatNumber(n.cloth, lang));
    if (T.cut) q('cut', `${L(O.cut[T.cut])[0]}, ${O.cut[T.cut].cm} ${M.cm}`, formatNumber(n.cut, lang));
    if (T.lapel) {
      q('lapel', L(O.lapel[T.lapel])[0], formatNumber(n.lapel, lang));
      q('pocketSquare', M.rom, formatNumber(POCKET_SQUARE, lang));
    }
    if (T.buttons) q('buttons', `${L(O.buttons[T.buttons])[0]}, ${BUTTON_QUANTITY} ${M.itemCount}`, formatNumber(n.buttons, lang));
  };
  const primaryText = (b, y, T, film, v) => {   // [label, active]
    if (H.viewing) return [y === 6 ? M.toSummary : M.goBack, true];
    if (b === 1) return [M.confirm, true];
    if (b === 4) return [M.after[3], !!T.lapel && !film && v > 18.6];
    if (b === 5) return [M.after[4], !!T.buttons && !film && v > 25.8];
    return [b === 6 && H.opened ? M.newOrder : '', true];
  };
  const panel = {
    birdXY: null, target: 0, total: () => Math.round(cost),
    // free room for the scene: centre and share
    place(W, h) {
      const upright = W < h && W < 760, wide = W >= 900 && h >= 560;
      document.documentElement.dataset.place = upright ? 'upright' : wide ? 'wide' : 'landscape';
      const r = sheet.getBoundingClientRect(), up = upright ? 50 : wide ? 24 : 8, low = upright ? r.top - 4 : h - (wide ? 14 : 6), right = upright ? W : r.left;
      return { cx: right / 2 / W, cy: (up + low) / 2 / h, fw: right / W * .97, fh: (low - up) / h };
    },
    update(s, qj) {
      const v = H.v, b = H.currentStep(), y = H.reached(), film = !B.manual,
        T = Object.fromEntries(['chest', 'cloth', 'cut', 'lapel', 'buttons'].map((k) => [k, H.take(k)])), TN = { ...T, buttons: H.priceButton };
      if (b !== oldB || round !== H.round) {
        round = H.round;
        putStep(b, film);
      }
      // in the demo the size types itself
      if (film && b === 1) {
        owner = false;
        const count = String(T.chest || 100), m = v > 36.9 ? '' : count.slice(0, Math.max(0, Math.floor((v - .75) / .32) + 1));
        if (field.value !== m) {
          field.value = m;
          if (m === count) {
            slider.value = count;
            showMatch(+count);
          } else {
            slider.value = 92;
            still(M.limits);
          }
        }
      }
      const k2 = [b, y, ...Object.values(T), H.opened, H.priceButton, H.viewing, film].join();
      if (k2 !== keys) {
        keys = k2;
        number.forEach((r, i) => { r.disabled = i + 1 > y; });
        for (const k in G) for (const id in G[k].t) G[k].t[id].setAttribute('aria-pressed', T[k] === id);
        writeChart(T);
        chart.hidden = !H.opened;
        open.hidden = H.opened;
        note.hidden = b === 6 && H.opened;
        setText(totalN, y === 6 && H.opened ? M.total : M.soFar);
        panel.target = tally(TN).total;
      }
      const [am, ak] = primaryText(b, y, T, film, v);
      primary.hidden = !am;
      if (am) setText(primary, am);
      if (primary.disabled === ak) primary.disabled = !ak;
      // the price counts up to its new value
      const N = panel.target;
      if (!s.live) {
        const a = tally({ ...TN, buttons: null }).total;
        cost = v >= 25.8 && v < 26.3 ? a + (N - a) * (v - 25.8) / .5 : N;
      }
      else cost = Math.abs(N - cost) < 600 ? N : cost + (N - cost) * (1 - Math.exp(-B.dt * 7));
      setText(total, price(cost === N ? N : Math.round(cost / 1000) * 1000));
      total.classList.toggle('changed', cost !== N || (v > 25.8 && v < 26.8));
      // hint and the target over the bird
      {
        const w = H.waiting, m = film ? 'film' : H.viewing ? 'shown' : w && !(w === 'cut' && T.cut) ? w : '';
        if (m !== hintKey) {
          hintKey = m;
          hint.classList.toggle('visible', !!m);
          if (m) setText(hint, M.hint[m]);
        }
      }
      panel.birdXY = qj;
      const kr = !!qj && !H.opened;
      bird.style.display = kr ? 'block' : 'none';
      if (kr) bird.style.transform = `translate(${(qj.x - 32).toFixed(1)}px,${(qj.y - 32).toFixed(1)}px)`;
    },
  };
  return panel;
}
