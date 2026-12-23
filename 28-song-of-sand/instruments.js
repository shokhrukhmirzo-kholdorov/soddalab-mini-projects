// Instruments: each one computes a single sound. Sounds that repeat are kept in a cache,
// so the same bar comes out exactly the same in any thread and in any order.
export const SR = 44100;
const PI2 = Math.PI * 2, JN = 2048;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export const random = (a) => () => {
  a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
// every sound has its own fixed start number, so its random part is the same on every visit
const START = {
  desert: -1200742012, valley: 1896421528, night: -1658269340, stab: 1016956339,
  piano: -547564637, lute: -1458512030, flute: 445575851, bell: -1472529691,
  pluck: -1966610275, bass: 2008514221, drumBass: -612108287, kick: 1343584208,
  frameDrum: -1561092214, cymbal: -1887287392, clap: -1413250612, woodblock: 172828732,
  boom: -1927922867,
};
const seed = (s) => { const [, name, rest] = s.match(/^([A-Za-z]+)(.*)$/); let h = START[name]; for (const c of rest) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h; };

const cache = new Map();
function cached(key, fn) {
  let x = cache.get(key);
  if (!x) { if (cache.size > 420) cache.clear(); x = fn(random(seed(key))); cache.set(key, x); }
  return x;
}
const length = (s) => Math.round(s * SR);

// ---------- band-limited saw wave (upper harmonics cut off) ----------
const saws = new Map();
export function sawWave(f) {
  const g = Math.min(96, Math.max(3, Math.floor(15000 / f)));
  if (!saws.has(g)) {
    const j = new Float32Array(JN + 1);
    for (let k = 1; k <= g; k++) {
      const a = Math.cos(Math.PI / 2 * k / (g + 1)) / k;
      for (let i = 0; i <= JN; i++) j[i] += a * Math.sin(PI2 * k * i / JN);
    }
    saws.set(g, j);
  }
  return saws.get(g);
}
// adds a saw wave to array x
function addSaw(x, f, beginning, strength) {
  const j = sawWave(f), q = f / SR * JN;
  let p = beginning * JN;
  for (let i = 0; i < x.length; i++) {
    p += q; if (p >= JN) p -= JN;
    const k = p | 0;
    x[i] += (j[k] + (j[k + 1] - j[k]) * (p - k)) * strength;
  }
}
// low-pass filter; cutoff(t) gives the frequency, updated every 32 samples
function filter(x, cutoff, k) {
  let a = 0, b = 0, d = 0, g = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % 32 === 0) { g = Math.tan(Math.PI * Math.min(.45, cutoff(i / SR) / SR)); d = 1 / (1 + g * (g + k)); }
    const v3 = x[i] - b, v1 = d * (a + g * v3), v2 = b + g * v1;
    a = 2 * v1 - a; b = 2 * v2 - b; x[i] = v2;
  }
  return x;
}

// ---------- wide sounds: { l, r } ----------
// pad: four slightly detuned saws for every note; bright(t) is the filter frequency
export function pad(key, notes, uz, bright) {
  const r = random(seed(key)), n = length(uz + 1.1), l = new Float32Array(n), o = new Float32Array(n);
  for (const m of notes) for (let v = 0; v < 4; v++) {
    const pan = ((v - 1.5) / 1.5 * .85 + 1) * Math.PI / 4, f = hz(m) * 2 ** ((v - 1.5) * 8 / 1200), b = r();
    addSaw(l, f, b, Math.cos(pan)); addSaw(o, f, b, Math.sin(pan));
  }
  for (const x of [l, o]) {
    filter(x, bright, 1.1);
    for (let i = 0; i < n; i++) {
      const t = i / SR, e = Math.min(1, t / .4) * (t > uz ? Math.max(0, 1 - (t - uz) / 1.1) : 1);
      x[i] *= e * e * (3 - 2 * e);
    }
  }
  return { l, r: o };
}
// chord stab: a short super saw whose filter closes quickly
export const stab = (notes, bright) => cached('stab' + notes + '|' + bright, (r) => {
  const n = length(.5), l = new Float32Array(n), o = new Float32Array(n);
  for (const m of notes) for (let v = 0; v < 5; v++) {
    const pan = ((v - 2) / 2 * .8 + 1) * Math.PI / 4, f = hz(m) * 2 ** ((v - 2) * 9 / 1200), b = r();
    addSaw(l, f, b, Math.cos(pan)); addSaw(o, f, b, Math.sin(pan));
  }
  for (const x of [l, o]) {
    filter(x, (t) => 300 + bright * Math.exp(-t / .09), .8);
    for (let i = 0; i < n; i++) { const t = i / SR; x[i] *= Math.min(1, t / .003) * Math.exp(-t / .16) * Math.min(1, (.5 - t) / .08); }
  }
  return { l, r: o };
});
// electric piano: warm frequency modulation that drifts gently left and right
export const piano = (notes, uz) => cached('piano' + notes + '|' + uz, () => {
  const n = length(uz + .3), l = new Float32Array(n), o = new Float32Array(n);
  notes.forEach((m, q) => {
    const f = hz(m), late = Math.round(q * .009 * SR);
    for (let i = late; i < n; i++) {
      const t = (i - late) / SR, a = PI2 * f * t, so = Math.exp(-t / 1.1) * (t > uz ? Math.exp(-(t - uz) / .07) : 1) * Math.min(1, t / .003);
      const y = so * (Math.sin(a + 1.25 * Math.exp(-t / .35) * Math.sin(a)) + .13 * Math.exp(-t / .05) * Math.sin(a * 14));
      const s = .22 * Math.sin(PI2 * 3.2 * t); l[i] += y * (1 + s); o[i] += y * (1 - s);
    }
  });
  return { l, r: o };
});

// ---------- melody instruments ----------
// two-course lute: a plucked string model with the ring of a wooden body
export const lute = (m, uz, kind = 0) => cached(`lute${m}|${uz.toFixed(3)}|${kind}`, (r) => {
  const f = hz(m), n = length(uz), x = new Float32Array(n);
  for (const d of [0, 4.5]) {
    const T = SR / (f * 2 ** (d / 1200)) - .5, M = Math.floor(T), fr = T - M, bf = new Float32Array(M + 2);
    let lp = 0, old = 0, o = 0, hp = 0;
    for (let i = 0; i < M; i++) { lp += .68 * ((r() * 2 - 1) - lp); bf[i] = lp; }
    const c = Math.floor(M * .19); for (let i = M - 1; i >= c; i--) bf[i] -= .8 * bf[i - c];
    const count = Math.pow(.001, 1 / (f * (1.5 + 260 / f)));
    for (let i = 0; i < n; i++) {
      const a = bf[o], b = bf[(o + 1) % M], v = a + (b - a) * fr, y = (v * .74 + old * .26) * count;
      old = v; bf[o] = y; o = (o + 1) % M; hp += .008 * (v - hp); x[i] += v - hp;
    }
  }
  const w = PI2 * 235 / SR, q = .985, c1 = 2 * q * Math.cos(w), c2 = -q * q;
  let a1 = 0, a2 = 0;
  for (let i = 0; i < n; i++) {
    const y = x[i] * .045 + c1 * a1 + c2 * a2, t = i / SR; a2 = a1; a1 = y;
    x[i] = (x[i] + y * .55) * .6 * Math.min(1, t / .0015) * Math.min(1, (uz - t) / .25);
  }
  return x;
});
// flute: a soft lead that slides in from the previous note, then vibrates
export const flute = (m, uz, previous) => cached(`flute${m}|${uz}|${previous}`, (r) => {
  const f = hz(m), f0 = previous ? hz(previous) : f, n = length(uz + .28), x = new Float32Array(n);
  let p = 0, nf = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, g = f0 * (f / f0) ** (1 - Math.exp(-t / .045));
    p += g * (1 + .0065 * Math.min(1, Math.max(0, t - .22) / .35) * Math.sin(PI2 * 5.3 * t)) / SR;
    const a = PI2 * p; nf += .16 * ((r() * 2 - 1) - nf);
    const e = Math.min(1, t / .06) * (t > uz ? Math.exp(-(t - uz) / .07) : 1) * (.82 + .18 * Math.exp(-t / .3));
    x[i] = e * (Math.sin(a) + .34 * Math.sin(2 * a + .4) + .15 * Math.sin(3 * a + 1) + .05 * Math.sin(5 * a) + nf * .08 * (.3 + Math.exp(-t / .05)));
  }
  return x;
});
// glass bell for the arpeggio
export const bell = (m) => cached('bell' + m, () => {
  const f = hz(m), n = length(.75), x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, a = PI2 * f * t;
    x[i] = Math.min(1, t / .003) * Math.exp(-t / .17) * Math.sin(a + 1.7 * Math.exp(-t / .06) * Math.sin(a * 2.001)) * Math.min(1, (.75 - t) / .1);
  }
  return x;
});
// synth pluck: repeats the melody an octave higher in the climax
export const pluck = (m, uz, bright) => cached(`pluck${m}|${uz}|${bright}`, (r) => {
  const n = length(uz + .12), x = new Float32Array(n), f = hz(m);
  for (const d of [-6, 6]) addSaw(x, f * 2 ** (d / 1200), r(), .5);
  filter(x, (t) => 500 + bright * Math.exp(-t / .12), .7);
  for (let i = 0; i < n; i++) { const t = i / SR; x[i] *= Math.min(1, t / .003) * (.25 + .75 * Math.exp(-t / .16)) * (t > uz ? Math.max(0, 1 - (t - uz) / .12) : 1); }
  return x;
});

// ---------- bass ----------
export const bass = (m, uz, bright) => cached(`bass${m}|${uz.toFixed(3)}|${bright}`, () => {
  const f = hz(m), n = length(uz + .08), x = new Float32Array(n);
  addSaw(x, f, 0, 1); filter(x, (t) => 140 + bright * Math.exp(-t / .1), .9);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    x[i] = Math.tanh(1.5 * (.85 * Math.sin(PI2 * f * t) + .7 * x[i])) * Math.min(1, t / .005) * (t > uz ? Math.max(0, 1 - (t - uz) / .08) : 1) * (.7 + .3 * Math.exp(-t / .2));
  }
  return x;
});
// wooden drum bass: a low, saturated sound that slides down from above
export const drumBass = (m, uz) => cached(`drumBass${m}|${uz.toFixed(3)}`, () => {
  const f = hz(m), n = length(uz + .1), x = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; p += f * (1 + 1.5 * Math.exp(-t / .013) + .10 * Math.exp(-t / .07)) / SR;
    const a = PI2 * p, y = Math.sin(a + .9 * Math.exp(-t / .07) * Math.sin(2 * a)) + .22 * Math.exp(-t / .11) * Math.sin(3 * a);
    x[i] = Math.tanh(1.9 * y * Math.exp(-t / .42)) * Math.min(1, t / .002) * (t > uz ? Math.max(0, 1 - (t - uz) / .1) : 1);
  }
  return x;
});

// ---------- percussion ----------
export const kick = (softKick) => cached('kick' + softKick, (r) => {
  const n = length(.42), x = new Float32Array(n), s = softKick ? .11 : .17;
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; p += (48 + 100 * Math.exp(-t / .024) + (softKick ? 40 : 230) * Math.exp(-t / .004)) / SR;
    x[i] = (Math.tanh(1.8 * Math.sin(PI2 * p) * Math.exp(-t / s)) + (softKick ? .02 : .10) * (r() * 2 - 1) * Math.exp(-t / .0022)) * Math.min(1, (.42 - t) / .05);
  }
  return x;
});
// frame drum: 0 the low hit (middle of the skin), 1 the sharp hit (near the rim); v: variant
export const frameDrum = (kind, v) => cached(`frameDrum${kind}${v}`, (r) => {
  const n = length(kind ? .18 : .36), x = new Float32Array(n), f = kind ? 410 + 30 * r() : 98 + 5 * r();
  let l = 0, h = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, s = r() * 2 - 1, e = Math.exp(-t / (kind ? .032 : .095)); l += .5 * (s - l); h += .06 * (s - h);
    const skin = Math.sin(PI2 * f * t * (1 + .1 * Math.exp(-t / .02))) + .5 * Math.sin(PI2 * f * 1.59 * t) * Math.exp(-t / .04) + .24 * Math.sin(PI2 * f * 2.14 * t) * Math.exp(-t / .03);
    x[i] = (e * skin + (l - h) * (kind ? .9 : .35) * Math.exp(-t / .012)) * Math.min(1, t / .001) * Math.min(1, (n - i) / 200);
  }
  return x;
});
// high-passed noise hit: shaker, open and closed hi-hat
export const cymbal = (decay, v, attack = .001) => cached(`cymbal${decay}|${v}|${attack}`, (r) => {
  const uz = Math.min(1.9, decay * 6 + .03), n = length(uz), x = new Float32Array(n);
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    const s = r() * 2 - 1, t = i / SR; a += .55 * (s - a); const h = s - a; b += .5 * (h - b);
    x[i] = (h - b * .75) * Math.min(1, t / attack) * Math.exp(-t / decay) * Math.min(1, (uz - t) / .02);
  }
  return x;
});
export const clap = (v, tight) => cached(`clap${v}|${tight}`, (r) => {
  const n = length(.26), x = new Float32Array(n);
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, s = r() * 2 - 1; a += .42 * (s - a); b += .09 * (s - b);
    let e = Math.exp(-t / .06) * .8;
    if (!tight) for (const d of [0, .011, .022]) if (t >= d) e += Math.exp(-(t - d) / .004);
    x[i] = ((a - b) * e + (tight ? .55 * Math.sin(PI2 * 188 * t * (1 + .25 * Math.exp(-t / .01))) * Math.exp(-t / .05) : 0)) * Math.min(1, (.26 - t) / .04);
  }
  return x;
});
export const woodblock = () => cached('woodblock', () => {            // dry wooden click
  const n = length(.07), x = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; x[i] = (Math.sin(PI2 * 1720 * t) + .6 * Math.sin(PI2 * 2480 * t)) * Math.exp(-t / .011) * Math.min(1, t / .0004); }
  return x;
});
export const boom = () => cached('boom', () => {        // the deep hit at the start of a climax
  const n = length(1.6), x = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; p += (36 + 60 * Math.exp(-t / .09)) / SR; x[i] = Math.tanh(1.4 * Math.sin(PI2 * p)) * Math.exp(-t / .5) * Math.min(1, t / .004) * Math.min(1, (1.6 - t) / .3); }
  return x;
});
// rise into the climax: the chord slides up an octave while the filter opens (no noise)
export function riser(notes, uz) {
  const n = length(uz), x = new Float32Array(n), r = random(5);
  for (const m of notes) {
    const j = sawWave(hz(m + 12)); let p = r() * JN;
    for (let i = 0; i < n; i++) { const u = i / n; p += hz(m) * 2 ** (u * u) / SR * JN; if (p >= JN) p -= JN; x[i] += j[p | 0] * u; }
  }
  filter(x, (t) => 250 + 6500 * (t / uz) ** 2.4, .8);
  for (let i = 0; i < n; i++) { const u = i / n; x[i] *= (.55 + .45 * Math.sin(PI2 * uz * (4 + 8 * u) * u)) * Math.min(1, (1 - u) / .012); }
  return x;
}
