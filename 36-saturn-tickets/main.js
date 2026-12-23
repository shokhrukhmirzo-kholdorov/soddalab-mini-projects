// Two tickets to Saturn: showing, hall, a pair of seats, the flight, the opened screen, another planet
import * as THREE from 'three';
import { runScene, LANG } from '../shared/engine.js';
import { ease, lerp, keys } from '../shared/utils.js';
import { U } from './materials.js';
import { buildSky } from './sky.js';
import { H, B, D, TOTAL, CLEAN, action, updateState } from './state.js';
import { buildHall } from './hall.js';
import { SEATS } from './seats.js';
import { buildProjector, LENS } from './projector.js';
import { buildRay, buildStripe, buildIz } from './light.js';
import { buildScreen, EK } from './screen.js';
import { buildPlanet } from './planet.js';
import { buildFlight } from './flight.js';
import { cameraTally, putCamera, hallFrameOf, PR, SLOW } from './camera.js';
import { buildUi } from './ui.js';
import { TEXT } from './text.js';
import { TOTAL_SEAT, seatName, seatNumber, MANY } from './data.js';

const T = TEXT[LANG]; document.title = T.name;
const ui = buildUi(T, action), grad = Math.PI / 180;
window.__page = () => ({ v: B.v, manual: B.manual, waiting: B.waiting, showing: H.showing?.id ?? null, chosen: H.chosen.map(seatName), message: H.message?.variety ?? null, phase: ui.phase(), shader: window.__shader?.() });

await runScene({
  total: TOTAL, cover: 32, background: 0x020807, exposure: 1.02,
  cam: { halfw: 2.3, dist: 10, mintg: .345, near: .12, far: 520, parallax: SLOW ? false : [.16, .10] },
  environment: { sky: 0x06100e, power: .55, soft: .03, cards: [[9, 7, 0xffd9a0, 6, -11, 7, 7], [16, 5, 0x6f9080, 1.0, 0, 13, -4], [6, 10, 0x688676, .9, 13, 2, -5], [14, 6, 0xffb768, 2.2, 0, 3, -14], [20, 20, 0x140c08, .6, 0, -13, 0], [3, 9, 0xfff0d8, 5, 11, 5, 9], [18, 8, 0x2a201a, 1.0, 0, 3, 15]] },
  bloom: [.30, .55, 1.15], dof: { power: .24, max: .0062 }, color: { vignette: .30, contrast: .16, saturation: 1.06, grain: .014, aberration: .005 }, warmup: [2.6, 8, 13, 19, 23.6, 32],
  async build({ scene, renderer, Q }) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    scene.add(buildSky(renderer, Q));
    // the number of lights never changes, only their power
    const sun = new THREE.DirectionalLight(0xffd2a0, 1), sc = sun.shadow.camera, hemi = new THREE.HemisphereLight(0x5f9a80, 0x2a1810, .4), n1 = new THREE.PointLight(0xffb45e, 0, 9, 1.7), n2 = new THREE.PointLight(0xffd7a4, 0, 34, 1.5);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(Q.shadow); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 2; scene.add(sun, sun.target, hemi, n1, n2);
    const hall = buildHall(scene, Q), pro = buildProjector(scene, Q), ray = buildRay(scene, Q), draw = buildStripe(scene, Q), screen = buildScreen(scene, Q), planet = buildPlanet(scene, Q), flight = buildFlight(), trails = buildIz(scene, Q, MANY);
    const ekM = new THREE.Vector3(0, EK.y, EK.z), qx = new THREE.Quaternion(), yo = ekM.clone().sub(PR).normalize(), focal = new THREE.Vector3(), lin = new THREE.Vector3(), W = new THREE.Vector3(), Point = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), zz = new THREE.Vector3(), yy = new THREE.Vector3(), mm = new THREE.Matrix4();
    // the +x axis points to the screen, the top stays upright
    zz.crossVectors(yo, Y).normalize(); yy.crossVectors(zz, yo); mm.makeBasis(yo, yy, zz); qx.setFromRotationMatrix(mm);
    pro.G.position.copy(PR).addScaledVector(yy, -.10); pro.G.quaternion.copy(qx); lin.copy(PR).addScaledVector(yo, LENS); ray.G.position.copy(lin); ray.G.quaternion.copy(qx);
    const N0 = U.uN.value.clone(), OLD = new THREE.Vector3(0, 0, -1), qs = new THREE.Quaternion();
    let upright = true, w = 1, h = 1, dropK = 0, cam = null, zk = null, zkK = '', sxK = 0;
    window.__shader = () => renderer.info.programs.length;
    window.__top = (x, y) => { const r = new THREE.Raycaster(); r.setFromCamera({ x: x / w * 2 - 1, y: 1 - y / h * 2 }, cam); return hall.top(r.ray); };   // for tests: number of the armchair at this point
    window.__seat = (name) => { const j = SEATS[seatNumber(name)], p = new THREE.Vector3(j.x, j.y + 1.0, j.z).project(cam); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h }; };   // for tests: head of the armchair on the screen

    return {
      resize() { w = innerWidth; h = innerHeight; upright = h > w; ui.resize(w, h); },
      update(s) {
        const v = updateState(s), { wave, camera, live, clock } = s; U.uClock.value = clock; cam = camera;
        flight.update(v, H, live, B.dt, wave); const gone = v > 25.6 && v < TOTAL - .4, present = v > D.takeSeats + .1 && v < CLEAN;
        const pxT = h / 2 / Math.tan(camera.fov * grad / 2), zk2 = `${w}|${h}|${pxT.toFixed(1)}`; if (zkK !== zk2) { zkK = zk2; zk = hallFrameOf(pxT, ui.freeArea()); }
        sxK = live ? sxK + ((upright && H.plan ? 1 : 0) - sxK) * (1 - Math.exp(-B.dt * 6)) : 0; if (sxK < .001) sxK = 0; const o1 = ease(0, 1, sxK);
        const K = cameraTally(v, { hall: zk, plan: o1, house: flight.house, flyers: flight.center, quantity: flight.quantity, arc: flight.arc, width: flight.width, low: h <= 520, eye: present ? flight.eye : flight.center }, upright, wave); putCamera(camera, K);
        camera.zoom = K.z; const m = ui.center(v, zk, o1); camera.setViewOffset(w, h, (.5 - m.x) * w, (.5 - m.y) * h, w, h); camera.updateMatrixWorld();
        const tg = Math.tan(camera.fov * grad / 2) / K.z; U.uPx.value = 2 * tg / renderer.domElement.height;

        // Saturn: behind the screen in the hall; on the planet it fills the horizon
        const ekQ = -Math.atan2(1 - zk.d * Math.sin(zk.p) - EK.y, 3.4 + zk.d * Math.cos(zk.p) - EK.z) / grad, zq = lerp(ekQ, -3.8, o1), zs = upright ? [8, zq + 2, 3] : h <= 520 ? [10.5, zq + .5, 3.2] : [12, zq + 2.5, 3.8], S = [[0, 11, 2, 4], [4, ...zs], [10.4, ...zs], [15, 9, 5, 4.6], [18.2, upright ? .2 : 1, 3.6, upright ? 4.6 : 5.2], [20.6, upright ? 0 : .4, 3.2, upright ? 4.7 : 5.4], [23, 4, 5, upright ? 6.5 : 8.6], [27, 5, 14, upright ? 9 : 14], [30, upright ? 2 : 6, upright ? 13.5 : 17.5, upright ? 8.8 : 15.5], [36, upright ? 2 : 6, upright ? 13.5 : 17.5, upright ? 8.8 : 15.5], [36.3, 11, 2, 4], [38, 11, 2, 4]].map((q) => [q[0], q.slice(1)]);
        const sq = [0, 1, 2].map((i) => keys(v, S.map(([t, a]) => [t, a[i] * grad]))); U.uS.value.set(Math.sin(sq[0]) * Math.cos(sq[1]) * 10, Math.sin(sq[1]) * 10, -Math.cos(sq[0]) * Math.cos(sq[1]) * 10, Math.sin(sq[2]) * 10); U.uN.value.copy(N0).applyQuaternion(qs.setFromUnitVectors(OLD, W.set(U.uS.value.x, U.uS.value.y, U.uS.value.z).normalize()));
        const come = ease(21.2, 22.8, v) * (v < 36.2 ? 1 : 0); U.uHaze.value = come * .97; U.uStarN.value = lerp(1, .55, come);

        // projector and beam
        const side = ease(D.showing + .05, D.showing + .5, v) * (1 - ease(24, 25, v)), beam = keys(v, [[0, 0], [D.showing + .05, 0], [2.6, 11], [3.6, 13], [5.4, 37], [TOTAL, 37]]); pro.G.visible = v < 6 || v > 36; pro.G.position.copy(PR).addScaledVector(yy, -.10).add(W.set(0, 9, 5).multiplyScalar(v < 30 ? ease(3.9, 5.9, v) : 0));   // passes above the camera, so it does not hide the hall
        pro.update(v / TOTAL * Math.PI * 2, ease(1, 4, v) * Math.PI * 2 + (live ? clock * .5 : 0), .06 + .94 * side + .02 * Math.sin(clock * 40) * side);
        const narrow = ease(3.4, 5.4, v); ray.U.uLength.value = Math.max(.01, beam); ray.U.uPower.value = side * lerp(1, .22, ease(3.9, 5.8, v)) * (1 - ease(16, 18.5, v)); ray.U.uTan.value = lerp(.36, EK.w / 36, narrow); ray.U.uTanY.value = lerp(.36, EK.h / 36, narrow); ray.U.uFrom.value = lerp(-9, 15, ease(4.4, 5.9, v)); ray.U.uKi.value = lerp(1, 2.4, narrow); ray.U.uTime.value = clock * .8 + v * .9; ray.U.uPxN.value = s.px * K.z; ray.G.visible = side > .001 && v < 19;
        dropK = ease(4.7, 5.7, v); screen.update(v, clock, dropK);

        hall.update(v, H, present ? flight.flyers : null, gone, camera); planet.update(v, clock, come, gone);
        draw.u.uK.value = ease(16.2, 17.6, v) * (1 - ease(21.8, 22.8, v)) + ease(23.6, 24.6, v) * (1 - ease(26, 27.4, v)) * .7; if (SLOW) draw.u.uK.value *= .25; draw.u.uV.value = clock * .5 + v * .5; draw.u.uZ.value = camera.position.z; draw.o.visible = draw.u.uK.value > .001;
        const ik = ease(15.5, 16.8, v) * (1 - ease(21, 22.1, v)); trails.forEach((z, k) => { z.o.visible = ik > 0 && k < H.chosen.length; if (z.o.visible) { z.u.uK.value = ik; flight.trail(v, k, z.u.uPath.value); } });

        // lighting
        const onPlanet = ease(23, 26, v) * (1 - ease(35.4, 36.1, v)), take = H.gold.reduce((a, b) => Math.max(a, b), 0), first = 1 - ease(3.8, 6, v) + ease(36, 37, v);
        sun.intensity = keys(v, [[0, 2.3], [4, 2.3], [7, 2.6], [10, 2.4], [11.5, .75], [15, .75], [18, 1.7], [22.5, 1.7], [26, 5.2], [35.4, 5.2], [36.2, 2.3], [TOTAL, 2.3]]); hemi.intensity = lerp(.55, 1.15, onPlanet) * (1 - .45 * ease(10.5, 12, v) * (1 - ease(15, 17, v))); scene.environmentIntensity = lerp(lerp(.8, 1.0, first), .75, onPlanet);
        const aim = v < 9 || v > 36 ? (v > 36 ? PR : W.set(0, .8, 1).lerp(PR, first)) : v < 15 ? flight.house : flight.center, R = keys(v, [[0, 2.6], [3.6, 2.6], [5.6, 13], [10, 12], [12.6, 4], [15, 4], [17, 9], [24, 9], [28, 11], [36, 11], [36.3, 2.6], [TOTAL, 2.6]]);
        sun.target.position.copy(aim); sun.position.copy(aim).add(focal.set(-14, 11 - 2.5 * onPlanet, 10 - 8.5 * onPlanet).multiplyScalar(1.6)); if (Math.abs(sc.right - R) > .03) { Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 70 }); sc.updateProjectionMatrix(); }
        if (v < 6 || v > 36) { n1.position.copy(lin).addScaledVector(yo, .55); n1.position.x += .5; n1.intensity = 5 * side * (v < 6 ? 1 - ease(4.6, 5.9, v) : 1); n1.color.set(0xffb45e); }
        else if (v < 15.2) { n1.position.copy(flight.house).add(Point.set(-Math.sin(flight.arc) * -.42, 1.28, Math.cos(flight.arc) * .42)); n1.intensity = 2.6 * take * ease(D.pair, D.pair + 1, v); }
        else { n1.position.copy(flight.center).add(Point.set(0, lerp(-.3, .9, onPlanet), lerp(1.1, 1.9, ease(20.8, 22.4, v)))); n1.intensity = lerp(6.5, 1.7, ease(20.8, 22.6, v)); }
        n2.position.set(0, EK.y - .6, EK.z + 3.4); n2.intensity = lerp(0, 60, dropK) * (1 - .4 * ease(16, 18, v)) * (1 - ease(24, 25.4, v));
        focus(v, camera); ui.update(v, H, B, zk);
        const yk = ease(D.pair + .8, D.pair + 1.8, v) * (1 - ease(D.takeSeats, D.takeSeats + .3, v));
        ui.tag(yk > 0 ? H.chosen.map((i) => { const j = SEATS[i]; W.set(j.x, j.y + 1.16, j.z).project(camera); return { x: (W.x + 1) / 2 * w, y: (1 - W.y) / 2 * h, m: seatName(i), k: yk * H.gold[i] }; }) : []);
      },
      focus: () => focal,
      press(b) {
        if (B.v < 5 || B.v > D.takeSeats + .1 || !H.showing) return false; const i = hall.top(b.ray); if (i < 0) return false; if (i >= TOTAL_SEAT) action.closed(); else action.toggle(i); return true;
      },
    };
    function focus(v, camera) {
      if (v < 4.2 || v > 36.2) focal.copy(PR); else if (v < D.pair) focal.set(0, 1, 1).lerp(PR, 1 - ease(4.2, 5.8, v)); else if (v < 15.2) focal.copy(flight.house).add(W.set(0, .7, 0)).lerp(Point.set(0, 1, 1), 1 - ease(D.pair, 12, v));
      else if (v < 20.8) focal.copy(flight.center); else if (v < 27) focal.copy(flight.center).lerp(Point.set(camera.position.x, camera.position.y, camera.position.z - 11), ease(20.8, 22.4, v)); else focal.copy(Point.set(camera.position.x, camera.position.y, camera.position.z - 11)).lerp(W.copy(flight.center), ease(27, 29, v));
    }
  },
});
