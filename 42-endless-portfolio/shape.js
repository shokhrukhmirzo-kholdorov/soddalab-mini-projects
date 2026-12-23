// Shapes whose size changes every frame: an outline that goes smoothly from an arch to a rounded rectangle, its molding and its surface
import * as THREE from 'three';

const M = 20; // segments in each corner
export const COUNT = 4 * (M + 1);
// outline: the middle of the base is (0, 0); clockwise from the lower left. rt, rb: radius of the upper and lower corners
export function outline(w, h, rt, rb, o) {
  const B = [
    [-w / 2 + rb, rb, rb, 1.5],
    [-w / 2 + rt, h - rt, rt, 1],
    [w / 2 - rt, h - rt, rt, 0.5],
    [w / 2 - rb, rb, rb, 0],
  ];
  let k = 0;
  for (const [cx, cy, r, a0] of B)
    for (let i = 0; i <= M; i++) {
      const a = (a0 - (0.5 * i) / M) * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      o[k++] = cx + c * r;
      o[k++] = cy + s * r;
      o[k++] = c;
      o[k++] = s;
    }
  return o;
}
const K = new Float32Array(COUNT * 4);

// molding: profile chains [[outwards, z], ...] run along the outline. open: an arch without a bottom
export class Molding extends THREE.Mesh {
  constructor(mat, chain, { color = 0xffffff, r = 0.5, m = 0, kind = 0, q = 0, isOpen = false } = {}) {
    const P = []; // profile points: [o, z, no, nz]
    const pair = [];
    for (const z of chain)
      z.forEach((a, i) => {
        const b = z[Math.max(0, i - 1)],
          c = z[Math.min(z.length - 1, i + 1)],
          dx = c[0] - b[0],
          dz = c[1] - b[1],
          L = Math.hypot(dx, dz) || 1;
        if (i) pair.push([P.length - 1, P.length]);
        P.push([a[0], a[1], -dz / L, dx / L]);
      });
    const n = P.length,
      S = isOpen ? COUNT - 2 * M : COUNT,
      V = S * n,
      g = new THREE.BufferGeometry(),
      C = new THREE.Color(color),
      I = [];
    const F = (d) => new THREE.BufferAttribute(new Float32Array(V * d), d);
    g.setAttribute('position', F(3));
    g.setAttribute('normal', F(3));
    g.setAttribute('color', F(3));
    g.setAttribute('aX', F(4));
    g.setAttribute('aU', F(1));
    for (let i = 0; i < V; i++) {
      g.attributes.color.setXYZ(i, C.r, C.g, C.b);
      g.attributes.aX.setXYZW(i, r, m, kind, q);
    }
    const end = isOpen ? S - 1 : S;
    for (let i = 0; i < end; i++)
      for (const [a, b] of pair) {
        const c = i * n,
          d = ((i + 1) % S) * n;
        I.push(c + a, d + a, c + b, c + b, d + a, d + b);
      }
    g.setIndex(I);
    super(g, mat);
    Object.assign(this, { P, n, S, isOpen, frustumCulled: false, castShadow: true, receiveShadow: true, keyPoints: '' });
  }
  lay(w, h, rt, rb, deep = 1) {
    const keyPoints = [w, h, rt, rb, deep].map((x) => x.toFixed(4)).join();
    if (keyPoints === this.keyPoints) return;
    this.keyPoints = keyPoints;
    outline(w, h, rt, rb, K);
    const { position: p, normal: q, aU } = this.geometry.attributes,
      { P, n, S, isOpen } = this;
    for (let i = 0; i < S; i++) {
      const j = (isOpen ? i + M : i) * 4,
        u = 1 - Math.abs(i / (S - 1) - 0.5) * 2;
      let x = K[j],
        y = K[j + 1],
        nx = K[j + 2],
        ny = K[j + 3];
      if (isOpen && (i === 0 || i === S - 1)) {
        ny = 0;
        nx = Math.sign(nx || (i ? 1 : -1));
        y = 0;
      }
      for (let k = 0; k < n; k++) {
        const a = P[k],
          v = i * n + k;
        p.setXYZ(v, x + nx * a[0], y + ny * a[0], a[1] * deep);
        q.setXYZ(v, nx * a[2], ny * a[2], a[3]);
        aU.setX(v, u);
      }
    }
    p.needsUpdate = q.needsUpdate = aU.needsUpdate = true;
  }
}

// surface: fills the outline; uv is the share of this surface (0..1)
export class Surface extends THREE.Mesh {
  constructor(mat, { color = 0xffffff, r = 0.5, m = 0, kind = 0, q = 0, rear = false } = {}) {
    const V = COUNT + 1,
      g = new THREE.BufferGeometry(),
      C = new THREE.Color(color),
      I = [],
      F = (d) => new THREE.BufferAttribute(new Float32Array(V * d), d);
    g.setAttribute('position', F(3));
    g.setAttribute('normal', F(3));
    g.setAttribute('uv', F(2));
    g.setAttribute('color', F(3));
    g.setAttribute('aX', F(4));
    for (let i = 0; i < V; i++) {
      g.attributes.color.setXYZ(i, C.r, C.g, C.b);
      g.attributes.aX.setXYZW(i, r, m, kind, q);
      g.attributes.normal.setXYZ(i, 0, 0, rear ? -1 : 1);
    }
    for (let i = 0; i < COUNT; i++) {
      const a = i + 1,
        b = ((i + 1) % COUNT) + 1;
      if (rear) I.push(0, a, b);
      else I.push(0, b, a);
    }
    g.setIndex(I);
    super(g, mat);
    Object.assign(this, { frustumCulled: false, receiveShadow: true, keyPoints: '' });
  }
  lay(w, h, rt, rb) {
    const keyPoints = [w, h, rt, rb].map((x) => x.toFixed(4)).join();
    if (keyPoints === this.keyPoints) return;
    this.keyPoints = keyPoints;
    outline(w, h, rt, rb, K);
    const { position: p, uv } = this.geometry.attributes;
    p.setXYZ(0, 0, h * 0.5, 0);
    uv.setXY(0, 0.5, 0.5);
    for (let i = 0; i < COUNT; i++) {
      const x = K[i * 4],
        y = K[i * 4 + 1];
      p.setXYZ(i + 1, x, y, 0);
      uv.setXY(i + 1, x / w + 0.5, y / h);
    }
    p.needsUpdate = uv.needsUpdate = true;
  }
}
// a half-round chain: a soft profile for the gilded molding
export const arc = (cx, cz, r, a0, a1, n = 7) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / n) * Math.PI;
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  });
