// Paper train: a locomotive and two wagons fold out of a flat pile of orange paper. +x is forward, the top of the rails is y=0
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { Paper, liveShape, paperMat, Mesh } from './paper.js';
import { axisMatrix } from './track.js';

const PI = Math.PI, M4 = THREE.Matrix4;
export const LOCO = 1.22, WAGON = [3.17, 4.79], TAIL = 5.55;   // from the front of the train to the centers and to the end

// rolls a flat strip into a tube: prof [[length, radius]..], c=0 flat, c=1 closed. The bottom of the strip stays in place
function wrap(q, profile, n, c, inside = [0, 0, 0]) {
  const sections = profile.map(([x, r]) => {
    const w = 2 * r * Math.sin(PI / n), od = c * 2 * PI / n, o = [], ch = [];
    let y = -r * Math.cos(PI / n), z = w / 2, a = 0;
    o.push([x, y, z]);
    ch.push([x, y, -z]);
    for (let i = 1; i <= n / 2; i++) { a += od; z += w * Math.cos(a); y += w * Math.sin(a); o.push([x, y, z]); if (i < n / 2) ch.push([x, y, -z]); }
    return [...ch.reverse(), ...o];
  });
  for (let i = 1; i < sections.length; i++) q.between(sections[i - 1], sections[i], c > .6 ? [(profile[i][0] + profile[i - 1][0]) / 2, 0, 0] : null, { closed: false });
  return sections;
}
// f: 0 a folded sheet, 1 the finished locomotive
function locomotive(q, [f]) {
  const c = lerp(.2, 1, ease(0, .5, f)), k = ease(.22, .62, f), t = ease(.5, .92, f), p = ease(.55, .95, f), a = PI - PI / 2 * k, dv = Math.sin(a), Y = (y) => .5 - (.5 - y) * lerp(.12, 1, k), yc = .5 + .4 * ease(0, .4, f);
  q.m = null; q.box(-1.1, .9, Y(.38), .5, -.4, .4); q.box(.88, .97, Y(.32), Y(.54) + .04 * k, -.46, .46);
  for (const s of [-1, 1]) { q.box(-.28, .84, .5, .5 + .035 * k, s * .4, s * .56);
    q.box(.46, .82, Y(.2), Y(.42), s * .41, s * .57);
    q.box(-1.0, -.32, Y(.4), Y(.46), s * .4, s * .5); }
  // boiler
  q.m = new M4().makeTranslation(0, yc, 0); const R = .4, waist = .428;
  wrap(q, [[-.3, R], [-.02, R], [0, waist], [.07, waist], [.09, R], [.44, R], [.46, waist], [.53, waist], [.55, R], [.78, R], [.86, .37]], 14, c);
  // the pleated fan at the front
  const F = 28, rr = lerp(.1, .37, ease(.2, .6, f)), of = ease(.22, .62, f), nq = (j) => { const b = PI / 2 + of * (j / F - .5) * 2 * PI, x = .865 + (j % 2 ? .035 : -.005);
    return [[x, Math.sin(b) * rr, Math.cos(b) * rr], [.9 + (j % 2 ? .03 : 0), Math.sin(b) * rr * .4, Math.cos(b) * rr * .4]]; };
  for (let j = 0; j < F; j++) { const [a1, a2] = nq(j), [b1, b2] = nq(j + 1); q.face([a1, b1, b2, a2], null, .5 + (j % 2) * .3); }
  // chimney and dome: strips that lie on the boiler stand up and roll into tubes
  const upright = (x, y, h) => new M4().makeTranslation(x, y, 0).multiply(new M4().makeRotationZ(lerp(PI, PI / 2, h))), over = yc + R * lerp(-.2, 1, ease(.2, .5, f)) - .035;
  q.m = upright(.62, over, t);
  wrap(q, [[0, .15], [.05, .15], [.07, .105], [.29, .1], [.33, .15], [.45, .2], [.5, .2], [.5, .14], [.36, .1]], 10, lerp(.15, 1, t));
  q.m = upright(.24, over, t); wrap(q, [[0, .15], [.09, .15], [.12, .125], [.17, .1], [.2, .005]], 10, lerp(.15, 1, t));
  // cab: walls folded inwards rise, and the roof rides on them
  q.m = null; const x0 = -1.04, x1 = -.32, H = .88, zz = .455;
  for (const s of [-1, 1]) {
    const P = (x, h, d = 0) => [x, .505 + h * dv + (1 - k) * .01 * (s + 2), s * (zz + h * Math.cos(a) + d * dv)], w0 = -.88, w1 = -.5, h0 = .42, h1 = .74, o = [-.68, .8, 0];
    q.face([P(x0, 0), P(x1, 0), P(w1, h0), P(w0, h0)], o);
    q.face([P(x0, 0), P(w0, h0), P(w0, h1), P(x0, H)], o);
    q.face([P(x1, 0), P(x1, H), P(w1, h1), P(w1, h0)], o);
    q.face([P(x0, H), P(w0, h1), P(w1, h1), P(x1, H)], o);
    for (const [u0, v0, u1, v1] of [[w0 - .03, h0 - .03, w1 + .03, h0], [w0 - .03, h1, w1 + .03, h1 + .03], [w0 - .03, h0, w0, h1], [w1, h0, w1 + .03, h1]]) q.face([P(u0, v0, .022), P(u1, v0, .022), P(u1, v1, .022), P(u0, v1, .022)], o, .9);
  }
  const E = (x, h, z, i) => [x + (i ? 1 : -1) * h * Math.cos(a) * .98, .5 + h * dv, z];
  for (const [i, x, h] of [[1, x1, H], [0, x0, .46]]) q.face([E(x, 0, -zz, i), E(x, 0, zz, i), E(x, h, zz, i), E(x, h, -zz, i)], [-.68, .8, 0]);
  const T = 6, ty = .51 + H * dv + .012, roof = (j, d) => { const z = (j / T - .5) * 2, y = ty + d + (.17 * (1 - z * z) - .03) * k;
    return [y, z * .6]; };
  for (let j = 0; j < T; j++) { const [y0, z0] = roof(j, 0), [y1, z1] = roof(j + 1, 0), D = .045;
    q.face([[x0 - .1, y0 + D, z0], [x1 + .1, y0 + D, z0], [x1 + .1, y1 + D, z1], [x0 - .1, y1 + D, z1]], [-.68, 0, 0]);
    q.face([[x0 - .1, y0, z0], [x1 + .1, y0, z0], [x1 + .1, y1, z1], [x0 - .1, y1, z1]], [-.68, 3, 0]);
    for (const x of [x0 - .1, x1 + .1]) q.face([[x, y0, z0], [x, y1, z1], [x, y1 + D, z1], [x, y0 + D, z0]], [-.68, y0, 0]); }
  for (const j of [0, T]) { const [y, z] = roof(j, 0);
    q.face([[x0 - .1, y, z], [x1 + .1, y, z], [x1 + .1, y + .045, z], [x0 - .1, y + .045, z]], [-.68, y, 0]); }
  // cowcatcher: folded pleats fan out downwards
  const B = 12, bn = (j) => { const u = (j / B - .5) * 2, r = (j % 2 ? .04 : 0) * p, z = u * lerp(.1, .47, p);
    return [[.965 + r, Y(.44), z * .92], [lerp(.97, 1.04 + .2 * (1 - Math.abs(u)), p) + r, lerp(.4, .06, p), z * 1.08]]; };
  for (let j = 0; j < B; j++) { const [a1, a2] = bn(j), [b1, b2] = bn(j + 1); q.face([a1, b1, b2, a2], [.5, .4, 0], .35 + (j % 2) * .5); }
}
function wall(q, a, b, c, d, n, thick, crease) {   // the outer face is folded in an X, then the inner face and the edge
  const o = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k], m = o([(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4], crease), inside = o(m, -1), h = [a, b, c, d];
  for (let i = 0; i < 4; i++) q.face([h[i], h[(i + 1) % 4], m], inside);
  const w = h.map((p) => o(p, -thick));
  q.face(w, m);
  q.face([d, c, w[2], w[3]], [m[0], m[1] - 9, m[2]]);
  q.face([a, d, w[3], w[0]], m);
  q.face([b, c, w[2], w[1]], m);
}
function wagon(q, [f]) {
  const k = ease(.05, .85, f), a = PI - (PI - 1.47) * k, s = Math.sin(a), c = Math.cos(a), y = .42, H = .64, X = .66, Z = .41, w = H * Math.cos(1.47) * k;
  q.m = null;
  q.box(-X, X, y - .02, y + .01, -Z, Z);
  q.box(-.6, .6, y - .02 - .11 * k, y - .02, -.27, .27);
  q.box(.6, .84, y - .07, y - .03, -.05, .05);
  q.box(-.84, -.6, y - .07, y - .03, -.05, .05);
  for (const g of [-1, 1]) {
    const e = (1 - k) * .012 * (g + 2);
    wall(q, [-X, y + e, g * Z], [X, y + e, g * Z], [X + w, y + e + H * s, g * (Z + H * c)], [-X - w, y + e + H * s, g * (Z + H * c)], [0, -c, g * s], .035, .028 * k);
    wall(q, [g * X, y + e, -Z], [g * X, y + e, Z], [g * (X + H * c), y + e + H * s, Z + w], [g * (X + H * c), y + e + H * s, -Z - w], [g * s, -c, 0], .035, .028 * k);
  }
}
function wheel() {
  const q = new Paper(8), n = 20, h = (r, z) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * PI) * r, Math.sin(i / n * 2 * PI) * r, z]), t = .13, o = [0, 0, 0];
  q.between(h(1, -t), h(1, t), o); q.between(h(1, t), h(.76, t), o); q.between(h(1, -t), h(.76, -t), o); q.between(h(.76, -t), h(.76, t), null);
  for (let i = 0; i < 8; i++) { q.m = new M4().makeRotationZ(i * PI / 4); q.box(.12, .8, -.062, .062, -.07, .07); } q.m = null;
  const g = (r, z) => Array.from({ length: 10 }, (_, i) => [Math.cos(i / 5 * PI) * r, Math.sin(i / 5 * PI) * r, z]);
  q.between(g(.24, -t * 1.3), g(.24, t * 1.3), o);
  q.face(g(.24, t * 1.3), o);
  q.face(g(.24, -t * 1.3), o);
  return q.geo();
}

export function buildTrain(scene, Q) {
  const mat = paperMat(0xea6409, { title: 'yellow', fold: .022, tone: .14, dense: 1.6, seam: .62, creaseGlow: 1.2, r: .86 }), current = paperMat(0xc04a07, { title: 'wheel', fold: .05, tone: .2, dense: 1.2, seam: .6, r: .86 });
  const L = liveShape(locomotive, [0], 5), loco = new THREE.Group(), body = Mesh(L.geo, mat); loco.add(body);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(.125, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })), resolve = Mesh(new THREE.TorusGeometry(.135, .028, 8, 20), current);
  for (const m of [lamp, resolve]) { m.rotation.y = PI / 2;
    m.position.set(.945, .9, 0);
    loco.add(m); }
  const V = [0, 1].map((i) => { const s = liveShape(wagon, [0], 11 + i), g = new THREE.Group();
    g.add(Mesh(s.geo, mat));
    scene.add(g);
    return { s, g };
    });
  scene.add(loco);
  const rg = new Paper(4);
  rg.box(-.56, .56, -.03, .03, -.018, .018);
  const lever = [1, -1].map((z) => { const m = Mesh(rg.geo(), current);
    m.userData.z = z;
    loco.add(m);
    return m; });
  const GO = [[-.72, .25], [-.2, .25], [.32, .25], [.76, .15]], iw = new THREE.InstancedMesh(wheel(), current, 16);
  iw.castShadow = iw.receiveShadow = true;
  iw.frustumCulled = false;
  scene.add(iw);
  const m = new M4(), n = new M4(), r = new M4(), sk = new M4(), PLACE = [new M4(), new M4(), new M4()], yq = new M4();
  const o = {
    loco, wagons: V.map((v) => v.g), places: PLACE, mat,
    // H.x: front of the train; lie: 0 a sheet standing in the envelope, 1 on the rails
    update(H, s) {
      const f = H.lf, view = f > .001; L.update([+f.toFixed(3)]); loco.visible = view; const sway = Math.min(1, Math.abs(H.vx) / 4), g = ease(.45, .85, f);
      axisMatrix(H.x - LOCO - .72, H.x - LOCO + .32, PLACE[0], true);
      if (H.locoLie < 1) PLACE[0].multiply(lie(H.locoLie, yq, 1));
      loco.matrixAutoUpdate = false;
      loco.matrix.copy(PLACE[0]).multiply(n.makeTranslation(0, .008 * sway * Math.sin(H.x * 7.3), 0)).multiply(r.makeRotationX(.008 * sway * Math.sin(H.x * 4.1)));
      const shrink = Math.max(.001, H.shrink ?? 1); if (shrink < 1) loco.matrix.multiply(sk.makeScale(shrink, shrink, shrink));
      const cq = ease(.35, .6, f);
      for (const q of [lamp, resolve]) q.scale.setScalar(Math.max(.001, cq));
      lamp.material.color.setRGB(1.2 + 3.4 * H.lamp, 1.1 + 2.6 * H.lamp, .9 + 1.4 * H.lamp);
      resolve.position.y = lamp.position.y = .5 + .4 * ease(0, .4, f);
      V.forEach((v, i) => { const a = H.vf[i], c = H.x - lerp(LOCO, WAGON[i], H.vs[i]);
        v.g.visible = a > .001 || view;
        v.s.update([+a.toFixed(3)]);
        axisMatrix(c - .42, c + .42, PLACE[i + 1], true);
        if (H.wagonLie[i] < 1) PLACE[i + 1].multiply(lie(H.wagonLie[i], yq, 2 + i));
        v.g.matrixAutoUpdate = false;
        v.g.matrix.copy(PLACE[i + 1]).multiply(r.makeRotationX(.012 * sway * Math.sin(H.x * 5.2 + i * 2)));
        if (shrink < 1) v.g.matrix.multiply(sk.makeScale(shrink, shrink, shrink)); });
      let k = 0;
      const put = (base, x, R, z, fo) => { m.copy(base).multiply(n.makeTranslation(x, lerp(.44, R, fo), z * lerp(.6, 1, fo))).multiply(r.makeRotationX(PI / 2 * (1 - fo) * Math.sign(z))).multiply(r.makeRotationZ(-H.x / R + x * 9)).multiply(sk.makeScale(R, R, Math.max(.05, R * 1.05)));
        iw.setMatrixAt(k++, m); };
      for (const z of [1, -1]) for (const [x, R] of GO) put(loco.matrix, x, R, z * .45, view ? g : 0);
      V.forEach((v, i) => { const fo = ease(.4, .9, H.vf[i]);
        for (const z of [1, -1]) for (const x of [-.42, .42]) put(v.g.matrix, x, .175, z * .45, fo);
        });
      iw.visible = view;
      iw.instanceMatrix.needsUpdate = true;
      for (const q of lever) { const b = -H.x / .25;
        q.position.set(-.2 + Math.cos(b) * .1, .25 + Math.sin(b) * .1, q.userData.z * .525);
        q.scale.set(1, 1, 1);
        q.visible = g > .98; }
    },
  };
  // the pile stands in the envelope with its lower edge on the ground, then lies back onto the rails
  const E = new THREE.Euler(), P = new THREE.Vector3(), QQ = new THREE.Quaternion(), S = new THREE.Vector3();
  function lie(u, m, layer) { const a = PI / 2 * (1 - u), h = lerp(.82, 1, u), e = 1 - u;
    P.set(0, e * 1.02 + Math.sin(u * PI) * .4, -.68 * e + .02 * layer * e);
    QQ.setFromEuler(E.set(a, 0, 0));
    return m.compose(P, QQ, S.setScalar(h)); }
  return o;
}
