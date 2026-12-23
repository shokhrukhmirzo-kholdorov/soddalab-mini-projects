// Visitor state. The phase and the code change, the 0..1 values move evenly to their goals; taking over from the demo is seamless too
import { ease } from '../shared/utils.js';
import { near } from './sizes.js';
import { REGISTRY, checkFormat, findRecord, normalizeCode } from './registry.js';
import { LEVELS, emptyState, demo, demoUI } from './demo.js';
import { CAMERA, screenKindOf } from './camera.js';

const TIME = { sink: 1, keyIn: 1.5, nearby: .8, settle: 1, red: .5, teal: .7, scan: 1.8, glass: 1.5, roots: 2.6, rootGlow: 1.6, searched: 2.6, matched: .7, noMatch: .7, grow: 4.8, flatten: 2.9, v2: 2.2, swap: 2.6 };
const NEEDED = { closed: .3, typing: 9.8, searching: 17, found: 21.3, opened: 28, absent: 21, fresh: 33.6 };
export function buildState(B, calm, say) {
  const camS = new Float64Array(7); let camPresent = false; const D = emptyState(), T = emptyState(), Z = emptyState(), U = { phase: 'closed', code: '', rec: -1, attempts: 0 }; let w = 0, clock = 0, phaseStart = 0, nextPhase = null, tidyUp = false;
  const H = { U, Z, get w() { return w; }, still: true, get ui() { const u = B.manual ? U : demoUI(B.v); return { ...u, format: checkFormat(u.code), searched: Math.min(REGISTRY.length, Math.floor(Z.searched * REGISTRY.length + .001)) }; }, get rec() { return B.manual || w > .02 ? (U.rec >= 0 ? U.rec : 1) : 1; } };

  function takeOver() {   // from the demo to the visitor: the picture stays exactly the same
    if (B.manual) { tidyUp = false; B.touch(); return; }
    const d = demoUI(B.v); Object.assign(U, { phase: d.phase, code: d.code.length < 8 ? '' : d.code, rec: ['found', 'opened', 'fresh'].includes(d.phase) ? 1 : -1, attempts: 0 });
    for (const k of LEVELS) T[k] = Z[k]; T.err.set(Z.err); T.view.set(Z.view); nextPhase = B.v > 33.8 ? 'closed' : null; if (nextPhase) U.phase = 'fresh'; w = 1; tidyUp = false; phaseStart = clock; B.touch();
  }
  const goTo = (b) => { if (U.phase !== b) { U.phase = b; phaseStart = clock; } H.still = false; };
  const A = H.action = {
    takeOver,
    open() { takeOver(); if (U.phase === 'closed') { goTo('typing'); say('empty'); } else if (U.phase === 'fresh') nextPhase ||= 'typing'; },
    code(m, caret) {   // something was typed into the field
      takeOver(); const t = normalizeCode(m, caret); if (U.phase === 'searching' || U.phase === 'opened') return t;
      const old = U.code; if (old !== t.code) U.pending = U.pressed = null; U.code = t.code; U.attempts = 0; if (U.phase === 'fresh') { if (t.code) nextPhase = 'typing'; } else { goTo('typing'); if (old !== t.code) U.rec = -1; }
      const s = checkFormat(t.code); if (t.code !== old) say(s.error.length ? 'error' : s.valid ? 'ok' : t.code ? 'half' : 'empty'); return t;
    },
    fix(i) { takeOver(); const x = checkFormat(U.code).error.find((q) => q.i === i && q.suggestion); if (x) A.code(U.code.slice(0, i) + x.suggestion + U.code.slice(i + 1)); },
    primary() {   // main button: depends on the phase
      takeOver(); const b = U.phase;
      if (b === 'closed') A.open(); else if (b === 'typing') { const s = checkFormat(U.code); if (!s.valid) { U.attempts++; say(s.error.length ? 'error' : 'half'); return 'field'; } T.searched = 0; T.matched = T.noMatch = 0; if (T.roots < .02) T.rootGlow = 1; goTo('searching'); say('search'); }
      else if (b === 'found') { goTo('opened'); say('opened'); } else if (b === 'absent') { goTo('typing'); return 'field'; }
      else if (b === 'opened') { if (clock - phaseStart < .8) return null; /* a double click must not skip the tree */ U.code = ''; nextPhase = null; goTo('fresh'); say('fresh'); return 'field'; } else if (b === 'fresh') { nextPhase ||= 'typing'; if (!checkFormat(U.code).valid) return 'field'; U.pending = U.code; U.pressed = 'primary'; }   // pressed before the new sheet arrived: checked when it does
      return null;
    },
  };
  // untouched for 25 s: the scene first returns to its starting state, then the demo goes on
  H.returning = () => {
    if (U.phase === 'closed') { if (!H.still) return false; U.code = ''; U.rec = -1; B.v = .2; return true; }
    if (!tidyUp) { tidyUp = true; if (U.phase === 'opened') { U.code = ''; goTo('fresh'); nextPhase = 'closed'; } else if (U.phase === 'fresh') { U.code = ''; nextPhase = 'closed'; } else if (U.phase !== 'searching') { U.code = ''; goTo('closed'); } else tidyUp = false; } return false;
  };
  function step(dt) {
    const b = U.phase, s = checkFormat(U.code), t = clock - phaseStart, M = {}, q = (k, m) => { T[k] = near(T[k], m, dt / TIME[k]); }, typing = b === 'typing' && T.swap === 0 && T.flatten === 0, searched = b === 'searching' || b === 'found' || b === 'absent';
    const error = typing && s.error.length > 0; for (let i = 0; i < 8; i++) T.err[i] = near(T.err[i], error && s.error.some((x) => x.i === i) ? 1 : 0, dt / .45); const maxE = Math.max(...T.err);
    q('keyIn', typing && T.sink > .55 ? 1 : T.settle > .02 && !typing ? T.keyIn : 0); q('sink', typing || T.keyIn > .45 ? 1 : 0); q('nearby', typing && T.keyIn > .6 && (error || s.valid) ? 1 : 0);
    q('settle', typing && s.valid && maxE < .02 && T.keyIn === 1 && T.nearby > .6 ? 1 : 0); q('red', error && T.keyIn > .5 ? 1 : 0); q('teal', (T.settle > .85 && typing) || (b === 'searching' && t < 1.2) ? 1 : 0);
    q('scan', searched || b === 'opened' ? 1 : 0); q('glass', searched || (b === 'opened' && t < 2.4) ? 1 : 0); q('rootGlow', b === 'opened' || (!searched && b !== 'opened') ? 0 : 1); if (T.rootGlow === 0) T.roots = T.searched = 0; if (searched && T.glass > .35) q('roots', 1);
    if (b === 'searching' && T.roots > .45) { q('searched', 1); if (T.searched === 1 && T.roots > .97) { U.rec = findRecord(U.code); H.compared = REGISTRY.length; goTo(U.rec >= 0 ? 'found' : 'absent'); say(U.rec >= 0 ? 'found' : 'absent'); } }
    q('matched', b === 'found' || (b === 'opened' && T.rootGlow > .3) ? 1 : 0); q('noMatch', b === 'absent' ? 1 : 0);
    if (b === 'opened') q('grow', 1);
    if (b === 'fresh') { q('flatten', 1); if (T.flatten === 1) T.grow = 0; if (T.flatten > .35) q('v2', 1); if (nextPhase && T.v2 === 1 && T.flatten === 1) q('swap', 1); if (T.swap === 1) { T.swap = T.flatten = T.v2 = T.grow = T.scan = 0; const k = nextPhase; nextPhase = null; goTo(k === 'closed' && !U.code ? 'closed' : 'typing'); const n = U.pending; U.pending = U.pressed = null; if (n && n === U.code) A.primary(); } }
    const K = CAMERA[screenKindOf()].K, k = b === 'fresh' ? (T.swap > .3 ? K.beginning : T.flatten > .12 ? K.water : K.tree2) : b === 'opened' ? (t > .35 ? K.tree : K.root2) : searched ? (b === 'searching' && t < .5 ? K.nearby3 : b === 'searching' ? K.root : K.root2) : b === 'typing' ? (error ? K.nearby2 : s.valid ? K.nearby3 : K.nearby) : K.beginning;
    const e = 1 - Math.exp(-dt * (calm ? 1.3 : 2.4)); let f = 0; for (let i = 0; i < 7; i++) { T.view[i] += (k[i] - T.view[i]) * e; f = Math.max(f, Math.abs(k[i] - T.view[i]) / (i > 4 ? 12 : 1)); }
    H.still = f < .06 && (b === 'closed' ? T.keyIn + T.sink + T.rootGlow + T.scan < .01 : b === 'typing' ? T.keyIn === 1 && (!s.valid || T.settle === 1) && T.rootGlow < .01 : b === 'opened' ? T.grow === 1 && T.rootGlow === 0 : b === 'fresh' ? T.v2 === 1 && T.flatten === 1 && !nextPhase : b !== 'searching');
  }
  H.neededV = () => NEEDED[U.phase];
  H.update = (v, dt, st, live) => {
    clock = st; demo(v, D); if (calm && live) { const e = camPresent ? 1 - Math.exp(-dt * .9) : 1; camPresent = true; for (let i = 0; i < 7; i++) D.view[i] = camS[i] += (D.view[i] - camS[i]) * e; }   // reduced motion: the camera follows slowly, without jumps
    if (!live) w = 0; else if (B.manual) { w = 1; step(dt); } else w = Math.max(0, w - dt / 1.4);
    const m = ease(0, 1, w); for (const k of LEVELS) Z[k] = D[k] + (T[k] - D[k]) * m; for (const n of ['err', 'view']) for (let i = 0; i < Z[n].length; i++) Z[n][i] = D[n][i] + (T[n][i] - D[n][i]) * m; return Z;
  };
  return H;
}
