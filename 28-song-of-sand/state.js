// State: in the demo it follows from the time V, once the visitor takes over it follows the player. The two blend smoothly.
import { ease, lerp } from '../shared/utils.js';
import { BANDS, DURATION } from './song.js';
import { ENVELOPE } from './envelope.js';

export const TOTAL = 36, START_P = 63;
// phase: [moment of the action, moment to wait at]
export const PHASE = [[0, 3.9], [4.3, 8.8], [11, 14.4], [15.6, 19.8], [21.2, 27.6], [28.4, 33.8]];
const clip = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

// ---------- demo ----------
const JUMPS = [[4, 63], [15.6, 80], [20.4, 75.6], [24.8, 70], [30.2, 79]];      // [V, song time]: from that moment on 1 s = 1 s
const SCRUBS = [[13.4, 15.2, 72.4, 80], [19.2, 20.4, 83.6, 75.6], [29.2, 30.2, 74.4, 79], [34.9, 35.8, 83.7, 63]];       // scrubbing along the timeline
export function demo(v) {
  let p = START_P; for (const [t, q] of JUMPS) if (v >= t) p = q + v - t; if (v >= 15.2 && v < 15.6) p = 80;
  let scrubbing = false; for (const [a, b, x, y] of SCRUBS) if (v >= a && v < b) { p = lerp(x, y, ease(a, b, v)); scrubbing = true; } if (v >= 35.8) p = START_P;
  const stillOn = v < 34.9;
  return { p, scrubbing, A: v >= 11 && stillOn ? 70 : null, B: v >= 15.6 && stillOn ? 80 : null, looped: v >= 21.2 && v < 28.4, wasOpened: v >= 28.4 && stillOn, isPlaying: v >= 4.3 && stillOn, tA: 70, tB: 80, jumpTime: v >= 24.8 && v < 26 ? v - 24.8 : 9, phase: PHASE.findLastIndex(([t]) => v >= t && (t < 28 || stillOn)),
    X: { needle: clip(.9, 3.6, v) * (1 - clip(34.7, 35.9, v)), sand: clip(4.3, 7, v) * (1 - .62 * clip(29.4, 32, v)) * (1 - clip(34, 35.7, v)), a: clip(11, 13, v) * (1 - clip(34, 35.5, v)), b: clip(15.7, 17.7, v) * (1 - clip(33.8, 35.3, v)),
      ray: clip(16.8, 19.6, v) * (1 - clip(33.8, 35.2, v)), ring: clip(21.2, 24.2, v) * (1 - clip(28.4, 31.2, v)), trail: clip(30.6, 33, v) * (1 - clip(34, 35.2, v)) } };
}

// ---------- envelope: the real spectrum and level at each song time ----------
const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), chart = {};
for (const n in ENVELOPE) {
  const s = decode(ENVELOPE[n][0]), d = decode(ENVELOPE[n][1]), N = s.length / BANDS, y = new Float32Array(s.length);
  for (let c = 0; c < BANDS; c++) for (let i = 0; i < N; i++) {      // 0.7 s of smoothing for the shape of the dunes, plus the difference from the local average
    let a = 0, wa = 0, b = 0, wb = 0; for (let k = -40; k <= 40; k++) { const v = s[Math.min(N - 1, Math.max(0, i + k)) * BANDS + c] / 255, w = Math.exp(-k * k / 60), u = Math.exp(-k * k / 700); a += v * w; wa += w; b += v * u; wb += u; }
    a /= wa; b /= wb; y[i * BANDS + c] = Math.min(1, Math.max(0, a * .72 + (a - b) * 5));
  }
  const q = new Float32Array(d.length); let e = 0; d.forEach((v, i) => { v /= 255; e = Math.max(v, e * .86); q[i] = e; });     // falls gently after each hit
  chart[n] = { s: y, raw: s, d: q, dx: d, N };
}
export const reliefAt = (albumName, p, c) => { const J = chart[albumName], x = p * 8 - .5; if (x < 0 || x >= J.N - 1) return 0; const i = x | 0, f = x - i; return J.s[i * BANDS + c] * (1 - f) + J.s[(i + 1) * BANDS + c] * f; };
export const levelAt = (albumName, p) => { const d = chart[albumName].d, x = Math.max(0, p * 24 - .5), i = Math.min(d.length - 2, x | 0), f = Math.min(1, x - i); return d[i] * (1 - f) + d[i + 1] * f; };
export const bandAt = (albumName, p, c) => { const J = chart[albumName], x = Math.max(0, p * 8 - .5), i = Math.min(J.N - 2, x | 0), f = Math.min(1, x - i); return (J.raw[i * BANDS + c] * (1 - f) + J.raw[(i + 1) * BANDS + c] * f) / 255; };
export const overview = (albumName, n) => { const J = chart[albumName].dx, r = []; for (let i = 0; i < n; i++) { let m = 0; const a = Math.floor(i / n * J.length), b = Math.floor((i + 1) / n * J.length); for (let k = a; k < b; k++) m += J[k]; r.push(m / (b - a) / 255); } return r; };

// ---------- live state ----------
export function buildState(sound, calm = false) {
  const H = { v: 0, manual: false, albumName: 'desert', p: START_P, A: null, B: null, looped: false, wasOpened: false, playback: false, begun: false, loudness: .8, tA: 70, tB: 80, X: demo(0).X, phase: 0, scrubbing: false, blend: 0 };
  let touchedAt = 0, clock = 0, old = null, segments = JUMPS, played = 0, lastP = 0, handover = null;
  H.takeOver = () => { touchedAt = clock; if (H.manual) return; const D = demo(H.v); H.manual = true; H.blend = 0;
    Object.assign(H, { p: D.p, A: D.A, B: D.B, looped: D.looped, wasOpened: D.wasOpened, begun: false, picked: H.X.needle > .5, tA: D.tA, tB: D.tB }); segments = JUMPS.filter(([t]) => t <= H.v).concat([[H.v, D.p]]); played = H.v; lastP = D.p; handover = null; };
  H.startPassage = (p) => { segments = segments.slice(-40).concat([[played, p]]); lastP = p; };
  H.playedAt = (back) => { const s = (H.manual ? played : H.v) - back; let q = segments[0]; for (const g of segments) if (g[0] <= s) q = g; return q[1] + s - q[0]; };      // the place that was playing `back` seconds ago
  Object.defineProperty(H, 'clockQ', { get: () => played });
  H.targetPhase = () => H.looped ? 4 : H.A !== null && H.B !== null ? (H.wasOpened ? 5 : 3) : H.A !== null ? 2 : H.begun ? 1 : 0;
  H.update = (s) => {
    clock = s.clock;
    if (!s.live) { const D = demo(s.t); old = null; segments = JUMPS; Object.assign(H, D, { v: s.t, dt: 0, manual: false, albumName: 'desert', loudness: .8, X: D.X, playback: false }); return H; }
    if (old === null) { old = clock; H.v = s.t; }
    const dt = H.dt = Math.min(.06, Math.max(0, clock - old)); old = clock;
    if (H.manual && H.playback) touchedAt = clock;                                  // the demo does not disturb someone who is listening
    if (H.manual && clock - touchedAt > 25) { H.manual = false; H.blend = 1; handover = { X: { ...H.X }, p: H.p, tA: H.tA, tB: H.tB }; segments = JUMPS; H.albumName = 'desert'; H.loudness = .8; H.onIdle?.(); }
    if (!H.manual) {
      H.v += dt; if (H.v >= TOTAL) H.v -= TOTAL; const D = demo(H.v); H.blend = Math.max(0, H.blend - dt / 2.4); const k = handover ? ease(0, 1, H.blend) : 0;
      Object.assign(H, D); H.X = { ...D.X }; if (k) { for (const n in H.X) H.X[n] = lerp(H.X[n], handover.X[n], k); H.p = lerp(D.p, handover.p, k); H.tA = lerp(D.tA, handover.tA, k); H.tB = lerp(D.tB, handover.tB, k); } H.playback = false; return H;
    }
    // visitor: V moves within its own phase, the weights follow the state
    const n = H.phase = H.targetPhase(), [a, b] = PHASE[n], glideTo = (m, fast) => { const f = m - H.v; H.v += Math.sign(f) * Math.min(Math.abs(f), Math.max(dt * 1.5, Math.abs(f) * (1 - Math.exp(-dt * fast)))); };
    if (H.v < a) glideTo(a, calm ? 1.3 : 3.2); else if (H.v > b + .01) glideTo(b, calm ? 1.2 : 2.6); else H.v = Math.min(b, H.v + dt);
    H.jumpTime = Math.min(9, H.jumpTime + dt); H.isPlaying = H.playback && !sound.waiting; if (H.isPlaying) { played += dt; const p = sound.current(); if (p < lastP - .3) { H.startPassage(p); H.jumpTime = 0; } lastP = p; H.p = p; }
    const X = H.X, move = (nm, m, fast) => { const f = m - X[nm]; X[nm] += Math.sign(f) * Math.min(Math.abs(f), dt * fast); }, u = (m, w, fast) => m + (w - m) * (1 - Math.exp(-dt * fast));
    move('needle', H.begun || n > 0 || H.picked ? 1 : 0, .4); X.sand = u(X.sand, H.isPlaying ? H.loudness * 1.25 * (n === 5 ? .45 : 1) : .1, 2.2); move('a', H.A !== null ? 1 : 0, .52); move('b', H.B !== null ? 1 : 0, .52);
    move('ray', H.A !== null && H.B !== null && X.b > .5 ? 1 : 0, .5); move('ring', H.looped ? 1 : 0, .36); move('trail', H.wasOpened && H.B !== null && H.p > H.B && X.ring < .2 ? 1 : 0, .45);
    if (H.A !== null) H.tA = u(H.tA, H.A, 5); if (H.B !== null) H.tB = u(H.tB, H.B, 5); else if (X.b < .02) H.tB = H.tA + 10;
    return H;
  };
  return H;
}
export { DURATION };
