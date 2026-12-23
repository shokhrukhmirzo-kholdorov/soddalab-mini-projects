// Interface: name of the recording at the top, strip, edges and the main action at the bottom
import { H, B, D, action, phase, moveEdge, can, silence, touched, MIN_CLIP } from './state.js';
import { SAMPLE } from './sample.js';
import { openFile, takeMp3 } from './files.js';
import { sound } from './playback.js';
import { buildStrip, minute } from './strip.js';
import { ease } from '../shared/utils.js';

const IK = { play: 'M8 5.2v13.6L19 12z', halt: 'M7 6h3.6v12H7zM13.4 6H17v12h-3.6z', file: 'M4 6.5h5.2l1.8 2H20v10H4z' };
const ik = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[n]}"/></svg>`;
const HTML = (T) => `
  <header>
    <h1>${T.head}</h1><p class="recording"><b data-title></b><span data-uz></span><em data-mark></em></p>
    <button type="button" class="side" data-specimen hidden>${T.specimen}</button>
    <button type="button" class="side" data-opening>${ik('file')}<span>${T.opening}</span></button>
  </header>
  <span class="tag" data-ya aria-hidden="true"></span><span class="tag" data-yb aria-hidden="true"></span>
  <section class="deck" aria-label="${T.head}">
    <p class="state" role="status"><b data-heading></b><span data-note></span></p>
    <div class="strip" role="group" aria-label="${T.strip}"><canvas aria-hidden="true"></canvas>
      <div class="handle a absent" role="slider" tabindex="0" aria-label="${T.clipStart}"><i></i></div>
      <div class="handle b absent" role="slider" tabindex="0" aria-label="${T.clipEnd}"><i></i></div></div>
    <button type="button" class="play" data-play aria-label="${T.listen}">${ik('play')}</button>
    <dl><div><dt>${T.startLabel}</dt><dd data-a></dd></div><div><dt>${T.ending}</dt><dd data-b></dd></div><div class="clip"><dt>${T.clip}</dt><dd data-p></dd></div></dl>
    <div class="actions"><button type="button" class="two" data-two></button><button type="button" class="main" data-main></button></div>
  </section>
  <div class="curtain" hidden>${T.curtain}</div><input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac,.opus" hidden data-file>`;

export function buildUi(T) {
  const formatNumber = (t) => t.toFixed(1).replace('.', T.comma), U = document.createElement('main'); U.id = 'editor'; U.innerHTML = HTML(T); document.body.append(U);
  const e = (n) => U.querySelector(`[data-${n}]`), E = Object.fromEntries(['title', 'uz', 'mark', 'specimen', 'opening', 'ya', 'yb', 'heading', 'note', 'play', 'a', 'b', 'p', 'two', 'main', 'file'].map((n) => [n, e(n)]));
  const handles = { a: U.querySelector('.a'), b: U.querySelector('.b') }, strip = U.querySelector('.strip'), F = E.file, header = U.querySelector('header'), deck = U.querySelector('.deck'), numbers = U.querySelector('dl'), scene3d = document.getElementById('stage');
  scene3d.setAttribute('role', 'img'); scene3d.setAttribute('aria-label', T.stage);
  const write = (x, m) => { if (x._m !== m) { x._m = m; x.textContent = m; } }, attr = (x, n, q) => { if (x.getAttribute(n) !== String(q)) x.setAttribute(n, q); };
  write(E.title, H.z.title || T.sampleTitle); write(E.mark, T.sampleMark); write(E.heading, T.phase[0]); write(E.note, T.note[0]); write(E.main, T.openSample);   // gives the right height from the very first frame
  const L = buildStrip(strip); let mainA = null, secondA = null;

  // ---------- actions ----------
  const selectFile = () => { touched(); F.click(); };
  E.opening.onclick = selectFile; E.specimen.onclick = () => action.openSample(); F.onchange = () => { const f = F.files[0]; F.value = ''; openFile(f); };
  E.play.onclick = () => action.listening(); E.main.onclick = () => mainA?.(); E.two.onclick = () => secondA?.();
  const xT = (ev) => ev.clientX - strip.getBoundingClientRect().left;
  for (const n of ['a', 'b']) {
    const t = handles[n]; let q = null;
    t.addEventListener('pointerdown', (ev) => { if (!can()) return; ev.preventDefault(); t.focus({ preventScroll: true }); touched(); t.setPointerCapture(ev.pointerId); q = xT(ev) - L.X(H[n]); H.drag = n; });
    t.addEventListener('pointermove', (ev) => { if (q !== null) moveEdge(n, L.time(xT(ev) - q)); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(k, () => { q = null; if (H.drag === n) H.drag = null; });
    t.addEventListener('keydown', (ev) => {
      const k = { ArrowLeft: -.1, ArrowDown: -.1, ArrowRight: .1, ArrowUp: .1, PageDown: -5, PageUp: 5 }[ev.key], present = k || ev.key === 'Home' || ev.key === 'End'; if (!present || !can()) return;
      ev.preventDefault(); touched(); const now = H.smooth ? H.smooth[n] : H[n];
      moveEdge(n, k ? now + k * (ev.shiftKey && Math.abs(k) < 1 ? 10 : 1) : ev.key === 'Home' ? 0 : H.z.D);
    });
  }
  addEventListener('keydown', (ev) => { if (ev.key === ' ' && !ev.target.closest?.('button,input')) { ev.preventDefault(); action.listening(); } });
  // dropping a file. The curtain does not get stuck even when the drag is cancelled and no dragleave arrives
  const tq = U.querySelector('.curtain'), hasFiles = (ev) => [...(ev.dataTransfer?.types || [])].includes('Files'); let within = 0, clock = 0;
  const hide = () => { within = 0; clearTimeout(clock); tq.hidden = true; }, keepAlive = () => { clearTimeout(clock); clock = setTimeout(hide, 900); };
  addEventListener('dragenter', (ev) => { if (hasFiles(ev)) { ev.preventDefault(); within++; tq.hidden = false; keepAlive(); } });
  addEventListener('dragleave', (ev) => { if (hasFiles(ev) && --within <= 0) hide(); });
  addEventListener('dragover', (ev) => { if (hasFiles(ev)) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; tq.hidden = false; keepAlive(); } });
  addEventListener('drop', (ev) => { if (!hasFiles(ev)) return; ev.preventDefault(); hide(); openFile(ev.dataTransfer.files[0]); });

  // which two actions this stage shows: [text, action, enabled]
  function actions(b, v, sk, present, op) {
    if (H.busy === 'opening') return [[T.isOpening, null, false], null];
    const canSuggest = H.z.specimen && B.manual && !H.smooth && (Math.abs(H.a - SAMPLE.a) > .05 || Math.abs(H.b - SAMPLE.b) > .05);
    switch (b) {
      case 0: return [[T.openSample, action.openSample, true], [T.ownFile, selectFile, true]];
      case 1: return [[T.growing, null, false], null];
      case 2: return [[T.listenEnd, action.ending, op], canSuggest && op ? [T.recommendation, action.recommendation, op] : [T.cut, action.cut, op]];
      case 3: return present ? [[T.cutSilence(formatNumber(sk.uz)), action.trimSilence, op], [T.cutPresent, action.cut, op]] : [[T.cut, action.cut, op], [T.listenEnd, action.ending, op]];
      case 4: return [[T.trimming, null, false], null];
      default: return [[H.busy ? T.encoding(Math.round((H.percent || 0) * 100)) : T.take, takeMp3, !H.busy && v > D.cassette + 2.6], [T.again, action.again, !H.busy]];
    }
  }
  const xy = {}; let placeK = null; addEventListener('resize', () => { placeK = null; });
  return {
    U, place: () => { placeK ??= { y0: header.getBoundingClientRect().bottom, y1: deck.getBoundingClientRect().top }; return placeK; },
    update(v, s, tag) {
      const b = phase(v), sk = silence(), present = sk.uz >= .3 && sk.t > H.A + MIN_CLIP, play = sound.pos() !== null, op = can() && !H.busy, trail = T.note, x = H.message;
      write(E.title, H.z.title || T.sampleTitle); write(E.uz, minute(H.z.D + .001)); write(E.mark, H.z.specimen ? T.sampleMark : T.ownMark); if (E.specimen.hidden !== H.z.specimen) E.specimen.hidden = H.z.specimen;
      U.classList.toggle('error', !!x); write(E.heading, T.phase[b]);
      const end = B.manual ? H.smooth?.b ?? H.B : SAMPLE.c;
      write(E.note, x ? T.error[x.keys] : H.file && b === 5 ? trail.ready(H.file.title, Math.round(H.file.bytes / 1024)) : b === 3 ? (present ? trail.silence(formatNumber(sk.uz)) : trail.silenceOff) : b === 4 ? trail[4](formatNumber(end - H.A)) : trail[b]);
      write(E.a, `${formatNumber(H.A)} ${T.s}`); write(E.b, `${formatNumber(H.B)} ${T.s}`); write(E.p, `${formatNumber((Math.round(H.B * 10) - Math.round(H.A * 10)) / 10)} ${T.s}`);
      const [A, I] = actions(b, v, sk, present, op), pressing = s.live && B.manual ? 0 : ease(D.take - .25, D.take - .1, v) * (1 - ease(D.take + .15, D.take + .4, v));
      write(E.main, A[0]); mainA = A[1]; E.main.disabled = !A[2]; E.main.classList.toggle('pressed', pressing > .5);
      E.two.classList.toggle('absent', !I); if (I) write(E.two, I[0]); secondA = I?.[1] ?? null; E.two.disabled = !I?.[2];
      const ci = play ? 'halt' : 'play'; if (E.play._i !== ci) { E.play._i = ci; E.play.innerHTML = ik(ci); attr(E.play, 'aria-label', play ? T.pauseLabel : T.listen); } E.play.disabled = !op;
      for (const n of ['a', 'b']) {
        const t = handles[n], q = n === 'a' ? H.A : H.B, px = L.X(q); if (xy[n] !== px) { xy[n] = px; t.style.transform = `translateX(${px.toFixed(1)}px)`; }
        t.classList.toggle('absent', v < D.plane + .1); const ko = ease(D.plane + .1, D.plane + .6, v).toFixed(2); if (t._k !== ko) { t._k = ko; t.style.opacity = ko; } t.classList.toggle('active', H.drag === n); attr(t, 'aria-disabled', !op);
        attr(t, 'aria-valuemin', n === 'a' ? 0 : (H.A + MIN_CLIP).toFixed(1)); attr(t, 'aria-valuemax', (n === 'a' ? H.B - MIN_CLIP : H.z.D).toFixed(1)); attr(t, 'aria-valuenow', q.toFixed(1)); attr(t, 'aria-valuetext', T.aria(formatNumber(q)));
        const y = E['y' + n], w = tag[n], k = w ? 1 : 0; if (y._k !== k) { y._k = k; y.style.opacity = k; } if (w) { write(y, `${formatNumber(q)} ${T.s}`); y.style.transform = `translate(${w.x.toFixed(1)}px,${w.y.toFixed(1)}px) translateX(${n === 'a' ? '-100%' : '0'})`; }
      }
      const seam = (ease(0, .5, v) * (1 - ease(34.9, 35.8, v))).toFixed(2); if (strip._c !== seam) { strip._c = seam; strip.style.opacity = numbers.style.opacity = seam; }   // keeps the numbers and the strip from jumping at the seam of the loop
      L.draw(v, sk);
    },
  };
}
