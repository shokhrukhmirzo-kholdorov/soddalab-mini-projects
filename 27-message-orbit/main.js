// Message Orbit: a station catches three messages, opens one, marks them read together and archives them
import { runScene, THREE } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { buildState } from './state.js';
import {
  TOTAL, T, GATE, putCamera, proximity, faceOn, hologram, dawn, cloudCover, groundShift, aperture
} from './timeline.js';
import { materials } from './materials.js';
import { buildStation } from './station.js';
import { buildPort } from './port.js';
import { buildGround } from './earth.js';
import { buildCapsules, COLOR } from './capsules.js';
import { buildHologram } from './hologram.js';
import { buildArchive } from './archive.js';
import { buildPath } from './trail.js';
import { buildInterface } from './interface.js';
import { buildHolding } from './grab.js';
import { buildSpace } from './space.js';

const D = Math.PI * 2, HALFW = 2.9, DIST = 10, MINTG = .345,
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// free area left by the panel: [left, top, right, bottom]
function field(W, H) {
  if (W / H < .8) return [0, 50, W, H - Math.max(414, H * .46) - 40];
  if (H <= 520) return [0, 36, W - 352, H - 34];
  return [0, 40, W - 428, H - 44];
}

await runScene({
  total: TOTAL, cover: 17.9, background: 0x010205, exposure: 1.06, shadow: true,
  cam: { halfw: HALFW, dist: DIST, mintg: MINTG, near: .15, far: 420, parallax: calm ? false : [.22, .14] },
  environment: (stage, card) => {
    stage.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x05080f, side: THREE.BackSide })
      )
    );
    card(9, 7, 0xe8f0ff, 3.4, -9, 11, 7);
    card(3, 12, 0xbfd6ff, 4.2, -14, 2, -3);
    card(40, 26, 0x1c4f9c, .55, 0, -13, 0);
    card(4, 9, 0xffd2a0, 1.6, 13, 3, 4);
    card(16, 3, 0x9fc4ff, 1.2, 0, 5, -14);
    card(12, 8, 0xdfe8ff, .5, 2, 4, 15);
  },
  bloom: [.34, .55, 1.25], dof: { power: .22, max: .0075 },
    color: { vignette: .26, contrast: .16, saturation: 1.05, grain: .014, aberration: .006 }, warmup: [8, 14, 17.9, 26, 33],
  async build({ scene, camera, renderer, Q, lang }) {
    const B = buildControls({ total: TOTAL, gate: GATE }), H = buildState(B), mat = materials();
    const ground = buildGround({ renderer, Q }), ST = buildStation({ mat }), port = buildPort({ mat });
    ST.G.add(port.G);
    scene.add(ground.G, ST.G);
    const KP = buildCapsules({ scene, Q, mat }), holo = buildHologram(COLOR[0]), archivePod = buildArchive({ mat, colors: COLOR });
    scene.add(holo.G, archivePod.G);

    // light: high moonlight (with shadow), blue reflection from the Earth, rim light from behind, a warm sun at dawn
    const key = new THREE.DirectionalLight(0xeaf1ff, 2.7);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(Q.shadow);
    key.shadow.bias = -.0006;
    key.shadow.normalBias = .025;
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
    const cone = new THREE.DirectionalLight(0x7fb0ff, 1.5), qu = new THREE.DirectionalLight(0xff9a4e, 0),
      hem = new THREE.HemisphereLight(0x25324a, 0x1d56a8, .75);
    cone.position.set(4, 3, -9);
    scene.add(key, key.target, cone, qu, hem);
    const inside = new THREE.PointLight(COLOR[0], 0, 5, 1.7); scene.add(inside);

    const F = buildSpace({ ST, port, archivePod: archivePod.G }), { M, portAxis, portQ } = F;
    const path = buildPath({ f: F.point, n: 260 });
    scene.add(path);
    const tg = { x: .3, y: .3 }, color = new THREE.Color(),
      colors = COLOR.map((c) => new THREE.Color(c)), green = new THREE.Color(0x35e07a),
      red = new THREE.Color(0xff3b30), yellow = new THREE.Color(0xffa347);
    port.M = M; let upright = false, hologramN = 0, resolvedA = 0, glowA = 0, latest = null;

    const I = buildInterface(H, lang), US = buildHolding({ H, B, KP, camera, port, archivePod, canvas: renderer.domElement }),
      labelSpots = [0, 1, 2].map(() => ({ x: 0, y: 0, k: 0 }));
    window.__page = () => (
      {
        v: B.v, manual: B.manual, waiting: B.waiting, unread: H.quantity(B.v), ...JSON.parse(JSON.stringify(H.s)),
        dk: [...KP.D.dk], ax: [...KP.D.ax], trail: [...KP.D.trail], resolved: H.s.resolved, drag: US.drag, twisting: US.twisting,
        places: KP.place.map((p) => US.toScreen(p)), port: US.toScreen(M),
        archivePod: { ...US.toScreen(archivePod.G.position), view: archivePod.G.visible }
      }
    );

    return {
      resize() {
        const W = innerWidth, Hh = innerHeight, A = W / Hh, tv = Math.max(HALFW / DIST / A, MINTG),
          [x0, y0, x1, y1] = field(W, Hh);
        upright = A < .8;
        tg.x = tv * A * (x1 - x0) / W;
        tg.y = tv * (y1 - y0) / Hh;
        camera.setViewOffset(W, Hh, W / 2 - (x0 + x1) / 2, Hh / 2 - (y0 + y1) / 2, W, Hh);
        camera.updateProjectionMatrix();
      },
      focus: () => latest,
      update(s) {
        const v = B.update(s), st = H.update(v, s.live), dt = B.dt, phase = s.f * D, wave = s.wave;
        KP.states(v, st, s.live, dt);
        H.within = KP.D.dk[st.chosen ?? 0] > .97;
        const P = KP.atPort(), near = proximity(v) * P.k, facing = faceOn(v) * P.k, tn = dawn(v),
          hasArchived = st.archived.some(Boolean) || v > T.archive + .3;
        F.twisting(v, wave(1), proximity(v));

        const p = F.archive(v, wave);
        archivePod.G.visible = hasArchived && v > 28.05 && v < 37.95;
        archivePod.update(KP.D.ax.map((x) => ease(.75, 1, x)));
        path.u.uB.value = p;
        path.u.uK.value = 1.1 * ease(.02, .08, p) * (1 - ease(36.4, 37.8, v));
        path.visible = hasArchived && path.u.uK.value > .01;

        const cam = putCamera(camera, v, { near, facing, M, portAxis, tg, upright, calm });
        latest = lerp(cam, cam * .98, near);
        camera.updateMatrixWorld();
        const qd = ground.update(
          {
            camera, px: s.px, phase, f: s.f, drift: groundShift(v), dawn: tn, overcast: cloudCover(v), qy: 4 * Math.PI / 180,
            sun: [upright ? .20 : .388, upright ? -.375 : -.350]
          }
        );
        KP.update({ v, s: st, wave, phase, M, portAxis, portQ, upright, archivePod: archivePod.G.position, px: s.px });
        port.opened(aperture(v, ease(0, .6, Math.max(...KP.D.dk))));

        // model of light: above the opened capsule
        const openedM = KP.openness.indexOf(Math.max(...KP.openness));
        if (KP.openness[openedM] > .01) hologramN = openedM;
        const gk = hologram(v) * ease(.5, .95, KP.openness[hologramN]);
        if (s.live) {
          resolvedA += ((st.resolved ? 1 : 0) - resolvedA) * (1 - Math.exp(-dt * 2.4)); if (gk < .01) US.twisting = 0;
        } else resolvedA = 0;
        holo.G.position.copy(KP.place[hologramN]);
        holo.G.quaternion.copy(portQ);
        color.copy(colors[hologramN]);
        if (hologramN === 0) color.lerp(green, resolvedA * .8);
        holo.update(hologramN, gk, resolvedA, phase, s.live ? US.twisting : 0, color);

        // lights
        const u = mat.u, mu = ease(8, 8.6, v) * (1 - ease(36, 37.6, v));
        if (s.live) glowA += ((US.drag !== null ? (US.near ? 1 : .5) : 0) - glowA) * (1 - Math.exp(-dt * 8));
        else glowA = 0;
        const qk = near * ease(13, 15, v) * (hologramN === 0 || v < 15 ? 1 : 0) * (P.m === 0 ? 1 : 0);
        u.uK.value = [
          lerp(1.0, .72, tn), lerp(1.15, 2.3, tn), 1.0, mu * lerp(.45 + .55 * Math.max(0, wave(38)), .8, resolvedA),
            lerp(1.15, .95, near) + 1.6 * glowA
        ];
        u.uR.value[3].copy(red).lerp(green, resolvedA);
        u.uR.value[4].copy(yellow).lerp(red, qk * .75 * (1 - resolvedA)).lerp(green, glowA * .8);
        u.uA.value = phase;
        const an = ST.antenna.head, broken = mu * (1 - resolvedA); an.rotation.set(.85 + .75 * broken, 0, .4 * broken);
        key.position.set(-6.5, 10.5, 8.5);
        key.intensity = lerp(2.7, 1.55, tn);
        cone.intensity = lerp(1.5, 1.9, tn);
        qu.position.copy(qd).multiplyScalar(12);
        qu.position.y += 4.2;
        qu.intensity = 3.4 * tn;
        hem.intensity = lerp(.75, 1.05, tn);
        inside.color.copy(color.copy(colors[P.m]).lerp(green, P.m === 0 ? resolvedA * facing * .7 : 0));
        inside.position.copy(KP.place[P.m]).addScaledVector(portAxis, .05);
        inside.position.addScaledVector(portAxis, .34 * facing);
        inside.intensity = 3.2 * near * ease(.5, 1, P.k) * (1 - .66 * facing);

        // labels and panel
        const yk = ease(7.2, 8.2, v) * (1 - ease(27.5, 29, v)), [x0, y0, x1, y1] = field(innerWidth, innerHeight);
        for (const m of [0, 1, 2]) {
          const e = US.toScreen(KP.place[m]), y = labelSpots[m], r = US.radius(KP.place[m], KP.RK);
          y.x = e.x;
          y.y = e.y + r + 7;
          const edge = e.x > x0 + 44 && e.x < x1 - 44 && y.y > y0 && y.y < y1 - 20;
          y.k = KP.K[m].G.visible && edge && H.arrived(v, m) ? yk * (
            1 - ease(0, .15, insertion(v, m))
          ) * (1 - ease(0, .06, KP.D.trail[m])) * (1 - KP.D.ax[m]) : 0;
        }
        I.update(v, st, { within: H.within, isDragging: US.drag !== null, labelSpots, live: s.live });
      },
    };
    function insertion(v, m) { return KP.D.dk[m] * ease(9.3, 13.4, v); }
  },
});
