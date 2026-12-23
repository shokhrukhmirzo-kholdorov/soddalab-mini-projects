// Times of the events, edges of the selection and actions of the viewer
import { buildControls } from './controls.js';
import { keys, ease, lerp } from '../shared/utils.js';
import { SAMPLE } from './sample.js';
import { silenceStart } from './signal.js';
import { sound } from './playback.js';

export const TOTAL = 36;
export const D = { load: .5, grow: 4.3, plane: 9, edges: 14.4, innermost: 14.7, play: 15.8, silence: 20.8, cut: 22.6, cassette: 27.6, take: 32.6, goingBack: 33.4 };
export const B = buildControls({ total: TOTAL, gate: ['load', 'edges', 'silence', 'take'].map((title) => ({ t: D[title], title })) });
export const MIN_CLIP = .5;            // shortest clip, seconds

export const H = {
  z: null, specimen: null,              // current recording and sample recording
  a: 0, b: 60, power: 0,               // edges set by the viewer and their share (0: the value of the demo)
  A: 0, B: 60, pos: null,             // edges and playing position in this frame
  drag: null, waitedFor: null, message: null, file: null, busy: false, smooth: null, touched: false,
};

const demo = (v) => ({
  a: keys(v, [[0, 0], [10, 0], [11.7, SAMPLE.a], [TOTAL, SAMPLE.a]]),
  b: keys(v, [[0, SAMPLE.D], [11.9, SAMPLE.D], [13.6, SAMPLE.b], [21.1, SAMPLE.b], [22.3, SAMPLE.c], [TOTAL, SAMPLE.c]]),
});
export const ice = (t) => Math.round(t * 10) / 10;
export const phase = (v) => (v < 4 ? 0 : v < D.plane ? 1 : v < D.innermost ? 2 : v < 21 ? 3 : v < D.cassette ? 4 : 5);
export const silence = () => { const s = silenceStart(H.z, H.A, H.B); return { t: Math.ceil(s * 10 - 1e-3) / 10, uz: Math.max(0, H.B - Math.ceil(s * 10 - 1e-3) / 10) }; };

export function touched() {
  if (!B.manual) { if (B.v < 9.9) { H.a = 0; H.b = H.z.D; } else { H.a = ice(H.A); H.b = ice(H.B); } H.power = 1; H.smooth = null; }
  B.touch(); H.touched = true;
}
const message = (errorKey, kind = 'error') => { H.message = { keys: errorKey, kind, n: (H.message?.n || 0) + 1 }; };

// n: 'a' | 'b'. The edges never pass each other, the smallest distance is kept
export function moveEdge(n, t) {
  if (!can()) return false; touched(); H.smooth = null; if (B.v > D.silence + .2) B.goTo(D.edges);
  const cam = Math.min(MIN_CLIP, H.z.D / 2); H[n] = ice(n === 'a' ? Math.max(0, Math.min(t, H.b - cam)) : Math.min(H.z.D, Math.max(t, H.a + cam)));
  if (n === 'b' && t >= H.z.D - .05) H.b = H.z.D; if (sound.pos() !== null) sound.stop(); H.message = null; return true;
}
export const can = () => !!H.z && B.v > 9.4 && !H.waitedFor;

export const action = {
  openSample() { touched(); setRecording(H.specimen); },
  recommendation() { if (!can()) return; touched(); H.smooth = { a: SAMPLE.a, b: SAMPLE.b }; if (B.v > D.silence) B.goTo(D.edges); },
  async listening() {                                     // the whole clip: start or stop
    if (!can()) return; touched(); if (sound.pos() !== null) { sound.stop(); return; }
    await sound.play(H.z, H.smooth?.a ?? H.a, H.smooth?.b ?? H.b);
  },
  async ending() {                                        // the six seconds before the right edge
    if (!can()) return; touched(); if (H.smooth) { H.a = H.smooth.a; H.b = H.smooth.b; H.smooth = null; }
    if (B.v < D.silence) B.proceed('edges'); else B.goTo(D.silence - .6);
    await sound.play(H.z, Math.max(H.a, H.b - 6), H.b);
  },
  trimSilence() { if (!can()) return; touched(); sound.stop(); const s = silence(); H.smooth = { a: H.a, b: Math.max(H.a + MIN_CLIP, s.t) }; thenCut(); },
  cut() { if (!can()) return; touched(); sound.stop(); thenCut(); },
  again() { touched(); sound.stop(); H.file = null; B.goTo(D.edges - .2); },
};
function thenCut() { H.file = null; B.proceed('edges'); B.proceed('silence'); }

export function setRecording(z) {
  sound.stop(); H.message = null; H.file = null; H.smooth = null;
  if (B.v < D.grow + .1) { replaceWith(z); B.proceed('load'); } else { H.waitedFor = z; B.goTo(D.grow); }
}
function replaceWith(z) { H.z = z; H.a = 0; H.b = z.D; H.waitedFor = null; }
export const error = message;

// at the start of every frame
export function updateState(s) {
  const v = B.update(s);
  if (s.live) {
    if (H.waitedFor && v <= D.grow + .02) replaceWith(H.waitedFor);
    const playing = sound.pos() !== null; if (B.manual && (playing || H.drag || H.busy || H.waitedFor || !H.z.specimen)) B.touch();   // the demo does not come back while the clip is playing or a file of the viewer is open
    if (!B.manual && v < 21) H.power = Math.max(0, H.power - B.dt / .9);
    if (H.smooth) { const k = 1 - Math.exp(-B.dt * 7); for (const n of ['a', 'b']) H[n] = lerp(H[n], H.smooth[n], k); if (Math.abs(H.a - H.smooth.a) + Math.abs(H.b - H.smooth.b) < .03) { H.a = ice(H.smooth.a); H.b = ice(H.smooth.b); H.smooth = null; } }
  } else { H.power = 0; H.z = H.specimen; }
  const n = demo(v), k = ease(0, 1, H.power); H.A = lerp(n.a, H.a, k); H.B = lerp(n.b, H.b, k);
  H.pos = s.live && B.manual ? sound.pos() : v > D.play && v < D.silence + .2 ? Math.min(SAMPLE.b, SAMPLE.b - 5 + (v - D.play)) : null;
  return v;
}
