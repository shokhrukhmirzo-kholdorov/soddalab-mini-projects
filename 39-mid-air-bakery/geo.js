// Shapes: macaron parts, raspberry, almond, pistachio, cocoa, a chocolate chunk, a crumb and a stream
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../shared/utils.js';

const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function sh3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), q = (a) => a * a * (3 - 2 * a), u = q(x - i), v = q(y - j),
    w = q(z - k), l = (a, b, t) => a + (b - a) * t;
  const c = (a, b, d) => h3(i + a, j + b, k + d);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// a color for every vertex: f(x,y,z) -> [r,g,b]
export function paint(g, f) {
  const P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const r = typeof f === 'function' ? f(P.getX(i), P.getY(i), P.getZ(i)) : f;
    if (Array.isArray(r)) C.set(r, i * 3); else { c.set(r); C.set([c.r, c.g, c.b], i * 3); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
const dragging = (g, f) => {
  const P = g.attributes.position, a = [0, 0, 0];
  for (let i = 0; i < P.count; i++) { f(P.getX(i), P.getY(i), P.getZ(i), a); P.setXYZ(i, a[0], a[1], a[2]); }
  g.computeVertexNormals(); return g;
};

// ---------- macaron ----------
export const dome = (r) => .075 + .205 * Math.pow(Math.max(0, 1 - Math.pow(r / .5, 2.5)), .55);
export function shellGeo(n = 128) {   // y=0 is the bottom of the foot, the dome goes up
  const Y = [];   // [r, y, part 0 shell .. 1 foot]
  Y.push([.02, .012, 1], [.3, .012, 1], [.43, .004, 1]);
  for (let i = 0; i <= 6; i++) { const t = i / 6; Y.push([.462 + .034 * Math.sin(t * Math.PI), .002 + t * .07, 1]); }
  Y.push([.468, .078, .5]);
  for (let i = 0; i <= 22; i++) {
    const a = i / 22 * Math.PI / 2;
    const c = Math.pow(Math.cos(a), .72);
    Y.push([.5 * c, .084 + .2 * Math.pow(Math.sin(a), .92) - (i ? 0 : .002), 0]);
  }
  const P = [], U = [], ix = [], m = Y.length;
  for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) {
    const a = (i % n) / n * Math.PI * 2, [r, y, q] = Y[j], cx = Math.cos(a), cz = Math.sin(a); let R = r, yy = y;
    if (q === 1 && r > .4) {
      const s = sh3(cx * 14, y * 46, cz * 14) - .5, s2 = sh3(cx * 34, y * 60, cz * 34) - .5;
      R += s * .034 + s2 * .022;
      yy += (sh3(cx * 20, 5, cz * 20) - .5) * .016 * (y < .06 ? 1 : .3);
    }
    else if (q < 1) { const s = sh3(cx * r * 7 + 3, y * 7, cz * r * 7) - .5; R += s * .008; yy += s * .012; }
    P.push(cx * R, yy, cz * R); U.push(i / n, q);
  }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = make(P, U, ix); weldSeam(g, n, m);
  return paint(g, (x, y, z) => {
    const r = Math.hypot(x, z), q = y < .075 ? .8 : .9 + .12 * Math.min(1, (y - .08) / .16);
    const k = r > .4 && y > .074 && y < .09 ? .7 : 1;
    return [q * k, q * k, q * k];
  });
}
export function creamGeo(n = 176, m = 20) {   // the swirl of cream between the two shells
  const P = [], U = [], ix = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const a = (i % n) / n * Math.PI * 2, t = j / m, y = (t - .5) * .19, qav = Math.sin(t * Math.PI);
    const b = a * 8 + t * 4.6 + .7 * Math.sin(a * 2 + 1), qir = Math.pow(Math.abs(Math.sin(b)), .62);
    const R = j === 0 || j === m ? .3 : .405 + .045 * Math.pow(qav, .55) + .05 * (qir - .62) * Math.pow(qav, .8) + .010 * Math.sin(a * 3 + .7);
    P.push(Math.cos(a) * R, y + .01 * Math.sin(a * 2) * qav, Math.sin(a) * R); U.push(i / n, t);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = make(P, U, ix); weldSeam(g, n, m + 1);
  return paint(g, (x, y, z) => { const r = Math.hypot(x, z), k = .62 + .5 * Math.min(1, Math.max(0, (r - .405) / .055)); return [k, k, k]; });
}
function make(P, U, ix) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function weldSeam(g, n, m) {   // the first and the last column share their normal, so the seam does not show
  const N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j < m; j++) {
    const p = j * (n + 1), q = p + n;
    a.fromBufferAttribute(N, p).add(b.fromBufferAttribute(N, q)).normalize();
    N.setXYZ(p, a.x, a.y, a.z);
    N.setXYZ(q, a.x, a.y, a.z);
  }
}

// ---------- ingredients ----------
const ball = (d) => {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, d).deleteAttribute('normal').deleteAttribute('uv'));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.computeVertexNormals();
  return g;
};
export function raspberryGeo(d = 2) {
  const r = mulberry32(5), Q = [], H = 9, base = ball(d);
  for (let j = 0; j < H; j++) {
    const t = j / (H - 1), y = .155 - t * .33, R = .028 + .118 * Math.pow(Math.sin(Math.PI * (.12 + (1 - t) * .62)), .8),
      n = Math.max(1, Math.round(R * 2 * Math.PI / .062));
    for (let i = 0; i < n; i++) {
      const a = (i + (j % 2) * .5 + r() * .22) / n * Math.PI * 2, s = .036 * (.88 + r() * .26), g = base.clone(), x = Math.cos(a) * R,
        z = Math.sin(a) * R;
      g.scale(s, s * 1.04, s); g.translate(x, y + (r() - .5) * .012, z);
      paint(g, (px, py, pz) => {
        const u = Math.min(1, Math.max(0, (Math.hypot(px, pz) - R + .018) / .05)), k = .16 + .84 * u; return [k, k * k, k * k];
      });
      Q.push(g);
    }
  }
  return mergeGeometries(Q);
}
export function almondGeo() {   // a flake of almond
  const g = new THREE.SphereGeometry(1, 26, 14);
  dragging(g, (x, y, z, a) => { const u = 1 - .28 * Math.max(0, x); a[0] = x * .15; a[1] = y * .088 * u; a[2] = z * .021 + .012 * x * x; });
  return paint(g, (x, y) => { const e = Math.hypot(x / .15, y / .088); return e > .9 ? [.62, .36, .17] : [.98, .82, .6]; });
}
const mag = (R, k) => dragging(new THREE.SphereGeometry(1, 26, 18), (x, y, z, a) => {
  const n = 1 + (sh3(x * 3 + k, y * 3, z * 3) - .5) * .16, u = 1 - .16 * Math.max(0, x);
  a[0] = x * R[0];
  a[1] = y * R[1] * n * u;
  a[2] = z * R[2] * n * u;
});
export function pistachioGeo() {   // a green kernel in an opened shell
  const Q = [paint(mag([.122, .066, .058], 2), (x, y, z) => {
    const s = sh3(x * 26, y * 50, z * 50); return s > .66 ? [.52, .27, .2] : [.42 + .2 * s, .56 + .15 * s, .09];
  })];
  for (const k of [-1, 1]) {
    const T = [];
    for (const R of [1, .9]) {
      const g = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * .5);
      T.push(dragging(g, (x, y, z, a) => { const u = 1 - .2 * Math.max(0, x); a[0] = x * .155 * R; a[1] = y * .1 * R; a[2] = z * .082 * R * u; }));
      if (R < 1) {
        const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals();
      }
    }
    const g = mergeGeometries(T); g.translate(.15, 0, 0); g.rotateZ(.3); g.translate(-.15, .008, 0); if (k < 0) g.rotateX(Math.PI);
    Q.push(paint(g, (x, y, z) => { const s = sh3(x * 30, y * 30, z * 30); return [.86 + .1 * s, .66 + .12 * s, .47 + .1 * s]; }));
  }
  return mergeGeometries(Q);
}
export const kernelGeo = () => paint(mag([.105, .058, .054], 7), (x, y, z) => {
  const s = sh3(x * 26, y * 50, z * 50); return s > .7 ? [.6, .34, .22] : [.46 + .22 * s, .6 + .16 * s, .1];
});
export const cocoaGeo = () => paint(dragging(new THREE.SphereGeometry(1, 44, 30), (x, y, z, a) => {
  const b = Math.atan2(z, y), q = 1 + .045 * Math.sin(b * 9) - .1 * Math.abs(x) ** 4; a[0] = x * .25; a[1] = y * .118 * q; a[2] = z * .095 * q;
}), 0xffffff);
// a chunk cut with a knife: random planes, light cut faces, dark skin
export function cutOutGeo(seed, d, quantity, [h0, h1], stretch = 1) {
  const r = mulberry32(seed), g = new THREE.IcosahedronGeometry(1, d), P = g.attributes.position, v = new THREE.Vector3(),
    T = Array.from({ length: quantity }, () => [new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), h0 + r() * (h1 - h0)]), K = [];
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const b = 1 + (sh3(v.x * 2 + seed, v.y * 2, v.z * 2) - .5) * .4; v.multiplyScalar(b); K[i] = 0;
    for (const [n, h] of T) { const f = v.dot(n) - h; if (f > 0) { v.addScaledVector(n, -f); K[i] = 1; } }
    P.setXYZ(i, v.x * stretch, v.y, v.z);
  }
  g.computeVertexNormals(); paint(g, 0xffffff); const C = g.attributes.color;
  for (let i = 0; i < P.count; i += 3) if (K[i] + K[i + 1] + K[i + 2] < 3) for (let j = 0; j < 3; j++) C.setXYZ(i + j, .66, .56, .5);
  return g;
}
// a smooth grain of flour
export function grainGeo(seed) {
  const r = mulberry32(seed), g = ball(1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const k = .5 + r() * .8; P.setXYZ(i, P.getX(i) * k * 1.15, P.getY(i) * k * .8, P.getZ(i) * k);
  } g.computeVertexNormals();
  return paint(g, 0xffffff);
}
export function itemGeo(seed) {   // a raspberry crumb: a few drupelets stuck together
  const r = mulberry32(seed), Q = [], base = ball(1);
  for (let i = 0; i < 4; i++) {
    const g = base.clone(), s = .5 + r() * .25;
    g.scale(s, s, s);
    g.translate((r() - .5) * 1.1, (r() - .5) * .6, (r() - .5) * 1.1);
    Q.push(paint(g, (x, y, z) => { const k = .45 + .55 * Math.min(1, Math.hypot(x, y, z)); return [k, k, k]; }));
  }
  return mergeGeometries(Q);
}

// ---------- stream: a flat or round section along a curve. section(u) -> [width, thickness] ----------
export function streamGeo(point, { n = 160, m = 20, crossSection, side = () => [0, 0, 1], facet = 0, twisted = 0, closed = false }) {
  const P = [], U = [], M = [], ix = [], p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), T = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), take = (u, o) => {
    const q = point(u); return o.set(q[0], q[1], q[2]);
  };
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    take(u, p);
    take(Math.max(0, u - .004), a);
    take(Math.min(1, u + .004), b);
    T.subVectors(b, a).normalize();
    W.set(...side(u));
    W.addScaledVector(T, -W.dot(T)).normalize();
    N.crossVectors(T, W);
    const [e, q] = crossSection(u);
    for (let j = 0; j <= m; j++) {
      const f = (j % m) / m * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), z = 1 + facet * Math.sin(f * 7 + twisted * u * Math.PI * 2),
        X = c * e * z, Y = s * q * z * (1 - .25 * c * c);
      P.push(p.x + W.x * X + N.x * Y, p.y + W.y * X + N.y * Y, p.z + W.z * X + N.z * Y);
      U.push(u, .5 + .5 * c * (s < 0 ? .98 : 1));
      M.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = i * (m + 1) + j, l = k + m + 1; ix.push(k, k + 1, l, l, k + 1, l + 1); }
  const g = make(P, U, ix); weldSeam(g, m, n + 1); g.setAttribute('center', new THREE.Float32BufferAttribute(M, 3)); return paint(g, 0xffffff);
}
// a smooth curve through the points
export function curve(Q, closed = false) {
  const c = new THREE.CatmullRomCurve3(Q.map((q) => new THREE.Vector3(...q)), closed, 'catmullrom', .5), o = new THREE.Vector3();
  return (u) => { c.getPoint(Math.min(1, Math.max(0, u)), o); return [o.x, o.y, o.z]; };
}
