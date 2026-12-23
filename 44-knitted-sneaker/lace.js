// The lace, the golden seam, the tongue, the collar trim, the heel loop and the eyelets
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { curve, lattice, clip } from './curve.js';
import { upperPoint, surfaceN, point, collarStripe, order, sink, seamY, X1 } from './upper.js';

const ROW = 6, xQ = (i) => lerp(-.60, .03, i / (ROW - 1)), zQ = (i) => lerp(.190, .168, i / (ROW - 1)), KNOT = .10;
// a point on the surface: b = 0 is the center line, its sign is the side; h is the height above the surface
const onSurface = (x, b, h) => { const { p, n } = surfaceN(x, Math.min(.995, 1 - Math.abs(b)), b < 0 ? -1 : 1); return p.addScaledVector(n, h); };
// One thread: from the lowest crossing its two ends rise in turns and cross, at the top a knot, two loops and hanging ends
function halfPath(s) {
  const Q = [], ot = (i, y, j, z, tall) => {   // from the eyelet of row i on side y to the one of row j on side z
    const n = 11;
    for (let k = 0; k <= n; k++) { const u = k / n, x = lerp(xQ(i), xQ(j), u), zz = lerp(zQ(i) * y, zQ(j) * z, u), { p, n: N } = upperPoint(x, zz);
      const h = lerp(-.016, .040, ease(0, .18, u) * ease(1, .82, u)) + tall * Math.sin(Math.PI * u) ** 2; Q.push(p.addScaledVector(N, h)); }
  };
  for (let k = 0; k < 6; k++) { const u = k / 6, { p, n } = upperPoint(xQ(0), zQ(0) * s * u); Q.push(p.addScaledVector(n, lerp(.040, -.016, ease(.7, 1, u)))); }
  let y = s;
  for (let i = 0; i < ROW - 1; i++) { ot(i, y, i + 1, -y, (s > 0) === (i % 2 === 0) ? .052 : .006); y = -y; }
  const q = (...a) => Q.push(onSurface(...a)), T = KNOT, o = -y;
  if (s > 0) { q(T + .035, y * .07, .045); q(T + .040, y * .02, .115); q(T - .010, 0, .150); q(T - .055, o * .02, .110); q(T - .040, o * .07, .055); }
  else { q(T + .010, y * .09, .055); q(T, y * .03, .075); q(T - .005, o * .03, .075); q(T - .010, o * .09, .065); }
  // loop: goes out to the side and comes back
  for (const [x, b, h] of [[-.085, .17, .10], [-.165, .27, .115], [-.215, .37, .095], [-.185, .44, .07], [-.105, .43, .07], [-.045, .33, .09],
    [-.005, .20, .10], [.0, .09, .085]]) q(T + x, o * b, h);
  q(T - .035, o * .02, .080);
  // loose end
  for (const [x, b, h] of [[-.10, .045, .115], [-.20, .085, .12], [-.32, .10, .115], [-.45, .13, .11], [-.56, .19, .095]]) q(T + x, s * b, h);
  return Q;
}
export const LACE_N = 520;
export function lacePoints() {
  const taking = (s) => { const c = new THREE.CatmullRomCurve3(halfPath(s), false, 'centripetal'); c.arcLengthDivisions = 1200; return c; },
    c1 = taking(1), c2 = taking(-1), L1 = c1.getLength(), L2 = c2.getLength(), L = L1 + L2, N2 = Math.round(LACE_N * L2 / L), N1 = LACE_N - N2,
    lace = [...c2.getSpacedPoints(N2).reverse(), ...c1.getSpacedPoints(N1).slice(1)], opened = [], flattened = [], m = new THREE.Vector3(-.28, 1.15, 0);
  for (let i = 0; i <= LACE_N; i++) {
    const u = i / LACE_N, o = Math.abs(i - N2) / (i < N2 ? N2 : N1), p = lace[i];
    // loosened state: a widened copy of the same crossings, floating in the air
    opened.push(new THREE.Vector3((p.x - m.x) * 1.12 + m.x + .05 * Math.sin(o * 17), (p.y - m.y) * 1.25 + m.y + .10 * Math.cos(o * 23) + .10 * o,
      p.z * (1.75 + .3 * o)));
    const r = lerp(.30, .055, u), b = u * L / .19;
    flattened.push(new THREE.Vector3(-.35 + Math.cos(b) * r * 1.35, sink(-.35) + .085 + .02 * Math.sin(u * 9), Math.sin(b) * r));
  }
  // the shape in the air of an end not yet threaded: the direction angle along its length
  const B = [curve([[0, 100], [.35, 128], [.9, 172], [1.5, 192], [2.1, 170], [2.9, 128], [4, 100]]),
    curve([[0, 70], [.4, 58], [.85, 100], [1.35, 172], [1.9, 200], [2.5, 178], [3, 150], [4, 140]])], tail = [[], []], ds = L / LACE_N;
  for (const k of [0, 1]) { const p = new THREE.Vector3(), M = Math.max(N1, N2);
    for (let i = 0; i <= M; i++) { tail[k].push(p.clone()); const a = B[k](i * ds) * Math.PI / 180, side = k ? -1 : 1;
      p.x += Math.cos(a) * ds * .95; p.y += Math.sin(a) * ds * .95; p.z += side * ds * .38 * Math.cos(i * ds * 1.5); } }
  return { lace, opened, flattened, tail, mid: N2, L };
}
export const eyeletPlace = () => { const R = [];
  for (let i = 0; i < ROW; i++) for (const y of [-1, 1]) { const q = upperPoint(xQ(i), zQ(i) * y); R.push({ ...q, k: order(q.p.x, q.p.y) });
    } return R;
  };

// golden seam: one long line of stitches from the top of the sole to the heel
const aTop = (x, y, side) => { let lo = 0, hi = 1; const p = [];
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; point(x, m, side, p); if (p[1] < y) lo = m; else hi = m; } return (lo + hi) / 2; };
export function seamSpotsOf() {
  const R = [];
  for (const side of [1, -1]) {
    const P = []; for (let i = 0; i <= 700; i++) { const x = lerp(-.72, X1 - .004, i / 700); P.push(surfaceN(x, aTop(x, seamY(x), side), side)); }
    let s = 0, wait = 0; const step = .088, uz = .058;
    for (let i = 1; i < P.length; i++) { s += P[i].p.distanceTo(P[i - 1].p); if (s < wait) continue; wait = s + step; let j = i, d = 0;
      while (j < P.length - 1 && d < uz) { d += P[j + 1].p.distanceTo(P[j].p); j++; } if (d < uz * .8) break; const a = P[i], b = P[j],
      m = a.p.clone().add(b.p).multiplyScalar(.5), n = a.n.clone().add(b.n).normalize();
      R.push({ p: m.addScaledVector(n, .009), t: b.p.clone().sub(a.p).normalize(), n, k: order(m.x, m.y), side }); }
  }
  return R;
}

// a tube of round or flat section along a curve, with uv and aK for the cloth
export function tubeCloth(P, rx, ry, { closed = false, q = 10, uvU = 14, uvV = 3, kOrder = true, side = null, rib = 0 } = {}) {
  const n = P.length, W = closed ? n + 1 : n, place = new Float32Array(W * (q + 1) * 3), uv = new Float32Array(W * (q + 1) * 2),
    color = new Float32Array(W * (q + 1) * 3), K = new Float32Array(W * (q + 1)), t = new THREE.Vector3(), a = new THREE.Vector3(),
    b = new THREE.Vector3(), yq = side || new THREE.Vector3(0, 0, 1);
  let s = 0;
  for (let i = 0; i < W; i++) {
    const p = P[i % n], o = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], k = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    if (i) s += p.distanceTo(P[(i - 1 + n) % n]);
    t.subVectors(k, o).normalize(); a.copy(yq).addScaledVector(t, -yq.dot(t)).normalize(); b.crossVectors(t, a);
    const rr = 1 + rib * Math.sin(s * Math.PI * 2 / .052);
    for (let j = 0; j <= q; j++) { const f = j / q * Math.PI * 2, c = Math.cos(f) * rx * rr, d = Math.sin(f) * ry * rr, m = i * (q + 1) + j;
      place[m * 3] = p.x + a.x * c + b.x * d; place[m * 3 + 1] = p.y + a.y * c + b.y * d; place[m * 3 + 2] = p.z + a.z * c + b.z * d; uv[m * 2] = s * uvU;
      uv[m * 2 + 1] = j / q * uvV; color[m * 3] = color[m * 3 + 1] = color[m * 3 + 2] = .92; K[m] = kOrder ? order(p.x, p.y) : 0; }
  }
  const g = lattice(W, q + 1, place, { uv, color, reversed: true }); g.setAttribute('aK', new THREE.BufferAttribute(K, 1));
  return g;
}
export function trimGeo() { const c = new THREE.CatmullRomCurve3(collarStripe(90), true, 'centripetal');
  return tubeCloth(c.getSpacedPoints(300).slice(0, 300), .038, .046,
    { closed: true, q: 10, uvU: 13, uvV: 2, side: new THREE.Vector3(0, 1, 0), rib: .045 });
  }
export function heelLoopGeo() {
  const V = (x, y) => new THREE.Vector3(x, y, 0), S = (a, d) => { const p = point(X1, a, 1); return V(p[0] + d, p[1]); },
    c = new THREE.CatmullRomCurve3([S(.60, -.004), S(.70, .014), S(.82, .024), S(.95, .05), V(1.485, 1.46), V(1.50, 1.60), V(1.44, 1.665),
      V(1.365, 1.60), V(1.325, 1.46), S(.99, -.05), S(.86, -.03)],
      false, 'centripetal');
  return tubeCloth(c.getSpacedPoints(70), .062, .016, { q: 12, uvU: 13, uvV: 2.4 });
}
// tongue: a soft cushion that sticks out in front of the collar, bent across
export function tongueGeo() {
  const c = new THREE.CatmullRomCurve3([[.09, 1.24], [.17, 1.37], [.225, 1.48], [.265, 1.575], [.285, 1.65]].map(([x, y]) => new THREE.Vector3(x, y, 0))),
    n = 44, q = 28, W = n + 1, place = new Float32Array(W * (q + 1) * 3), uv = new Float32Array(W * (q + 1) * 2), color = new Float32Array(W * (q + 1) * 3),
    K = new Float32Array(W * (q + 1)), p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n; c.getPointAt(u, p); c.getTangentAt(u, t);
    const tipOf = Math.sqrt(Math.max(0, 1 - ease(.0, 1, clip((u - .72) / .28)) ** 2)), w = lerp(.16, .185, u) * (.35 + .65 * tipOf) * (i === n ? .02 : 1), d = .052 * tipOf + .001;
    for (let j = 0; j <= q; j++) { const f = j / q * Math.PI * 2, a = Math.cos(f), b = Math.sin(f), z = Math.sign(a) * Math.abs(a) ** .8 * w,
      e = Math.sign(b) * Math.abs(b) ** .7 * d * (1 + .10 * Math.sin(z * Math.PI * 2 / .042)) - 2.6 * z * z, k = i * (q + 1) + j;
      place[k * 3] = p.x - t.y * e; place[k * 3 + 1] = p.y + t.x * e; place[k * 3 + 2] = z; uv[k * 2] = z * 16; uv[k * 2 + 1] = u * 7;
      color[k * 3] = color[k * 3 + 1] = color[k * 3 + 2] = .80 + .12 * Math.sin(z * Math.PI * 2 / .042); K[k] = order(p.x, p.y); }
  }
  const g = lattice(W, q + 1, place, { uv, color }); g.setAttribute('aK', new THREE.BufferAttribute(K, 1)); return g;
}
export { clip };
