// Pieces of broken ice: the fields and the button are cut exactly along the cracks that are visible. At first every piece lies in its place in the ice
import * as THREE from 'three';

const SCALE = 2.1, HALF = .25;   // scale of the crack pattern (as in liquid.js), half thickness of the ice
// same h13 as in the shader, in float precision
const fl = Math.fround, fract = (x) => fl(x - Math.floor(x));
function h13(a, b, c) { let x = fract(fl(fl(a) * fl(.1031))), y = fract(fl(fl(b) * fl(.1031))), z = fract(fl(fl(c) * fl(.1031))); const k = fl(31.32), d = fl(fl(fl(x * fl(z + k)) + fl(y * fl(y + k))) + fl(z * fl(x + k))); x = fl(x + d); y = fl(y + d); z = fl(z + d); return fract(fl(fl(x + y) * z)); }

// cuts a convex polygon with a*x + b*y <= c. Point: [x, y, whether the edge that starts here is a broken face]
function clip(P, a, b, c) { const N = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c;
  if (u <= 0) N.push(p); if ((u <= 0) !== (v <= 0)) { const f = u / (u - v); N.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, u <= 0 ? 1 : p[2]]); } } return N; }

// plates: [y, half length, radius]. Result: [{ m, c: center, area }]
export function buildPieces(plates, mat) {
  const L = [];
  for (const [y0, h, r0] of plates) {
    const r = r0 + .012, K = []; for (let s = 0; s < 2; s++) for (let i = 0; i <= 40; i++) { const a = (s ? 1 : -1) * Math.PI / 2 + i / 40 * Math.PI; K.push([(s ? -h : h) + Math.cos(a) * r, y0 + Math.sin(a) * r, 0]); }
    const S = [];
    for (let i = Math.floor((-h - r) * SCALE) - 1; i <= Math.ceil((h + r) * SCALE) + 1; i++) for (let j = Math.floor((y0 - r) * SCALE) - 1; j <= Math.ceil((y0 + r) * SCALE) + 1; j++) for (let k = 0; k < 3; k++) S.push([(i + h13(i, j, k)) / SCALE, (j + h13(i + 17.3, j + 17.3, k + 17.3)) / SCALE, ((k + h13(i + 41.7, j + 41.7, k + 41.7) - 1 - HALF) / SCALE) ** 2]);
    for (const a of S) {
      let P = K;
      for (const b of S) { if (b === a) continue; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 2.2 || !P.length) continue; P = clip(P, dx / l, dy / l, (b[0] ** 2 + b[1] ** 2 + b[2] - a[0] ** 2 - a[1] ** 2 - a[2]) / 2 / l + .001); }
      if (P.length < 3) continue; let area = 0, cx = 0, cy = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], w = p[0] * q[1] - q[0] * p[1]; area += w / 2; cx += (p[0] + q[0]) * w / 6; cy += (p[1] + q[1]) * w / 6; }); if (area < 2e-4) continue; cx /= area; cy /= area;
      const V = [], N = [], D = [], z = HALF + .002, tri = (a, b, c, n, d) => { V.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { N.push(...n); D.push(d); } };
      P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l, 0], a = [p[0], p[1]], b = [q[0], q[1]];
        tri([cx, cy, z], [...a, z], [...b, z], [0, 0, 1], 0); tri([cx, cy, -z], [...b, -z], [...a, -z], [0, 0, -1], 0); tri([...a, -z], [...b, -z], [...b, z], n, p[2]); tri([...a, -z], [...b, z], [...a, z], n, p[2]); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('aWall', new THREE.Float32BufferAttribute(D, 1));
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; L.push({ m, c: new THREE.Vector3(cx, cy, 0), area });
    }
  }
  return L;
}
