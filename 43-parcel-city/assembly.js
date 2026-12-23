// Geometry builder: all pieces in one buffer, color and kind in vertex attributes
import * as THREE from 'three';
import { KIND } from './glsl.js';

export const FLAT = 99;                   // the mark of a part that does not fold (aT.y)
const C = new THREE.Color(), V = new THREE.Vector3(), L = new THREE.Vector3(), N3 = new THREE.Matrix3(), M = new THREE.Matrix4();

export const place = (x = 0, y = 0, z = 0, ry = 0, size = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
  typeof size === 'number' ? new THREE.Vector3(size, size, size) : size);

export class Assembly {
  constructor() {
    this.p = []; this.n = []; this.u = []; this.c = []; this.t = []; this.b = []; this.i = [];
    this.z0 = FLAT; this.foldLine = null; this.base = new THREE.Matrix4();   // the current building: its fold line and place
  }
  // sets the fold line and the place of a building
  building(x, z, ry = 0, z0 = z) { this.foldLine = null; this.base = place(x, 0, z, ry); this.z0 = z0; return this; }
  flat() { this.foldLine = null; this.base = new THREE.Matrix4(); this.z0 = FLAT; return this; }

  // side walls fold inwards at a line in their middle (w, d: width and depth of the building, zm: its middle)
  sideFoldLine(w, d, zm = 0) { this.foldLine = { w, d, zm }; return this; }
  // a dome or a tree collapses into upright cards (zm: center, step: distance between the cards)
  card(zm, step) { this.foldLine = { zm, step }; return this; }
  shift(G, i, m, body) {
    const { w, d, zm, step } = this.foldLine;
    L.fromBufferAttribute(G.position, i); if (m) L.applyMatrix4(m);
    const z = L.z - zm;
    if (step) return [0, Math.round(z / step) * step - z];
    if (Math.abs(L.x) < w / 2 - .004 || Math.abs(z) > d / 2 || (body && Math.abs(G.normal.getX(i)) < .5)) return [0, 0];
    return [-Math.sign(L.x) * (d / 2 - Math.abs(z)), 0];
  }

  add(geo, kind, color = 0xffffff, m = null, { k = 0, uv = null, z0 = this.z0, body = false } = {}) {
    const G = geo.attributes, b = this.p.length / 3, mt = M.copy(this.base); if (m) mt.multiply(m);
    N3.getNormalMatrix(mt); C.set(color);
    const T = typeof kind === 'string' ? KIND[kind] : kind; if (T === undefined) throw new Error('Tur yo‘q: ' + kind);
    for (let i = 0; i < G.position.count; i++) {
      V.fromBufferAttribute(G.position, i).applyMatrix4(mt); this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(G.normal, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z);
      const x = G.uv ? G.uv.getX(i) : 0, y = G.uv ? G.uv.getY(i) : 0;
      if (uv) this.u.push(x * uv[0], y * uv[1]); else this.u.push(x, y);
      if (G.color) this.c.push(C.r * G.color.getX(i), C.g * G.color.getY(i), C.b * G.color.getZ(i)); else this.c.push(C.r, C.g, C.b);
      this.t.push(T, z0, k);
      this.b.push(...(this.foldLine && z0 < 50 ? this.shift(G, i, m, body) : [0, 0]));
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(b + geo.index.getX(i)); else for (let i = 0; i < G.position.count; i++) this.i.push(b + i);
    geo.dispose();
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), a = (n, d, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(d), k));
    a('position', this.p, 3); a('normal', this.n, 3); a('uv', this.u, 2); a('color', this.c, 3); a('aT', this.t, 3); a('aB', this.b, 2); g.setIndex(this.i);
    return g;
  }
  mesh({ mat, shadow }, drop = true) {
    const o = new THREE.Mesh(this.geo(), mat);
    o.castShadow = drop; o.receiveShadow = true; o.customDepthMaterial = shadow; o.frustumCulled = false;
    return o;
  }
}

// ---------- shapes (uv in world units) ----------
export function box(w, h, d, split = 1) {   // the base is at y=0; split: how many segments a side wall has
  const g = new THREE.BoxGeometry(w, h, d, 1, 1, split).translate(0, h / 2, 0), u = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < u.count; i++) { const side = Math.abs(n.getX(i)) > .5, over = Math.abs(n.getY(i)) > .5; u.setXY(i, u.getX(i) * (side ? d : w), u.getY(i) * (over ? d : h)); }
  return g;
}
export const box01 = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);   // uv 0..1 (cardboard)
export function cylinder(r1, r2, h, n = 20, unit = true) {
  const g = new THREE.CylinderGeometry(r1, r2, h, n, 1).translate(0, h / 2, 0);
  if (unit) { const u = g.attributes.uv, k = Math.PI * (r1 + r2); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * h); }
  return g;
}
export const rotary = (pt, n = 32) => new THREE.LatheGeometry(pt.map(([r, y]) => new THREE.Vector2(r, y)), n);

// a pointed arch: from the left to the top, then to the right
export function arch(w, h, upright, n = 9) {
  const c = w * .25, R = w / 2 + c, most = Math.sqrt(R * R - c * c), end = Math.asin(most / R), left = [];
  for (let i = 0; i <= n; i++) { const a = end * i / n; left.push([c - R * Math.cos(a), upright + R * Math.sin(a) / most * (h - upright)]); }
  return [[-w / 2, 0], ...left, ...left.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [w / 2, 0]];
}
const shape = (q) => new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(x, y)));
export const flatShape = (q) => new THREE.ShapeGeometry(shape(q));
export function thick(q, d, chamfer = 0) {
  return new THREE.ExtrudeGeometry(shape(q), { depth: d - chamfer * 2, bevelEnabled: chamfer > 0, bevelSize: chamfer, bevelThickness: chamfer, bevelOffset: -chamfer, bevelSegments: 2 }).translate(0, 0, chamfer);
}
// a wall with an arch cut out. The front face is at z=d
export function archedWall(W, H, d, w, h, upright) {
  const a = arch(w, h, upright);
  return thick([[-W / 2, 0], ...a, [W / 2, 0], [W / 2, H], [-W / 2, H]], d);
}
// the ring of a border around an arch
export function archTrim(w, h, upright, q, d) {
  const i = arch(w, h, upright), t = arch(w + q * 2, h + q * 1.5, upright);
  return thick([...t, ...i.reverse()], d);
}
// a polygonal prism: the upper face has one kind, the sides another
export function prism(Y, pt, y0, y1, over, side, colorU, colorY, story = 0) {
  const s = shape(pt.map(([x, z]) => [x, -z])), g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y1, 0);
  Y.add(g, over, colorU);
  const p = [], n = [], u = [], ix = []; let l = 0;
  for (let i = 0; i < pt.length; i++) {
    const a = pt[i], b = pt[(i + 1) % pt.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1e-5) continue;
    const k = p.length / 3, v1 = story || y1 - y0;
    p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
    for (let j = 0; j < 4; j++) n.push(-dz / L, 0, dx / L);
    u.push(l, 0, l + L, 0, l + L, v1, l, v1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); l += L;
  }
  const y = new THREE.BufferGeometry();
  y.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); y.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); y.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); y.setIndex(ix);
  Y.add(y, side, colorY);
}
// a ribbon along a curve (road)
export function ribbon(pt, breadth, y, Yf = null) {
  const p = [], n = [], u = [], ix = []; let l = 0;
  pt.forEach((a, i) => {
    const o = pt[Math.max(0, i - 1)], k = pt[Math.min(pt.length - 1, i + 1)], dx = k.x - o.x, dz = k.z - o.z, L = Math.hypot(dx, dz) || 1;
    if (i) l += Math.hypot(a.x - o.x, a.z - o.z);
    for (const s of [-1, 1]) { const x = a.x - dz / L * s * breadth / 2, z = a.z + dx / L * s * breadth / 2; p.push(x, y + (Yf ? Yf(a.x) : 0), z); n.push(0, 1, 0); u.push(s * breadth / 2, l); }
    if (i) { const b = i * 2; ix.push(b - 2, b - 1, b, b, b - 1, b + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  return g;
}
