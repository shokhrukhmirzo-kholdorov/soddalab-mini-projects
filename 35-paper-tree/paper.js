// The sheet: thick paper with torn edges, a cut-out pattern, a star socket and its lid
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { R, RINGS, HR, HM, BAND, SURFACE, DEEP, STAR, SINK, HALF, starDistance, starRadius, bandAngle } from './sizes.js';
import { paperMat, paperShadow } from './materials.js';

class MeshBuilder {   // vertex collector
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  c(x, y, z, nx, ny, nz, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); return this.p.length / 3 - 1; }
  t(a, b, c) { this.i.push(a, b, c); }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g;
  }
}
// band: top surface between two edge lines, a rounded bevel and walls
function tape(U, A, B, low, kind, closed) {
  const n = A.length, F = .013, y = SURFACE;
  const nor = (L, i, turnSign) => { const a = L[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = L[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l * turnSign, -dx / l * turnSign]; };
  const q = []; const m = closed ? n + 1 : n;
  for (let k = 0; k < m; k++) {
    const i = k % n, a = A[i], b = B[i], [ax, az] = nor(A, i, 1), [bx, bz] = nor(B, i, -1), v = [];
    v.push(U.c(a[0] - ax * F, y, a[1] - az * F, 0, 1, 0, kind, 1), U.c(b[0] - bx * F, y, b[1] - bz * F, 0, 1, 0, kind, 1));
    for (const [p, nx, nz] of [[a, ax, az], [b, bx, bz]]) v.push(U.c(p[0] - nx * F, y, p[1] - nz * F, nx * .3, .95, nz * .3, kind, 1), U.c(p[0], y - F, p[1], nx * .9, .43, nz * .9, kind, .9), U.c(p[0], y - F, p[1], nx, 0, nz, kind, .9), U.c(p[0], low, p[1], nx, 0, nz, kind, 0));
    q.push(v);
  }
  for (let k = 0; k + 1 < m; k++) {
    const a = q[k], b = q[k + 1], pull = (i, j, rev) => { if (rev) { U.t(a[i], b[i], a[j]); U.t(b[i], b[j], a[j]); } else { U.t(a[i], a[j], b[i]); U.t(b[i], a[j], b[j]); } };
    pull(0, 1); pull(2, 3, true); pull(4, 5, true); pull(6, 7); pull(8, 9);
  }
}
const move = (L, d) => L.map((p, i) => {   // moves a closed line outward
  const n = L.length, a = L[(i + n - 1) % n], b = L[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; const u = i * 4 / n % 1, t = Math.min(1, Math.min(u, 1 - u) * 7), e = d * (.42 + .72 * t * t * (3 - 2 * t)); return [p[0] + dz / l * e, p[1] - dx / l * e];   // narrow at the tips: no spur sticks out at the side
});
// angles are denser near the tips to keep them sharp
const star = (a, n = 160) => Array.from({ length: n }, (_, i) => { const c = Math.floor(i / (n / 4)), u = i / (n / 4) - c, s = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), th = -(c + s) * Math.PI / 2, r = starRadius(th, a); return [Math.cos(th) * r, Math.sin(th) * r]; });

function patternGeo() {
  const U = new MeshBuilder(), low = SURFACE - DEEP - .012, border = STAR + .008;
  for (let k = 0; k < RINGS; k++) {
    const f = bandAngle(k), cx = Math.cos(f) * HM, cz = Math.sin(f) * HM;
    const pt = (rr, b) => [cx + Math.cos(f + Math.PI + b) * rr, cz + Math.sin(f + Math.PI + b) * rr];
    const enter = (rr, turnSign) => { let b = 0; while (b < 2.6) { const p = pt(rr, b * turnSign); if (starDistance(p[0], p[1]) > border) break; b += .004; } return b * turnSign; };
    const draw = (rr) => { const a = enter(rr, 1), b = Math.PI * 2 + enter(rr, -1); return Array.from({ length: 111 }, (_, i) => pt(rr, a + (b - a) * i / 110)); };
    tape(U, draw(HR + BAND / 2).map((p) => { const l = Math.hypot(...p), m = R - .002; return l > m ? [p[0] * m / l, p[1] * m / l] : p; }), draw(HR - BAND / 2), low, 1, false);
  }
  const inner = star(STAR); tape(U, move(inner, .10), inner, low, 1, true);
  return U.geo();
}
function bottomGeo() {   // flat floor under the pattern, with a star hole in the middle
  const U = new MeshBuilder(), L = star(STAR + .02), n = L.length, H = 7;
  for (let j = 0; j <= H; j++) for (let i = 0; i <= n; i++) { const p = L[i % n], l = Math.hypot(...p), k = j / H, r = l + (R + .01 - l) * k; U.c(p[0] / l * r, SURFACE, p[1] / l * r, 0, 1, 0, 2, 1); }
  for (let j = 0; j < H; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; U.t(a, a + 1, b); U.t(b, a + 1, b + 1); }
  return U.geo();
}
function lidGeo() {
  const U = new MeshBuilder(), L = star(STAR - .006), n = L.length, m = U.c(0, SURFACE, 0, 0, 1, 0, 3, 1), t = L.map((p) => U.c(p[0], SURFACE, p[1], 0, 1, 0, 3, 1)); for (let i = 0; i < n; i++) U.t(m, t[i], t[(i + 1) % n]);
  const D = L.map((p) => { const l = Math.hypot(...p); return [U.c(p[0], SURFACE, p[1], p[0] / l, 0, p[1] / l, 3, 1), U.c(p[0], SURFACE - .1, p[1], p[0] / l, 0, p[1] / l, 3, 0)]; });
  D.forEach((a, i) => { const b = D[(i + 1) % n]; U.t(a[0], a[1], b[0]); U.t(b[0], a[1], b[1]); });
  // socket wall
  const W = star(STAR), E = W.map((p) => { const l = Math.hypot(...p); return [p, -p[0] / l, -p[1] / l]; });
  return { lid: U.geo(), wall: (() => { const V = new MeshBuilder(), q = E.map(([p, a, b]) => [V.c(p[0], SURFACE - .014, p[1], a, 0, b, 4, .95), V.c(p[0], SURFACE - .3, p[1], a, 0, b, 4, 0)]); q.forEach((a, i) => { const b = q[(i + 1) % n]; V.t(a[0], b[0], a[1]); V.t(b[0], b[1], a[1]); }); return V.geo(); })() };
}
function sheetGeo() {
  const U = new MeshBuilder(), r = mulberry32(81), N = 512, H = 22, fz = Array.from({ length: 14 }, () => r() * 6.28), P = [];
  const roughEdge = (a) => { let s = 0; [[5, .030], [9, .022], [17, .016], [31, .014], [53, .012], [89, .010], [131, .007]].forEach(([n, k], i) => { s += Math.sin(a * n + fz[i]) * k; }); return s; };
  const edge = (a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), n = 14; return HALF / (c ** n + s ** n) ** (1 / n) + roughEdge(a); };
  for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) {
    const a = -(i % N) / N * Math.PI * 2, k = (j / H) ** 1.15, d = R + (edge(a) - R) * k, q = Math.max(0, (k - .1) / .9), ripple = (Math.sin(d * 3.1 + a * 2) + Math.sin(a * 5 + 1)) * .006 * q;
    P.push([Math.cos(a) * d, SURFACE - .055 * q * q * (3 - 2 * q) + ripple - (j === H ? .012 : 0), Math.sin(a) * d]);
  }
  P.forEach((p) => U.c(p[0], p[1], p[2], 0, 1, 0, 0, 1)); const w = N + 1;
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const a = j * w + i, b = a + w; U.t(a, a + 1, b); U.t(b, a + 1, b + 1); }
  const T = [], S = []; for (let i = 0; i <= N; i++) { const p = P[H * w + i], g = P[i], l = Math.hypot(p[0], p[2]); T.push([U.c(p[0], p[1], p[2], p[0] / l * .7, .7, p[2] / l * .7, 0, 1), U.c(p[0] * .994, -.004, p[2] * .994, p[0] / l, -.1, p[2] / l, 0, .2)]); S.push([U.c(g[0], SURFACE, g[2], -g[0] / R, 0, -g[2] / R, 0, 1), U.c(g[0], SURFACE - DEEP - .02, g[2], -g[0] / R, 0, -g[2] / R, 1, 0)]); }
  for (let i = 0; i < N; i++) { const a = T[i], b = T[i + 1]; U.t(a[0], b[0], a[1]); U.t(b[0], b[1], a[1]); const c = S[i], d = S[i + 1]; U.t(c[0], c[1], d[0]); U.t(d[0], c[1], d[1]); }
  return U.geo();
}
let G = null;
export function buildSheet(watermarkT) {
  G ||= { flat: new THREE.CircleGeometry(R + .012, 96).rotateX(-Math.PI / 2).translate(0, SURFACE - .0002, 0), pattern: patternGeo(), bottom: bottomGeo(), sheet: sheetGeo(), ...lidGeo() };
  const u = { uE: { value: 1 }, uMark: { value: 0 }, uMarkMap: { value: watermarkT }, uRay: { value: new THREE.Color(0) }, uScan: { value: 0 }, uSink: { value: 0 }, uShadowK: { value: 1 }, uBend: { value: 0 } };
  const m = paperMat(u); m.side = THREE.DoubleSide; const ds = paperShadow(u), g = new THREE.Group(), Q = {};
  for (const n in G) { const o = Q[n] = new THREE.Mesh(G[n], m); o.customDepthMaterial = ds; o.castShadow = n === 'pattern' || n === 'sheet'; o.receiveShadow = true; o.frustumCulled = false; g.add(o); }
  // e: depth of the pattern 0..1; sink: how far the lid is down 0..1
  g.userData.lay = (e, sink) => { Q.bottom.position.y = -DEEP * e - .0006; Q.lid.position.y = -SINK * sink - .0003; Q.wall.visible = sink > .001; const y = e > .002; Q.pattern.visible = Q.bottom.visible = Q.lid.visible = y; Q.flat.visible = !y; u.uE.value = e; u.uSink.value = sink; };
  g.userData.u = u; return g;
}
