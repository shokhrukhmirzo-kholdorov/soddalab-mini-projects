// Turquoise thread: four ends, a knot and two loops. Untied, the ends fly down to the table and are then pulled under the cardboard.
import * as THREE from 'three';
import { RX, RZ, H } from './box.js';
import { lerp, ease } from '../shared/utils.js';

const N = 132, K = 8, R = .058, T = H + .058;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// every end: rises along the side to the knot, then becomes a loop or a tail
const TIP = [
  { e: [-1, 0], r: RX, bow: [[-.55, .3, -.12], [-1.35, .56, -.42], [-1.72, .5, -.12], [-1.4, .34, .16], [-.6, .16, .1], [0, .1, .02]] },
  { e: [1, 0], r: RX, bow: [[.5, .34, -.2], [1.2, .62, -.72], [1.66, .52, -.72], [1.5, .3, -.3], [.62, .16, -.04], [0, .1, 0]] },
  { e: [0, 1], r: RZ, bow: [[-.1, .16, .2], [-.3, .15, .7], [-.42, .07, 1.2], [-.6, .05, 1.62]] },
  { e: [0, -1], r: RZ, bow: [[.24, .16, .12], [.75, .16, .3], [1.25, .06, .42], [1.72, .05, .66]] },
];
// its place on the table: comes out from under the side flaps and lies in waves outside
const LANDSCAPE = [
  [[-3.2, 0, .5], [-4.6, 0, 1.1], [-6, 0, .4], [-6.8, 0, -1.2], [-6, 0, -2.5], [-6.6, 0, -3.9], [-5.4, 0, -4.6]],
  [[3.2, 0, -.5], [4.7, 0, -1.1], [6.1, 0, -.6], [6.9, 0, -2], [6.1, 0, -3.3], [5.2, 0, -4.2], [5.9, 0, -5.2]],
  [[3.2, 0, .6], [4.6, 0, 1.5], [6, 0, 1.5], [6.6, 0, 2.8], [5.6, 0, 3.9], [6.4, 0, 4.9], [5.6, 0, 5.9]],
  [[-3.2, 0, -.6], [-4.6, 0, -1.6], [-5.6, 0, -2.9], [-4.5, 0, -4.6], [-3, 0, -5], [-1.4, 0, -4.6], [0, 0, -5.2]],
];

function subdivide(q, n) { return new THREE.CatmullRomCurve3(q, false, 'centripetal').getSpacedPoints(n); }
function tied(u, side) {
  const [ex, ez] = u.e, lx = -ez * side, lz = ex * side, r = u.r + R, q = [];
  for (const [d, y] of [[r, .02], [r, .5], [r, 1.1], [r, H - .1], [r - .012, H + .02], [r - .09, T], [r * .7, T], [r * .4, T], [.3, T + .015]]) q.push(V(ex * d + lx, y, ez * d + lz));
  const b = side < 0 ? [] : u.bow.map(([x, y, z]) => V(x, T + y, z));
  if (side < 0) q.push(V(ex * .1, T + .05, ez * .1)); else q.push(V(ex * .08, T + .1, ez * .08), ...b);
  return subdivide(q, N);
}
// knot: a winding of two turns (the first thread goes on)
const knot = subdivide(Array.from({ length: 26 }, (_, i) => { const a = i / 25 * Math.PI * 4.2, y = T + .09; return V(Math.cos(a) * .1 * (1 + .25 * Math.sin(a * .5)), y + Math.sin(a) * .1, -.11 + i / 25 * .22); }), N);

export function buildThread(M) {
  const threads = [];
  TIP.forEach((u, k) => { for (const side of [.062, -.062]) threads.push({ A: tied(u, side), B: subdivide(LANDSCAPE[k].map(([x, , z], i) => V(x + (side < 0 ? .22 * Math.sin(i * 1.9) : 0), R, z + (side < 0 ? .2 * Math.cos(i * 1.3) : 0))), N), bow: side > 0, k }); });
  threads.push({ A: knot, B: subdivide(LANDSCAPE[2].map(([x, , z], i) => V(x + .35 + .1 * Math.sin(i * 2.3), R, z - .5)), N), bow: true, k: 2, btn: true });
  const total = threads.length, S = (N + 1) * (K + 1), g = new THREE.BufferGeometry(), P = new Float32Array(S * total * 3), No = new Float32Array(S * total * 3), Uv = new Float32Array(S * total * 2), C = new Float32Array(S * total * 3), At = new Float32Array(S * total * 3), ix = [], c = new THREE.Color(0x0f8f8e);
  for (let j = 0; j < total; j++) for (let i = 0; i <= N; i++) for (let a = 0; a <= K; a++) {
    const m = j * S + i * (K + 1) + a; C.set([c.r, c.g, c.b], m * 3); At.set([13, 99, 4.4], m * 3); if (i < N && a < K) { const b = m + K + 1; ix.push(m, m + 1, b, b, m + 1, b + 1); }
  }
  const at = (n, d, k) => g.setAttribute(n, new THREE.BufferAttribute(d, k)); at('position', P, 3); at('normal', No, 3); at('uv', Uv, 2); at('color', C, 3); at('aT', At, 3); g.setIndex(ix);
  const o = new THREE.Mesh(g, M.mat); o.castShadow = o.receiveShadow = true; o.customDepthMaterial = M.shadow; o.frustumCulled = false;
  const Q = Array.from({ length: N + 1 }, () => V(0, 0, 0)), t = V(0, 0, 0), n1 = V(0, 0, 0), n2 = V(0, 0, 0), W = V(0, 0, 0), old = V(0, 0, 0);
  let latest = '';

  function draw(k, pull) {
    threads.forEach((thread, j) => {
      const { A, B, btn } = thread;
      for (let i = 0; i <= N; i++) {
        const u = i / N, w0 = Math.min(1, Math.max(0, k * 1.7 - (btn ? .42 : (1 - u) * .7 + (thread.k > 1 ? 0 : .06)))), a = A[i], q = u * pull, f = q * N, h = Math.min(N - 1, Math.floor(f));
        W.lerpVectors(B[h], B[h + 1], f - h);
        // first rises above the box, then moves to the side and lands on the table at the end: it never passes through the box
        const side = ease(.2, .8, w0), y = lerp(lerp(a.y, Math.max(a.y, 2.15) + .5 + .7 * u, ease(0, .42, w0)), W.y, ease(.6, 1, w0));
        Q[i].set(lerp(a.x, W.x, side), y, lerp(a.z, W.z, side));
      }
      let s = 0;
      for (let i = 0; i <= N; i++) {
        t.subVectors(Q[Math.min(N, i + 1)], Q[Math.max(0, i - 1)]); if (t.lengthSq() < 1e-12) t.set(1, 0, 0); t.normalize();
        if (!i) { n1.set(0, 0, 1).cross(t); if (n1.lengthSq() < .1) n1.set(1, 0, 0).cross(t); n1.normalize(); } else { n1.copy(old).addScaledVector(t, -old.dot(t)); if (n1.lengthSq() < 1e-8) n1.set(0, 1, 0).cross(t); n1.normalize(); s += Q[i].distanceTo(Q[i - 1]); }
        old.copy(n1); n2.crossVectors(t, n1); const r = R * (pull < .02 ? 0 : 1);
        for (let a = 0; a <= K; a++) { const b = a / K * Math.PI * 2, ca = Math.cos(b), sa = Math.sin(b), m = j * S + i * (K + 1) + a, x = n1.x * ca + n2.x * sa, y = n1.y * ca + n2.y * sa, z = n1.z * ca + n2.z * sa; No[m * 3] = x; No[m * 3 + 1] = y; No[m * 3 + 2] = z; P[m * 3] = Q[i].x + x * r; P[m * 3 + 1] = Q[i].y + y * r; P[m * 3 + 2] = Q[i].z + z * r; Uv[m * 2] = a / K; Uv[m * 2 + 1] = s; }
      }
    });
    for (const n of ['position', 'normal', 'uv']) g.attributes[n].needsUpdate = true;
  }
  draw(0, 1);
  return {
    mesh: o,
    white() { const r = []; for (let m = 0; m < P.length / 3; m += K + 1) { const q = [0, 0, 0]; for (let a = 0; a < K; a++) for (let k = 0; k < 3; k++) q[k] += P[(m + a) * 3 + k] / K; r.push(q); } return r; },   // the axis of the thread (for the intersection test)
    knot: V(0, T + .12, 0),
    update(k, pull) { o.visible = pull > .02; const s = k.toFixed(4) + pull.toFixed(4); if (s === latest || !o.visible) return; latest = s; draw(k, pull); },
  };
}
