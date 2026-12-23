// The city under the diode: a video player with a live 3D lesson inside
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { TOTAL } from './time.js';
import { TEXT } from './text.js';
import { U, materials } from './materials.js';
import { buildBoard } from './board.js';
import { buildDiode } from './diode.js';
import { buildLighthouse } from './lighthouse.js';
import { buildPaths, buildLamps, buildHorizon, buildSky } from './city.js';
import { buildDesk, buildSurface, LAMP } from './desk.js';
import { buildRibbon, satinMat, anchor } from './ribbon.js';
import { buildMirror } from './mirror.js';
import { buildCamera } from './camera.js';
import { buildState, MAX_MARKS } from './state.js';
import { buildPanel } from './panel.js';
import { buildSound } from './sound.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HALFW = 2.6, DIST = 10, MINTG = .36;
let zoomFactor = 1;
// the blur radius is at least 15 pixels, so edges in focus do not look jagged on a small screen
const BLUR = Math.min(.0185, Math.max(.0105, 15 / (innerHeight * Math.min(devicePixelRatio, 2.5))));
const ENVIRONMENT = {
  sky: 0x0d1226, power: 1, soft: .03, cards: [
    [44, 5, 0xff9a4a, 1.6, 0, 1.2, -17], [44, 5, 0xffa052, 1.5, 0, 1.2, 17], [5, 5, 0xffb060, 3.4, -17, 1.6, 0], [5, 5, 0xff9a4a, 2.6, 17, 1.6, 4],
    [26, 10, 0x6d7fd6, .9, 0, 16, 4], [3, 11, 0xffd9a8, 5, -13, 9, -7], [3, 9, 0xbcccff, 3.2, 13, 8, -8], [3, 9, 0xffc58a, 2.4, 9, 7, 13], [3, 9, 0xa9b8ff, 2.2, -10, 7, 13],
  ],
};
await runScene({
  total: TOTAL, cover: 19.8, environment: ENVIRONMENT, background: 0x05070c, exposure: 1.08, cam: {
    halfw: HALFW, dist: DIST, mintg: MINTG, near: .1, far: 700, parallax: false, zoom: () => zoomFactor
  },
  dof: { power: .9, max: BLUR }, bloom: [.30, .55, 1.1], color: { vignette: .22, contrast: .15, saturation: 1.05, grain: .014, aberration: .004 },
  warmup: [6.4, 19.5, 32],
  async build({ scene, camera, renderer, Q, lang }) {
    const canvas = renderer.domElement, mat = materials(), D = new THREE.Group(), P = buildBoard(Q);
    scene.fog = new THREE.FogExp2(0x2a1b2e, 0);
    // ---------- world (in millimeters; ko: common scale for the depth of field) ----------
    scene.add(D);
    const slab = new THREE.Mesh(P.slab, mat.board), partMeshes = {}, shaded = ['sleeve', 'black', 'silver', 'ceramic', 'gilt'];
    slab.receiveShadow = slab.castShadow = true;
    for (const n in P.part) {
      const o = partMeshes[n] = new THREE.Mesh(P.part[n], mat[n]);
      o.castShadow = shaded.includes(n);
      o.receiveShadow = true;
    }
    const ground = buildSurface(), desk = buildDesk(Q), diode = buildDiode(Q), lighthouse = buildLighthouse(Q), roads = buildPaths(mat), lamps = buildLamps(P.via, roads.lamps), horizon = buildHorizon(mat, Q), sky = buildSky();
    const satin = satinMat(), ribbons = Array.from({ length: MAX_MARKS }, () => buildRibbon(satin));
    D.add(slab, ...Object.values(partMeshes), ground, desk, diode, lighthouse, roads, lamps, horizon, ...ribbons);
    scene.add(sky);
    // ---------- light ----------
    const keyLight = new THREE.DirectionalLight(0xffffff, 1), rim = new THREE.DirectionalLight(0xffb37a, 1), deskLamp = new THREE.PointLight(0xffb87a, 1, 0, 2), streetLight = new THREE.PointLight(0xff8f3c, 1, 0, 2);
    const skyLight = new THREE.HemisphereLight(0x5364b8, 0x6a3512, 1), warm = new THREE.Color(0xffd3a4), cold = new THREE.Color(0x8fa0ff);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.setScalar(Q.shadow);
    keyLight.shadow.bias = -.0006;
    keyLight.shadow.radius = 2;
    scene.add(keyLight, keyLight.target, rim, rim.target, skyLight);
    D.add(deskLamp, streetLight);
    deskLamp.position.copy(LAMP).add(new THREE.Vector3(2, 2, 1));

    const H = buildState({ text: TEXT[lang].LED, calm }), KM = buildCamera(calm), sound = buildSound(), PN = buildPanel({ H, lang, sound }), mirror = buildMirror(Q);
    const blur = document.createElement('div');
    blur.id = 'blurVeil';
    document.getElementById('player').before(blur);
    const hide = [slab, ground, desk], fk = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), heading = new THREE.Vector3(), top = new THREE.Vector3(0, 1, 0);
    // did the ray touch a ribbon: the closest point by distance on the screen
    const ribbonAt = (beam) => {
      let most = null, m = 1e9;
      if (beam) for (const b of H.marks) {
        if (b.leaving || b.arrival < .8) continue;
        const T = ribbons[b.slot];
        for (let i = 0; i < T.coords.length; i += 2) {
          q1.copy(T.coords[i]).multiplyScalar(KM.ko);
          const d = beam.distanceToPoint(q1) / KM.ko, z = q1.distanceTo(beam.origin) / KM.ko;
          if (d < Math.max(1.25, z * .022) && z < m) {
            m = z;
            most = b;
          }
        }
      }
      return most;
    };
    window.__page = () => ({
      v: H.v, manual: H.manual, waiting: null, L: H.L, Lv: H.Lv, playing: H.playing, speed: H.speed, toDesk: H.toDesk, M: KM.M, form: !!H.form, ray: U.uLight.value, wave: U.uTo.value, uL: U.uL.value,
      marks: H.list().map((b) => ({ id: b.id, t: b.t, text: b.text, arrival: b.arrival })), selected: H.selected?.id ?? null, sound: sound.lit, cam: KM.p.toArray(), ribbon: H.marks.map((b) => {
        const p = ribbons[b.slot].coords[Math.round(H.toDesk > .5 ? 110 : 60)];
        q1.copy(p).multiplyScalar(KM.ko).project(camera);
        return [(q1.x + 1) / 2 * innerWidth, (1 - q1.y) / 2 * innerHeight];
      }),
    });
    return {
      resize({ w, h }) {
        const W = innerWidth, B = innerHeight, r = PN.videoArea(), A = r.w / r.h, original = Math.max(HALFW / DIST / (W / B), MINTG);
        KM.tan = Math.max(HALFW / DIST, MINTG * A);
        // fits the view to the center and size of the video rectangle
        zoomFactor = original / (Math.max(HALFW / DIST / A, MINTG) * B / r.h);
        camera.setViewOffset(W, B, (W / 2 - (r.x + r.w / 2)), (B / 2 - (r.y + r.h / 2)), W, B);
        mirror.resize(w, h);
      },
      update(s) {
        H.update(s);
        KM.update({ L: H.Lv, toDesk: H.toDesk, mark: H.selected?.t ?? 96, pause: H.pause, near: H.near, wave: s.wave });
        const M = KM.M, k = KM.ko, L = H.Lv;
        D.scale.setScalar(k);
        camera.position.copy(KM.p).multiplyScalar(k);
        fk.copy(KM.n).multiplyScalar(k);
        camera.lookAt(fk);
        sky.position.copy(camera.position);
        // board -> city
        const litNow = ease(93.2, 96, L) * (1 - .32 * ease(100, 150, L)), ray = lerp(.62, lerp(.5, 1, litNow), M);
        U.uM.value = M;
        U.uL.value = L;
        U.uLight.value = ray;
        U.uRush.value = H.rush;
        U.uKo.value = k;
        U.uTo.value = L > 94 && L < 240 ? ((L - 94) * 13) % 104 : -99;
        for (const n of ['sleeve', 'cap', 'black', 'ceramic', 'silver']) partMeshes[n].scale.y = lerp(1, 1.42, M);
        mat.board.envMapIntensity = lerp(.55, .1, M);   // in the city the ground is lit by the mirror, not by the workshop lamps
        roads.scale.y = lerp(.022, 1, ease(.1, 1, M));
        lighthouse.visible = M > .02;
        lighthouse.scale.y = Math.max(.01, ease(.05, .95, M));
        lamps.visible = M > .02;
        lamps.scale.y = Math.max(.02, M);
        horizon.visible = M > .02;
        horizon.scale.y = Math.max(.01, ease(.25, 1, M));
        horizon.position.y = lerp(-3.4, 0, ease(.18, .5, M));   // rises from under the desk surface
        desk.visible = M < .7;
        ground.position.y = lerp(-1.62, -.12, ease(.15, .8, M));
        scene.fog.density = .0062 * M / k;
        diode.update({ ray, M, L, k, camera });
        // light
        scene.environmentIntensity = lerp(.85, .55, M);
        keyLight.color.copy(warm).lerp(cold, M);
        keyLight.intensity = lerp(3.5, 1.15, M);
        q2.set(lerp(-66, -34, M), lerp(66, 58, M), lerp(-34, 34, M)).normalize();
        const shadowAt = q1.copy(KM.n).setY(0).multiplyScalar(lerp(0, .6, M)), wide = lerp(92, 58, M) * k;
        keyLight.target.position.copy(shadowAt).multiplyScalar(k);
        keyLight.position.copy(keyLight.target.position).addScaledVector(q2, 130 * k);
        Object.assign(keyLight.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: 10 * k, far: 260 * k });
        keyLight.shadow.camera.updateProjectionMatrix();
        keyLight.shadow.normalBias = .09 * k;
        rim.color.setHex(0xffa565);
        rim.intensity = lerp(.25, .6, M);
        rim.target.position.copy(fk);
        rim.position.copy(fk).add(heading.set(26, 58, -40));
        skyLight.intensity = lerp(.7, .85, M);
        deskLamp.intensity = 850 * k * k * (1 - M);
        heading.subVectors(KM.n, KM.p).setY(0).normalize();
        streetLight.position.copy(KM.p).addScaledVector(heading, 15).setY(5.5);
        streetLight.intensity = 26 * k * k * M * (1 - ease(5, 12, KM.p.y));
        // ribbons
        const long = ease(118, 172, L) * (1 - ease(222, 242, L)), onDesk = 1 - ease(0, .85, M);
        for (const T of ribbons) T.visible = false;
        for (const b of H.marks) {
          const a = anchor(b.t), q = H.marks.filter((x) => x.slot < b.slot && anchor(x.t).x === a.x).length;
          ribbons[b.slot].update({ a, arrival: b.arrival, desk: onDesk, long, q, ky: partMeshes.sleeve.scale.y, building: 7 * lighthouse.scale.y * (M > .02), wave: s.wave });
        }
        camera.updateMatrixWorld();
        const shownMark = H.selected && !H.selected.leaving ? H.selected : H.list().at(-1);
        if (shownMark && shownMark.arrival > .9) {
          const T = ribbons[shownMark.slot], uz = anchor(shownMark.t).diode && long > .5 && H.toDesk < .5;
          q1.copy(T.coords[Math.round(uz ? 128 : H.toDesk > .5 ? (anchor(shownMark.t).diode ? 92 : 168) : 60)]);
          q1.y -= H.toDesk > .5 ? 1.6 : 1;
          q1.multiplyScalar(k).project(camera);
          PN.tag(shownMark, (q1.x + 1) / 2 * innerWidth, (1 - q1.y) / 2 * innerHeight, q1.z < 1 && Math.abs(q1.x) < (H.toDesk > .5 ? 4 : 1.3) && (H.toDesk > .82 || uz && long > .92));
        } else PN.tag(null);
        PN.draw();
        sound.update(H.playing, M);
        blur.style.opacity = H.soft.toFixed(3);
        canvas.style.cursor = 'pointer';
      },
      drawMirror(r, cam) { mirror.draw(r, cam, scene, hide); },
      focus: () => KM.F * KM.ko,
      press(b) {   // touching a ribbon opens its bookmark, touching elsewhere plays or pauses
        const t = ribbonAt(b.ray);
        if (t) H.openMark(t.id);
        else H.setPlaying();
        return true;
      },
    };
  },
});
