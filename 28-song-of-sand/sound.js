// Sound of the player. The song is computed bar by bar in several workers: first the requested place, then the rest,
// so playback starts at once from any place in the song. The bars are joined on the WebAudio clock with sample accuracy.
import { SR, DURATION, BAR, BARS, BAR_N, TAIL } from './song.js';
import { buildChain } from './effects.js';

const AHEAD = 1.6;            // scheduled this many seconds ahead (the sound goes on even if the main thread freezes)
const FADE = .005;             // on a jump the old and the new place cross over in this time, so there is no click
const ENOUGH = 1.2;             // this many ready seconds are enough to start
export const volumeCurve = (v) => v ** 1.1;

export function buildSound({ frugal = false, message = () => {} }) {
  let ctx = null, chain = null, masterGain = null, analysis = null, tl = null, pending = null, clock = 0, focusTime = 0, listened = false, retries = 0;
  const songs = new Map(), workers = [], O = {};
  const H = { albumName: 'desert', p: 0, playback: false, looped: false, A: 0, B: 0 };
  let runs = [];               // the passages being played: { g, T0, P0, next, sources }

  // ---------- computing the bars ----------
  function song(albumName) {
    if (!songs.has(albumName)) songs.set(albumName, { state: new Uint8Array(BARS), amount: new Uint8Array(BARS), sums: [], buffer: [] });      // state: 0 none, 1 requested, 2 received
    return songs.get(albumName);
  }
  const drop = (albumName) => { for (const n of [...songs.keys()]) if (n !== albumName) songs.delete(n); };      // one album takes about 56 MB, only the current one is kept in memory
  const barReady = (albumName, b) => { const k = songs.get(albumName); return !!k && k.amount[b] === Math.min(b + 1, TAIL); };
  function rangeReady(albumName, p, uz) {   // are these many seconds from p ready
    for (let b = Math.floor(p / BAR); b < BARS && b * BAR < p + uz; b++) if (!barReady(albumName, b)) return false;
    return true;
  }
  function nextBar(albumName) {          // the next bar to compute: first the place being listened to, then A, then up to the end and the beginning
    const k = song(albumName), b0 = Math.min(BARS - 1, Math.floor(focusTime / BAR)), firstMissing = (a, z) => { for (let b = Math.max(0, a); b < Math.min(BARS, z); b++) if (!k.state[b]) return b; return -1; };
    let b = firstMissing(b0 - TAIL + 1, b0 + (listened ? 3 : 9)); if (b >= 0) return b;
    if (H.looped) { const a = Math.floor(H.A / BAR); b = firstMissing(a - TAIL, a + 2); if (b >= 0) return b; }
    if (!listened) return -1;    // until play is pressed only the needed place is computed
    b = firstMissing(b0, BARS); return b >= 0 ? b : firstMissing(0, b0);
  }
  function startWorker() {
    const w = new Worker(new URL('./song-worker.js', import.meta.url), { type: 'module' }), q = { w, job: null };
    w.onmessage = ({ data }) => { q.job = null; retries = 0; accepted(data); dispatch(); };
    w.onerror = () => {
      w.terminate(); workers.splice(workers.indexOf(q), 1); if (q.job) { const k = songs.get(q.job.albumName); if (k) k.state[q.job.b] = 0; }
      if (++retries < 3) { dispatch(); return; }
      retries = 0; for (const i of workers.splice(0)) { i.w.terminate(); if (i.job) { const k = songs.get(i.job.albumName); if (k) k.state[i.job.b] = 0; } }
      if (pending) { pending = null; H.playback = false; message('error'); }
    };
    workers.push(q); return q;
  }
  function dispatch() {
    const albumName = H.albumName, most = listened ? Math.min(frugal ? 2 : 4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)) : 1;
    for (let i = 0; i < most; i++) {
      const q = workers.find((x) => !x.job) || (workers.length < most ? null : undefined); if (q === undefined) return;
      const b = nextBar(albumName); if (b < 0) { if (listened && workers.every((x) => !x.job)) for (const x of workers.splice(0)) x.w.terminate(); return; }
      const w = q ?? startWorker(); w.job = { albumName, b }; song(albumName).state[b] = 1; w.w.postMessage(w.job);
    }
  }
  function accepted({ albumName, b, L, R }) {
    const k = songs.get(albumName); if (!k || k.state[b] === 2) return; k.state[b] = 2;
    for (let d = 0; d < TAIL && b + d < BARS; d++) {
      const y = k.sums[b + d] ||= [new Float32Array(BAR_N), new Float32Array(BAR_N)], s = d * BAR_N;
      for (let i = 0; i < BAR_N; i++) { y[0][i] += L[s + i]; y[1][i] += R[s + i]; } k.amount[b + d]++;
    }
    if (pending?.albumName === albumName) { message(); if (rangeReady(albumName, pending.p, ENOUGH)) { const q = pending; pending = null; begin(q.p); } }
  }
  function takeBuffer(albumName, b) {
    const k = songs.get(albumName); if (!k.buffer[b]) { const x = k.buffer[b] = ctx.createBuffer(2, BAR_N, SR); x.copyToChannel(k.sums[b][0], 0); x.copyToChannel(k.sums[b][1], 1); k.sums[b] = null; }
    return k.buffer[b];
  }

  // ---------- effects ----------
  function connectEffects() {
    if (ctx) return; const AC = window.AudioContext || window.webkitAudioContext; try { ctx = new AC({ latencyHint: 'interactive', sampleRate: SR }); } catch { ctx = new AC(); }
    chain = buildChain(ctx); masterGain = ctx.createGain(); analysis = ctx.createAnalyser(); analysis.fftSize = 1024; tl = new Float32Array(1024);
    chain.output.connect(masterGain); masterGain.connect(analysis); analysis.connect(ctx.destination); masterGain.gain.value = volumeCurve(O.sound ?? .8);
  }

  // ---------- scheduling ----------
  const isLooping = (y) => H.looped && y.P0 < H.B, limit = (y) => isLooping(y) ? H.B : DURATION, ending = (y) => y.T0 + limit(y) - y.P0;
  function openRun(T0, P0) {
    const g = ctx.createGain(), y = { g, T0, P0, nextTime: Math.max(0, P0 - FADE), sources: [] };      // the new place comes in a little early and quiet
    if (!barReady(H.albumName, Math.floor(y.nextTime / BAR))) y.nextTime = P0;
    g.gain.setValueAtTime(0, Math.max(ctx.currentTime, T0 - FADE)); g.gain.linearRampToValueAtTime(1, T0 + .0005); g.connect(chain.input); runs.push(y); return y;
  }
  function closeRun(y, t) {      // fades out at time t
    y.g.gain.cancelScheduledValues(0); const h = ctx.currentTime; if (h < y.T0) y.g.gain.setValueAtTime(0, h); else { y.g.gain.setValueAtTime(y.g.gain.value, h); y.g.gain.linearRampToValueAtTime(0, t); }
    for (const m of y.sources) m.stop(Math.max(h, t) + .02); setTimeout(() => y.g.disconnect(), (t - h) * 1000 + 200);
  }
  function schedule() {
    if (!ctx || !H.playback || pending) return; const h = ctx.currentTime;
    for (;;) {
      const y = runs.at(-1); if (!y) return; const ch = limit(y), Tt = ending(y);
      let missing = false;
      while (y.nextTime < ch && y.T0 + y.nextTime - y.P0 < h + AHEAD) {
        const b = Math.floor(y.nextTime / BAR + 1e-7); if (!barReady(H.albumName, b)) { missing = true; break; }
        const m = ctx.createBufferSource(), T = y.T0 + y.nextTime - y.P0, o = Math.max(0, y.nextTime - b * BAR), late = Math.max(0, h - T); m.buffer = takeBuffer(H.albumName, b); m.connect(y.g); m.start(Math.max(T, h), o + late); y.sources.push(m); y.nextTime = (b + 1) * BAR;
      }
      focusTime = y.nextTime;
      if (missing) { if (y.T0 + y.nextTime - y.P0 < h + .02) { const p = y.nextTime; H.p = p; erase(); pending = { albumName: H.albumName, p }; focusTime = p; message(); dispatch(); } return; }      // the computing did not keep up: goes on from this place
      if (!isLooping(y)) { if (h > Tt + .3) { erase(); H.playback = false; H.p = 0; message('ended'); } return; }
      if (Tt > h + AHEAD || !rangeReady(H.albumName, H.A, .3)) return;
      if (!y.shut) { y.shut = true; y.g.gain.setValueAtTime(1, Tt - FADE); y.g.gain.linearRampToValueAtTime(0, Tt + .0005); }
      openRun(Math.max(Tt, h + .01), H.A);
    }
  }
  function dropFinished() { const h = ctx.currentTime; while (runs.length > 1 && runs[1].T0 < h - .05) { const y = runs.shift(); for (const m of y.sources) m.stop(); y.g.disconnect(); } }
  function erase() { if (ctx) for (const y of runs) closeRun(y, ctx.currentTime + .012); runs = []; }
  function begin(p) { erase(); H.p = p; openRun(ctx.currentTime + .02, p); if (!clock) clock = setInterval(() => { schedule(); if (ctx) dropFinished(); }, 100); schedule(); }
  const current = () => { const h = ctx.currentTime; return runs.findLast((y) => y.T0 <= h) ?? runs[0]; };
  const now = () => {
    if (!H.playback || pending || !runs.length) return H.p;
    const y = current(), p = y.P0 + Math.max(0, ctx.currentTime - y.T0); return Math.min(p, limit(y));
  };

  Object.defineProperties(O, { ctx: { get: () => ctx }, waiting: { get: () => !!pending }, progress: { get: () => { if (!pending) return 1; const k = song(pending.albumName), b0 = Math.floor(pending.p / BAR); let done = 0, total = 0; for (let b = Math.max(0, b0 - TAIL + 1); b <= Math.min(BARS - 1, Math.floor((pending.p + ENOUGH) / BAR)); b++) { total++; if (k.state[b] === 2) done++; } return done / total; } } });
  Object.assign(O, {
    prepare(albumName, p = 0) {        // computed before the visitor presses anything, but not played
      H.albumName = albumName; focusTime = p; drop(albumName); dispatch();
    },
    isReady: (albumName, p) => rangeReady(albumName, p, ENOUGH),
    playFrom(albumName, p) {
      connectEffects(); if (ctx.state !== 'running') ctx.resume(); if (H.looped && p >= H.B) p = H.A;
      erase(); drop(albumName); listened = true; Object.assign(H, { albumName, p, playback: true }); focusTime = p; dispatch();
      if (rangeReady(albumName, p, ENOUGH)) { pending = null; begin(p); } else { pending = { albumName, p }; message(); }
    },
    pauseSong() { H.p = pending ? pending.p : now(); pending = null; erase(); H.playback = false; clearInterval(clock); clock = 0; },
    seek(p) { p = Math.min(DURATION - .05, Math.max(0, p)); if (H.playback) O.playFrom(H.albumName, p); else { H.p = p; O.prepare(H.albumName, p); } },
    setLoop(on, A, B) {            // switching it on does not interrupt playback; if it is already past B, it returns to A
      const p = now(); Object.assign(H, { looped: on, A: A ?? 0, B: B ?? 0 }); if (!H.playback || pending || !runs.length) return;
      if (on && p >= B) { O.playFrom(H.albumName, A); return; }
      const h = ctx.currentTime, y = current(); for (const x of runs) if (x !== y && x.T0 > h) closeRun(x, h); runs = [y]; y.shut = false;      // the scheduled jump is cancelled, the current passage goes on
      y.g.gain.cancelScheduledValues(h); y.g.gain.setTargetAtTime(1, h, .002); schedule();
    },
    setVolume(v) { O.sound = v; if (ctx) masterGain.gain.setTargetAtTime(volumeCurve(v), ctx.currentTime, .03); },
    current: now, state: H,
    levelAt() { if (!analysis || !H.playback) return 0; analysis.getFloatTimeDomainData(tl); let s = 0; for (const v of tl) s += v * v; return Math.sqrt(s / tl.length); },
    sample: (n) => { const x = new Float32Array(n); if (analysis) analysis.getFloatTimeDomainData(x); return x; },
  });
  return O;
}
