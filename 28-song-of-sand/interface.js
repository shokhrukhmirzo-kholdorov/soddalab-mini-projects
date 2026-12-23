// Player panel: real HTML. Reads from the state, writes to the actions
import { overview } from './state.js';
import { DURATION, ALBUMS } from './song.js';
import { TEXT, timeText } from './texts.js';
import { buildActions } from './actions.js';

const el = (kind, className, props = {}, ...inside) => { const e = document.createElement(kind); if (className) e.className = className; for (const k in props) e.setAttribute(k, props[k]); e.append(...inside); return e; };
const svg = (path) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = path; return s; };
const PICTURE = {
  playback: '<path d="M7 4.6v14.8c0 .8.9 1.3 1.6.8l11-7.4c.6-.4.6-1.2 0-1.6l-11-7.4c-.7-.5-1.6 0-1.6.8z"/>',
  pause: '<rect x="5.5" y="4" width="4.6" height="16" rx="1.2"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.2"/>',
  ring: '<path d="M12 4.2a7.8 7.8 0 1 0 7.8 7.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 .9 16 4.2 12 7.6z"/>',
  sound: '<path d="M3 9v6h4l5 4.4V4.6L7 9z"/><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.8 5.9a8.6 8.6 0 0 1 0 12.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
};
const SIDE = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

export function buildInterface({ lang, H, sound }) {
  const M = TEXT[lang]; document.title = M.heading;
  const message = el('p', 'message', { role: 'alert' }); let xT = 0;
  const say = (m) => { message.textContent = m; message.classList.add('isSet'); clearTimeout(xT); xT = setTimeout(() => message.classList.remove('isSet'), 4600); };
  const close = () => { clearTimeout(xT); message.classList.remove('isSet'); }, Z = buildActions(H, sound, M, say, close);

  // ---------- albums ----------
  const album = el('div', 'albums', { role: 'radiogroup', 'aria-label': M.albums }), AT = {};
  for (const n of ALBUMS) {
    const t = AT[n] = el('button', 'album ' + n, { type: 'button', role: 'radio', 'aria-label': `${M.album[n][0]}: ${M.album[n][1]}` }, el('i', 'cover'), el('span', '', {}, M.album[n][0]));
    t.onclick = () => Z.album(n); album.append(t);
  }
  album.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation();
    const n = ALBUMS[(ALBUMS.indexOf(H.albumName) + d + ALBUMS.length) % ALBUMS.length]; Z.album(n); AT[n].focus();
  });
  const head = el('header', 'head', {}, el('h1', '', {}, M.player), album);

  // ---------- panel ----------
  const playback = el('button', 'playback', { type: 'button' }, svg(PICTURE.playback)), name = el('strong', 'name'), note = el('span', 'note'), now = el('output', 'current'), total = el('span', 'total', {}, timeText(DURATION));
  const canvas = el('canvas', 'waves', { 'aria-hidden': 'true' }), seekBar = el('input', 'seekBar', { type: 'range', min: 0, max: DURATION, step: .1, 'aria-label': M.time });
  const bA = el('button', 'flag A', { type: 'button', role: 'slider', 'aria-label': M.pointA }, el('b', '', {}, 'A')), bB = el('button', 'flag B', { type: 'button', role: 'slider', 'aria-label': M.pointB }, el('b', '', {}, 'B'));
  const track = el('div', 'timeline', {}, canvas, seekBar, bA, bB);
  const tA = el('button', 'mark', { type: 'button', 'aria-label': M.setA }, el('b', '', {}, 'A'), el('span')), tB = el('button', 'mark', { type: 'button', 'aria-label': M.setB }, el('b', '', {}, 'B'), el('span'));
  const tk = el('button', 'looped', { type: 'button' }, svg(PICTURE.ring), el('span', '', {}, M.looped)), white = el('button', 'clearButton', { type: 'button', 'aria-label': M.clearMarks, title: M.clearMarks }, svg(PICTURE.x));
  const volumeBar = el('input', 'volumeBar', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': M.sound }), ov = el('label', 'sound', {}, svg(PICTURE.sound), volumeBar), hintLine = el('p', 'hints', { 'aria-live': 'polite' });
  const panel = el('section', 'panel', { 'aria-label': M.player }, playback, el('div', 'albumName', {}, name, note), el('div', 'clock', {}, now, total), track, el('div', 'marks', {}, tA, tB, tk, white), ov, hintLine, el('small', 'sample', {}, M.sample), message);
  document.body.append(head, panel); document.body.append(el('p', 'buttons', {}, M.shortcuts));

  playback.onclick = () => Z.playback(); tA.onclick = () => Z.A(); tB.onclick = () => Z.B(); tk.onclick = () => Z.looped(); white.onclick = () => Z.clearMarks(); volumeBar.oninput = () => Z.loudness(volumeBar.value / 100);
  let latest = 0, late = 0, isDragging = false;                       // while dragging, playback moves every 90 ms
  seekBar.oninput = () => {
    isDragging = true; clearTimeout(late); const isSet = performance.now() - latest > 90 || !H.playback; if (isSet) { latest = performance.now(); Z.seek(+seekBar.value); }
    late = setTimeout(() => { if (!isSet) Z.seek(+seekBar.value); isDragging = false; }, 100);
  };
  seekBar.addEventListener('keydown', (e) => { const d = SIDE[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); Z.seek(H.p + d * (e.shiftKey ? 1 : 5)); } });

  // ---------- dragging the A and B flags ----------
  const makeDraggable = (b, n) => {
    let isSet = null, grabOffset = 0; const place = (x) => { const r = track.getBoundingClientRect(); return (x - r.left) / r.width * DURATION; };
    b.addEventListener('pointerdown', (e) => { H.takeOver(); if (H[n] === null) return; b.setPointerCapture(e.pointerId); grabOffset = place(e.clientX) - H[n]; isSet = H[n]; b.classList.add('held'); });
    b.addEventListener('pointermove', (e) => {
      if (isSet === null) return; H.takeOver(); isSet = Math.min(DURATION, Math.max(0, place(e.clientX) - grabOffset)); H.dragged = [n, isSet];
      const invalid = n === 'B' ? isSet < H.A + .5 : H.B !== null && isSet > H.B - .5; b.classList.toggle('invalid', invalid); if (!invalid) Z[n](isSet);
    });
    const endDrag = () => { if (isSet === null) return; const t = isSet; isSet = null; H.dragged = null; b.classList.remove('held', 'invalid'); if (Math.abs(t - H[n]) > .05) Z[n](t); };
    b.addEventListener('pointerup', endDrag); b.addEventListener('pointercancel', endDrag);
    b.addEventListener('keydown', (e) => { const d = { ...SIDE, PageUp: 10, PageDown: -10 }[e.key]; if (!d || H[n] === null) return; e.preventDefault(); e.stopPropagation(); Z[n](H[n] + d * (e.shiftKey ? .1 : 1)); });
  };
  makeDraggable(bA, 'A'); makeDraggable(bB, 'B');

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), shortcuts = e.target.closest?.('button');
    if (k === ' ') { if (!shortcuts) { e.preventDefault(); if (!e.repeat) Z.playback(); } return; }
    if ((k === 'arrowright' || k === 'arrowleft') && e.target !== volumeBar) { e.preventDefault(); Z.seek(H.p + (k === 'arrowright' ? 5 : -5)); return; }
    if (e.repeat) return; if (k === 'a') Z.A(); else if (k === 'b') Z.B(); else if (k === 'l') Z.looped();
  });

  // ---------- wave: the real level of the song, drawn as sand dunes ----------
  const x2 = canvas.getContext('2d'); let W = 0, B = 0, T = null, tn = '', trailOf = '';
  const resize = () => { const d = Math.min(3, devicePixelRatio || 1), w = track.getBoundingClientRect().width, b = canvas.clientHeight; if (w === W && b === B && canvas.width === Math.round(W * d)) return; W = w; B = b; canvas.width = Math.round(W * d); canvas.height = Math.round(B * d); x2.setTransform(d, 0, 0, d, 0, 0); tn = ''; };
  const drawWave = (h) => {
    const k = [h.albumName, Math.round(h.p * W / DURATION * 2), h.A, h.B, h.looped, W].join(); if (k === trailOf && tn) return; trailOf = k;
    if (tn !== h.albumName + W) { tn = h.albumName + W; const q = overview(h.albumName, Math.max(40, Math.floor(W / 3))); T = q.map((v, i) => (q[Math.max(0, i - 1)] + 2 * v + q[Math.min(q.length - 1, i + 1)]) / 4); }
    const n = T.length, X = (t) => t / DURATION * W, path = () => { x2.beginPath(); x2.moveTo(0, B); for (let i = 0; i < n; i++) x2.lineTo((i + .5) / n * W, B - 3 - (B - 8) * Math.pow(T[i], 1.35)); x2.lineTo(W, B); x2.closePath(); };
    x2.clearRect(0, 0, W, B); path(); x2.fillStyle = '#7d4038'; x2.fill(); x2.save(); x2.clip(); x2.fillStyle = '#ff8648'; x2.fillRect(0, 0, X(h.p), B);
    if (h.A !== null && h.B !== null) { x2.fillStyle = '#ffc93f'; x2.fillRect(X(h.A), 0, X(h.B) - X(h.A), B); x2.fillStyle = '#fff0b8'; if (h.p > h.A) x2.fillRect(X(h.A), 0, X(Math.min(h.p, h.B)) - X(h.A), B); } x2.restore();
    x2.fillStyle = '#ffc93f'; for (const t of [h.A, h.B]) if (t !== null) x2.fillRect(X(t) - 1, 0, 2, B); if (h.looped) x2.fillRect(X(h.A), 0, X(h.B) - X(h.A), 3);
    const px = X(h.p); x2.fillStyle = '#fff6ea'; x2.fillRect(px - 1, 0, 2, B); x2.beginPath(); x2.arc(Math.min(W - 6, Math.max(6, px)), B - 7, 6, 0, 7); x2.fill();
  };
  new ResizeObserver(() => { resize(); if (T) drawWave(H); }).observe(track);

  // ---------- every frame: only what changed is written ----------
  const old = {}, put = (k, v, f) => { if (old[k] !== v) { old[k] = v; f(v); } };
  const flag = (b, n, t) => {
    put('k' + n, t === null, (y) => { b.hidden = y; }); if (t === null) return; const x = t / DURATION * W; put('x' + n, Math.round(x * 2) / 2, (v) => { b.style.transform = `translateX(${v}px)`; });
    put('f' + n, n === 'A' ? x < 40 : x > W - 40, (v) => b.classList.toggle('flipped', v));
    put('v' + n, t, (v) => { for (const [k, q] of [['min', 0], ['max', DURATION], ['now', v.toFixed(1)], ['text', timeText(v, true)]]) b.setAttribute('aria-value' + k, q); });
  };
  const placeText = (t) => timeText(t, Math.abs(t - Math.round(t)) > .04);
  function update(h) {
    const wait = sound.waiting, S = h.dragged, v = h.v, press = (a) => !h.manual && v > a && v < a + .45; if (!W) resize();
    put('albumName', h.albumName, (n) => { name.textContent = M.album[n][1]; note.textContent = lang === 'en' ? '“' + M.album[n][0] + '”' : '«' + M.album[n][0] + '»'; for (const k in AT) { AT[k].setAttribute('aria-checked', k === n); AT[k].tabIndex = k === n ? 0 : -1; } });
    put('playback', h.playback, (y) => { playback.replaceChildren(svg(y ? PICTURE.pause : PICTURE.playback)); playback.setAttribute('aria-label', y ? M.pause : M.playback); }); put('wait', wait, (y) => playback.classList.toggle('wait', y));
    put('p', timeText(h.p), (t) => { now.textContent = t; seekBar.setAttribute('aria-valuetext', t); }); if (!isDragging) put('s', h.p.toFixed(1), (t) => { seekBar.value = t; });
    flag(bA, 'A', S?.[0] === 'A' ? S[1] : h.A); flag(bB, 'B', S?.[0] === 'B' ? S[1] : h.B);
    put('A', h.A === null ? M.aNote : placeText(h.A), (t) => { tA.lastChild.textContent = t; }); put('B', h.B === null ? M.bNote : placeText(h.B), (t) => { tB.lastChild.textContent = t; });
    put('Ab', h.A !== null, (y) => { tA.classList.toggle('isSet', y); white.disabled = !y; }); put('Bb', h.B !== null, (y) => tB.classList.toggle('isSet', y));
    put('ta', h.looped, (y) => { tk.setAttribute('aria-pressed', y); tk.lastChild.textContent = y ? M.openRing : M.looped; }); put('volumeBar', Math.round(h.loudness * 100), (y) => { volumeBar.value = y; volumeBar.style.setProperty('--q', y + '%'); });
    put('b1', press(4.1), (y) => playback.classList.toggle('pressed', y)); put('b2', press(10.8), (y) => tA.classList.toggle('pressed', y)); put('b3', press(15.4), (y) => tB.classList.toggle('pressed', y)); put('b4', press(21) || press(28.2), (y) => tk.classList.toggle('pressed', y));
    const mh = M.hints, n = h.phase, m = wait ? M.ready(Math.round(sound.progress * 100)) : !h.manual ? mh.film : !h.playback ? (h.begun ? mh.pause : mh.begin) : n <= 1 ? mh.a : n === 2 ? mh.b : n === 3 ? mh.looped : n === 4 ? mh.openRing : mh.end;
    put('hintLine', m, (t) => { hintLine.textContent = t; }); drawWave(h);
  }
  // space left for the scene: the panel is below or at the side
  const center = () => { const r = panel.getBoundingClientRect(), side = r.height > innerHeight * .7; return side ? { x: r.left / innerWidth / 2, y: .5, w: r.left / innerWidth, h: 1 } : { x: .5, y: r.top / innerHeight / 2, w: 1, h: r.top / innerHeight }; };
  return { update, center, Z, say, M, resize };
}
