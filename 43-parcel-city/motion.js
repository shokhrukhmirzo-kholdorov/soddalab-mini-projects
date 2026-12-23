// Things that move: the van, the cart, the boxes on the belt, the turquoise trail and the tiny box
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';
import { giftK, largeK, departureK, SWAP } from './script.js';
import { bending } from './materials.js';
import { buildCar, buildCart } from './van.js';
import { onTheWay, izGeo } from './path.js';
import { beltPoint, WAREHOUSE } from './warehouse.js';
import { THRESHOLD } from './door.js';
import { Assembly, box01 } from './assembly.js';

export const GROUND = .3;                       // the upper surface of the city board
const PILE = .72, TINY = .028, VAN = .46;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// the way of the van from the city down to the table, its parking spot and its departure
const PARKING_SPOT = V3(-2.35, 0, 3.95);
const FALL = new THREE.CatmullRomCurve3([
  [1.93, GROUND, 1.12], [2.3, GROUND, 1.2], [2.52, GROUND, 1.55], [2.42, GROUND, 2.0], [1.95, GROUND, 2.6], [.6, .33, 3.7], [-1.0, .3, 4.75],
  [-2.7, .05, 5.15], [-3.9, 0, 4.8], [-4.1, 0, 4.1], [-3.4, 0, 3.75], [-2.35, 0, 3.95], [-1, 0, 5], [2, 0, 7.2], [8, 0, 12]].map((p) => V3(...p)));
FALL.arcLengthDivisions = 600;
const STOPPING = (() => {
  let most = 9, u = 0;
  for (let i = 300; i < 900; i++) { const d = FALL.getPointAt(i / 1000).distanceTo(PARKING_SPOT); if (d < most) { most = d; u = i / 1000; } }
  return u;
})();

export function buildMotion({ M, PG, SH, tiny }) {
  const trail = izGeo(), izO = new THREE.Mesh(trail.geo, M.mat); izO.frustumCulled = false; SH.add(izO);
  const van = buildCar(M), cart = buildCart(M);
  van.group.matrixAutoUpdate = cart.matrixAutoUpdate = false; PG.add(van.group); SH.add(cart);
  const kg = new Assembly().add(box01(.075, .055, .07), 'cardboard').geo(), conveyor = Array.from({ length: 5 }, () => {
    const o = new THREE.Mesh(kg, M.mat); o.castShadow = o.receiveShadow = true; o.customDepthMaterial = M.shadow; o.matrixAutoUpdate = false; SH.add(o); return o;
  });
  const a = V3(), b = V3(), n = V3(), yo = {}, q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4(), curve = new THREE.Matrix4(), placeM = new THREE.Matrix4(), vanJ = V3();
  let izU = 0;

  // an object lies down together with the city: exactly the same shift as in the shader
  const put = (o, k, z0) => {
    const f = bending(z0, k); curve.set(1, 0, 0, 0, 0, Math.cos(f), 0, 0, 0, Math.sin(f), 1, 0, 0, 0, 0, 1);
    o.matrix.multiplyMatrices(curve, m); o.matrixWorldNeedsUpdate = true;
  };
  const setPose = (x, y, z, rx, ry, rz, s) => m.compose(a.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YZX')), b.setScalar(s));

  function car(v, u, kS) {
    if (v < 28.3) {
      const w = Math.max(1, u); onTheWay(w, yo); setPose(yo.x, yo.y + .006, yo.z, 0, yo.corner, yo.slanted, VAN);
      van.spin((w - 1) * 9); put(van.group, kS, yo.z); van.group.matrix.premultiply(placeM.makeTranslation(0, GROUND, 0)); vanJ.set(yo.x, yo.y + GROUND, yo.z); return;
    }
    const k = departureK(v), w = k <= 1 ? k * STOPPING : STOPPING + (k - 1) * (1 - STOPPING);
    FALL.getPointAt(w, vanJ); FALL.getTangentAt(w, n);
    setPose(vanJ.x, vanJ.y + .006, vanJ.z, 0, Math.atan2(-n.z, n.x), Math.asin(Math.max(-1, Math.min(1, n.y))), VAN * lerp(1, 1.85, ease(.25, .95, k)));
    van.spin(w * 32); van.group.matrix.copy(m); van.group.matrixWorldNeedsUpdate = true;
  }

  function tinyBox(v) {
    tiny.visible = v > 24.75 && v < SWAP; if (!tiny.visible) return;
    const k = giftK(v); b.copy(THRESHOLD); b.y += GROUND; a.set(1.98, GROUND + .1, 1.0).lerp(b, k); a.y += Math.sin(k * Math.PI) * .09;
    if (largeK(v) <= 0) { tiny.position.copy(a); tiny.scale.setScalar(TINY * Math.max(.05, ease(24.7, 25, v))); tiny.rotation.y = lerp(-.7, -.12, k); return; }
    // rises from the threshold, grows to its real size, lands on the folded cardboard and then covers it
    const y = keys(v, [[28.5, b.y], [29.6, 2.4], [30.9, 3.1], [31.7, 3.0], [32.7, PILE], [34.5, PILE], [35.05, 2.75], [35.75, 2.75], [36.4, 0]]);
    const side = ease(28.7, 31, v), layer = ease(28.9, 31.9, v);
    tiny.position.set(lerp(b.x, 0, side), y, lerp(b.z, 0, side));
    tiny.scale.setScalar(Math.exp(lerp(Math.log(TINY), Math.log(1.003), layer)));
    // the falling lid is wider than the lower box by the thickness of the cardboard and returns to its own size once it is shut
    { const wide = .021 * ease(34.6, 35.05, v) * (1 - ease(36.4, 36.449, v)); tiny.scale.x += wide; tiny.scale.z += wide; }
    tiny.rotation.y = lerp(-.12, 0, layer) - Math.sin(side * Math.PI) * .5;
  }

  return {
    van: vanJ, vanObj: van.group, trailShare: () => izU,
    update({ v, E, kS, clock, closed }) {
      car(v, E.u, kS); van.group.visible = !closed && v < SWAP; tinyBox(v);
      const u = E.u, head = Math.max(0, u < 1 ? u - .02 : u); izU = Math.floor(head / 3 * trail.N) / trail.N;
      izO.geometry.setDrawRange(0, Math.round(izU * trail.N) * trail.step); izO.visible = izU > 0;
      onTheWay(Math.min(.999, u), yo); setPose(yo.x, .006, yo.z, 0, yo.corner, 0, .17); put(cart, kS, yo.z);
      conveyor.forEach((o, i) => {
        const p = (clock / 38 * 6 + i / 5) % 1, slanted = beltPoint(p, n), s = ease(0, .06, p) * (1 - ease(.94, 1, p));
        setPose(n.x, n.y, n.z, slanted, 0, 0, Math.max(.01, s)); put(o, kS, WAREHOUSE.z);
      });
    },
  };
}
