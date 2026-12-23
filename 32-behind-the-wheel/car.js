// The car as a whole: three layers (body, cabin, chassis with wheels), a tiny copy beyond the windshield, and picking with a ray.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { materials } from './material.js';
import { buildCarBody } from './car-body.js';
import { buildWheel, makeWheel, placeBlade, BLADE } from './wheel.js';
import { buildCabin, makeCabin, STEERING_WHEEL } from './cabin.js';
import { buildChassis } from './chassis.js';
import { G_OLD, G_BACK, G_R, G_Z } from './shape.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TT = Math.PI * 2;
const TINY = { size: .95, x: -12.4 };

export function buildCar(scene, Q) {
  const M = materials(), K = buildCarBody(Q.low ? .66 : .88), GG = buildWheel(Q.low), SQ = buildCabin(Q.low);
  const carBody = new THREE.Group(), chassisGroup = new THREE.Group(), tiny = new THREE.Group();
  scene.add(carBody, chassisGroup, tiny);
  const add = (g, m, parent, shadow) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; parent.add(o); return o; };
  const lacquer = add(K.lacquer, M.lacquer, carBody, true), innermost = add(K.innermost, M.innermost, carBody, true), pane = add(K.pane, M.pane, carBody, false);
  innermost.castShadow = false; pane.renderOrder = 3;
  const cabin = makeCabin(SQ, M.leather); scene.add(cabin.g);
  const frame = add(buildChassis(), M.part, chassisGroup, true), G = [], mg = [];
  for (const x of [G_OLD, G_BACK]) for (const s of [1, -1]) {
    const g = makeWheel(GG, M.part);
    g.g.position.set(x, G_R, s * G_Z(x)); g.g.rotation.y = s < 0 ? Math.PI : 0;
    g.sup.rotation.z = (x < 0) === (s > 0) ? .28 : Math.PI - .28;
    chassisGroup.add(g.g); G.push({ ...g, s, old: x < 0 });
  }
  // the tiny copy: the same geometry, far away and small
  for (const o of [lacquer, pane]) { const q = new THREE.Mesh(o.geometry, o === lacquer ? M.tiny : o.material); q.renderOrder = o.renderOrder; tiny.add(q); }
  for (const g of G) {
    const q = makeWheel(GG, M.part, false);
    q.g.position.copy(g.g.position); q.g.rotation.copy(g.g.rotation); tiny.add(q.g); mg.push({ ...q, s: g.s });
  }
  tiny.scale.setScalar(TINY.size); M.tiny.envMap = scene.environment; M.tiny.envMapIntensity = 2.3;
  // while the body is closed, the cabin and the frame are drawn for the main camera only: they do not show in reflections and shadows anyway
  const innermostPart = [frame]; cabin.g.traverse((o) => { if (o.isMesh) innermostPart.push(o); });
  const shaded = innermostPart.map((o) => o.castShadow); let closed = null;
  function innermostLayer(y) { if (y === closed) return; closed = y; innermostPart.forEach((o, i) => { o.layers.set(y || o === cabin.thread ? 1 : 0); o.castShadow = !y && shaded[i]; }); }
  for (const g of G) g.hub.layers.set(1);

  const y = { carBody: 0, tub: 0 }, Q3 = [new THREE.Box3(), new THREE.Box3(), new THREE.Box3()], _p = V(0, 0, 0), _q = V(0, 0, 0);
  const screen = (p, c) => { _p.copy(p).project(c); return [Math.round((_p.x + 1) / 2 * innerWidth), Math.round((1 - _p.y) / 2 * innerHeight)]; };
  let duplicate = null;

  return {
    M, GG, y,
    // the small tunnel in the wheel ends in the very same cabin
    toTunnelDuplicate(tg) {
      duplicate = new THREE.Group(); duplicate.matrixAutoUpdate = false; duplicate.matrix.copy(tg.matrixWorld).invert();
      const s = cabin.g.clone();
      s.traverse((o) => { o.castShadow = false; if (o.isInstancedMesh) o.visible = false; }); duplicate.add(s);
      for (const o of [innermost, lacquer]) duplicate.add(new THREE.Mesh(o.geometry, o.material));
      tg.add(duplicate);
    },
    update({ v, h, w, active, hovered, st, age }) {
      // heights of the layers: they make room for the selected one
      y.carBody = 1.74 * h.carBody + 1.05 * w[1] + .45 * w[2]; y.tub = .74 * h.tub + .35 * w[2];
      const float = Math.sin(v * .9) * .012;
      carBody.position.y = y.carBody + float * h.carBody; cabin.g.position.y = y.tub - float * h.tub;
      // when the camera is inside, hidden parts that would block the way are not drawn
      const night = h.real && v < 26.3, disc = v > 12.7 && !h.real;
      innermostLayer(h.carBody < .001 && !h.deepInside); cabin.thread.visible = h.deepInside || h.carBody > .001;
      frame.visible = !night && !disc; cabin.g.visible = !(v > 13.2 && !h.real); duplicate.visible = !h.real && v > 12.6;
      const spin = -ease(9.2, 14.6, v) * TT * .75 - h.carBody * TT * .5 * ease(28, 31, v) - ease(4.4, 7.6, v) * TT * .30 * (1 - h.end) - h.end * TT * .30;
      G.forEach((g, i) => {
        g.g.visible = !(night && !g.old) && !(disc && i === 1); g.ay.rotation.z = spin * g.s;
        placeBlade(g.blade, i ? 0 : h.open); placeBlade(g.hub, i ? 0 : ease(.18, 1, h.open), .425, .012);   // only the front left wheel has the iris
      });
      // tiny car: comes in from the side, stops in the middle and drives away
      const u = h.tiny, z = u < .5 ? lerp(-14, 0, u * 2) : lerp(0, 14, u * 2 - 1), mid = ease(.2, .5, u) * (1 - ease(.5, .8, u));
      const turn = Math.PI / 2 - .22 * Math.sin((v - 23.6) * .8) * mid + (age < 1.6 ? ease(0, 1.6, age) * TT : 0);
      tiny.visible = h.deepInside && v > 21.1 && u > .001 && u < .999;
      tiny.position.set(TINY.x, 0, z); tiny.rotation.y = turn;
      for (const g of mg) g.ay.rotation.z = -z / (G_R * TINY.size) * g.s;
      if (tiny.visible) { st.U.uTagP.value.set(TINY.x, z, turn, TINY.size); st.U.uTag.value = 1; } else st.U.uTagP.value.set(0, 0, 0, 1);
      Q3[0].set(V(-2.25, y.carBody + .22, -.95), V(2.2, y.carBody + 1.24, .95));
      Q3[1].set(V(-1.2, y.tub + .22, -.86), V(1.15, y.tub + 1.06, .86));
      Q3[2].set(V(-1.85, 0, -1.0), V(1.78, .78, 1.0));
      // the edge of the selected or hovered layer lights up
      const yo = (i) => Math.max(active === i ? .45 * w[i] : 0, hovered === i ? .9 : 0);
      M.lacquer.userData.chosen.value = yo(0); M.leather.userData.chosen.value = yo(1); M.part.userData.chosen.value = yo(2);
    },
    checkRay(ray) {
      let e = -1, d = 1e9;
      Q3.forEach((b, i) => { if (ray.intersectBox(b, _q)) { const m = _q.distanceTo(ray.origin); if (m < d) { d = m; e = i; } } });
      return e;
    },
    rayCar(ray) {
      if (ray.direction.z < 0 && ray.distanceToPoint(_q.set(G_OLD, G_R, .9)) < .36) return 'carWheel';
      return ray.intersectBox(Q3[0], _q) || ray.intersectBox(Q3[2], _q) ? 'carBody' : null;
    },
    tinyRay: (ray) => tiny.visible && ray.distanceToPoint(_q.set(tiny.position.x, .5, tiny.position.z)) < 1.5,
    tinyScreen: (c) => tiny.visible ? screen(V(tiny.position.x, .5, tiny.position.z), c) : null,
    layerScreen: (c) => [V(-1.2, y.carBody + .62, .8), V(0, y.tub + .55, .7), V(G_OLD, .4, .95)].map((p) => screen(p, c)),
    // left and right edges of the car on the screen, from the points of the body
    edge(c) {
      const P = K.lacquer.attributes.position; let a = 1e9, b = -1e9;
      for (let i = 0; i < P.count; i += 97) { _p.fromBufferAttribute(P, i); _p.y += y.carBody; _p.project(c); a = Math.min(a, _p.x); b = Math.max(b, _p.x); }
      return [(a + 1) / 2, (b + 1) / 2];
    },
    // the figures on the card come from the model itself
    value(lang) {
      const b = new THREE.Box3().setFromBufferAttribute(K.lacquer.attributes.position), m = (x, n) => x.toFixed(n).replace('.', lang === 'en' ? '.' : ',');
      return [
        [m(b.max.x - b.min.x, 2) + ' m', m(b.max.y, 2) + ' m', m(4.5, 1) + ' mm'],
        [2, Math.round((STEERING_WHEEL.r * 1.03 + .0165) * 2000) + ' mm', SQ.seam.length + 72],
        [Math.round(G_R * 2000) + ' mm', BLADE, 6]];
    },
  };
}
