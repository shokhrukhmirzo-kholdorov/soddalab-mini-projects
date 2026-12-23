// Assembling the room: objects, three kinds of central furniture and the light sources
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { Batch, place } from './geometry.js';
import { uberMat, U } from './material.js';
import { armchair, throwBlanket, throwPillow, sideTable, coffeeTable, carpet } from './furniture.js';
import { buildCat } from './cat.js';
import { shell, shelving, shelf } from './room.js';
import { bed, desk } from './other-rooms.js';
import { bakeScenery, skyMat, buildWindow, OU } from './sky.js';
import { chandelierCasing, chandelierFilament, CHANDELIER } from './chandelier.js';
import { buildBase, buildGlass, Indoor, LAMP } from './bulb.js';
import { buildRing } from './time-ring.js';
import { buildAirflow } from './airflow.js';

const CAT = [[-.012, .484, .13, -.04, 1.16], [-.42, .512, .13, -.2, 1.1], [-.33, .764, -.17, .06, 1]];   // where the cat lies in each room: x, y, z, rotation, size

export function buildRoom({ scene, low, Q, mat, sky }) {
  const T = new Batch(3); shell(T); sideTable(T); coffeeTable(T, low); carpet(T, low); chandelierCasing(T); buildBase(T, low); shelf(T, low); shelving(T, low); scene.add(T.mesh(mat));
  const M = [0, 1, 2].map((i) => {
    const g = new THREE.Group(), t = new Batch(20 + i); if (i === 0) { armchair(t); throwBlanket(t, low); throwPillow(t, place(.13, .655, -.145, -.3, -.12, -.16), .36); } else if (i === 1) bed(t, low); else desk(t, low);
    g.add(t.mesh(mat)); scene.add(g); return g;
  });
  const cat = buildCat(mat, low); scene.add(cat); scene.add(buildWindow(sky), chandelierFilament(low), buildGlass(low));
  const inside = new Indoor(scene, low, Q.ms), ring = buildRing(mat), airflow = buildAirflow(low); scene.add(ring.group, airflow.group);
  return {
    inside, ring, airflow,
    center(view, k) {                                     // shown: which room is visible, k: 0..1 how far it is assembled
      const e = lerp(.55, 1, k), m = CAT[view]; M.forEach((g, i) => { g.visible = i === view && k > .004; if (g.visible) g.scale.set(e, Math.max(.002, k), e); });
      U.uRoom.value.set(view === 0 ? k : 0, view === 1 ? k : 0, view === 2 ? k : 0); cat.visible = k > .01; cat.position.set(m[0] * e, m[1] * k, m[2] * e); cat.rotation.y = m[3]; cat.scale.setScalar(Math.max(.001, k * m[4]));
    },
  };
}

// the heavy shaders are prepared on the graphics card while the furniture is computed: the page opens faster
export function shaderWarmup({ scene, renderer, camera, low }) {
  const mat = uberMat(), g = new THREE.BufferGeometry(), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); for (const [n, k] of [['position', 3], ['normal', 3], ['color', 3], ['aQ', 3], ['aT', 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), k));
  const o = new THREE.Mesh(g, mat); o.receiveShadow = o.castShadow = true; const sky = skyMat(), os = new THREE.Mesh(g, sky); scene.add(o, os); renderer.setRenderTarget(rt); const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); const bake = bakeScenery(renderer, low);
  return { mat, sky, async settle() { OU.uMan.value = await bake(); await ready; scene.remove(o, os); g.dispose(); rt.dispose(); } };
}

export function buildBrightness({ scene, low }) {
  const n = low ? 1024 : 2048, grow = new THREE.HemisphereLight(0x5f86d8, 0x2a1a10, .3); scene.add(grow);
  const pane = new THREE.DirectionalLight(0x7fa6ff, 1); pane.position.set(-3.6, 3.4, -4.2); pane.target.position.set(0, .4, 0); pane.castShadow = true; pane.shadow.mapSize.setScalar(n); pane.shadow.bias = -.0006; pane.shadow.normalBias = .035; Object.assign(pane.shadow.camera, { left: -2.8, right: 2.8, top: 2.6, bottom: -2.2, near: .5, far: 10 }); scene.add(pane, pane.target);
  const wing = new THREE.SpotLight(0xffc794, 0, 9, 1.28, .75, 1.7); wing.position.set(CHANDELIER.x + .02, 2.12, CHANDELIER.z + .12); wing.target.position.set(0, 0, .1); wing.castShadow = true; wing.shadow.mapSize.setScalar(n); wing.shadow.bias = -.0008; wing.shadow.normalBias = .018; wing.shadow.radius = 3; Object.assign(wing.shadow.camera, { near: .3, far: 6 }); scene.add(wing, wing.target);
  const point = (color, uz, count, x, y, z) => { const l = new THREE.PointLight(color, 0, uz, count); l.position.set(x, y, z); scene.add(l); return l; };
  const around = point(0xffbd88, 8, 1.5, .1, 1.72, .55), bulbLight = point(0xffb676, 3.2, 1.7, LAMP.m.x, LAMP.m.y + .03, LAMP.m.z), candle = point(0xff8a35, 2.2, 1.8, .8, .6, -1.62);
  const R = (c) => new THREE.Color(c), dayR = R(0xfff0d8), moonR = R(0x7fa6ff), duskR = R(0xc79ad0), warm = R(0xffb27c), cold = R(0x9ab8e8), ground0 = R(0x1a1c26), ground1 = R(0x5a2f14), c = R(0);
  return {
    update(E, day, wave) {
      const L = E.glow * (.12 + .88 * (E.level / 100) ** .95), d = (E.climate - 23) / 5;
      U.uL.value = L; U.uLed.value = E.glow * (.35 + .65 * Math.sqrt(E.level / 100)); U.uCandle.value = 1 + .1 * wave(97) + .07 * wave(61, 1); U.uBreath.value = .0052 * (.5 + .5 * wave(12)); U.uEar.value = .003 * Math.max(0, wave(5)) ** 30;
      wing.intensity = 25 * L; around.intensity = 7 * L; bulbLight.intensity = 1.7 * L; candle.intensity = .5 * U.uCandle.value;
      c.copy(moonR).lerp(duskR, ease(21.2, 20, E.clock) * ease(17, 19.5, E.clock) * .6).lerp(dayR, day); pane.color.copy(c); pane.intensity = lerp(1.9, 5.5, day);
      grow.color.copy(c).lerp(warm, .72 * ease(0, .5, L) * (1 - day * .7)).lerp(d > 0 ? warm : cold, Math.min(.35, Math.abs(d) * .3)); grow.groundColor.copy(ground0).lerp(ground1, ease(0, .4, L)); grow.intensity = lerp(.42, 2.2, day) + .7 * L;
      scene.environmentIntensity = lerp(.2, .75, day) + .42 * L; return L;
    },
  };
}
