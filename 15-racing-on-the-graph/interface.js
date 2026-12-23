// The telemetry panel: the table of drivers, the synchronous graph, the brake slider, the main action and the labels over the scene
import { buildGraph } from './graph.js';
import { text, formatNumber } from './texts.js';
import { PRESSURE, SAMPLE, L } from './data.js';

const H = (t, props = {}, ...b) => { const e = document.createElement(t); for (const k in props) e.setAttribute(k, props[k]); e.append(...b); return e; };
const r2 = (x) => Math.round(x * 100) / 100;                              // the gap is taken from the rounded numbers on screen, so the subtraction always agrees with what is seen
const write = (e, m) => { if (e.textContent !== m) e.textContent = m; };

export function buildInterface({ lang, D, visitorActions }) {
  const T = text(lang), S = (x, k = 2) => formatNumber(x, k, lang), R = {}; document.title = T.heading;
  // ---------- table ----------
  const cell = () => H('td', { class: 'amount' });
  const buildRow = (n) => {
    const q = R[n] = { v: cell(), b: cell(), t: cell(), btn: H('button', { type: 'button', class: 'select', id: 'driverRow' + n, 'aria-pressed': 'false' }), rowStatus: H('span', { class: 'rowStatus' }) };
    q.btn.append(H('i', { class: 'color ' + n, 'aria-hidden': 'true' }), H('span', { class: 'two' }, H('span', { class: 'itemName' }, T.driver(n)), q.rowStatus));
    q.btn.onclick = () => visitorActions.pickDriver(n);
    return (q.tr = H('tr', {}, H('th', { scope: 'row' }, q.btn), q.v, q.b, q.t));
  };
  R.F = { v: cell(), b: cell(), t: cell(), itemName: H('th', { scope: 'row' }, T.gap) };
  R.distance = H('th', { scope: 'col', class: 'distance' });
  const head = H('thead', {}, H('tr', {}, R.distance, ...[T.km, T.bar, T.s].map((x) => H('th', { scope: 'col' }, x))));
  R.F.tr = H('tr', { class: 'gap' }, R.F.itemName, R.F.v, R.F.b, R.F.t);
  const driverTable = H('table', { class: 'driverTable' }, head, H('tbody', {}, buildRow('A'), buildRow('B'), R.F.tr));
  // ---------- graph, slider, buttons ----------
  const box = H('div', { class: 'graph', id: 'graph', role: 'slider', tabindex: '0', 'aria-label': T.cursor, 'aria-valuemin': 0, 'aria-valuemax': L, 'aria-valuenow': 0 });
  const slider = H('input', { type: 'range', id: 'pressure', min: PRESSURE.lowest, max: PRESSURE.highest, step: 1, value: SAMPLE.A, 'aria-label': T.pressure }), pressureOut = H('output', { for: 'pressure' });
  slider.oninput = () => visitorActions.pressure(+slider.value);
  const sliderBox = H('label', { class: 'pressureSlider' }, H('span', {}, T.pressure, ' ', pressureOut), slider);
  const primary = H('button', { type: 'button', id: 'primary' }); primary.onclick = () => visitorActions.primary();
  const hintEl = H('p', { class: 'hint', 'aria-live': 'polite' }), note = H('p', { class: 'note', id: 'note' }, T.note);
  const more = H('button', { type: 'button', class: 'restart', id: 'restart' }, T.restart); more.onclick = () => visitorActions.restart();
  const top = H('header', { class: 'top' }, H('h1', {}, T.heading), H('p', { class: 'question' }, T.question), H('span', { class: 'sample' }, T.sample), more);
  const panel = H('section', { class: 'panel', 'aria-label': T.graph }, H('div', { class: 'guide-row' }, hintEl, note), driverTable, box, H('div', { class: 'actions' }, sliderBox, primary));
  // ---------- labels over the scene ----------
  const makeTag = (c, ...b) => H('div', { class: 'tag ' + c }, ...b);
  const yA = makeTag('car A'), yB = makeTag('car B'), yF = makeTag('measure'), yT = makeTag('brake', H('span', {}, T.pressure), R.tb = H('b'), R.brakeBar = H('i', { class: 'column' }));
  const handleEl = H('div', { class: 'tag handle', id: 'handle', 'aria-hidden': 'true' });
  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'leaderLine'); sv.innerHTML = '<line/><circle r="4"/>';
  const result = H('div', { class: 'result', role: 'status' }, R.nn = H('p', { class: 'who' }), R.ns = H('p', { class: 'large' }), R.nv = H('p', { class: 'times' }), R.ni = H('p', { class: 'basis' }));
  const over = H('div', { class: 'topmost' }, sv, yA, yB, yF, yT, handleEl, result); document.body.append(over, top, panel);
  const G = buildGraph(box, { D, T, take: visitorActions.cursor, ended: visitorActions.cursorEnded });
  let opened = { x: 0, y: 0, w: 1, h: 1 };
  // a label never leaves the open part of the scene
  const place = (e, x, y, k) => {
    const o = k > .02 ? Math.min(1, k) : 0; e.style.opacity = o; e.style.visibility = o ? 'visible' : 'hidden'; if (!o) return;
    const a = e.offsetWidth / 2 + 6, b = e.offsetHeight / 2 + 6; x = Math.max(opened.x + a, Math.min(opened.x + opened.w - a, x));
    y = Math.max(opened.y + b, Math.min(opened.y + opened.h - b, y));
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
  };

  // what is happening now or what can be done: the story while things move, the result while measuring, a guide at a gate
  const hint = (h, kn, ik, shown, dv, front, dt, m) => {
    if (h.measuring > .5 && shown) return T.measure({ m: Math.round(m), fast: dv ? (dv > 0 ? 'A' : 'B') : '', dv: Math.abs(dv), front, dt: S(Math.abs(dt)) });
    if (h.waiting) return T.hint[kn];
    if (kn === 'brake' && h.v < 8.6) return T.event.speed;
    if (kn === 'add' && h.v < 13.2) return T.event.brake;
    if (kn === 'measure' && h.v < 20.2) return T.event.add(ik);
    if (kn === 'more' && h.resultK < .5 && h.v > 0) return T.event.finish;
    return T.hint[kn];
  };

  return {
    T, handle: handleEl, box,
    resize() {
      G.resize(); const p = panel.getBoundingClientRect(), t = top.getBoundingClientRect(), i = note.getBoundingClientRect(), W = innerWidth, h = innerHeight;
      const lower = getComputedStyle(note).position === 'fixed' ? i.top : p.top;
      opened = p.width < W * .7 ? { x: 0, y: t.bottom, w: p.left, h: lower - t.bottom } : { x: 0, y: t.bottom, w: W, h: lower - t.bottom };
      over.style.setProperty('--open-y', opened.y + 'px'); return opened;
    },
    // h: state of the scene (all of the computed numbers)
    update(h) {
      const { s, lead, two, next, resultK, opened: o } = h, ik = lead === 'A' ? 'B' : 'A', S0 = Math.max(0, Math.min(L, s));
      write(R.distance, `${Math.round(S0)} m`); box.setAttribute('aria-valuenow', Math.round(S0));
      for (const n of ['A', 'B']) {
        const q = R[n], x = D[n], active = h.selected && (n === lead || two), view = active && h.speedShown && o[n] > S0;
        write(q.v, view ? S(x.speed(S0), 0) : '–'); write(q.b, view ? S(x.pressure(S0), 0) : '–'); write(q.t, view ? S(x.t(S0)) : '–');
        const rowStatus = !h.selected ? T.choosing : n === lead ? T.chosen : h.step < 2 ? T.choosing : two ? T.removal : h.step >= 3 ? T.adding : T.awaits;
        write(q.rowStatus, rowStatus); q.btn.setAttribute('aria-pressed', active); q.tr.classList.toggle('active', active); q.btn.setAttribute('aria-label', `${T.driver(n)}: ${rowStatus}`);
        q.btn.disabled = h.step > 1 && (n === lead || (!two && h.step < 3));
        q.btn.classList.toggle('callout', (next === 'select' && !h.selected) || (next === 'add' && n === ik));
      }
      const va = Math.round(D.A.speed(S0)), vb = Math.round(D.B.speed(S0)), dv = Math.abs(va - vb), dt = r2(D.A.t(S0)) - r2(D.B.t(S0)), shown = two && h.speedShown && o[ik] > S0;
      const front = Math.abs(dt) < .005 ? null : dt > 0 ? 'B' : 'A', gap = shown ? (front ? T.timeGap(front, S(Math.abs(dt))) : T.equal) : '';
      const ba = Math.round(D.A.pressure(S0)), bb = Math.round(D.B.pressure(S0)), who = (d, m) => (d ? `${d > 0 ? 'A' : 'B'} +${m}` : '0');
      write(R.F.v, shown ? who(va - vb, dv) : '–'); write(R.F.b, shown ? who(ba - bb, Math.abs(ba - bb)) : '–');
      write(R.F.t, shown ? (front ? `${front} −${S(Math.abs(dt))}` : '0') : '–'); R.F.tr.title = gap;
      box.setAttribute('aria-valuetext', `${Math.round(S0)} m` + (h.speedShown ? `, ${lead} ${S(D[lead].speed(S0), 0)} ${T.km}` : '') + (shown ? `, ${ik} ${S(D[ik].speed(S0), 0)} ${T.km}, ${gap}` : ''));
      const gk = (n) => (h.speedShown && (n === lead || two) ? o[n] : 0);
      G.update({ s: S0, opened: { A: gk('A'), B: gk('B') }, turning: h.turning, gap: shown ? 1 : 0 });
      const kn = next || 'more'; write(primary, T.visitorActions[kn](lead, ik)); primary.dataset.visitorActions = kn;
      primary.classList.toggle('callout', !!h.waiting); write(hintEl, hint(h, kn, ik, shown, va - vb, front, dt, S0)); hintEl.setAttribute('aria-live', h.held ? 'off' : 'polite');
      sliderBox.classList.toggle('hide', h.step < 3); slider.disabled = h.step < 3;
      if (document.activeElement !== slider || !h.manual) { const v = String(Math.round(h.bar)); if (slider.value !== v) slider.value = v; }
      write(pressureOut, `${slider.value} ${T.bar}`); slider.style.setProperty('--f', (slider.value - PRESSURE.lowest) / (PRESSURE.highest - PRESSURE.lowest)); slider.style.setProperty('--r', `var(--${lead})`);
      // labels
      const Y = h.tag;
      write(yA, `A ${va}`); write(yB, `B ${vb}`); write(yF, `${T.gap} ${dv} ${T.km}`); write(R.tb, `${S(h.barNow, 0)} ${T.bar}`); write(handleEl, `${Math.round(S0)} m`); R.brakeBar.style.setProperty('--k', Math.min(1, h.barNow / 80));
      // where the speeds are equal the two labels push each other apart; when a car leaves the frame its label fades too
      if (Y.A[2] > .02) {
        const between = yA.offsetHeight + 6, f = Y.A[1] - Y.B[1], reach = between - Math.abs(f);
        if (reach > 0) { const q = (f >= 0 ? 1 : -1) * reach / 2; Y.A[1] += q; Y.B[1] -= q; }
        const [u, p] = Y.A[1] < Y.B[1] ? [Y.A, Y.B] : [Y.B, Y.A], ch = yA.offsetHeight / 2 + 6;                    // the spacing is kept at the edge of the scene as well
        p[1] = Math.min(Math.max(p[1], opened.y + ch + between), opened.y + opened.h - ch); u[1] = Math.min(u[1], p[1] - between);
        for (const y of [Y.A, Y.B, Y.gap]) y[2] *= Math.max(0, 1 - Math.max(0, opened.x - y[0], y[0] - opened.x - opened.w) / 50);
      }
      if (Y.gap[2] > .02) { Y.gap[1] = Math.min(Y.gap[1], opened.y + opened.h - 80); Y.handle[1] = Math.max(Y.handle[1], Y.gap[1] + 48); }
      place(yA, ...Y.A); place(yB, ...Y.B); place(yF, ...Y.gap); place(yT, ...Y.brake); place(handleEl, ...Y.handle);
      const [x1, y1, x2, y2, k] = Y.leaderLine, l = sv.firstChild, c = sv.lastChild; sv.style.opacity = k;
      if (k > .02) { l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); c.setAttribute('cx', x2); c.setAttribute('cy', y2); }
      result.style.opacity = resultK; result.style.visibility = resultK > .02 ? 'visible' : 'hidden'; result.style.transform = `translateY(${(1 - resultK) * 14}px)`;
      const f = r2(D.A.total) - r2(D.B.total), winner = Math.abs(f) < .005 ? null : f > 0 ? 'B' : 'A'; result.dataset.who = winner || '';
      write(R.nn, winner ? T.result(winner) : T.resultLevel);
      write(R.ns, `${S(Math.abs(f))} ${T.s}`); write(R.nv, `A ${S(D.A.total)} ${T.s}   B ${S(D.B.total)} ${T.s}`); write(R.ni, h.changed ? T.changed(lead, Math.round(h.bar)) : T.original);
    },
  };
}
