// Visitor: dragging the envelope, cutting and resuming the connection, copying.
// after 25 s without a touch the rest ends in the usual way and the demo goes on
import * as THREE from 'three';
import { Model, TOTAL, FOLD_END, SPEEDS, SCRIPT as S } from './model.js';
import { buildPanel } from './panel.js';
import { SCREEN } from './shots.js';
import { KW, KH, KD } from './envelope.js';
import { trackPoint, UNIT } from './track.js';
import { ease, lerp } from '../shared/utils.js';

const CALM = 25, DROP_AT = .52;
export function Live({ camera, renderer, lang, envelope }) {
  const M = new Model(), canvasEl = renderer.domElement, c = new THREE.Vector3(), p1 = new THREE.Vector3(), o = { dt: 0 };
  let v = 0, manual = false, old = null, touchedAt = 0, clock = 0, leftAlone = 0, pressedT = -9, begun = false, W = 1, Hh = 1, D = null, H = null, filmR = M.R, haste = 1, place = { y0: 0, y1: 1 };
  const touch = () => { touchedAt = clock; leftAlone = 0; if (!manual) { manual = true; M.take(filmR); M.held = false; } };

  // ---------- places on the screen ----------
  const ek = (p) => { c.copy(p).project(camera); return { x: (c.x + 1) / 2 * W, y: (1 - c.y) / 2 * Hh, front: c.z < 1 }; };
  const envelopeScreen = () => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const a of [-1, 1]) for (const b of [0, KH]) for (const d of [0, KD]) { const e = ek(p1.set(a * KW / 2, b, d).applyMatrix4(envelope.small.matrix));
      x0 = Math.min(x0, e.x);
      x1 = Math.max(x1, e.x);
      y0 = Math.min(y0, e.y);
      y1 = Math.max(y1, e.y); }
    return { x0, y0, x1, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  };
  const targetScreen = () => { const e = ek(trackPoint(52.6, 1.6, 0, p1));
    return { ...e, inside: e.front && e.x > 20 && e.x < W - 20 && e.y > place.y0 && e.y < place.y1 }; };

  const P = buildPanel(lang, {
    touch, newFile() { touch(); if (M.newFile()) P.clean(); },
    async base(n) {
      touch(); pressedT = clock; P.clean();
      if (n === 'begin') M.begin(); else if (n === 'cutLink') M.cutLink(); else if (n === 'resume') M.resume();
      else if (n === 'duplicate') { const ok = await P.copyLink(); if (M.R.phase !== 'ready') return; if (ok) M.copyLink(); else P.say('copyBlocked', 6); }
    },
  });
  o.resize = () => {   // the center of the scene moves into the space left by the panel
    W = innerWidth;
    Hh = innerHeight;
    SCREEN.upright = W / Hh < .8;
    SCREEN.low = !SCREEN.upright && Hh < 500;
    const r = P.x.getBoundingClientRect();
    place = { y0: SCREEN.upright ? 52 : Hh < 500 ? 34 : 50, y1: r.top || Hh * .8 };
    // a short upright screen has less free space: the view widens to match
    const k = SCREEN.upright ? Math.min(1.5, Math.max(1, .58 * Hh / (place.y1 - place.y0))) : 1;
    camera.setViewOffset(W, Hh, W / 2 * (1 - k), Hh / 2 - k * (place.y0 + place.y1) / 2, W * k, Hh * k);
  };

  // ---------- mouse and finger ----------
  const within = (e, k) => { const q = 14; return e.clientX > k.x0 - q && e.clientX < k.x1 + q && e.clientY > k.y0 - q && e.clientY < k.y1 + q; };
  const measure = () => { const L = Math.max(80, Math.hypot(D.n.x - D.k.x, D.n.y - D.k.y)), vx = (D.n.x - D.k.x) / L, vy = (D.n.y - D.k.y) / L;
    return Math.min(1, Math.max(0, ((D.nx - D.x0) * vx + (D.ny - D.y0) * vy) / L)); };
  {
    canvasEl.addEventListener('pointerdown', (e) => {
      if (D || e.button > 0) return; touch(); if (M.R.phase !== 'home' || M.R.foldT < FOLD_END - .15) return; const k = envelopeScreen(); if (!within(e, k)) return;
      D = { id: e.pointerId, x0: e.clientX, y0: e.clientY, nx: e.clientX, ny: e.clientY, k, n: targetScreen(), p: 0 };
      M.held = true;
      canvasEl.setPointerCapture(e.pointerId);
      canvasEl.classList.add('grab');
      P.clean();
    });
    canvasEl.addEventListener('pointermove', (e) => {
      if (!D) { if (e.pointerType === 'mouse' && H) canvasEl.classList.toggle('grabbable', H.phase === 'home' && H.foldT > FOLD_END - .15 && within(e, envelopeScreen()));
        return; }
      if (e.pointerId === D.id) { touch(); D.nx = e.clientX; D.ny = e.clientY; D.p = measure(); }
    });
    const end = (e) => { if (!D || e.pointerId !== D.id) return;
      const ok = D.p >= DROP_AT && e.type === 'pointerup';
      D = null;
      M.held = false;
      canvasEl.classList.remove('grab', 'grabbable');
      touch();
      if (ok) M.begin();
      else P.say('tooShort', 3.5); };
    canvasEl.addEventListener('pointerup', end);
    canvasEl.addEventListener('pointercancel', end);
    addEventListener('keydown', touch);
    P.x.addEventListener('pointerdown', touch);
    addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); touch(); P.say('ownFile', 5); });
  }

  o.state = (s, film) => {
    clock = s.clock; const dt = o.dt = old === null ? 0 : Math.min(.05, Math.max(0, clock - old)); old = clock;
    if (!s.live) { manual = false; begun = false; v = s.t; return filmR = film(v); }
    if (!begun) { begun = true; v = s.t; }
    if (!manual) { v = (v + dt) % TOTAL; return filmR = film(v); }
    if (D) M.R.dragged = .74 * D.p; const R = M.R;
    if (R.phase === 'upload' && !R.cuts.length && R.conf >= 64 && R.partMb >= 2.4) M.cutLink();   // if it was never cut, the storm cuts it at 64 MB
    if (clock - touchedAt > CALM && !D) {
      leftAlone += dt; if (R.phase === 'home' && R.foldT > .05) { manual = false; v = Math.min(R.foldT, S.drag - .1); return filmR = film(v); }
      if (leftAlone > 1.2) { if (R.phase === 'cutOff') M.resume(); else if (R.phase === 'ready') M.newFile(); }
    }
    // when the visitor has left, the rest of the way ends faster; the step stays small
    haste += ((leftAlone > 0 ? 1.8 : 1) - haste) * (1 - Math.exp(-dt * 1.5));
    const n = haste > 1.01 ? 2 : 1; for (let i = 0; i < n; i++) M.move(dt * haste / n);
    return M.R;
  };

  // the hand of the demo: drags the envelope and presses the buttons
  const demoHand = (E, t, k, n) => {
    const r = P.base.getBoundingClientRect(), bx = r.x + r.width * .62, by = r.y + r.height * .6;
    if (t > 2.9 && t < 5.1) { const u = ease(S.drag, S.put, t), q = ease(2.9, 3.7, t);
      E.ku = { x: lerp(lerp(W * .5, k.x, q), n.x, u * .9), y: lerp(lerp(place.y1 - 30, k.y, q), n.y, u * .9), press: t > S.drag - .1 && t < S.put };
      if (E.ku.press) E.byHand = E.ku; }
    for (const b of [S.cutLink, S.resume, S.duplicate]) if (t > b - 1 && t < b + .7) { const u = 1 - ease(b - 1, b - .15, t);
      E.ku = { x: bx + u * 60, y: by - u * 120, press: Math.abs(t - b) < .12 };
      E.clicked = E.ku.press; }
  };
  o.draw = (h, s) => {
    H = h; const b = H.phase, demo = !manual, k = envelopeScreen(), n = targetScreen(), low = !SCREEN.upright && Hh < 500;
    const E = { demo, ns: { ...n, y: Math.max(place.y0 + 60, n.y - (SCREEN.upright ? 44 : low ? 40 : 84)) }, tip: { x: n.x - (SCREEN.upright ? 0 : low ? 60 : 120), y: n.y + (SCREEN.upright ? 40 : 10) }, glowK: { x: lerp(k.x, k.x1, .8), y: k.y0 + (k.y1 - k.y0) * .1 }, isDragging: !!D || (demo && b === 'home' && H.dragged > .02), near: D ? D.p >= DROP_AT : demo && b === 'home' && H.dragged > .45, clicked: clock - pressedT < .16, hint: true };
    H.speedNow = b !== 'upload' ? 0 : H.cuts.length ? SPEEDS[1] * lerp(.35, 1, ease(0, 1, H.sinceResume)) : SPEEDS[0];
    const d = H.cuts.at(-1);
    if (d && d.a > .85 && H.w[3] + H.w[4] > .6 && b !== 'goBack') { trackPoint(d.mb * UNIT - .42, 3.72, 0, p1);
      const e = ek(p1);
      if (e.x > 40 && e.x < W - 40 && e.y > place.y0 + 34) E.dv = { ...e, mb: d.mb }; }
    if (D) E.byHand = { x: D.nx, y: D.ny }; if (demo) demoHand(E, s.live ? v : s.t, k, n);
    if (P.update(H, E)) o.resize();
  };
  window.__page = () => ({ v, manual, waiting: !manual ? null : H.phase === 'home' ? 'dragging' : H.phase === 'cutOff' ? 'resuming' : H.phase === 'ready' ? 'link' : null, phase: H.phase, conf: H.conf, partMb: H.partMb, total: H.total, lost: H.lost, x: H.x, vx: H.vx, pathEndOf: H.ok.filter((q) => q > 0).length * 4, cuts: H.cuts.map((q) => q.mb), dragged: H.dragged, foldT: H.foldT, copied: H.copied, storm: H.storm, arrival: H.arrival });
  window.__places = () => ({ envelope: envelopeScreen(), target: targetScreen(), place }); o.resize(); return o;
}
