// MP3 encoder: MPEG-1 Layer III, long blocks, constant bitrate. Mono or stereo, 32/44.1/48 kHz.
// Path: 32-band filter -> MDCT -> alias reduction -> quantization (within the bit budget) -> Huffman -> frame.
import { SFB, HUFFMAN, LINBITS, QUADS, WINDOW } from './mp3-tables.js';

const PI = Math.PI, DELAY = 528;      // delay of the encoder itself (samples); it is written into the Info tag
const BITRATE = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], FREQUENCY = [44100, 48000, 32000];

const C = new Float64Array(512);
for (let i = 0; i <= 256; i++) { const w = WINDOW[i] / 65536 / 32; C[i] = w; if (i) C[512 - i] = i & 63 ? -w : w; }
const BOWL = new Float64Array(32 * 64);
for (let k = 0; k < 32; k++) for (let i = 0; i < 64; i++) BOWL[k * 64 + i] = Math.cos((2 * k + 1) * (i - 16) * PI / 64);
const MDCT = new Float64Array(18 * 36);
for (let i = 0; i < 18; i++) for (let k = 0; k < 36; k++) MDCT[i * 36 + k] = Math.sin(PI / 36 * (k + .5)) * Math.cos(PI / 72 * (2 * k + 19) * (2 * i + 1)) / 9;
const CI = [-.6, -.535, -.33, -.185, -.095, -.041, -.0142, -.0037], CS = CI.map((c) => 1 / Math.sqrt(1 + c * c)), CA = CI.map((c) => c / Math.sqrt(1 + c * c));

class Bits {
  constructor(n) { this.b = new Uint8Array(n); this.p = 0; }
  write(q, n) {
    for (let i = n - 1; i >= 0; i--) { if ((q >>> i) & 1) this.b[this.p >> 3] |= 128 >> (this.p & 7); this.p++; }
  }
}

// one channel: state of the filter and the previous band samples
class Channel {
  constructor() { this.x = new Float64Array(512); this.j = 0; this.old = new Float64Array(576); this.fresh = new Float64Array(576); this.y = new Float64Array(64); }
  // 576 frequency coefficients from 576 pcm samples
  analysis(pcm, o, xr) {
    const { x, y, old, fresh } = this;
    for (let s = 0; s < 18; s++) {
      this.j = (this.j - 32) & 511; const j = this.j;
      for (let i = 0; i < 32; i++) { const q = o + s * 32 + i; x[(j + 31 - i) & 511] = q < pcm.length ? pcm[q] : 0; }
      for (let i = 0; i < 64; i++) { let a = 0; for (let m = i; m < 512; m += 64) a += C[m] * x[(j + m) & 511]; y[i] = a; }
      for (let k = 0; k < 32; k++) { let a = 0; const b = k * 64; for (let i = 0; i < 64; i++) a += BOWL[b + i] * y[i]; fresh[k * 18 + s] = k & s & 1 ? -a : a; }
    }
    for (let k = 0; k < 32; k++) for (let i = 0; i < 18; i++) {
      let a = 0; const b = i * 36, q = k * 18;
      for (let n = 0; n < 18; n++) a += MDCT[b + n] * old[q + n] + MDCT[b + 18 + n] * fresh[q + n];
      xr[q + i] = a;
    }
    for (let k = 1; k < 32; k++) for (let i = 0; i < 8; i++) {
      const a = k * 18 - 1 - i, b = k * 18 + i, u = xr[a], d = xr[b]; xr[a] = u * CS[i] + d * CA[i]; xr[b] = d * CS[i] - u * CA[i];
    }
    this.old = fresh; this.fresh = old;
  }
}

function pairBit(j, lin, ix, a, b) {
  const H = HUFFMAN[j]; let s = 0;
  for (let i = a; i < b; i += 2) {
    let x = ix[i], y = ix[i + 1]; if (x) s++; if (y) s++;
    if (lin) { if (x > 14) { x = 15; s += lin; } if (y > 14) { y = 15; s += lin; } }
    s += H.u[x * H.n + y];
  }
  return s;
}
function selectChart(ix, a, b) {
  let m = 0; for (let i = a; i < b; i++) if (ix[i] > m) m = ix[i];
  if (!m) return { j: 0, bit: 0 };
  if (m > 15) { let j = 24; while ((1 << LINBITS[j]) - 1 < m - 15) j++; return { j, bit: pairBit(24, LINBITS[j], ix, a, b) }; }
  let most = null;
  for (const j of m < 2 ? [1, 2, 3, 5, 6, 7] : m < 3 ? [2, 3, 5, 6, 7] : m < 4 ? [5, 6, 7, 15] : m < 6 ? [7, 15] : [15]) { const bit = pairBit(j, 0, ix, a, b); if (!most || bit < most.bit) most = { j, bit }; }
  return most;
}

const ix0 = new Int32Array(576);
// quantizes with the given step and counts the bits; null when a value is too large
function quantize(x34, gg, sfb, ix) {
  const q = 2 ** (-(gg - 210) * 3 / 16); let end = 576;
  for (let i = 0; i < 576; i++) { const v = Math.floor(x34[i] * q + .4054); if (v > 8191) return null; ix[i] = v; }
  while (end > 0 && !ix[end - 1]) end--; end += end & 1;
  let large = end, quad = 0, a = 0, b = 0;
  while (large >= 4 && ix[large - 1] < 2 && ix[large - 2] < 2 && ix[large - 3] < 2 && ix[large - 4] < 2) {
    large -= 4; quad++; const v = ix[large] * 8 + ix[large + 1] * 4 + ix[large + 2] * 2 + ix[large + 3], s = ix[large] + ix[large + 1] + ix[large + 2] + ix[large + 3]; a += QUADS.u[v] + s; b += 4 + s;
  }
  let r0 = 0, r1 = 0;                                     // large values are split into three regions
  while (r0 < 15 && sfb[r0 + 2] <= large / 3) r0++;
  while (r1 < 7 && r0 + r1 + 3 < 22 && sfb[r0 + r1 + 3] <= large * 2 / 3) r1++;
  const c = [0, Math.min(sfb[r0 + 1], large), Math.min(sfb[r0 + r1 + 2], large), large], tables = [0, 1, 2].map((i) => selectChart(ix, c[i], c[i + 1]));
  return { gg, large, quad, r0, r1, c, tables, tb: b < a ? 1 : 0, bit: tables[0].bit + tables[1].bit + tables[2].bit + Math.min(a, b) };
}
function fitToBudget(xr, budget, sfb) {
  const x34 = new Float64Array(576); let m = 0; for (let i = 0; i < 576; i++) { const a = Math.abs(xr[i]); if (a > m) m = a; x34[i] = Math.sqrt(a * Math.sqrt(a)); }
  const ix = new Int32Array(576); if (m < 1e-7) return { ...quantize(x34, 210, sfb, ix), ix };
  let low = 60, up = 255; while (low < up) { const o = (low + up) >> 1, r = quantize(x34, o, sfb, ix0); if (r && r.bit <= budget) up = o; else low = o + 1; }
  return { ...quantize(x34, up, sfb, ix), ix };
}

function writeMainData(B, g, xr) {
  const { ix } = g, mark = (i) => B.write(xr[i] < 0 ? 1 : 0, 1);
  for (let m = 0; m < 3; m++) {
    const { j } = g.tables[m]; if (!j) continue; const lin = LINBITS[j] || 0, H = HUFFMAN[lin ? 24 : j];
    for (let i = g.c[m]; i < g.c[m + 1]; i += 2) {
      const x = ix[i], y = ix[i + 1], a = lin ? Math.min(x, 15) : x, b = lin ? Math.min(y, 15) : y, k = a * H.n + b; B.write(H.k[k], H.u[k]);
      if (lin && x > 14) B.write(x - 15, lin); if (x) mark(i);
      if (lin && y > 14) B.write(y - 15, lin); if (y) mark(i + 1);
    }
  }
  for (let q = 0, i = g.large; q < g.quad; q++, i += 4) {
    const v = ix[i] * 8 + ix[i + 1] * 4 + ix[i + 2] * 2 + ix[i + 3]; if (g.tb) B.write(15 - v, 4); else B.write(QUADS.k[v], QUADS.u[v]);
    for (let n = 0; n < 4; n++) if (ix[i + n]) mark(i + n);
  }
}

// channels: [Float32Array] (1 or 2), values -1..1. Returns a Uint8Array (a complete .mp3 file)
export function encodeMp3(channels, frequency, { bitrate, progress } = {}) {
  const nk = Math.min(2, channels.length), si = FREQUENCY.indexOf(frequency); if (si < 0 || !nk) throw new Error('Sample rate: 32000, 44100 or 48000');
  bitrate ??= nk === 2 ? 192 : 128; const bi = BITRATE.indexOf(bitrate), N = channels[0].length, frames = Math.ceil((N + DELAY + 529) / 1152), side = nk === 2 ? 32 : 17;
  const sfb = SFB[frequency], K = Array.from({ length: nk }, () => new Channel()), xr = [0, 1].map(() => Array.from({ length: nk }, () => new Float64Array(576)));
  const exact = 144000 * bitrate / frequency, uz = (n) => Math.floor((n + 1) * exact + 1e-6) - Math.floor(n * exact + 1e-6), exit = new Uint8Array(Math.ceil((frames + 1) * exact) + 8); let p = 0;
  const header = (B, filler) => { B.write(0xfffb, 16); B.write(bi, 4); B.write(si, 2); B.write(filler, 1); B.write(0, 1); B.write(nk === 2 ? 0 : 3, 2); B.write(4, 6); };

  const total = (() => { let s = 0; for (let n = 0; n <= frames; n++) s += uz(n); return s; })();
  { // first frame: the Info tag with the encoder delay and the padding at the end. A player that ignores this field plays at most 2208 samples more (50 ms at 44.1 kHz)
    const u = uz(0), B = new Bits(u); header(B, u - Math.floor(exact)); B.p = (4 + side) * 8; const text = (s) => { for (const c of s) B.write(c.charCodeAt(0), 8); };
    text('Info'); B.write(15, 32); B.write(frames, 32); B.write(total, 32); for (let i = 0; i < 100; i++) B.write(Math.floor(i * 2.56), 8); B.write(0, 32);
    text('SOUND1.00'); B.p += 8 * 12; B.write(DELAY, 12); B.write(frames * 1152 - N - DELAY, 12); exit.set(B.b, p); p += u;   // a neutral tag of nine bytes, then the delay and the padding
  }
  for (let n = 0; n < frames; n++) {
    const u = uz(n + 1), B = new Bits(u), common = (u - 4 - side) * 8; let bitsLeft = common; const G = [[], []];
    for (let g = 0; g < 2; g++) for (let c = 0; c < nk; c++) {
      K[c].analysis(channels[c], (n * 2 + g) * 576, xr[g][c]); const s = fitToBudget(xr[g][c], Math.min(4095, Math.floor(bitsLeft / ((1 - g) * nk + nk - c))), sfb); G[g][c] = s; bitsLeft -= s.bit;
    }
    header(B, u - Math.floor(exact)); B.write(0, 9); B.write(0, nk === 2 ? 3 : 5); B.write(0, 4 * nk);
    for (const gr of G) for (const s of gr) {
      B.write(s.bit, 12); B.write(s.large / 2, 9); B.write(s.gg, 8); B.write(0, 4); B.write(0, 1); for (const t of s.tables) B.write(t.j, 5);
      B.write(s.r0, 4); B.write(s.r1, 3); B.write(0, 2); B.write(s.tb, 1);
    }
    for (let g = 0; g < 2; g++) for (let c = 0; c < nk; c++) writeMainData(B, G[g][c], xr[g][c]);
    exit.set(B.b, p); p += u; if (progress && n % 40 === 0) progress(n / frames);
  }
  return exit.subarray(0, p);
}
