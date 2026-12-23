// Hall: 48 armchairs for sale (from the same state as the plan), closed side sectors, steps, asteroids
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { base, seed } from './materials.js';
import { armchairGeo, bandGeo, merged, STEP, PIVOT } from './armchair.js';
import { ROW, TOTAL_SEAT } from './data.js';
import { SEATS, SIDE, Z0, R0, RQ, LIFT } from './seats.js';

const head = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

function tierGeo(q, a0, a1, h, n) {                      // piece of an arc: top face and front and side edges
  const r = R0 + q * RQ, r0 = r - .62, r1 = r + .60, s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: n }); g.rotateX(-Math.PI / 2).rotateY(Math.PI / 2 + Math.PI); return g;
}
export function buildHall(scene, Q) {
  const N = SEATS.length, G = new THREE.Group(), r = seed(82); scene.add(G);
  const mBax = base('velvet', 0x7a0614, { r: .82 }), mGold = base('gold', 0xd99a3a, { r: .27, metal: 1 }), mLacquer = base('lacquer', 0x1a0d08, { r: .32, metal: .25 }), mDrop = base('lacquer', 0xb9ab92, { r: .7 });
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(o); return o; };
  // two sets: the 48 armchairs for sale in full detail, the side sectors that are never seen up close with light geometry
  const sets = [[TOTAL_SEAT, armchairGeo(Q)], [N - TOTAL_SEAT, armchairGeo(Q, Q.low ? .45 : .5)]].map(([quantity, geo]) => {
    const condition = new THREE.InstancedBufferAttribute(new Float32Array(quantity * 3), 3); condition.setUsage(THREE.DynamicDrawUsage); for (const g of Object.values(geo)) g.setAttribute('aCase', condition);
    const backrest = [inst(geo.recline, mBax, quantity), inst(geo.reclineO, mGold, quantity)], body = [inst(geo.or, mBax, quantity), inst(geo.lacquer, mLacquer, quantity), inst(geo.goldParts, mGold, quantity)]; return { case: condition, backrest, body, all: [...backrest, ...body], n: 0 };
  }), MAT = SEATS.map(() => new THREE.Matrix4());
  const tg = bandGeo(); tg.setAttribute('aCase', new THREE.InstancedBufferAttribute(new Float32Array(TOTAL_SEAT * 3), 3)); const band = inst(tg, mDrop, TOTAL_SEAT);
  // steps and the gold edge
  const floor = [], trims = [], n = Q.low ? 10 : 20;
  for (let q = 0; q < ROW.length; q++) {
    const R = R0 + q * RQ, m = 4.06 * STEP / R, a0 = (3.62 - .5 * STEP) / R, a1 = (3.62 + (SIDE[q] - .5) * STEP) / R;
    for (const [a, b] of [[-m, m], [a0, a1], [-a1, -a0], [m + .02, a0 - .02], [-a0 + .02, -m - .02]]) {
      const path = b - a < .18 && Math.abs(a) > .1, g = tierGeo(q, a, b, path ? .07 : .11, path ? 3 : n); g.translate(0, q * LIFT - (path ? .22 : .135), Z0); floor.push(g);
      const p = []; for (let i = 0; i <= 12; i++) { const u = a + (b - a) * i / 12; p.push(new THREE.Vector3(Math.sin(u) * (R - .635), q * LIFT - (path ? .19 : .07), Z0 + Math.cos(u) * (R - .635))); } trims.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), path ? 4 : 16, path ? .012 : .008, 4));
    }
  }
  // round stage in front of the rows: three steps down towards the screen, with a gold trim
  const carpet = [], ring = Q.low ? 48 : 96, ROUNDS = [[5.22, -.30], [4.05, -.56], [2.85, -.82]];
  ROUNDS.forEach(([R, y], k) => { const inside = ROUNDS[k + 1]?.[0] ?? .001; carpet.push(new THREE.LatheGeometry([[R, y - .22], [R, y], [inside, y], [inside, y - .30]].map(([a, b]) => new THREE.Vector2(a, b)), ring).translate(0, 0, Z0)); trims.push(new THREE.TorusGeometry(R - .01, .016, 4, ring).rotateX(Math.PI / 2).translate(0, y + .004, Z0)); });
  const floorGeo = merged(floor), trimsGeo = merged(trims), carpetGeo = merged(carpet); for (const g of [floorGeo, trimsGeo, carpetGeo]) g.setAttribute('aCase', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  const footM = base('lacquer', 0x1c1310, { r: .42, metal: .2 }), floor3 = new THREE.Mesh(floorGeo, footM), trimsM = base('gold', 0xffb45a, { r: .3, metal: 1, ray: 0x9a4a10 }), trims3 = new THREE.Mesh(trimsGeo, trimsM); floor3.receiveShadow = true; floor3.castShadow = true; const rug3 = new THREE.Mesh(carpetGeo, base('velvet', 0x4a0a12, { r: .9 })); rug3.receiveShadow = true; floor3.add(rug3); G.add(floor3, trims3);

  const M = new THREE.Matrix4(), MB = new THREE.Matrix4(), Mo = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), sc = new THREE.Vector3(), all = SEATS.map((_, i) => i), liven = SEATS.map((j) => ({ t: 4.1 + j.q * .30 + r() * .45 + Math.abs(j.a) * .7, b: r() * 6.28 }));
  const look = new THREE.Vector3(), inFront = (j, c) => { c.getWorldDirection(look); return (j.x - c.position.x) * look.x + (j.y - c.position.y) * look.y + (j.z - c.position.z) * look.z > -1.6; };   // rows behind the viewer's eye are not drawn
  // flight: Map(seat number -> {position, rotation, recline, amount})
  function update(v, H, flight, gone, cam) {
    const view = v > 3.9 && v < 37 && !gone, floorK = ease(3.9, 5.2, v); floor3.visible = trims3.visible = view; floor3.position.y = trims3.position.y = -(1 - floorK) * 3.5; floor3.scale.setScalar(.6 + .4 * floorK); trims3.scale.copy(floor3.scale);
    const list = gone ? [...(flight?.keys() ?? [])] : v > 21.2 && v < 26 ? all.filter((i) => flight?.has(i) || inFront(SEATS[i], cam)) : view || flight?.size ? all : []; for (const b of sets) b.n = 0;   // on the planet only the armchairs that flew are drawn
    for (let n = 0; n < list.length; n++) {
      const i = list[n], b = sets[i < TOTAL_SEAT ? 0 : 1], m = b.n++, j = SEATS[i], y = liven[i], u = flight?.get(i); let recline = 0, k = 1;
      if (u) { p.copy(u.p); q4.copy(u.q); recline = u.lie; sc.setScalar(1); }
      else if (!view) { p.set(0, -50, 0); sc.setScalar(.0001); q4.identity(); k = 0; }
      else { k = ease(y.t, y.t + 1.1, v); p.set(j.x, j.y - (1 - k) * 2.6, j.z); e.set((1 - k) * .9 * Math.sin(y.b), j.a + (1 - k) * 1.6 * Math.cos(y.b), 0); q4.setFromEuler(e); sc.setScalar(Math.max(.0001, ease(0, .7, k))); }
      M.compose(p, q4, sc); MAT[i].copy(M); for (const o of b.body) o.setMatrixAt(m, M);
      Mo.makeRotationX(recline).setPosition(0, PIVOT.y, PIVOT.z); MB.multiplyMatrices(M, Mo); for (const o of b.backrest) o.setMatrixAt(m, MB);
      const taken = i < TOTAL_SEAT ? H.taken[i] : 0; b.case.setXYZ(m, i < TOTAL_SEAT ? H.gold[i] * (u ? u.ray : 1) : 0, i < TOTAL_SEAT ? taken * .55 : .85, 0);
      if (i < TOTAL_SEAT && !gone) { const e1 = Math.max(.0001, taken); Mo.makeScale(e1, e1, 1); MB.multiply(Mo); band.setMatrixAt(i, MB); }
    }
    for (const b of sets) { b.case.needsUpdate = true; for (const o of b.all) { o.count = b.n; o.visible = b.n > 0; o.instanceMatrix.needsUpdate = true; } }
    band.instanceMatrix.needsUpdate = true; band.visible = view;
  }
  // 3D press: does the ray hit the box of an armchair
  const reversed = new THREE.Matrix4(), light = new THREE.Ray(), box = new THREE.Box3(new THREE.Vector3(-.32, .02, -.34), new THREE.Vector3(.32, 1.12, .32));
  function top(ray) { let most = 1e9, t = -1; for (let i = 0; i < N; i++) { M.copy(MAT[i]); reversed.copy(M).invert(); light.copy(ray).applyMatrix4(reversed); if (light.intersectBox(box, head)) { const d = head.applyMatrix4(M).distanceTo(ray.origin); if (d < most) { most = d; t = i; } } }
    if (t < 0) { most = .5; for (let i = 0; i < TOTAL_SEAT; i++) { const j = SEATS[i], d = ray.distanceToPoint(head.set(j.x, j.y + .8, j.z)); if (d < most) { most = d; t = i; } } }   // a finger landed between armchairs: the nearest one
    return t; }
  return { G, update, top };
}
export function homeMatrix(i, p, q) { const j = SEATS[i]; p.set(j.x, j.y, j.z); return q.setFromAxisAngle(Y, j.a); }
