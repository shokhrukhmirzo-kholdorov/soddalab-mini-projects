// Building from parts: turned profile, beveled box, tube; everything is merged into one geometry per material
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = THREE.Vector3, ab = new V(), ac = new V(), kr = new V();

class Tips {
  constructor() { this.p = []; this.n = []; this.u = []; }
  triple(a, b, c, na, nb, nc, ua, ub, uc) {   // the direction is found from the normal
    kr.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a)); if (kr.lengthSq() < 1e-16) return;
    const q = kr.dot(na) < 0 ? [[a, na, ua], [c, nc, uc], [b, nb, ub]] : [[a, na, ua], [b, nb, ub], [c, nc, uc]];
    for (const [v, n, u] of q) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(...u); }
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}

// P: closed profile [[r, y], ...] counter-clockwise; it turns around the Y axis from a0 to a1 and the ends are closed
export function lathe(P, a0 = 0, a1 = Math.PI * 2, n = 48) {
  const T = new Tips(), m = P.length, whole = a1 - a0 > 6.28,
    pt = (p, a) => new V(p[0] * Math.cos(a), p[1], p[0] * Math.sin(a));
  let s = 0;
  for (let j = 0; j < m; j++) {
    const p = P[j], q = P[(j + 1) % m], dr = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dr, dy);
    if (L < 1e-6) continue;
    const nr = dy / L, ny = -dr / L;
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n,
        na = new V(nr * Math.cos(a), ny, nr * Math.sin(a)), nb = new V(nr * Math.cos(b), ny, nr * Math.sin(b)),
        R = Math.max(p[0], .3);
      const A = pt(p, a), B = pt(q, a), C = pt(q, b), D = pt(p, b), ua = a * R, ub = b * R;
      T.triple(A, B, C, na, na, nb, [ua, s], [ua, s + L], [ub, s + L]);
      T.triple(A, C, D, na, nb, nb, [ua, s], [ub, s + L], [ub, s]);
    }
    s += L;
  }
  if (!whole) {
    const F = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(...p)), []);
    for (const [a, k] of [[a0, -1], [a1, 1]]) {
      const nn = new V(-Math.sin(a) * k, 0, Math.cos(a) * k);
      for (const f of F) T.triple(...f.map((i) => pt(P[i], a)), nn, nn, nn, ...f.map((i) => P[i]));
    }
  }
  return T.geo();
}
// profile of a thick shell from an open broken line: outer face L, thickness q inward
export function shell(L, q) {
  const inside = L.map((p, i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1],
      l = Math.hypot(dx, dy);
    return [p[0] - dy / l * q, p[1] + dx / l * q];
  });
  return [...L, ...inside.reverse()];
}
export const shift = (P, r, y = 0) => P.map((p) => [p[0] + r, p[1] + y]);
export const mirror = (P) => P.map((p) => [p[0], -p[1]]).reverse();

const flat = (g) => {
  const q = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(q.attributes)) if (
    !['position', 'normal', 'uv', 'color'].includes(k)
  ) q.deleteAttribute(k);
  return q;
};
export const box = (w, h, d, f = 0) => flat(
  f ? new RoundedBoxGeometry(w, h, d, 1, Math.min(f, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)
);
export const cylinder = (r0, r1, h, n = 24, opened = false) => flat(new THREE.CylinderGeometry(r1, r0, h, n, 1, opened));
export function tube(a, b, r, n = 8) {
  const A = new V(...a), B = new V(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize())
  ).translate(...A.add(B).multiplyScalar(.5).toArray());
  return flat(g);
}
export const place = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1) => new THREE.Matrix4().compose(
  new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(k, k, k)
);
// placing along a radius: at angle a, distance r, the x axis points outward
export const radial = (a, r, y = 0, inside = null) => {
  const m = new THREE.Matrix4().makeRotationY(-a).multiply(place(r, y, 0)); return inside ? m.multiply(inside) : m;
};

export class Assembly {
  constructor() { this.q = {}; }
  // color: [r, g, b] multiplier (for lights: [kind, power, seed])
  add(title, g, m = null, color = [1, 1, 1]) {
    g = flat(g); if (m) g.applyMatrix4(m); const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set(color, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    (this.q[title] ??= []).push(g);
    return this;
  }
  meshes(mat, shadow = {}) {
    const G = new THREE.Group();
    for (const title in this.q) {
      const m = new THREE.Mesh(mergeGeometries(this.q[title]), mat[title]);
      this.q[title].forEach((g) => g.dispose());
      m.castShadow = shadow[title] !== false;
      m.receiveShadow = shadow[title] !== false;
      m.name = title;
      G.add(m);
    }
    this.q = {}; return G;
  }
}
