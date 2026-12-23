// Envelope: a back panel, four side folds and four triangular flaps. Every crease opens on its own.
// This one builder draws both the envelope on the cliff and the large envelope assembled at the station
import * as THREE from 'three';
import { mulberry32, ease } from '../shared/utils.js';
import { Paper, liveShape, paperMat, Mesh } from './paper.js';

export const KW = 3, KH = 2.1, KD = .42;
const PI = Math.PI, HP = PI / 2;
// h: [lie, top, left, right, bottom, bent]; the flaps go from 0 closed to 1 open; at lie 1 the panel lies on its back (flat on the ground)
function envelope(q, [lie, top, left, right, low, bent]) {
  q.m = null;
  const ty = lie * HP, vy = Math.cos(ty), vz = -Math.sin(ty), ny = Math.sin(ty), nz = Math.cos(ty);   // v: up along the panel, n: towards the front
  const P = (u, v, n = 0) => [u, v * vy + n * ny, v * vz + n * nz], X = KW / 2, t = .012;
  q.face([P(-X, 0), P(X, 0), P(X, KH), P(-X, KH)], null, .5); q.face([P(-X, 0, -t), P(X, 0, -t), P(X, KH, -t), P(-X, KH, -t)], null, .5);
  // flap: a, b edge of the panel, d the way out (in the plane of the panel), o opening 0..1, then the depth of the side fold and the length
  const lid = (a, b, d, o, deep, uz, tone, gx) => {
    const g = gx.ground ? HP - ty : HP * (1 - ease(0, .62, o)), f0 = g + HP * (1 - ease(.12, 1, o)), D = (w, s) => [d[0] * Math.cos(w) * s, d[1] * Math.cos(w) * s, Math.sin(w) * s], y = (p, e) => [p[0] + e[0], p[1] + e[1], p[2] + e[2]], T = (p) => P(p[0], p[1], p[2]);
    const e = D(g, deep), a1 = y(a, e), b1 = y(b, e); q.face([T(a), T(b), T(b1), T(a1)], null, tone);
    const N = 10, M = 8, L = Math.hypot(b[0] - a[0], b[1] - a[1]), side = Math.hypot(uz, L / 2), layer = [], dh = uz / N;
    let c = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2, a1[2]], w = f0;
    const bx = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, 0];
    for (let i = 0; i <= N; i++) { const k = 1 - i / N, r = [];
      for (let j = 0; j <= M; j++) { const s = (j / M - .5) * L * k, x = c.map((v, z) => v + bx[z] * s), h = i / N * uz;
        r.push([T(x), Math.min(h, Math.max(0, (L / 2 * k - Math.abs(s)) * uz / side))]);
        } layer.push(r);
      const qd = D(w, dh);
      c = y(c, qd);
      w += bent * gx.k * (o * .16); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const A = layer[i][j], B = layer[i][j + 1], C = layer[i + 1][j + 1], E = layer[i + 1][j];
      if (j < M / 2) { q.tip(A[0], B[0], C[0], A[1], B[1], C[1], tone);
        q.tip(A[0], C[0], E[0], A[1], C[1], E[1], tone);
        } else { q.tip(A[0], B[0], E[0], A[1], B[1], E[1], tone);
        q.tip(B[0], C[0], E[0], B[1], C[1], E[1], tone); } }
  };
  lid([-X, KH, 0], [-X, 0, 0], [-1, 0], left, KD - .035, KW * .53, .42, { k: 1 });
  lid([X, 0, 0], [X, KH, 0], [1, 0], right, KD - .03, KW * .53, .58, { k: .55 });
  lid([-X, KH, 0], [X, KH, 0], [0, 1], top * .955 + .045, KD, KH * .66, .66, { k: 1.25 });
  // the lower fold always lies on the ground, so its angle is the reverse of the tilt of the panel
  lid([-X, 0, 0], [X, 0, 0], [0, -1], low, KD - .015, KH * .6, .36, { ground: 1, k: -.12 });
}

export function letterGeo() {   // small envelope: one chunk
  const q = new Paper(21), w = .33, h = .23, d = .013, m = [0, -.03, d * 1.5], c = [[-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]], o = [0, 0, 0];
  for (let i = 0; i < 4; i++) q.face([c[i], c[(i + 1) % 4], m], o, [.35, .5, .7, .5][i]);
  const b = c.map((p) => [p[0], p[1], -d]);
  q.face(b, o);
  q.between(c, b, o);
  return q.geo();
}
export function buildSeal() {   // green seal: an uneven edge and a raised leaf
  const r = mulberry32(5), n = 40, R = Array.from({ length: n }, (_, i) => .4 + .02 * Math.sin(i / n * PI * 6 + 1) + .014 * Math.sin(i / n * PI * 14) + r() * .008), pr = [[1.0, 0], [1.03, .05], [.97, .1], [.86, .125], [.8, .1], [.76, .075], [0, .075]], p = [], ix = [];
  for (const [k, z] of pr) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = k === 0 ? 0 : k > .82 ? R[i] * k : .4 * k;
    p.push(Math.cos(a) * q, Math.sin(a) * q, z); }
  for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n;
    ix.push(a, b, b + n, a, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x0d6b33, roughness: .34, clearcoat: .5, clearcoatRoughness: .3 }), o = new THREE.Group();
  o.add(Mesh(g, mat));
  const leaf = (w, h) => { const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(w, h * .45, 0, h);
    s.quadraticCurveTo(-w, h * .45, 0, 0);
    return new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 2, curveSegments: 8 }); };
  const open = mat.clone();
  open.color.set(0x2f9d5c);
  const add = (g, x, y, a) => { const m = Mesh(g, open, false);
    m.position.set(x, y, .078);
    m.rotation.z = a;
    o.add(m); };
  add(leaf(.075, .2), 0, .03, 0);
  for (const s of [1, -1]) for (const [y, a, k] of [[.0, .75, 1], [-.08, .95, .85], [-.15, 1.1, .65]]) add(leaf(.062 * k, .18 * k), 0, y, -s * a);
  add(new THREE.BoxGeometry(.016, .3, .03), 0, -.06, 0);
  return o;
}

export function buildEnvelope(scene) {
  const mat = paperMat(0xfff6e8, { title: 'envelope', fold: .045, tone: .16, seam: .42, creaseGlow: 1.02, dense: 1.1, fine: .5 }), S = [liveShape(envelope, [0, 0, 0, 0, 0, 0], 31), liveShape(envelope, [0, 0, 0, 0, 0, 0], 31)];
  const [small, large] = S.map((s) => { const g = new THREE.Group(); g.add(Mesh(s.geo, mat)); scene.add(g); return g; });
  const seal = buildSeal(); large.add(seal); const r3 = (h) => h.map((x) => +x.toFixed(3));
  return { small, large, seal, mat, put(h) { S[0].update(r3(h)); }, putLarge(h) { S[1].update(r3(h)); } };
}
