// Waybill: the file, a track of 25 chunks, the tally and one main button. Every number comes from the model
import { TEXT, LINK } from './text.js';
import { CHUNKS, CHUNK_MB, FILE_MB } from './track.js';

const el = (parent, kind, className, text, props = {}) => { const e = document.createElement(kind);
  if (className) e.className = className;
  if (text) e.textContent = text;
  for (const k in props) e.setAttribute(k, props[k]);
  parent.append(e);
  return e; };
const write = (e, m) => { if (e.textContent !== m) e.textContent = m;
  }, className = (e, n, b) => { if (e.classList.contains(n) !== !!b) e.classList.toggle(n, !!b); };
const ENVELOPE = '<svg viewBox="0 0 40 30"><path d="M1 1h38v28H1z"/><path d="M1 1l19 16L39 1M1 29l14-16M39 29L25 13"/></svg>';

export function buildPanel(lang, actions) {
  const T = TEXT[lang], B = document.body; document.title = T.heading;
  const topBar = el(B, 'header', 'topBar'), title = el(topBar, 'h1'); el(title, 'b', '', T.title); el(title, 'span', '', T.section);
  const es = el(topBar, 'p', 'note'); el(es, 'span', 'long', T.note); el(es, 'span', 'short', T.noteShort);

  const x = el(B, 'section', 'letter', '', { 'aria-label': T.panel }), file = el(x, 'div', 'file');
  el(file, 'i', 'icon', '', { 'aria-hidden': 'true' }).innerHTML = ENVELOPE;
  const fm = el(file, 'div', 'fm'); el(fm, 'strong', '', T.file); el(fm, 'span', '', T.fileSize); el(fm, 'em', '', T.sample);

  const tally = el(x, 'div', 'tally'), counter = el(tally, 'p', 'counter'), large = el(counter, 'b', '', '0');
  el(counter, 'span', 'mb', `/ ${FILE_MB} MB`);
  el(counter, 'span', 'remark', T.onServer);
  const tz = el(counter, 'span', 'tz');
  const track = el(tally, 'div', 'track', '', { role: 'progressbar', 'aria-label': T.progressLabel, 'aria-valuemin': 0, 'aria-valuemax': FILE_MB });
  const cell = Array.from({ length: CHUNKS }, () => { const k = el(track, 'i');
    el(k, 'u');
    return k;
    }), marks = Array.from({ length: 6 }, () => el(track, 's', 'mark'));
  const st = el(tally, 'dl', 'st'), row = (n, s) => { const d = el(st, 'div', s);
    el(d, 'dt', '', n);
    return el(d, 'dd');
    }, total = row(T.total, 'total'), kept = row(T.saved, 'kept'), resent = row(T.repeat, 'resent');

  const action = el(x, 'div', 'action'), message = el(action, 'p', 'message', '', { 'aria-live': 'polite', id: 'state' }), btn = el(action, 'div', 'btn');
  const base = el(btn, 'button', 'base', T.begin, { type: 'button', 'aria-describedby': 'state' }), link = el(btn, 'input', 'link', '', { readonly: '', 'aria-label': T.link, value: LINK }), newFile = el(btn, 'button', 'two', T.newFile, { type: 'button' });

  // marks above the scene
  const target = el(B, 'div', 'target', '', { 'aria-hidden': 'true' }); el(target, 'b', '', T.warehouse); const dropLabel = el(target, 'span', '', T.this);
  const ribbon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ribbon.setAttribute('class', 'ribbon');
  ribbon.setAttribute('aria-hidden', 'true');
  ribbon.innerHTML = '<path class="under"/><path class="us"/><path class="tip" d="M-14 -9L3 0L-14 9"/>';
  B.append(ribbon);
  const [under, us, tip] = ribbon.children;
  const gateMark = el(B, 'div', 'gate', '', { 'aria-hidden': 'true' }), ku = el(B, 'div', 'cursor', '', { 'aria-hidden': 'true' }), byHand = el(B, 'div', 'byHand', T.file, { 'aria-hidden': 'true' });

  let timedNote = null, timedUntil = 0, actionName = '', height = 0;
  base.addEventListener('click', () => actions.base(actionName));
  newFile.addEventListener('click', () => actions.newFile());
  link.addEventListener('focus', () => { actions.touch();
    link.select();
    });
  link.addEventListener('click', () => link.select());

  const copyView = (H) => H.copied > 0 && H.copied < 9;
  const stateTextOf = (H, E) => {
    switch (H.phase) {
      case 'home': return E.isDragging ? (E.near ? T.enough : T.drag) : H.foldT < 1.7 ? T.folding : T.home;
      case 'unfold': return T.unfold;
      case 'cutOff': return T.connectionLost(H.conf, H.cuts.at(-1).halfSent);
      case 'upload': return H.cuts.length ? T.resuming(H.cuts.at(-1).mb, H.cuts.at(-1).halfSent) : T.upload;
      case 'track': return T.track;
      case 'station': return T.gathering;
      case 'ready': return copyView(H) ? T.linkCopied : H.cuts.at(-1)?.mb ? T.savedNote(H.cuts.at(-1).mb, H.lost) : T.ready;
      default: return T.returning;
    }
  };
  const buttonStateOf = (H) => {   // [action, text, disabled]
    switch (H.phase) {
      case 'home': return H.foldT < 1.8 ? ['', T.goBack, true] : ['begin', T.begin, false];
      case 'unfold': return ['', T.wait, true];
      case 'upload': return ['cutLink', T.cutLink, false];
      case 'cutOff': return ['resume', T.resume, false];
      case 'ready': return ['duplicate', copyView(H) ? T.copiedLabel : T.duplicate, false];
      case 'goBack': return ['', T.goBack, true];
      case 'station': return ['', T.assembling, true];
      default: return ['', T.arrived, true];
    }
  };

  return {
    x, base, link, T,
    say(k, s = 3.2) { timedNote = T[k]; timedUntil = performance.now() + s * 1000; }, clean() { timedNote = null; },
    async copyLink() {
      try { await navigator.clipboard.writeText(LINK); return true; } catch { /* the way below */ }
      link.focus(); link.select(); try { return document.execCommand('copy'); } catch { return false; }
    },
    // H: what is shown, E: places on the screen
    update(H, E) {
      const b = H.phase, away = b === 'goBack' || b === 'home', conf = away ? 0 : H.conf, savedOne = away || !H.cuts.length ? 0 : H.cuts.at(-1).mb, q = b === 'upload' || b === 'cutOff' ? H.partMb : 0;
      write(large, String(conf));
      cell.forEach((k, i) => { const t = i * CHUNK_MB < conf, f = !t && i * CHUNK_MB === conf ? q / CHUNK_MB : 0, s = `scaleX(${t ? 1 : f.toFixed(3)})`;
        className(k, 'present', t);
        className(k, 'savedOne', t && (i + 1) * CHUNK_MB <= savedOne);
        if (k.firstChild.style.transform !== s) k.firstChild.style.transform = s; });
      if (track.getAttribute('aria-valuenow') !== String(conf)) { track.setAttribute('aria-valuenow', conf);
        track.setAttribute('aria-valuetext', `${conf} MB, ${T.chunk(conf / CHUNK_MB)}`); }
      marks.forEach((e, i) => { const k = away ? null : H.cuts[i]; className(e, 'present', k && k.a > .1); if (k) e.style.left = k.mb + '%'; });
      write(total, `${T.num(away ? 0 : H.total)} MB`);
      write(resent, `${T.num(away ? 0 : H.lost)} MB`);
      write(kept, `${savedOne} MB`);
      className(st, 'hasCuts', !away && H.cuts.length);
      write(tz, H.speedNow > 0 ? T.speed(H.speedNow) : '');
      className(x, 'isCut', b === 'cutOff');
      className(x, 'ready', b === 'ready');
      const [n, m, disabled] = buttonStateOf(H);
      actionName = n;
      write(base, m);
      if (base.getAttribute('aria-disabled') !== String(disabled)) base.setAttribute('aria-disabled', disabled);
      className(base, 'danger', n === 'cutLink'); className(base, 'clicked', E.clicked); className(base, 'completed', n === 'duplicate' && copyView(H));
      if (timedNote && performance.now() > timedUntil) timedNote = null; write(message, timedNote && !E.demo ? timedNote : stateTextOf(H, E));

      const home = b === 'home' && H.foldT > 1.75, line = home && E.hint && E.ns.inside;
      className(target, 'present', home && E.ns.inside);
      className(target, 'near', E.near);
      target.style.transform = `translate(${E.ns.x}px,${E.ns.y}px)`;
      dropLabel.hidden = !E.isDragging;
      className(ribbon, 'present', line);
      if (line) {
        const a = E.glowK, z = E.tip, upright = Math.abs(z.x - a.x) < Math.abs(z.y - a.y), cx = upright ? z.x : (a.x + z.x) / 2, cy = upright ? (a.y + z.y) / 2 : Math.min(a.y, z.y) - Math.abs(z.x - a.x) * .1, d = `M${a.x} ${a.y}Q${cx} ${cy} ${z.x} ${z.y}`;
        under.setAttribute('d', d);
        us.setAttribute('d', d);
        tip.setAttribute('transform', `translate(${z.x} ${z.y}) rotate(${Math.atan2(z.y - cy, z.x - cx) * 57.3})`);
      }
      className(gateMark, 'present', E.dv); if (E.dv) { write(gateMark, T.mark(E.dv.mb)); gateMark.style.transform = `translate(${E.dv.x}px,${E.dv.y}px)`; }
      className(ku, 'present', E.ku); if (E.ku) { ku.style.transform = `translate(${E.ku.x}px,${E.ku.y}px)`; className(ku, 'press', E.ku.press); }
      className(byHand, 'present', E.byHand); if (E.byHand) byHand.style.transform = `translate(${Math.min(E.byHand.x, innerWidth - 165)}px,${E.byHand.y}px)`;
      const h = x.offsetHeight; if (h !== height) { height = h; return true; } return false;
    },
  };
}
