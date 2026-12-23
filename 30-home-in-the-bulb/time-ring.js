// Time ring: a golden 24-hour ring around the bulb, the pointer stands still in front
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { KIND, V3, place, box, pipe, lathe, Batch } from './geometry.js';
import { LAMP } from './bulb.js';

const R = .262, G = Math.PI * 2;
export function buildRing(mat) {
  const g = new THREE.Group(), bent = new THREE.Group(), T = new Batch(8), K = new Batch(9); g.add(bent); g.position.copy(LAMP.m);
  T.add(pipe(Array.from({ length: 60 }, (_, i) => V3(Math.sin(i / 60 * G) * R, 0, Math.cos(i / 60 * G) * R)), .0056, 200, 12, true), { kind: KIND.gilt, color: 0xd9963c });
  for (let i = 0; i < 96; i++) { const a = i / 96 * G, s = i % 4 === 0, l = s ? (i % 24 === 0 ? .042 : .03) : i % 2 ? .008 : .014; T.add(box(s ? .0032 : .0018, .0018, l, .0007), { kind: KIND.gilt, color: s ? 0xffc873 : 0xc98a3c, m: new THREE.Matrix4().multiplyMatrices(place(0, 0, 0, 0, a), place(0, 0, R - .008 - l / 2)) }); }
  const ring = T.mesh(mat, { shadow: false, accepted: false }); bent.add(ring);
  K.add(new THREE.SphereGeometry(.015, 28, 14), { kind: KIND.gilt, color: 0xffb95c, m: place(0, 0, R, 0, 0, 0, V3(1.5, .55, 1)) }); K.add(lathe([[0, .0105], [.0055, .01], [.006, .0075], [0, .007]], 20), { kind: KIND.gilt, color: 0xfff0cc, m: place(0, 0, R) });
  const view = K.mesh(mat, { shadow: false, accepted: false }); bent.add(view); const _o = V3(), flat = new THREE.Plane(), _n = V3();
  return {
    group: g, bent, R,
    // k: 0..1 opening; hour: 0..24; upright: portrait phone; yaw: camera direction
    update(k, clock, upright, yaw) {
      g.visible = k > .002; const s = ease(0, 1, k); g.position.set(LAMP.m.x, LAMP.m.y - .15 * (1 - ease(0, .75, k)), LAMP.m.z); g.scale.setScalar(lerp(.3, upright ? .84 : 1, s)); g.rotation.y = yaw + (1 - s) * 2.2;
      bent.rotation.set(lerp(.05, upright ? .5 : .52, s), 0, lerp(0, upright ? .74 : .42, s)); ring.rotation.y = -clock / 24 * G;
    },
    point: (o) => view.localToWorld(o.set(0, .012, R)),    // place of the pointer in the world
    // place of numeral i (2-hour steps) on the ring and a point just after it; returns the angle from the pointer
    numeral(i, clock, o, later) { const a = (i * 2 - clock) / 24 * G; bent.localToWorld(o.set(Math.sin(a) * R, 0, Math.cos(a) * R)); bent.localToWorld(later.set(Math.sin(a + .04) * R, 0, Math.cos(a + .04) * R)); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); },
    // where a ray meets the plane of the ring: angle and distance from the centre
    cut(ray) { bent.updateWorldMatrix(true, false); _n.set(0, 1, 0).transformDirection(bent.matrixWorld); flat.setFromNormalAndCoplanarPoint(_n, _o.setFromMatrixPosition(bent.matrixWorld)); if (!ray.intersectPlane(flat, _o)) return null; bent.worldToLocal(_o); return { a: Math.atan2(_o.x, _o.z), r: Math.hypot(_o.x, _o.z) }; },
  };
}
