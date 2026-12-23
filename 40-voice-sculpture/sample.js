// Sample recording: 60 seconds of synthesized sound that resembles a conversation. It is not a real voice and has no words.
// Two "speakers" take turns; seconds 30-34 are complete silence.
import { mulberry32 } from './random.js';

export const SAMPLE = { D: 60, hz: 32000, silence: [30, 34], a: 12, b: 34, c: 30 };

// phrases: [start, end, speaker, points of loudness (evenly spaced over 0..1)]
const PHRASES = [
  [.5, 4.9, 0, [.10, .22, .34, .2]], [5.2, 8.1, 1, [.22, .5, .62, .32]], [8.3, 11.8, 0, [.5, .66, .42, .16]],
  [12, 16.9, 1, [.22, .42, .56, .66]], [17, 24.9, 0, [.66, .84, 1, .96, .74, .6]], [25, 30, 1, [.58, .52, .42, .28, .15, .06]],
  [34, 38.6, 0, [.07, .24, .46, .7, .8, .5]], [38.9, 41.6, 1, [.3, .38, .24]], [41.9, 47.8, 0, [.42, .78, .9, .66, .36]],
  [48.1, 52.4, 1, [.44, .56, .34, .26]], [52.7, 59.4, 0, [.3, .36, .24, .15, .07]],
];
const SOUND = [{ f0: 118, k: 1 }, { f0: 196, k: 1.16 }];
const VOWELS = [[730, 1190, 2500], [400, 2050, 2650], [300, 2300, 3000], [500, 900, 2450], [340, 800, 2300], [560, 1700, 2500], [450, 1400, 2300]];

export function makeSample() {
  const { D, hz } = SAMPLE, N = D * hz, o = new Float32Array(N), r = mulberry32(86);
  for (const [t0, t1, speaker, tall] of PHRASES) {
    const V = SOUND[speaker], power = (u) => { const x = u * (tall.length - 1), i = Math.min(tall.length - 2, Math.floor(x)); return tall[i] + (tall[i + 1] - tall[i]) * (x - i); };
    let t = t0, phase = 0, p0 = 0, F = VOWELS[0].slice(), y1 = [0, 0, 0], y2 = [0, 0, 0], sh = 0, syllables = 2 + Math.floor(r() * 3);
    while (t < t1 - .06) {
      let uz = .13 + r() * .13; if (t1 - t - uz < .24) uz = t1 - t;   // the phrase ends exactly at t1
      const M = VOWELS[Math.floor(r() * VOWELS.length)], consonant = r() < .45, tb = .55 + r() * .45, og = r() * .16 - .06, a = Math.floor(t * hz), n = Math.floor(uz * hz);
      let c = [0, 0, 0], b1 = [0, 0, 0], b2 = [0, 0, 0];
      for (let i = 0; i < n && a + i < N; i++) {
        const u = i / n, T = (a + i) / hz, g = (T - t0) / (t1 - t0);
        if (i % 64 === 0) for (let f = 0; f < 3; f++) {   // the resonances of throat and mouth move smoothly to the next vowel
          F[f] += (M[f] * V.k - F[f]) * .09; const R = Math.exp(-Math.PI * (70 + f * 45) / hz); b1[f] = 2 * R * Math.cos(2 * Math.PI * F[f] / hz); b2[f] = -R * R; c[f] = (1 - R) * Math.sqrt(1 - 2 * R * Math.cos(4 * Math.PI * F[f] / hz) + R * R);
        }
        phase += V.f0 * (1.14 - .26 * g + og * u + .012 * Math.sin(34 * T)) / hz; phase -= Math.floor(phase);
        const p = phase < .6 ? Math.sin(Math.PI * phase / .6) ** 2 * (phase < .42 ? 1 : 1 - (phase - .42) * 2.6) : 0, w = r() * 2 - 1; sh += (w - sh) * .35;
        const q = consonant ? Math.min(1, u / .3) : 1, source = (p - .3) * q * .30 + (p - p0) * hz / 3100 * q + w * .008; p0 = p; let s = 0;
        for (let f = 0; f < 3; f++) { const y = c[f] * source + b1[f] * y1[f] + b2[f] * y2[f]; y2[f] = y1[f]; y1[f] = y; s += y * [1, 3, 2.6][f]; }
        const envelope = Math.min(1, u * n / (hz * .018), (1 - u) * n / (hz * .03)), fade = Math.min(1, (T - t0) * 40, (t1 - T) * 40);
        o[a + i] += (s * envelope * tb + (consonant && u < .28 ? sh * .022 * Math.sin(Math.PI * u / .28) : 0)) * power(g) * Math.max(0, fade);
      }
      t += uz; if (--syllables <= 0) { t += .05 + r() * .11; syllables = 2 + Math.floor(r() * 4); }
    }
  }
  let m = 0; for (let i = 0; i < N; i++) { const a = Math.abs(o[i]); if (a > m) m = a; } const k = .82 / m; for (let i = 0; i < N; i++) o[i] *= k;
  o.fill(0, SAMPLE.silence[0] * hz, SAMPLE.silence[1] * hz);
  return { specimen: true, title: null, D, hz, channels: [o] };
}
