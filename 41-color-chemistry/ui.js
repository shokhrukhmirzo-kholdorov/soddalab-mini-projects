// Interface: the row of steps, sample cards (exact flat color + HEX + lock), the panel of a step
import { cssText } from './palette.js';
import { mixed, isLight } from './color.js';
import { openPhoto } from './photo.js';
import { copyFrom, markOut } from './clipboard.js';
import { B, H, L, TOTAL, action, phase } from './state.js';

const MARK = {
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="11" width="14" height="9.5" rx="2" fill="currentColor"/></svg>',
  opened: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 9.6-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="5.9" y="11.9" width="12.2" height="7.7" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
};
const create = (kind, toggleClass, parent, inside = '') => { const e = document.createElement(kind); if (toggleClass) e.className = toggleClass; if (inside) e.innerHTML = inside; parent?.append(e); return e; };
const text = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const setAttr = (e, n, q) => { const m = String(q); if (e.getAttribute(n) !== m) e.setAttribute(n, m); };
const toggleClass = (e, n, q) => { if (e.classList.contains(n) !== !!q) e.classList.toggle(n, !!q); };

export function buildUi(T) {
  const O = create('div', 'app', document.body), message = document.getElementById('message');
  // ---------- heading and steps ----------
  const head = create('header', 'head', O, `<p class="title"><b>${T.title}</b><span>${T.note}</span></p>`), nav = create('nav', 'steps', head); nav.setAttribute('aria-label', T.menu);
  const step = T.step.map((n, i) => { const b = create('button', '', nav, `<i>${i + 1}</i><span>${n}</span>`); b.type = 'button'; b.setAttribute('aria-label', `${i + 1}. ${n}`); b.onclick = () => action.toPhase(i); return b; });

  // ---------- five sample cards ----------
  const dock = create('section', 'dock', O); dock.setAttribute('aria-label', T.palette);
  const card = Array.from({ length: 5 }, (_, i) => {
    const k = create('div', 'card', dock), n = create('button', 'duplicate', k, '<span class="tone"><em></em></span><code></code>'), q = create('button', 'lock', k); n.type = q.type = 'button';
    n.onclick = () => copyHex(i); q.onclick = () => { selected = i; if (!action.lockIt(i)) action.touch(); }; for (const e of ['pointerenter', 'focus']) n.addEventListener(e, () => { if (full(i)) selected = i; });
    return { k, n, q, tone: n.querySelector('.tone'), snippet: n.querySelector('code'), em: n.querySelector('em'), condition: null };
  });
  let selected = 0, v = 0, colors = [], lastMessage = 0; const copied = [0, 0, 0, 0, 0];
  const full = (i) => H.logic?.lock[i] || (v > 5.6 + i * .1 && v < 35.2);
  const say = (m) => { message.textContent = ''; setTimeout(() => { message.textContent = m; }, 30); };
  async function copyHex(i) {
    if (!full(i)) { say(T.vessel(i + 1)); return; }
    action.touch(); selected = i; const h = colors[i]; if (await copyFrom(h)) { copied[i] = performance.now(); say(`${h}: ${T.copied}`); setTimeout(draw, 1500); } else { warning(T.copyFailedHex(h)); markOut(card[i].snippet); }
    draw();
  }

  // ---------- step panels ----------
  const side = create('section', 'side', O), file = create('input', 'document', O); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp'; file.setAttribute('aria-label', T.load); file.tabIndex = -1;
  const panel = T.s.map(([h, p], i) => { const e = create('div', 'panel', side, `<h1>${h}</h1><p class="note">${p}</p>`); e.dataset.b = i + 1; return e; }), note = panel.map((p) => p.querySelector('.note'));
  const button = (parent, title, m, work, primary) => { const b = create('button', `t ${title}${primary ? ' primary' : ''}`, parent); b.type = 'button'; b.textContent = m; b.onclick = work; return b; };
  const row = (i) => create('div', 'row', panel[i]);
  const notice = create('p', 'warning', side); notice.setAttribute('role', 'status');
  let warningT = 0; const warning = (m) => { notice.textContent = m; warningT = m ? performance.now() : 0; toggleClass(side, 'warned', m); };

  const q0 = row(0); button(q0, 'separate', T.separate, () => action.separate(), true); button(q0, 'load', T.load, () => { action.touch(); file.click(); }); const sampleBtn = button(q0, 'sample', T.sample, () => action.toSample());
  const shares = create('div', 'shares', panel[1]); shares.setAttribute('aria-hidden', 'true'); const ul = Array.from({ length: 5 }, () => create('i', '', shares));
  const details = [2, 3].map((i) => { const e = create('div', 'details', panel[i], '<span class="kv"></span><b></b><small></small>'); return { kv: e.children[0], b: e.children[1], s: e.children[2] }; });
  const q2 = row(2), tQ = button(q2, 'lockIt', '', () => action.lockIt(selected), true); button(q2, 'unlocked', T.unlocked, () => action.unlocked());
  const q3 = row(3); button(q3, 'toMix', T.toMix, () => action.toMix(), true); button(q3, 'other', T.other, () => action.other()); const tQay = button(q3, 'returnIt', T.returnIt, () => action.returnIt());
  // mixer
  const ar = create('div', 'mixed', panel[4]), source = ['a', 'b'].map((t, k) => {
    const title = k ? T.secondary : T.first, g = create('div', 'source', ar, `<span>${title}</span>`); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', title);
    return Array.from({ length: 5 }, (_, i) => { const b = create('button', '', g, '<i></i>'); b.type = 'button'; b.setAttribute('role', 'radio'); b.onclick = () => action.source(t, i); return b; });
  });
  const su = create('div', 'slider', ar, '<output></output>'), drag = create('input', '', su), count = su.querySelector('output'); Object.assign(drag, { type: 'range', min: 0, max: 100, step: 1 }); drag.setAttribute('aria-label', T.ratio); drag.addEventListener('input', () => action.share(drag.value / 100));
  su.append(drag, count); const q4 = row(4), putBtn = button(q4, 'put', T.put, () => { if (putBtn.dataset.unlocks) action.unlock5(); else action.put(); }, true); button(q4, 'skipPlacing', T.skipPlacing, () => action.toCode());
  // code
  const pre = create('pre', 'snippet', panel[5]); pre.tabIndex = 0; const q5 = row(5), copyBtn = button(q5, 'codeBtn', T.snippet, async () => {
    action.touch(); if (await copyFrom(pre.textContent)) { copyBtn.textContent = T.copied; say(T.copied); setTimeout(() => { copyBtn.textContent = T.snippet; }, 1700); warning(''); } else { warning(T.copyFailed); markOut(pre); }
  }, true); button(q5, 'fresh', T.fresh, () => action.fresh());

  // ---------- choosing and dropping a photo ----------
  const curtain = create('div', 'curtain', O, `<p>${T.drop}</p>`); let within = 0, busy = false;
  async function take(f) {
    if (busy) return; busy = true; action.touch();
    try { const r = await openPhoto(f), x = r.error || action.photo(r.canvas, r.pixel, r.title); if (x) { warning(T.error[x]); say(T.error[x]); } else warning(''); } finally { busy = false; }
  }
  file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) take(f); };
  const isFile = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', (e) => { if (isFile(e)) { within++; toggleClass(curtain, 'present', true); } }); addEventListener('dragleave', (e) => { if (isFile(e) && --within <= 0) { within = 0; toggleClass(curtain, 'present', false); } });
  addEventListener('dragover', (e) => { if (isFile(e)) e.preventDefault(); }); addEventListener('drop', (e) => { if (!isFile(e)) return; e.preventDefault(); within = 0; toggleClass(curtain, 'present', false); take(e.dataTransfer.files[0]); });
  addEventListener('pointerdown', () => { if (B.manual) B.touch(); }); addEventListener('keydown', () => { if (B.manual) B.touch(); }); addEventListener('pointermove', () => { if (B.manual) B.touch(); });

  const tag = create('div', 'tag', O, '<i></i><b></b><small></small>'); tag.setAttribute('aria-hidden', 'true'); const tagParts = [...tag.children];
  const description = (r) => (r.mixed ? T.mixture : r.old ? T.old : r.derived ? T.derived : T.shareOf(r.share));
  let latest = -1, lastKey = '';

  function draw() {
    const n = H.logic; if (!n) return; colors = H.colors.map((r) => r.hex); const now = performance.now();
    card.forEach((k, i) => {
      const t = full(i), h = colors[i], nx = now - copied[i] < 1400, b = phase(v), key = [t, h, nx, n.lock[i], b, i === selected].join(); if (k.condition === key) return; k.condition = key;
      toggleClass(k.k, 'full', t); toggleClass(k.k, 'closed', n.lock[i]); toggleClass(k.k, 'selected', t && i === selected && (b === 2 || b === 3)); k.tone.style.background = t ? h : ''; text(k.snippet, t ? h : '———'); text(k.em, nx ? '✓' : t ? '' : String(i + 1)); k.em.style.color = t && !isLight(h) ? '#fff' : '#1d1a17';
      setAttr(k.n, 'aria-label', t ? T.copyAria(i + 1, h) : T.vessel(i + 1)); setAttr(k.n, 'aria-disabled', !t); setAttr(k.q, 'aria-label', T.lockAria(i + 1, n.lock[i])); setAttr(k.q, 'aria-pressed', !!n.lock[i]); k.q.innerHTML = n.lock[i] ? MARK.lock : MARK.opened; setAttr(k.q, 'aria-disabled', !(v > 8.6 && v < 34.4));
    });
  }

  function update(vq, over, place) {
    v = vq; const n = H.logic, b = phase(v); if (over >= 0) selected = over; draw();
    if (b !== latest) { latest = b; panel.forEach((p, i) => { toggleClass(p, 'active', i === b); p.inert = i !== b; }); step.forEach((q, i) => { if (i === b) q.setAttribute('aria-current', 'step'); else q.removeAttribute('aria-current'); setAttr(q, 'aria-disabled', i === 1 && b !== 0); }); if (warningT && performance.now() - warningT > 800) warning(''); }
    if (warningT && performance.now() - warningT > 9000) warning('');
    const xm = H.message ? T.message[H.message] : ''; if (xm !== lastMessage) { if (xm || !warningT) { notice.textContent = xm; toggleClass(side, 'warned', xm); } lastMessage = xm; }
    const r = H.colors, key = [colors, b, selected, n.lock, n.a, n.b, n.share, H.result, H.photo?.title, L.history.length, v > 27.45, H.message].join(); if (key !== lastKey) {
      lastKey = key; const self = !!H.photo?.self; text(note[1], self ? T.self : T.s[1][1]); sampleBtn.hidden = !self;
      ul.forEach((e, i) => { e.style.background = colors[i]; e.style.flexGrow = 20 * Math.max(.03, r[i].share); });
      const x = r[selected]; for (const t of details) { t.kv.style.background = x.hex; text(t.b, x.hex); text(t.s, description(x)); } text(tQ, n.lock[selected] ? T.lockAria(selected + 1, true) : T.lockIt(selected + 1)); tQay.disabled = B.manual && !L.history.length;
      const original = n.original.map((e) => e.hex); source.forEach((g, k) => g.forEach((e, i) => { const q = i === (k ? n.b : n.a), man = i === (k ? n.a : n.b); e.firstChild.style.background = original[i]; setAttr(e, 'aria-checked', q); e.disabled = man; setAttr(e, 'aria-label', T.sourceAria(k ? T.secondary : T.first, i + 1, original[i])); }));
      const u = Math.round(n.share * 100); if (+drag.value !== u) drag.value = u; setAttr(drag, 'aria-valuetext', T.ratioAria(100 - u, u)); drag.style.setProperty('--path', `linear-gradient(90deg,${Array.from({ length: 9 }, (_, i) => mixed(original[n.a], original[n.b], i / 8)).join()})`);
      drag.style.setProperty('--tone', H.result); count.innerHTML = `<span>${100 - u} : ${u}</span><i style="background:${H.result}"></i><b>${H.result}</b>`;
      const close = n.lock[4]; if (close) putBtn.dataset.unlocks = 1; else delete putBtn.dataset.unlocks; text(putBtn, close ? T.opening : T.put); text(note[4], close ? T.message.lock5 : T.s[4][1]); toggleClass(panel[4], 'closed5', close);
      text(pre, cssText(colors, T.css));
    }
    toggleClass(tag, 'present', !!place); if (place) { const e = r[over]; tagParts[0].style.background = e.hex; text(tagParts[1], e.hex); text(tagParts[2], description(e)); tag.style.transform = `translate(${Math.min(Wn - 90, Math.max(90, place.x)).toFixed(1)}px,${Math.max(placeR.y + 58, place.y).toFixed(1)}px) translate(-50%,-100%)`; }
  }

  let placeR = { x: 0, y: 0, w: 1, h: 1 }, Wn = 1;
  function resize(w, h) {
    Wn = w; const a = dock.getBoundingClientRect(), c = side.getBoundingClientRect(), d = head.getBoundingClientRect(), upright = h > w;
    placeR = { x: 0, y: d.bottom, w: upright ? w : c.left, h: a.top - d.bottom }; if (h > 520 || upright) placeR.h -= 6;
  }
  return { update, resize, place: () => placeR, select(i) { selected = i; }, TOTAL };
}
