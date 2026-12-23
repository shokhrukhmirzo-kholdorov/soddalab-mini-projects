// Checkout panel: real HTML. Its look depends only on the state, so it also comes alive in the demo
import { LOCKER, PRICE, COURIER_FEE, fee, total, price, orderNumber, stateTextOf } from './data.js';
import { pressAt } from './state.js';

// space left for the scene (the panel width is the same as in style.css)
export function placement() {
  const w = innerWidth, h = innerHeight;
  if (w < h * .95) { const y = h - panelTallness(h) + 16; return { x: .5, y: y / 2 / h, w: 1, h: y / h }; }
  const p = h < 520 ? 356 : 468; return { x: (w - p) / 2 / w, y: .5, w: (w - p) / w, h: 1 };
}
const panelTallness = (h) => Math.max(418, Math.min(470, h * .49));

const HEADPHONES = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 38V31a19 19 0 0 1 38 0v7" fill="none" stroke="#d9501f" stroke-width="6" stroke-linecap="round"/><path d="M13 30v7M51 30v7" stroke="#cdb08a" stroke-width="5"/><rect x="7" y="35" width="14" height="20" rx="7" fill="#e2622f"/><rect x="43" y="35" width="14" height="20" rx="7" fill="#e2622f"/><rect x="17" y="36" width="8" height="18" rx="4" fill="#b83f14"/><rect x="39" y="36" width="8" height="18" rx="4" fill="#b83f14"/></svg>';
const SCOOTER = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 9h9v8H4z" fill="currentColor" opacity=".35"/><path d="M4 9h9v8H4zM13 21H5c0-3 2-4 5-4h5l2 4h4l2-13h-4M23 13l3 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="9" cy="24" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="26" cy="24" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const CABINET = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M18 14h8v6h-8z" fill="currentColor" opacity=".35"/><rect x="5" y="5" width="22" height="22" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M17 5v22M5 14h12M17 13h10M17 20h10M5 21h12" stroke="currentColor" stroke-width="2"/></svg>';
const COIN = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="currentColor" opacity=".25"/><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 10 1.8 4.2L22 16l-4.2 1.8L16 22l-1.8-4.2L10 16l4.2-1.8z" fill="currentColor"/></svg>';
const BOX = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 14h20v12H6z" fill="currentColor" opacity=".25"/><path d="M6 14h20v12H6zM6 14 3 8M26 14l3-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="16" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.6 4.6L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function buildPanel(H, T) {
  const E = document.createElement('main'); E.className = 'receipt'; E.setAttribute('aria-label', T.heading);
  const option = (group, value, mark, title, note, price = '') => `<label class="option" data-t="${value}"><input type="radio" name="${group}" value="${value}"><span class="mark">${mark}</span><span class="record"><b>${title}</b><small>${note}</small></span>${price ? `<span class="price">${price}</span>` : ''}<i class="point"></i></label>`;
  const lockers = () => {
    const place = Array(12).fill(`<span class="screen" aria-hidden="true">${T.screen}</span>`);
    LOCKER.forEach((k, i) => { place[k.r * 3 + k.c] = `<button type="button" class="locker" data-k="${i}" ${k.taken ? 'disabled' : ''} aria-pressed="false" aria-label="${T.locker(k.n)}, ${k.taken ? T.taken : T.vacant}"><b>${k.n}</b><small>${k.taken ? T.taken : T.vacant}</small></button>`; }); return place.join('');
  };
  E.innerHTML = `
    <header><h1>${T.heading}</h1><span class="sample">${T.sampleNote}</span></header>
    <nav aria-label="${T.steps}"><svg class="wire" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true"><path d="M40 10C60 2 100 18 120 10S180 2 200 10s60 8 80 0 60-8 80 0"/></svg><svg class="wire moved" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true"><path d="M40 10C60 2 100 18 120 10S180 2 200 10s60 8 80 0 60-8 80 0"/></svg>
      <ol>${T.stepNow.map((b, i) => `<li><button type="button" data-b="${i}"><i>${MARK}</i><span>${b}</span></button></li>`).join('')}</ol></nav>
    <div class="body">
      <section data-s="0"><h2 class="basketTitle"></h2><div class="product"><span class="picture">${HEADPHONES}</span><div><b>${T.product}</b><small>${T.description}</small><small>${T.item}</small></div><strong>${price(PRICE)} ${T.currency}</strong></div></section>
      <section data-s="1"><fieldset><legend>${T.methodTitle}</legend>${option('deliveryBy', 'courier', SCOOTER, T.courier, T.courierNote, `+${price(COURIER_FEE)} ${T.currency}`)}${option('deliveryBy', 'pickup', CABINET, T.pickup, T.pickupNote, T.freeOfCharge)}</fieldset></section>
      <section data-s="2p"><h2>${T.lockerTitle}</h2><p class="note">${T.lockerNote}</p><div class="cabinet" role="group" aria-label="${T.lockerTitle}">${lockers()}</div></section>
      <section data-s="2k"><fieldset><legend>${T.timeTitle}</legend><p class="note">${T.house}</p>${T.timeSlot.map((v, i) => option('timeSlot', i, SCOOTER, v, T.timeNote[i])).join('')}</fieldset></section>
      <section data-s="3"><fieldset><legend>${T.paymentTitle}</legend>${option('payment', 'payLater', COIN, T.payLater, T.payLaterNote)}${option('payment', 'payNow', BOX, T.payNow, T.payNowNote)}</fieldset></section>
      <section data-s="4"><h2 class="resultTitle" tabindex="-1"></h2><p class="note resultNote" role="status"></p><dl></dl></section>
    </div>
    <footer><p class="row"><span>${T.product}</span><span>${price(PRICE)}</span></p><p class="row fee"><span>${T.delivery}</span><span></span></p>
      <p class="total" aria-live="polite" aria-atomic="true"><span>${T.total}</span><strong></strong></p><button type="button" class="mainAction"></button><p class="reminder">${T.reminder}</p></footer>`;
  const path = document.createElement('p'); path.className = 'guide'; path.setAttribute('role', 'status'); document.body.append(path, E);
  const $ = (q) => E.querySelector(q), $$ = (q) => [...E.querySelectorAll(q)], cta = $('.mainAction'), dl = $('dl');

  // ---------- visitor actions ----------
  // a double press or a held Enter must not send the order by itself or close the result
  let lastChange = -1e9; const stageNow = () => H.state.sent ? 5 : H.state.stepNow;
  cta.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
  cta.addEventListener('click', () => { const previous = stageNow(); if (H.manual && previous >= 4 && performance.now() - lastChange < 600) return; if (cta.getAttribute('aria-disabled') === 'true') { H.touch(); return; } const before = H.state.sent; H.mainAction(); if (stageNow() !== previous) lastChange = performance.now(); draw(); if (!before && H.state.sent) $('.resultTitle').focus({ preventScroll: true }); });
  E.addEventListener('change', (e) => { const { name, value } = e.target; if (name === 'deliveryBy') H.deliveryBy(value); if (name === 'timeSlot') H.timeSlot(+value); if (name === 'payment') H.payment(value); draw(); });
  // pressing an option that the demo has already marked counts as a choice too
  E.addEventListener('click', (e) => { const r = e.target.closest('input'), k = e.target.closest('.locker'), b = e.target.closest('[data-b]'); if (r && !H.manual) { if (r.name === 'deliveryBy') H.deliveryBy(r.value); if (r.name === 'payment') H.payment(r.value); } if (k) H.locker(+k.dataset.k); if (b) H.goTo(+b.dataset.b); draw(); });
  E.addEventListener('keydown', () => H.touch());

  let old = '', oldPress = '';
  const showIf = (e, k) => { if (e.hidden === k) e.hidden = !k; }, setText = (e, m) => { if (e.textContent !== m) e.textContent = m; };
  function draw() {
    const h = H.state, press = H.manual ? null : pressAt(H.v), keys = JSON.stringify([h, H.manual, H.arrived]);
    if (press !== oldPress) { oldPress = press; cta.classList.toggle('pressed', press === 'cta'); $$('[data-t]').forEach((x) => x.classList.toggle('pressed', x.dataset.t === press)); $$('.locker').forEach((x) => x.classList.toggle('pressed', press === 'locker' && x.dataset.k === '8')); }
    if (keys === old) return; old = keys;
    const b = h.stepNow, sk = b === 2 ? (h.deliveryBy === 'pickup' ? '2p' : '2k') : String(b); E.dataset.stepNow = sk; E.dataset.deliveryBy = h.deliveryBy || ''; E.classList.toggle('ready', h.sent);
    $$('section').forEach((s) => showIf(s, s.dataset.s === sk));
    $$('[data-b]').forEach((x, i) => { const o = h.sent || i < b; x.classList.toggle('passed', o); i === b ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current'); x.disabled = !(i === b || H.canGo(i)); });
    $('.moved').style.clipPath = `inset(-10px ${90 - b * 20}% -10px 0)`;
    setText($('.basketTitle'), h.basket ? T.basketOpen : T.basketClosed); $('.product').classList.toggle('opened', h.basket);
    for (const [n, v] of [['deliveryBy', h.deliveryBy], ['timeSlot', h.timeSlot], ['payment', h.payment]]) $$(`input[name=${n}]`).forEach((r) => { r.checked = v !== null && r.value === String(v); });
    $$('.locker').forEach((x) => { const o = +x.dataset.k === h.locker; x.setAttribute('aria-pressed', String(o)); if (!x.disabled) setText(x.lastChild, o ? T.picked : T.vacant); });
    setText($('.fee span:last-child'), !h.deliveryBy ? T.unselected : fee(h) ? '+' + price(fee(h)) : T.freeOfCharge); setText($('.total strong'), `${price(total(h))} ${T.currency}`);
    // check and result
    const P = h.deliveryBy === 'pickup', paymentText = h.payment === 'payNow' ? (h.sent ? T.paid : T.payNow) : h.sent ? T.toPay : T.payLater;
    const stateText = stateTextOf(T, h, H.arrived);
    setText($('.resultTitle'), h.sent ? T.ready : T.check); const lockerNumber = h.locker !== null ? LOCKER[h.locker].n : '';
    setText($('.resultNote'), stateText.sentence);
    const q = [...(h.sent ? [[T.q.orderNumber, orderNumber(h), 'large']] : []), [P ? T.q.place : T.q.address, P ? T.lockerNote : T.house], P ? [T.q.locker, lockerNumber] : [T.q.timeSlot, T.timeSlot[h.timeSlot] ?? ''], [T.q.payment, paymentText], ...(h.sent ? [[T.q.state, stateText.line]] : [])];
    dl.replaceChildren(...q.map(([a, v, c]) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'); t.textContent = a; x.textContent = v; if (c) d.className = c; d.append(t, x); return d; }));
    setText(cta, h.sent ? T.cta.fresh : b === 0 ? (h.basket ? T.cta.checkout : T.cta.open) : b === 4 ? T.cta.confirm : T.cta.continue);
    const ok = h.sent || b === 0 || H.isReady(b); cta.setAttribute('aria-disabled', String(!ok));
    setText(path, h.sent ? (H.arrived ? T.hints.ready : T.hints.onTheWay) : [h.basket ? T.hints.checkout : T.hints.open, h.deliveryBy ? T.hints.other : T.hints.deliveryBy, P ? (h.locker === null ? T.hints.locker : T.hints.lockerDone) : h.timeSlot === null ? T.hints.timeSlot : T.hints.timeDone, h.payment ? T.hints.paymentDone : T.hints.payment, T.hints.confirm][b]);
  }
  draw();
  return { update: draw, shake(i, ok) { const x = $(`[data-k="${i}"]`); if (!ok && x) { x.classList.remove('absent'); void x.offsetWidth; x.classList.add('absent'); } draw(); } };
}
