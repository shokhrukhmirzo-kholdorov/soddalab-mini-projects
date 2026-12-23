// Bodywork: one smooth mesh is cut into parts along their borders, with gaps of about 4 mm. The roof and the pillars are repeated inside in leather.
import * as THREE from 'three';
import { halfNarrow, normal, G_OLD, G_BACK, G_R, CABLE } from './shape.js';
import { paint, merge, orient, T } from './geo.js';

const GAP = .0045, mx = Math.max, mn = Math.min, ab = Math.abs, hypot = Math.hypot;
const st = (a, b, x) => { const q = mn(1, mx(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

// signed distance to a polygon with rounded corners
function polygon(pts, r = 0) {
  const n = pts.length;
  return (x, y) => {
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = mn(1, mx(0, (wx * ex + wy * ey) / (ex * ex + ey * ey))), qx = wx - ex * t, qy = wy - ey * t;
      d = mn(d, qx * qx + qy * qy);
      const a = y >= ay, b = y < by, c = ex * wy > ey * wx;
      if ((a && b && c) || (!a && !b && !c)) s = -s;
    }
    return s * Math.sqrt(d) - r;
  };
}
const door = polygon([[-.56, .37], [.60, .37], [.72, .60], [.70, .80], [.62, 1.4], [-.62, 1.4], [-.62, .80]], .06);
const grille = polygon([[-.50, .262], [.50, .262], [.565, .36], [.40, .485], [0, .515], [-.40, .485], [-.565, .36]], .03);
const sideIz = polygon([[.665, .245], [.80, .25], [.875, .50], [.86, .53], [.79, .47]], .012);
const backExhaust = polygon([[-.62, .24], [.62, .24], [.56, .37], [-.56, .37]], .025);

// kind: a number for the paint shader: 0 lacquer, 1 black, 2 headlight, 3 brake light, 4 grille; the glass is separate
const HEADLIGHT_Y = (x) => .612 + .112 * st(-2.2, -1.58, x);
// the order matters: an earlier part takes its place from the later ones. g < 0 means the point belongs to the part
const ORDER = [
  { title: 'arch', kind: null, g: (x, y, z) => z < .42 ? 1 : mn(hypot(x - G_OLD, y - G_R), hypot(x - G_BACK, y - G_R)) - G_R - .021 },
  { title: 'underside', kind: null, g: (x, y) => y - .1535 },
  { title: 'windshield', kind: 'pane', g: (x, y, z, u, h) => mx(h + .045, u + .012, x - CABLE + .17 - .20 * z * z) },
  { title: 'rearGlass', kind: 'pane', g: (x, y, z, u, h) => mx(h + .07, u + .03, 1.02 + CABLE + .10 * z * z - x, x - 1.80) },
  { title: 'sideGlass', kind: 'pane', side: 1, g: (x, y, z, u, h) => mx(.035 - h, u + .014, x + (y - .94) * 1.35 - 1.16 - CABLE * .6, y > 1.3 ? 1 : -1) },
  { title: 'roofGlass', kind: 'pane', g: (x, y, z, u, h) => mx(h + .10, u + .03, .10 + CABLE - .12 * z * z - x, x - .78 - CABLE) },
  { title: 'roofRail', kind: 0, side: 1, inside: 1, g: (x, y, z, u, h) => mx(u + .010, -.052 - h) },
  { title: 'roof', kind: 0, inside: 1, g: (x, y, z, u) => u + .010 },
  { title: 'tailLight', kind: 3, g: (x, y, z) => mx(ab(y - .795 + .02 * z * z) - .017, 1.94 - x) },
  { title: 'headlight', kind: 2, side: 1, g: (x, y, z) => { const m = HEADLIGHT_Y(x); return mx(ab(y - m) - .002 - .029 * st(-1.52, -1.98, x), .50 - z + (y - m) * .8, x + 1.60 + (y - m) * 1.6); } },
  { title: 'grille', kind: 4, g: (x, y, z) => mx(grille(z, y), x + 1.6) },
  { title: 'sideGrille', kind: 4, side: 1, g: (x, y, z) => mx(sideIz(z, y), x + 1.7) },
  { title: 'exhaust', kind: 1, g: (x, y, z) => mx(backExhaust(z, y), 1.6 - x) },
  { title: 'frontLip', kind: 1, g: (x, y) => mx(y - .206, x + 1.55) },
  { title: 'bonnet', kind: 0, g: (x, y, z, u) => mx(-u + .004, z - .70 + .05 * st(-1.2, -2.1, x), x + .50, -2.04 + .30 * z * z - x, .55 - y) },
  { title: 'bumper', kind: 0, g: (x, y, z) => mx(x + 1.72 - .12 * (y - .4), y - .735 + .02 * st(.3, .8, z)) },
  { title: 'door', kind: 0, side: 1, g: (x, y, z) => mx(mn(door(x, y), mx(y - .46, .25 + .085 * st(-.7, 1.0, x) - y, -.612 - x, x - .65)), .35 - z) },
  { title: 'sill', kind: 1, side: 1, g: (x, y, z) => mx(y - .235 - .06 * st(-.7, 1.0, x), ab(x) - 1.2, .3 - z) },
  { title: 'blade', kind: 0, side: 1, g: (x) => x + .1 },
  { title: 'rearBumper', kind: 0, g: (x, y) => mx(y - .70, 1.80 - x) },
  { title: 'rearFender', kind: 0, side: 1, g: (x, y, z) => .70 - z - 9 * st(1.72, 1.70, x) * (y > 1.02 ? 1 : 0) },
  { title: 'body', kind: 0, g: () => -1 },
];

// cuts a list of triangles on the side d < level
function cut(V, I, D, degree, mark) {
  const J = [], M = new Map(), inside = (i) => mark * (D[i] - degree) <= 0;
  const cutPoint = (a, b) => {
    if (a > b) [a, b] = [b, a];
    const k = a * 4194304 + b; let r = M.get(k);
    if (r === undefined) { const t = (degree - D[a]) / (D[b] - D[a]), A = V[a], B = V[b]; r = V.length; V.push([0, 1, 2, 3, 4].map((q) => A[q] + (B[q] - A[q]) * t)); D[r] = degree; M.set(k, r); }
    return r;
  };
  for (let q = 0; q < I.length; q += 3) {
    const U = [I[q], I[q + 1], I[q + 2]], X = U.map(inside), n = X[0] + X[1] + X[2];
    if (n === 3) J.push(...U);
    else if (n) {
      const o = [];
      for (let e = 0; e < 3; e++) { const f = (e + 1) % 3; if (X[e]) o.push(U[e]); if (X[e] !== X[f]) o.push(cutPoint(U[e], U[f])); }
      for (let e = 1; e < o.length - 1; e++) J.push(o[0], o[e], o[e + 1]);
    }
  }
  return J;
}
// edges that belong to one triangle only
function edges(I, V) {
  const E = new Map();
  for (let q = 0; q < I.length; q += 3) for (let e = 0; e < 3; e++) {
    const a = I[q + e], b = I[q + (e + 1) % 3]; if (a === b) continue;
    const k = b * 4194304 + a; if (E.has(k)) E.delete(k); else E.set(a * 4194304 + b, [a, b]);
  }
  return [...E.values()].filter(([a, b]) => !(V[a][2] < 1e-4 && V[b][2] < 1e-4));
}
// one part: the surface and its edge turned inwards. shift: offset along the normal, negative for the inner lining
function part(V, I, C, deep, drag, reversed) {
  const P = [], N = [], X = [], Q = [], o = [0, 0, 0], nk = reversed ? -1 : 1;
  const nor = (v) => v.nor ??= [...normal(v[0], v[1], v[2], o)];   // once for every point
  const inArch = (v) => (hypot(v[0] - G_OLD, v[1] - G_R) < G_R + .032 || hypot(v[0] - G_BACK, v[1] - G_R) < G_R + .032) && v[2] > .4;
  for (const s of [1, -1]) {
    const idx = new Map();
    const detail = (i) => {
      let r = idx.get(i); if (r !== undefined) return r;
      r = P.length / 3; idx.set(i, r);
      const v = V[i], n = nor(v);
      P.push(v[0] + n[0] * drag, v[1] + n[1] * drag, (v[2] + n[2] * drag) * s); N.push(n[0] * nk, n[1] * nk, n[2] * s * nk);
      Q.push(1); return r;
    };
    for (const i of I) X.push(detail(i));
    if (deep) for (const [a, b] of C) {
      const A = V[a], B = V[b], na = nor(A), nb = nor(B), ca = inArch(A) ? .11 : deep, cb = inArch(B) ? .11 : deep;
      const q = [[A, na, 0], [B, nb, 0], [B, nb, cb], [A, na, ca]];
      const e = [0, 1, 2].map((k) => B[k] - A[k]), m = [0, 1, 2].map((k) => (na[k] + nb[k]) / 2);
      const n = [e[1] * m[2] - e[2] * m[1], e[2] * m[0] - e[0] * m[2], e[0] * m[1] - e[1] * m[0]], l = hypot(...n) || 1, i0 = P.length / 3;
      for (const [v, nn, d] of q) { P.push(v[0] + nn[0] * (drag - d), v[1] + nn[1] * (drag - d), (v[2] + nn[2] * (drag - d)) * s); N.push(n[0] / l, n[1] / l, n[2] / l * s); Q.push(0); }
      X.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    }
  }
  orient(P, N, X);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(X); g.userData.surface = Q;
  return g;
}
// the walls of a gap are darkened by setting the last component to 0
function lacquerPart(g, kind) {
  const Q = g.userData.surface; paint(g, 0xffffff, { kind });
  Q.forEach((q, i) => { if (!q) g.attributes.aM.setW(i, 0); }); return g;
}
const DEEP = { grille: .02, sideGrille: .02, bumper: .07, roof: .004, roofRail: .004 };

export function buildCarBody(quality) {
  const { V, I } = halfNarrow(quality), D = new Float64Array(V.length * 5 + 200000), lacquer = [], pane = [], innermost = [];
  let rest = I;
  for (const d of ORDER) {
    for (let i = 0, n = V.length; i < n; i++) { const v = V[i]; D[i] = d.g(v[0], v[1], v[2], v[3], v[4]); }
    if (d.kind !== null) {
      const J = cut(V, rest, D, -GAP / 2, 1), C = edges(J, V);
      if (d.kind === 'pane') pane.push(paint(part(V, J, C, .003, -.002), 0x0a0c0e));
      else lacquer.push(lacquerPart(part(V, J, C, DEEP[d.title] ?? .034, d.kind === 4 ? -.035 : 0), d.kind));
      if (d.title === 'roofGlass') innermost.push(paint(part(V, [], C, .006, -.027), 0xffa030, { r: .8, kind: T.ray }));   // the light around the roof glass
      if (d.inside) innermost.push(paint(part(V, J, C, -.029, -.032, true), 0xae8055, { r: .62, kind: T.leather }));
    }
    rest = cut(V, rest, D, GAP / 2, -1);
  }
  // wheel arches: a black inner shell, so the cabin and the frame do not show through the arch
  for (const gx of [G_OLD, G_BACK]) for (const s of [1, -1]) {
    const addShell = (g) => lacquer.push(paint(g.translate(gx, G_R, 0), 0xffffff, { kind: 1 }));
    addShell(new THREE.CylinderGeometry(.418, .418, .46, 44, 1, true, Math.PI * .5 - .42, Math.PI + .84).rotateX(Math.PI / 2).translate(0, 0, s * .68));
    addShell(new THREE.RingGeometry(.372, .418, 44, 1, -.42, Math.PI + .84).translate(0, 0, s * .455));
  }
  // side mirrors: a drop-shaped housing, a black stem and the glass
  for (const s of [1, -1]) {
    const g = new THREE.SphereGeometry(1, 30, 20), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x > .35) x = .35 + (x - .35) * .12; P.setXYZ(i, x * .105 - .02 * z * z, y * (.056 + .010 * z) - .012 * x, (z * .115 + .018 * x) * s); }
    if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    g.computeVertexNormals(); lacquer.push(paint(g.translate(-.535, .968, s * .985), 0xffffff, { kind: 0 }));
    lacquer.push(paint(new THREE.CylinderGeometry(.013, .024, .17, 12).scale(1.7, 1, .7).rotateX(s * 1.12).translate(-.535, .915, s * .885), 0xffffff, { kind: 1 }));
  }
  return { lacquer: merge(lacquer), pane: merge(pane), innermost: merge(innermost) };
}
export { HEADLIGHT_Y };
