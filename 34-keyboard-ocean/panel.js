// Page interface: editor frame, command palette, status line, hint and keyboard events
import { el, buildEditor } from './editor-area.js';
import { name, colors } from './theme.js';
import { topCode, fromSymbol, BUTTON } from './button.js';

export function buildPanel({ B, M, canvas, slowMotion }) {
  const work = el(document.body, 'div', '', '', { id: 'work' }),
    editor = el(work, 'main', 'editor', '', { 'aria-label': M.editorArea }),
    start = el(editor, 'header', 'head');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', M.demo);
  el(start, 'h1', 'file', M.file);
  const open = el(start, 'button', 'open', '', { type: 'button', 'aria-label': M.openAria, 'aria-haspopup': 'dialog' });
  el(open, 'span', '', M.open);
  el(open, 'kbd', '', 'Ctrl K');
  const E = buildEditor({ parent: editor, M }),
    condition = el(editor, 'footer', 'state'),
    hJ = el(condition, 'span'),
    hM = el(condition, 'span');
  hM.append(M.theme + ': ');
  const hN = el(hM, 'b');
  const pane = el(editor, 'section', 'pane', '', { role: 'dialog', 'aria-label': M.pane }),
    trail = el(pane, 'div', 'search'),
    I = el(trail, 'input', '', '', {
      type: 'text',
      placeholder: M.search,
      'aria-label': M.searchAria,
      role: 'combobox',
      'aria-expanded': 'true',
      'aria-controls': 'list',
      autocomplete: 'off',
      autocapitalize: 'off',
      autocorrect: 'off',
      spellcheck: 'false',
      enterkeyhint: 'go'
    }),
    iK = el(trail, 'div', 'caret');
  const R = el(pane, 'ul', 'list', '', { id: 'list', role: 'listbox', 'aria-label': M.list }),
    am = el(pane, 'div', 'action'),
    sq = el(am, 'button', '', '', { type: 'button' }),
    sqN = el(sq, 'span', '', M.save);
  el(sq, 'kbd', '', 'Enter');
  const qt = el(am, 'button', '', '', { type: 'button' });
  el(qt, 'span', '', M.goBack);
  el(qt, 'kbd', '', 'Esc');
  const tip = el(work, 'p', 'tip', '', { 'aria-live': 'polite' }),
    say = (m) => {
      const x = document.getElementById('message');
      if (x) x.textContent = m;
    };
  const touch = matchMedia('(pointer: coarse)').matches,
    held = new Set(),
    pressure = new Float32Array(BUTTON.length),
    sticky = { Control: 0, Shift: 0 };
  let oldR = '',
    oldColor = '',
    kBefore = null,
    oldTip = '',
    oldCase = '',
    messageM = '',
    messageT = 0,
    clock = 0,
    insideB = 0;
  const message = (m) => {
    messageM = m;
    messageT = clock + 2.2;
    say(m);
  };
  // caret, selection and scroll position from before the palette opened: they come back when it closes
  const remembered = () => { kBefore ??= [E.T.selectionStart, E.T.selectionEnd, E.T.selectionDirection, E.T.scrollTop, E.T.scrollLeft]; };
  const focusCode = () => {
    const k = kBefore;
    kBefore = null;
    if (k) E.T.setSelectionRange(k[0], k[1], k[2]);
    if (!touch) E.T.focus({ preventScroll: true });
    else I.blur();
    if (k) [E.T.scrollTop, E.T.scrollLeft] = [k[3], k[4]];
    E.moveCaret();
  };
  const opening = () => {
    remembered();
    B.open();
    I.value = '';
    pane.inert = false;
    pane.style.visibility = 'visible';
    if (!touch) I.focus({ preventScroll: true });
    else E.T.blur();
  };
  B.on('shutNow', ({ save, previewed, savedOne, quiet }) => {
    focusCode();
    if (!quiet && previewed) message(save ? M.result.saved(M.themes[savedOne]) : M.result.returned(M.themes[savedOne]));
  });
  B.on('command', (id) => {
    let n = id;
    if (id === 'large') E.font(1);
    else if (id === 'little') E.font(-1);
    else if (id === 'number') n = E.number() ? 'number1' : 'number0';
    else if (id === 'comment') E.comment();
    else if (id === 'duplicate') E.duplicate();
    else if (id === 'restore') E.restore();
    else {
      const u = URL.createObjectURL(new Blob([E.T.value], { type: 'text/javascript' })),
        a = el(document.body, 'a', '', '', { href: u, download: M.file });
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    }
    message(M.result[n]);
  });
  open.onclick = () => opening();
  sq.onclick = () => B.enter();
  qt.onclick = () => B.close(false);
  I.addEventListener('input', () => {
    if (!B.U.isOpen) return;
    B.write(I.value);
  });
  R.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return;
    const l = e.target.closest('li[data-id]');
    if (l && l.dataset.id !== B.U.chosen) B.choose(l.dataset.id);
  });
  R.addEventListener('click', (e) => {
    const l = e.target.closest('li[data-id]');
    if (!l) return;
    if (e.detail && matchMedia('(hover: hover)').matches && B.manual) {
      B.choose(l.dataset.id);
      B.enter();
      return;
    }
    B.choose(l.dataset.id);
    if (touch) I.blur();
  });
  pane.addEventListener('pointerdown', (e) => { if (e.target !== I && !touch) e.preventDefault(); });
  E.T.addEventListener('pointerdown', () => {
    if (B.U.isOpen) B.close(false);
    B.touch();
  });
  E.T.addEventListener('input', () => B.touch());

  // ---------- the real keyboard ----------
  const press = (i) => {
    if (i === undefined || i < 0) return;
    held.add(i);
  },
    putV = (i) => held.delete(i),
    tap = (i) => {
      if (i === undefined || i < 0) return;
      press(i);
      setTimeout(() => putV(i), 130);
    };
  addEventListener('keydown', (e) => {
    const i = topCode[e.code];
    if (i !== undefined) {
      // while Cmd is held, a Mac sends no keyup events for other keys: they come back by themselves
      if (e.metaKey) tap(i);
      else press(i);
      if (!B.U.isOpen && !/^(Control|Shift|Alt|Meta|Escape)/.test(e.code)) B.cam?.(BUTTON[i].x);
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key?.toLowerCase() === 'k')) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (B.manual && B.U.isOpen) B.close(false);
      else opening();
      return;
    }
    if (B.U.isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        B.step(e.key === 'ArrowDown' ? 1 : -1);
      }
      else if (e.key === 'Enter' && ![sq, qt].includes(document.activeElement)) {
        e.preventDefault();
        B.enter();
      }
      else if (e.key === 'Tab') {   // the focus goes around inside the palette
        e.preventDefault();
        const q = [I, sq, qt].filter((x) => !x.disabled), j = q.indexOf(document.activeElement);
        q[(j + (e.shiftKey ? -1 : 1) + q.length) % q.length].focus();
        B.touch();
      }
      else if (e.key === 'Escape') {
        e.preventDefault();
        B.close(false);
      }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && document.activeElement !== I) {
        e.preventDefault();
        if (!B.manual) remembered();
        B.write(B.U.word + e.key);
        I.value = B.U.word;
        I.focus({ preventScroll: true });
      }
      else B.touch();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && [document.body, canvas].includes(document.activeElement) && (e.key.length === 1 || ['Enter', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key))) {
      e.preventDefault();
      B.touch();
      E.T.focus({ preventScroll: true });
      execute(e.code, e.key.length === 1 ? e.key : null);
    }
    else if (i !== undefined) B.touch();
  }, true);
  addEventListener('keyup', (e) => {
    const i = topCode[e.code];
    if (i !== undefined) putV(i);
  });
  addEventListener('blur', () => held.clear());
  for (const x of [E.T, I]) x.addEventListener('beforeinput', (e) => {
    if (!touch) return;
    if (e.data) tap(fromSymbol(e.data.at(-1)));
    else if (e.inputType.startsWith('delete')) tap(topCode.Backspace);
  });

  // when a 3D key is pressed or the field has no focus: what the key really does
  function execute(code, symbol) {
    const O = B.U.isOpen,
      yo = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], PageUp: [0, -6], PageDown: [0, 6] }[code];
    const write = (s) => {
      B.write(s);
      I.value = B.U.word;
    };
    if (code === 'Escape') return O ? B.close(false) : 0;
    if (code === 'Enter') return O ? B.enter() : E.put('\n');
    if (code === 'Backspace') return O ? write(B.U.word.slice(0, -1)) : E.erase();
    if (yo) return O ? yo[1] && B.step(Math.sign(yo[1])) : E.move(...yo);
    if (code === 'End' && !O) return E.edge(true);
    if (symbol) O ? write(B.U.word + symbol) : E.put(symbol);
  }
  const pressButton = (i) => {
    const t = BUTTON[i];
    if (!B.manual && B.U.isOpen) remembered();
    B.touch();
    tap(i);
    if (t.code.startsWith('Control')) {
      sticky.Control = clock + 4;
      return;
    }
    if (t.code.startsWith('Shift')) {
      sticky.Shift = clock + 4;
      return;
    }
    if (sticky.Control > clock && t.code === 'KeyK') {
      sticky.Control = 0;
      opening();
      return;
    }
    sticky.Control = 0;
    const zoomed = sticky.Shift > clock;
    sticky.Shift = 0;
    execute(t.code, zoomed ? t.large : t.write);
  };

  const drawList = (Uh) => {
    const r = B.list(), keys = [Uh.word, Uh.chosen, Uh.savedOne, B.manual].join('|');
    if (keys === oldR) return;
    oldR = keys;
    if (R.dataset.word !== Uh.word || !R.childElementCount) {
      R.dataset.word = Uh.word;
      R.replaceChildren();
      R.scrollTop = 0;
      for (const b of r) {
        const li = el(R, 'li', '', '', { role: 'option', id: 'b-' + b.id, 'data-id': b.id });
        const im = el(li, 'i', '', b.theme ? '' : { large: 'A', little: 'a', number: '#', comment: '/', duplicate: '⧉', load: '↓', restore: '↺' }[b.id], { 'aria-hidden': 'true' });
        if (b.theme) im.style.background = {
          desert: 'linear-gradient(#f0913a 45%,#c9822c 46%)',
          sea: 'linear-gradient(#35d3d3,#06505f)',
          snow: 'linear-gradient(#7fa6cf 45%,#f3f8ff 46%)',
          night: 'linear-gradient(#0a1130 60%,#2f7dff 61%)'
        }[b.id];
        const s = el(li, 'span'),
          n = name(M, b),
          k = Uh.word.trim(),
          j = k ? n.toLowerCase().indexOf(k.toLowerCase()) : -1;
        if (j >= 0) {
          s.append(n.slice(0, j));
          el(s, 'mark', '', n.slice(j, j + k.length));
          s.append(n.slice(j + k.length));
        } else s.textContent = n;
        el(li, 'small');
      }
      if (!r.length) el(R, 'li', 'empty-list', M.absent);
    }
    for (const li of R.children) {
      const id = li.dataset.id;
      if (!id) continue;
      const t = id === Uh.chosen;
      li.setAttribute('aria-selected', t);
      li.lastChild.textContent = M.themes[id] ? (id === Uh.savedOne ? M.current : t ? M.viewing : '') : '';
      if (t && B.manual) {
        const a = li.offsetTop, b = a + li.offsetHeight;
        if (a < R.scrollTop) R.scrollTop = a - 4;
        else if (b > R.scrollTop + R.clientHeight) R.scrollTop = b - R.clientHeight + 4;
      }
    }
    if (Uh.chosen) I.setAttribute('aria-activedescendant', 'b-' + Uh.chosen);
    else I.removeAttribute('aria-activedescendant');
    sq.disabled = !r.length;
    const b = r.find((x) => x.id === Uh.chosen) || r[0];
    sqN.textContent = !b || b.theme ? M.save : M.execute;
  };
  const P0 = { w: 0, q: 0, snow: 0 };
  // the system keyboard makes the visible area smaller: the editor and the palette fit into it
  let breadth0 = 0, tallness0 = 0;   // the largest height seen at this width, so it is noticed even when the keyboard shrinks the page
  const vv = window.visualViewport,
    appear = () => {
      const zoomed = vv && Math.abs(vv.scale - 1) > .02, h = vv && !zoomed ? vv.height : innerHeight, y = vv && !zoomed ? vv.offsetTop : 0;
      tallness0 = innerWidth === breadth0 ? Math.max(tallness0, innerHeight) : innerHeight;
      breadth0 = innerWidth;
      work.style.top = y + 'px';
      work.style.height = h + 'px';
      work.classList.toggle('keyboard', touch && (h < tallness0 * .8 || h < 240));
    };
  for (const n of ['resize', 'scroll']) vv?.addEventListener(n, () => {
    B.arrange?.();
    if (document.activeElement === E.T) E.show();
  });
  appear();
  return {
    E, pressure, pressButton, editor, get isSticky() { return sticky.Control > clock; }, resize() {
      appear();
      E.resize();
    },
    update(s, P, demo) {
      clock = s.clock;
      const Uh = B.U;
      for (let i = 0; i < pressure.length; i++) {
        const g = s.live && held.has(i) ? 1 : 0;
        pressure[i] += (g - pressure[i]) * (1 - Math.exp(-(B.dt || .016) * (g ? 42 : 16)));
        if (pressure[i] < .002) pressure[i] = 0;
      }
      if (!s.live) pressure.fill(0);
      const rn = colors(P ?? P0), ks = Object.values(rn).join();
      if (ks !== oldColor) {
        oldColor = ks;
        for (const n in rn) work.style.setProperty('--m-' + n, rn[n].join(' '));
      }
      if (Uh.isOpen || P.y > .01) drawList(Uh);
      if (!B.manual && I.value !== Uh.word && Uh.isOpen) I.value = Uh.word;
      const y = P.y, k = (1 - y) * 50;
      pane.style.clipPath = y > .999 ? 'none' : `inset(${k * .55}% ${(1 - Math.min(1, y * 2.2)) * 46}% ${100 - 100 * Math.min(1, y) - k * .1}% ${(1 - Math.min(1, y * 2.2)) * 46}% round 8px)`;
      pane.style.visibility = y < .004 && !Uh.isOpen ? 'hidden' : 'visible';
      pane.inert = !Uh.isOpen;
      pane.style.opacity = Math.min(1, y * 5);
      const fI = document.activeElement === I;
      iK.style.display = !fI && Uh.isOpen ? '' : 'none';
      if (!fI) iK.style.transform = `translateX(calc(${Uh.word.length}ch))`;
      E.update(s.clock, slowMotion ? { ...P, white: 0, w: 0 } : P, !Uh.isOpen && (B.manual ? document.activeElement === E.T || touch : true), s.live);
      const h = `${M.line} ${E.line}, ${M.column} ${E.column}|${M.themes[B.theme]}`;
      if (h !== oldCase) {
        oldCase = h;
        const [a, b] = h.split('|');
        hJ.textContent = a;
        hN.textContent = b;
      }
      const bq = B.phase,
        m = clock < messageT ? messageM : M.hint[bq + (touch && bq !== 'offCommand' ? 'Touch' : '')];
      if (m !== oldTip) {
        oldTip = m;
        tip.textContent = m;
      }
    },
  };
}
