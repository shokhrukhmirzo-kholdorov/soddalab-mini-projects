// Geometry helpers: a ringed prism, a copper trace, a leg, merging
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function makeGeometry(P, N, T) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  return g;
}
export const circle = (r, n = 40) => (q) => Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2;
  return [Math.cos(a) * (r - q), Math.sin(a) * (r - q)];
});
// a rectangle with rounded corners
export const roundedBox = (w, d, r = .3, n = 3) => (q) => {
  const o = [], W = w / 2 - q, D = d / 2 - q, R = Math.max(.01, Math.min(r, W, D));
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x, z], k) => {
    for (let i = 0; i <= n; i++) {
      const a = (k + i / n) * Math.PI / 2;
      o.push([x * (W - R) + Math.cos(a) * R, z * (D - R) + Math.sin(a) * R]);
    }
  });
  return o;
};
// levels: [[shift inwards, height], ...]; uv = (perimeter + seed, height); on a horizontal face uv.y is negative
export function prism(outline, levels, { smooth = false, seed = 0, top = true } = {}) {
  const P = [], N = [], T = [], H = levels.map(([q]) => outline(q)), n = H[0].length, perimeter = [0];
  for (let i = 0; i < n; i++) {
    const a = H[0][i], b = H[0][(i + 1) % n];
    perimeter.push(perimeter[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const cornerNormal = (h, i) => {
    const a = h[(i - 1 + n) % n], b = h[(i + 1) % n], x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  };
  for (let k = 0; k + 1 < levels.length; k++) {
    const [q0, y0] = levels[k], [q1, y1] = levels[k + 1], dq = q1 - q0, dy = y1 - y0, l = Math.hypot(dq, dy) || 1, ny = dq / l, nr = dy / l;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = H[k][i], B = H[k][j], C = H[k + 1][j], D = H[k + 1][i];
      let na, nb;
      if (smooth) {
        na = cornerNormal(H[k], i);
        nb = cornerNormal(H[k], j);
      } else {
        const x = B[1] - A[1], z = A[0] - B[0], m = Math.hypot(x, z) || 1;
        na = nb = [x / m, z / m];
      }
      const lying = Math.abs(ny) > .72, u0 = perimeter[i] + seed * 200, u1 = perimeter[i + 1] + seed * 200;
      const addVertex = (p, y, no, u) => {
        P.push(p[0], y, p[1]);
        N.push(no[0] * nr, ny, no[1] * nr);
        T.push(u, lying ? -1 : y);
      };
      addVertex(A, y0, na, u0); addVertex(C, y1, nb, u1); addVertex(B, y0, nb, u1);
      addVertex(A, y0, na, u0); addVertex(D, y1, na, u0); addVertex(C, y1, nb, u1);
    }
  }
  if (top) {
    const h = H[H.length - 1], y = levels[levels.length - 1][1];
    let R = 0;
    for (const p of h) R = Math.max(R, Math.hypot(p[0], p[1]));
    for (let i = 0; i < n; i++) {
      const a = h[i], b = h[(i + 1) % n];
      for (const p of [[0, 0], b, a]) {
        P.push(p[0], y, p[1]);
        N.push(0, 1, 0);
        T.push(p[0] / R, -2);
      }
    }
  }
  return makeGeometry(P, N, T);
}
// flat disc: uv = -1..1 (for the cut in the cap)
export function disk(r, y, n = 40) {
  const P = [], N = [], T = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
    for (const [x, z] of [[0, 0], [Math.cos(b), Math.sin(b)], [Math.cos(a), Math.sin(a)]]) {
      P.push(x * r, y, z * r);
      N.push(0, 1, 0);
      T.push(x, z);
    }
  }
  return makeGeometry(P, N, T);
}
// moves a broken line sideways (parallel traces)
export function offsetLine(coords, d) {
  return coords.map((p, i) => {
    const a = coords[Math.max(0, i - 1)], b = coords[Math.min(coords.length - 1, i + 1)], direction = (u, v) => {
      const x = v[0] - u[0], z = v[1] - u[1], l = Math.hypot(x, z) || 1;
      return [x / l, z / l];
    };
    const e = i ? direction(a, p) : direction(p, b), f = i < coords.length - 1 ? direction(p, b) : e, n = [-(e[1] + f[1]), e[0] + f[0]], l = Math.hypot(...n) || 1;
    const c = (n[0] * -e[1] + n[1] * e[0]) / l;
    return [p[0] + n[0] / l * d / c, p[1] + n[1] / l * d / c];
  });
}
// softens the corners
export function roundCorners(coords, r = 2, n = 4) {
  const o = [coords[0]];
  for (let i = 1; i < coords.length - 1; i++) {
    const [a, p, b] = [coords[i - 1], coords[i], coords[i + 1]], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const q = Math.min(r, la * .45, lb * .45), A = [p[0] + (a[0] - p[0]) * q / la, p[1] + (a[1] - p[1]) * q / la];
    const B = [p[0] + (b[0] - p[0]) * q / lb, p[1] + (b[1] - p[1]) * q / lb];
    for (let k = 0; k <= n; k++) {
      const t = k / n, s = 1 - t;
      o.push([s * s * A[0] + 2 * s * t * p[0] + t * t * B[0], s * s * A[1] + 2 * s * t * p[1] + t * t * B[1]]);
    }
  }
  o.push(coords[coords.length - 1]);
  return o;
}
// copper trace: trapezoid section; uv = (-1..1 across, length in mm + seed)
export function traceShape(coords, width, thickness = .09, { y = 0, seed = 0 } = {}) {
  const P = [], N = [], T = [], w = width / 2, e = Math.min(thickness * .6, w * .3);
  const profile = [[-w, 0], [-w + e, thickness], [w - e, thickness], [w, 0]], L = profile.map(([d]) => offsetLine(coords, d));
  const side = [[-.8, .6], [0, 1], [.8, .6]];
  let s = seed * 37.3;
  for (let i = 0; i + 1 < coords.length; i++) {
    const dx = coords[i + 1][0] - coords[i][0], dz = coords[i + 1][1] - coords[i][1], l = Math.hypot(dx, dz) || 1e-6, nx = -dz / l, nz = dx / l;
    for (let k = 0; k < 3; k++) {
      const [c, ny] = side[k], v = (m, j, t) => {
        P.push(L[m][j][0], y + profile[m][1], L[m][j][1]);
        N.push(nx * c, ny, nz * c);
        T.push(profile[m][0] / w, t);
      };
      v(k, i, s); v(k + 1, i, s); v(k + 1, i + 1, s + l);
      v(k, i, s); v(k + 1, i + 1, s + l); v(k, i + 1, s + l);
    }
    s += l;
  }
  return makeGeometry(P, N, T);
}
// chip leg: comes out of the body and goes down to the board (x outwards)
export function leg(w, y, reach, sole = .75, q = .2) {
  const s = new THREE.Shape(), b = reach * .45;
  s.moveTo(-.1, y); s.lineTo(b, y); s.quadraticCurveTo(reach, y, reach, y - .4);
  s.lineTo(reach + .05, q + .16); s.quadraticCurveTo(reach + .07, q, reach + .26, q); s.lineTo(reach + sole, q); s.lineTo(reach + sole, .01);
  s.lineTo(reach + .12, .01); s.quadraticCurveTo(reach - q, .02, reach - q, .3); s.lineTo(reach - q - .03, y - .42);
  s.quadraticCurveTo(reach - q - .03, y - q, b - .06, y - q); s.lineTo(-.1, y - q);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 3 });
  g.translate(0, 0, -w / 2);
  return g;
}
const M4 = new THREE.Matrix4(), E = new THREE.Euler();
export function put(g, x, z, angle = 0, y = 0) {
  return g.applyMatrix4(M4.makeRotationFromEuler(E.set(0, angle, 0)).setPosition(x, y, z));
}
export function merge(list) {
  const g = mergeGeometries(list.map((q) => (q.index ? q.toNonIndexed() : q)), false);
  if (!g) throw new Error('The geometry could not be merged');
  for (const q of list) if (q !== g) q.dispose();
  return g;
}
