// The air around the three flavors: a raspberry whirl, a double pistachio helix and a chocolate ribbon. power 0..1: gathers from the sides.
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { mat, KIND } from './materials.js';
import { streamGeo, curve, cocoaGeo } from './geo.js';
import { CENTER } from './macaron.js';

const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(),
  s = new THREE.Vector3(), c = new THREE.Color();
// many copies in ready places: L = [{p:[x,y,z], a:[..], s, r}]
function duplicate(geo, m, L, shadow = true) {
  const o = new THREE.InstancedMesh(geo, m, L.length);
  L.forEach((l, i) => {
    o.setMatrixAt(i, M.compose(p.set(...l.p), q.setFromEuler(e.set(...(l.a || [0, 0, 0]))), Array.isArray(l.s) ? s.set(...l.s) : s.setScalar(l.s)));
    o.setColorAt(i, c.set(l.r ?? 0xffffff));
  });
  o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; return o;
}
const drop = (L, r) => L[Math.floor(r() * L.length)], ga = (r) => (r() + r() + r() - 1.5) * .8;

function buildRaspberry(G, Q) {
  const g = new THREE.Group(), r = mulberry32(21), A = new THREE.Group(), B = A; A.rotation.set(-.38, .06, 0); g.add(A);
  const JM = [[2.36, 1.5, .25, 1.1], [3.5, 1.02, -.75, .9], [3.95, 1.3, .5, .82], [5.75, 1.42, .55, 1.08], [.55, 1.62, -.9, .95], [4.75, 1.36, -.42, .72], [1.25, 1.42, -.55, .8], [3.0, 1.95, .2, .9], [6.15, 2.05, -.1, .95], [1.75, 2.1, .3, 1]];
  // crumbs and almonds keep out of the raspberries
  const isClear = (l, k = .2) => JM.every(([a, R, z, o]) => Math.hypot(l.p[0] - Math.cos(a) * R * 1.12, l.p[1] - Math.sin(a) * R, l.p[2] - z) > k * o + .02);
  const cream = [];
  // blades of cream: crescents with thin tips
  for (const [a0, a1, R, z, w, u] of [[3.0, 5.35, 1.3, .1, .23, 1], [.25, 1.95, 1.36, -.25, .24, 4], [5.0, 6.9, 1.22, .2, .16, 7], [2.0, 2.9, 1.62, -.4, .12, 9]]) {
    const m = mat(KIND.stream, { color: 0xe78aa4, r: .34, round: .22, seed: u, two: true, grown: .006 }); cream.push(m);
    const o = new THREE.Mesh(streamGeo((t) => {
      const a = lerp(a0, a1, t), k = R * (1 + .16 * Math.sin(t * 3.1) - .1 * t);
      return [Math.cos(a) * k * 1.12, Math.sin(a) * k, z + .32 * Math.sin(t * 4 + u)];
    }, {
      n: Q.low ? 90 : 150, m: 24, facet: .02, twisted: .5, side: (t) => {
        const a = lerp(a0, a1, t); return [Math.cos(a) * .75, Math.sin(a) * .75, .8 + .5 * Math.sin(t * 5 + u)];
      },
      crossSection: (t) => { const k = Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .8); return [w * k + .004, .062 * k + .003]; },
    }), m); o.castShadow = o.receiveShadow = true; A.add(o);
  }
  // flour: a crumbly cloud along two arcs
  const un = [], N = Q.amount(7000);
  for (let i = 0; i < N; i++) {
    const b = i % 2, t = r(), a = b ? lerp(1.75, 3.25, t) : lerp(5.1, 6.5, t), dense = .1 + .13 * Math.sin(t * Math.PI),
      R = 1.42 + ga(r) * dense * 1.35, k = r();
    un.push({ p: [Math.cos(a) * R * 1.12, Math.sin(a) * R, ga(r) * dense * 1.8 + .05], a: [r() * 6, r() * 6, r() * 6], s: .0035 + k * k * k * k * .021, r: drop([0xf2dcb6, 0xeccf9f, 0xf7e6c8, 0xe2bd88], r) });
  }
  B.add(duplicate(G.grain, mat(KIND.plain, { r: .95, round: .32 }), un.filter((l) => isClear(l)), false));
  const crumb = [];
  for (let i = 0; i < Q.amount(90); i++) {
    const a = r() * 6.28, R = 1 + r() * 1.1;
    crumb.push({ p: [Math.cos(a) * R * 1.15, Math.sin(a) * R, (r() - .5) * 1.8], a: [r() * 6, r() * 6, 0], s: .008 + r() * r() * .038, r: drop([0xc81a38, 0xe05570, 0xf0a0ae], r) });
  }
  B.add(duplicate(G.item, mat(KIND.fruit, { r: .5, round: .15 }), crumb.filter((l) => isClear(l, .22))));
  const mv = duplicate(G.raspberry, mat(KIND.fruit, { color: 0xd01232, r: .4, round: .16 }), JM.map(([a, R, z, k], i) => ({ p: [Math.cos(a) * R * 1.12, Math.sin(a) * R, z], a: [-1.05 + .5 * Math.sin(i * 2.3), i * 2.1, .5 * Math.sin(i * 1.7)], s: k * 1.12 })));
  A.add(mv);
  const bd = [];
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * 6.28 + r() * .3, R = 1.25 + r() * .75;
    bd.push({ p: [Math.cos(a) * R * 1.15, Math.sin(a) * R, (r() - .5) * 1.5], a: [r() * 6, r() * 6, r() * 6], s: .8 + r() * .5 });
  }
  B.add(duplicate(G.almond, mat(KIND.plain, { r: .55, round: .2 }), bd.filter((l) => isClear(l, .34))));
  g.fruit = mv; g.JM = JM;
  g.update = (k, b, clock) => {
    A.rotation.z = b * .9; cream.forEach((m) => { m.u.uWhite.value = clock * .5; m.u.uHead.value = -.02 + 1.25 * ease(.25, 1, k); });
  };
  return g;
}

function buildPistachio(G, Q) {
  const g = new THREE.Group(), O = new THREE.Group(), S = new THREE.Group(), r = mulberry32(33);
  g.add(O);
  O.position.set(0, -.05, -1.12);
  O.rotation.set(.0, -.28, .5);
  O.add(S);
  const R = .74, L = 5.6, AY = 1.55, thread = (f) => (u) => {
    const a = u * AY * 6.283 + f, x = (u - .5) * L; return [x, Math.cos(a) * R, Math.sin(a) * R];
  }, mt = [], color = 0xb9bb62;
  for (const f of [0, 2.5]) {
    for (let j = 0; j < 3; j++) {   // a cord twisted from three strands
      const m = mat(KIND.stream, { color: [0xa9ad66, 0xbcc083, 0x9aa055][j], r: .46, round: .16, seed: f + j }); mt.push(m); const yo = thread(f);
      const o = new THREE.Mesh(streamGeo((u) => {
        const [x, y, z] = yo(u), a = u * AY * 6.283 + f, w = u * 40 + j * 2.094;
        const ry = Math.cos(a), rz = Math.sin(a);
        return [x + Math.sin(w) * .062, y + ry * Math.cos(w) * .062, z + rz * Math.cos(w) * .062];
      }, { n: Q.low ? 170 : 300, m: 12, side: (u) => { const a = u * AY * 6.283 + f; return [0, Math.cos(a), Math.sin(a)]; }, crossSection: () => [.082, .074], facet: .05, twisted: 9 }), m);
      o.castShadow = o.receiveShadow = true; S.add(o);
    }
  }
  const A = thread(0), B = thread(2.5), grade = [], side = [], bo = [], N = 25, v = new THREE.Vector3(), w = new THREE.Vector3(),
    cylinder = new THREE.CylinderGeometry(.038, .038, 1, 10, 6);
  cylinder.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cylinder.attributes.position.count * 3).fill(1), 3));
  const zin = new THREE.InstancedMesh(cylinder, mat(KIND.stream, { color: 0xb4b87a, r: .5, round: .16, seed: 4 }), N);
  for (let i = 0; i < N; i++) {
    const u = (i + .5) / N;
    v.set(...A(u));
    w.set(...B(u));
    const h = v.distanceTo(w);
    zin.setMatrixAt(i, M.compose(p.addVectors(v, w).multiplyScalar(.5), q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.clone().sub(v).normalize()), s.set(1, h, 1)));
    if (i % 2) grade.push({ p: v.clone().lerp(w, .3 + r() * .4).toArray(), a: [r() * 6, r() * 6, 0], s: .042, r: 0xa9a53a });
  }
  zin.frustumCulled = false; zin.castShadow = zin.receiveShadow = true; S.add(zin); g.zin = zin.material;   // the steps grow after the cords are pulled tight
  for (let i = 0; i < 30; i++) {
    const u = (i + r() * .6) / 30, f = i % 2 ? 2.5 : 0, a = u * AY * 6.283 + f, P = thread(f)(u), k = i % 3 ? 1 : 0, d = .15;
    (k ? side : bo).push({ p: [P[0], P[1] + Math.cos(a) * d, P[2] + Math.sin(a) * d], a: [r() * 6, r() * 1.2, r() * 6], s: k ? 1.02 : .95 });
  }
  for (let i = 0; i < Q.amount(150); i++) {
    const u = r(), f = r() < .5 ? 0 : 2.5, P = thread(f)(u), a = u * AY * 6.283 + f + (r() - .5) * 2, d = .12 + r() * .03;
    grade.push({ p: [P[0] + (r() - .5) * .1, P[1] + Math.cos(a) * d, P[2] + Math.sin(a) * d], a: [r() * 6, r() * 6, 0], s: .012 + r() * r() * .034, r: drop([0xa9a53a, 0x8c962e, 0xc8a860, 0xbfc060], r) });
  }
  const my = mat(KIND.walnut, { r: .5, round: .1 }), mp = mat(KIND.plain, { r: .7, round: .14 });
  S.add(duplicate(G.pistachio, my, side), duplicate(G.kernel, my, bo), duplicate(G.fragment, mp, grade));
  // loose nuts in flight
  const E = [], K = [], C = [];
  for (let i = 0; i < 15; i++) {
    const a = i / 15 * 6.28 + r() * .5, Rr = 1.15 + r() * .95;
    (i % 3 ? E : K).push({ p: [Math.cos(a) * Rr * 1.2, Math.sin(a) * Rr, -.45 + r() * 1.15], a: [r() * 6, r() * 6, r() * 6], s: .95 + r() * .3 });
  }
  for (let i = 0; i < Q.amount(150); i++) {
    const a = r() * 6.28, Rr = .95 + r() * 1.3;
    C.push({ p: [Math.cos(a) * Rr * 1.2, Math.sin(a) * Rr, (r() - .5) * 1.9], a: [r() * 6, r() * 6, 0], s: .008 + r() * r() * .036, r: drop([0xa9a53a, 0x8c962e, 0xc8a860], r) });
  }
  const U = new THREE.Group(); U.add(duplicate(G.pistachio, my, E), duplicate(G.kernel, my, K), duplicate(G.fragment, mp, C)); g.add(U);
  g.update = (k, b, clock) => { S.rotation.x = b; g.zin.u.uLayer.value = ease(.5, 1, k); U.rotation.z = b * .12; mt.forEach((m) => { m.u.uWhite.value = clock * .15; m.u.uHead.value = -.02 + 1.25 * ease(.05, .95, k); }); };
  return g;
}

function buildChocolate(G, Q) {
  const g = new THREE.Group(), r = mulberry32(55), T = new THREE.Group(); g.add(T);
  const yo = curve([[-1.18, -.52, .35], [-1.42, -.12, .15], [-1.3, .48, -.1], [-.72, .98, -.32], [.1, 1.14, -.42], [.95, 1.02, -.3], [1.34, .6, -.25], [1.02, .18, -.62], [.38, -.02, -.78], [-.22, -.34, -.62], [-.5, -.82, -.1], [-.12, -1.2, .35], [.6, -1.18, .5], [1.22, -.8, .4], [1.5, -.32, .2]]);
  const m = mat(KIND.chocolate, { color: 0x4f2d1e, r: .2, round: .06, two: true, seed: 3, grown: .008 });
  const o = new THREE.Mesh(streamGeo(yo, { n: Q.low ? 200 : 340, m: 24, side: (u) => [Math.sin(u * 7.5) * .8, Math.cos(u * 5.2) * .8, .8], crossSection: (u) => {
    const k = ease(0, .1, u) * ease(1, .86, u);
    return [(.31 + .06 * Math.sin(u * 13 + 1)) * (.25 + .75 * k) * Math.min(1, k * 3 + .03), .034 * (.4 + .6 * k)];
  } }), m);
  o.castShadow = o.receiveShadow = true;
  T.add(o);
  const kk = [], N = Q.amount(3000);
  for (let i = 0; i < N; i++) {
    const k = r() < .42 ? 0 : 1, u = k ? r() : r() * .12, P = yo(u), z = k ? .27 : .24, w = r();
    kk.push({ p: [P[0] + ga(r) * z * 1.4, P[1] + ga(r) * z * 1.2 - .05, P[2] + ga(r) * z + (k ? 0 : .05)], a: [r() * 6, r() * 6, r() * 6], s: .003 + w * w * w * w * .02, r: drop([0x6a3623, 0x8a4c30, 0x55291a, 0x9d6040], r) });
  }
  T.add(duplicate(G.grain, mat(KIND.plain, { r: .92, round: .16 }), kk, false));
  const D = [[-1.55, .92, .1, .95, .5], [-1.0, -1.02, .75, 1.1, -.5], [1.62, -.02, .3, .95, .6], [1.7, 1.25, -.7, .9, 1.1], [.95, -1.75, -.2, .9, .2], [-1.75, -1.6, -.3, .9, .8]];
  const du = duplicate(cocoaGeo(), mat(KIND.cocoa, { color: 0x7d4a38, r: .6, round: .16 }), D.map(([x, y, z, k, a]) => ({ p: [x, y, z], a: [a, a * 1.7, a], s: k * .9 })));
  const C = [], X = [];
  for (let i = 0; i < 17; i++) {
    const a = i / 17 * 6.28 + r() * .3, R = 1.05 + r() * .85;
    C.push({ p: [Math.cos(a) * R * 1.18, Math.sin(a) * R, -.5 + r() * 1.3], a: [r() * 6, r() * 6, r() * 6], s: .05 + r() * .095, r: drop([0x5c2a19, 0x6d3723, 0x4a2012], r) });
  }
  for (let i = 0; i < Q.amount(80); i++) {
    const a = r() * 6.28, R = .95 + r() * 1.2;
    X.push({ p: [Math.cos(a) * R * 1.18, Math.sin(a) * R, (r() - .5) * 1.8], a: [r() * 6, r() * 6, 0], s: .007 + r() * r() * .024, r: drop([0x4c2012, 0x6b3421], r) });
  }
  const mc = mat(KIND.plain, { r: .36, round: .07 }), U = new THREE.Group(); U.add(du, duplicate(G.broken, mc, C), duplicate(G.broken, mc, X)); g.add(U);
  // the stream comes out here: pouring 0..1
  g.update = (k, b, clock, pour) => {
    T.rotation.set(.05 * Math.sin(b), .1 * Math.sin(b * .8), .04 * Math.sin(b * .6));
    U.rotation.z = -b * .16;
    m.u.uWhite.value = clock * 1.1;
    m.u.uHead.value = -.05 + 1.2 * pour;
  };
  return g;
}

export function buildVortices(G, Q) {
  const g = new THREE.Group(), L = [buildRaspberry(G, Q), buildPistachio(G, Q), buildChocolate(G, Q)]; g.position.copy(CENTER); g.add(...L); g.L = L;
  for (const o of L) { const T = new Set(); o.traverse((m) => m.isInstancedMesh && T.add(m.material)); o.units = [...T].filter((m) => m !== o.zin); }
  g.update = (D, clock, wide) => L.forEach((o, i) => {
    const k = ease(0, 1, D.g[i]); o.visible = k > .003; if (!o.visible) return;
    const x = lerp(1.75, 1, k);   // gathers from the sides while the pieces grow from small ones, so nothing large flies into the camera
    o.scale.set(x * (i === 1 ? 1 : wide), x, 1);
    const layer = ease(.04, .95, k) / x; o.units.forEach((m) => { m.u.uLayer.value = layer; });
    o.update(k, D.turn[i] + (1 - k) * -1.6, clock, i === 2 ? D.pour * k : 1);
  });
  // is the ray close to a raspberry
  const v = new THREE.Vector3();
  g.raspberryAt = (ray, receipt = .3) => {
    const o = L[0];
    if (!o.visible) return -1;
    let most = receipt, n = -1;
    o.updateWorldMatrix(true, true);
    for (let i = 0; i < o.JM.length; i++) {
      o.fruit.getMatrixAt(i, M);
      v.setFromMatrixPosition(M).applyMatrix4(o.fruit.matrixWorld);
      const d = ray.distanceToPoint(v);
      if (d < most) { most = d; n = i; }
    } return n;
  };
  g.raspberrySpot = (i, o) => { L[0].fruit.getMatrixAt(i, M); return o.setFromMatrixPosition(M).applyMatrix4(L[0].fruit.matrixWorld); };
  return g;
}
