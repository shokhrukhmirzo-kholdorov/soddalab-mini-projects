// Sample telemetry: speed over distance for two laps. Road height, graph, brake and time all come from here.
export const L = 1200, STEP = 2, N = L / STEP, MEASURE_AT = 700;   // meters
const kmh = 3.6, BAR = 9.2, DRAG = .00085;                         // bar / (m/s²), drag coefficient

// control points: [distance m, speed km/h]; the lap is closed, so 1200 m = 0 m
const POINTS = {
  A: [[0, 126], [55, 137], [150, 93], [212, 106], [256, 115], [298, 105], [380, 139], [470, 124], [560, 109], [628, 100], [700, 113], [768, 101], [850, 127], [905, 133], [985, 103], [1070, 118], [1140, 124]],
  B: [[0, 126], [55, 134], [150, 88.05], [212, 100.38], [256, 109], [298, 100], [380, 134.6], [470, 124], [560, 115], [628, 111.5], [700, 125], [768, 113], [850, 137.5], [905, 141.5], [985, 103.5], [1070, 117.6], [1140, 124]],
};
export const CORNER = { a: 398, b: 566, apex: 478 };              // the corner where the brake is pressed
export const SAMPLE = { A: 62, B: 66 }, PRESSURE = { lowest: 34, highest: 76 }; // bar

// closed cubic spline (C2): acceleration without jumps
export function closedSpline(q, period) {
  const n = q.length, x = q.map((p) => p[0]), y = q.map((p) => p[1]), h = x.map((v, i) => (i < n - 1 ? x[i + 1] : x[0] + period) - v);
  const M = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (let i = 0; i < n; i++) {
    const o = (i + n - 1) % n, k = (i + 1) % n;
    M[i][o] += h[o]; M[i][i] += 2 * (h[o] + h[i]); M[i][k] += h[i]; M[i][n] = 6 * ((y[k] - y[i]) / h[i] - (y[i] - y[o]) / h[o]);
  }
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = 0; r < n; r++) if (r !== i && M[r][i]) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; }
  }
  const m = M.map((r, i) => r[n] / r[i]);
  return (s) => {
    s = ((s - x[0]) % period + period) % period + x[0]; let i = n - 1; while (i > 0 && s < x[i]) i--;
    const k = (i + 1) % n, a = (x[i] + h[i] - s) / h[i], b = 1 - a;
    return a * y[i] + b * y[k] + ((a ** 3 - a) * m[i] + (b ** 3 - b) * m[k]) * h[i] * h[i] / 6;
  };
}
// shape of the dip in the corner 0..1: steep on the way in (brake), gentle on the way out (throttle)
const dip = (s) => {
  const { a, b, apex } = CORNER; if (s <= a || s >= b) return 0;
  const u = s < apex ? (s - a) / (apex - a) : (b - s) / (b - apex); return u * u * u * (u * (6 * u - 15) + 10);
};
const G = Float64Array.from({ length: N }, (_, i) => dip(i * STEP));
const between = (m, s) => { const x = ((s / STEP) % N + N) % N, i = Math.floor(x), f = x - i; return m[i] * (1 - f) + m[(i + 1) % N] * f; };

export class Lap {
  constructor(itemName) {
    this.itemName = itemName; const f = closedSpline(POINTS[itemName], L);
    this.base = Float64Array.from({ length: N }, (_, i) => f(i * STEP));
    this.v = new Float64Array(N); this.bar = new Float64Array(N); this.moment = new Float64Array(N + 1); this.d = -1;
    this.setDepth(this.findDepth(SAMPLE[itemName]));
  }
  // d: how many km/h the speed drops in the middle of the corner
  setDepth(d) {
    if (d === this.d) return false; this.d = d; const { v, bar, moment, base } = this;
    for (let i = 0; i < N; i++) v[i] = base[i] - d * G[i];
    for (let i = 0; i < N; i++) {
      const w = v[i] / kmh, slow = -w * (v[(i + 1) % N] - v[(i + N - 1) % N]) / kmh / (2 * STEP);
      bar[i] = Math.max(0, slow - DRAG * w * w) * BAR;
      moment[i + 1] = moment[i] + 2 * STEP * kmh / (v[i] + v[(i + 1) % N]);
    }
    return true;
  }
  peakBar() { let m = 0; for (let i = CORNER.a / STEP; i < CORNER.b / STEP; i++) m = Math.max(m, this.bar[i]); return m; }
  // finds by bisection the dip that matches the given peak pressure
  findDepth(p) {
    const old = this.d; let a = 0, b = 60;
    for (let i = 0; i < 40; i++) { const o = (a + b) / 2; this.setDepth(o); if (this.peakBar() < p) a = o; else b = o; }
    this.setDepth(old < 0 ? 0 : old); return (a + b) / 2;
  }
  speed(s) { return between(this.v, s); }
  pressure(s) { return between(this.bar, s); }
  get total() { return this.moment[N]; }
  // time to reach meter s and its inverse: the lap repeats
  t(s) { const n = Math.floor(s / L), x = (s - n * L) / STEP, i = Math.min(N - 1, Math.floor(x)); return n * this.total + this.moment[i] + (this.moment[i + 1] - this.moment[i]) * (x - i); }
  spot(t) {
    const n = Math.floor(t / this.total), q = t - n * this.total; let a = 0, b = N;
    while (b - a > 1) { const o = (a + b) >> 1; if (this.moment[o] <= q) a = o; else b = o; }
    return n * L + (a + (q - this.moment[a]) / (this.moment[b] - this.moment[a])) * STEP;
  }
}
