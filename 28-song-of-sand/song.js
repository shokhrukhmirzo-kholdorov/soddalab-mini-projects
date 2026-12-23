// The score. Every bar is computed on its own (3 bars long with its tail) and then summed,
// so the song starts from any place in under a second. 96 beats per minute: 1 bar = 2.5 s.
import * as C from './instruments.js';
export const SR = C.SR, BEAT = .625, BAR = 2.5, BARS = 64, DURATION = BAR * BARS, BANDS = 8;
export const BAR_N = Math.round(BAR * SR), TAIL = 3;                  // one bar reaches into up to 3 bars
const STEP = BEAT / 4, PI2 = Math.PI * 2;

// Structure: 0 intro · 8 rhythm · 16 verse · 26 rise · 28 climax (01:10) · 40 calm · 46 rise · 48 second climax · 60 ending
const within = (b, ...q) => q.some(([x, y]) => b >= x && b < y);
const isClimax = (b) => within(b, [28, 40], [48, 60]), hasRhythm = (b) => within(b, [8, 40], [46, 62]), isRise = (b) => b === 26 || b === 46;

// Each album: scale, chords (4 bars), bass, two melodies [beat, length, step] and its own rhythm (16 steps)
const ALBUM = {
  desert: {                                       // desert mood: lute, drum bass, frame drum
    root: 62, seed: 5, scaleSteps: [0, 2, 3, 5, 7, 8, 11], bass: [38, 34, 31, 33], level: .78,
    chords: [[50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [43, 55, 58, 62, 69], [45, 55, 58, 61, 64]],
    melody: [[0, .75, 4], [.75, .25, 5], [1, .5, 4], [1.5, .5, 3], [2, 1, 2], [3, .5, 3], [3.5, .5, 4], [4, 1, 5], [5, .5, 4], [5.5, .5, 3], [6, 1.25, 2], [7.5, .5, 1],
      [8, .75, 3], [8.75, .25, 4], [9, .5, 3], [9.5, .5, 2], [10, 1, 1], [11, .5, 0], [11.5, .5, 1], [12, 1, -1], [13, .5, 0], [13.5, .5, 1], [14, .5, 2], [14.5, .5, 1], [15, 1, 4]],
    reply: [[0, 2, 7], [2, .5, 8], [2.5, .5, 7], [3, 1, 4], [4, 2, 9], [6, 1, 8], [7, 1, 7], [8, 1.5, 8], [9.5, .5, 9], [10, 1, 10], [11, 1, 9], [12, 2, 8], [14, 1, 6], [15, 1, 7]],
    kick: [[[0, 1], [6, .7], [10, .8]], [[0, 1], [4, .92], [8, 1], [12, .92]]],
    clap: [4, 12], woodblock: [3, 6, 11, 14], openHat: [2, 6, 10, 14], frameDrum: 1,
    bassQuiet: [[0, 5, 0], [6, 3, 0], [10, 4, 0], [14, 2, 7]], bassLoud: [[0, 2.6, 0], [3, 2.6, 0], [6, 2, 12], [8, 1.6, 0], [10, 1.4, 7], [11, 2.6, 0], [14, 1.8, 10]],
    stab: [0, 3, 6, 11, 14], arp: [0, 1, 2, 4, 5, 7, 8, 9, 10, 12, 13, 15],
  },
  valley: {                                       // calm, swinging rhythm: electric piano
    root: 57, seed: 5, scaleSteps: [0, 2, 3, 5, 7, 9, 10], bass: [33, 41, 36, 31], level: .83, swing: .034,
    chords: [[45, 55, 59, 60, 64], [41, 52, 57, 60, 67], [48, 55, 59, 62, 64], [43, 54, 57, 59, 62]],
    melody: [[0, .5, 7], [.5, .5, 6], [1, 1, 4], [2.5, .5, 3], [3, 1, 4], [4, .5, 2], [4.5, .5, 3], [5, 1, 4], [6.5, .5, 6], [7, 1, 7], [8, 1.5, 9], [9.5, .5, 8], [10, 1, 7], [11, 1, 6],
      [12, .5, 4], [12.5, .5, 6], [13, 1, 4], [14, .5, 3], [14.5, .5, 1], [15, 1, 2]],
    reply: [[0, 1.5, 11], [1.5, .5, 9], [2, 2, 8], [4, 1.5, 9], [5.5, .5, 8], [6, 2, 7], [8, 1, 8], [9, 1, 9], [10, 2, 11], [12, 2, 10], [14, 1, 8], [15, 1, 7]],
    kick: [[[0, 1], [7, .6], [10, .9]], [[0, 1], [3, .5], [7, .7], [10, .95]]], softKick: 1,
    clap: [4, 12], tight: 1, woodblock: [7, 15], openHat: [14], frameDrum: .55,
    bassQuiet: [[0, 6, 0], [7, 2, 0], [10, 5, 7]], bassLoud: [[0, 5, 0], [6, 1.5, 12], [7, 2.5, 0], [10, 3, 0], [13, 1.4, 7], [14, 2, 10]],
    piano: [[0, 5], [7, 2.4], [10, 5]], arp: [0, 3, 6, 8, 11, 14],
  },
  night: {                                         // night road: running synth bass and arpeggio
    root: 64, seed: 3, scaleSteps: [0, 1, 3, 5, 7, 8, 10], bass: [40, 36, 33, 35], level: .80,
    chords: [[52, 59, 62, 66, 67], [48, 55, 59, 64, 67], [45, 55, 59, 60, 64], [47, 54, 57, 62, 66]],
    melody: [[0, 1, 0], [1, .5, 2], [1.5, .5, 3], [2, 1.5, 4], [3.5, .5, 3], [4, 1, 5], [5, 1, 4], [6, .5, 2], [6.5, 1.5, 3], [8, .75, 4], [8.75, .25, 5], [9, 1, 4], [10, .5, 3], [10.5, .5, 2], [11, 1, 0],
      [12, 1, 1], [13, .5, 3], [13.5, .5, 1], [14, 1, -1], [15, 1, 0]],
    reply: [[0, 2, 9], [2, 2, 7], [4, 1, 9], [5, 1, 10], [6, 2, 11], [8, 1.5, 10], [9.5, .5, 9], [10, 2, 7], [12, 1, 8], [13, 1, 7], [14, 2, 6]],
    kick: [[[0, 1], [8, .95]], [[0, 1], [4, .95], [8, 1], [12, .95]]],
    clap: [4, 12], woodblock: [7, 10], openHat: [2, 6, 10, 14], frameDrum: 0, synthBass: 1,
    bassQuiet: [[2, 1.2, 0], [3, .9, 0], [6, 1.2, 0], [7, .9, 12], [10, 1.2, 0], [11, .9, 0], [14, 1.2, 0], [15, .9, 7]],
    bassLoud: [[1, .8, 0], [2, 1.2, 0], [3, .9, 12], [5, .8, 0], [6, 1.2, 0], [7, .9, 12], [9, .8, 0], [10, 1.2, 0], [11, .9, 7], [13, .8, 0], [14, 1.2, 0], [15, .9, 10]],
    stab: [0, 6, 12], arp: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  },
};
export const ALBUMS = Object.keys(ALBUM);
const DRUM_LOW = [0, 6, 10], DRUM_RIM = [[2, .55], [3, .35], [5, .6], [8, .5], [13, .5], [14, .75], [15, .4]];

// ---------- kick table: it also drives the ducking of the other sounds ----------
function kickSteps(A, b) {
  if (b < 0 || b >= BARS || !hasRhythm(b)) return [];
  const q = A.kick[isClimax(b) ? 1 : 0];
  if (b === 27 || b === 47) return A.kick[1].filter(([x]) => x < 8);   // the rhythm stops before the climax to take a breath
  return b === 46 ? [[0, 1]] : q;
}
function ducking(A, b) {                                                    // gain curve for 3 bars
  const e = new Float32Array(TAIL * BAR_N).fill(1);
  for (let k = -1; k < TAIL; k++) {
    const depth = isClimax(b + k) ? .62 : .38;
    for (const [q, v] of kickSteps(A, b + k)) {
      const s = k * BAR_N + Math.round(q * STEP * SR), n = Math.round(.30 * SR);
      for (let i = Math.max(0, -s); i < n && s + i < e.length; i++) { const f = i / n, y = 1 - depth * v * (1 - f * f * (3 - 2 * f)) * Math.min(1, i / 90); if (y < e[s + i]) e[s + i] = y; }
    }
    if (b + k === 27 || b + k === 47) {                                   // the last two steps before the climax are almost silent
      const s = k * BAR_N + Math.round(14 * STEP * SR), n = Math.round(2 * STEP * SR);
      for (let i = 0; i < n; i++) if (s + i >= 0 && s + i < e.length) e[s + i] *= 1 - .88 * Math.min(1, i / 1200) * Math.min(1, (n - i) / 200);
    }
  }
  return e;
}

export function createBar(albumName, b) {
  const A = ALBUM[albumName]; if (!A) throw new Error('No such album: ' + albumName);
  const N = TAIL * BAR_N, blank = () => new Float32Array(N), L = blank(), R = blank(), dL = blank(), dR = blank(), aL = blank(), aR = blank(), r = C.random(b * 7919 + A.seed * 104729);
  // adds x at step q of the bar; ducked: gets a little quieter on each kick; echo: share sent to the delay
  const add = (x, q, strength, { pan = 0, mirror: echo = 0, ducked = false, looseness = 0 } = {}) => {
    const wide = !!x.l, xl = wide ? x.l : x, xr = wide ? x.r : x, l = wide ? strength : strength * Math.cos((pan + 1) * Math.PI / 4), o = wide ? strength : strength * Math.sin((pan + 1) * Math.PI / 4);
    const swingDelay = A.swing && Math.round(q) % 2 ? A.swing : 0, s = Math.round((q * STEP + swingDelay + r() * looseness) * SR), n = Math.min(xl.length, N - s), PL = ducked ? dL : L, PR = ducked ? dR : R;
    for (let i = 0; i < n; i++) { const y = xl[i] * l, z = xr[i] * o; PL[s + i] += y; PR[s + i] += z; if (echo) { aL[s + i] += y * echo; aR[s + i] += z * echo; } }
  };
  const pitch = (p) => { const n = A.scaleSteps.length, o = Math.floor(p / n); return A.root + 12 * o + A.scaleSteps[p - o * n]; };
  const k = b % 4, ak = A.chords[k], climax = isClimax(b), secondClimax = within(b, [48, 60]), calm = within(b, [40, 48]), rhythm = hasRhythm(b), lastOfSection = b % 8 === 7, INS = .006;

  // ---------- chords ----------
  const bright = b < 8 ? 500 + b * 90 : calm ? 800 + (b - 40) * 130 : b >= 60 ? 1300 - (b - 60) * 220 : climax ? 2300 : b >= 24 ? 1200 + (b - 24) * 420 : 1150;
  add(C.pad(albumName + b, rhythm ? ak.slice(1) : ak, BAR, (t) => bright * (1 + .3 * Math.sin(PI2 * (b * BAR + t) / 20) + .2 * Math.sin(PI2 * t / BAR))), 0, climax ? .023 : b < 8 ? .017 + b * .0008 : .026, { ducked: true });
  if (climax && A.stab) for (const q of A.stab) add(C.stab(ak.slice(1).map((m) => m + (secondClimax ? 12 : 0)), secondClimax ? 4200 : 3400), q, q ? .052 : .064, { ducked: true, mirror: .22 });
  if (A.piano && b >= 2) for (const [q, u] of A.piano) add(C.piano(ak.slice(1), u * STEP), q, (q ? .055 : .07) * (b < 8 ? .6 : 1), { ducked: true, mirror: .15, looseness: INS });

  // ---------- arpeggio ----------
  if (within(b, [2, 28], [30, 40], [42, 62])) {
    const amount = b < 8 ? .022 + b * .003 : calm ? .05 : climax ? .036 : .042, pattern = [0, 2, 1, 3, 2, 3, 1, 2];
    for (const q of A.arp) add(C.bell(ak[1 + pattern[q % 8]] + (climax && q % 3 === 0 ? 24 : 12)), q, amount * (q % 4 ? .75 : 1), { pan: .6 * Math.sin(q * 1.3 + b), mirror: .5, ducked: rhythm });
    if (A.synthBass) for (const q of A.arp) if (b >= 12) add(C.pluck(ak[1 + pattern[(q * 3) % 8]] + 12, .1, 700 + (bright - 700) * 1.4), q, climax ? .075 : .05, { pan: q % 2 ? .45 : -.45, mirror: .3, ducked: true });
  }

  // ---------- bass ----------
  if (within(b, [8, 27], [28, 40], [48, 62])) for (const [q, u, d] of climax ? A.bassLoud : A.bassQuiet) {
    const m = A.bass[k] + d;
    if (A.synthBass) add(C.bass(m, u * STEP, climax ? 1900 : 900), q, .26, { ducked: true });
    else if (climax) add(C.drumBass(m, u * STEP), q, d ? .24 : .30, { ducked: true });
    else add(C.bass(m, u * STEP, 650), q, .24, { ducked: true });
  }

  // ---------- percussion ----------
  for (const [q, v] of kickSteps(A, b)) add(C.kick(A.softKick ?? 0), q, .50 * v);
  if (within(b, [12, 27], [28, 40], [48, 60])) for (const q of A.clap) { add(C.clap(b % 2, !!A.tight), q, climax ? .34 : .26, { pan: .06, mirror: .12, looseness: .003 }); if (climax) add(C.clap(2, false), q, .12, { pan: -.3 }); }
  if (within(b, [16, 26], [28, 40], [48, 62])) for (const q of A.woodblock) add(C.woodblock(), q, climax ? .10 : .07, { pan: .35, mirror: .25, looseness: INS });
  if (A.frameDrum && within(b, [6, 40], [44, 62])) {
    for (const q of DRUM_LOW) add(C.frameDrum(0, q % 3), q, .17 * A.frameDrum, { pan: -.18, looseness: INS });
    for (const [q, g] of DRUM_RIM) add(C.frameDrum(1, q % 4), q, .17 * g * A.frameDrum * (.85 + .3 * r()), { pan: .28, mirror: .1, looseness: INS });
  }
  if (within(b, [4, 27], [28, 40], [44, 47], [48, 62])) for (let q = 0; q < 16; q++) {
    if (b < 8 && q % 2) continue;
    add(C.cymbal(q % 4 === 2 ? .034 : .017, q % 5, .004), q, [.10, .055, .15, .07][q % 4] * (climax ? 1.15 : .8) * (.88 + .24 * r()), { pan: -.38, looseness: .004 });
  }
  if (within(b, [20, 26], [28, 40], [48, 60])) for (const q of A.openHat) add(C.cymbal(.075, 7), q, climax ? .13 : .08, { pan: .22 });

  // ---------- section borders ----------
  if (b === 28 || b === 48) { add(C.boom(), 0, .34); add(C.cymbal(.42, 9), 0, .24, { pan: -.12, mirror: .15 }); }
  if (b === 16 || b === 36 || b === 56) add(C.cymbal(.34, 8), 0, .13, { pan: .2 });
  if (isRise(b)) add(C.riser(ak.slice(1), BAR * 2 - 2 * STEP), 0, .05, { mirror: .2 });
  if (b === 27 || b === 47) for (let i = 0; i < 20; i++) { const q = i < 8 ? i : 8 + (i - 8) * .5; if (q < 14) add(C.frameDrum(1, i % 4), q, .05 + .14 * (q / 14) ** 1.6, { pan: i % 2 ? .3 : -.3, mirror: .1 }); }
  if (lastOfSection && rhythm && !within(b, [27, 28], [47, 48]) && b < 60) for (const [q, v, t] of [[12, .6, 0], [13, .5, 1], [13.5, .4, 1], [14, .8, 0], [15, .7, 1], [15.5, .6, 1]]) add(C.frameDrum(t, q * 2 % 4), q, .2 * v, { pan: q % 2 ? .35 : -.2, mirror: .2 });

  // ---------- melody: the lute leads, the climax adds a synth and an octave, the calm part has a flute ----------
  if (within(b, [4, 8], [16, 26], [28, 44], [48, 62])) {
    const sparse = within(b, [4, 8], [16, 20]);
    for (const [x, u, p] of A.melody) {
      if (Math.floor(x / 4) !== k || sparse && (x * 4) % 4 && u < .75) continue;
      const q = (x % 4) * 4, m = pitch(p);
      add(C.lute(m, Math.min(2.4, u * BEAT + 1.1), Math.round(q) % 2), q, climax ? .34 : .27, { pan: -.12, mirror: .28, looseness: INS });
      if (climax) { add(C.lute(m - 12, u * BEAT + .7, 2), q, .15, { pan: .22, mirror: .1 }); add(C.pluck(m + 12, u * BEAT * .9, 3600), q, secondClimax ? .10 : .07, { pan: .15, mirror: .35, ducked: true }); }
      if (u >= 1 && climax && !A.synthBass) for (let i = 1; i < 4; i++) add(C.lute(m, .5, 3), q + (u - .5) * 4 + i / 2, .09 + i * .02, { pan: -.25, mirror: .2 });      // tremolo
    }
  }
  if (within(b, [36, 40], [40, 46], [52, 60])) A.reply.forEach(([x, u, p], i) => {
    if (Math.floor(x / 4) !== k) return;
    const m = pitch(p); add(C.flute(m, u * BEAT - .03, i ? pitch(A.reply[i - 1][2]) : 0), (x % 4) * 4, calm ? .10 : .105, { pan: .1, mirror: .34 });
    if (secondClimax && k % 2 === 0) add(C.flute(pitch(p - 2), u * BEAT - .03, 0), (x % 4) * 4, .045, { pan: -.4, mirror: .3 });                // a second voice a third below
  });
  if (b === BARS - 1) for (const m of [A.bass[0] + 12, ...ak]) add(C.lute(m, 2.3, 4), 0, .14, { mirror: .3 });

  return finish(b, { A, L, R, dL, dR, aL, aR, N });
}

// ducking, delay (dotted eighth, left and right) and clarity; everything is linear, so the bars add up without a seam
function finish(b, { A, L, R, dL, dR, aL, aR, N }) {
  const e = ducking(A, b), D = Math.round(BEAT * .75 * SR), c = 1 - Math.exp(-PI2 * 2600 / SR);
  let fl = 0, fr = 0, yl = 0, yr = 0;
  for (let i = 0; i < N; i++) {
    let l = L[i] + dL[i] * e[i], r = R[i] + dR[i] * e[i];
    if (i >= D) { fl += .34 * (aR[i - D] - fl); fr += .34 * (aL[i - D] - fr); aL[i] += fl * .45; aR[i] += fr * .45; l += fl * .55; r += fr * .55; }
    yl += c * (l - yl); yr += c * (r - yr); l += .5 * (l - yl); r += .5 * (r - yr);
    const t = b * BAR + i / SR, s = A.level * Math.min(1, t / .02) * Math.min(1, Math.max(0, DURATION - t) / 3) * Math.min(1, (N - i) / 13000);
    L[i] = l * s; R[i] = r * s;
  }
  return { L, R };
}

// sums all bars (for the envelope and for tests)
export function create(albumName) {
  const N = BARS * BAR_N, L = new Float32Array(N), R = new Float32Array(N);
  for (let b = 0; b < BARS; b++) { const x = createBar(albumName, b), s = b * BAR_N; for (let i = 0; i < x.L.length && s + i < N; i++) { L[s + i] += x.L[i]; R[s + i] += x.R[i]; } }
  return { L, R };
}
// Envelope: 8 bands x 8 times/s and the total level 24 times/s (0..255)
export function envelope(L, R) {
  const N = L.length, CH = [55, 120, 240, 480, 950, 1900, 3800, 7600], n8 = Math.round(DURATION * 8), n24 = Math.round(DURATION * 24), S = new Float32Array(n8 * BANDS), D = new Float32Array(n24);
  for (let c = 0; c < BANDS; c++) {
    let a = 0, b = 0; const g = Math.tan(Math.PI * CH[c] / SR), k = 1.1, d = 1 / (1 + g * (g + k));
    for (let i = 0; i < N; i++) { const x = (L[i] + R[i]) * .5, v3 = x - b, v1 = d * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; S[Math.min(n8 - 1, Math.floor(i / SR * 8)) * BANDS + c] += v1 * v1; }
  }
  for (let i = 0; i < N; i++) D[Math.min(n24 - 1, Math.floor(i / SR * 24))] += L[i] * L[i] + R[i] * R[i];
  const norm = (x, q) => { const m = [...x].sort((a, b) => a - b)[Math.floor(x.length * q)] || 1; return m; };
  const s8 = new Uint8Array(S.length), d8 = new Uint8Array(n24);
  for (let c = 0; c < BANDS; c++) { const q = S.filter((_, i) => i % BANDS === c).map(Math.sqrt), m = norm(q, .97); q.forEach((v, i) => { s8[i * BANDS + c] = Math.min(255, Math.round(255 * (v / m) ** .8)); }); }
  const q = D.map(Math.sqrt), m = norm(q, .985); q.forEach((v, i) => { d8[i] = Math.min(255, Math.round(255 * v / m)); });
  return { s8, d8 };
}
