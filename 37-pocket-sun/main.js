// Pocket Sun: a solar estimate for the roof of a house on a tiny planet
import { runScene, THREE } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { buildState, TOTAL } from './state.js';
import { instantPower, height, sunPlace, sunDirection, nominal, daily, gap } from './tally.js';
import { cameraSet, VIEW } from './camera.js';
import { G as U } from './materials.js';
import { V3, INVERTER, onRoof, HOUSE } from './size.js';
import { buildPlanet } from './planet.js';
import { buildPlant } from './plant.js';
import { buildTree } from './tree.js';
import { buildHouse } from './house.js';
import { buildPanels, PU } from './panels.js';
import { buildStream } from './stream.js';
import { buildLamp } from './lamp.js';
import { buildSky } from './sky.js';
import { buildUi } from './ui.js';
import { connectCue } from './cue.js';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2, breath = () => new Promise((r) => setTimeout(r));

await runScene({
  total: TOTAL, cover: 32.6, background: 0x16233f, exposure: 1.02, shadow: true, warmup: [12, 25],
  cam: { halfw: 2.2, dist: 10, mintg: .34, near: .1, far: 200, parallax: CALM ? false : [.16, .1] },
  bloom: [.3, .55, 1.35], dof: { power: .22, max: .006 }, color: { vignette: .22, contrast: .16, saturation: 1.06, grain: .014, aberration: .005 },
  environment: { sky: 0x7f9fc8, power: .6, soft: .04, cards: [[26, 26, 0x5d8fd0, 1.1, 0, 15, 0], [9, 5, 0xffffff, 2.2, -11, 7, 6], [7, 4, 0xfff2dc, 2, 11, 6, 4], [30, 8, 0xb8cfe6, 1, 0, 2, -14], [30, 8, 0xc4d6ea, .9, 0, 2, 14], [30, 30, 0x2c3a22, .9, 0, -13, 0]] },

  async build({ scene, renderer, camera, Q, lang, lite }) {
    const B = buildControls({ total: TOTAL }), H = buildState(B), P = buildUi({ lang, H }), I = connectCue({ canvas: renderer.domElement, camera, H, B });
    const ray = new THREE.DirectionalLight(0xffffff, 3); ray.castShadow = true; ray.shadow.mapSize.setScalar(lite ? 1536 : Math.max(2048, Q.shadow)); ray.shadow.bias = -.0005; ray.shadow.normalBias = .012; Object.assign(ray.shadow.camera, { left: -3.7, right: 3.7, top: 3.7, bottom: -3.7, near: 1, far: 18 }); ray.target.position.set(0, -.9, 0); scene.add(ray, ray.target);
    const skyRay = new THREE.HemisphereLight(0xbcd4f2, 0x3a4526, .8); scene.add(skyRay);
    const sky = buildSky({ lite }); scene.add(sky.group); await breath();
    const spotAt = buildPlanet({ lite }); scene.add(spotAt.group); await breath(); scene.add(buildPlant({ Q, lite, cliffs: spotAt.places }).group); await breath();
    const tree = buildTree({ lite }), house = buildHouse({ lite }), panel = buildPanels(), stream = buildStream({ bulbs: house.bulbs, lite }), garden = buildLamp(); scene.add(tree.group, house.group, panel.mesh, stream.group, garden.group); await breath();
    [...garden.place, ...house.bulbs].forEach((p, i) => U.uCh.value[i].set(p.x, p.y, p.z, 0)); U.uCh.value[12].set(INVERTER.x, INVERTER.y + .22, INVERTER.z + .1, 0); U.uCh.value[13].set(1.2, -.12, 1.9, 0);

    let pane = { x: .5, y: .5, w: 1, h: 1 }, ratio = 1, L = { kw: 0, shadow: 0, share: 0 }, el = 0, distance = 10, curtain = null, pk = null, pa = 0; const place = V3(), side = V3(), W = V3(), houseBox = new THREE.Box3(V3(-1.3, 0, -.85), V3(1.3, 1.6, .85)), cutting = V3(), qK = {};
    if (CALM) { curtain = document.createElement('div'); curtain.id = 'curtain'; curtain.style.cssText = 'position:fixed;inset:0;background:#16233f;opacity:0;pointer-events:none'; P.W.before(curtain); }
    // calm mode: the camera does not fly, the view changes behind a curtain
    const calmCamera = (K, dt) => { const b = H.phase(), y = b === 3 || b === 5 ? b : b === 4 ? 4 : 2; if (pk === null) pk = y; if (pk !== y) { pa = Math.min(1, pa + dt / .3); if (pa >= 1) pk = y; } else pa = Math.max(0, pa - dt / .4); curtain.style.opacity = pa.toFixed(2); return Object.assign(K, VIEW(pk, .5)); };

    window.__page = () => ({ v: B.v, manual: B.manual, waiting: H.waiting(), completed: H.completed(), phase: H.phase(), u: H.E.u, height: el, n: H.amount.n, clock: H.amount.clock, nominal: nominal(H.amount.n), daily: daily(H.amount.n, H.amount.clock), gap: gap(H.amount.n, H.amount.clock), opened: H.E.opening, onRoof: H.E.p.filter((q) => q > .97).length, dusk: H.E.dusk, garden: U.uGarden.value, kw: L.kw, shadow: L.shadow, ray: ray.position.clone().sub(ray.target.position).normalize().toArray(), sunDirection: sunDirection(H.E.u).toArray(), sun: I.placeAt(H.E.u), spread: Array.from({ length: 41 }, (_, i) => I.placeAt(i / 40)), house: I.screen(V3(0, .5, .7)), turn: I.turn.az, fewer: { ...H.E.fewer }, program: renderer.info.programs.length });

    return {
      resize({ ratio: A, w, h }) {
        const kw = innerWidth, kh = innerHeight, o = P.pane(); ratio = A; pane = { x: (o.x + o.w / 2) / kw, y: (o.y + o.h / 2) / kh, w: Math.max(.2, o.w / kw), h: Math.max(.2, o.h / kh) };
        camera.setViewOffset(kw, kh, (.5 - pane.x) * kw, (.5 - pane.y) * kh, kw, kh); stream.uPointPx.value = h / (2 * Math.tan(camera.fov * Math.PI / 360));
      },
      update(s) {
        const v = B.update(s), E = H.update(v, B.dt), wave = CALM ? () => 0 : s.wave, T = s.clock / TOTAL; el = height(E.u); sunPlace(E.u, place); sunDirection(E.u, side);
        L = instantPower(E.u, E.p, tree.crowns); L.flank = el > 0 && side.dot(onRoof(0, 0, 1).sub(onRoof(0, 0, 0))) <= 0;
        I.update(B.dt, s.clock, s.live); const K = Object.assign(qK, E.fewer); if (CALM && s.live) calmCamera(K, B.dt); distance = cameraSet(camera, K, I.turn, pane, ratio, Math.tan(camera.fov * Math.PI / 360), wave); camera.updateMatrixWorld();

        // sun: its color, power and direction come from its place on the arc
        const work = H.waiting(), f = (s.clock * .7) % 1, view = s.live && ['sun', 'noon', 'sundown', null].includes(work) ? ease(0, .15, f) * E.spread : 0;
        const color = sky.update({ el, u: E.u, dusk: E.dusk, spread: E.spread, cue: { f, k: view }, col: I.above() ? 1 : 0, camera, wave, place }); sky.time(T * TAU * 6);
        const day = ease(4, 34, el), night = ease(1, -4, el); ray.color.copy(color); ray.position.copy(ray.target.position).addScaledVector(side, 9); ray.intensity = 4.1 * ease(-2.5, 3, el) * lerp(.62, 1, day);
        skyRay.color.copy(U.uTop.value).lerp(U.uHorizon.value, .6); skyRay.intensity = lerp(lerp(1.5, 1.12, day), 1.0, night); scene.environmentIntensity = lerp(lerp(.3, .62, day), .16, night);

        // lights of the house and the garden, energy
        const late = Math.max(ease(12, 4.5, el) * E.dusk, night), bk = Math.max(.16, .34 * (1 - day) * (1 - E.dusk), late), homeGlow = lerp(.62, 1, Math.max(1 - day, E.opening * .7)), white = L.share > .02 ? Math.max(.62, Math.min(1, L.share * 1.3)) : 0;
        U.uT.value = T * TAU; U.uHouse.value = homeGlow; U.uGarden.value = bk * (1 + .05 * wave(23) + .04 * wave(37)); U.uInv.value = lerp(.35, .7, E.opening) + white * E.opening * (.75 + .2 * wave(19));
        for (let i = 0; i < 7; i++) U.uCh.value[i].w = .55 * bk * (1 + .06 * wave(17 + i * 3, i)); for (let i = 7; i < 12; i++) U.uCh.value[i].w = .17 * homeGlow; U.uCh.value[12].w = .1 + .2 * E.opening * (.6 + white); U.uCh.value[13].w = .2 * ease(.3, 1, bk);
        house.opening(E.opening); garden.update(ease(.2, 1, late), wave); PU.uWhite.value = 0; panel.update(E.p, white * Math.max(E.opening, .55 * ease(48, 66, el)), wave); stream.update({ p: E.p, opening: E.opening, wattage: Math.max(white, .0), T: T * 50, state: panel.state });

        const t = ease(.75, 1, E.opening) * ease(3.9, 3.0, Math.exp(K.H)); P.update({ E, L, el, place: [['t-panel', I.screen(onRoof(-.75, .5, .03, W)), t], ['t-inv', I.screen(W.set(INVERTER.x, INVERTER.y - .03, INVERTER.z + .2)), t], ['t-house', I.screen(W.set(-.5, HOUSE.floor - .03, .62)), t]] });
      },
      focus: () => distance * .97,
      press(b) { if (I.wasDragged() || I.active() === 'sun' || !b.ray.intersectBox(houseBox, cutting)) return false; H.opening(!H.isOpen()); return true; },
    };
  },
});
