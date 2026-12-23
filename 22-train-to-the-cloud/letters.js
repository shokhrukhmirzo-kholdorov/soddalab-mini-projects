// 25 chunks: pile inside the envelope -> wagons -> large envelope above the station. The layout of the envelopes is here as well
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { letterGeo, KW, KH, KD } from './envelope.js';
import { CHUNKS, DOOR, point, trackPoint, angle } from './track.js';
import { GROUND } from './rails.js';
import { FINAL } from './shots.js';

const HP = Math.PI / 2, UP = new THREE.Vector3(0, 1, 0);
export function buildLetters(scene, K, train) {
  const im = new THREE.InstancedMesh(letterGeo(), K.mat, CHUNKS), r = mulberry32(314);
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  scene.add(im);
  const X = Array.from({ length: CHUNKS }, (_, i) => { const j = i >> 1;
    return { v: i % 2, z: -.31 + j * .0517, x: [.24, -.22, .05, -.27, .27, -.02, .2, -.24, .1, -.12, .26, -.2, .03][j], y: 1.0 + r() * .17, b: (r() - .5) * .3, a: r(), tx: (i % 5 - 2) * .5, ty: .38 + Math.floor(i / 5) * .32 }; });
  const T = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }), A = T(), B = T(), C = T(), m = new THREE.Matrix4(), l = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), q = new THREE.Quaternion(), ko = new THREE.Vector3(), k0 = new THREE.Vector3(1, 1, 1), mk = new THREE.Vector3();
  K.large.userData.center = mk;
  const pile = (i, H, o) => { const x = X[i], ty = H.envelopeFold[0] * HP, u = (i % 2 ? .42 : -.42) + (x.a - .5) * .06, w = .74 + (x.b) * .12, n = .035 + (i >> 1) * .0215, c = Math.cos(ty), s = Math.sin(ty);
    m.compose(v.set(u, w * c + n * s, -w * s + n * c), q.setFromEuler(e.set(-ty, 0, x.b * .25)), ko.set(1.12, 1.12, .55));
    m.premultiply(K.small.matrix).decompose(o.p, o.q, o.s);
    return o; };
  const inWagon = (i, o) => { const x = X[i];
    m.compose(v.set(x.x, x.y, x.z), q.setFromEuler(e.set(-.05, 0, x.b)), k0).premultiply(train.wagons[x.v].matrix).decompose(o.p, o.q, o.s);
    return o; };
  const inLarge = (i, o) => { const x = X[i];
    m.compose(v.set(x.tx, x.ty + .1, .06 + (i % 5) * .028 + (i % 2) * .012), q.identity(), ko.set(.85, .85, .8)).premultiply(K.large.matrix).decompose(o.p, o.q, o.s);
    return o; };
  const between = (a, b, u, rise, sideways, o) => { const f = u * u * (3 - 2 * u);
    o.p.lerpVectors(a.p, b.p, f);
    o.p.y += Math.sin(u * Math.PI) * rise;
    o.p.addScaledVector(sideways, Math.sin(u * Math.PI));
    o.q.slerpQuaternions(a.q, b.q, f);
    o.s.lerpVectors(a.s, b.s, f);
    return o; };
  const yo = new THREE.Vector3(), qk = new THREE.Quaternion();
  return { update(H, s, cam) {
    const goBack = H.phase === 'goBack';
    // the envelope on the cliff: when dragged it slides to the edge and leans forward
    const xe = -4.35 + 1.15 * H.dragged * (H.rideT > 0 ? 1 - ease(5, 7, H.rideT) : 1);
    trackPoint(xe, 0, -.62, K.small.position);
    K.small.position.y = GROUND + .012 + .05 * Math.sin(Math.min(1, H.dragged) * Math.PI) * (H.rideT > 0 ? 0 : 1);
    K.small.rotation.set(0, angle(xe), -.05 * Math.sin(Math.PI * Math.min(1, H.dragged)) * (H.rideT > 0 ? 0 : 1));
    K.small.updateMatrix();
    K.put(H.envelopeFold);
    // the large envelope grows out of the first chunk, opens above the station and takes in the others
    const a = H.arrival, present = a > .1 && (!goBack || H.returnT < 2.2); K.large.visible = present;
    if (present) {
      inWagon(0, A);
      FINAL(C.p);
      trackPoint(51, 5.6 + .06 * Math.sin(s.clock * 1.1), .2, B.p);
      m.lookAt(C.p, B.p, UP);
      B.q.setFromRotationMatrix(m).multiply(q.setFromEuler(e.set(.06, .16, .07 + .02 * Math.sin(s.clock * .9))));
      const o = ease(.1, 1.6, a);
      let sk = lerp(.22, 1.12, o) + .24 * ease(2.95, 3.75, a);
      C.p.lerpVectors(A.p, B.p, o); C.p.y += Math.sin(o * Math.PI) * .8; C.q.slerpQuaternions(A.q, B.q, o);
      if (goBack) { const u = ease(0, .9, H.returnT), w = ease(.75, 1.75, H.returnT);
        trackPoint(DOOR - 2.4, 1.7, 0, v);
        C.p.lerp(v, u);
        trackPoint(DOOR + 5, 1.5, 0, v);
        C.p.lerp(v, w);
        q.setFromAxisAngle(UP, angle(52) - HP);
        C.q.slerp(q, u);
        sk = lerp(sk, .62, u); }
      ko.set(0, -KH / 2 * sk, -KD / 2 * sk).applyQuaternion(C.q);
      mk.copy(C.p);
      K.large.position.copy(C.p).add(ko);
      K.large.quaternion.copy(C.q);
      K.large.scale.setScalar(sk);
      K.large.updateMatrix();
      const open = ease(.7, 1.45, a) * (1 - ease(3.05, 3.6, a));
      K.putLarge([0, open, ease(.95, 1.6, a) * (1 - ease(2.95, 3.35, a)), ease(.95, 1.6, a) * (1 - ease(3, 3.4, a)), 0, open * .8]);
      const mu = ease(3.35, 3.8, a), mz = 1 - (1 - ease(3.3, 3.85, a));
      K.seal.visible = a > 3.3;
      K.seal.position.set(0, .82, KD + .012 + 1.9 * (1 - mz * mz));
      K.seal.scale.set(1, 1, 1).multiplyScalar(Math.max(.001, ease(3.3, 3.5, a) * lerp(1.35, 1, mu)));
      K.seal.rotation.z = .5 * (1 - mu) - .06;
    }
    for (let i = 0; i < CHUNKS; i++) {
      let o;
      if (goBack) o = pile(i, H, A);
      else if (a > .1) { if (i === 0 || a > 3.62) { im.setMatrixAt(i, m.makeScale(0, 0, 0));
          continue;
          } const u = Math.min(1, Math.max(0, (a - .3 - i * .075) / 1.05));
        inWagon(i, A);
        if (u <= 0) o = A;
        else { inLarge(i, B);
          // an S-shaped stream: rises beside the wagon and enters the mouth of the envelope from the front
          yo.set(-1, 0, 0).applyQuaternion(cam.quaternion);
          ko.set(0, .35, 1).applyQuaternion(K.large.quaternion);
          o = between(A, B, u, 0, yo, C);
          const f = u * u * (3 - 2 * u), n = 1 - f, w1 = 3 * n * n * f, w2 = 3 * n * f * f;
          o.p.copy(A.p).multiplyScalar(n * n * n + w1).addScaledVector(B.p, f * f * f + w2);
          o.p.addScaledVector(yo, 2.5 * w1 + 2.9 * w2).addScaledVector(ko, 1.1 * w2);
          o.p.y += 2.3 * w1 - .3 * w2;
          o.s.multiplyScalar(1 + .45 * Math.sin(u * Math.PI));
          const y = Math.sin(u * Math.PI);   // a flying letter shows its face and sways a little
          qk.copy(cam.quaternion).multiply(q.setFromEuler(e.set(-.5 + .5 * Math.sin(u * 7 + i), .8 * Math.sin(u * 5 + i * 1.7), (X[i].a - .5) * 1.8)));
          o.q.slerp(qk, ease(0, .7, y)); } }
      else { const u = Math.min(1, Math.max(0, (H.rideT - 2.35 - i * .036) / .8));
        if (u <= 0) o = pile(i, H, A);
        else if (u >= 1) o = inWagon(i, A);
        else { pile(i, H, A);
          inWagon(i, B);
          o = between(A, B, u, 1.05 + X[i].a * .5, yo.set(0, 0, 0), C); } }
      im.setMatrixAt(i, l.compose(o.p, o.q, o.s));
    } im.instanceMatrix.needsUpdate = true;
  } };
}
