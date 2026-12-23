// Interface: heading, code field, two separate states (format and registry), result card. Drawn from the state, live during the demo too
import { TEXT } from './text.js';
import { REGISTRY, CODE_LENGTH, extractCode, normalizeCode } from './registry.js';

const S = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  empty: S('<circle cx="12" cy="12" r="8" stroke-dasharray="2.6 3.6"/>'),
  ok: S('<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="m7.8 12.4 2.9 2.9 5.6-6" stroke="#04211f"/>'),
  error: S('<path d="M12 3.4 21.4 20H2.6Z" fill="currentColor" stroke="none"/><path d="M12 10v4.4M12 17.2v.1" stroke="#2a0705"/>'),
  search: S('<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>'),
  absent: S('<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="m8.6 8.6 6.8 6.8m0-6.8-6.8 6.8" stroke="#2b1a03"/>'),
};
// to choose from: a wrong sample with the letter O, the five in the registry and one that is not there
const CODES = ['DEMO-O42', 'DEMO-042', 'DEMO-017', 'DEMO-108', 'DEMO-205', 'DEMO-311', 'DEMO-900'];
let kb = 0;   // height of the phone keyboard
const landscape = () => innerWidth > innerHeight && innerHeight < 520;
// free area where the scene is visible (in parts of the screen): same sizes as in style.css
export function freeArea() {
  const w = innerWidth, h = innerHeight;
  if (landscape()) { const p = 310; return { x: (w - p) / 2 / w, y: .56, w: (w - p) / w, h: .84 }; }
  if (w < 820 && h >= w) { const t = 58, y = Math.max(120, h - t - 356 - kb); return { x: .5, y: (t + y / 2) / h, w: 1, h: y / h }; }
  return { x: (w - 396) / 2 / w, y: .53, w: (w - 396) / w, h: .94 };
}
const template = (L) => `
  <header><p>${L.section}</p><h1>${L.title}</h1></header><p class="mockup"><strong>${L.mockup}</strong><span>. ${L.source}</span></p>
  <p class="hint" aria-hidden="true"></p>
  <main class="panel" aria-label="${L.heading}">
    <h2>${L.heading}</h2>
    <form novalidate autocomplete="off">
      <div class="labelRow"><label for="code">${L.code}</label><span id="formatHint">${L.formatHint}</span></div>
      <div class="field">
        <div class="cells" aria-hidden="true">${'<i></i>'.repeat(CODE_LENGTH)}</div>
        <input id="code" type="text" inputmode="text" maxlength="64" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="${L.codeLabel}" aria-describedby="formatHint statusText">
      </div>
      <div class="messageRow"><p id="statusText" role="status"></p><button type="button" class="fix" hidden></button></div>
    </form>
    <dl class="state">
      <div data-h="sh"><dt>${L.format}</dt><dd></dd></div>
      <div data-h="re"><dt>${L.registry}</dt><dd></dd></div>
    </dl>
    <section class="record" aria-label="${L.record}">
      <div class="record-top"><h3>${L.record}</h3><em>${L.sample}</em></div>
      <p class="holder"></p><p class="course"></p>
      <dl><div><dt>${L.code}</dt><dd class="k"></dd></div><div><dt>${L.hours}</dt><dd class="s"></dd></div><div><dt>${L.date}</dt><dd class="d"></dd></div></dl>
    </section>
    <button type="button" class="primary"></button>
    <div class="codes" role="group" aria-label="${L.codes}"><span>${L.codes}</span><div>${CODES.map((k) => `<button type="button" data-code="${k}">${k}</button>`).join('')}</div></div>
    <p class="note"><span>${L.source} </span>${L.note}</p>
  </main>`;

export function buildPanel({ lang, H, B }) {
  const L = TEXT[lang], A = H.action, stage = document.getElementById('stage'), root = document.createElement('div');
  document.title = L.title; stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', L.stageLabel);
  root.id = 'ui'; root.innerHTML = template(L); document.body.append(root);
  const $ = (q) => root.querySelector(q), inp = $('#code'), slot = [...root.querySelectorAll('.cells i')], buttons = [...root.querySelectorAll('[data-code]')];
  const messageEl = $('#statusText'), fixBtn = $('.fix'), primary = $('.primary'), hint = $('.hint'), panel = $('.panel'), sh = $('[data-h=sh]'), re = $('[data-h=re]'), sound = document.getElementById('message');
  let warning = '', keys = '', errorAt = -1, attempts = 0;

  const field = () => { inp.focus({ preventScroll: true }); const n = inp.value.length; inp.setSelectionRange(n, n); };
  const afterAction = (r) => {   // after an error the caret selects exactly the wrong character
    draw(); if (r !== 'field') return;
    const x = H.ui.format.error[0]; inp.focus({ preventScroll: true }); if (x) inp.setSelectionRange(x.i, x.i + 1);
  };
  inp.addEventListener('focus', () => { A.takeOver(); if (H.U.phase === 'closed') A.open(); draw(); });
  inp.addEventListener('input', () => {
    const t = A.code(inp.value, inp.selectionStart ?? inp.value.length); inp.value = H.U.code;
    const k = Math.min(t.caret, inp.value.length); inp.setSelectionRange(k, k); draw();
  });
  inp.addEventListener('paste', (e) => {   // when the text holds a full code, it replaces the whole line
    const m = e.clipboardData?.getData('text') || '', k = extractCode(m); if (inp.readOnly) return;
    if (k) { e.preventDefault(); warning = ''; A.code(k); draw(); field(); }
    else if (normalizeCode(m).fullLength > CODE_LENGTH) { e.preventDefault(); A.takeOver(); warning = H.U.code + '|'; draw(); }   // extra characters are never cut off silently
  });
  $('form').addEventListener('submit', (e) => { e.preventDefault(); if (['typing', 'fresh', 'found'].includes(H.ui.phase)) afterAction(A.primary()); });
  primary.addEventListener('click', () => { if (primary.getAttribute('aria-disabled') !== 'true') afterAction(A.primary()); });
  fixBtn.addEventListener('click', () => { if (errorAt < 0) return; A.fix(errorAt); draw(); field(); });
  $('.codes').addEventListener('click', (e) => {
    const k = e.target.dataset?.code; if (!k) return; A.takeOver(); const b = H.U.phase; if (b === 'searching') return;
    if (b === 'opened') A.primary(); else if (b === 'closed') A.open(); A.code(k); draw();
  });
  for (const t of ['pointerdown', 'keydown', 'focusin', 'wheel']) root.addEventListener(t, () => { if (B.manual) B.touch(); }, { passive: true });
  if (window.visualViewport) {   // when the keyboard opens, the panel moves above it
    const f = () => {
      const h = innerWidth < 820 && !landscape() && document.activeElement === inp ? innerHeight - visualViewport.height - visualViewport.offsetTop : 0;
      kb = h > 80 ? Math.min(h, innerHeight * .5) : 0; root.style.setProperty('--kb', kb + 'px');
    };
    visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f); inp.addEventListener('blur', f);
  }

  function texts(u, s, x) {
    const b = u.phase, X = L.message;
    if (b === 'searching') return X.search; if (b === 'found') return X.found(u.code); if (b === 'absent') return X.absent(u.code, REGISTRY.length);
    if (x) return L.error(x); if (b === 'fresh' && !u.code) return X.fresh; return s.valid ? X.ok : u.code ? X.half : X.empty;
  }
  function draw() {
    const u = H.ui, s = u.format, b = u.phase, k = [b, u.code, u.rec, u.searched, u.pressed, u.typingNow, H.U.attempts, B.manual, warning].join('|'); if (k === keys) return; keys = k;
    panel.dataset.phase = b; if (inp.value !== u.code) inp.value = u.code; inp.readOnly = b === 'searching' || b === 'opened';
    slot.forEach((e, i) => { e.textContent = u.code[i] || ''; e.className = s.error.some((q) => q.i === i) ? 'error' : u.code[i] ? 'present' : !B.manual && u.typingNow && i === u.code.length ? 'caret' : ''; });
    const x = s.error[0]; inp.setAttribute('aria-invalid', !!x); errorAt = x && x.suggestion && b === 'typing' ? x.i : -1; fixBtn.hidden = errorAt < 0;
    if (errorAt >= 0) { fixBtn.textContent = L.fix(x); fixBtn.setAttribute('aria-label', L.fixLabel(x)); }
    if (warning && (warning !== u.code + '|' || !B.manual || b !== 'typing' && b !== 'fresh')) warning = '';
    messageEl.textContent = warning ? L.pasteFailed : texts(u, s, x); messageEl.className = x || warning ? 'error' : b === 'absent' ? 'absent' : '';
    const put = (e, kind, m) => { e.dataset.variety = kind; e.lastElementChild.innerHTML = ICON[kind] + `<span>${m}</span>`; };
    if (x) put(sh, 'error', L.sh.error); else if (s.valid) put(sh, 'ok', L.sh.ok); else put(sh, 'empty', u.code ? L.sh.half(u.code.length) : L.sh.empty);
    if (b === 'searching') put(re, 'search', L.re.search(u.searched, REGISTRY.length)); else if (b === 'found' || b === 'opened') put(re, 'ok', L.re.present); else if (b === 'absent') put(re, 'absent', L.re.notFound); else put(re, 'empty', L.re.unchecked);
    primary.textContent = L.button[b]; primary.setAttribute('aria-disabled', b === 'searching');
    primary.classList.toggle('calm', (b === 'typing' || b === 'fresh') && !s.valid); primary.classList.toggle('pressed', u.pressed === 'primary'); fixBtn.classList.toggle('pressed', u.pressed === 'fix');
    if (u.rec >= 0) {
      const r = REGISTRY[u.rec]; $('.holder').textContent = r.holder; $('.course').textContent = L.quoted(r[lang]);
      $('.k').textContent = r.code; $('.s').textContent = L.hoursText(r.hours); $('.d').textContent = L.dateText(r.date);
    }
    for (const e of buttons) { e.setAttribute('aria-pressed', e.dataset.code === u.code); e.disabled = b === 'searching'; }
    hint.textContent = L.m[b === 'typing' ? (x ? 'error' : s.valid ? 'ok' : 'typing') : b];
    if (H.U.attempts !== attempts) { attempts = H.U.attempts; if (attempts) { const e = $('.field'); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); } }
  }
  return {
    draw, field,
    say(k) { if (sound && k === 'opened') { const r = REGISTRY[H.U.rec]; sound.textContent = `${L.record}: ${r.holder}, ${L.quoted(r[lang])}`; } },
  };
}
