// Planner panel: real HTML. Only what changed is updated, the state comes from state.js
import { TEXT, writeDate } from './texts.js';
import { CITIES, TRIO, EXTRA_CITIES, HOME, LENGTH, WORK_HOURS, clock, utcLabel, workParts, nearestDay } from './timezones.js';
import { MANY } from './state.js';

export function buildInterface(H, B, lang) {
  const M = TEXT[lang], F = {}, B0 = document.body, X = document.getElementById('message');
  const el = (kind, className, parent, text, props = {}) => {
    const e = document.createElement(kind);
    if (className) e.className = className;
    if (text) e.textContent = text;
    for (const k in props) e.setAttribute(k, props[k]);
    parent?.append(e);
    return e;
  };
  // the same value is not written to the DOM again
  const write = (k, q, f) => { if (F[k] !== q) { F[k] = q; f(q); } };
  const text = (k, e, q) => write(k, q, () => {
    e.textContent = q;
  }), className = (k, e, n, q) => write(k, q, () => e.classList.toggle(n, q)), hide = (k, e, q) => write(k, q, () => {
    e.hidden = q;
  });
  document.title = M.page;
  document.getElementById('stage').setAttribute('aria-hidden', 'true');

  const head = el('header', 'head', B0); el('h1', '', head, M.nameOf);
  const u = new URL(location.href); if (lang === 'en') u.searchParams.set('lang', 'uz'); else u.searchParams.delete('lang');
  el('a', 'lang', head, M.lang, { href: u.pathname + u.search, 'aria-label': M.langHeading, hreflang: lang === 'en' ? 'uz' : 'en' });

  const P = el('main', 'panel', B0, '', { 'aria-label': M.panel });
  // date and adding a city
  const over = el('div', 'over', P), day = el('input', 'day', over, '', { type: 'date', 'aria-label': M.day, required: '' }), citySelect = el('select', 'more', over, '', { 'aria-label': M.addHeading });
  el('option', '', citySelect, M.add, { value: '' }); for (const id of EXTRA_CITIES) el('option', '', citySelect, CITIES[id][lang], { value: id });
  // large time and summary
  const chosen = el('div', 'choice', P), grid = el('strong', 'large', chosen), side = el('div', 'side', chosen), note = el('span', 'note', side, M.time), summaryLine = el('span', 'summary', side);
  // cities
  const list = el('ul', 'list', P), Q = {};
  const row = (id) => {
    const li = el('li', 'row', list), heading = CITIES[id][lang], detail = TRIO.includes(id), q = { li };
    if (detail) {
      q.add = el('button', 'add', li, M.row[id], { type: 'button' });
      q.add.onclick = () => {
        if (id === HOME) H.markHome();
        else H.add(id);
        requestAnimationFrame(() => requestAnimationFrame(() => (q.take || primary).focus({ preventScroll: true })));
      };
    }
    const t = q.t = el('div', 'details', li), a = el('div', 'line', t);
    q.nameOf = el('b', '', a, heading);
    q.gap = el('span', 'gap', a);
    q.case = el('span', 'case', a);
    q.time = el('time', '', a);
    const y = q.path = el('div', 'path', t);
    q.work = [0, 1].map(() => el('i', 'work', y));
    q.sharedBar = el('i', 'sharedBar', y);
    q.detail = el('i', 'detail', y);
    if (id !== HOME) {
      q.take = el('button', 'take', li, '', { type: 'button', 'aria-label': M.remove(heading) });
      el('span', '', q.take, '×', { 'aria-hidden': 'true' });
      q.take.onclick = () => {
        H.take(id);
        requestAnimationFrame(() => requestAnimationFrame(() => (q.add || citySelect).focus({ preventScroll: true })));
      };
    }
    return (Q[id] = q);
  };
  for (const id of TRIO) row(id);
  // slider and time axis
  const drag = el('div', 'slider', P), r = el('input', '', drag, '', { type: 'range', min: 0, max: 1440, step: 30, 'aria-label': M.slider }), white = el('div', 'white', drag, '', { 'aria-hidden': 'true' });
  for (const h of [0, 6, 12, 18, 24]) {
    const e = el('span', '', white, String(h).padStart(2, '0'));
    e.style.left = `${h / 24 * 100}%`;
  }
  const sharedBar = el('p', 'shared', P), sharedBarB = el('b', '', sharedBar), sharedBarI = el('span', '', sharedBar);
  const primary = el('button', 'primary', P, '', { type: 'button' }), es = el('p', 'file', P);
  const hintLine = el('p', 'hint', B0), work = el('button', 'cue', B0, '', { type: 'button', tabindex: '-1', 'aria-hidden': 'true' });
  const label = {};
  for (const id of [...TRIO, ...EXTRA_CITIES]) {
    const e = el('div', 'label', B0, '', { 'aria-hidden': 'true' });
    label[id] = { e, n: el('span', '', e, CITIES[id][lang]), t: el('b', '', e) };
  }

  // ---------- actions ----------
  let workId = null, state = {};
  const say = (m) => { X.textContent = ''; setTimeout(() => { X.textContent = m; }, 40); };
  const I = { say: () => { if (H.file) say(M.loaded(H.file.nameOf)); } };
  day.onchange = () => { if (!H.day(day.value)) day.value = H.meetingDate; };
  citySelect.onchange = () => { 
    const id = citySelect.value;
    citySelect.value = '';
    if (!id) return;
    H.add(id);
    // in a short list the new row must not stay hidden below
    requestAnimationFrame(() => requestAnimationFrame(() => Q[id]?.li.scrollIntoView({ block: 'nearest' })));
  };
  r.oninput = () => { H.time(Math.min(1410, +r.value)); if (+r.value > 1410) r.value = 1410; };
  work.onclick = () => { if (workId === HOME) H.markHome(); else if (workId) H.add(workId); };
  primary.onclick = () => {
    const s = state.st;
    if (!s.mark) H.markHome();
    else if (!s.isOpen) H.open();
    else if (!s.approval) H.confirm();
    else if (!s.saved) {
      H.save();
      I.say();
    } else H.again();
  };
  addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|SELECT)$/.test(document.activeElement?.tagName)) return;
    if (!H.s.mark) return;
    e.preventDefault(); H.time(H.s.minutes + (e.key === 'ArrowRight' ? 30 : -30));
  });

  // ---------- every frame ----------
  const slots = {}, placeBar = (e, a, b) => { e.style.left = `${a / 14.4}%`; e.style.width = `${(b - a) / 14.4}%`; };
  const reasonFor = (q) => (q.fit ? M.fit : q.dayOff ? M.dayOff : q.minutes < WORK_HOURS[0] ? M.early : q.minutes >= WORK_HOURS[1] ? M.late : M.tooShort);
  I.slotOf = (id) => {   // slot of a small ring: it does not change while the city is there
    if (slots[id] !== undefined) return slots[id];
    const taken = Object.values(slots); slots[id] = [0, 1, 2].find((k) => !taken.includes(k)) ?? 0; return slots[id];
  };
  I.meetingDate = (s) => writeDate(s, lang);
  I.freeArea = (W, Hh) => {
    const p = P.getBoundingClientRect();
    return W / Hh < .8 ? [0, 50, W, p.top - 34] : Hh <= 520 ? [0, 34, p.left, Hh - 30] : [0, 46, p.left, Hh - 56];
  };
  const near = (st) => {
    const k = H.meetingDate + st.city.join();
    if (yq.k !== k) { const s = nearestDay(H.meetingDate, st.city); yq = { k, s: s && writeDate(s, lang) }; }
    return yq.s;
  };
  let yq = {};
  I.update = (v, st, { ek, work: is, rowsNow, live }) => {
    state = { st };
    const hs = H.tally(), t = clock(st.minutes), k = rowsNow.filter((q) => q.fit).length, n = rowsNow.length, allFit = n > 0 && k === n;
    for (const id of Object.keys(slots)) if (!st.city.includes(id) && !(ek[id]?.k > 0)) delete slots[id];
    write('meetingDate', H.meetingDate, () => { day.value = H.meetingDate; });
    text('grid', grid, st.mark ? t : '––:––'); text('note', note, st.mark ? M.time : M.absent);
    text('summaryLine', summaryLine, !st.mark ? '' : allFit ? M.all(n) : k ? M.partly(n, k) : M.none);
    write('summaryLineS', !st.mark ? '' : allFit ? 'yes' : 'absent', (q) => { summaryLine.className = 'summary ' + q; });
    for (const id of st.city) if (!Q[id]) row(id);
    const o0 = hs.interval;
    for (const id in Q) {
      const q = Q[id], present = st.city.includes(id), x = rowsNow.find((y) => y.id === id);
      hide('li' + id, q.li, !present && !q.add);
      hide('t' + id, q.t, !present);
      if (q.add) hide('q' + id, q.add, present);
      if (q.take) hide('o' + id, q.take, !present);
      if (!present || !x) continue;
      text('f' + id, q.gap, utcLabel(x.shift)); text('v' + id, q.time, clock(x.minutes));
      text('h' + id, q.case, reasonFor(x) + (x.day ? ` · ${x.day > 0 ? M.nextDay : M.dayBefore}` : '')); className('m' + id, q.li, 'fit', x.fit);
      write('i' + id, H.meetingDate, () => {
        const l = workParts(H.meetingDate, id);
        q.work.forEach((e, i) => {
          e.hidden = !l[i];
          if (l[i]) placeBar(e, ...l[i]);
        });
      });
      write('u' + id, st.minutes, () => placeBar(q.detail, st.minutes, Math.min(1440, st.minutes + LENGTH)));
      write('w' + id, st.isOpen && o0.length ? o0.map((o) => o.join()).join('/') : '', (z) => {
        q.sharedBar.classList.toggle('open', !!z);
        if (z) placeBar(q.sharedBar, o0[0][0], o0[0][1] + LENGTH);
      });
    }
    write('r', st.minutes, () => {
      r.value = st.minutes;
      r.setAttribute('aria-valuetext', `${t}, ${M.time}`);
    });
    write('rd', !st.mark, (q) => {
      r.disabled = q;
    });
    write('citySelect', st.city.join() + st.mark, () => {
      const tl = st.city.length >= MANY;
      citySelect.disabled = tl;
      citySelect.options[0].textContent = tl ? M.filled : M.add;
      for (const e of citySelect.options) if (e.value) e.hidden = e.disabled = st.city.includes(e.value);
    });
    // text about the shared time: the work hours and the possible start times are given separately
    const present = o0.length > 0;
    className('sharedOpen', sharedBar, 'open', st.isOpen); className('noShared', sharedBar, 'absent', st.isOpen && !present);
    text('ub', sharedBarB, !st.isOpen ? '' : present ? M.shared(clock(o0[0][0]), clock(o0[0][1] + LENGTH)) : M.sharedNone);
    text('ui', sharedBarI, !st.isOpen ? M.rule : present ? M.start(clock(o0[0][0]), clock(o0[0][1])) : hs.weekend ? M.dayOffHint : M.noneHint(near(st)));
    const qa = !st.mark ? 'mark' : !st.isOpen ? 'isOpen' : !st.approval ? (allFit ? 'approval' : 'mismatch') : !st.saved ? 'save' : 'fresh', at = M.button[qa];
    text('as', primary, typeof at === 'function' ? at(t) : at);
    write('mainStep', qa, (q) => {
      primary.dataset.q = q;
    });
    text('es', es, live && st.saved && H.file ? M.loaded(H.file.nameOf) : M.reminder);
    // hint: what can be done now
    const advised = hs.head.includes(720) ? 720 : hs.head[hs.head.length >> 1], kt = B.waiting, m = M.hint;
    text('hintLine', hintLine, kt === 'time' ? (advised === undefined ? m.timeNone : m.time(clock(advised))) : kt === 'approval' ? (allFit ? m.approval(t) : advised === undefined ? m.mismatch(t) : m.mismatch(t, clock(advised))) : kt ? m[kt] : v > 30.2 && v < 33 && !st.saved ? m.save : !st.mark ? m.film : st.isOpen && !st.approval && !present ? m.timeNone : m.move);
    // cue on the globe
    hide('work', work, !is);
    workId = is?.id;
    if (is) {
      text('cueText', work, M.cue[is.id]);
      work.style.transform = `translate(${is.x.toFixed(1)}px,${is.y.toFixed(1)}px) translate(-50%,-50%)`;
    }
    // labels under the rings
    const W = innerWidth, [, y0, x1, y1] = I.freeArea(W, innerHeight), put = [];
    for (const id in label) {
      const e = ek[id], y = label[id], x = rowsNow.find((z) => z.id === id);
      let view = !!(e?.k > .02 && x && e.x > 30 && e.x < x1 - 30 && e.y > y0 && e.y < y1 + 44), en = 0;
      let ey = e?.y;
      if (view && is && Math.abs(is.x - e.x) < 122 && ey < is.y + 28 && ey > is.y - 54) ey = is.y + 28;   // moves below the cue button
      if (view) {
        en = 58 + CITIES[id][lang].length * 7 + (x.day ? 20 : 0);
        ey = Math.min(ey, y1 - 28);
        for (const [a, b, w] of put) if (Math.abs(a - e.x) < (w + en) / 2 && Math.abs(b - ey) < 27) ey = b + 28;
        if (ey > y1 - 27) view = false;
        else put.push([e.x, ey, en]);
      }
      hide('y' + id, y.e, !view); if (!view) continue;
      text('yt' + id, y.t, clock(x.minutes) + (x.day ? (x.day > 0 ? ' +1' : ' −1') : '')); className('ym' + id, y.e, 'fit', x.fit);
      y.e.style.opacity = e.k.toFixed(2);
      y.e.style.transform = `translate(${Math.min(x1 - 62, Math.max(62, e.x)).toFixed(1)}px,${ey.toFixed(1)}px) translate(-50%,0)`;
    }
    write('say', B.manual && st.mark ? `${st.minutes}|${st.city.join()}|${H.meetingDate}|${st.isOpen}` : '', (q) => {
      if (q) say(M.say(`${t} ${M.time}`, summaryLine.textContent));
    });
  };
  return I;
}
