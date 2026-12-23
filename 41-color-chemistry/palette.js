// Five colors from a photo: pixels -> histogram -> k-means in OKLab -> choosing groups that differ from each other.
// Nothing is random: the same pixels always give the same result.
import { linear, labOl, labHex, hexByte, hexLab, gap, chroma } from './color.js';

const GROUP = 16, STEP = 14, SIMILAR = .035;

// photo -> groups [{hex, lab, share, x, y}], sorted by falling share
export function group({ data, width, height }) {
  const room = new Map();
  let total = 0;
  for (let i = 0, n = width * height; i < n; i++) {
    const j = i * 4;
    if (data[j + 3] < 128) continue;                     // a transparent pixel is not a color
    const r = data[j], g = data[j + 1], b = data[j + 2], k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3;
    let q = room.get(k);
    if (!q) room.set(k, q = { n: 0, L: 0, a: 0, b: 0, x: 0, y: 0, peak: new Map() });
    const lab = labOl(linear(r), linear(g), linear(b));
    q.n++; q.L += lab[0]; q.a += lab[1]; q.b += lab[2];
    q.x += (i % width + .5) / width; q.y += (Math.floor(i / width) + .5) / height;
    const p = r << 16 | g << 8 | b;
    q.peak.set(p, (q.peak.get(p) || 0) + 1);
    total++;
  }
  if (!total) return [];
  const X = [...room.values()].map((q) => ({ n: q.n, lab: [q.L / q.n, q.a / q.n, q.b / q.n], x: q.x / q.n, y: q.y / q.n, peak: q.peak }));
  X.sort((p, q) => q.n - p.n || p.lab[0] - q.lab[0] || p.lab[1] - q.lab[1]);

  // first centers: the most frequent color, then each time the farthest color that carries weight
  const M = [X[0].lab.slice()], near = X.map((x) => gap(x.lab, M[0]));
  while (M.length < Math.min(GROUP, X.length)) {
    let most = -1, ball = 0;
    X.forEach((x, i) => { const s = near[i] ** 2 * Math.sqrt(x.n); if (s > ball) { ball = s; most = i; } });
    if (most < 0) break;
    M.push(X[most].lab.slice());
    X.forEach((x, i) => { near[i] = Math.min(near[i], gap(x.lab, X[most].lab)); });
  }
  const who = new Int32Array(X.length);
  for (let q = 0; q < STEP; q++) {
    const S = M.map(() => [0, 0, 0, 0]);
    let changed = false;
    X.forEach((x, i) => {
      let e = 0, d = 1e9;
      M.forEach((m, k) => { const f = gap(x.lab, m); if (f < d) { d = f; e = k; } });
      if (who[i] !== e) { who[i] = e; changed = true; }
      const s = S[e];
      for (let c = 0; c < 3; c++) s[c] += x.lab[c] * x.n;
      s[3] += x.n;
    });
    S.forEach((s, k) => { if (s[3]) M[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    if (q && !changed) break;
  }
  // the group is represented by the real pixel color closest to its center
  const G = M.map((m, k) => {
    const a = X.filter((_, i) => who[i] === k);
    if (!a.length) return null;
    const n = a.reduce((s, x) => s + x.n, 0);
    let sampleHex = null, d = 1e9;
    for (const x of a) {
      if (gap(x.lab, m) > d + .06) continue;
      for (const p of x.peak.keys()) {
        const r = p >> 16, g = p >> 8 & 255, b = p & 255, f = gap(labOl(linear(r), linear(g), linear(b)), m);
        if (f < d) { d = f; sampleHex = hexByte(r, g, b); }
      }
    }
    return { hex: sampleHex, lab: hexLab(sampleHex), share: n / total, x: a.reduce((s, x) => s + x.x * x.n, 0) / n, y: a.reduce((s, x) => s + x.y * x.n, 0) / n };
  }).filter(Boolean).sort((p, q) => q.share - p.share || (p.hex < q.hex ? -1 : 1));
  // groups that are too similar are merged
  const R = [];
  for (const g of G) {
    const o = R.find((r) => gap(r.lab, g.lab) < SIMILAR);
    if (!o) { R.push({ ...g }); continue; }
    const w = o.share + g.share;
    o.x = (o.x * o.share + g.x * g.share) / w; o.y = (o.y * o.share + g.y * g.share) / w; o.share = w;
  }
  return R;
}

// while choosing, a difference in lightness counts less, so the shaded and the bright part of one wall do not become two colors
const toneGap = (p, q) => Math.hypot((p[0] - q[0]) * .26, p[1] - q[1], p[2] - q[2]);

// picks five of the groups. savedOne: [5] a locked color or null. unwanted: HEX values to avoid
// fresh: when true, unwanted colors are never taken and derived tones fill the gaps (derived tones do not repeat either)
export function select(G, savedOne = [], unwanted = [], fresh = false) {
  const J = Array.from({ length: 5 }, (_, i) => savedOne[i] || null), present = J.filter(Boolean).map((r) => hexLab(r.hex)), old = unwanted.map(hexLab);
  const needed = J.filter((r) => !r).length, T = [];
  const candidate = G.map((g) => ({ ...g, derived: false }));
  const indistinct = (b, lab) => b.some((p) => gap(p, lab) < SIMILAR);
  while (T.length < needed) {
    let most = null, ball = 0;
    for (const g of candidate) {
      if (T.includes(g)) continue;
      const d = Math.min(.34, ...present.map((p) => toneGap(p, g.lab)));
      if (indistinct(present, g.lab) || fresh && indistinct(old, g.lab)) continue;
      const repeat = old.some((p) => gap(p, g.lab) < SIMILAR) ? .08 : 1;
      const s = g.share ** .2 * (.012 + Math.min(chroma(g.lab), .2)) * d ** 1.35 * repeat;
      if (s > ball) { ball = s; most = g; }
    }
    if (!most) break;
    T.push(most); present.push(most.lab);
  }
  const found = T.length;
  T.sort((p, q) => q.y - p.y);                                   // the color lowest in the photo goes to the first flask
  // a photo of one color: the rest are light and dark tones of it
  const base = G.length ? G : [{ hex: '#808080', lab: hexLab('#808080'), x: .5, y: .5, share: 1 }];
  for (const soft of [1, .55, .25]) for (let i = 0, q = 1; T.length < needed && q < 9; i++) {      // steps from light to dark, then paler versions of them
    const a = base[i % base.length], cue = (Math.floor(i / base.length) % 2 ? -1 : 1) * (a.lab[0] > .6 ? -1 : 1);
    q = 1 + Math.floor(i / base.length / 2);
    const L = a.lab[0] + cue * .11 * q;
    if (L < .1 || L > .97) continue;
    const hex = labHex([L, a.lab[1] * soft, a.lab[2] * soft]), lab = hexLab(hex);
    if (present.some((p) => gap(p, lab) < .02) || fresh && old.some((p) => gap(p, lab) < .02)) continue;
    T.push({ hex, lab, x: a.x, y: a.y, share: 0, derived: true }); present.push(lab);
  }
  const whole = T.length === needed;
  // when the light-to-dark way runs out too (almost never): steps of gray
  for (let i = 0; T.length < needed; i++) { const hex = labHex([.15 + i % 9 * .09, 0, 0]); T.push({ hex, lab: hexLab(hex), x: .5, y: .5, share: 0, derived: true }); }
  return { colors: J.map((r) => r || T.shift()), found, whole, quantity: G.length };
}

export const cssText = (hexes, title) => `:root {\n${hexes.map((h, i) => `  --${title}-${i + 1}: ${h};`).join('\n')}\n}`;
