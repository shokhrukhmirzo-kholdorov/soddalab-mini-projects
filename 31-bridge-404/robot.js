// Robot: two-joint arms and legs, and the body. The whole state comes from the numbers given to put()
import * as THREE from 'three';
import { lerp } from '../shared/utils.js';
import { uber } from './materials.js';
import { MANUAL, buildHead, buildBody, shoulderGeo, wristGeo, palmGeo, fingerGeo, thumbGeo, countGeo, shinGeo, soleGeo } from './robotparts.js';

const V = THREE.Vector3,
  PI = Math.PI;
const FOOT = [0.185, 0.185],
  SHOULDER = new V(0.285, 0.8, 0),
  COUNT = new V(0.135, 0.43, 0);

const Y0 = new V(0, -1, 0),
  a1 = new V(),
  a2 = new V(),
  a3 = new V(),
  a4 = new V(),
  qa = new THREE.Quaternion(),
  mm = new THREE.Matrix4();
// points a bone in a direction: the -y axis along d, the z axis towards `front`
function bone(o, p, d, old) {
  a3.copy(d).negate().normalize();
  a4.copy(old).addScaledVector(a3, -old.dot(a3));
  if (a4.lengthSq() < 1e-6) a4.set(0, 0, 1).addScaledVector(a3, -a3.z);
  a4.normalize();
  a2.crossVectors(a3, a4);
  mm.makeBasis(a2, a3, a4);
  o.quaternion.setFromRotationMatrix(mm);
  o.position.copy(p);
}
function two(S, N, L1, L2, pole, elbow) {
  // place of the elbow; a target that is too far is pulled in to the length of the arm
  a1.subVectors(N, S);
  let d = a1.length();
  const m = (L1 + L2) * 0.995;
  if (d > m) {
    N.copy(S).addScaledVector(a1, m / d);
    d = m;
  }
  d = Math.max(d, Math.abs(L1 - L2) + 0.02);
  a1.normalize();
  const k = (L1 * L1 - L2 * L2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, L1 * L1 - k * k));
  a2.copy(pole).addScaledVector(a1, -pole.dot(a1)).normalize();
  return elbow.copy(S).addScaledVector(a1, k).addScaledVector(a2, h);
}

export function buildRobot(scene) {
  const M = uber(),
    G = new THREE.Group(),
    body = buildBody(M),
    head = buildHead(M);
  G.add(body, head.g);
  scene.add(G);
  const manual = [1, -1].map((s) => {
    const e = shoulderGeo(s).mesh(M),
      b = wristGeo().mesh(M),
      k = new THREE.Group(),
      b1 = fingerGeo(false).mesh(M),
      b2 = fingerGeo(true).mesh(M),
      bm = thumbGeo().mesh(M);
    k.add(palmGeo().mesh(M), b1, bm);
    b1.add(b2);
    b1.position.set(0, -0.088, 0.004);
    b2.position.set(0, -0.04, 0);
    bm.position.set(-s * 0.05, -0.028, 0.012);
    G.add(e, b, k);
    return { s, e, b, k, b1, b2, bm, S: new V(), T: new V(), J: new V(), N: new V() };
  });
  const foot = [1, -1].map((s) => {
    const e = countGeo().mesh(M),
      b = shinGeo().mesh(M),
      k = soleGeo().mesh(M);
    G.add(e, b, k);
    return { s, e, b, k, S: new V(), N: new V(), J: new V() };
  });
  const TM = new THREE.Matrix4(),
    v = new V(),
    pole = new V(),
    old = new V(),
    d = new V();
  return {
    G,
    head: head.g,
    u: M.userData.u,
    face: head.face,
    // the pose: place, yaw, crouch, bend, lean, twist, head angles, two hands, two feet and the eyes
    put(h) {
      G.position.set(h.x, h.y, h.z);
      G.rotation.set(0, h.yaw, 0);
      G.updateMatrix();
      body.position.set(h.sx || 0, 0.635 - h.crouch, h.sz || 0);
      body.rotation.set(h.bend, h.turn, h.flank, 'YXZ');
      body.updateMatrix();
      TM.copy(body.matrix);
      v.set(0, 0.3, 0.01).applyMatrix4(TM);
      head.g.position.copy(v);
      head.g.rotation.set(h.bp, h.by, h.br, 'YXZ');
      head.g.position.y += 0.335 * Math.cos(h.bp) * Math.cos(h.br);
      head.g.position.x -= 0.335 * Math.sin(h.br);
      head.g.position.z += 0.24 * Math.sin(h.bp);
      manual.forEach((q, i) => {
        const n = h.manual[i],
          s = q.s;
        q.S.set(SHOULDER.x * s, SHOULDER.y - 0.635, 0).applyMatrix4(TM);
        q.N.set(n.x, n.y, n.z);
        pole.set(s * 0.75, -0.7, -0.55);
        if (n.pole) pole.set(...n.pole);
        two(q.S, q.N, ...MANUAL, pole, q.J);
        old.set(-s * 0.5, 0, 1);
        d.subVectors(q.J, q.S);
        bone(q.e, q.S, d, old);
        d.subVectors(q.N, q.J);
        bone(q.b, q.J, d, old);
        // palm: continues the wrist and turns with it; its inside (z+) faces the object it holds
        old.set(-s * Math.cos(n.turn || 0), Math.sin(n.turn || 0) * 0.9, 0.35);
        if (n.inside) old.set(...n.inside);
        bone(q.k, q.N, n.flank ? d.set(...n.flank) : d, old);
        q.b1.rotation.x = -n.squeeze * 1.35;
        q.b2.rotation.x = -n.squeeze * 1.45;
        q.bm.rotation.set(-n.squeeze * 0.9, 0, s * lerp(-0.75, 0.1, n.squeeze));
      });
      foot.forEach((q, i) => {
        const n = h.foot[i];
        q.S.set(COUNT.x * q.s, COUNT.y - 0.635, 0).applyMatrix4(TM);
        q.N.set(n.x, n.y + 0.075, n.z);
        d.copy(q.N);
        two(q.S, q.N, ...FOOT, pole.set(q.s * 0.18, 0, 1), q.J);
        old.set(0, 0, 1);
        d.subVectors(q.J, q.S);
        bone(q.e, q.S, d, old);
        d.subVectors(q.N, q.J);
        bone(q.b, q.J, d, old);
        q.k.position.set(q.N.x, q.N.y - 0.028, q.N.z);
        q.k.rotation.set(n.p || 0, q.s * 0.16, 0, 'YXZ');
      });
      const k = h.eye;
      head.face.uKo.value.set(k.x, k.y, k.o, k.k);
      head.face.uKa.value.set(k.j, k.g);
    },
    world: (x, y, z, o) => o.set(x, y, z).applyMatrix4(G.matrix),
    innermost: (p, o) => o.copy(p).applyMatrix4(mm.copy(G.matrix).invert()),
    bodyWorld: (x, y, z, o) => o.set(x, y, z).applyMatrix4(TM).applyMatrix4(G.matrix),
    palm: (i, o) => {
      const q = manual[i];
      q.k.updateMatrix();
      return o.set(0, -0.05, 0.045).applyMatrix4(q.k.matrix).applyMatrix4(G.matrix);
    }, // center of the object in the hands
  };
}
