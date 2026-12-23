// Interface: the table of papers, the paper page and the report. What is shown is drawn from B.D only
import { WORKS, COUNT, STATUSES, CITING, citation, constellation } from './data.js';
import { PRESSES, SAMPLE, PAIR } from './state.js';
import { TEXT } from './text.js';
import { fileName, load } from './report.js';

const el = (kind, props = {}, ...child) => {
  const e = document.createElement(kind);
  for (const k in props) if (k === 'on') for (const h in props.on) e.addEventListener(h, props.on[h]); else e.setAttribute(k, props[k]);
  e.append(...child); return e;
};
const button = (text, props, pressed) => el('button', { type: 'button', ...props, on: { click: pressed } }, text);
const clamp = (x) => Math.min(1, Math.max(0, x));

export function buildPanel(B, lang) {
  const M = TEXT[lang], OWN = WORKS.slice(0, COUNT), BEST = Math.max(...OWN.map((m) => citation(m.i))), H = (i) => B.statusOf(i);
  const message = (m) => { const x = document.getElementById('message'); if (x) x.textContent = m; };
  const focus = (f) => requestAnimationFrame(() => requestAnimationFrame(() => f()?.focus({ preventScroll: true })));
  let loaded = -1;
  B.hovered = -1;

  // ---------- 1. closed table ----------
  const closed = el('section', { class: 'look closed' },
    el('p', { class: 'lead' }, M.closedText(COUNT, OWN.reduce((a, m) => a + citation(m.i), 0))),
    button(M.opening, { id: 'opening', class: 'primary' }, () => { B.open(); focus(() => statusFilter[0]); }));

  // ---------- 2. table ----------
  const statusFilter = ['all', ...STATUSES].map((h) => el('button', { type: 'button', 'data-status-filter': h, 'aria-pressed': 'false', on: { click: () => B.filterBy(h) } }, el('b', {}, '0'), el('span', {}, M[h])));
  const columns = ['number', 'title', 'year', 'citation', 'standing'].map((k) => el('th', { scope: 'col', class: 'u-' + k, 'aria-sort': 'none' },
    el('button', { type: 'button', 'data-sort': k, title: M.sortLabel, on: { click: () => B.sortBy(k) } }, M[k], el('i', { 'aria-hidden': 'true' }))));
  const hovered = (i) => {
    const take = () => { if (B.hovered === i) B.hovered = -1; };
    return { pointerenter: (e) => { if (e.pointerType === 'mouse') B.hovered = i; }, pointerleave: take, focusin: () => { B.hovered = i; }, focusout: take };
  };
  const rows = OWN.map((m) => {
    const standing = el('span', { class: 'standing' }), copper = el('i', { class: 'copper', 'aria-hidden': 'true' }); copper.style.width = citation(m.i) / BEST * 100 + '%';
    const tr = el('tr', { 'data-id': m.i, on: { click: () => { B.hovered = -1; B.enter(m.i); focus(() => returning); }, ...hovered(m.i) } },
      el('td', { class: 'u-number' }, String(m.i + 1)), el('td', { class: 'u-title' }, el('button', { type: 'button', class: 'name' }, m[lang]), el('small', {}, el('span', { class: 'compact' }, `${lang === 'en' ? 'No.' : '№'} ${m.i + 1}, ${m.year}, `), m.author.replace(/\. /g, '.\u00a0'))),
      el('td', { class: 'u-year' }, String(m.year)), el('td', { class: 'u-citation' }, el('b', {}, String(citation(m.i))), copper), el('td', { class: 'u-standing' }, standing));
    tr._h = standing; return tr;
  });
  const body = el('tbody', {}, ...rows), box = el('div', { class: 'scroller' }, el('table', { 'aria-label': M.cards }, el('thead', {}, el('tr', {}, ...columns)), body));
  const emptyNote = el('p', { class: 'emptyNote', hidden: '' }, M.emptyNote), total = el('span', {});
  const tableView = el('section', { class: 'look tableView' }, el('div', { class: 'statusFilter', role: 'group', 'aria-label': M.statusFilter }, ...statusFilter), box, emptyNote,
    el('footer', {}, total, button(M.closing, { id: 'closing', class: 'plain' }, () => { B.shut(); focus(() => closed.querySelector('button')); })));

  // ---------- 3. paper ----------
  const titleText = el('h2', {}), authorsLine = el('p', { class: 'authorsLine' }), answer = el('p', { class: 'answer' }, M.editor), citedCount = el('h3', {}), citedList = el('ul', { class: 'citedList' });
  const statuses = STATUSES.map((h, i) => el('button', { type: 'button', role: 'radio', 'data-standing': h, on: {
    click: () => { B.setStatus(h); message(`${M.standing}: ${M[h]}`); },
    keydown: (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = statuses[(i + d + 4) % 4]; n.focus(); n.click(); },
  } }, M[h]));
  const returning = button(M.backward, { id: 'returning', class: 'plain back' }, () => backward());
  const take = () => { load(B.D.id, lang, H(B.D.id)); loaded = B.D.id; };
  const paper = el('section', { class: 'look paper' },
    el('div', { class: 'scroller' }, returning, titleText, authorsLine, answer, el('div', { class: 'statuses', role: 'radiogroup', 'aria-label': M.statusTitle }, ...statuses), citedCount, citedList),
    el('footer', {}, button(M.saving, { id: 'saving', class: 'primary' }, () => { take(); B.save(); message(M.book); focus(() => book.querySelector('#toTable')); })));

  // ---------- 4. report ----------
  const bookTitle = el('h2', {}), kR = el('dl', {});
  const book = el('section', { class: 'look book' }, el('div', { class: 'scroller' }, el('p', { class: 'ready' }, M.book), bookTitle, kR, el('p', { class: 'note' }, M.bookText)),
    el('footer', {}, button(M.more, { id: 'more', class: 'plain' }, () => { B.touch(); take(); }), button(M.toTable, { id: 'toTable', class: 'primary' }, () => backward())));

  const panel = el('main', { id: 'panel' }, el('header', {}, el('h1', {}, M.heading), el('span', { class: 'mark' }, M.mark)), closed, tableView, paper, book);
  const hint = el('p', { id: 'hint' }), tag = [M.source, M.reference].map((m) => el('p', { class: 'tag' }, m)); document.body.append(panel, hint, ...tag);

  // any action stops the demo
  for (const n of ['pointerdown', 'wheel', 'keydown']) panel.addEventListener(n, () => B.touch(), { passive: true, capture: true });
  addEventListener('keydown', (e) => { if (e.key === 'Tab') B.touch(); });   // the page does not change under a visitor who arrives by keyboard either
  const canvas = document.getElementById('stage');
  canvas.addEventListener('pointermove', () => { B.over = true; if (B.manual) B.touch(); }); canvas.addEventListener('pointerleave', () => { B.over = false; });
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (B.D.pair >= 0) B.link(B.D.pair); else if (B.D.page === 'paper' || B.D.page === 'book') backward(); });
  function backward() { const id = B.D.id; B.goBack(); focus(() => rows[id].hidden ? statusFilter[0] : rows[id].querySelector('button')); }

  // ---------- B.D -> DOM ----------
  let oldKey = '', oldId = -1, oldOrder = '';
  function drawTable(D, T) {   // the rows slide from their old places to the new ones
    const move = oldOrder && !matchMedia('(prefers-reduced-motion: reduce)').matches && D.page === 'tableView', before = move ? rows.map((r) => r.offsetTop) : null; let n = 0;
    if ([...body.children].some((r, i) => +r.dataset.id !== T[i])) { const f = document.activeElement; T.forEach((i) => body.append(rows[i])); if (f && body.contains(f)) f.focus({ preventScroll: true }); }
    rows.forEach((r, i) => {
      const h = H(i); r.hidden = D.statusFilter !== 'all' && h !== D.statusFilter; if (!r.hidden) n++;
      if (r._h.dataset.h !== h) { r._h.dataset.h = h; r._h.textContent = M[h]; }
    });
    if (move) {
      box.scrollTop = 0;
      rows.forEach((r, i) => { const d = Math.max(-600, Math.min(600, before[i] - r.offsetTop)); if (!r.hidden && d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)' }); });
    }
    emptyNote.hidden = n > 0; total.textContent = M.total(n, rows.reduce((a, r, i) => a + (r.hidden ? 0 : citation(i)), 0));
    statusFilter.forEach((b) => { const h = b.dataset.statusFilter; b.firstChild.textContent = h === 'all' ? COUNT : rows.filter((_, i) => H(i) === h).length; });
  }
  function drawPaper(m) {
    const c = CITING[m.i]; titleText.textContent = bookTitle.textContent = m[lang]; authorsLine.textContent = `${lang === 'en' ? 'No.' : '№'} ${m.i + 1}, ${m.author}, ${m.year}`; citedCount.textContent = c.length ? M.citedBy(c.length) : M.absent;
    citedList.replaceChildren(...c.map((j) => el('li', {}, el('button', { type: 'button', 'data-pair': j, 'aria-pressed': 'false', on: { click: () => B.link(j) } },
      el('span', {}, WORKS[j][lang]), el('small', {}, `${WORKS[j].author}, ${WORKS[j].year}${WORKS[j].own ? ', ' + M.self : ''}`)))));
  }
  function draw() {
    const D = B.D, view = D.page, m = WORKS[D.id], swapped = panel.dataset.look !== view; panel.dataset.look = view;
    for (const [n, s] of [['closed', closed], ['tableView', tableView], ['paper', paper], ['book', book]]) s.hidden = n !== view;
    const T = B.orderOf(), tk = T.join() + D.statusFilter + JSON.stringify(D.standing); if (tk !== oldOrder) { drawTable(D, T); oldOrder = tk; }
    statusFilter.forEach((b) => b.setAttribute('aria-pressed', b.dataset.statusFilter === D.statusFilter));
    columns.forEach((t) => t.setAttribute('aria-sort', t.firstChild.dataset.sort === D.sort.k ? (D.sort.descending ? 'descending' : 'ascending') : 'none'));
    if (oldId !== D.id) { oldId = D.id; drawPaper(m); }
    answer.hidden = m.standing !== 'inReview'; const h = H(D.id); statuses.forEach((b) => { const o = b.dataset.standing === h; b.setAttribute('aria-checked', o); b.tabIndex = o ? 0 : -1; });
    for (const b of citedList.querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.pair === D.pair);
    if (view === 'book') {
      const Tk = constellation(D.id), y = Tk.nodes.map((j) => WORKS[j].year), a = Math.min(...y), b = Math.max(...y);
      const line = [[M.standing, M[h]], [M.citation, citation(D.id)], [M.star, Tk.nodes.length], [M.stripe, Tk.nodes.length - 1], [M.years, a === b ? a : `${a}–${b}`], [M.file, `${fileName(D.id, lang)}, ${loaded === D.id && B.manual ? M.saved : M.ready}`]];
      kR.replaceChildren(...line.flatMap(([n, q]) => [el('dt', {}, n), el('dd', {}, String(q))]));
    }
    if (swapped && view !== 'tableView') for (const a of panel.querySelectorAll('.paper .scroller, .book .scroller')) a.scrollTop = 0;
  }
  function hintText() {
    const D = B.D, m = B.q.seal;
    if (D.page === 'tableView') return D.statusFilter !== 'all' ? M.m.statusFilter : D.sort.k === 'citation' ? M.m.sorted : M.m.tableView;
    if (D.page !== 'paper') return M.m[D.page];
    if (D.pair >= 0) return M.m.pair; if (D.standing[D.id]) return m > 0 && m < .8 ? '' : M.m.sealed; return CITING[D.id].length ? M.m.paper : M.m.alone;
  }

  let oldButton = null, oldRow = -1, oldHint = null;
  function demo() {   // the button being pressed is in view, the list scrolls to the right place
    let b = null; if (!B.manual) for (const [t, q] of PRESSES) if (B.v > t - .55 && B.v < t + .18) b = q;
    const e = b ? panel.querySelector(b) : null; if (e !== oldButton) { oldButton?.classList.remove('pressed'); e?.classList.add('pressed'); oldButton = e; }
    if (B.manual) return;
    if (B.D.page === 'tableView') box.scrollTop = B.v < 4.4 ? Math.sin(clamp((B.v - 2.5) / 1.7) * Math.PI) ** 2 * 230 : 0;
    if (B.D.page === 'paper' && B.D.id === SAMPLE) { const j = citedList.querySelector(`[data-pair="${PAIR}"]`), a = paper.firstChild; a.scrollTop = clamp((B.v - 17) / .9) * (1 - clamp((B.v - 20.5) / .7)) * Math.max(0, j.offsetTop - a.clientHeight * .45); }
  }
  function update(s, Vq) {
    const k = JSON.stringify(B.D) + loaded + B.manual; if (k !== oldKey) { oldKey = k; draw(); }
    demo();
    const n = B.D.page === 'tableView' && B.manual ? B.hoveredCard ?? -1 : -1; if (n !== oldRow) { rows[oldRow]?.classList.remove('hovered'); rows[n]?.classList.add('hovered'); oldRow = n; }
    const mm = hintText(); if (mm !== oldHint) { oldHint = mm; hint.textContent = mm; hint.hidden = !mm; }
    const j = Vq.pair();
    tag.forEach((y, i) => {
      y.style.opacity = j > .85 ? 1 : 0; if (j < .02) return; const p = Vq.tag[i].clone().project(Vq.camera);
      y.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px) translateX(-50%)`;
    });
  }
  function center() {   // the area the panel leaves free (as shares 0..1)
    const r = panel.getBoundingClientRect(), W = innerWidth, h = innerHeight;
    if (r.width > W * .8) return { x: .5, y: r.top / 2 / h + .01, w: 1, h: Math.max(.2, r.top / h) };
    return { x: (r.right + W) / 2 / W, y: .5, w: (W - r.right) / W, h: 1 };
  }
  return { update, center };
}
