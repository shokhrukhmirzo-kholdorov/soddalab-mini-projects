// A road stitched in silk: the silk map, the models, the golden thread and the pocket book. Everything comes from v and the state of the viewer.
import { runScene, attachPanel } from '../shared/engine.js';
import { ease } from '../shared/utils.js';
import { glow } from '../shared/props.js';
import { buildControls } from './controls.js';
import { PLACES } from './geo.js';
import { screenKind } from './camera.js';
import { BU, shapeCloth, placeOnCloth, fold } from './fold.js';
import { buildSilk, embroidery } from './silk.js';
import { khiva, bukhara, samarkand } from './models.js';
import { aydarkul, ustyurt, PHASE } from './nature.js';
import { charvak } from './charvak.js';
import { RouteGlow, pinGlow } from './light.js';
import { buildNeedle, poseNeedle, makePins, StitchLine, makeSparks } from './needle.js';
import { table, spool, lamp, cover, buildGreenThread } from './tabletop.js';
import { TOTAL, GATES } from './demo.js';
import { buildState } from './state.js';
import { buildUi, freeArea } from './panel.js';
import { connectPointer } from './pointer.js';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, MINTG = .3;
const B = buildControls({ total: TOTAL, gates: GATES });
let ui = null;
const H = buildState(B, CALM, (m) => ui?.say(m));
attachPanel({ center: freeArea });

await runScene({
  total: TOTAL, cover: 26.6, background: 0x120804, exposure: .98,
  cam: { halfw: .1, dist: 10, mintg: MINTG, near: .2, far: 120, parallax: CALM ? [.12, .08] : [.45, .28] },
  environment: { sky: 0x33241a, power: .5, cards: [[10, 7, 0xffd6a0, 5.5, 8, 11, 2], [5, 12, 0xffc07a, 5, -13, 5, 3], [16, 4, 0xffa860, 2.4, 0, 5, -14], [5, 5, 0xc8d4ff, 1.7, 5, 9, -10], [22, 9, 0xffe6c8, 1.25, 0, 7, 15], [3, 3, 0xffffff, 16, 4, 12, 6]] },
  bloom: [.3, .55, 2.2], dof: { power: .75, max: .0075 }, color: { vignette: .34, contrast: .16, saturation: 1.05, grain: .018, aberration: .008 },
  warmup: [2, 8, 14, 20, 26.6, 29.6, 32], shadow: true,
  async build({ THREE, scene, camera, Q, lang }) {
    const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
    // light: warm day from the window, a cool rim from behind
    const sunLight = new THREE.DirectionalLight(0xffcf98, 3.9), SIDE = V(8.2, 6.6, 3.6).normalize();
    sunLight.castShadow = true; sunLight.shadow.mapSize.setScalar(Q.shadow); sunLight.shadow.bias = -.0005; sunLight.shadow.normalBias = .012; sunLight.shadow.radius = 2.2;
    scene.add(sunLight, sunLight.target);
    const back = new THREE.DirectionalLight(0xd2dcff, .7); back.position.set(-5, 6, -9); scene.add(back);
    scene.add(new THREE.HemisphereLight(0xffe9cf, 0x3a2012, .28)); scene.fog = new THREE.Fog(0x120804, 22, 60);

    // the table and the things on it
    scene.add(table());
    const g = spool(); g.rotation.set(0, .42, Math.PI / 2, 'YXZ'); g.position.set(-3.6, .5, -6.1); scene.add(g);
    const ch = lamp(); ch.position.set(9.4, 0, -7.6); scene.add(ch);
    const ch2 = lamp(); ch2.scale.setScalar(.8); ch2.position.set(-9.6, 0, -4.6); scene.add(ch2);
    // silk, book, models
    const threads = embroidery(Q.low), corner = threads.getObjectByName('corner'); scene.add(buildSilk(Q.low), threads);
    const book = cover(); scene.add(book);
    const MODELS = { khiva: khiva(), bukhara: bukhara(), samarkand: samarkand(), charvak: charvak(Q), aydarkul: aydarkul(Q), ustyurt: ustyurt(Q) };
    for (const j of PLACES) { MODELS[j.id].matrixAutoUpdate = false; scene.add(MODELS[j.id]); }
    const newPin = makePins(PHASE), PINS = PLACES.map((j) => {
      const G = new THREE.Group(), p = newPin(), y = glow(0xff7a1c, 1.3, .38), d = pinGlow(); y.position.y = .61; d.scale.setScalar(.85); G.add(p, y, d);
      G.userData = { k: j.id === 'khiva' ? 1.75 : j.id === 'charvak' ? 1.35 : .95, p, y, d }; scene.add(G); return G;
    });
    const needle = buildNeedle(), thread = new StitchLine(), sparks = makeSparks(), greenThread = buildGreenThread(), yn = new RouteGlow();
    const threadLight = new THREE.PointLight(0xffa040, 0, 3.6, 1.8), pinLight = new THREE.PointLight(0xff9a38, 0, 4.2, 1.7);
    scene.add(needle, thread.mesh, sparks, greenThread, yn, threadLight, pinLight);

    const eye = V(), a = V(), aim = V(), _p = V();
    ui = buildUi({ lang, H, B });
    const screen = (p) => { _p.copy(p).project(camera); return [(_p.x + 1) / 2 * innerWidth, (1 - _p.y) / 2 * innerHeight]; };
    const SPOTS = Object.fromEntries(PLACES.map((j) => [j.id, { m: [0, 0], l: [0, 0], t: [0, 0], r: 30 }]));

    // camera: the needed area fits into the free part of the screen
    function placeCamera(K, wave, unroll) {
      const m = freeArea(), tg = Math.tan(camera.fov * Math.PI / 360), tgH = tg * camera.aspect * m.w, q = K[5] * Math.PI / 180;
      const d = Math.max(K[3] / 2 / tgH, K[4] / 2 / (tg * m.h)), br = (K[6] + (CALM ? 0 : 1.6 * wave(2))) * Math.PI / 180, portrait = screenKind() === 'portrait';
      camera.setViewOffset(innerWidth, innerHeight, (.5 - m.x) * innerWidth, (.5 - m.y) * innerHeight, innerWidth, innerHeight);
      aim.set(K[0], K[1], K[2] - (portrait ? 1.1 * ease(.8, 0, unroll) : 0));   // on a phone the panel is closed: the folded cloth sits lower
      camera.position.set(aim.x + Math.sin(br) * Math.cos(q) * d, aim.y + Math.sin(q) * d, aim.z + Math.cos(br) * Math.cos(q) * d); camera.lookAt(aim); camera.updateMatrixWorld();
      const sR = Math.min(9.5, Math.max(2.6, Math.max(K[3], K[4]) * .72 + K[1])), sc = sunLight.shadow.camera;
      sunLight.target.position.copy(aim); sunLight.position.copy(aim).addScaledVector(SIDE, 22);
      if (Math.abs(sc.right - sR) > .001) { sc.left = -sR; sc.right = sR; sc.top = sR; sc.bottom = -sR; sc.near = 4; sc.far = 40; sc.updateProjectionMatrix(); }
    }
    // seen from above, the models lean slightly away from the camera: their front stays visible
    const EG = new THREE.Matrix4(), KT = new THREE.Matrix4(), ONE = V(1, 1, 1);
    function placeModel(G, j, K) {
      const e = .4 * ease(34, 56, K[5]), b = K[6] * Math.PI / 180; placeOnCloth(j.x, j.z, G);
      EG.set(1, -e * Math.sin(b), 0, 0, 0, 1, 0, 0, 0, -e * Math.cos(b), 1, 0, 0, 0, 0, 1);
      G.matrix.compose(G.position, G.quaternion, ONE).multiply(EG).multiply(KT.makeScale(j.k, j.k, j.k)); G.updateMatrixWorld(true);
      G.userData.uCam?.value.copy(camera.position).applyMatrix4(KT.copy(G.matrixWorld).invert());
    }
    // green thread from the spool to the needle: it slips out before the map unrolls
    function green(k) {
      greenThread.visible = k > .004; if (!greenThread.visible) return;
      const P = [[-3.1, .16, -5.7], [-1.2, .08, -3.6], [3.1, .05, -2.6], [3.1, .05, 1.9], [eye.x, eye.y, eye.z]];
      greenThread.update((u, r) => { const f = u * k, h = 1 - f, w = [h ** 4, 4 * h ** 3 * f, 6 * h * h * f * f, 4 * h * f ** 3, f ** 4]; r.set(0, 0, 0); P.forEach((p, i) => { r.x += p[0] * w[i]; r.y += p[1] * w[i]; r.z += p[2] * w[i]; }); });
    }
    function update(s) {
      const v = B.update(s), Z = H.update(v, B.dt, s.clock, s.wave, s.live), wave = s.wave, phase = (s.clock / TOTAL) % 1;
      PHASE.value = phase * Math.PI * 8; shapeCloth(Z.unroll, Z.bookK, 1, CALM ? 0 : .13 * wave(1) + .05 * wave(3, 1));
      const [ix, iy, iz, lying] = Z.needle, opened = ease(.95, 1, Z.unroll) * (1 - ease(0, .1, Z.bookK));
      PLACES.forEach((j, i) => { BU.uGrow.value[i] = ease(.12, .4, Z.h[i]); }); BU.uNeedle.value.set(ix, iz, opened * (1 - lying) * ease(1.2, .3, iy), 0); placeCamera(Z.shot, wave, Z.unroll);
      // the cover of the book slides in over the table
      const kb = ease(.2, .62, Z.bookK); book.visible = Z.bookK > .15; book.position.set((1 - kb) * 19, 0, (1 - kb) * -1.5); book.rotation.y = (1 - kb) * -.35;
      PLACES.forEach((j, i) => {
        const G = MODELS[j.id], P = PINS[i], k = Z.pin[i]; placeModel(G, j, Z.shot); G.userData.grow(ease(0, 1, Z.h[i]), wave); placeOnCloth(j.lx, j.lz, P); P.visible = k > .003;
        if (P.visible) { P.scale.setScalar(P.userData.k); P.userData.p.userData.grow(ease(0, 1, k)); P.userData.y.material.opacity = k * .55; P.userData.d.material.uniforms.uK.value = k * (1 + .08 * wave(6, i)); }
      });
      // needle and thread
      const ky = ease(0, 1, lying); const lean = .40 - .32 * ease(.8, 1, Z.unroll);   // above the map the needle leans aside and does not touch the wall
      poseNeedle(needle, ix, iy, iz, .60 + .5 * ky, .62 * (1 - ky) + .012, -lean * (1 - ky) - .16 * ky);
      eye.set(0, needle.userData.eye, 0).applyMatrix4(needle.matrixWorld);
      thread.shine.uGlow.value.set(Z.shine[0], Z.shine[1], Z.shine[2], 0); yn.update(Z.pt, !!Z.present && Z.unroll > .9, Z.shine[0] * 1.9 * ease(0, .5, Z.unroll > .9 ? 1 : 0), Z.shine[1], Z.shine[2]); thread.update(Z.pt, !!Z.present && Z.unroll > .9, Z.tail, eye);
      const e = Z.pt.length - 3; fold(Z.pt[e], Z.pt[e + 1], Z.pt[e + 2], a); sparks.position.copy(a); sparks.visible = Z.sparks > .01 && Z.present > 0;
      const U = sparks.material.uniforms; U.uK.value = Z.sparks; U.uF.value = phase * 24 % 1; U.uPx.value = s.px;
      threadLight.position.set(a.x, a.y + .3, a.z); threadLight.intensity = Z.unroll > .9 ? Z.present * (.3 + 1.1 * Z.sparks) : 0; green(Z.green);
      const px = Z.pin[0]; pinLight.position.copy(PINS[0].position); pinLight.position.y += .3; pinLight.intensity = 1.5 * px; corner.visible = Z.bookK > .3;
      // labels and places to press
      PLACES.forEach((j, i) => {
        const G = MODELS[j.id], E = SPOTS[j.id]; E.m = screen(a.set(0, .04, 0).applyMatrix4(G.matrixWorld)); E.l = screen(PINS[i].position);
        E.t = screen(a.set(0, G.userData.height * Math.max(.05, Z.h[i]) + .04, j.id === 'charvak' ? -1.2 : 0).applyMatrix4(G.matrixWorld)); E.r = Math.abs(screen(a.set(j.r * .8 / j.k, .04, 0).applyMatrix4(G.matrixWorld))[0] - E.m[0]);
      });
      ui.update({ Z, SPOTS, ready: Z.unroll > .96 });
    }
    connectPointer({ THREE, camera, B, H, ui, SPOTS });
    window.__page = () => ({ v: B.v, manual: B.manual, waiting: B.waiting, w: H.w, unroll: H.Z.unroll, bookK: H.Z.bookK, still: H.still, needle: [...H.Z.needle], ...H.snapshot(), ui: { ...H.ui }, day: { ...H.day }, tally: H.tally(), place: SPOTS, pin: [...H.Z.pin] });
    return { update, press: () => false, focus: () => aim };
  },
});
