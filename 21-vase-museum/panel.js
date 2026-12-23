// Page interface: heading, the unfolding menu of departments, the exhibit label and the pattern slider. The state lives only in state.js.
import { DEPARTMENTS, PATTERNS, PLACES, patternOf, sizeOf, texts } from './data.js';
import { spotOf } from './hall.js';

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
const setAttr = (e, k, m) => { if (e.getAttribute(k) !== m) e.setAttribute(k, m); };
const mark = (b) => `<svg viewBox="0 0 28 36" aria-hidden="true"><path d="M2 35V15C2 8 9 4 14 1c5 3 12 7 12 14v20z" fill="${b.relief.base}"/><path d="M5 35V16c0-5 5-8 9-11 4 3 9 6 9 11v19z" fill="${b.ground}"/><path d="M14 30V14m0 12c-5 0-6-3-6-6 4 0 6 2 6 6zm0 0c5 0 6-3 6-6-4 0-6 2-6 6zm0-8c-2-2-2-4 0-7 2 3 2 5 0 7z" fill="${b.decoration.base}" stroke="${b.decoration.base}" stroke-width="1"/></svg>`;
const VASE = '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M8 1h8l-1 4c4 2 7 5 7 10 0 6-3 11-5 16H7C5 26 2 21 2 15 2 10 5 7 9 5z" fill="#f6eedd"/><path d="M12 11c3 3 3 6 0 9-3-3-3-6 0-9zM5 14c3 0 5 2 6 6-4 0-6-2-6-6zm14 0c-3 0-5 2-6 6 4 0 6-2 6-6z" fill="#1c33b0"/></svg>';
const DOWNWARD = '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SIDE = (d) => `<svg viewBox="0 0 12 20" aria-hidden="true"><path d="${d < 0 ? 'M10 2L2 10l8 8' : 'M2 2l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function buildPanel(H, KM, lang) {
  const M = texts(lang), en = lang === 'en', L = (o) => o[en ? 'en' : 'uz'], ix = en ? 1 : 0;
  document.title = M.heading;
  let placeF = () => [0, 0, 0], flowerBox = () => [0, 0, 0, 0];

  // ---------- heading ----------
  const museum = el('button', { type: 'button', cls: 'nav', onclick: () => H.museum() }, M.museum);
  const dept = el('button', { type: 'button', cls: 'nav opener', 'aria-expanded': 'false', 'aria-controls': 'menu21' });
  dept.innerHTML = `<span>${M.departments}</span>${DOWNWARD}`;
  const trail = el('p', { cls: 'trail', 'aria-label': M.where });
  const head = el('header', { cls: 'head' }, el('div', { cls: 'title' }, el('i', { html: VASE }), el('h1', {}, M.title)), el('nav', { 'aria-label': M.title }, museum, dept), trail);

  // ---------- menu ----------
  const row = [], itemButtons = [];
  const menu = el('div', { cls: 'menu', id: 'menu21', role: 'group', 'aria-label': M.menu });
  const list = el('ul', {});
  DEPARTMENTS.forEach((b, i) => {
    const t = el('button', { type: 'button', cls: 'department', id: `dept21-${i}`, 'aria-expanded': 'false', 'aria-controls': `crafts21-${i}`, onclick: () => H.toggleSection(i), onmouseenter: () => H.B.manual && H.gaze(i), onfocus: () => t.matches(':focus-visible') && (H.touch(), H.gaze(i)) });
    t.innerHTML = `<i>${mark(b)}</i><span>${L(b)}</span><small>${b.craft.length}</small>${DOWNWARD}`;
    const d = b.craft.map((x, j) => el('button', { type: 'button', cls: 'craft', onclick: () => select(i, j) }, el('span', {}, L(x)), el('small', {}, M.quantity(PLACES))));
    row.push(t);
    itemButtons.push(d);
    list.append(el('li', {}, t, el('div', { cls: 'inside', id: `crafts21-${i}`, role: 'group', 'aria-label': L(b) }, el('div', {}, ...d))));
  });
  menu.append(list);
  const select = (i, j) => {
    H.select(i, j);
    dept.focus({ preventScroll: true });
  };
  dept.addEventListener('click', (e) => {
    const open = !H.menuOpened();
    H.menu(open);
    // when opened with the keyboard, the focus moves into the list
    if (open && e.detail === 0) waitFocus = performance.now();
  });
  let waitFocus = 0;
  const closing = () => {
    H.menu(false);
    dept.focus({ preventScroll: true });
  };
  menu.addEventListener('keydown', (e) => {
    const view = [];
    row.forEach((q, i) => {
      view.push(q);
      if (H.unfolded === i) view.push(...itemButtons[i]);
    });
    const a = document.activeElement, n = view.indexOf(a), bi = row.indexOf(a), oi = itemButtons.findIndex((d) => d.includes(a));
    let y = null;
    if (e.key === 'ArrowDown') y = view[(n + 1) % view.length];
    else if (e.key === 'ArrowUp') y = view[(n - 1 + view.length) % view.length];
    else if (e.key === 'Home') y = view[0];
    else if (e.key === 'End') y = view[view.length - 1];
    else if (e.key === 'ArrowRight' && bi >= 0) {
      if (H.unfolded !== bi) H.toggleSection(bi);
      requestAnimationFrame(() => requestAnimationFrame(() => itemButtons[bi][0].focus()));
    } else if (e.key === 'ArrowLeft') {
      if (oi >= 0) y = row[oi];
      if (H.unfolded >= 0) H.toggleSection(H.unfolded);
    } else return;
    e.preventDefault();
    H.touch();
    y?.focus();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (H.menuOpened()) closing();
      else if (H.onTable()) H.other();
      else if (H.indoors()) H.museum();
      return;
    }
    if (e.target.closest?.('input,.menu')) return;
    if (H.inHall() && H.v < 18.9 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
    } else if (H.inHall() && e.key === 'Enter' && H.ray >= 0 && e.target === document.body) H.obtain(H.ray);
    else if (H.onTable() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      H.touch();
      KM.turnT(e.key === 'ArrowRight' ? .35 : -.35);
    }
  });
  // along the shelves: from left to right on each level. The number on the label follows the same order
  const ORDER = Array.from({ length: PLACES }, (_, i) => i).sort((a, b) => {
    const p = spotOf(a), q = spotOf(b);
    return p.q - q.q || p.a - q.a;
  });
  const move = (d) => {
    const i = H.ray >= 0 ? H.ray : H.exhibit, n = ORDER[(ORDER.indexOf(i) + d + PLACES) % PLACES];
    H.look(n);
    KM.turnTo(spotOf(n).a * .62);
  };

  // ---------- exhibit label ----------
  const headline = el('h2', {}), number = el('p', { cls: 'number' }), dl = {}, dlist = el('dl', {}, ...['pattern', 'size', 'place'].map((k) => el('div', {}, el('dt', {}, M[k]), dl[k] = el('dd', {}))));
  const takeBtn = el('button', { type: 'button', cls: 'primary', onclick: () => H.obtain(H.ray >= 0 ? H.ray : H.exhibit) }, M.toTable);
  const stepper = el('div', { cls: 'stepper' }, el('button', { type: 'button', 'aria-label': M.previous, html: SIDE(-1), onclick: () => move(-1) }), takeBtn, el('button', { type: 'button', 'aria-label': M.next, html: SIDE(1), onclick: () => move(1) }));
  const slider = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0, id: 's21' }), out = el('output', { for: 's21' });
  slider.addEventListener('input', () => H.open(slider.value / 100));
  const flowerQ = el('div', { cls: 'flowerBox' }, el('label', { for: 's21' }, el('span', {}, M.enlarge), out), slider, el('div', { cls: 'two' }, el('button', { type: 'button', cls: 'primary', onclick: () => H.museum() }, M.backToYard), el('button', { type: 'button', cls: 'secondary', onclick: () => H.other() }, M.other)));
  const labelCard = el('section', { cls: 'labelCard', 'aria-label': M.exhibit }, number, headline, dlist, stepper, flowerQ, el('p', { cls: 'sample' }, M.sample));
  const hintLine = el('p', { cls: 'hint', role: 'status' });
  const curtain = el('div', { cls: 'curtain', 'aria-hidden': 'true' });
  document.body.append(curtain, head, menu, labelCard, hintLine);

  const phase = () => {
    const v = H.v;
    if (v < 4.1) return H.keepsake > .9 ? 'petal' : 'head';
    if (v < 9.35) return 'menu';
    if (v < 15.2) return 'door';
    if (v < 18.8) return 'hall';
    if (v < 21.2) return 'table';
    if (v < 28.1) return 'flower';
    return v < 34.6 ? 'goBack' : H.keepsake > .9 ? 'petal' : 'head';
  };
  const show = (e, b) => {
    if (e.dataset.look === String(b)) return;
    e.dataset.look = b;
    e.inert = !b;
  };
  const J = { cx: .5, cy: .5 };
  const P = {
    connect(o) {
      placeF = o.place;
      flowerBox = o.blossomBox;
    },
    screen: () => ({ place: (t, i) => placeF(t, i), blossomBox: () => flowerBox(), phase: phase() }),
    // the center of the space the interface leaves free
    place(W, h, s) {
      // in a narrow window the label takes more of the frame: the piece moves to the middle of the rest
      const v = H.v, upright = W / h < .8, low = h < 480, side = low ? .66 : Math.min(.72, Math.max(.60, (408 / W + 1) / 2)), menuX = low ? .72 : Math.min(.72, Math.max(.645, (404 / W + 1) / 2)), m = v > 4.0 && v < 9.5, g = v > 20 && v < 28.6, z = v > 15 && v <= 20;
      J.cx = .5;
      J.cy = .5;
      if (upright) J.cy = m ? .285 : g ? .40 : z ? .43 : .5;
      else if (m) J.cx = menuX;
      else if (g) J.cx = side;
      if (!s.live) {                                  // the shift is smooth in the demo too
        const q = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mk = q(3.8, 5.6, v) * (1 - q(9.2, 10.8, v)), gk = q(19.4, 21.4, v) * (1 - q(28, 29.6, v)), zk = q(14.6, 16.2, v) * (1 - q(19.4, 21.4, v));
        J.cx = upright ? .5 : .5 + mk * (menuX - .5) + gk * (side - .5);
        J.cy = upright ? .5 - mk * .215 - gk * .10 - zk * .07 : .5;
      }
      return J;
    },
    update(s) {
      const v = H.v, b = phase(), open = H.menuOpened(), innermost = H.indoors() || (v > 9.35 && v < 32), bo = DEPARTMENTS[H.department], bd = H.itemOf();
      setAttr(dept, 'aria-expanded', String(open));
      show(menu, open);
      if (waitFocus && open && performance.now() - waitFocus > 60) {
        row[H.unfolded >= 0 ? H.unfolded : 0].focus();
        waitFocus = 0;
      }
      row.forEach((q, i) => {
        setAttr(q, 'aria-expanded', String(H.unfolded === i));
        q.classList.toggle('current', H.active === i || H.unfolded === i);
        itemButtons[i].forEach((x, j) => {
          x.classList.toggle('pressed', H.pressedOne === j && H.unfolded === i);
          if (innermost && H.department === i && H.craft === j) setAttr(x, 'aria-current', 'page');
          else x.removeAttribute('aria-current');
        });
        const d = q.nextElementSibling;
        if (d.inert !== (H.unfolded !== i)) d.inert = H.unfolded !== i;
      });
      museum.toggleAttribute('data-here', !innermost);
      setText(trail, innermost ? `${L(bo)} · ${L(bd)}` : '');
      // label
      const hall = v > 16.2 && v < 18.75, table = v > 21.0 && v < 28.1, i = hall && H.ray >= 0 ? H.ray : H.exhibit;
      show(labelCard, (hall || table) && !open);
      labelCard.classList.toggle('onTable', v > 19.5);
      if (hall || table) {
        const j = spotOf(i);
        setText(number, `${M.exhibit} ${ORDER.indexOf(i) + 1}${en ? ` ${M.ofWord} ` : ' / '}${PLACES}`);
        setText(headline, `${PATTERNS[patternOf(i)][ix]}${en ? ' ' + bd.single[1].toLowerCase() : ' naqshli ' + bd.single[0].toLowerCase()}`);
        setText(dl.pattern, PATTERNS[patternOf(i)][ix]);
        setText(dl.size, `${Math.round(bd.cm * sizeOf(i))} ${M.cm}`);
        setText(dl.place, `${j.q + 1}, ${j.s < 0 ? M.left : M.right}`);
        const x = Math.round(H.unfold * 100);
        if (document.activeElement !== slider || H.B.waiting || !H.B.manual) if (+slider.value !== x && (H.putFlower === null || !slider.matches(':active'))) slider.value = x;
        slider.style.setProperty('--f', x + '%');
        const m = (1 + H.unfold * 11).toFixed(H.unfold > .82 ? 0 : 1).replace('.', en ? '.' : ',') + M.times;
        setText(out, m);
        setAttr(slider, 'aria-valuetext', m);
      }
      const pq = H.B.curtain.toFixed(3);
      if (curtain.style.opacity !== pq) curtain.style.opacity = pq;
      {
        hintLine.dataset.flank = open || hall || table;                            // the middle of the free space beside the label or the menu
        hintLine.dataset.onTop = b === 'table' || b === 'flower';
        setText(hintLine, b === 'flower' && H.unfold > .9 ? M.path.flower && M.rotateIt : M.path[b]);
        const view = !(open && (innerHeight < 480 || innerWidth / innerHeight < .8));     // on a phone the list is enough, so the portals stay uncovered
        hintLine.dataset.look = view;
      }
    },
  };
  return P;
}
