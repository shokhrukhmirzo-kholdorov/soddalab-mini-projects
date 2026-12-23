// Booking panel: equipment, day, hour, confirmation and pass. It only reads the state and hands actions to state.js.
import { ease } from '../shared/utils.js';
import { COUNT, CLOCK0 } from './measures.js';
import { EQUIPMENT, DAY, DATE0, MONTH, YEAR, clockText, interval } from './data.js';
import { M } from './text.js';

export function ui(H, lang) {
  const en = lang === 'en' ? 1 : 0, m = (k, ...a) => { const x = (M[k] ?? M.m[k])[en]; return a.length ? x(...a) : x; }, mm = (k) => M.m[k][en];
  const make = (kind, props = {}, ...child) => { const e = document.createElement(kind); for (const k in props) { if (k === 'text') e.textContent = props[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]); else e.setAttribute(k, props[k]); } e.append(...child); return e; };
  document.title = m('title'); if (en) setTimeout(() => { document.title = m('title'); }, 1500);
  let editing = null, signatureE = '';

  const which = (e) => { const i = [...e.parentNode.children].indexOf(e), n = e.parentNode.children.length; return { i, n, e }; };
  // moving with the arrow keys
  const arrowKeys = (column) => (ev) => {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: column(), ArrowUp: -column() }[ev.key]; if (!d) return;
    const b = ev.target.closest('button'); if (!b) return; const { i, n } = which(b), y = b.parentNode.children[(i + d + n) % n]; ev.preventDefault(); y.focus();
  };
  const equipment = EQUIPMENT.map((j, i) => make('button', { type: 'button', role: 'radio', class: 'equipment', style: `--color:${j.css}`, onclick: () => { editing = null; H.equipment(i); } },
    make('i', { 'aria-hidden': 'true' }), make('span', {}, make('b', { text: j.title[en] }), make('small', { text: j.work[en] })), make('em', { text: m('room', j.room) })));
  const day = DAY.map((k, i) => { const s = make('small'); const b = make('button', { type: 'button', role: 'radio', class: 'day', onclick: () => { editing = null; H.day(i); } }, make('span', { text: k[2 + en] }), make('b', { text: DATE0 + i }), s); b.little = s; return b; });
  const clock = Array.from({ length: COUNT }, (_, k) => make('button', { type: 'button', role: 'radio', class: 'clock', text: clockText(k), onclick: () => { if (H.clock(k)) editing = null; } }));
  const group = (title, className, buttons, column) => make('div', { role: 'radiogroup', 'aria-label': title, class: className, onkeydown: arrowKeys(column) }, ...buttons);
  const section = (id, title, ...b) => make('section', { id, 'data-part': id }, make('h2', { text: title }), ...b);
  const mark = (s, t) => make('span', { class: s, text: t });

  const path = ['equipment', 'day', 'clock'].map((n) => make('button', { type: 'button', class: 'path', onclick: () => { H.touch(); editing = editing === n ? null : n; } }, make('small', { text: m(n) }), make('b')));
  const stateB = make('b'), stateS = make('p'), primary = make('button', { type: 'button', id: 'primary' }), other = make('button', { type: 'button', class: 'secondary', text: m('other'), onclick: () => { H.touch(); editing = 'clock'; } });
  const summary = make('section', { id: 'summary' }, make('div', { class: 'statusBox', role: 'status', 'aria-live': 'polite' }, stateB, stateS), make('div', { class: 'buttons' }, primary, other));
  const panel = make('main', { id: 'panel' },
    make('header', {}, make('div', {}, make('small', { text: m('faculty') }), make('h1', { text: m('heading') })), make('span', { class: 'sample', text: m('sample') })),
    make('nav', { 'aria-label': m('stepsLabel') }, ...path),
    make('div', { id: 'sections' },
      section('equipment', m('equipment'), group(m('equipment'), 'equipmentList', equipment, () => 1)), section('day', m('day'), group(m('day'), 'days', day, () => 1)),
      section('clock', m('clock'), group(m('clock'), 'clocks', clock, () => 4), make('div', { class: 'marks', 'aria-hidden': 'true' }, mark('b1', m('hFree')), mark('b2', m('hBusy')), mark('b3', m('hMine')))), summary),
    make('p', { class: 'note', text: m('note') }));

  const T = { room: make('strong'), time: make('b'), day: make('span'), equipment: make('span'), number: make('span') };
  const pass = make('aside', { id: 'pass', 'aria-label': m('pass') }, make('div', { class: 'high' }, make('small', { text: m('pass') }), T.room, T.equipment), make('div', { class: 'lower' }, T.time, T.day, T.number),
    make('div', { class: 'buttons' }, make('button', { type: 'button', id: 'save', text: m('save'), onclick: () => download() }), make('button', { type: 'button', id: 'fresh', class: 'secondary', text: m('fresh'), onclick: () => { editing = null; H.fresh(); } })));
  const hint = make('p', { id: 'hint' });
  document.body.append(panel, pass); document.body.append(hint);

  const date = (d) => `${DAY[d][en]}, ${m('date', DATE0 + d, MONTH[en])}`, two = (n) => String(n).padStart(2, '0');
  const number = (t) => `${EQUIPMENT[t.j].room}-${two(1)}${two(DATE0 + t.day)}-${two(CLOCK0 + t.h)}`;
  function download() {
    const t = H.choice; if (t.h === null || t.day === null) return; H.touch();
    const s = (h) => `${YEAR}01${two(DATE0 + t.day)}T${two(CLOCK0 + h)}0000`, j = EQUIPMENT[t.j];
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//lab-sample//16//EN', 'BEGIN:VEVENT', `UID:${number(t)}@lab-sample`, `DTSTAMP:${YEAR}0101T000000Z`, `DTSTART:${s(t.h)}`, `DTEND:${s(t.h + 1)}`, `SUMMARY:${j.title[en]}`, `LOCATION:${m('room', j.room)}`, `DESCRIPTION:${m('sample')}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    const u = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })), a = make('a', { href: u, download: `lab-pass-${number(t)}.ics` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  }

  const action = { work: null }; primary.addEventListener('click', () => { if (primary.getAttribute('aria-disabled') !== 'true') { editing = null; action.work?.(); } });
  const put = (e, k, x) => { if (e.getAttribute(k) !== x) e.setAttribute(k, x); }, write = (e, x) => { if (e.textContent !== x) e.textContent = x; };

  function draw(v, t, press) {
    const rj = H.plan, drag = H.drag?.kind === 'dial' ? H.drag.day : -1, closed = v > 34.8 && !rj; if (rj) t = { ...t, ...rj, red: -1, clash: false, settled: false }; if (closed) t = { ...t, j: null, day: null, h: null, red: -1, clash: false, settled: false };
    const clashShown = t.clash && v > 16, isTaken = clashShown && t.h === t.red, tk = H.offer(), jj = t.j ?? 0, b = t.day === null ? null : H.busy(jj, t.day);
    equipment.forEach((e, i) => { put(e, 'aria-checked', String(t.j === i)); e.classList.toggle('press', press === 'equipment' && i === 0); });
    day.forEach((e, i) => { const n = H.countFree(jj, i); write(e.little, m('freeHours', n)); put(e, 'aria-checked', String(t.day === i)); put(e, 'aria-label', `${date(i)}, ${m('freeHours', n)}`); e.classList.toggle('press', press === 'day' && i === 2); e.classList.toggle('target', i === drag); });
    clock.forEach((e, k) => {
      const qz = t.red === k && clashShown, mine = t.h === k && !isTaken, bd = b && b[k] && !qz && t.red !== k, kind = !b ? 'absent' : qz ? 'red' : mine ? 'mine' : bd ? 'busy' : isTaken && k === tk ? 'offer' : 'head';
      put(e, 'data-kind', kind); put(e, 'aria-checked', String(mine)); if (!b || closed) put(e, 'disabled', ''); else e.removeAttribute('disabled');
      put(e, 'aria-label', `${interval(k)}, ${m({ red: 'hTaken', mine: 'hMine', busy: 'hBusy' }[kind] || 'hFree')}`); e.classList.toggle('press', (press === 'clock' && k === 3) || (press === 'next' && k === 4));
    });
    [t.j === null ? '–' : EQUIPMENT[t.j].title[en], t.day === null ? '–' : `${DAY[t.day][2 + en]} ${DATE0 + t.day}`, t.h === null ? '–' : isTaken ? '–' : clockText(t.h)].forEach((x, i) => write(path[i].lastChild, x));
    // summary and main button
    let X = '', S = '', title = m('confirm'), work = null, kind = '';
    const place = t.j === null || t.day === null ? '' : `${EQUIPMENT[t.j].title[en]}, ${m('room', EQUIPMENT[t.j].room)}. ${date(t.day)}`;
    if (t.h === null) { X = m(t.j === null ? 'selectEquipment' : t.day === null ? 'selectDay' : 'selectHour'); S = place || (t.j === null ? '' : m('room', EQUIPMENT[t.j].room)); }
    else if (!t.settled) { X = interval(t.h); S = place; work = H.confirm; if (rj) { title = m('returning'); work = null; } else if (H.waiting) { title = m('waitingTime'); work = null; } }
    else if (t.clash && !clashShown) { X = interval(t.h); S = place; title = m('waitingTime'); }
    else if (isTaken) { X = m('red', interval(t.red)); S = m('red2', interval(tk)); title = m('switchTo', interval(tk)); work = H.next; kind = 'red'; }
    else if (v < 25) { X = interval(t.h); S = place; title = m('placing'); }
    else { X = m('yours', interval(t.h)); S = place; kind = 'mine'; title = v < 27.4 ? m('placing') : v < 28.05 ? m('taking') : v < 31.4 ? m('writing') : m('readyT'); work = v >= 27.4 && v < 28.05 ? H.pass : null; }
    let warning = ''; if (H.message) { const k = H.message.k; if (!isTaken) kind = 'warning'; if (H.message.kind === 'busy') S = m('busyX', interval(k), H.recommendation >= 0 ? interval(H.recommendation) : ''); else S = m('finished'); warning = S; }
    write(stateB, X); write(stateS, S); write(primary, title); action.work = work; put(primary, 'aria-disabled', String(!work)); put(summary, 'data-kind', kind); primary.classList.toggle('press', ['confirm', 'next', 'pass'].includes(press));
    other.hidden = !(t.h !== null && (!t.settled || isTaken));
    // on a compact screen one section is visible
    if (v > 27.4 && !rj) editing = null;                                      // at the pass step a list left open does not cover the button
    const oz = t.j === null || closed ? 'equipment' : t.day === null ? 'day' : t.h === null ? 'clock' : 'summary', shown = editing && !closed && v < 34 ? editing : oz;
    put(panel, 'data-shown', shown); path.forEach((e, i) => { const n = ['equipment', 'day', 'clock'][i]; if (shown === n) put(e, 'aria-current', 'step'); else e.removeAttribute('aria-current'); e.disabled = (v > 27.4 && !rj) || (i === 1 && t.j === null) || (i === 2 && t.day === null); });
    if (!rj && t.h !== null && t.day !== null) { const j = EQUIPMENT[t.j ?? 0]; write(T.room, m('room', j.room)); write(T.equipment, j.title[en]); write(T.time, interval(t.h)); write(T.day, date(t.day)); write(T.number, `№ ${number({ j: t.j ?? 0, day: t.day, h: t.h })}`); }
    const f = !t.active || !H.B.manual ? 'film' : rj ? 'returning' : t.j === null ? 'equipment' : t.day === null ? 'day' : t.h === null ? 'clock' : !t.settled ? (v < 13.4 ? 'taking' : 'confirm') : isTaken && v > 17.6 ? 'red' : v < 27.4 ? 'placing' : v < 28.05 ? 'pass' : 'ready';
    // when the summary is not visible in the panel, the warning shows in this line
    const low = warning && !large.matches && shown !== 'summary'; hint.classList.toggle('warning', !!low);
    write(hint, low ? warning : drag >= 0 ? m('dayLine', date(drag), H.countFree(jj, drag)) : mm(f)); put(hint, 'aria-live', low ? 'assertive' : 'off');
  }

  const large = matchMedia('(min-width: 1000px) and (min-height: 760px)');
  return {
    update(v, s) {
      const t = H.choice, pressD = !t.active ? [['equipment', 3], ['day', 3.9], ['clock', 8.9], ['confirm', 14.95], ['next', 21], ['pass', 27.95]].find(([, g]) => v > g - .3 && v < g + .12) : null, press = pressD ? pressD[0] : '';
      const signature = [t.j, t.day, t.h, t.red, t.clash, t.settled, t.active, H.B.manual, H.waiting, H.plan && Object.values(H.plan).join('/'), H.drag?.kind === 'dial' ? H.drag.day : '', large.matches, H.message?.n, H.message ? 1 : 0, press, editing, v > 13.4, v > 16, v > 17.6, v > 25, v > 27.4, v > 27.9, v > 28.05, v > 31.4, v > 34, v > 34.8].join();
      if (signature !== signatureE) { signatureE = signature; draw(v, t, press); }
      const k = ease(30.9, 31.8, v) * (1 - ease(34.05, 34.6, v)), shown = k > .01;
      if (pass.hidden === shown) pass.hidden = !shown; document.documentElement.classList.toggle('hasPass', shown);
      pass.style.opacity = Math.min(1, k * 9); pass.style.transform = `translateY(${((1 - k) * 26).toFixed(1)}px)`; pass.style.clipPath = k > .99 ? '' : `inset(0 0 ${((1 - k) * 70).toFixed(1)}% 0 round 16px)`;
    },
    // the scene moves left when the pass opens
    passPlace() { const j = this.place(); return large.matches ? { ...j, w: j.w - 150 } : j; },
    // free space for the scene
    place() {
      const W = innerWidth, HH = innerHeight, p = panel.getBoundingClientRect();
      if (large.matches) return { x: p.right, y: 0, w: W - p.right, h: HH - 30 };
      if (W > HH) return { x: p.right, y: 0, w: W - p.right, h: HH - (26) };
      const y0 = panel.querySelector('header').getBoundingClientRect().bottom, y1 = HH - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet')); return { x: 0, y: y0, w: W, h: y1 - y0 - (30) };
    },
  };
}
