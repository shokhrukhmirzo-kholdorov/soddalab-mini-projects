// Master bird: tucks the pocket square into the pocket and lands on the shoulder at the end. The white pocket square is here too.
import * as THREE from 'three';
import { pattern, ease, lerp, keys } from '../shared/utils.js';
import { deform, frontZ } from './shape.js';
import { KC } from './suit.js';
import { clothMat } from './cloth-material.js';
import { singleBird } from './bird.js';

const V3 = THREE.Vector3;
function pocketSquare() {
  const m = pattern(new THREE.MeshPhysicalMaterial({
    color: 0xf1e2c4, roughness: .78, sheen: .7, sheenRoughness: .4, sheenColor: 0xfff0d2, side: THREE.DoubleSide
  }),
    'pocketSquare20',
    `vec2 q=vQ*420.; float L=1.-smoothstep(.25,.7,max(fwidth(q.x),fwidth(q.y))); vec2 f=fract(q)-.5,c=floor(q); float us=mod(c.x+c.y,2.), h=mix(cos(f.x*2.8),cos(f.y*2.8),us); diffuseColor.rgb*=mix(1.,.72+.34*h,L); slH=h*L; float e=min(vQ.x,1.-vQ.x);`,
    { relief: .0009 });
  // three folded petals: each is thick, with a softly bent tip
  const g = new THREE.Group(), petal = (x0, x1, tipX, tipY, z, bk) => {
    const nu = 26, nv = 26, P = [], q = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, bx = lerp(x0, x1, u), k = Math.pow(v, 1.7), x = lerp(bx, tipX, k) + .010 * Math.sin(v * 3.1) * (u - .5),
        y = lerp(-.060, tipY, v),
        dz = (.026 * Math.sin(u * Math.PI) * (1 - v * .6) + bk * .035 * v * v + .006 * Math.sin(u * 9 + v * 4) * (1 - v)) * ease(.42, .72, v);
      P.push(x, y, z + dz);
      q.push(bx * 1 + 3 + z * 5, v * .3);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + nu + 1;
      ix.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2));
    o.setIndex(ix);
    o.computeVertexNormals();
    const e = new THREE.Mesh(o, m);
    e.castShadow = e.receiveShadow = true;
    g.add(e);
  };
  petal(-.060, .108, .058, .118, -.006, .4);
  petal(-.112, .060, -.058, .092, .003, .9);
  petal(-.112, .108, .020, .052, .009, .7);
  return g;
}
const pathQ = [
  [9.55, -3.2, 6.6, 2.2], [10.6, -2.3, 3.9, 1.6], [11.8, 1.6, 3.6, 2.0], [13.0, 2.5, 3.0, -.4], [14.2, .2, 3.9, -1.9], [15.4, -2.2, 3.5, .5],
  [16.6, -1.9, 3.7, 2.4], [17.5, -1.4, 3.35, 2.1]
];
const exit = [[0, 0, 0, 0], [.35, -.28, .26, .28], [.9, -.6, 1.1, 1.0], [1.5, .6, 2.6, 1.4], [2.2, 2.6, 4.4, .6]],
  enter = [[27.6, 3.8, 5.2, 1.8], [28.4, 2.3, 4.0, 1.5], [28.95, 1.25, 3.42, .75]];
const cr = (K, t, o) => {
  let i = 0;
  while (i < K.length - 2 && K[i + 1][0] < t) i++;
  const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], u = Math.min(1.2, Math.max(0, (t - b[0]) / h)), f = (k) => {
    const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1) * h, m1 = (d[k] - b[k]) / (d[0] - b[0] || 1) * h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1;
  };
  return o.set(f(1), f(2), f(3));
};

const SLIM = matchMedia('(max-width: 759px), (max-height: 559px)');   // on a phone the bird on the shoulder is larger
export function buildMaster() {
  const g = new THREE.Group(), q = singleBird(clothMat({ flattened: true, creased: true })), r = pocketSquare();
  q.scale.setScalar(.30);
  g.add(q, r);
  const a = new V3(), b = new V3(), f = new V3(), up = new V3(), x = new V3(), M = new THREE.Matrix4(), heldCorner = new V3(), pocketPlace = new V3(),
    landing = new V3(), qQ = new THREE.Quaternion();
  const headed = (fw, u, Q) => {
    x.crossVectors(u, fw).normalize();
    up.crossVectors(fw, x);
    M.makeBasis(x, up, fw);
    return Q.setFromRotationMatrix(M);
  };
  const HOLD = new V3(.66, -.52, -.56).normalize(), HOLD_UP = new V3(.36, .16, .92).normalize(), PERCH_FACING = new V3(-.90, .30, .34).normalize(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  g.bird = q;
  g.whitePocketSquare = r;
  g.update = (v, D, clock, hop) => {
    const slim = SLIM.matches;
    const k = KC(.5, 1), z = frontZ(k[0], k[1]);
    pocketPlace.set(...deform([k[0], k[1] + .010, z + .024], false, D));
    // pocket square: comes in the beak of the bird and drops into the pocket from above
    r.visible = v > 17.3 && v < 36.2;
    const fall = keys(v, [[17.4, 1], [18.75, .30], [19.0, .27], [19.6, 0]]), carrying = ease(17.4, 18.7, v), kt = ease(35.0, 36.2, v);
    r.position.copy(pocketPlace);
    r.position.y += fall * .62 + 5 * kt * kt;
    r.position.x += -1.5 * (1 - carrying) - .10 * fall + kt * 1.2;
    r.position.z += fall * .32 + 1.4 * (1 - carrying) + ease(0, .15, kt) * .4;
    r.rotation.set(-fall * .6, Math.atan2(frontZ(k[0] - .11, k[1]) - frontZ(k[0] + .11, k[1]), .22), .16 - fall * .3 + .05 * Math.sin(clock * 5) * fall);
    r.scale.set(1.04, 1.45, 1.10);
    heldCorner.set(-.060, .128, .044).applyEuler(r.rotation).add(r.position);   // the corner held by the beak
    landing.set(...deform([slim ? .73 : .68, slim ? 2.80 : 2.81, .04], false, D));
    landing.y += slim ? .24 : .20;
    const S = .30;
    q.scale.setScalar(lerp(S, slim ? .64 : .52, ease(27.7, 29.3, v)));
    let f1 = .25 + .7 * Math.sin(clock * 9.5), f2 = .1 + .5 * Math.sin(clock * 9.5 - .9), fold = 0, head = 0, nod = 0;
    q.visible = v > 9.55 && v < 36.6;
    if (!q.visible) return;
    if (v < 17.5) {
      cr(pathQ, v, a);
      cr(pathQ, v + .04, b);
      f.subVectors(b, a).normalize();
      f.y *= .7;
      headed(f.normalize(), up.set(0, 1, 0), qQ);
      const w = ease(16.9, 17.5, v);
      if (w > 0) {
        q2.copy(headedQ(HOLD, HOLD_UP));
        qQ.slerp(q2, w);
        b.set(0, 0, 1.04 * S).applyQuaternion(qQ);
        a.lerp(x.copy(heldCorner).sub(b), w);
      }
    }
    else if (v < 23) {
      qQ.copy(headedQ(HOLD, HOLD_UP));
      const t = (v - 20) * 2.45;   // is out of the frame before the gate where the lapel is chosen again (20.9 s)
      b.set(0, 0, 1.04 * S).applyQuaternion(qQ);
      a.copy(heldCorner).sub(b);
      if (t < 0) {
        const e = ease(19.6, 19.9, v);
        a.x -= .02 * e;
        a.y += .018 * e * Math.sin(clock * 7) * ease(20, 19.8, v);
        f1 = .52 + .20 * Math.sin(clock * 8);
        f2 = .05 + .15 * Math.sin(clock * 8 - .8);
      } else {
        cr(exit, t, b);
        a.add(b);
        cr(exit, t + .04, f);
        f.sub(b).normalize();
        q2.copy(headedQ(f));
        qQ.slerp(q2, ease(0, .5, t));
      }
      if (t > 2.15) q.visible = false;
    }
    else if (v < 27.65) q.visible = false;
    else {
      const K = [...enter, [29.45, landing.x, landing.y + .16, landing.z + .06]], e = ease(29.35, 29.9, v), leaving = Math.max(0, v - 34.95);
      if (v < 29.45) {
        cr(K, v, a);
        cr(K, v + .04, b);
        f.subVectors(b, a).normalize();
        f.y *= .5;
        f.normalize();
        headed(f, up.set(0, 1, 0), qQ);
      } else a.copy(landing).setY(landing.y + .16);
      q2.copy(headedQ(PERCH_FACING));
      const w = ease(28.7, 29.5, v);
      v < 29.45 ? qQ.slerp(q2, w) : qQ.copy(q2);
      a.lerp(landing, e);
      fold = ease(29.45, 29.95, v);
      f1 = lerp(f1, 0, fold);
      f2 = lerp(f2, 0, fold);
      const n = Math.floor(clock / 1.7), bs = [.5, -.2, .75, 0, -.45, .3];
      head = fold * lerp(bs[n % 6], bs[(n + 1) % 6], ease(.0, .14, clock / 1.7 - n));
      nod = fold * .10 * Math.sin(clock * 2.1);
      if (hop > 0) {
        const h = Math.sin(Math.PI * Math.min(1, hop));
        a.y += .20 * h;
        fold *= 1 - .8 * h;
        f1 = lerp(f1, .5 + .7 * Math.sin(clock * 22), h);
      }
      if (leaving > 0) {
        fold = 1 - ease(0, .3, leaving);
        f1 = .25 + .8 * Math.sin(clock * 12);
        f2 = .5 * Math.sin(clock * 12 - .9);
        a.x += 1.4 * leaving * leaving;
        a.y += 1.1 * leaving + 1.7 * leaving * leaving;
        a.z += .9 * leaving;
      }
    }
    q.position.copy(a);
    q.quaternion.copy(qQ);
    q.pose(f1, f2, fold, head, nod);
  };
  const qT = new THREE.Quaternion(), yf = new V3(), yu = new V3();
  function headedQ(fw, t) {
    yf.copy(fw).normalize();
    return headed(yf, t ? yu.copy(t) : yu.set(0, 1, 0), qT);
  }
  return g;
}
