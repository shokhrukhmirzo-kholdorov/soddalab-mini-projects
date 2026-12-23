// Notification centre: a real HTML panel. It reads the state and passes actions to H
import { MESSAGE, fitsFilter } from './state.js';
import { texts } from './text.js';
import { T, TOTAL } from './timeline.js';

const el = (tag, attrs = {}, ...child) => {
  const e = document.createElement(tag);
  for (const k in attrs) if (attrs[k] !== null) e.setAttribute(k, attrs[k]);
  e.append(...child);
  return e;
};
const svg = (path, o = 18, className = '') => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (
    const [k, v] of [['viewBox', '0 0 24 24'], ['width', o], ['height', o], ['aria-hidden', 'true'], ['class', className]]
  ) s.setAttribute(k, v);
  s.innerHTML = path; return s;
};
const IK = {
  brand: '<ellipse cx="12" cy="12.4" rx="10.4" ry="4.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2v20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8.4 10.6h7.2l-1.4 4H9.8z" fill="currentColor"/>',
  alert: '<path d="M12 2.6 22.6 21H1.4z" fill="#ff5d62"/><path d="M12 9v5.6" stroke="#1a0607" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.7" r="1.35" fill="#1a0607"/>',
  routine: '<circle cx="12" cy="12" r="8.6" fill="none" stroke="#63dccd" stroke-width="2.6"/><circle cx="12" cy="12" r="3" fill="#63dccd"/>',
  ha: '<path d="M4.5 12.6l5 5L19.8 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M14.5 5 7.5 12l7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
};
const markS = (m, o = 20) => svg(MESSAGE[m].important ? IK.alert : IK.routine, o, 'kind');
const setProp = (e, k, v) => { if (e[k] !== v) e[k] = v; };
const setAttr = (e, k, v) => { if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v); };
const ALL = [0, 1, 2], FN = ['all', 'urgent', 'routine'];

export function buildInterface(H, lang) {
  const M = texts(lang), en = lang === 'en', finger = matchMedia('(pointer: coarse)').matches ? 1 : 0;
  document.title = M.heading;
  const url = new URL(location.href); if (en) url.searchParams.set('lang', 'uz'); else url.searchParams.delete('lang');
  const head = el('header', { class: 'head' },
    el('p', { class: 'brand' }, svg(IK.brand, 28), el('b', {}, M.station), el('span', {}, M.kind)),
    el(
      'a', { class: 'lang', href: url.pathname + url.search, lang: en ? 'uz' : 'en', 'aria-label': M.langName }, M.toLang
    ));

  // counter, watch switch and tabs
  const count = el('b', { class: 'amount' }),
    watching = el(
      'button', { type: 'button', class: 'toggle', role: 'switch', 'aria-checked': 'false' },
        el('span', {}, M.tracking), el('i', { 'aria-hidden': 'true' })
    );
  const top = el('div', { class: 'top' }, el('p', { class: 'tally' }, count, el('span', {}, M.unread)), watching);
  const tX = el('button', { type: 'button', role: 'tab', id: 'tab-message', 'aria-controls': 'section-message' }, M.messages),
    archiveBadge = el('span', { class: 'archiveCount' });
  const tA = el(
    'button', { type: 'button', role: 'tab', id: 'tab-archive', 'aria-controls': 'section-archive' }, M.archive, archiveBadge
  );
  const tabs = el('div', { class: 'tabs', role: 'tablist', 'aria-label': M.sections }, tX, tA);

  // list
  const fs = FN.map(() => el('span', { class: 'filterCount' }));
  const fb = FN.map(
    (n, i) => el(
      'button', { type: 'button', 'data-f': n, 'aria-pressed': 'false' },
        ...(i ? [svg(i === 1 ? IK.alert : IK.routine, 15)] : []), el('span', {}, M.filterBy[n]), fs[i]
    )
  );
  const filterBy = el('div', { class: 'filterBy', role: 'group', 'aria-label': M.filters }, ...fb);
  const row = MESSAGE.map((x, m) => {
    const ch = el('input', { type: 'checkbox', 'aria-label': M.selectAria(M.title[m]) }),
      readNote = el('span', { class: 'readNote' }), issue = el('span', { class: 'issue' });
    const title = el(
      'button', { type: 'button', class: 'open' }, markS(m, 22), el('span', { class: 'title' }, M.title[m]),
        el('time', {}, x.time),
      el('span', { class: 'small' }, el('span', { class: 'priority' }, M.important[+x.important]), readNote, issue));
    const li = el(
      'li', { 'data-m': m, class: x.important ? 'alert' : 'ordinary' },
        el('label', { class: 'tick' }, ch, el('i', { 'aria-hidden': 'true' }, svg(IK.ha, 15))), title
    );
    return { li, ch, title, readNote, issue };
  });
  const list = el('ul', { class: 'list' }, ...row.map((q) => q.li)), emptyNote = el('p', { class: 'emptyNote' });
  const bX = el(
    'div', { class: 'activePane', id: 'section-message', role: 'tabpanel', 'aria-labelledby': 'tab-message' }, filterBy, list, emptyNote
  );

  // read mark and problem in two separate rows
  const stateBlock = () => {
    const xq = el('b', { class: 'ok' }), mq = el('b', {}), btn = el('button', { type: 'button', class: 'resolved' }),
      trail = el('p', { class: 'stateNote' });
    const xr = el('div', { class: 'hq' }, el('span', {}, M.message), xq),
      mr = el('div', { class: 'hq' }, el('span', {}, M.problem), mq, btn);
    btn.addEventListener('click', () => { const b = !H.s.resolved; H.resolved(b); say(b ? M.say.resolved : M.say.openedNow); });
    return { box: el('div', { class: 'states' }, xr, mr, trail), xq, mq, btn, trail, xr };
  };
  const detailBack = el('button', { type: 'button', class: 'back', 'aria-label': M.backToList }, svg(IK.back, 20)),
    detailBadge = el('span', { class: 'detailBadge' }), detailTitle = el('h2', {}), detailText = el('p', { class: 'detailText' }), dl = el('dl', {}),
    dH = stateBlock();
  const bD = el(
    'section', { class: 'activePane details', 'aria-label': M.message },
      el('div', { class: 'detailTop' }, detailBack, el('div', {}, detailBadge, detailTitle)), detailText, dl, dH.box
  );

  // archive
  const aQ = MESSAGE.map(
    (x, m) => el(
      'li', {}, markS(m, 18), el('span', {}, M.title[m]), el('time', {}, x.time),
        el('span', { class: 'ok' }, svg(IK.ha, 13), M.statuses.read)
    )
  );
  const aR = el('ul', { class: 'archived' }, ...aQ), aH = stateBlock(), a0 = el('p', { class: 'emptyNote' }, M.emptyText.archiveEmpty);
  aH.xr.remove();
  const entry = el(
    'section', { class: 'entry', 'aria-label': M.entry }, el('h3', {}, M.entry),
      el('ol', {}, ...M.entries.map(([a, b]) => el('li', {}, el('time', {}, a), el('span', {}, b)))), aH.box
  );
  const bA = el(
    'div', { class: 'activePane', id: 'section-archive', role: 'tabpanel', 'aria-labelledby': 'tab-archive' }, a0, aR, entry
  );

  const mainAction = el('button', { type: 'button', class: 'mainAction' });
  const panel = el(
    'aside', { class: 'center', 'aria-label': M.center }, top, tabs, bX, bD, bA, mainAction,
      el('p', { class: 'sample' }, M.sample)
  );
  const tag = MESSAGE.map(
    (x, m) => el(
      'span', { class: 'tag ' + (x.important ? 'alert' : 'ordinary'), 'aria-hidden': 'true' }, markS(m, 14),
        el('span', {}, M.important[+x.important])
    )
  );
  const hintLine = el('p', { class: 'hint' }), message = document.getElementById('message');
  document.body.append(head, ...tag, hintLine, panel);
  const blade = document.getElementById('loading'); if (blade) document.body.append(blade);

  // ---------- actions ----------
  let action = null; function say(m) { if (message) message.textContent = m; }
  const backward = () => { H.list(); mainAction.focus({ preventScroll: true }); };
  watching.addEventListener('click', () => H.watch(!H.s.watching));
  tX.addEventListener('click', () => H.activePane('message'));
  tA.addEventListener('click', () => H.activePane('archive'));
  tabs.addEventListener(
    'keydown',
      (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const y = document.activeElement === tX ? tA : tX;
        y.focus();
        y.click();
        e.preventDefault();
      }
  );
  fb.forEach((b) => b.addEventListener('click', () => H.filterBy(b.dataset.f)));
  row.forEach(
    (q, m) => {
      q.ch.addEventListener('change', () => H.markOne(m, q.ch.checked)); q.title.addEventListener('click', () => H.dock(m));
    }
  );
  detailBack.addEventListener('click', backward); mainAction.addEventListener('click', () => action?.());
  addEventListener(
    'keydown', (e) => { if (e.key === 'Escape' && H.s.shownDetail !== null) { e.preventDefault(); backward(); } }
  );

  const drawState = (b, m, s) => {
    const mu = MESSAGE[m].problem; setProp(b.xq, 'textContent', M.statuses.read);
    setProp(b.mq, 'textContent', !mu ? M.noneState : s.resolved ? M.resolvedState : M.openState);
    setProp(b.mq, 'className', !mu ? 'isNone' : s.resolved ? 'ok' : 'isOpen');
    setProp(b.btn, 'hidden', !mu);
    setProp(b.trail, 'hidden', !mu);
    if (mu) {
      setProp(b.btn, 'textContent', s.resolved ? M.openAgain : M.resolvedButton);
      setAttr(b.btn, 'aria-label', s.resolved ? M.againOpenAria : M.resolvedButtonAria);
      setProp(b.trail, 'textContent', M.resolvedNote[+s.resolved]);
    }
  };
  // main button: the one thing to do now [text, action, hint key]
  function primary(v, s, come, within) {
    const A = M.mainAction, marked = ALL.filter((m) => s.mark[m] && come[m]),
      unread = ALL.filter((m) => come[m] && !s.isRead[m] && !s.archived[m]), ready = ALL.filter((m) => s.isRead[m] && !s.archived[m] && come[m]);
    if (!s.watching) return [A.turnOn, () => H.watch(true), 'turnOn'];
    if (!come.some(Boolean)) return [A.wait, null, 'wait'];
    if (s.shownDetail !== null && s.activePane === 'message') return [M.backToList, backward, 'markRead'];
    if (marked.length) return [A.markRead(marked.length), () => H.markRead(marked), 'confirmRead'];
    if (s.chosen !== null && v > T.separate - .1 && v < T.openedNow + .1) {
      if (v < T.open - .05 || !within) return [A.docking, null, 'docking'];
      return v > T.open + .15 ? [A.isOpening, null, 'docking'] : [A.open, () => H.dock(s.chosen), 'open'];
    }
    if (unread.length) {
      if (!come.every(Boolean)) return [A.wait, null, 'wait'];
      return unread.includes(0) ? [A.dock, () => H.dock(0), 'dock'] : [
        A.markOne(unread.length), () => { H.activePane('message'); unread.forEach((m) => H.markOne(m, true)); }, 'markOne'
      ];
    }
    if (ready.length) return [A.archive(ready.length), () => H.archiveRead(), 'archive'];
    return [A.head, () => H.restart(), s.resolved ? 'historyResolved' : 'history'];
  }
  function drawRow(q, m, v, s, come) {
    const b = come[m] && !s.archived[m] && fitsFilter(s.filterBy, m), o = s.isRead[m], mu = MESSAGE[m].problem && o;
    setProp(q.li, 'hidden', !b);
    if (!b) return 0;
    q.li.classList.toggle('isRead', o); q.li.classList.toggle('active', s.chosen === m && v > T.separate && v < T.close);
    setProp(q.ch, 'checked', s.mark[m] && !o);
    setProp(q.ch, 'disabled', o);
    setProp(q.readNote, 'textContent', o ? M.statuses.read : M.statuses.notRead);
    setProp(q.issue, 'hidden', !mu);
    if (mu) { setProp(q.issue, 'textContent', s.resolved ? M.statuses.resolved : M.statuses.opened); q.issue.classList.toggle('fixed', s.resolved); }
    setAttr(
      q.title, 'aria-label',
        M.rowAria(M.title[m], M.important[+MESSAGE[m].important], q.readNote.textContent + (mu ? ', ' + q.issue.textContent : ''))
    );
    return 1;
  }
  function drawDetails(m) {
    detailBadge.replaceChildren(markS(m, 16), M.important[+MESSAGE[m].important]);
    detailBadge.className = 'detailBadge ' + (MESSAGE[m].important ? 'alert' : 'ordinary');
    detailTitle.textContent = M.title[m];
    detailText.textContent = M.note[m];
    dl.replaceChildren(
      ...M.details[m].map(([a, b, k]) => el('div', { class: k ? 'large' : null }, el('dt', {}, a), el('dd', {}, b)))
    );
  }

  let countE = -1, detE = null, pathE = '';
  return {
    panel, head, hintLine,
    update(v, s, { within, isDragging, labelSpots, live }) {
      const come = ALL.map((m) => H.arrived(v, m)), n = H.quantity(v, s), archivedN = s.archived.filter(Boolean).length;
      if (n !== countE) {
        if (live && n > countE && countE >= 0) say(M.say.came(n));
        countE = n;
        count.textContent = n;
        count.classList.remove('bounce');
        if (live) { void count.offsetWidth; count.classList.add('bounce'); } count.classList.toggle('zero', n === 0);
      }
      const ar = s.activePane === 'archive', det = !ar && s.shownDetail !== null;
      setAttr(watching, 'aria-checked', s.watching);
      setAttr(tX, 'aria-selected', !ar);
      setAttr(tA, 'aria-selected', ar);
      tX.tabIndex = ar ? -1 : 0;
      tA.tabIndex = ar ? 0 : -1;
      setProp(archiveBadge, 'textContent', archivedN ? String(archivedN) : '');
      setProp(bX, 'hidden', det || ar);
      setProp(bD, 'hidden', !det);
      setProp(bA, 'hidden', !ar);
      FN.forEach(
        (f, i) => {
          setAttr(fb[i], 'aria-pressed', s.filterBy === f);
          setProp(fs[i], 'textContent', String(ALL.filter((m) => come[m] && !s.archived[m] && fitsFilter(f, m)).length));
        }
      );
      const view = row.reduce((a, q, m) => a + drawRow(q, m, v, s, come), 0);
      setProp(list, 'hidden', !view);
      setProp(emptyNote, 'hidden', view > 0);
      if (!view) setProp(
        emptyNote, 'textContent',
          !s.watching ? M.emptyText.opened : archivedN === 3 ? M.emptyText.inArchive : !come.some(Boolean) ? M.emptyText.wait : M.emptyText.inFilter
      );
      if (det) { if (detE !== s.shownDetail) { detE = s.shownDetail; drawDetails(detE); } drawState(dH, detE, s); }
      if (ar) {
        aQ.forEach((li, m) => setProp(li, 'hidden', !s.archived[m]));
        setProp(a0, 'hidden', archivedN > 0);
        setProp(aR, 'hidden', !archivedN);
        setProp(entry, 'hidden', !s.archived[0]);
        drawState(aH, 0, s);
      }
      const [text, f, yo] = primary(v, s, come, within);
      action = f;
      setProp(mainAction, 'textContent', text);
      setAttr(mainAction, 'aria-disabled', !f);
      mainAction.classList.toggle('quiet', ['markRead', 'history', 'historyResolved'].includes(yo));
      mainAction.classList.toggle('pressed', !H.byHand && Object.values(T).some((t) => v > t - .28 && v < t));
      tag.forEach((e, i) => {
        const y = labelSpots[i], k = y ? Math.round(y.k * 20) / 20 : 0;
        if (e._k !== k) { e._k = k; e.style.opacity = k; e.style.visibility = k ? 'visible' : 'hidden'; }
        if (k) e.style.transform = `translate(${y.x.toFixed(1)}px,${y.y.toFixed(1)}px) translate(-50%,0)`;
      });
      const yk = isDragging ? 'drop' : v > TOTAL - 2.4 && archivedN ? (s.resolved ? 'historyResolved' : 'history') : yo;
      let ym = M.path[yk === 'dock' && s.filterBy === 'routine' ? 'dockRoutine' : yk];
      if (Array.isArray(ym)) ym = ym[finger];
      if (ym !== pathE) { pathE = ym; hintLine.textContent = ym; }
    },
  };
}
