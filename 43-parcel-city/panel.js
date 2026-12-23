// Tracking sheet: the code form, the history and the receipt button (real HTML)
import { PARCEL, clockText, PRIMARY } from './state.js';
import { typingIn } from './script.js';
import { barcode } from './barcode.js';

const el = (kind, className, parent, text) => {
  const e = document.createElement(kind);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  parent?.append(e);
  return e;
};
const button = (className, parent, text, kind = 'button') => { const b = el('button', className, parent, text); b.type = kind; return b; };
const write = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const setClass = (e, n, k) => { if (e.classList.contains(n) !== k) e.classList.toggle(n, k); };
const CASKET = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 10 16 4l13 6v13l-13 6-13-6z"/><path d="m3 10 13 6 13-6M16 16v13M9.5 7l13 6v5"/></svg>';
const barcodeSvg = (code) => {
  const { r, breadth } = barcode(code), path = r.map(([x, w]) => `M${x.toFixed(1)} 0h${w}v20h-${w}z`).join('');
  return `<svg viewBox="0 0 ${breadth.toFixed(1)} 20" preserveAspectRatio="none" aria-hidden="true"><path d="${path}"/></svg>`;
};

function codeForm(inside, M) {
  const F = el('form', 'code-part', inside); F.noValidate = true;
  const lit = el('label', '', F, M.code); lit.htmlFor = 'code';
  const row = el('div', 'row', F), field = el('div', 'field', row), I = el('input', '', field), ghost = el('span', 'ghost', field);
  Object.assign(I, { id: 'code', type: 'text', autocomplete: 'off', spellcheck: false, placeholder: 'UZ-0000', enterKeyHint: 'search' });
  I.setAttribute('autocapitalize', 'characters'); I.setAttribute('aria-describedby', 'code-error'); ghost.setAttribute('aria-hidden', 'true');
  const T = button('top', row, M.top, 'submit'), X = el('p', 'error', F); X.id = 'code-error'; X.setAttribute('role', 'alert');
  el('p', 'little', F, M.samples);
  const N = el('div', 'samples', F), sample = Object.keys(PARCEL).map((k) => button('', N, k));
  el('p', 'intro', F, M.intro);
  return { F, I, T, X, field, ghost, sample };
}

function historySheet(inside, M) {
  const D = el('div', 'history-part', inside), waybill = el('div', 'waybill', D), left = el('div', 'left', waybill);
  const code = el('strong', 'code', left), state = el('span', 'state', left), other = button('other', waybill, M.other), sh = el('div', 'barcode', waybill);
  const take = el('ol', 'history', D); take.setAttribute('aria-label', M.history);
  const Q = M.station.map(([a, b]) => {
    const li = el('li', '', take), t = button('', li); el('i', 'point', t);
    const time = el('time', '', t), m = el('span', 'name', t); el('b', '', m, a);
    return { li, t, time, place: el('small', '', m, b) };
  });
  const ipO = el('div', 'thread', D), thread = el('i', '', ipO); ipO.setAttribute('aria-hidden', 'true');
  const action = el('div', 'action', D), O = button('received', action, M.received), why = el('span', 'why', action), R = button('returnIt', action, M.returnIt);
  why.id = 'why'; O.setAttribute('aria-describedby', 'why');
  return { D, code, state, other, sh, take, Q, thread, O, R, why };
}

export function buildPanel({ M, H, B }) {
  document.title = M.title;
  const P = el('section', '', document.body); P.id = 'panel'; P.setAttribute('aria-label', M.heading);
  const head = el('header', 'head', P); head.innerHTML = CASKET; el('h1', '', head, M.heading); el('span', 'mark', head, M.exemplary);
  const inside = el('div', 'inside', P), { F, I, T, X, field, ghost, sample } = codeForm(inside, M), V = historySheet(inside, M), { D, Q, O, R } = V;
  el('p', 'note', P, M.note);
  const S = el('p', '', document.body); S.id = 'hint'; S.setAttribute('role', 'status');
  const clock = el('div', '', document.body); clock.id = 'clock'; clock.setAttribute('aria-hidden', 'true');
  const focus = (e) => setTimeout(() => e.focus({ preventScroll: true }), 80);

  const writeError = (m) => { X.textContent = m || ''; F.classList.toggle('invalid', !!m); I.setAttribute('aria-invalid', m ? 'true' : 'false'); };
  function send() {
    const r = H.insert(I.value);
    if (r.error) { writeError(r.error === 'absent' ? M.absent(r.code) : M[r.error]); I.focus(); return; }
    const within = F.contains(document.activeElement);
    writeError(''); I.value = r.code; I.blur(); if (within) focus(Q[0].t);
  }
  F.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  sample.forEach((b) => b.addEventListener('click', () => { H.touch(); I.value = b.textContent; send(); }));
  I.addEventListener('focus', () => H.touch());
  I.addEventListener('input', () => { H.touch(); writeError(''); });
  V.other.addEventListener('click', () => { H.other(); I.value = ''; writeError(''); if (matchMedia('(pointer: fine)').matches) setTimeout(() => I.focus({ preventScroll: true }), 420); });
  Q.forEach(({ t }, j) => t.addEventListener('click', () => H.station(j)));
  O.addEventListener('click', () => { if (H.received()) focus(R); });
  R.addEventListener('click', () => { if (H.returnIt()) focus(Q[3].t); });
  V.take.addEventListener('keydown', (e) => {            // arrow keys along the history
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], i = Q.findIndex((q) => q.t === document.activeElement);
    if (!d || i < 0) return;
    e.preventDefault(); Q[Math.min(3, Math.max(0, i + d))].t.focus();
  });

  let oxCode = '', previousManual = false;
  function hint(v) {
    if (!B.manual) return M.m.film;
    const q = H.record(), k = B.waiting, i = { sorting: 1, bridge: 2, door: 3 }[k];
    if (!H.code) return M.m.code;
    if (k === 'knot') return M.m.knot(clockText(q[0]));
    if (i) return q[i] === undefined ? M.m.standing(M.state[q.length - 1]) : M.m.next(clockText(q[i]));
    if (k === 'received' || (H.canReceive() && v > 26.5)) return M.m.received;
    if (k === 'more') return M.m.more;
    return H.confirmed() && v > 28.2 ? M.m.closing : M.m.path;
  }
  function codeSwapped(code, q) {
    V.code.textContent = code; V.sh.innerHTML = barcodeSvg(code);
    Q.forEach(({ time, place, t }, j) => {
      const present = q[j] !== undefined, m = present ? clockText(q[j]) : '––:––';
      time.textContent = m; place.textContent = present ? M.station[j][1] : M.pending; t.disabled = !present;
      t.setAttribute('aria-label', present ? M.viewing(m, M.station[j][0]) : `${M.station[j][0]}: ${M.pending}`);
    });
  }
  function updateHistory(v, E, q) {
    const confirmed = H.confirmed(), border = [4.3, 9.25, 15.25, 21.25, 28.3], eye = v < 4.3 || v > 28.3 ? -1 : border.findIndex((t) => v < t) - 1, k = Math.min(eye, q.length - 1);
    write(V.state, confirmed ? M.confirmed : M.state[q.length - 1]); setClass(D, 'confirmed', confirmed);
    Q.forEach(({ li, t }, j) => {
      setClass(li, 'present', j < q.length); setClass(li, 'current', j === k);
      if (j === k) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
    });
    const u = v > 28.3 ? 3 : v < 7 ? 0 : E.u; V.thread.style.transform = `scaleY(${(Math.min(u, q.length - 1) / 3).toFixed(4)})`;
    const m = H.canReceive(); if (O.disabled === m) O.disabled = !m;
    write(V.why, confirmed ? M.confirm : m ? '' : q.length < 4 ? M.notYet : M.openFirst(clockText(q[3])));
    O.hidden = confirmed; R.hidden = !confirmed; setClass(O, 'pressed', !B.manual && v > 28 && v < 28.4);
  }

  return {
    // the center of the free space for the scene (share of the screen)
    place() {
      const r = P.getBoundingClientRect(), W = innerWidth, h = innerHeight;
      return W / h < 1 ? { x: .5, y: (r.top + 26) / 2 / h } : { x: (r.right + W) / 2 / W, y: .5 };
    },
    update(v, E, [x, y, a]) {
      const code = H.active(), q = H.record(), history = !!code;
      setClass(P, 'inHistory', history); F.inert = history; D.inert = !history;
      if (B.manual !== previousManual) {
        previousManual = B.manual;
        if (!B.manual) { I.value = ''; writeError(''); if (P.contains(document.activeElement)) document.activeElement.blur(); }
      }
      const s = B.manual ? '' : PRIMARY.slice(0, typingIn(v, 7));
      write(ghost, s); setClass(field, 'typing', !!s); setClass(T, 'pressed', !B.manual && v > 1.85 && v < 2.1);
      if (code && code !== oxCode) { oxCode = code; codeSwapped(code, q); }
      if (code) updateHistory(v, E, q);
      write(S, hint(v)); setClass(S, 'film', !B.manual);
      clock.style.opacity = a.toFixed(2);
      if (a > 0) { write(clock, clockText(E.clock)); clock.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
    },
  };
}
