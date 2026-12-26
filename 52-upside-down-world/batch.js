// Joins pieces into one geometry per material: a whole village takes only a few draw calls
import * as THREE from 'three';
const v = new THREE.Vector3(), nm = new THREE.Matrix3(), C = new THREE.Color();
export class Batch {
  constructor() { this.q = {}; this.M = new THREE.Matrix4(); }
  // adds geo, placed by M*m, in the given color
  add(name, geo, m = null, tint = 0xffffff) {
    const s = this.q[name] ??= { p: [], n: [], u: [], c: [], i: [] }, W = m ? this.M.clone().multiply(m) : this.M, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, b = s.p.length / 3;
    nm.getNormalMatrix(W); C.set(tint);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(W); s.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); s.n.push(v.x, v.y, v.z); s.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); s.c.push(C.r, C.g, C.b); }
    if (geo.index) { const I = geo.index; for (let i = 0; i < I.count; i++) s.i.push(b + I.getX(i)); } else for (let i = 0; i < P.count; i++) s.i.push(b + i);
  }
  box(name, w, h, d, x, y, z, tint, rz = 0, ry = 0, rx = 0) { this.add(name, new THREE.BoxGeometry(w, h, d), place(x, y, z, rx, ry, rz), tint); }
  build(mats, shadow = true) {
    const G = new THREE.Group();
    for (const [name, s] of Object.entries(this.q)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3)); g.setIndex(s.i); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mats[name]); o.name = name; o.castShadow = shadow && name !== 'pane' && name !== 'lamp'; o.receiveShadow = shadow; G.add(o); }
    return G;
  }
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
export function place(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { return new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? S.setScalar(s) : S.set(...s)); }
