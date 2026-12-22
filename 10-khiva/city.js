// City geometry: one merged mesh. Every vertex knows when it grows, its kind and its seed
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { KALTA, KHOJA, DOME, Z1 } from './plan.js';
import { T } from './tiles.js';

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.q = []; this.c = []; this.k = []; this.s = []; this.i = []; this.Q = [0, 1, 1]; this.S = 0; this.C = [0, 0, 0]; }
  v(x, y, z, nx, ny, nz, u, v, k) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.q.push(...this.Q); this.c.push(...this.C); this.k.push(k); this.s.push(this.S); return this.k.length - 1; }
  // rectangle: a b c d counterclockwise
  quad(a, b, c, d, k, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    const q = [a, b, c, d].map((p, j) => this.v(...p, ...n, uv[j * 2], uv[j * 2 + 1], k)); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  box(x, y, z, w, h, d, k, roof = k, b = 0) { // b: how much it narrows at the top
    const X = w / 2, D = d / 2, a = [[-X, -D], [X, -D], [X, D], [-X, D]].map(([p, q]) => [x + p, y, z + q]), t = [[-X + b, -D + b], [X - b, -D + b], [X - b, D - b], [-X + b, D - b]].map(([p, q]) => [x + p, y + h, z + q]);
    const o = [0, y, 1, y, 1, y + h, 0, y + h];
    this.quad(a[3], a[2], t[2], t[3], k, o); this.quad(a[2], a[1], t[1], t[2], k, o); this.quad(a[1], a[0], t[0], t[1], k, o); this.quad(a[0], a[3], t[3], t[0], k, o); this.quad(t[3], t[2], t[1], t[0], roof, o);
  }
  // body of revolution: pr=[[r,y],...]
  lathe(x, z, pr, n, k, { around = 1, rough = 0, v = (y) => y } = {}) {
    const b = this.k.length;
    pr.forEach(([r, y], j) => { const p = pr[Math.max(0, j - 1)], q = pr[Math.min(pr.length - 1, j + 1)], dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy) || 1;
      for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, c = Math.sin(a), s = Math.cos(a); this.v(x + c * r, y + (j >= pr.length - 2 ? rough * (Math.sin(a * 5 + 1) * .5 + Math.sin(a * 13) * .35 + Math.sin(a * 31 + 2) * .3) : 0), z + s * r, c * dy / l, -dr / l, s * dy / l, i / n * around, v(y), k); } });
    for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, d = a + n + 1; this.i.push(a, a + 1, d + 1, a, d + 1, d); }
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('aQ', f(this.q, 3)); g.setAttribute('aC', f(this.c, 3)); g.setAttribute('aK', f(this.k, 1)); g.setAttribute('aS', f(this.s, 1));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1)); return g;
  }
}
const domeProfile = (r, y, h, n = 14, bo = 1.05) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = t * Math.PI / 2; return [Math.max(.001, r * Math.pow(Math.cos(a), .82) * (1 + (bo - 1) * Math.sin(Math.min(1, t * 2.2) * Math.PI))), y + h * (Math.sin(a) * .86 + .14 * t * t * t)]; });

export function buildCity(R, simple) {
  const g = new Builder(), r = mulberry32(77);
  const stage = (t, d, top, s = r()) => { g.Q = [t, d, top]; g.S = s; };

  const q0 = v => { const s = Math.sin(v * 91.7) * 4375.5; return s - Math.floor(s); };
  // house: walls, parapet, roof, windows, door, beam ends
  const house = (x, y, z, w, h, d, front = true) => {
    const X = w / 2, D = d / 2, b = .05, j = .085, t = y + h, i = t - .13;
    const A = [[-X, D], [X, D], [X, -D], [-X, -D]], o = A.map(([p, q]) => [x + p, y, z + q]), u = A.map(([p, q]) => [x + p - Math.sign(p) * b, t, z + q - Math.sign(q) * b]), c = A.map(([p, q]) => [x + p - Math.sign(p) * (b + j), t, z + q - Math.sign(q) * (b + j)]), e = c.map(([p, , q]) => [p, i, q]);
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; g.quad(o[k], o[m], u[m], u[k], T.clay); g.quad(u[k], u[m], c[m], c[k], T.roof); g.quad(c[k], c[m], e[m], e[k], T.clay); }
    g.quad(e[0], e[1], e[2], e[3], T.roof);
    const S0 = g.S, pane = (px, py, pz, ax, ww, hh) => { g.S = r(); const q = (a, b, n) => ax ? [px + n, py + b, pz - a] : [px + a, py + b, pz + n];
      g.quad(q(-ww / 2 - .035, -.035, .012), q(ww / 2 + .035, -.035, .012), q(ww / 2 + .035, hh + .035, .012), q(-ww / 2 - .035, hh + .035, .012), T.wood); g.quad(q(-ww / 2, 0, .02), q(ww / 2, 0, .02), q(ww / 2, hh, .02), q(-ww / 2, hh, .02), T.window); g.S = S0; };
    const f = z + D - b * .5, wy = y + h * .42;
    if (h > .6) { const nD = w > 1.9 ? 3 : 2; for (let k = 0; k < nD; k++) { const px = x + ((k + .5) / nD - .5) * w * .92; if (front && k === 1) { const H = Math.min(.72, h * .7); g.box(px, y, f - .02, .5, H + .2, .1, T.clay); g.quad([px - .25, y + H + .2, f + .03], [px + .25, y + H + .2, f + .03], [px + .02, y + H + .36, f + .03], [px - .02, y + H + .36, f + .03], T.clay); g.box(px, y, f + .01, .32, H, .04, T.wood); g.quad([px - .17, y + H, f + .052], [px + .17, y + H, f + .052], [px + .015, y + H + .14, f + .052], [px - .015, y + H + .14, f + .052], T.wood); if (q0(px) > .4) { const S = g.S, z1 = f + .056; g.S = .1 + q0(px + 3) * .5; g.quad([px - .12, y, z1], [px + .12, y, z1], [px + .12, y + H * .9, z1], [px - .12, y + H * .9, z1], T.window); g.S = S; } } else if (r() < .97) pane(px, wy, f, false, .2, .3); }
      for (const q of [-.25, .25]) if (r() < .7) pane(x + X - b * .5, wy, z + q * d, true, .19, .28); }
    // upper windows and the battlements on the roof
    if (h > 1.45) for (let k = 0, n = w > 1.6 ? 3 : 2; k < n; k++) if (q0(x * 7 + k + y) > .25) pane(x + ((k + .5) / n - .5) * w * .8, y + h * .72, f, false, .15, .2);
    for (let k = 0, n = Math.max(3, Math.round(w / .26)); k < n; k++) if (q0(x * 3 + k * 1.7 + z) > .3) g.box(x + ((k + .5) / n - .5) * (w - .16), t, f - .07, .11, .1 + q0(k + x) * .05, .09, T.clay, T.roof);
    for (let k = 0, n = Math.max(2, Math.round(d / .3)); k < n; k++) if (q0(z * 3 + k * 2.3 + x) > .35) g.box(x + X - .12, t, z + ((k + .5) / n - .5) * (d - .2), .09, .09 + q0(k + z) * .05, .11, T.clay, T.roof);
    if (!simple) for (let k = 0, n = Math.floor(w / .24); k < n; k++) g.box(x + ((k + .5) / n - .5) * (w - .2), t - .27, f + .02, .05, .05, .12, T.wood);
  };
  for (const q of R.houses) {
    const m = Math.hypot(q.x - KALTA.x, q.z - KALTA.z), H = q.h * (q.twoStory ? 1.9 : 1) + .2; stage(8.6 + m * .13 + q.s * 1.6, 2.2 + q.s * 1.4, H, q.s);
    house(q.x, 0, q.z, q.w, q.h, q.d);
    if (q.twoStory) house(q.x + (q.s - .5) * .5, q.h - .12, q.z - q.d * .14, q.w * .66, q.h * .8 + .1, q.d * .62, false);
    if (q.porch) { const f = q.z + q.d / 2, y = Math.min(.95, q.h * .85); g.box(q.x, y, f + .24, q.w * .95, .07, .52, T.wood); for (const k of [-.42, 0, .42]) g.box(q.x + k * q.w, 0, f + .44, .055, y, .055, T.wood); }
    // small domes on the roofs
    if (!q.dome && q0(q.x * 5.3 + q.z) < .32) { const top = q.twoStory ? q.h * 1.8 - .02 : q.h, gx = q.twoStory ? q.x + (q.s - .5) * .5 : q.x - (q.s - .5) * q.w * .5, gz = q.z - q.d * (q.twoStory ? .14 : .18), gr = Math.min(q.w, q.d) * .17; g.lathe(gx, gz, [[gr * 1.08, top], [gr * 1.04, top + .1]], 14, T.clay); g.lathe(gx, gz, domeProfile(gr, top + .1, gr * 1.05, 6, 1.04), 14, q0(q.z) < .4 ? T.dome : T.clay); }
    if (q.dome) g.lathe(q.x, q.z, domeProfile(q.w * .36, q.h - .14, q.w * .40, 7, 1.02), 16, q.s < .45 ? T.dome : T.clay);
  }

  // portal: tiled front, lit arch, turrets at the sides
  const portal = (x, z, w, h, d, { a = w * .27, deep = .55, door = true, turrets = true, glowing = 1 } = {}) => {
    const X = w / 2, s = h * .46, c = a * .75, tp = s + Math.sqrt((a + c) ** 2 - c * c), f = z + d / 2, n = 10, C0 = g.C;
    g.C = [X, h, a]; const ar = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.acos(c / (a + c)); ar.push([-c + (a + c) * Math.cos(t), s + (a + c) * Math.sin(t)]); }
    const P = (px, py, pz = f) => [x + px, py, pz], front = (p, q, e, u) => g.quad(P(...p), P(...q), P(...e), P(...u), T.portal, [...p, ...q, ...e, ...u]);
    front([-X, 0], [-a, 0], [-a, s], [-X, s]); front([a, 0], [X, 0], [X, s], [a, s]);
    for (let i = 0; i < n; i++) { const [p0, q0] = ar[i], [p1, q1] = ar[i + 1]; const e0 = X - (X * i) / n, e1 = X - (X * (i + 1)) / n; if (i) { front([p0, q0], [e0, h], [e1, h], [p1, q1]); front([-p1, q1], [-e1, h], [-e0, h], [-p0, q0]); } else { front([p0, q0], [X, s], [e1, h], [p1, q1]); front([-p1, q1], [-e1, h], [-X, s], [-p0, q0]); front([X, s], [X, h], [e1, h], [(X + e1) / 2, (s + h) / 2]); front([-X, s], [-(X + e1) / 2, (s + h) / 2], [-e1, h], [-X, h]); } }
    g.C = [glowing, 0, 0]; const b = f - deep, rimPts = [[a, 0], ...ar, ...ar.slice(0, -1).reverse().map(([p, q]) => [-p, q]), [-a, 0]];
    for (let i = 0; i < rimPts.length - 1; i++) { const p = rimPts[i], q = rimPts[i + 1]; g.quad(P(...p), P(...p, b), P(...q, b), P(...q), T.arch, [0, p[1], 1, p[1], 1, q[1], 0, q[1]]); }
    g.quad(P(-a, 0, b), P(a, 0, b), P(a, tp, b), P(-a, tp, b), T.arch, [0, 0, 1, 0, 1, tp, 0, tp]);
    if (door) { g.box(x, 0, b + .03, a * .95, s * .82, .05, T.wood); const S0 = g.S; g.S = .02; g.quad(P(-a * .3, s * .95, b + .02), P(a * .3, s * .95, b + .02), P(a * .3, s * 1.25, b + .02), P(-a * .3, s * 1.25, b + .02), T.window); g.S = S0; }
    const y = (p, q, e, u) => g.quad(p, q, e, u, T.brick), k = z - d / 2; y(P(X, 0), P(X, 0, k), P(X, h, k), P(X, h)); y(P(-X, 0, k), P(-X, 0), P(-X, h), P(-X, h, k)); y(P(X, 0, k), P(-X, 0, k), P(-X, h, k), P(X, h, k)); g.quad(P(-X, h), P(X, h), P(X, h, k), P(-X, h, k), T.roof);
    g.box(x, h, f - .1, w + .06, .13, .28, T.brick);
    if (turrets) for (const e of [-1, 1]) { const R0 = w * .075, mx = x + e * (X + R0 * .8); g.lathe(mx, f - R0, [[R0 * 1.12, 0], [R0, h * .5], [R0 * .86, h * 1.02], [R0 * 1.15, h * 1.05], [R0 * 1.15, h * 1.09]], 16, T.khoja, { v: (q) => q * 1.9 + 3 }); g.lathe(mx, f - R0, domeProfile(R0 * 1.0, h * 1.09, R0 * 1.7, 7), 16, T.dome); g.lathe(mx, f - R0, [[.02, h * 1.09 + R0 * 1.6], [.02, h * 1.09 + R0 * 2.3], [.001, h * 1.09 + R0 * 2.5]], 5, T.gold); }
    g.C = C0;
  };

  // Kalta Minor: high base, thick body, unfinished top
  { const K = KALTA; stage(7.1, 6.4, K.h, .4); g.lathe(K.x, K.z, [[K.r + .42, 0], [K.r + .36, .42], [K.r + .02, .44]], 48, T.brick);
    const pr = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pr.push([K.r - .66 * Math.pow(t, 1.15), t * K.h]); } g.lathe(K.x, K.z, pr, 112, T.kalta, { rough: .05 });
    const rt = K.r - .66; g.lathe(K.x, K.z, [[rt, K.h - .02], [rt - .22, K.h - .04], [rt - .26, K.h - .5], [.01, K.h - .5]], 48, T.brick, { rough: 0 });
    for (let i = 0; i < 640; i++) { const a = r() * 6.283, y = .6 + r() * (K.h - .8), R1 = K.r - .66 * Math.pow(y / K.h, 1.15) + .03, x = K.x + Math.sin(a) * R1, z = K.z + Math.cos(a) * R1, l = .034 + r() * .03; g.Q = [7.9 + (y / K.h) * 4.7 + r() * .7, 1.1 + r() * .9, 0]; g.S = r(); g.C = [x, y, z]; g.quad([x - l, y - l, z], [x + l, y - l, z], [x + l, y + l, z], [x - l, y + l, z], T.shard); } g.C = [0, 0, 0]; }

  // Islam Khoja minaret
  { const M = KHOJA, h = 13.1; stage(7.4, 6.4, M.h, .5); g.box(M.x, 0, M.z, 3, .7, 3, T.brick, T.roof);
    const pr = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pr.push([M.r + (.47 - M.r) * Math.pow(t, .92), t * h]); } pr.push([.55, h + .12], [.70, h + .32], [.74, h + .4], [.74, h + .5]); g.lathe(M.x, M.z, pr, 40, T.khoja);
    g.lathe(M.x, M.z, [[.74, h + .5], [.01, h + .5]], 24, T.brick); g.C = [1.5, 0, 0]; g.lathe(M.x, M.z, [[.33, h + .5], [.33, h + 1.35]], 16, T.arch, { v: () => .2 }); g.C = [0, 0, 0];
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.box(M.x + Math.sin(a) * .54, h + .5, M.z + Math.cos(a) * .54, .11, .86, .11, T.khoja); }
    g.lathe(M.x, M.z, [[.60, h + 1.34], [.68, h + 1.46], [.62, h + 1.6]], 24, T.khoja); g.lathe(M.x, M.z, domeProfile(.54, h + 1.58, .72, 9), 24, T.dome); g.lathe(M.x, M.z, [[.035, h + 2.2], [.03, h + 2.75], [.07, h + 2.82], [.001, h + 2.95]], 8, T.gold); }

  // Pahlavon Mahmud: turquoise dome
  { const G = DOME; stage(6.9, 3.9, 8, .6); g.box(G.x, 0, G.z, 5, 2.7, 4.6, T.brick, T.roof, .04);
    g.lathe(G.x, G.z, [[2.06, 2.6], [2.04, 2.95]], 48, T.brick); g.lathe(G.x, G.z, [[2.03, 2.95], [2.03, 3.95]], 48, T.sash, { around: 14, v: (y) => y - 2.95 }); g.lathe(G.x, G.z, domeProfile(2.1, 3.95, 2.75, 18, 1.07), 72, T.dome); g.lathe(G.x, G.z, [[.09, 6.62], [.05, 6.9], [.13, 7.0], [.04, 7.12], [.08, 7.22], [.001, 7.55]], 10, T.gold);
    portal(G.x, G.z + 2.3, 2.6, 3.4, .7, { turrets: false }); }
  stage(7.6, 3.6, 5, .3); g.box(-10.9, 0, -2.0, 4.6, 2.2, 2.4, T.brick, T.roof); portal(-10.9, -.4, 3.5, 4.3, 1.1);
  stage(7.9, 3.8, 5.6, .7); g.box(-4.5, 0, -9.4, 6.2, 2.5, 2.6, T.brick, T.roof); portal(-4.5, -7.8, 4., 5.3, 1.2);
  stage(8.3, 3.6, 4, .55); g.box(5, 0, 2., 4.6, 1.7, 1.9, T.brick, T.roof); portal(5, 3.1, 2.7, 3.3, .8);

  // fortress wall: sloping clay, battlements, towers; the pieces overlap by .12 so the corners have no gaps
  const wall = (x0, z0, x1, z1, H = 2.3) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .95), ux = (x1 - x0) / L, far = (z1 - z0) / L, nx = -far, nz = ux;
    for (let i = 0; i < n; i++) { const a = i / n * L - (i ? 0 : .12), b = (i + 1) / n * L + (i < n - 1 ? 0 : .12), p = (s, o, y) => [x0 + ux * s + nx * o, y, z0 + far * s + nz * o]; stage(6.6 + r() * .3, 5.4, H + .4, .35 + .3 * r());
      g.quad(p(a, .62, 0), p(b, .62, 0), p(b, .36, H), p(a, .36, H), T.clay); g.quad(p(b, -.62, 0), p(a, -.62, 0), p(a, -.36, H), p(b, -.36, H), T.clay); g.quad(p(a, .36, H), p(b, .36, H), p(b, -.36, H), p(a, -.36, H), T.roof);
      for (const e of [.25, .75]) { const s = a + (b - a) * e, w = .15, t = .07, y = H + .36; for (const o of [.31, -.31]) { const q = (k, m, Y) => p(s + k, o + m, Y); g.quad(q(-w, t, H), q(w, t, H), q(w, t, H + .2), q(-w, t, H + .2), T.clay); g.quad(q(-w, t, H + .2), q(w, t, H + .2), q(w * .4, t, y), q(-w * .4, t, y), T.clay); g.quad(q(w, -t, H), q(-w, -t, H), q(-w * .4, -t, y), q(w * .4, -t, y), T.clay); g.quad(q(w, t, H), q(w, -t, H), q(w * .4, -t, y), q(w * .4, t, y), T.clay); g.quad(q(-w, -t, H), q(-w, t, H), q(-w * .4, t, y), q(-w * .4, -t, y), T.clay); } } }
  };
  for (let i = 1; i < R.wall.length; i++) wall(...R.wall[i - 1], ...R.wall[i]);
  for (const [x, z] of R.towers) { stage(6.5 + r() * .4, 5.2, 3.3, .3 + .4 * r()); g.lathe(x, z, [[1.06, 0], [.95, 1.2], [.83, 2.95], [.72, 2.96], [.70, 2.7], [.01, 2.7]], 28, T.clay); stage(9.2 + r() * .4, 2.6, 3.5, .5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.box(x + Math.sin(a) * .74, 2.85, z + Math.cos(a) * .74, .24, .36, .24, T.clay, T.roof, .05); } }
  // gate
  stage(6.6, 5, 5, .5); portal(0, Z1 + .15, 3.6, 3.75, 1.5, { a: .98, deep: 1.1, door: true, turrets: false, glowing: 1 });
  for (const s of [-1, 1]) { const x = s * 2.65, z = Z1 + .35; stage(6.4, 4.8, 5, .45); g.lathe(x, z, [[1.08, 0], [1., 1.2], [.86, 3.1]], 32, T.clay); g.lathe(x, z, [[.90, 3.1], [.90, 3.55]], 32, T.sash, { around: 10, v: (y) => (y - 3.1) / .45 }); g.lathe(x, z, [[.90, 3.55], [.97, 3.6], [.97, 3.68], [.8, 3.68]], 32, T.brick); g.lathe(x, z, domeProfile(.62, 3.66, .86, 12), 40, T.dome); g.lathe(x, z, [[.03, 4.44], [.025, 4.66], [.055, 4.71], [.001, 4.84]], 6, T.gold); }

  // trees: trunk and pieces of leaves
  for (const [x, z, m] of R.trees) {
    stage(10 + r() * 2, 2.4, 2); g.C = [x, 0, z]; g.lathe(x, z, [[.06 * m, 0], [.035 * m, .9 * m]], 5, T.wood); const slender = r() < .4;
    for (let i = 0, n = simple ? 70 : 130; i < n; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), q = Math.pow(r(), .4), rx = slender ? .26 : .55, ry = slender ? .95 : .52, dx = Math.sin(b) * Math.cos(a), dy = Math.cos(b), dz = Math.sin(b) * Math.sin(a), px = x + dx * q * rx * m * (1 + .25 * Math.sin(a * 3 + dy * 4)), py = (slender ? 1.15 : 1.1) * m + dy * q * ry * m, pz = z + dz * q * rx * m, l = (.055 + r() * .06) * m, e = r() * 6.283, u = [Math.cos(e) * l, l * .5 * Math.sin(e * 2), Math.sin(e) * l], w = [-Math.sin(e) * l * .6, l, Math.cos(e) * l * .6]; g.S = r(); g.C = [x, 0, z];
      const o = g.k.length; for (const [f, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.v(px + u[0] * f + w[0] * h, py + u[1] * f + w[1] * h, pz + u[2] * f + w[2] * h, dx * .8, dy * .8 + .35, dz * .8, 0, 0, T.leaf); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  }
  return g.geo();
}
