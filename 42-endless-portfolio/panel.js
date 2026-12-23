// A real HTML interface: a panel that looks like the title block of a drawing, an editing field over the plaque and handles at the edges of the arch
import { PROJECT, TEXT } from './texts.js';
import { ORDER, pane } from './photo.js';
import { PX } from './state.js';
import { MOST_MARK, graphemes } from './characters.js';
import { el, write, buildParts } from './panel-parts.js';
import { unit, pixel } from './structure.js';
import { plaque } from './writing.js';
import { lerp } from '../shared/utils.js';

export function buildPanel({ lang, stream: O }) {
  const M = TEXT[lang],
    finger = matchMedia('(pointer: coarse)').matches,
    canvas = document.getElementById('stage');
  document.title = M.heading;
  const root = el('div', 'site'),
    sh = el('aside', 'stamp', '', { 'aria-label': M.tagline });
  root.append(sh);
  document.body.append(root);

  const curtain = el('div', 'curtain');
  root.prepend(curtain);
  const Q = buildParts({ lang, M, stream: O, sh }),
    { mz, cell, ly, nT, nR, nH, bT, bH, bB, bO, amount, sg, sO, sR, hQ, bS, bZ, sX, ml } = Q;

  // ---------- real controls over the plaque ----------
  let drag = null,
    ppu = 200,
    state = '',
    oxR = null,
    placeK = [0, 1, 0, 0.8],
    composing = false,
    fk = '',
    onCanvas = true,
    lr = [null, null];
  const boardB = ['narrow', 'wide'].map((kind) => {
    const b = el('button', 'plaque', '', { type: 'button' });
    b.hidden = true;
    root.append(b);
    let latest = -1e9;
    b.onclick = (e) => {
      // a key press at once, the mouse and a finger on a double press
      O.touch();
      const t = performance.now();
      if (e.detail === 0 || t - latest < 450) {
        latest = -1e9;
        begin(O.appearance === 'sideBySide' ? kind : 'single');
      } else latest = t;
    };
    return b;
  });
  const ta = el('textarea', 'text', '', {
    'aria-label': M.field,
    rows: 1,
    autocomplete: 'off',
    autocapitalize: 'sentences',
    spellcheck: 'false',
    enterkeyhint: 'done',
  });
  ta.hidden = true;
  root.append(ta);
  const currentPx = () => (oxR ? Math.round(oxR.s.sideBySide > 0.5 ? pixel(oxR.Wk) : pixel(oxR.A.W)) : PX.narrow);
  const hold = [-1, 1].map((s) => {
    const d = el('div', 'handle', '', { title: M.dragHint });
    d.hidden = true;
    d.append(el('i'));
    root.append(d);
    d.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      d.setPointerCapture(e.pointerId);
      drag = { s, x: e.clientX, px: currentPx() };
      O.touch();
    });
    d.addEventListener('pointermove', (e) => {
      if (drag && drag.s === s) O.width(drag.px + ((e.clientX - drag.x) * s * 2) / ppu / 0.002753);
    });
    for (const n of ['pointerup', 'pointercancel'])
      d.addEventListener(n, () => {
        drag = null;
      });
    return d;
  });

  function begin(q) {
    if (!O.begin(q)) return;
    ta.hidden = false;
    ta.value = O.titles[O.edit.id];
    place();
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(0, ta.value.length);
    // after the focus has moved to the field: hiding the focused button would close the editing at once
    bT.hidden = true;
    bH.hidden = bB.hidden = amount.hidden = false;
    root.classList.add('editing');
    measure();
  }
  function endEdit(save, focus = true) {
    if (!O.edit) return;
    const b = boardB[O.edit.which === 'wide' ? 1 : 0],
      r = lr[O.edit.which === 'wide' ? 1 : 0];
    O.finish(save);
    ta.hidden = true;
    bT.hidden = false;
    bH.hidden = bB.hidden = amount.hidden = true;
    root.classList.remove('editing', 'cutOut');
    measure();
    if (!focus) return;
    if (!finger && r) {
      b.hidden = false;
      b.focus({ preventScroll: true });
    } else bT.focus({ preventScroll: true });
  }
  bT.onclick = () => {
    O.touch();
    begin();
  };
  bO.onclick = () => O.close();
  for (const b of [bH, bB]) b.addEventListener('pointerdown', (e) => e.preventDefault());
  bH.onclick = () => endEdit(true);
  bB.onclick = () => endEdit(false);
  const insert = () => {
    const y = O.write(ta.value, ta.selectionStart);
    if (composing || y.m === ta.value) return;
    ta.value = y.m;
    ta.setSelectionRange(y.cursor, y.cursor);
  };
  ta.addEventListener('compositionstart', () => {
    composing = true;
  });
  ta.addEventListener('compositionend', () => {
    composing = false;
    insert();
  });
  ta.addEventListener('input', insert);
  ta.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      endEdit(e.key === 'Enter');
    }
  });
  // a phone keyboard may send a line break instead of Enter
  ta.addEventListener('beforeinput', (e) => {
    if (e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph') return;
    e.preventDefault();
    endEdit(true);
  });
  // moving with Tab to "Done" or "Cancel" keeps the editing open, moving anywhere else saves it
  for (const x of [ta, nT])
    x.addEventListener('focusout', (e) => {
      // editing stays open after a visit to another window
      if (O.edit && document.hasFocus() && e.relatedTarget !== ta && !nT.contains(e.relatedTarget)) endEdit(true, false);
    });
  sR.addEventListener('input', () => O.width(+sR.value));
  bS.onclick = () => O.save();
  bZ.onclick = () => O.clean();
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.repeat && (e.target === document.body || e.target === canvas) && O.isOpen) {
      e.preventDefault();
      O.touch();
      begin();
    }
  });
  for (const n of ['pointerdown', 'keydown'])
    root.addEventListener(n, () => {
      if (O.B.manual) O.touch();
    });
  addEventListener('pointermove', (e) => {
    onCanvas = e.target === canvas;
  });

  // the rectangle the panel leaves free; an open phone keyboard is counted too
  const measure = () => {
    const W = innerWidth,
      H = innerHeight,
      w = sh.offsetWidth,
      h = sh.offsetHeight,
      side = h > H * 0.9 && w < W * 0.6,
      vv = window.visualViewport;
    let low = side ? 1 : (H - h) / H,
      shift = 0;
    const kb = vv && O.edit && finger ? Math.max(0, H - vv.height - vv.offsetTop) : 0;
    if (kb > 80) {
      if (side) low = (H - kb) / H;
      else {
        shift = Math.max(0, kb - (h - 66));
        low = Math.min(low, (H - h - shift) / H);
      }
    }
    sh.style.setProperty('--kb', -shift + 'px');
    placeK = [0, side ? (W - w) / W : 1, 0, low];
  };
  new ResizeObserver(measure).observe(sh);
  addEventListener('resize', measure);
  for (const n of ['resize', 'scroll']) window.visualViewport?.addEventListener(n, measure);
  measure();

  const put = (e, r) => {
    e.style.transform = `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px)`;
    e.style.width = r.w.toFixed(1) + 'px';
    e.style.height = r.h.toFixed(1) + 'px';
  };
  const enlarge = (r, m = 44) => {
    const w = Math.max(m, r.w),
      h = Math.max(m, r.h);
    return { x: r.x - (w - r.w) / 2, y: r.y - (h - r.h) / 2, w, h };
  };
  function place() {
    // the editing field lies on the plaque with the same font, so the cursor lands where you press
    const t = O.edit;
    if (!t || !oxR) return;
    const n = t.which === 'wide' ? 1 : 0,
      F = n ? oxR.B : oxR.A,
      r = lr[n];
    if (!r) return;
    const k = r.w / F.L.w;
    put(ta, r);
    ta.style.fontSize = (F.L.f * k).toFixed(2) + 'px';
    ta.style.lineHeight = (F.L.row * k).toFixed(2) + 'px';
    ta.style.padding = `${(F.L.absent * k).toFixed(1)}px ${(((F.L.w - F.L.textBreadth) / 2) * k - 0.5).toFixed(1)}px`;
  }
  // the numbers for both sizes: from this one text, even when a size is not on screen
  const compute = (m, px, H, P) => {
    const W = unit(px),
      L = plaque(m, W, H, M.untitled);
    return { L, building: Math.round(pane(P, W, H, 0.15 + L.h, L.f * 1.24 + 2 * L.absent + 0.15, 0, 0).building * 100) };
  };

  function stamp({ v, R, P }, film, id) {
    const L = PROJECT[id],
      m = O.text,
      n = graphemes(m).length,
      kt = O.B.waiting;
    write(nR.firstChild, `0${ORDER.indexOf(id) + 1}`);
    write(nR.children[1], ` · ${L[lang][1]}`);
    write(nR.children[2], `, ${L.year}`);
    write(nR.children[3], ` · ${L.field} m²`);
    write(nH, m.trim() || M.untitled);
    nH.classList.toggle('head', !m.trim());
    bT.hidden = !!O.edit;
    bH.hidden = bB.hidden = amount.hidden = !O.edit;
    write(amount, O.edit?.cutOff ? M.border(MOST_MARK) : M.mark(n, MOST_MARK));
    root.classList.toggle('cutOut', !!O.edit?.cutOff);
    const view = film ? (v > 28.05 ? 'sideBySide' : v > 15.05 ? 'narrow' : 'wide') : O.appearance;
    const px =
      view === 'sideBySide'
        ? Math.round(pixel(R.Wk))
        : film
          ? Math.round(lerp(PX.wide, PX.narrow, R.s.sh))
          : (v < 18 && O.B.goal !== null) || v < 16.7
            ? (O.px ?? PX.wide)
            : currentPx();
    for (const [k, b] of sg) {
      b.setAttribute('aria-pressed', String(k === view));
      b.classList.toggle('press', film && ((k === 'narrow' && v > 14.8 && v < 15.4) || (k === 'sideBySide' && v > 27.8 && v < 28.4)));
    }
    const p0 = view === 'sideBySide' ? 640 : PX.most0;
    sR.min = p0;
    if (document.activeElement !== sR || film || (O.B.goal === null && Math.abs(+sR.value - px) > 12 && O.px === null))
      sR.value = Math.round(px / 10) * 10;
    const ko = document.activeElement === sR && O.px !== null ? O.px : px;
    sR.style.setProperty('--u', (Math.min(PX.most1, ko) - p0) / (PX.most1 - p0));
    write(sO, M.px(ko));
    sR.setAttribute('aria-valuetext', M.px(ko));
    for (const q of hQ) {
      const x = compute(m, PX[q.k], q.k === 'wide' ? 2.08 : 2.62, P);
      q.i.style.setProperty('--l', Math.min(6, x.L.Q.length));
      write(q.q, x.L.cutOut ? M.cutOut(x.L.sig, x.L.total) : M.row(x.L.total));
      write(q.n, M.building(x.building));
    }
    bS.classList.toggle('press', film && v > 31.4 && v < 32);
    write(sX, film ? M.film : M[O.message]);
    sX.classList.toggle('warning', !film && ['changed', 'error', 'cutOff'].includes(O.message));
    write(bZ.firstChild, O.undoData ? M.returnIt : M.clean);
    write(
      ml,
      O.edit
        ? finger
          ? M.m.writePhone
          : M.m.write
        : v < 9.6
          ? finger
            ? M.m.openPhone
            : M.m.open
          : kt === 'close' || v > 28
            ? M.m.close
            : v < 15
              ? M.m.en
              : n > 16
                ? M.m.short
                : M.m.close,
    );
  }
  return {
    get onCanvas() {
      return onCanvas;
    },
    place: () => placeK,
    cursor(s, F) {
      if (s.live && O.edit) {
        const a = ta.selectionStart,
          b = ta.selectionEnd,
          i = ta.selectionDirection === 'backward' ? a : b;
        return { i, view: s.clock % 1.06 < 0.6, choice: b > a ? [a, b] : null };
      }
      if (F.write) return { i: F.text.length, view: !F.choice, choice: F.choice || null };
      return { i: -1, view: false, choice: null };
    },
    update(o) {
      const { v, R, boardA, boardB: lb, frame, P } = o,
        film = !O.B.manual,
        id = O.id;
      oxR = R;
      ppu = o.ppu;
      lr = [boardA, lb];
      const open = (v > 4.3 && v < 35.2 && !O.flight && (O.B.goal === null || O.B.goal > 4)) || (O.B.goal ?? 0) > 5,
        h = open ? 'project' : 'museum',
        up = (Math.floor(O.interval + 1e-6) + (O.litArch ?? -9)) % 4;
      if (h !== state) {
        state = h;
        root.dataset.condition = h;
        mz.inert = h !== 'museum';
        ly.inert = h !== 'project';
      }
      root.classList.toggle('editing', !!O.edit);
      curtain.style.opacity = O.calm && O.flight ? Math.min(1, Math.sin(Math.PI * O.flight.u) * 1.8).toFixed(3) : 0;
      if (h === 'museum' || o.s.t < 0.1)
        cell.forEach(({ id: k, b, title, q }, i) => {
          write(title, O.titles[k].trim() || M.untitled);
          q.hidden = O.savedOne[k] === undefined;
          b.classList.toggle('side', O.above === i || (O.litArch >= 0 && up === i) || (film && !i && v > 2.6 && v < 4.4));
        });
      const kl = [
        O.text,
        id,
        currentPx(),
        O.appearance,
        O.message,
        !!O.edit,
        !!O.edit?.cutOff,
        film,
        !!O.undoData,
        O.B.waiting,
        O.px,
        Math.floor(v * 5),
      ].join('|');
      if (kl !== fk) {
        fk = kl;
        stamp(o, film, id);
      }
      [boardA, lb].forEach((r, i) => {
        const b = boardB[i],
          view = !!r && !O.edit;
        b.hidden = !view;
        if (!view) return;
        put(b, enlarge(r));
        const a = M.plaque(O.text.trim(), (i ? R.B : R.A).W > 2 ? M.widePlaque : M.narrowPlaque);
        if (b.getAttribute('aria-label') !== a) b.setAttribute('aria-label', a);
      });
      place();
      if (ta.hidden === !!O.edit) ta.hidden = !O.edit;
      hold.forEach((d, i) => {
        const k = !!frame && !O.edit;
        d.hidden = !k;
        const x = Math.min(innerWidth - 44, Math.max(0, (frame ? frame.x + (i ? frame.w : 0) : 0) - 22));
        if (k) put(d, { x, y: frame.y + frame.h * 0.5 - 44, w: 44, h: 88 });
      });
    },
  };
}
