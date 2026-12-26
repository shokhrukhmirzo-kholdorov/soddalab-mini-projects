// Collects many small parts into one mesh, each part with its own color
import * as THREE from 'three';
import { merge } from './box.js';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export class Builder {
  constructor() { this.g = []; this.parent = new THREE.Matrix4(); }
  place(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.parent.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.setScalar(s)); return this; }
  // geometry, color, place [x,y,z], scale [x,y,z], turn [x,y,z]
  add(g, tint, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
    const o = new THREE.BufferGeometry(), n = g.attributes.position.count; for (const k of ['position', 'normal', 'uv']) o.setAttribute(k, g.attributes[k].clone()); if (g.index) o.setIndex(g.index);
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...s)).premultiply(this.parent); o.applyMatrix4(_m); _c.set(tint); const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([_c.r, _c.g, _c.b], i * 3); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.g.push(o); return this;
  }
  build(mat, shadow = true) { const m = new THREE.Mesh(merge(this.g), mat); m.castShadow = m.receiveShadow = shadow; this.g = []; return m; }
}
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 14, 10), tube: new THREE.CylinderGeometry(1, 1, 1, 18), cone: new THREE.CylinderGeometry(.62, 1, 1, 16), spire: new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4),
  roof: (() => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(0, 1); s.lineTo(.5, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; })(),
};
