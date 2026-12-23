// Measurements of the recording: level of the pieces (RMS), visible peaks and the silence at the end. All of them come from the real samples.
const WINDOW = .02;

export function prepareSignal(z) {
  const { channels: K, hz } = z, N = K[0].length, w = Math.round(hz * WINDOW), n = Math.ceil(N / w), kv = new Float32Array(n), ch = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const a = i * w, b = Math.min(N, a + w); let s = 0, m = 0;
    for (const k of K) for (let q = a; q < b; q++) { const x = k[q], y = x < 0 ? -x : x; s += x * x; if (y > m) m = y; }
    kv[i] = s / ((b - a) * K.length); ch[i] = m; if (m > peak) peak = m;
  }
  const rms = Math.sqrt(kv.reduce((a, b) => a + b, 0) / n);
  return Object.assign(z, { D: N / hz, pane: w / hz, kv, ch, peak, rms, edges: Math.max(.0012, rms * .045) });
}
// splits the recording into n equal pieces of time and gives the level of each, 0..1
export function pieces(z, n) {
  const { kv } = z, o = new Float32Array(n); let m = 1e-9;
  for (let i = 0; i < n; i++) { const a = Math.floor(i / n * kv.length + 1e-6), b = Math.max(a + 1, Math.floor((i + 1) / n * kv.length + 1e-6)); let s = 0; for (let q = a; q < b; q++) s += kv[q]; o[i] = Math.sqrt(s / (b - a)); m = Math.max(m, o[i]); }
  return o.map((x) => x / m);
}
export function peaks(z, n) {
  const { ch, peak } = z, o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = Math.floor(i / n * ch.length), b = Math.max(a + 1, Math.floor((i + 1) / n * ch.length)); let m = 0; for (let q = a; q < b; q++) m = Math.max(m, ch[q]); o[i] = m / (peak || 1); }
  return o;
}
// the second where the silence at the end of the selection starts (b itself when there is none)
export function silenceStart(z, a, b) {
  const { kv, pane, edges } = z, k = edges * edges; let i = Math.min(kv.length, Math.round(b / pane)); const low = Math.ceil(a / pane);
  while (i > low && kv[i - 1] < k) i--;
  return Math.min(b, i * pane);
}
