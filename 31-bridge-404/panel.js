// Real HTML interface: the 404 message, search, state of the bridge, the lesson and the course contents
import { TEXT } from './text.js';
import { LESSON, TOTAL_MINUTE, lessonOf, number, impulse, near } from './catalog.js';
import { PIECE, pieceCount } from './bridge.js';
import { filmAngle } from './state.js';
import { ease } from './place.js';

const el = (kind, className = '', text = '', own = {}) => {
  const e = document.createElement(kind);
  if (className) e.className = className;
  if (text) e.textContent = text;
  for (const k in own) e.setAttribute(k, own[k]);
  return e;
};
const ICON = {
  magnifier: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm4.8 11.3L20 20',
  home: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9',
  absent: 'M6 6l12 12M18 6 6 18',
  white: 'M9 5l7 7-7 7',
};
const icon = (n) => {
  const N = 'http://www.w3.org/2000/svg',
    s = document.createElementNS(N, 'svg'),
    p = document.createElementNS(N, 'path');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', ICON[n]);
  s.append(p);
  return s;
};
const button = (className, text, ik) => {
  const b = el('button', className, '', { type: 'button' });
  if (ik) b.append(icon(ik));
  b.append(el('span', '', text));
  return b;
};

export function buildPanel({ lang, stream: O }) {
  const M = TEXT[lang],
    root = el('div', 'site'),
    name = (id) => lessonOf(id)[lang][0];
  document.title = M.title;
  const top = el('header', 'top'),
    home = button('home', M.home, 'home');
  top.append(el('span', 'course', M.course), home);
  const sheet = el('main', 'sheet'),
    windows = {},
    pane = (n) => {
      const s = el('section', 'pane ' + n);
      s.hidden = true;
      sheet.append(s);
      return (windows[n] = s);
    };
  // ---------- 404 ----------
  const x4 = pane('x404'),
    addressLine = el('p', 'address'),
    am = el('div', 'action'),
    searchB = button('base', M.seek, 'magnifier'),
    bHouse = button('textual', M.goHome);
  addressLine.append(el('span', '', M.old + ' '), el('code', '', M.url));
  am.append(searchB, bHouse);
  x4.append(el('p', 'code4', '404'), el('h1', '', M.h1), el('p', 'note', M.note), addressLine, am);
  // ---------- search ----------
  const qi = pane('searchBar'),
    head = el('p', 'small4'),
    layer = el('div', 'cell');
  head.append(el('b', '', '404'), el('span', '', M.h1));
  const field = el('input', '', '', {
    id: 'query',
    type: 'text',
    role: 'combobox',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    maxlength: 32,
    placeholder: M.placeholder,
    'aria-expanded': 'false',
    'aria-controls': 'result',
    'aria-autocomplete': 'list',
    enterkeyhint: 'search',
  });
  const clearText = el('button', 'clearText', '', { type: 'button', 'aria-label': M.clearText });
  clearText.append(icon('absent'));
  layer.append(icon('magnifier'), field, clearText);
  const resultList = el('ul', 'result', '', { id: 'result', role: 'listbox', 'aria-label': M.result }),
    condition = el('p', 'case', '', { role: 'status' }),
    offerRow = el('div', 'offer'),
    openButton = button('secondary openAnyway', M.openAnyway),
    keyboard = el('p', 'keyboard hint', M.keyboard);
  const offer = (heading, texts) => {
    const T = texts.map((t) => {
      const b = button('secondary', t);
      b.onclick = () => {
        O.write(t);
        field.focus();
      };
      return b;
    });
    offerRow.replaceChildren(el('span', '', heading), ...T);
  };
  offer(M.offer, M.offers);
  qi.append(head, el('label', 'tag', M.tag, { for: 'query' }), layer, resultList, condition, offerRow, openButton, keyboard);
  // ---------- bridge ----------
  const ul = pane('linking'),
    uB = el('p', 'small4'),
    uH = el('h2', '', M.hookUp, { tabindex: -1 }),
    uS = el('p', 'case'),
    uP = el('div', 'lane', '', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': PIECE, 'aria-label': M.hookUp });
  uB.append(el('b', '', name('servo')));
  const slab = Array.from({ length: PIECE }, () => {
    const i = el('i');
    uP.append(i);
    return i;
  });
  ul.append(uB, uH, uP, uS);
  // ---------- lesson ----------
  const da = pane('lesson'),
    dY = el('p', 'road'),
    dH = el('h1', '', '', { tabindex: -1 }),
    bM = button('textual toContents', M.toContents),
    dT = el('p', 'touch'),
    dI = el('p', 'note'),
    workbench = el('div', 'workbench'),
    dM = el('div', 'contents'),
    step = el('ol', 'step');
  const sy = el('div', 'trial'),
    sB = el('div', 'trialHead'),
    sO = el('output', '', '90°', { for: 'servoAngle' }),
    sR = el('input', '', '', { id: 'servoAngle', type: 'range', min: 0, max: 180, step: 1, value: 90 }),
    sI = el('p', 'pulseLine');
  sB.append(el('label', '', M.servoAngle, { for: 'servoAngle' }), sO);
  sy.append(sB, sR, sI);
  const wire = el('table', 'wire'),
    tb = el('tbody');
  wire.append(el('caption', '', M.wire), tb);
  for (const [r, a, b] of M.wires) {
    const t = el('tr'),
      h = el('th', '', a, { scope: 'row' }),
      i = el('i');
    i.style.background = r;
    h.prepend(i);
    t.append(h, el('td', '', b));
    tb.append(t);
  }
  const code = el('pre', 'snippet', '', { 'aria-label': M.inCode }),
    codeB = el('b', '', '90');
  code.append('#include <Servo.h>\nServo s;\nvoid setup() {\n  s.attach(9);\n  s.write(', codeB, ');\n}\nvoid loop() {}');
  workbench.append(sy, wire, code);
  const bB = button('secondary', M.other);
  da.append(dY, bM, dH, dT, dI, workbench, step, bB, dM);
  // ---------- home page ----------
  const bs = pane('atHome'),
    bQ = button('base', M.seek, 'magnifier'),
    uM = el('div', 'contents');
  const uH1 = el('h1', '', M.homeHeading, { tabindex: -1 });
  bs.append(uH1, uM, bQ);
  const courseList = (q) => {
    const o = el('ol'),
      T = [];
    for (const d of LESSON) {
      const l = el('li'),
        b = el('button', '', '', { type: 'button', 'data-lesson': d.id });
      b.append(el('span', 'r', String(number(d.id))), el('span', 'n', d[lang][0]), el('span', 'd', M.minute(d.minute)));
      b.onclick = () => O.correct(d.id);
      l.append(b);
      o.append(l);
      T.push([d.id, b]);
    }
    q.append(el('h2', '', M.contents, { tabindex: -1 }), el('p', 'touch', `${M.total(LESSON.length, TOTAL_MINUTE)} · ${M.sample}`), o);
    return T;
  };
  const dTb = courseList(dM);
  courseList(uM);
  root.append(top, sheet);
  document.body.append(root);

  // ---------- events ----------
  let active = -1,
    match = [],
    keys = '',
    now = '',
    focus = false,
    dK = '',
    pressM = '',
    pressR = null,
    tK = '';
  const write = (e, m) => {
      if (e.textContent !== m) e.textContent = m;
    },
    clean = () => {
      active = -1;
      O.write('');
    };
  searchB.onclick =
    bQ.onclick =
    bB.onclick =
      () => {
        O.searching();
        focus = true;
      };
  home.onclick = bHouse.onclick = () => O.goHome();
  field.addEventListener('focus', () => {
    if (!O.B.manual) O.write('');
    O.touch();
  }); // text typed by the demo does not get in the visitor's way
  field.addEventListener('input', () => {
    active = -1;
    O.write(field.value);
  });
  field.addEventListener('keydown', (e) => {
    if (!O.B.manual) O.write('');
    O.touch();
    const n = match.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (n) active = e.key === 'ArrowDown' ? (active + 1) % n : (active <= 0 ? n : active) - 1;
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (n) {
        O.select(match[Math.max(0, active)]);
        if (matchMedia('(pointer: coarse)').matches) field.blur();
      }
    } else if (e.key === 'Escape') clean();
  });
  clearText.onclick = () => {
    clean();
    field.focus();
  };
  openButton.onclick = () => pressR && O.correct(pressR);
  sR.addEventListener('input', () => {
    O.touch();
    O.servoAngle = +sR.value;
  });
  sheet.addEventListener('scroll', () => O.B.manual && O.touch(), { passive: true });
  // keyboard focus and reading the lesson panel count as actions too: the demo does not take the page away
  root.addEventListener('focusin', () => O.touch());
  for (const n of ['pointerdown', 'keydown', 'wheel', 'touchmove']) root.addEventListener(n, () => (O.B.manual || now === 'lesson') && O.touch(), { passive: true });
  const contentsPlace = () => Math.min(dM.offsetTop - 14, sheet.scrollHeight - sheet.clientHeight);
  bM.onclick = () => {
    O.touch();
    sheet.scrollTo({ top: contentsPlace(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    dM.firstChild.focus({ preventScroll: true });
  };
  // keyboard focus is not lost when the view changes: it moves to the heading of the new view
  const head1 = { linking: uH, lesson: dH, atHome: uH1 };

  function searchBar(H, v, film) {
    if (field.value !== O.text) field.value = O.text;
    if (focus) {
      focus = false;
      field.focus({ preventScroll: true });
    }
    clearText.hidden = !O.text;
    layer.classList.toggle('unroll', film && v > 4.1 && v < 16.5);
    match = O.match();
    if (active >= match.length) active = -1;
    const pressing = film && v > 20.72 && v < 21.08,
      k = [match.join(), active, pressing, O.choice].join('|');
    if (k !== keys) {
      keys = k;
      resultList.replaceChildren(
        ...match.map((id, i) => {
          const l = el('li', (i === active ? 'current ' : '') + (pressing || O.choice === id ? 'press' : ''), '', {
            role: 'option',
            id: 'n-' + id,
            'data-id': id,
            'aria-selected': String(i === active),
          });
          l.append(el('span', 'n', name(id)), el('span', 'd', `${M.lesson(number(id))} · ${M.minute(lessonOf(id).minute)}`), icon('white'));
          l.onclick = () => O.select(id);
          return l;
        }),
      );
      field.setAttribute('aria-expanded', String(match.length > 0));
      if (active >= 0) {
        field.setAttribute('aria-activedescendant', 'n-' + match[active]);
        resultList.children[active].scrollIntoView({ block: 'nearest' });
      } else field.removeAttribute('aria-activedescendant');
    }
    const X = O.X,
      xa = O.message,
      q = O.text.trim();
    let m = !q ? M.head : !match.length ? M.absent(q) : H.linked && match.includes('servo') ? M.ready : M.amount(match.length);
    if (xa) m = M[xa.kind](name(xa.id));
    else if (X && !X.untie) m = M.throwing(name(X.id));
    write(condition, m);
    condition.classList.toggle('warning', !!xa || (!!q && !match.length));
    offerRow.hidden = !q || match.length > 0;
    const y = offerRow.hidden ? null : near(q, lang),
      tk = y ? y.join() : tK;
    if (tk !== tK) {
      tK = tk;
      if (y.length) offer(M.maybe, y.map(name));
      else offer(M.offer, M.offers);
    }
    pressR = xa && xa.id;
    openButton.hidden = !xa;
    keyboard.hidden = !!xa || !match.length;
  }
  function lesson(H) {
    const id = O.pane === 'lesson' ? O.lesson : 'servo',
      d = lessonOf(id),
      S = id === 'servo';
    if (id !== dK) {
      dK = id;
      write(dY, `${M.course} / ${M.lesson(number(id))}`);
      write(dH, d[lang][0]);
      write(dT, `${M.minute(d.minute)} · ${M.sample}`);
      write(dI, d[lang][1]);
      workbench.hidden = !S;
      step.hidden = S;
      step.replaceChildren(...d[lang][2].map((t) => el('li', '', t)));
      for (const [i, b] of dTb) {
        b.classList.toggle('now', i === id);
        if (i === id) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      }
      sheet.scrollTop = 0;
    }
    if (!S) return;
    const b = O.servoAngle ?? Math.round(filmAngle(H.v)),
      t = b + '';
    if (t === pressM) return;
    pressM = t;
    if (+sR.value !== b) sR.value = b;
    sR.style.setProperty('--u', b / 180);
    sR.setAttribute('aria-valuetext', M.turnA(b));
    write(sO, b + '°');
    write(codeB, t);
    write(sI, `${M.impulse}: ${impulse(b)} ${M.microsec}`);
  }
  return {
    get pane() {
      return now;
    },
    place: () => {
      const r = sheet.getBoundingClientRect();
      return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
    },
    update(H, v) {
      const film = !O.B.manual;
      let w = v < 4.03 ? 'x404' : v < 21.08 ? 'searchBar' : v < 29.35 ? 'linking' : v < 35.7 ? 'lesson' : 'x404';
      if (O.later || O.backward || (w === 'x404' && O.isOpen && v < 4.1)) w = 'searchBar';
      if (O.pane === 'home') w = 'atHome';
      if (O.pane === 'lesson') w = 'lesson';
      if (w !== now) {
        const f = sheet.contains(document.activeElement) && now;
        now = w;
        for (const n in windows) windows[n].hidden = n !== w;
        if (f && !film && head1[w]) head1[w].focus({ preventScroll: true });
        root.dataset.pane = w;
        sheet.scrollTop = 0;
      }
      searchB.classList.toggle('press', film && v > 3.72 && v < 4.03);
      if (w === 'searchBar') searchBar(H, v, film);
      else if (w === 'lesson') {
        lesson(H);
        if (film && v > 32.5) sheet.scrollTop = contentsPlace() * ease(32.5, 33.7, v); // the demo shows the course contents as well
      } else if (w === 'linking') {
        const n = pieceCount(H.b);
        write(uH, H.v > 23.4 ? M.running : M.hookUp);
        write(uS, M.piece(n, PIECE));
        uP.setAttribute('aria-valuenow', n);
        slab.forEach((e, i) => e.classList.toggle('present', i < n));
      }
    },
  };
}
