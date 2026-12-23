// Pricing section: switch, cards, action button, labels in the scene and the bill
import { PLANS, billFor, money, num } from './prices.js';
import { T, PANEL_BACK, stageAt, seasonAt } from './timeline.js';
import { textFor } from './text.js';
import { ease, lerp } from '../shared/utils.js';

const make = (kind, props = {}, ...child) => { const e = document.createElement(kind); for (const k in props) k === 'text' ? (e.textContent = props[k]) : e.setAttribute(k, props[k]); e.append(...child); return e; };
const setText = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const setClass = (e, n, k) => { if (e.classList.contains(n) !== !!k) e.classList.toggle(n, !!k); };
const LOGO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 11h18l-6.2 8.6a3.4 3.4 0 0 1-5.6 0z" fill="#12484b"/><path d="M8 10a4 4 0 0 1 8 0z" fill="#d99a2b"/></svg>';

export function buildPanel({ lang, action, choose, setPeriod, close }) {
  const M = textFor(lang), currency = M.currency, H = PLANS.map((_, i) => billFor(i)); document.title = M.title;
  document.getElementById('stage').setAttribute('aria-label', M.stage); document.getElementById('stage').setAttribute('role', 'img');
  const brandMark = make('span', { class: 'brand' }); brandMark.innerHTML = LOGO; brandMark.append(M.brand);
  const header = make('header', { class: 'head' }, brandMark, make('h1', { text: M.section }), make('span', { class: 'sample', text: M.sample }));
  // monthly / yearly
  const periodButtons = [0, 1].map((i) => { const b = make('button', { type: 'button', role: 'radio', class: 'period-t', text: i ? M.yearly : M.monthly }); b.onclick = () => setPeriod(i); return b; }), thumb = make('i', { 'aria-hidden': 'true' });
  const periodBox = make('div', { class: 'period', role: 'radiogroup', 'aria-label': M.period }, thumb, ...periodButtons);
  periodBox.onkeydown = (e) => { const i = { ArrowLeft: 0, ArrowUp: 0, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (i !== undefined) { e.preventDefault(); setPeriod(i); periodButtons[i].focus(); } };
  // plan cards
  const cards = H.map((h, i) => { const q = { name: make('span', { class: 'k-name', text: M.name[i] }), who: make('span', { class: 'k-who', text: M.who[i] }), price: make('b'), unit: make('span', { class: 'k-unit' }), below: make('span', { class: 'k-below' }), percent: make('span', { class: 'k-percent', text: M.discount(h.discount) }) };
    const b = make('button', { type: 'button', role: 'radio', class: 'card' }, make('span', { class: 'k-head' }, q.name, q.percent), q.who, make('span', { class: 'k-price' }, q.price, q.unit), q.below); b.onclick = () => choose(i); return { b, ...q }; });
  const group = make('div', { class: 'cards', role: 'radiogroup', 'aria-label': M.plans }, ...cards.map((k) => k.b));
  group.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); const i = (cards.findIndex((k) => k.b.getAttribute('aria-checked') === 'true') + d + 3) % 3; choose(i); cards[i].b.focus(); };
  const statusLine = make('p', { class: 'status', 'aria-live': 'polite' }), tipLine = make('p', { class: 'tips' }), button = make('button', { type: 'button', class: 'action' }); button.onclick = action;
  const actionBox = make('div', { class: 'actions' }, statusLine, button, tipLine), dock = make('section', { class: 'dock', 'aria-label': M.section }, group, actionBox);
  // labels in the scene
  const label = (n) => { const b = make('b'), s = make('span'), e = make('div', { class: 'label y-' + n }, s, b); document.body.append(e); return { e, b, s, width: 0 }; }, labels = { a: label('a'), b: label('b'), f: label('f'), t: label('t') };
  // bill
  const row = (n, k = '') => { const d = make('dd'), e = make('div', { class: k }, make('dt', { text: n }), d); return [e, d]; }, [r1, d1] = row(M.plan), [r2, d2] = row(M.single), [r3, d3] = row(M.paidMonthly), [r4, d4] = row(M.year, 'total'), [r5, d5] = row(M.difference, 'gap'), [r6, d6] = row(M.average);
  const remark = make('p', { class: 'remark' }), file = make('button', { type: 'button', class: 'secondary', text: M.file }), back = make('button', { type: 'button', class: 'action', text: M.button('')[6] }), x = make('button', { type: 'button', class: 'close', 'aria-label': M.close, text: '×' }); back.onclick = x.onclick = close;
  const sheet = make('section', { class: 'sheet', 'aria-label': M.billTitle }, make('div', { class: 'v-head' }, make('h2', { text: M.billTitle }), make('span', { class: 'sample', text: M.sample }), x), make('dl', {}, r1, r2, r3, r4, r5, r6), remark, make('div', { class: 'v-button' }, file, back), make('p', { class: 'fineprint', text: M.disclaimer }));
  document.body.append(header, periodBox, dock, sheet);
  // a sheet opened from the keyboard takes the focus, and the page gets it back when it closes
  const canvas = document.getElementById('stage'); let shownPlan = 1, byKeyboard = false, sheetOpen = false, wasInert = false, wheelState = null; addEventListener('keydown', (e) => { byKeyboard = true; if (e.key === 'Escape' && sheetOpen) close(); }, true); addEventListener('pointerdown', () => { byKeyboard = false; }, true);
  const giveFocus = (open) => { if (byKeyboard && (document.activeElement === document.body || dock.contains(document.activeElement) || sheet.contains(document.activeElement))) (open ? back : cards[shownPlan].b).focus({ preventScroll: true }); };
  const fileText = (i) => { const h = H[i], q = (a, n) => `${a}: ${money(n).replace(/\u00a0/g, ' ')} ${currency}`; return [M.billTitle, `${M.plan}: ${M.name[i]}`, q(M.single, h.monthly), q(M.paidMonthly, h.paidMonthly), q(M.year, h.yearly), `${q(M.difference, h.gap)} (${M.coinText(h.extra)})`, q(M.average, h.perMonth), '', M.disclaimer].join('\r\n'); };
  file.onclick = () => { const a = make('a', { href: URL.createObjectURL(new Blob(['\ufeff' + fileText(shownPlan)], { type: 'text/plain;charset=utf-8' })), download: `${M.fileName}-${M.name[shownPlan].toLowerCase()}.txt` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const placeLabel = (y, p, shown) => { y.e.style.opacity = shown; y.e.style.visibility = shown > .01 ? 'visible' : 'hidden'; if (shown <= .01) return; const w = y.e.offsetWidth / 2 + 6, X = Math.min(innerWidth - w, Math.max(w, p.x)); y.e.style.transform = `translate(${X.toFixed(1)}px,${Math.max(p.y, y.e.offsetHeight + 4).toFixed(1)}px) translate(-50%,-100%)`; };
  let shownSheet = -1;
  const fillSheet = (i) => { if (shownSheet === i) return; shownSheet = i; const h = H[i], q = (n) => `${money(n)} ${currency}`; d1.textContent = M.name[i]; [[d2, h.monthly], [d3, h.paidMonthly], [d4, h.yearly], [d5, h.gap], [d6, h.perMonth]].forEach(([e, n]) => { e.textContent = q(n); }); remark.textContent = M.remark(h.extra); };
  // the size is measured before the first frame, so the texts are filled in here; otherwise the panel is measured too short
  cards.forEach((k, i) => { k.price.textContent = money(H[i].monthly); k.unit.textContent = `${currency}, ${M.perMonth}`; k.below.textContent = M.perYearNote(H[i].paidMonthly); }); statusLine.textContent = M.status.b0; button.textContent = M.button('')[0]; tipLine.textContent = M.tips[0]; fillSheet(1);
  return {
    H, M, fileText,
    // while the wheel of months is open the scene works as a slider of months
    wheel(present, i) {
      const k = present ? i ?? -1 : null; if (k === wheelState) return; wheelState = k; canvas.tabIndex = present ? 0 : -1;
      if (!present) { if (document.activeElement === canvas && byKeyboard) button.focus({ preventScroll: true }); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', M.stage); for (const n of ['now', 'min', 'max', 'text']) canvas.removeAttribute('aria-value' + n); return; }
      const h = H[shownPlan], j = Math.max(0, k); canvas.setAttribute('role', 'slider'); canvas.setAttribute('aria-label', M.months); canvas.setAttribute('aria-valuemin', 1); canvas.setAttribute('aria-valuemax', 12); canvas.setAttribute('aria-valuenow', j + 1); canvas.setAttribute('aria-valuetext', M.coinLabel(M.month[j], (j + 1) * h.monthly));
    },
    // the area the interface leaves free: center and size as shares of the screen
    freeArea(withSheet) {
      const solo = dock.classList.contains('solo'); dock.classList.remove('solo'); const dw = dock.offsetWidth, dh = dock.offsetHeight; dock.classList.toggle('solo', solo);
      const w = innerWidth, h = innerHeight, upright = h > w, low = !upright && h < 520; let l = 0, o = w, t = upright ? 108 : low ? 44 : 118, b = h;
      if (withSheet === 'globe' && upright) { t = 60; b = h - 150; } else if (withSheet) { t = upright ? 56 : low ? 8 : 60; if (upright) b = h - sheet.offsetHeight - 14; else o = w - sheet.offsetWidth - (low ? 14 : 36); } else if (low) o = w - dw - 14; else b = h - dh - (upright ? 14 : 26);
      return { x: (l + o) / 2 / w, y: (t + b) / 2 / h, w: (o - l) / w, h: (b - t) / h };
    },
    update({ v, chosen, showTags, closed, coinCount, point, live, waiting }) {
      shownPlan = chosen; const b = v > PANEL_BACK ? 0 : stageAt(v), h = H[chosen], yearlyK = ease(T.yearly, T.yearly + .7, v) * (1 - ease(T.close + 1, T.close + 1.8, v)), dockK = 1 - ease(T.save + .1, T.save + .9, v) + ease(T.close + 1.2, T.close + 2.1, v), sheetK = ease(T.open + .1, T.open + 1, v) * (1 - ease(T.close, T.close + .7, v));
      thumb.style.transform = `translateX(${(yearlyK * 100).toFixed(2)}%)`; periodButtons.forEach((e, i) => { const k = (yearlyK > .5) === !!i; e.setAttribute('aria-checked', k); e.tabIndex = k ? 0 : -1; });
      setClass(periodBox, 'pressing', !live && Math.abs(v - T.yearly) < .16);
      cards.forEach((k, i) => { const e = H[i], n = lerp(e.monthly, e.yearly, yearlyK), f = i === chosen; setText(k.price, money(yearlyK > 0 && yearlyK < 1 ? Math.round(n / 1000) * 1000 : n)); setText(k.unit, `${currency}, ${yearlyK > .5 ? M.perYear : M.perMonth}`); setText(k.below, yearlyK > .5 ? M.perMonthNote(e.perMonth) : M.perYearNote(e.paidMonthly)); k.percent.style.opacity = yearlyK.toFixed(2); k.b.setAttribute('aria-checked', f); k.b.tabIndex = f ? 0 : -1; setClass(k.b, 'active', f); setClass(k.b, 'pressing', !live && f && Math.abs(v - T.select) < .16); });
      dock.style.opacity = dockK; dock.style.transform = `translateY(${((1 - dockK) * 40).toFixed(1)}px)`; dock.style.visibility = dockK > .02 ? 'visible' : 'hidden'; dock.inert = dockK < .5;
      periodBox.style.opacity = dockK; periodBox.style.visibility = dockK > .02 ? 'visible' : 'hidden';
      // action row: in the same place in the table scene, without the cards
      const shown = ease(T.save + 1.6, T.save + 2.4, v) * (1 - ease(T.open + .05, T.open + .5, v)); if (shown > .02) { dock.style.opacity = shown; dock.style.visibility = 'visible'; dock.style.transform = 'none'; dock.inert = shown < .5; } setClass(dock, 'solo', v > T.save + 1 && v < T.close + 1);
      const name = M.name[chosen]; setText(button, M.button(name)[Math.min(b, 5)]); setClass(button, 'pressing', !live && [T.months, T.compare, T.save, T.open].some((t) => Math.abs(v - t) < .16));
      setText(statusLine, b === 0 ? M.status.b0 : b === 1 ? M.status.b1(M.season[seasonAt(v)]) : b === 2 ? M.status.b2(coinCount, h.monthly) : b === 3 ? M.status.b3(h.gap, h.extra) : b === 4 ? M.status.b4(name, h.yearly) : M.status.b5); setText(tipLine, M.tips[Math.min(b, 5)]);
      // labels
      const tagK = ease(18.7, 19.4, v) * (1 - ease(T.select, T.select + .4, v)) * showTags; setText(labels.a.s, M.jarA); setText(labels.a.b, `${money(h.paidMonthly)} ${currency}`); setText(labels.b.s, `${M.jarB}, ${M.coinText(h.coin)}`); setText(labels.b.b, `${money(h.yearly)} ${currency}`); setText(labels.f.s, `${M.difference}, ${M.coinText(h.extra)}`); setText(labels.f.b, `${money(h.gap)} ${currency}`);
      placeLabel(labels.a, point.a, tagK); placeLabel(labels.b, point.b, tagK); placeLabel(labels.f, point.f, ease(19.2, 19.9, v) * tagK);
      if (point.month) { setText(labels.t.s, M.month[point.month.i]); setText(labels.t.b, `${point.month.i + 1} × ${money(h.monthly)} = ${money((point.month.i + 1) * h.monthly)}`); placeLabel(labels.t, point.month, point.month.k); } else placeLabel(labels.t, point.a, 0);
      // bill
      fillSheet(chosen);
      sheet.style.visibility = sheetK > .01 ? 'visible' : 'hidden'; sheet.style.opacity = Math.min(1, sheetK * 3); sheet.style.clipPath = `inset(0 0 ${((1 - sheetK) * 100).toFixed(1)}% 0 round 14px)`; sheet.inert = sheetK < .5; if (sheetOpen !== sheetK >= .5) { sheetOpen = sheetK >= .5; if (live && sheetOpen) giveFocus(true); } if (wasInert !== dock.inert) { wasInert = dock.inert; if (live && !wasInert) giveFocus(false); }
      const say = live ? 'polite' : 'off'; if (statusLine.getAttribute('aria-live') !== say) statusLine.setAttribute('aria-live', say);
      setClass(document.body, 'awaiting', live && !!waiting);
    },
  };
}
