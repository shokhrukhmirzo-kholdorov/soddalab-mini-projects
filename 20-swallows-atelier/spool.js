// Large wooden spool on the table, wound with dark thread layer by layer
import * as THREE from 'three';
import { wood } from '../shared/utils.js';
import { clothMat } from './cloth-material.js';
import { SPOOL } from './flock.js';

export function buildSpool() {
  const g = new THREE.Group(), y = wood(0xb9834a, 'y', { density: 1.1, r: .38, lacquer: .7 }), soft = (a, n = 8) => new THREE.CatmullRomCurve3(a.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false, 'centripetal').getPoints(a.length * n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), add = (a, m, n = 64) => {
      const o = new THREE.Mesh(new THREE.LatheGeometry(Array.isArray(a[0]) ? soft(a) : a, n), m);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
      return o;
    };
  add([[0, 0], [.52, 0], [.56, .03], [.565, .08], [.54, .12], [.46, .15], [.42, .20], [.38, .22], [0, .22]], y);
  add([
    [0, 1.50], [.36, 1.50], [.40, 1.52], [.44, 1.57], [.51, 1.60], [.535, 1.64], [.52, 1.69], [.47, 1.715], [.20, 1.72], [.17, 1.70],
    [.12, 1.69], [0, 1.69]
  ],
    y);
  // turns of thread: real relief
  const n = 46, a = [];
  for (let i = 0; i <= n * 6; i++) {
    const q = i / (n * 6), h = .20 + q * 1.32;
    a.push(new THREE.Vector2(.405 + .016 * Math.sin(q * Math.PI) + .0105 * Math.abs(Math.sin(q * n * Math.PI)), h));
  }
  const thread = add(a, clothMat(), 72), U = thread.geometry.attributes.uv;
  for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 2.7 + 60, U.getY(i) * 1.3);
  g.position.copy(SPOOL);
  return g;
}
