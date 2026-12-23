// Upload model: 100 MB in 25 chunks of 4 MB. A chunk the server has fully received is never resent, a half-sent one is.
// The demo is one recorded run of this model, and the visitor drives the same model
import { ease, lerp } from '../shared/utils.js';
import { CHUNKS, CHUNK_MB, FILE_MB, UNIT, STATION, DOOR } from './track.js';

export const TOTAL = 38, FOLD_END = 1.95, OPEN_END = 4, SPEEDS = [10.4, 6.8], RETURN_END = 2.95;
const VIEWS = 6, weightsAt = (i) => Array.from({ length: VIEWS }, (_, j) => +(j === i));
export const initialState = () => ({ phase: 'home', foldT: 0, dragged: 0, rideT: 0, conf: 0, partMb: 0, goBack: 0, total: 0, lost: 0, x: -1.98, vx: 0, storm: 0, afterglow: 0, sinceResume: 99, flash: -1, flashN: 0, cutX: 0, arrival: 0, returnT: 0, copied: 0, cuts: [], ok: new Array(CHUNKS).fill(0), w: weightsAt(0), w1: weightsAt(0) });
export const copy = (R) => ({ ...R, cuts: R.cuts.map((k) => ({ ...k })), ok: R.ok.slice(), w: R.w.slice(), w1: R.w1.slice() });

export class Model {
  constructor() { this.R = initialState(); this.held = false; }
  take(R) { this.R = copy(R); }
  // commands: false when the command is not possible
  begin() { const R = this.R; if (R.phase !== 'home' || R.foldT < FOLD_END - .1) return false; R.phase = 'unfold'; return true; }
  cutLink() { const R = this.R;
    if (R.phase !== 'upload') return false;
    R.phase = 'cutOff';
    R.cutX = R.conf * UNIT;
    R.lost += R.partMb;
    R.flash = 0;
    R.flashN++;
    const o = R.cuts.at(-1);
    if (!o || o.mb !== R.conf) { if (R.cuts.length > 5) R.cuts.shift();
      R.cuts.push({ mb: R.conf, a: 0, t: 0, glow: 1, halfSent: R.partMb });
      } else { o.glow = 1; o.halfSent += R.partMb; }
    return true; }
  resume() { const R = this.R; if (R.phase !== 'cutOff') return false; R.phase = 'upload'; R.sinceResume = 0; R.partMb = 0; return true; }
  copyLink() { const R = this.R; if (R.phase !== 'ready') return false; R.copied = .001; return true; }
  newFile() { const R = this.R; if (R.phase !== 'ready') return false; R.phase = 'goBack'; R.returnT = 0; return true; }
  speed() { const R = this.R; return R.phase !== 'upload' ? 0 : R.cuts.length ? SPEEDS[1] * lerp(.35, 1, ease(0, 1, R.sinceResume)) : SPEEDS[0]; }
  finished() { return this.R.ok[CHUNKS - 1] >= 1; }

  move(dt) {
    const R = this.R, q = (v, t, k) => v + (t - v) * (1 - Math.exp(-dt * k)), oldX = R.x;
    R.sinceResume += dt;
    if (R.flash >= 0) R.flash += dt;
    if (R.copied > 0) R.copied += dt;
    if (R.phase === 'home') { R.foldT = Math.min(FOLD_END + 3, R.foldT + dt); if (!this.held) R.dragged = q(R.dragged, 0, 7); }
    else if (R.phase === 'unfold') { R.dragged = Math.min(1, q(R.dragged, 1.04, 7)); if (R.dragged > .8) R.rideT += dt; if (R.rideT >= OPEN_END) R.phase = 'upload'; }
    else if (R.rideT < 7) R.rideT = Math.min(7, R.rideT + dt);
    // sending: a chunk is confirmed only when all of it has arrived
    if (R.phase === 'upload') {
      let d = Math.min(this.speed() * dt, FILE_MB - R.conf - R.partMb); R.total += d; R.partMb += d;
      while (R.partMb >= CHUNK_MB - 1e-9) { R.partMb = Math.max(0, R.partMb - CHUNK_MB); R.conf += CHUNK_MB; }
      if (R.conf >= FILE_MB) { R.conf = FILE_MB; R.partMb = 0; R.phase = 'track'; }
    } else if (R.phase === 'cutOff') { R.partMb = Math.max(0, R.partMb - dt * 5); if (R.flash > 2.5 + (R.flashN % 3) * .45) { R.flash = 0; R.flashN++; } }
    if (R.phase !== 'goBack') for (let k = 0; k < CHUNKS; k++) if (R.ok[k] < 1 && R.conf >= (k + 1) * CHUNK_MB) R.ok[k] = Math.min(1, R.ok[k] + dt / .8);
    for (const k of R.cuts) { k.t += dt;
      k.a = R.phase === 'goBack' ? Math.max(0, k.a - dt * 1.4) : Math.min(1, k.a + (k.t > .25 ? dt / 1.1 : 0));
      k.glow = q(k.glow, R.phase === 'cutOff' && k === R.cuts.at(-1) ? 1 : R.x > k.mb * UNIT + 5 ? .25 : .8, 2); }
    // the train runs to the end of the track that has unfolded
    if (R.rideT < OPEN_END) R.x = lerp(-1.98, -.62, ease(2.7, OPEN_END, R.rideT));
    else if (R.phase === 'goBack') { R.returnT += dt; R.x = lerp(STATION, DOOR + 6.3, ease(.15, 2.1, R.returnT)); }
    else {
      let n = 0;
      while (n < CHUNKS && R.ok[n] >= .96) n++;
      const end = n === CHUNKS ? STATION : n * CHUNK_MB * UNIT - 1.05, tz = Math.min(7, Math.max(0, (end - R.x) * 2.6));
      R.vx = q(R.vx, tz, tz < R.vx ? 9 : 3.2);
      R.x = Math.max(R.x, Math.min(end, R.x + R.vx * dt));
    }
    R.vx = dt > 0 ? (R.x - oldX) / dt : R.vx;
    if (R.phase === 'track' && R.x > STATION - .7) R.phase = 'station';
    if (R.phase === 'station' || R.phase === 'ready') R.arrival = Math.min(9, R.arrival + dt);
    if (R.phase === 'station' && R.arrival > 3.95) R.phase = 'ready';
    if (R.phase === 'goBack') for (let k = 0; k < CHUNKS; k++) R.ok[k] = 1 - ease(.5 + (CHUNKS - k) * .055, 1.15 + (CHUNKS - k) * .055, R.returnT);
    const near = R.phase === 'upload' && !R.cuts.length ? ease(48, 66, R.conf + R.partMb) * .45 : 0;
    R.storm = R.phase === 'cutOff' ? q(R.storm, 1, 2.6) : q(R.storm, near, 1.5);
    if (R.phase !== 'cutOff' && R.storm < .002) R.storm = 0;
    const sunlight = R.cuts.length && R.phase === 'upload' && R.sinceResume < 5 ? 1 : 0; R.afterglow = q(R.afterglow, sunlight, sunlight ? 1.8 : .8); if (R.afterglow < .002) R.afterglow = 0;
    // camera: 0 envelope, 1 locomotive, 2 track, 3 cliff, 4 sun, 5 station
    if (R.phase === 'goBack') { const f = ease(.1, RETURN_END, R.returnT); R.w = R.w1 = [f, 0, 0, 0, 0, 1 - f]; }
    else {
      const n = R.phase === 'home' ? 0 : R.phase === 'unfold' ? (R.rideT > .05 && R.rideT < 3.75 ? 1 : R.rideT < 1 ? 0 : 2) : R.phase === 'cutOff' ? 3 : R.x > 39 ? 5 : R.cuts.length && R.x < R.cutX + 5.5 ? 4 : 2, k = n === 3 ? 2.6 : n === 5 ? 1.9 : 2.3;
      R.w1 = R.w1.map((v, i) => q(v, +(i === n), k)); R.w = R.w.map((v, i) => q(v, R.w1[i], k));
    }
    if (R.phase === 'goBack' && R.returnT >= RETURN_END) { const n = initialState(); n.w = R.w; n.w1 = R.w1; this.R = n; }
  }
}

// ---------- demo: one loop is recorded from the script, then any moment can be read ----------
const HZ = 60;
export const SCRIPT = { drag: 3.9, put: 4.75, cutLink: 0, resume: 20.9, duplicate: 34.2, newFile: 35 };
function recordLoop() {
  const M = new Model(), S = SCRIPT, L = []; let loop = 0;
  for (; loop < 2; loop++) for (let i = 0; i < TOTAL * HZ; i++) {
    const t = i / HZ; if (loop) L.push(copy(M.R));
    if (M.R.phase === 'home' && t >= S.drag) { M.held = true;
      M.R.dragged = .72 * ease(S.drag, S.put, t);
      if (t >= S.put) { M.held = false;
        M.begin(); } }
    if (M.R.phase === 'upload' && !M.R.cuts.length && M.R.conf === 64 && M.R.partMb >= 2.4) { S.cutLink = t;
      M.cutLink();
      } if (M.R.phase === 'cutOff' && t >= S.resume) M.resume();
    if (M.R.phase === 'ready' && t >= S.duplicate && !M.R.copied) M.copyLink();
    if (M.R.phase === 'ready' && t >= S.newFile - 1e-6) M.newFile();
    M.move(1 / HZ);
  }
  if (M.R.phase !== 'home') throw new Error('The demo does not fit into its period: ' + M.R.phase); return L;
}
const L = recordLoop(), NUMBERS = ['foldT', 'dragged', 'rideT', 'partMb', 'total', 'x', 'vx', 'storm', 'afterglow', 'sinceResume', 'flash', 'arrival', 'returnT', 'copied', 'cutX'];
export function film(v) {
  const q = Math.min(L.length - 1, Math.max(0, v * HZ)), i = Math.floor(q), f = q - i, A = L[i], B = L[Math.min(L.length - 1, i + 1)], R = copy(A);
  if (B.phase === A.phase || (A.phase !== 'goBack' && B.phase !== 'home')) { for (const n of NUMBERS) if (B[n] >= A[n] || n === 'vx' || n === 'storm' || n === 'afterglow' || n === 'dragged') R[n] = lerp(A[n], B[n], f);
    for (let k = 0; k < CHUNKS; k++) R.ok[k] = lerp(A.ok[k], B.ok[k], f);
    for (let k = 0; k < VIEWS; k++) R.w[k] = lerp(A.w[k], B.w[k], f);
    R.cuts.forEach((k, j) => { if (B.cuts[j]) k.a = lerp(k.a, B.cuts[j].a, f); }); }
  return R;
}

// ---------- from the model to the picture: every fold and position ----------
export function appearance(R, H = {}) {
  const m = R.rideT, k = R.foldT, goBack = R.phase === 'goBack'; Object.assign(H, R);
  if (R.phase === 'goBack') H.envelopeFold = [1, 1, 1, 1, 1, 0];
  else if (m <= 0) H.envelopeFold = [1 - ease(.12, 1.0, k), 1 - ease(1.1, 1.85, k) + .16 * ease(.05, 1, R.dragged), 1 - ease(.62, 1.25, k), 1 - ease(.72, 1.35, k), 1 - ease(.5, 1.1, k), .5 * ease(0, .5, k) * (1 - ease(1.2, 1.9, k))];
  else H.envelopeFold = [.10 * ease(.5, 1.5, m) + .90 * ease(4.5, 6.8, m), Math.max(.16 * R.dragged, ease(0, 1.1, m)), ease(.3, 1.25, m), ease(.22, 1.15, m), ease(.45, 1.3, m), ease(.4, 1.7, m) * (1 - ease(4.7, 6.8, m))];
  const present = !goBack || R.returnT < RETURN_END; const assemble = goBack ? 1 - ease(1.75, 2.55, R.returnT) : 1; H.shrink = goBack ? 1 - ease(2.25, 2.85, R.returnT) : 1;   // inside the depot the train folds up again
  H.lf = m <= 0 ? 0 : Math.max(.002, ease(.55, 2.75, m) * assemble) * +present; H.locoLie = ease(1.35, 2.55, m);
  H.vf = [ease(1.5, 3.2, m) * assemble, ease(1.8, 3.6, m) * assemble]; H.vs = [ease(1.2, 2.35, m), ease(1.3, 2.7, m)]; H.wagonLie = [ease(1.3, 2.5, m), ease(1.5, 2.8, m)];
  H.qk = goBack ? 1 - ease(1.75, 2.85, R.returnT) : ease(.75, 2.35, m);
  H.lamp = ease(2.4, 3.2, m) * (1 - (goBack ? ease(1.2, 2, R.returnT) : 0));
  H.smoke = ease(2.9, 3.8, m) * (goBack ? 1 - ease(.9, 1.7, R.returnT) : 1) * lerp(1, .22, R.storm) * (1 - .55 * ease(0, 1.4, R.arrival));
  H.inside = ease(.1, 1.1, m) * (1 - ease(4.2, 5.8, m));
  return H;
}
