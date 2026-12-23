// Puts the scene together: globe, mechanism, rings of the three cities, small rings, arms, envelope, room, lights
import * as THREE from 'three';
import { goldMat, cityMat } from './material.js';
import { buildSky } from './sky.js';
import { buildGlobe } from './globe.js';
import { buildMechanism, timeRing, beltGeo, gearWheel } from './mechanism.js';
import { buildRoom } from './observatory.js';
import { buildTashkent } from './tashkent.js';
import { buildTokyo } from './tokyo.js';
import { buildDubai } from './dubai.js';
import { buildSmall } from './small-cities.js';
import { buildEnvelope } from './envelope.js';
import { buildArc, buildSpark, buildDog } from './trails.js';
import { TRIO, EXTRA_CITIES } from './timezones.js';

export function buildWorld({ scene, renderer, Q, lang }) {
  const gold = goldMat(0xe6ac50, .26), open = goldMat(0xf6cd84, .23), weave = goldMat(0xc08438, .32);
  const sky = buildSky({ renderer, Q }); scene.add(sky.mesh);
  const root = new THREE.Group(), globeG = new THREE.Group(); scene.add(root); root.add(globeG);
  const globe = buildGlobe({ Q, gold, skyU: sky.u }), mechanism = buildMechanism({ gold, open, weave }), ring = timeRing({ gold, Q });
  globeG.add(globe.G); root.add(mechanism.G, ring.G);   // the clock ring and the mechanism always stay upright, like a gyroscope
  // golden caps at the poles
  for (const k of [0, 1]) {
    const s = k ? -1 : 1, m = new THREE.Mesh(new THREE.LatheGeometry([[0, .09], [.06, .08], [.09, .03], [.24, .005], [.25, -.03], [0, -.03]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), 32), gold);
    m.scale.y = s;
    m.position.y = s * 1.995;
    if (k) {
      m.rotation.x = 0;
      m.material = goldMat(0xd9983c, .27);
      m.material.side = THREE.BackSide;
    }
    globe.half[k].add(m);
  }
  // three main rings and six small ones
  const BG = beltGeo(Q), LED = new THREE.TorusGeometry(.943, .011, 6, 96).rotateX(Math.PI / 2).translate(0, .012, 0), H = {};
  const course = (id, geo) => {
    const G = new THREE.Group(), M = cityMat(), b = new THREE.Mesh(BG, gold), s = new THREE.Mesh(geo, M.m), l = new THREE.Mesh(LED, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    s.customDepthMaterial = M.d; for (const m of [b, s]) m.castShadow = m.receiveShadow = true;
    G.add(b, s, l); return (H[id] = { G, u: M.u, led: l.material.color, city: s });
  };
  const Q3 = { tashkent: buildTashkent, tokyo: buildTokyo, dubai: buildDubai };
  for (const id of TRIO) root.add(course(id, Q3[id]()).G);
  for (const id of EXTRA_CITIES) root.add(course(id, buildSmall(id)).G);
  // arms: a telescopic pipe and a gear wheel
  const pipe = new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, .5, 0), clay = gearWheel(24, { m: .026, thick: .06, spokes: 5, hub: .07 }).rotateX(Math.PI / 2), T = {};
  for (const id of TRIO) {
    const g = new THREE.Group(), a = new THREE.Mesh(pipe, gold), b = new THREE.Mesh(pipe, open), t = new THREE.Mesh(clay, open), y = new THREE.Mesh(new THREE.SphereGeometry(.13, 24, 16), gold);
    for (const m of [a, b, t, y]) { m.castShadow = m.receiveShadow = true; g.add(m); }
    root.add(g); T[id] = { g, a, b, t, y };
  }
  const room = buildRoom({ gold, canvas: globe.canvas }); scene.add(room.G);
  const envelope = buildEnvelope({ gold: Object.assign(goldMat(0xf0b84e, .42), { metalness: .72, envMapIntensity: 1.2 }), open, lang });
  scene.add(envelope.G);
  const arc = buildArc(), stripe = [buildArc(50), buildArc(50)], trail = buildArc(), detail = buildSpark(Q.amount(240), trail);
  trail.userData.u.uR.value = .03; for (const c of stripe) c.userData.u.uR.value = .013;
  scene.add(arc, ...stripe, trail, detail);
  const point = {}; for (const id of TRIO) { point[id] = buildDog(0x30ff70, 3.2); scene.add(point[id]); }
  const kernel = buildDog(0xffa848, 2.4); root.add(kernel);
  const bulbN = buildDog(0xff9a3c, 2.6); room.G.add(bulbN); bulbN.position.copy(room.bulb); bulbN.scale.setScalar(1.9);
  // lights: their number never changes
  const keyLight = new THREE.DirectionalLight(0xffffff, 2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(Q.shadow);
  keyLight.shadow.bias = -.0005;
  keyLight.shadow.normalBias = .018;
  Object.assign(keyLight.shadow.camera, { left: -5, right: 5, top: 5.2, bottom: -4, near: 1, far: 30 });
  const rimLight = new THREE.DirectionalLight(0xffffff, 1), skyLight = new THREE.HemisphereLight(0xffffff, 0x404040, .5), inside = new THREE.PointLight(0xffa040, 4, 6, 1.6), lampLight = new THREE.PointLight(0xffa050, 0, 13, 1.5);
  scene.add(keyLight, keyLight.target, rimLight, skyLight, inside, lampLight);
  return { sky, root, globeG, globe, mechanism, ring, H, T, room, envelope, arc, stripe, trail, detail, point, kernel, bulbN, keyLight, rimLight, skyLight, inside, lampLight };
}
// light by mood: [key color, power, direction, rim color, power, sky, ground, power, power of the environment]
const C = (h) => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z);
const LABEL = [
  [C(0xffd6b4), 1.7, V(-5, 8, 8), C(0x8f8cff), 1.7, C(0x5a62a8), C(0x5a3420), .6, .5],
  [C(0xa8c4ff), 1.5, V(-6, 9, 7), C(0x6f9cff), 1.6, C(0x2c3f7a), C(0x241a18), .7, .5],
  [C(0xffd9a4), 3.3, V(7, 8, 5), C(0xffc27a), 2.6, C(0x90a8d8), C(0x9a6a40), .85, .8],
  [C(0xd4e0ff), 2.1, V(-6, 10, 7), C(0x9ab8ff), 1.8, C(0x4a5e88), C(0x3a2c20), .7, .66],
  [C(0xfff1da), 3.2, V(6, 11, 8), C(0xbfdcff), 1.5, C(0x9cc4f4), C(0x8a7a60), .95, .85],
];
export function light(D, w, scene) {
  const { keyLight, rimLight, skyLight } = D, q = (o, k) => {
    o.setRGB(0, 0, 0);
    LABEL.forEach((y, i) => {
      o.r += y[k].r * w[i];
      o.g += y[k].g * w[i];
      o.b += y[k].b * w[i];
    });
  }, n = (k) => LABEL.reduce((s, y, i) => s + y[k] * w[i], 0);
  q(keyLight.color, 0); q(rimLight.color, 3); q(skyLight.color, 5); q(skyLight.groundColor, 6);
  keyLight.intensity = n(1); rimLight.intensity = n(4); skyLight.intensity = n(7); scene.environmentIntensity = n(8);
  keyLight.position.set(0, 0, 0);
  LABEL.forEach((y, i) => keyLight.position.addScaledVector(y[2], w[i]));
  keyLight.position.setLength(14);
  rimLight.position.set(3.5, 4, -9);
}
