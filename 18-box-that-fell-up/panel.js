// Interface: load card, map of cells, gravity control, log and the tags in the scene. Everything is drawn from the model
import { FACES, YELLOW, address, clockText, mod4 } from './model.js';
import { text } from './text.js';

const el = (t, s, parent, m) => { const e = document.createElement(t); if (s) e.className = s; if (m !== undefined) e.textContent = m; parent?.append(e); return e; };
const button = (s, parent, m, aria, f) => { const b = el('button', s, parent, m); b.type = 'button'; if (aria) b.setAttribute('aria-label', aria); b.addEventListener('click', f); return b; };
const write = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const TWISTING = (right) => `<svg viewBox="0 0 24 24" aria-hidden="true"${right ? ' style="transform:scaleX(-1)"' : ''}><path d="M4.6 12.5a7.6 7.6 0 1 1 2.7 6M4.6 12.5 1.9 8.8M4.6 12.5l4.1-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function buildPanel(lang, work) {
  const T = text(lang), phone = matchMedia('(max-width: 640px)'); document.title = T.title;
  const root = el('div', 'warehouse', document.body); document.getElementById('stage').setAttribute('aria-label', T.hall);
  // heading
  const topRow = el('header', 'heading', root), title = el('div', 'title', topRow); el('h1', '', title, T.hall); el('span', 'part', title, T.part);
  const tally = el('p', 'tally', topRow); el('span', 'sample', topRow, T.sample);
  const left = el('section', 'left', root); left.setAttribute('aria-label', T.part);
  // load card
  const load = el('div', 'load', left), y1 = el('div', 'y1', load); el('i', 'picture', y1); const y2 = el('div', '', y1); el('b', '', y2, T.load); el('span', '', y2, `${YELLOW.number} · ${T.kg}`);
  const addressText = el('div', 'address', load), place = el('strong', 'place', addressText), statusText = el('span', 'statusText', addressText), taking = button('taking', load, '', '', () => work.taking());
  // tabs: cells | log
  const tab = el('div', 'tab', left), T1 = {}, S1 = {}; tab.setAttribute('role', 'tablist'); let opened = null, face = 1, keys = '', angle = 0;
  const open = (n) => { opened = n; for (const k in T1) { T1[k].setAttribute('aria-selected', k === n); S1[k]?.classList.toggle('opened', k === n); } work.resize(); };
  for (const n of ['map', 'log']) {
    T1[n] = button('t', tab, T[n], '', () => { work.touch(); open(opened === n && phone.matches ? null : n); }); T1[n].setAttribute('role', 'tab'); T1[n].id = 'tab-' + n;
    S1[n] = el('div', (n === 'map' ? 'mapPage' : 'logPage') + ' page', left); S1[n].setAttribute('role', 'tabpanel'); S1[n].setAttribute('aria-labelledby', 'tab-' + n);
  }
  const lay = (i) => { face = i; keys = ''; };
  const faceT = el('div', 'faces', S1.map), YB = FACES.map((y, i) => button('faceButton', faceT, y, y, () => { work.touch(); lay(i); work.face(y); }));
  const narrow = el('div', 'narrow', S1.map); el('p', 'note', S1.map, T.mapNote);
  const cellButton = Array.from({ length: 16 }, (_, n) => {
    const b = button('cellButton', narrow, '', '', () => work.cell(face * 16 + n)); el('i', '', b); el('span', '', b);
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]; if (!d || n + d < 0 || n + d > 15) return; e.preventDefault(); cellButton[n + d].focus(); }); return b;
  });
  const entries = el('ol', 'entries', S1.log), logEmpty = el('p', 'note', S1.log, T.logEmpty), undoButton = button('undoButton', S1.log, T.undone, '', () => work.undo());
  // gravity control and hint
  const low = el('div', 'low', root), hint = el('p', 'hint', low); hint.setAttribute('role', 'status'); const tape = el('div', 'tape', low);
  const compassBox = el('div', 'compass', tape), ring = el('div', 'ring', compassBox); compassBox.setAttribute('role', 'img'); FACES.forEach((y) => el('b', 'y' + y, ring, y)); const white = el('i', 'white', compassBox);
  const kt = el('div', 'kt', tape), kt1 = el('b', '', kt), kt2 = el('span', '', kt);
  const b1 = button('turn', tape, '', T.turnLeft, () => work.turn(-1)); b1.innerHTML = TWISTING(false);
  const b2 = button('turn base', tape, '', T.turnRight, () => work.turn(1)); b2.innerHTML = TWISTING(true) + `<span>${T.turn}</span>`;
  const cube = button('cube', tape, T.cube, '', () => work.cube());
  // tags in the scene and the demo pointer
  const chip = el('div', 'chip', root), cb = el('b', '', chip), cs = el('span', '', chip), e1 = el('div', 'chip history yellow', root), e2 = el('div', 'chip history fresh', root);
  for (const [e, m] of [[e1, T.chip.old], [e2, T.chip.fresh]]) { el('b', '', e); el('span', '', e, m); }
  const pointerDot = el('div', 'pointerDot', root); pointerDot.setAttribute('aria-hidden', 'true');
  // history card
  const card = el('div', 'card', root); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', T.card); el('h2', '', card, T.card);
  const kq = el('div', 'kq', card), kE = el('div', 'e', kq); el('i', 'o', kq); const kY = el('div', 'y', kq); el('span', '', kE, T.old); const kEb = el('b', '', kE); const kYn = el('span', '', kY, T.fresh); const kYb = el('b', '', kY);
  const kv = el('p', '', card), kb = button('undoButton', card, T.undone, '', () => work.undo()); button('close', card, '×', T.closing, () => work.card());

  const placing = (e, p) => { const b = e.offsetWidth / 2 + 8; e.style.transform = `translate(${Math.round(Math.max(p.x0 + b, Math.min(p.x1 - b, p.x)))}px,${Math.round(Math.max(p.y0 + 26, Math.min(p.y1 - 26, p.y)))}px) translate(-50%,-50%)`; };
  const writeLog = (J) => { entries.replaceChildren(...[...J].reverse().map((j) => { const li = el('li', j.undone ? 'b' : ''); el('time', '', li, clockText(j.time)); el('b', '', li, `${address(j.cameFrom)} → ${address(j.goesTo)}`); el('span', '', li, j.undone ? T.undoneB : YELLOW.number); return li; })); };
  function draw(H) {
    const M = H.M, s = M.tally(), tg = M.gravity(), top = mod4(M.k) % 2 === 1, inCube = H.inCube ?? H.f > .05, foldedUp = H.foldedUp ?? H.f > .5, takenH = H.taken ?? ['fall', 'goBack', 'trial'].includes(H.phase), o = M.latest(), J = M.log;
    tally.replaceChildren(...['free', 'taken', 'closed'].map((n) => { const x = el('span'); el('b', '', x, String(s[n])); x.append(' ' + T[n]); return x; }));
    write(place, address(M.place)); write(statusText, M.byHand ? (H.phase === 'fall' ? T.h.fall : T.h.air) : o ? T.h.placed : T.h.shelf); statusText.className = 'statusText' + (M.byHand ? ' air' : '');
    write(taking, M.byHand ? T.putBack : T.pickUp); taking.disabled = b1.disabled = b2.disabled = inCube || takenH; cube.disabled = takenH; write(cube, foldedUp ? T.opening : T.cube);
    YB.forEach((b, i) => { const t = FACES[i] === tg; b.setAttribute('aria-pressed', i === face); b.classList.toggle('down', t); b.setAttribute('aria-label', `${FACES[i]} ${T.face}${t ? ', ' + T.low : ''}`); });
    cellButton.forEach((b, n) => { const i = face * 16 + n, h = M.state(i); b.className = 'cellButton ' + h; write(b.lastChild, String(n + 1).padStart(2, '0')); b.setAttribute('aria-label', `${address(i)}: ${T.k[h]}`); });
    compassBox.setAttribute('aria-label', T.gravityAria(tg, top)); write(kt1, T.gravity(tg)); write(kt2, top ? T.atTop : T.onFloor); white.classList.toggle('top', top); angle += ((M.k * 90 - angle) % 360 + 540) % 360 - 180; compassBox.style.setProperty('--b', angle + 'deg');
    writeLog(J); logEmpty.hidden = !!J.length; undoButton.disabled = kb.disabled = !o || M.byHand || takenH; T1.log.dataset.amount = J.length || '';
    card.classList.toggle('present', H.card); card.inert = !H.card; if (H.card) { card.classList.toggle('lone', !o); write(kYb, address(o ? o.goesTo : M.place)); write(kYn, o ? T.fresh : T.now); if (o) write(kEb, address(o.cameFrom)); write(kv, o ? `${T.load} ${YELLOW.number} · ${clockText(o.time)}` : J.length ? T.noneB : T.none); }
    write(hint, T.m[H.message] ?? ''); low.dataset.x = H.message;
  }
  let oldX = '';
  return {
    root, left, lay, open, opened: () => opened,
    // H: frame state; P(i, below) is the place of a cell on the screen
    update(H, P, cursor) {
      const M = H.M, k = [M.place, M.byHand, M.k, M.log.map((j) => j.goesTo + '' + j.undone).join(), face, H.phase, H.message, H.card, H.f > .5, H.f > .05, H.taken, H.inCube, H.foldedUp].join('|'), fresh = k !== keys; if (fresh) { keys = k; draw(H); }
      const c = H.chip, x = c ? c.i + c.kind : ''; if (x !== oldX) { oldX = x; chip.className = 'chip' + (c ? ' present ' + c.kind : ''); if (c) { write(cb, address(c.i)); write(cs, T.chip[c.kind]); } } if (c) placing(chip, P(c.i, .66));
      const o = M.latest(), t = !!(H.mark && o); e1.classList.toggle('present', t); e2.classList.toggle('present', t); if (t) { write(e1.firstChild, address(o.cameFrom)); write(e2.firstChild, address(o.goesTo)); const a = P(o.cameFrom), b = P(o.goesTo), y = Math.abs(a.x - b.x) > 30 ? Math.sign(a.x - b.x) : 1; const low = innerHeight < 500; placing(e1, P(o.cameFrom, low ? 1.3 : 0, 1.5 * y)); placing(e2, P(o.goesTo, 0, (low ? -2.5 : -1.6) * y)); }
      pointerDot.style.opacity = cursor ? cursor.k : 0; if (cursor) { pointerDot.style.transform = `translate(${cursor.x}px,${cursor.y}px)`; pointerDot.classList.toggle('press', !!cursor.press); }
      return fresh;
    },
  };
}
