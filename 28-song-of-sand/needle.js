// Tonearm: brass support, bent tube, cartridge. The needle tip always lands in the groove of the current second
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { brass, rotary } from './record.js';
import { SLAB } from './scenery.js';
import { lerp, ease } from '../shared/utils.js';

const P = new THREE.Vector3(3.95, 0, -1.55), L = 4.35, Y = .74;      // pivot, arm length, pivot height
const V2 = (q) => q.map(([x, y]) => new THREE.Vector2(x, y));
export function needleAngle(r) {      // angle of the needle tip around the spindle (radians)
  const D = Math.hypot(P.x, P.z); return Math.atan2(P.z, P.x) + Math.acos((D * D + r * r - L * L) / (2 * D * r));
}
export function buildNeedle(Q) {
  const G = new THREE.Group(), n = Q.low ? 32 : 56, j1 = brass(0xcfac6c, .28, .7), j2 = brass(0xa58350, .36, .95), j3 = brass(0xdcbd7e, .23, .4), black = brass(0x2a1d16, .5, .6);
  const add = (parent, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  // support: stepped brass, mounted on the slab
  const support = new THREE.Group(); support.position.set(P.x, SLAB, P.z); G.add(support);
  add(support, rotary([[0, .30], [.30, .30], [.34, .285], [.36, .25], [.36, .19], [.40, .18], [.54, .175], [.585, .155], [.60, .12], [.60, .04], [.615, .02], [.615, -.05]], n), j1);
  add(support, rotary([[0, 1.0], [.16, 1.0], [.18, .985], [.18, .82], [.215, .80], [.215, .66], [.19, .645], [.19, .40], [.235, .385], [.25, .36], [.25, .27]], n), j2);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .4; add(support, new THREE.CylinderGeometry(.034, .034, .03, 14), j3, Math.cos(a) * .475, .185, Math.sin(a) * .475); }
  const screw = add(support, new THREE.CylinderGeometry(.07, .07, .34, 20), j3, -.24, .52, .12); screw.rotation.set(0, .5, Math.PI / 2); const vb = add(support, new THREE.CylinderGeometry(.115, .115, .09, 22), j1, -.43, .52, .02); vb.rotation.set(0, .5, Math.PI / 2);
  // the turning part
  const ay = new THREE.Group(), ko = new THREE.Group(); ay.position.set(P.x, Y, P.z); G.add(ay); ay.add(ko);
  const head = add(ko, new THREE.CylinderGeometry(.215, .215, .42, n), j1); head.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const q = add(ko, new THREE.CylinderGeometry(.15, .17, .05, n), j3, 0, 0, s * .232); q.rotation.x = s * Math.PI / 2; const w = add(ko, new THREE.SphereGeometry(.052, 16, 10), j2, 0, 0, s * .256); w.scale.z = .5; }
  const cargo = add(ko, rotary([[0, .49], [.19, .49], [.262, .46], [.285, .42], [.285, .25], [.27, .235], [.27, .215], [.285, .20], [.285, .07], [.262, .03], [.20, 0], [0, 0]], n), j1, -.36, 0, 0); cargo.rotation.z = Math.PI / 2;
  const path = new THREE.CatmullRomCurve3([[-.42, 0, 0], [0, 0, 0], [.9, .015, -.005], [2.0, 0, -.05], [2.75, -.07, -.17], [3.15, -.18, -.235], [3.42, -.285, -.225]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  add(ko, new THREE.TubeGeometry(path, Q.low ? 50 : 90, .083, Q.low ? 14 : 22), j3);
  for (const [u, r, w] of [[.115, .125, .16], [.60, .102, .07]]) { const p = path.getPointAt(u), o = add(ko, new THREE.CylinderGeometry(r, r, w, n), j1, p.x, p.y, p.z); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), path.getTangentAt(u)); }
  // cartridge: its tip is at (L, -Y, 0)
  const h = new THREE.Group(); h.position.set(L, -Y, 0); h.rotation.y = -.235; ko.add(h);
  const shape = new THREE.Shape(V2([[-.60, -.10], [-.56, -.155], [.12, -.205], [.20, -.19], [.235, -.12], [.235, .12], [.20, .19], [.12, .205], [-.56, .155], [-.60, .10]]));
  const plate = new THREE.ExtrudeGeometry(shape, { depth: .085, bevelEnabled: true, bevelSize: .016, bevelThickness: .016, bevelSegments: 3, curveSegments: 4 }); plate.rotateX(-Math.PI / 2); add(h, plate, j1, 0, .385, 0);
  add(h, new RoundedBoxGeometry(.56, .055, .27, 3, .016), black, -.06, .358, 0); add(h, new RoundedBoxGeometry(.46, .20, .31, 4, .022), j3, .005, .245, 0); add(h, new RoundedBoxGeometry(.40, .05, .27, 3, .014), black, -.01, .13, 0);
  const turn = [[0, .046], [.028, .044], [.043, .032], [.046, 0]];
  for (const [x, z] of [[-.02, -.10], [-.02, .10], [-.33, 0]]) { const s = add(h, rotary(turn, 20), j3, x, .484, z); add(s, new THREE.BoxGeometry(.066, .012, .013), black, 0, .043, 0).rotation.y = x * 9 + z * 6; }
  const neck = add(h, new THREE.CylinderGeometry(.118, .135, .24, n), j1, -.70, .43, 0); neck.rotation.z = Math.PI / 2 - .10; add(h, new THREE.CylinderGeometry(.146, .146, .06, n), j3, -.79, .438, 0).rotation.z = Math.PI / 2 - .10;
  const handle = new THREE.CatmullRomCurve3([[-.1, .42, .19], [-.08, .43, .34], [-.03, .46, .47], [.03, .50, .54]].map((p) => new THREE.Vector3(...p))); add(h, new THREE.TubeGeometry(handle, 16, .021, 10), j3);
  // needle holder: three cut prongs, the middle one has a diamond tip
  const prong = (x, b, r) => { const g = new THREE.CylinderGeometry(r, r * .18, b, 6); g.translate(0, b / 2, 0); return add(h, g, j3, x, 0, 0); }; prong(0, .13, .042).position.y = .004; prong(-.105, .075, .038).position.y = .045; prong(.105, .075, .038).position.y = .045;
  const tipOf = new THREE.Vector3();
  return Object.assign(G, { tipOf,
    update(r, fall, edge) {          // r: groove radius; down 0..1: lowered; away 0..1: at rest beside the record
      const rr = lerp(r, 3.62, edge), a = needleAngle(rr), nx = Math.cos(a) * rr, nz = Math.sin(a) * rr; ay.rotation.y = -Math.atan2(nz - P.z, nx - P.x); ko.rotation.z = (1 - ease(0, 1, fall)) * .105; tipOf.set(nx, .004, nz); return tipOf;
    } });
}
