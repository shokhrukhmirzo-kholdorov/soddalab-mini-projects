// Curved parts: the wall with the round window, a brass ring, a soft sofa, a round table, a bowl, lamps
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WINDOW as D, FLOOR } from './plan.js';

export function addRoom(Y) {
  // wall: the cut circle is clipped by the floor
  const sh = new THREE.Shape([[-4.1, FLOOR], [2.5, FLOOR], [2.5, 7.1], [-4.1, 7.1]].map((p) => new THREE.Vector2(...p))), t = new THREE.Path(), a0 = Math.asin((FLOOR + .01 - D.y) / D.r);
  t.absarc(D.x, D.y, D.r, a0, Math.PI - a0, false); t.closePath(); sh.holes.push(t);
  Y.add(new THREE.ExtrudeGeometry(sh, { depth: D.z1 - D.z0, bevelEnabled: false, curveSegments: 72 }).translate(0, 0, D.z0), { o: [-.8, FLOOR, -5.25], t: .22 });
  const hq = [[-.03, -.09], [.2, -.09], [.24, -.05], [.24, .65], [.2, .69], [-.03, .69], [-.03, -.09]].map(([r, y]) => new THREE.Vector2(D.r + r, y));
  Y.add(new THREE.LatheGeometry(hq, 128, 0, Math.PI * 2).rotateX(Math.PI / 2).translate(D.x, D.y, D.z0 - .05), { o: [D.x, FLOOR, -5.2], t: .46, kind: 1 });
  // sofa
  const soft = (w, h, d, r, x, y, z, kind = 2, b = 0, k = .6) => { const g = new RoundedBoxGeometry(w, h, d, 4, r); if (b) g.rotateZ(b); Y.add(g.translate(x, y, z), { o: [x, FLOOR, z], t: k, kind }); };
  soft(1.15, .34, 3.5, .06, 1.72, FLOOR + .28, -1.55, 2); soft(1.05, .1, 3.4, .03, 1.72, FLOOR + .06, -1.55, 1);
  for (let i = 0; i < 3; i++) { soft(.98, .3, 1.1, .11, 1.62, FLOOR + .58, -2.68 + i * 1.13, 2, 0, .64); soft(.3, .74, 1.08, .12, 2.12, FLOOR + .92, -2.68 + i * 1.13, 2, -.14, .66); }
  soft(1.12, .62, .26, .1, 1.72, FLOOR + .52, -3.4, 2, 0, .66); soft(1.12, .62, .26, .1, 1.72, FLOOR + .52, .3, 2, 0, .66);
  soft(.2, .5, .52, .1, 1.82, FLOOR + .98, -2.9, 0, -.38, .7); soft(.2, .46, .48, .1, 1.84, FLOOR + .96, -.35, 0, -.4, .7);
  // round stone table and a brass bowl
  const lat = (p, x, y, z, o) => Y.add(new THREE.LatheGeometry(p.map((a) => new THREE.Vector2(...a)), 72).translate(x, y, z), { o: [x, FLOOR, z], ...o });
  lat([[0, 0], [.86, 0], [.86, .05], [.93, .07], [.95, .1], [.95, .42], [.92, .46], [0, .46]], .28, FLOOR + .03, -2.2, { t: .62 }); lat([[.87, 0], [.9, 0], [.9, .06], [.87, .06]], .28, FLOOR + .03, -2.2, { t: .62, kind: 1 });
  lat([[0, 0], [.1, 0], [.2, .04], [.29, .13], [.33, .24], [.315, .245], [.27, .14], [.17, .055], [0, .04]], .34, FLOOR + .49, -2.25, { t: .7, kind: 1 });
  // hanging lamps and the floor lamp on the second floor
  for (const [x, y, z] of [[-6.8, 2.9, -.1], [-6.1, 2.9, -.1]]) { Y.add(new THREE.SphereGeometry(.14, 16, 12).translate(x, y, z), { o: [x, 3.7, z], t: .7, kind: 6 }); Y.add(new THREE.CylinderGeometry(.012, .012, .8, 6).translate(x, y + .5, z), { o: [x, 3.7, z], t: .68, kind: 1 }); }
  Y.add(new THREE.CylinderGeometry(.22, .3, .48, 24).translate(4.85, 5.95, -2.15), { o: [4.85, 5.5, -2.15], t: .72, kind: 6 });
  for (let i = 0; i < 3; i++) Y.add(new THREE.CylinderGeometry(.035, .035, .1, 14).translate(-2 + i * 1.6, 6.95, -.4), { o: [-2 + i * 1.6, 6.98, -.4], t: .7, kind: 6 });
}
