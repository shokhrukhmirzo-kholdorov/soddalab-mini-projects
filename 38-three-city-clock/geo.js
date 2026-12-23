// Builder for the geometry of a city: color, kind and growth data in every triangle; one draw call per city
import * as THREE from 'three';

// kinds of surface (the city material reads these numbers)
export const KIND = { plain: 0, window: 1, glass: 2, lamp: 3, water: 4, leaf: 5, gold: 6 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), C = new THREE.Color(), Q = new THREE.Quaternion(), N3 = new THREE.Matrix3();
const TOP = V(0, 1, 0);

export class Assemble {
  constructor() { Object.assign(this, { p: [], n: [], u: [], c: [], t: [], g: [], nameOf: 0 }); this.delayBy = -1; this.base = 0; }
  // the parts that follow: delay = turn in the growth (0..1, always there when negative), base = height where the growth starts
  blank(delayBy, base = 0) { this.delayBy = delayBy; this.base = base; this.nameOf = (this.nameOf * 7 + 13) % 997; return this; }
  add(geo, color, kind = KIND.plain, m = null) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, a = V(0, 0, 0);
    C.set(color);
    if (m) N3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i); if (m) a.applyMatrix4(m); this.p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(N, i); if (m) a.applyMatrix3(N3).normalize(); this.n.push(a.x, a.y, a.z);
      this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      this.c.push(C.r, C.g, C.b);
      this.t.push(kind); this.g.push(this.delayBy, this.base, this.nameOf);
    }
    return this;
  }
  // box: center x,z, bottom y; uv in window cells (grid = size of a cell)
  box(x, y, z, w, h, d, color, kind = 0, { turn = 0, grid = .022, taper = 1 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, P = g.attributes.position;
    for (let f = 0; f < 6; f++) {
      const e = f < 2 ? d : w, b = f === 2 || f === 3 ? d : h, k = Math.max(1, Math.round(e / grid)), l = Math.max(1, Math.round(b / grid));
      for (let i = f * 4; i < f * 4 + 4; i++) U.setXY(i, U.getX(i) * k, U.getY(i) * l);
    }
    if (taper !== 1) for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setXYZ(i, P.getX(i) * taper, P.getY(i), P.getZ(i) * taper);
    return this.add(g, color, kind, M.makeRotationY(turn).setPosition(x, y + h / 2, z).clone());
  }
  // turned solid: [[radius, height], ...]
  lathe(x, z, l, color, kind = 0, n = 20, m = null) {
    const g = new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), n);
    return this.add(g, color, kind, m || M.makeTranslation(x, 0, z).clone());
  }
  rod(a, b, r1, r2, color, kind = 0, k = 4) {
    const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2, r1, l, k, 1, true);
    return this.add(g, color, kind, M.compose(a.clone().add(b).multiplyScalar(.5), Q.setFromUnitVectors(TOP, d.normalize()), V(1, 1, 1)).clone());
  }
  globe(x, y, z, r, color, kind = 0, sy = 1, n = 1) {
    const g = new THREE.IcosahedronGeometry(r, n);
    return this.add(g, color, kind, M.makeScale(1, sy, 1).setPosition(x, y, z).clone());
  }
  // flat solid with a given side profile (outline in the x,y plane, thickness along z)
  slab(pt, thick, color, kind = 0, m = null, props = {}) {
    const s = new THREE.Shape(pt.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, ...props });
    g.translate(0, 0, -thick / 2);
    return this.add(g, color, kind, m);
  }
  tree(x, z, r, color, rnd, kind = KIND.leaf) {
    this.rod(V(x, 0, z), V(x, r * 1.5, z), r * .16, r * .1, 0x4a3020);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + rnd() * 2, q = r * (.62 + rnd() * .3);
      this.globe(x + Math.cos(a) * r * .42, r * (1.45 + rnd() * .5), z + Math.sin(a) * r * .42, q, color, kind, .82);
    }
    return this;
  }
  palm(x, z, h, rnd) {
    const e = (rnd() - .5) * h * .3, t = V(x + e, h, z + e * .4);
    this.rod(V(x, 0, z), t, h * .055, h * .035, 0x8a6a48, 0, 5);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + rnd() * .5, l = h * (.48 + rnd() * .12), c = Math.cos(a), s = Math.sin(a), w = h * .075;
      const p = [[0, 0], [.45, .16], [.8, .02], [1, -.26]].map(([u, y]) => V(t.x + c * l * u, h + y * l, t.z + s * l * u));
      const g = new THREE.BufferGeometry(), q = [];
      for (let j = 0; j < 3; j++) {
        const w0 = w * (1 - j * .22), w1 = j === 2 ? 0 : w * (1 - (j + 1) * .22), A = p[j], B = p[j + 1];
        const a0 = V(A.x - s * w0, A.y - w0 * .5, A.z + c * w0), a1 = V(A.x + s * w0, A.y - w0 * .5, A.z - c * w0), b0 = V(B.x - s * w1, B.y - w1 * .5, B.z + c * w1), b1 = V(B.x + s * w1, B.y - w1 * .5, B.z - c * w1);
        for (const t3 of [[A, a0, b0], [A, b0, B], [A, b1, a1], [A, B, b1]]) for (const k of t3) q.push(k.x, k.y, k.z);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      g.computeVertexNormals();
      this.add(g, i % 2 ? 0x3f7a32 : 0x548f3c, KIND.leaf);
    }
    return this;
  }
  ready() {
    const g = new THREE.BufferGeometry(), a = (n, l, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(l, k));
    a('position', this.p, 3);
    a('normal', this.n, 3);
    a('uv', this.u, 2);
    a('color', this.c, 3);
    a('aT', this.t, 1);
    a('aG', this.g, 3);
    g.computeBoundingSphere();
    return g;
  }
}
export { V };
