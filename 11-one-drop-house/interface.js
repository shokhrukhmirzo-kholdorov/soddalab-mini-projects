// Interface: made to look like the title block of a drawing. A stage ruler, the controls and the computed dimensions.
import { LANG } from '../shared/engine.js';
import { STONES, WINDOWS } from './glsl.js';
import { HOUSE_HEIGHT, SURFACE } from './plan.js';

const EN = LANG === 'en', L = (uz, en) => (EN ? en : uz), COARSE = matchMedia('(pointer: coarse)').matches;
const TITLE = EN ? ['Catch the drop', 'Press the paper', COARSE ? 'Raise the walls' : 'Scroll down', 'Turn the corner', 'Choose the material', 'Step inside'] : ['Tomchini tuting', 'Qog‘ozni bosing', COARSE ? 'Devorni ko‘taring' : 'Pastga suring', 'Burchakni burang', 'Materialni tanlang', 'Uyga kiring'];
const HINTS = COARSE
  ? (EN ? ['Drag your finger, then tap where the drop should fall.', 'The ink spreads and draws the plan.', 'Swipe up: the walls rise. Swipe back: they sink.', 'Drag sideways to turn the house.', 'Pick a stone and a glass.', 'Tap the house or the button.']
    : ['Barmoqni suring, keyin tomchi tushadigan joyni bosing.', 'Siyoh tarqalib, uy rejasini chizmoqda.', 'Yuqoriga suring: devorlar ko‘tariladi. Qaytarsangiz, pasayadi.', 'Uyni burish uchun yonga suring.', 'Tosh va oynani tanlang.', 'Uyni yoki tugmani bosing.'])
  : (EN ? ['Move the cursor, then click where the drop should fall.', 'The ink spreads and draws the plan.', 'Scroll down: the walls rise. Scroll up: they sink.', 'Drag sideways to turn the house.', 'Pick a stone and a glass.', 'Click the house or the button.']
    : ['Kursorni siljiting, keyin tomchi tushadigan joyni bosing.', 'Siyoh tarqalib, uy rejasini chizmoqda.', 'G‘ildirakni aylantiring: devorlar ko‘tariladi. Qaytarsangiz, pasayadi.', 'Uyni burish uchun yonga sudrang.', 'Tosh va oynani tanlang.', 'Uyni yoki tugmani bosing.']);
const INDOOR = [L('Siz chizma ichidasiz', 'You are inside the drawing'), COARSE ? L('Atrofga qarash uchun suring.', 'Swipe to look around.') : L('Atrofga qarash uchun sudrang.', 'Drag to look around.')], ASSEMBLE = L('Uy tomchiga yig‘ilmoqda', 'The house folds into a drop');

const el = (kind, props = {}, ...inside) => { const e = document.createElement(kind); for (const k in props) if (k === 'text') e.textContent = props[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]); else e.setAttribute(k, props[k]); e.append(...inside); return e; };
const count = (x, n = 1) => { const s = x.toFixed(n); return EN ? s : s.replace('.', ','); };
const write = (e, m) => { if (e.textContent !== m) e.textContent = m; };

export function buildInterface({ T, B, F }) {
  const head = el('header', { class: 'head' }, el('h1', { text: L('Bir tomchi me’morchilik', 'Architecture from a single drop') }), el('p', { class: 'mark', text: L('Namunaviy loyiha', 'Sample project') }));
  const skip = el('button', { type: 'button', class: 'skip', text: L('To‘g‘ri uyga', 'Skip to the house'), onclick: () => T.toPhase(5) });
  // stage ruler: six segments, like a scale bar
  const segments = TITLE.map((n, i) => { const f = el('i'), b = el('button', { type: 'button', 'aria-label': `${i + 1}. ${n}`, title: n, onclick: () => T.toPhase(i) }, el('span', { class: 'path' }, f), el('b', { text: String(i + 1) })); return { b, f }; });
  const stageRuler = el('nav', { class: 'stageRuler', 'aria-label': L('Bosqichlar', 'Stages') }, ...segments.map((x) => x.b));
  const title = el('h2'), path = el('p', { class: 'hint' }), text = el('div', { class: 'text' }, title, path);

  const fall = el('button', { type: 'button', class: 'action', text: L('Tomchini tushirish', 'Let the drop fall'), onclick: () => T.lower() });
  const slider = (n, min, max, step, unit, fn) => { const r = el('input', { type: 'range', min, max, step, 'aria-label': n }), o = el('output'); r.addEventListener('input', () => fn(+r.value)); return { q: el('label', { class: 'slider' }, el('span', { text: n }), r, o), r, o, unit }; };
  const sB = slider(L('Devor balandligi', 'Wall height'), 0, HOUSE_HEIGHT.toFixed(1), .1, ' m', (x) => T.height(x)), sG = slider(L('Burchak', 'Angle'), -40, 40, 1, '°', (x) => T.swivel(x));
  const choosing = (kind, heading, R) => {
    const B0 = R.map((x, i) => { const r = el('input', { type: 'radio', name: kind, value: i, 'aria-label': x.title[+EN] }); r.addEventListener('change', () => T.select(kind, i)); r.addEventListener('click', () => T.select(kind, i)); return { r, q: el('label', { class: 'sample', style: `--color:${x.css}` }, r, el('i', { class: kind }), el('span', { text: x.title[+EN] })) }; });
    return { q: el('fieldset', { class: 'choosing' }, el('legend', { text: heading }), ...B0.map((x) => x.q)), B0 };
  };
  const tT = choosing('stone', L('Tosh', 'Stone'), STONES), tO = choosing('pane', L('Oyna', 'Glass'), WINDOWS);
  const enter = el('button', { type: 'button', class: 'action', text: L('Uyga kirish', 'Enter the house'), onclick: () => T.enter() }), assemble = el('button', { type: 'button', class: 'action', text: L('Tomchiga qaytarish', 'Fold into a drop'), onclick: () => T.assemble() });
  const panel = [[fall], [sB.q], [sG.q], [tT.q, tO.q, enter], [assemble]].map((x) => el('div', { class: 'main-action' }, ...x)), action = el('div', { class: 'actions' }, ...panel);
  const cell = (n) => { const o = el('dd'); return { q: el('div', {}, el('dt', { text: n }), o), o }; };
  const kH = cell(L('Balandlik', 'Height')), kB = cell(L('Burchak', 'Angle')), kM = cell(L('Maydon', 'Floor area')); write(kM.o, Math.round(SURFACE) + ' m²');
  const dims = el('dl', { class: 'dimensions' }, kH.q, kB.q, kM.q), sample = el('p', { class: 'sampleNote', text: L('Namunaviy loyiha', 'Sample project') }); dims.append(sample);
  const titleBlock = el('section', { class: 'stamp', 'aria-label': L('Chizma shtampi', 'Drawing title block') }, stageRuler, el('div', { class: 'row' }, text, action, dims));
  document.body.append(head, skip, titleBlock);
  const message = document.getElementById('message'); let panelH = -1, phaseH = -1;

  const resize = () => { document.documentElement.style.setProperty('--titleBlock', titleBlock.offsetHeight + 'px'); };
  const shift = () => { const h = titleBlock.offsetHeight + 12, t = 56; return [0, Math.max(0, (h - t * .5) * .5)]; };
  const update = (s, v, w, h) => {
    const back = v > 34.6, i = back ? 0 : Math.max(0, F.PHASE.findLastIndex((t) => v >= t - .03)), inner = v > 30.4 && !back;
    const p = back ? -1 : v < 4.06 ? 0 : v < 14.97 ? 1 : v < 20.97 ? 2 : v < 28.06 ? 3 : v > 30.4 && v < F.INSIDE + .1 ? 4 : -1;
    if (p !== panelH) { panelH = p; panel.forEach((x, k) => { x.classList.toggle('opened', k === p); x.inert = k !== p; }); }
    write(title, back ? ASSEMBLE : inner ? INDOOR[0] : TITLE[i]); write(path, back ? '' : inner ? INDOOR[1] : HINTS[i]);
    if (i !== phaseH) { phaseH = i; segments.forEach((x, k) => (k === i ? x.b.setAttribute('aria-current', 'step') : x.b.removeAttribute('aria-current'))); if (B.manual) message.textContent = TITLE[i]; }
    const u = back ? w * Math.min(1, (38 - v) / .6) : v, Q = [...F.PHASE, F.INSIDE]; segments.forEach((x, k) => { x.f.style.transform = `scaleX(${Math.min(1, Math.max(0, (u - Q[k]) / (Q[k + 1] - Q[k]))).toFixed(3)})`; });
    const H = Math.min(HOUSE_HEIGHT, h.H), setValueText = (r, m) => { if (r.getAttribute('aria-valuetext') !== m) r.setAttribute('aria-valuetext', m); }; setValueText(sB.r, count(H) + (EN ? ' metres' : ' metr')); setValueText(sG.r, Math.round(T.turnAngle) + (EN ? ' degrees' : ' daraja')); write(kH.o, count(H) + ' m'); write(kB.o, Math.round(T.turnAngle) + '°');
    if (document.activeElement !== sB.r || !B.manual) sB.r.value = H; write(sB.o, count(H) + ' m'); if (document.activeElement !== sG.r || !B.manual) sG.r.value = Math.round(T.turnAngle); write(sG.o, Math.round(T.turnAngle) + '°');
    for (const [q, n] of [[tT, 'stone'], [tO, 'pane']]) q.B0.forEach((x, k) => { const b = k === T.choice[n]; if (x.r.checked !== b) x.r.checked = b; });
    enter.disabled = v < 24.6; skip.classList.toggle('absent', v > 27.9 && v < 36.5); skip.inert = v > 27.9 && v < 36.5;
    if (Math.abs(+(document.documentElement.style.getPropertyValue('--titleBlock').replace('px', '') || 0) - titleBlock.offsetHeight) > 1) resize();
  };
  return { resize, shift, update };
}
