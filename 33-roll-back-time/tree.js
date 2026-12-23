// A tree in a pot: several stems and a wide crown. Every leaf is separate and folded along its middle vein
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { rotary, curveProfile, tube, place } from './geo.js';
import { GROUP as G, PLACE as J, ROOM } from './size.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), COLOR = [0x46602a, 0x546f30, 0x37511f, 0x6b823f, 0x2c431b].map((c) => new THREE.Color(c));
function leafGeo() {
  const P = [[0, 0, 0], [-.2, .28, .055], [-.22, .56, .06], [0, 1, -.06], [.22, .56, .06], [.2, .28, .055], [0, .42, 0]], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(([x, y]) => [x * 2.2, y]), 2));
  g.setIndex([0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 0]); g.computeVertexNormals(); return g;
}
const LEAF = leafGeo(), Mm = new THREE.Matrix4(), Q = new THREE.Quaternion(), Ez = V(0, 0, 1), X = V(), Y2 = V(), Z = V();
function leaf(Y, group, o, side, uz, r) {
  Y2.copy(side).normalize(); X.crossVectors(Y2, Ez.set(r() * .8 - .4, 1, r() * .8 - .4)).normalize(); Z.crossVectors(X, Y2); Mm.makeBasis(X, Y2, Z); Q.setFromRotationMatrix(Mm);
  Y.add(LEAF, { kind: 11, group, color: COLOR[Math.floor(r() * 5)].getHex(), ex: r(), m: new THREE.Matrix4().compose(o, Q, V(uz * 1.05, uz, uz)) });
}

export function addTree(Y, Qs) {
  const { x, z, r: R } = J.tree, g = G.tree, r = mulberry32(7911), H = .58;
  Y.add(rotary(curveProfile([[0, .004], [R * .66, .004], [R * .9, .10], [R, .30], [R * .97, .46], [R * .86, H - .02], [R * .84, H], [R * .77, H], [R * .75, H - .05]], 40), 64), { kind: 9, group: g, color: 0xa3937f, ex: 1, m: place(x, 0, z) });
  Y.add(new THREE.CircleGeometry(R * .77, 32), { kind: 13, group: g, color: 0x3a2a1c, m: place(x, H - .05, z, -Math.PI / 2) });
  const detail = [], branch = (a, side, uz, r0, d) => {
    const n = 4, P = [a.clone()], q = a.clone(), t = side.clone().normalize();
    for (let i = 1; i <= n; i++) { t.add(V((r() - .5) * .34, .07 + (r() - .5) * .22, (r() - .5) * .34)).normalize(); q.addScaledVector(t, uz / n); q.x = Math.min(q.x, ROOM.W - .32); q.z = Math.max(q.z, ROOM.ZB + .55); P.push(q.clone()); }
    Y.add(tube(P, r0, r0 * .58, d > 1 ? 4 : 7), { kind: 13, group: g, color: 0x5e4c3a });
    if (d >= 3) { detail.push([P[2], t.clone()], [P[3], t.clone()], [P[4], t.clone()]); return; } if (d === 2) detail.push([P[4], t.clone()], [P[3], t.clone()]);
    const m = d === 0 ? 3 : 3; for (let i = 0; i < m; i++) { const b = i / m * 6.283 + r() * 2, y = t.clone().multiplyScalar(d === 0 ? 1. : .6).add(V(Math.cos(b) * .78, .12 + r() * .3, Math.sin(b) * .62)); branch(P[i === 0 ? n : n - 1 - (i % 2)], y, uz * (.56 + r() * .2), r0 * .56, d + 1); }
  };
  for (let i = 0; i < 5; i++) { const b = i / 5 * 6.283 + .5; branch(V(x + Math.cos(b) * .09, H - .06, z + Math.sin(b) * .09), V(Math.cos(b) * .30 - .05, 1, Math.sin(b) * .24), .92 + r() * .2, .026, 0); }
  const k = Qs.low ? 7 : 12;
  for (const [o, t] of detail) for (let i = 0; i < k; i++) {
    const b = r() * 6.283, side = V(Math.cos(b), -.12 + r() * .55, Math.sin(b)).addScaledVector(t, .5), u = V(o.x + (r() - .5) * .22, o.y + (r() - .5) * .13, o.z + (r() - .5) * .22); u.x = Math.min(u.x, ROOM.W - .36); leaf(Y, g, u, side, .075 + r() * .05, r);
  }
}
// thin twigs in the vase
export function addTwig(Y, group, x, y, z) {
  const r = mulberry32(55);
  for (let i = 0; i < 9; i++) { const b = i / 9 * 6.283 + r(), a = V(x, y, z), l = .24 + r() * .16, P = [a, V(x + Math.cos(b) * .05, y + l * .5, z + Math.sin(b) * .05), V(x + Math.cos(b) * (.12 + r() * .16), y + l, z + Math.sin(b) * .14)]; Y.add(tube(P, .0035, .0018, 4), { kind: 13, group, color: 0x6f7a45 });
    const c = new THREE.CatmullRomCurve3(P); for (let j = 0; j < 9; j++) { const f = .35 + j / 9 * .65, o = c.getPoint(f), t = c.getTangent(f), e = r() * 6.283; leaf(Y, group, o, t.multiplyScalar(.7).add(V(Math.cos(e), .3, Math.sin(e))), .045 + r() * .03, r); } }
}
