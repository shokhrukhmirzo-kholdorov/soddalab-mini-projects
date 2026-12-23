// Estimate sheet: result, number of panels, sun hours, place of the sun. Every number is computed
import { nominal, daily, gap, EFFICIENCY, HOURS, MOST_MANY, height } from './tally.js';
import { text, numberText } from './text.js';

export function buildUi({ lang, H }) {
  const T = text(lang), f = numberText(lang), canvas = document.getElementById('stage'); document.title = T.title; canvas.setAttribute('aria-label', T.stage); canvas.setAttribute('role', 'img');
  const W = document.createElement('main'); W.id = 'panel';
  W.innerHTML = `
  <header class="head"><div><h1>${T.name}</h1><p>${T.under}</p></div><span class="mark">${T.sample}</span></header>
  <section class="tally" aria-label="${T.result}">
    <div class="result"><h2>${T.result}</h2><p class="large"><output id="result" aria-live="polite"></output> <span>${T.kwh}<br>${T.perDay}</span></p>
      <p class="formula" id="formula"></p><p class="note">${T.form}</p><p class="gap" id="gap"></p></div>
    <div class="plan" aria-hidden="true">${'<i></i>'.repeat(MOST_MANY)}</div>
    <div class="row panels"><div class="label"><b>${T.panel}</b><small id="panel-note">${T.panelNote}</small></div>
      <div class="counter" role="group" aria-label="${T.panel}"><button type="button" id="fewer" aria-label="${T.fewer}">−</button><output id="quantity" aria-live="polite"></output><button type="button" id="many" aria-label="${T.many}">+</button></div>
      <button type="button" id="plusFour" aria-label="${T.plusFourA}">${T.plusFour}</button></div>
    <div class="row clock"><label class="label" for="clock"><b>${T.clock}</b></label><input id="clock" type="range" min="${HOURS.min}" max="${HOURS.max}" step="${HOURS.step}" aria-label="${T.hoursA}"><output id="hours-count" for="clock"></output></div>
    <div class="buttons"><button type="button" id="opening" aria-pressed="false"></button><button type="button" id="restart">${T.head}</button></div>
  </section>
  <section class="sun" aria-label="${T.sun}">
    <p class="elevation"><span>${T.sun}</span><b id="high"></b></p>
    <input id="sunSlot" type="range" min="0" max="100" step="1" aria-label="${T.dragA}">
    <div class="fast"><button type="button" id="noon">${T.noon}</button><button type="button" id="dusk">${T.dusk}</button></div>
    <p class="now"><span>${T.now}</span> <b id="now"></b> <small>${T.approx}<i>${T.apart}</i></small></p><p class="shadowOf" id="shadowOf"></p>
    <p id="hint" role="status"></p>
  </section>
  <span class="tag" id="t-panel"></span><span class="tag" id="t-inv">${T.inv}</span><span class="tag" id="t-house">${T.house}</span>`;
  document.body.append(W); const $ = (s) => W.querySelector('#' + s), el = Object.fromEntries(['result', 'formula', 'gap', 'fewer', 'quantity', 'many', 'plusFour', 'clock', 'hours-count', 'opening', 'restart', 'high', 'sunSlot', 'noon', 'dusk', 'now', 'shadowOf', 'hint', 'panel-note', 't-panel', 't-inv', 't-house'].map((n) => [n, $(n)])), plan = [...W.querySelectorAll('.plan i')];
  const old = {}, setText = (n, m) => { if (old[n] !== m) { old[n] = m; el[n].textContent = m; } }, atr = (n, a, m) => { const k = n + a; if (old[k] !== m) { old[k] = m; el[n].setAttribute(a, m); } }, props = (n, a, m) => { const k = n + '.' + a; if (old[k] !== m) { old[k] = m; el[n][a] = m; } };

  el.fewer.onclick = () => H.setPanels(H.amount.n - 1); el.many.onclick = () => H.setPanels(H.amount.n + 1); el.plusFour.onclick = () => H.setPanels(H.amount.n + 4); el.clock.oninput = () => H.setHours(+el.clock.value);
  el.sunSlot.addEventListener('pointerdown', () => H.grab(true)); for (const n of ['pointerup', 'pointercancel', 'blur']) el.sunSlot.addEventListener(n, () => { if (H.isDragging()) H.grab(false); });
  el.sunSlot.oninput = () => H.moveSun(+el.sunSlot.value / 100); el.opening.onclick = () => H.opening(!H.isOpen()); el.restart.onclick = () => H.restart();
  el.noon.onclick = () => H.moveSun(.5); el.dusk.onclick = () => H.moveSun(H.duskU());

  return {
    W, T,
    // free space for the scene, in pixels
    pane() {
      const w = innerWidth, h = innerHeight, q = (s) => W.querySelector(s).getBoundingClientRect(), a = q('.tally'), b = q('.sun'), c = q('.head'); if (w / h < 1) return { x: 0, y: c.bottom, w, h: Math.min(a.top, b.top) - c.bottom - 36 };
      return { x: a.right, y: 0, w: w - a.right, h: b.top - 42 };
    },
    update({ E, L, el: elevation, place }) {
      const { n, clock } = H.amount, N = nominal(n), K = daily(n, clock); setText('result', f(K)); setText('formula', `${f(N)} ${T.kw} × ${f(clock)} ${T.hoursB} × ${f(EFFICIENCY)} = ${f(K)} ${T.kwh}`); setText('gap', T.gap(f(gap(n, clock), true)));
      setText('quantity', String(n)); for (const q of ['result', 'quantity']) atr(q, 'aria-live', H.waiting() ? 'polite' : 'off');   // the screen reader stays silent during the demo
      atr('quantity', 'aria-label', T.item(n)); props('fewer', 'disabled', n <= 1); props('many', 'disabled', n >= MOST_MANY); props('plusFour', 'disabled', n >= MOST_MANY); setText('panel-note', n >= MOST_MANY ? T.filled : T.panelNote);
      if (old.plan !== n) { old.plan = n; plan.forEach((e, i) => { e.className = (i & 1 ? 8 : 0) + 7 - (i >> 1) >= 0 && i < n ? (i < 8 ? 'present' : 'fresh') : ''; e.style.gridArea = `${(i & 1) + 1} / ${8 - (i >> 1)}`; }); }
      const sq = H.waiting() ? clock : Math.round(E.clock * 2) / 2; if (document.activeElement !== el.clock || !H.waiting()) props('clock', 'value', String(sq)); old['soat.value'] = el.clock.value; const sf = `${((+el.clock.value - HOURS.min) / (HOURS.max - HOURS.min) * 100).toFixed(1)}%`; if (old.sf !== sf) { old.sf = sf; el.clock.style.setProperty('--f', sf); }
      setText('hours-count', `${f(clock)} ${T.hoursB}`); atr('clock', 'aria-valuetext', `${f(clock)} ${T.hoursB}`);
      const o = String(Math.round(H.uGoal() * 100)); if (!H.isDragging() && el.sunSlot.value !== o) el.sunSlot.value = o; const g = Math.max(0, Math.round(elevation)); setText('high', `${g}°`); atr('sunSlot', 'aria-valuetext', `${T.sun}: ${Math.round(height(H.uGoal()))}°`);
      setText('now', `≈ ${f(Math.round(L.kw * 10) / 10)} ${T.kw}`); setText('shadowOf', elevation < .5 ? T.hasSet : L.flank ? T.behindRoof : L.shadow < .02 ? T.shadowOff : T.shadow(Math.round(L.shadow * 100)));
      const opening = H.isOpen(); setText('opening', opening ? T.close : T.opening); atr('opening', 'aria-pressed', String(opening)); setText('t-panel', `${f(N)} ${T.kw}`);
      const k = H.waiting(); setText('hint', T.M[k || 'film']); for (const [q, t] of [['panel', 'plusFour'], ['house', 'opening'], ['noon', 'noon'], ['sundown', 'dusk']]) { const y = String(k === q); if (old['i' + t] !== y) { old['i' + t] = y; el[t].classList.toggle('queue', k === q); } }
      for (const [t, p, x] of place) { const s = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`, e = el[t]; e.style.transform = s; const a = x.toFixed(2); if (old['o' + t] !== a) { old['o' + t] = a; e.style.opacity = a; e.style.visibility = x > .01 ? 'visible' : 'hidden'; } }
    },
  };
}
