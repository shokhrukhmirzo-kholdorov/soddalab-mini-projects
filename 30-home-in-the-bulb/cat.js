// Sleeping cat: one smooth body (a mesh from a distance field), color computed from the position, short fur on top
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { KIND, V3, Batch, pipe, place } from './geometry.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d), m = Math.hypot(a / r[0], b / r[1], d / r[2]); return k < 1e-6 ? -Math.min(...r) : k * (k - 1) / m; };
const drip = (x, y, z, a, b, r1, r2) => { const ux = b[0] - a[0], house = b[1] - a[1], uz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * house + (z - a[2]) * uz) / (ux * ux + house * house + uz * uz))); return Math.hypot(x - a[0] - ux * t, y - a[1] - house * t, z - a[2] - uz * t) - lerp(r1, r2, t); };
const TAIL = [[-.205, .06, -.03], [-.236, .034, .035], [-.215, .027, .1], [-.15, .024, .14], [-.07, .023, .152], [.0, .023, .146]];
export const HEAD = [.146, .08, .074], KB = 1.16;                                   // centre and size of the head

// head: the face looks right and forwards, the chin rests on a paw
const Bq = new THREE.Quaternion().setFromEuler(new THREE.Euler(.16, .02, -.2, 'YXZ')), Bi = Bq.clone().invert(), _b = V3();
export const fromHead = (x, y, z) => V3(x, y, z).multiplyScalar(KB).applyQuaternion(Bq).add(V3(...HEAD));
function head(x, y, z) {
  _b.set(x - HEAD[0], y - HEAD[1], z - HEAD[2]).applyQuaternion(Bi).divideScalar(KB); const { x: a, y: b, z: c } = _b, s = Math.abs(a);
  let d = ell(a, b, c, [0, 0, 0], [.054, .046, .05]); d = smin(d, ell(s, b, c, [.03, -.014, .018], [.027, .024, .026]), .02);
  d = smin(d, ell(a, b, c, [0, -.013, .047], [.0165, .0125, .0165]), .016); d = smin(d, ell(s, b, c, [.0095, -.018, .053], [.0115, .0095, .0115]), .008); d = smin(d, ell(a, b, c, [0, -.028, .036], [.02, .012, .018]), .012);
  // ears: a triangle, hollow inside
  const q = drip(s, b, c, [.03, .032, -.002], [.041, .073, -.004], .0175, .0032), o = ell(s, b, c, [.036, .05, .013], [.0105, .021, .0125]); d = smin(d, Math.max(q, -o), .01);
  return d * KB;
}
export function field(x, y, z) {
  let d = ell(x, y, z, [-.115, .083, -.012], [.108, .084, .095]);                        // thigh and rump
  d = smin(d, ell(x, y, z, [-.01, .09, -.035], [.12, .082, .082]), .05); d = smin(d, ell(x, y, z, [.085, .078, -.012], [.078, .072, .072]), .05);
  d = smin(d, drip(x, y, z, [.09, .08, .0], [.135, .07, .035], .058, .046), .035);
  d = smin(d, ell(x, y, z, [-.105, .062, .062], [.082, .06, .048]), .022);               // thigh of the hind leg
  d = smin(d, drip(x, y, z, [-.06, .022, .092], [.02, .0165, .112], .021, .0155), .016);
  d = smin(d, drip(x, y, z, [.07, .036, .05], [.12, .02, .128], .03, .0175), .02); d = smin(d, drip(x, y, z, [.12, .02, .128], [.182, .0165, .142], .0175, .0165), .012);   // paw under the chin
  d = smin(d, ell(x, y, z, [.19, .0165, .143], [.02, .0145, .0165]), .006);
  let t = 9; for (let i = 0; i < 5; i++) t = Math.min(t, drip(x, y, z, TAIL[i], TAIL[i + 1], .024 - i * .0012, .0228 - i * .0014)); d = smin(d, t, .012);
  if (Math.hypot(x - HEAD[0], y - HEAD[1], z - HEAD[2]) < .13) d = smin(d, head(x, y, z), .014); return Math.max(d, .0015 - y);
}
const gr = (x, y, z, e = .0016) => V3(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();

const WEAVE = new THREE.Color(0x9a4a1a), OPENED = new THREE.Color(0xcc8748), WHITE = new THREE.Color(0xefe4d3), PINK = new THREE.Color(0xc98672);
function color(p, n, c) {
  _b.set(p.x - HEAD[0], p.y - HEAD[1], p.z - HEAD[2]).applyQuaternion(Bi).divideScalar(KB); const { x: a, y: b, z: h } = _b, face = _b.length() < .092 && field(p.x, p.y, p.z) > -.02 && head(p.x, p.y, p.z) < .006;
  let y = .5 + .5 * Math.sin(p.x * 92 + Math.sin(p.z * 34) * 1.3 + p.y * 16); y = ease(.42, .8, y); c.copy(OPENED).lerp(WEAVE, y * .8 * ease(.03, .07, p.y) * (.55 + .45 * Math.sin(p.x * 31 + p.y * 60)) + .1);
  let white = ease(.066, .034, p.y + (p.x < -.12 ? .03 : 0) - p.z * .06) * ease(.02, .07, p.z);
  if (face) {
    const s = Math.abs(a), m = .5 + .5 * Math.sin(s * 420 + 1); c.copy(OPENED).lerp(WEAVE, .1 + .75 * ease(.55, .9, m) * ease(.006, .024, b) * ease(.052, .03, s)); if (b < .01 && s > .03) c.lerp(WEAVE, .5 * ease(.6, .95, .5 + .5 * Math.sin(b * 420)));
    white = Math.max(ease(.034, .02, s + b * .75 + .004), ease(.008, -.012, b) * ease(.0, .03, h)) * ease(.006, .03, h); if (b > .036 && h > -.001 && s > .024 && n.dot(_b.set(0, 0, 1).applyQuaternion(Bq)) > .2) c.lerp(PINK, .8), white = 0;
  }
  let dm = 1; for (let i = 0; i < 5; i++) dm = Math.min(dm, drip(p.x, p.y, p.z, TAIL[i], TAIL[i + 1], .02, .02)); if (dm < .009 && !face) { c.copy(OPENED).lerp(WEAVE, .15 + .7 * ease(.3, .7, .5 + .5 * Math.sin((p.x - p.z * .7) * 120))); white = ease(-.03, -.002, p.x); }
  c.lerp(WHITE, white); c.multiplyScalar(lerp(.42, 1, ease(-.002, .045, p.y)) * lerp(.72, 1, ease(-.4, .5, n.y)));
}
const breathW = (p) => { const k = Math.exp(-(((p.x + .02) / .1) ** 2 + ((p.z + .03) / .1) ** 2)) * ease(.05, .14, p.y); return k; };

export function buildCat(mat, low) {
  const T = new Batch(5), n = low ? .0072 : .0044, A = [-.268, -.004, -.128], B = [.226, .182, .182], N = A.map((a, i) => Math.ceil((B[i] - a) / n)), [X, Y, Z] = N.map((v) => v + 1);
  const F = new Float32Array(X * Y * Z), id = (i, j, k) => i + X * (j + Y * k);
  const Q = 5;   // large cells first: what is far from the surface is not computed in detail
  for (let k = 0; k < Z; k += Q) for (let j = 0; j < Y; j += Q) for (let i = 0; i < X; i += Q) {
    const d = field(A[0] + (i + 2) * n, A[1] + (j + 2) * n, A[2] + (k + 2) * n), uz = Math.abs(d) > n * 6.5;
    for (let c = k; c < Math.min(Z, k + Q); c++) for (let b = j; b < Math.min(Y, j + Q); b++) for (let a = i; a < Math.min(X, i + Q); a++) F[id(a, b, c)] = uz ? d : field(A[0] + a * n, A[1] + b * n, A[2] + c * n);
  }
  // surface mesh: one vertex per cell, a quad where an edge is crossed
  const detail = new Int32Array(X * Y * Z).fill(-1), P = [], ix = [];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    if (Math.abs(F[id(i, j, k)]) > n * 3) continue; let s = 0, x = 0, y = 0, z = 0; const v = []; for (let q = 0; q < 8; q++) v.push(F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]);
    for (let q = 0; q < 8; q++) for (const e of [1, 2, 4]) if (!(q & e)) { const a = v[q], b = v[q | e]; if (a < 0 !== b < 0) { const t = a / (a - b); x += (q & 1) + (e === 1 ? t : 0); y += (q >> 1 & 1) + (e === 2 ? t : 0); z += (q >> 2) + (e === 4 ? t : 0); s++; } }
    if (s) { detail[id(i, j, k)] = P.length / 3; P.push(A[0] + (i + x / s) * n, A[1] + (j + y / s) * n, A[2] + (k + z / s) * n); }
  }
  const D = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) if (Math.abs(F[id(i, j, k)]) < n * 3) for (let e = 0; e < 3; e++) {
    const a = F[id(i, j, k)], b = F[id(i + D[e][0], j + D[e][1], k + D[e][2])]; if (a < 0 === b < 0) continue;
    const u = D[(e + 1) % 3], w = D[(e + 2) % 3], q = [detail[id(i, j, k)], detail[id(i - u[0], j - u[1], k - u[2])], detail[id(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], detail[id(i - w[0], j - w[1], k - w[2])]]; if (q.includes(-1)) continue;
    if (a < 0) ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); else ix.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const g = new THREE.BufferGeometry(), nor = []; for (let i = 0; i < P.length; i += 3) { const v = gr(P[i], P[i + 1], P[i + 2]), m = field(P[i], P[i + 1], P[i + 2]); P[i] -= v.x * m; P[i + 1] -= v.y * m; P[i + 2] -= v.z * m; nor.push(v.x, v.y, v.z); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
  T.add(g, { kind: KIND.cat, paint: color, w: breathW, move: false });
  fur(T, P, nor, ix, T.c.slice(), low ? 9000 : 26000); faceOf(T); return T.mesh(mat);
}
// short fur: thin hairs lying from head to tail
function fur(T, P, N, ix, C, count) {
  const r = mulberry32(11), S = [], a = V3(), b = V3(), c = V3(); let s = 0; for (let i = 0; i < ix.length; i += 3) { a.fromArray(P, ix[i] * 3); b.fromArray(P, ix[i + 1] * 3).sub(a); c.fromArray(P, ix[i + 2] * 3).sub(a); s += b.cross(c).length(); S.push(s); }
  const p = V3(), n = V3(), o = V3(), e = V3(), rg = new THREE.Color(), pos = [], nor = [], col = [], tr = [], th = V3();
  for (let k = 0; k < count; k++) {
    const m = r() * s; let lo = 0, hi = S.length - 1; while (lo < hi) { const q = lo + hi >> 1; if (S[q] < m) lo = q + 1; else hi = q; } let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    p.set(0, 0, 0); n.set(0, 0, 0); [1 - u - v, u, v].forEach((w, j) => { p.addScaledVector(a.fromArray(P, ix[lo * 3 + j] * 3), w); n.addScaledVector(a.fromArray(N, ix[lo * 3 + j] * 3), w); }); n.normalize(); if (p.y < .012) continue;
    const yz = Math.hypot(p.x - HEAD[0], p.y - HEAD[1], p.z - HEAD[2]) < .085; rg.fromArray(C, ix[lo * 3 + k % 3] * 3);
    if (yz) o.copy(p).sub(fromHead(0, -.012, .06)).normalize(); else o.set(-1, -.25, p.z > .1 ? .1 : -.25); o.addScaledVector(n, -o.dot(n)).normalize(); o.x += (r() - .5) * .7; o.y += (r() - .5) * .5; o.z += (r() - .5) * .7;
    const l = (yz ? .0055 : .0115) * (.6 + r() * .8), w = yz ? .0007 : .00105; e.copy(n).cross(o).normalize().multiplyScalar(w); th.copy(p).addScaledVector(n, l * .5).addScaledVector(o, l * .85); rg.multiplyScalar(.82 + r() * .5);
    for (const q of [a.copy(p).add(e), b.copy(p).sub(e), th]) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); col.push(rg.r, rg.g, rg.b); } tr.push(breathW(p));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); let i = 0;
  T.add(g, { kind: KIND.cat, move: false, paint: (p, n, c) => { c.setRGB(col[i], col[i + 1], col[i + 2]); i += 3; }, w: (() => { let j = 0; return () => tr[Math.floor(j++ / 3)]; })() });
}
function faceOf(T) {
  const join = (p) => { for (let i = 0; i < 6; i++) { const m = field(p.x, p.y, p.z), g = gr(p.x, p.y, p.z); p.addScaledVector(g, -(m - .0006)); } return p; };
  for (const s of [-1, 1]) {
    const q = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1; q.push(join(fromHead(s * (.0225 + u * .0105), .006 - .0052 * (1 - u * u) + u * .003, .05))); } T.add(pipe(q, .0015, 16, 5), { kind: KIND.black, color: 0x2a120a });
    const g = []; for (let i = 0; i <= 5; i++) { const u = i / 5; g.push(join(fromHead(s * .011 * u, -.0165 - .0045 * Math.sin(u * 2.6), .068))); } T.add(pipe(g, .0007, 10, 4), { kind: KIND.black, color: 0x54281a });
    for (let k = 0; k < 4; k++) { const a = fromHead(s * .013, -.014 - k * .0022, .06), e = fromHead(s * (.062 + k * .003), -.005 - k * .0085, .05 - k * .004); T.add(pipe([a, a.clone().lerp(e, .5).add(V3(0, .003, .003)), e], .00033, 8, 3), { kind: KIND.ceramic, color: 0xe8dccb }); }
  }
  T.add(new THREE.SphereGeometry(.0052, 10, 7), { kind: KIND.black, color: 0xb5614e, m: place(...join(fromHead(0, -.0075, .066)).toArray(), 0, .38, 0, V3(1.15, .75, .7)) });
}
