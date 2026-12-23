// Growing tubes: every vertex knows its own axis point (aC) and birth time (aS); as uO rises the tube gets longer, thin toward the tip
import * as THREE from 'three';

const T = new THREE.Vector3(), Nn = new THREE.Vector3(), Bb = new THREE.Vector3(), E = new THREE.Vector3(), V0 = new THREE.Vector3();
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const curve = (pts, n) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
export class Tube {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.u = []; this.i = []; }
  // pts: points; r(u), s(u): radius and birth; q: sides
  add(pts, r, s, q = 7) {
    const m = pts.length, start = this.p.length / 3; let uz = 0; Nn.set(.31, .2, .93);
    for (let i = 0; i < m; i++) {
      T.subVectors(pts[Math.min(i + 1, m - 1)], pts[Math.max(i - 1, 0)]).normalize(); Nn.addScaledVector(T, -Nn.dot(T)); if (Nn.lengthSq() < 1e-4) Nn.set(1, 0, 0).addScaledVector(T, -T.x); Nn.normalize(); Bb.crossVectors(T, Nn);
      const u = i / (m - 1), rr = r(u), ss = s(u), c = pts[i]; if (i) uz += V0.distanceTo(c); V0.copy(c);
      for (let j = 0; j <= q; j++) {
        const a = j / q * Math.PI * 2; E.copy(Nn).multiplyScalar(Math.cos(a)).addScaledVector(Bb, Math.sin(a));
        this.p.push(c.x + E.x * rr, c.y + E.y * rr, c.z + E.z * rr); this.n.push(E.x, E.y, E.z); this.c.push(c.x, c.y, c.z); this.s.push(ss); this.u.push(j / q, uz);
      }
    }
    for (let i = 0; i + 1 < m; i++) for (let j = 0; j < q; j++) { const a = start + i * (q + 1) + j, b = a + q + 1; this.i.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('aC', this.c, 3); f('aS', this.s, 1); f('uv', this.u, 2); g.setIndex(this.i); return g;
  }
}
