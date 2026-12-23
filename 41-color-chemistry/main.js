// The chemistry of color: a photo dissolves, splits into five flasks, gets locked, is mixed and turns into code
import * as THREE from 'three';
import { runScene, LANG } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { U, SUN, CUBE_CENTER } from './glsl.js';
import { buildScenery, bakeScenery } from './scenery.js';
import { buildVilla, VILLA_SIZE } from './villa.js';
import { buildHall } from './hall.js';
import { buildMarble, MU } from './marble.js';
import { buildGlass, buildLid, FLASK } from './glass.js';
import { buildLiquid, buildStream, buildDrop } from './liquid.js';
import { buildTilePiece } from './glass-tile.js';
import { buildPicture } from './picture.js';
import { buildEvent } from './events.js';
import { pixels } from './photo.js';
import { B, H, L, TOTAL, action, updateState, putPhoto, phase } from './state.js';
import { cameraTally, putCamera, REDUCED } from './camera.js';
import { TEXT } from './text.js';
import { buildUi } from './ui.js';

const T = TEXT[LANG]; document.title = T.title;
const ui = buildUi(T);
window.__page = () => ({
  v: B.v, manual: B.manual, waiting: B.waiting, phase: phase(B.v), colors: H.colors.map((r) => r.hex), lock: [...H.logic.lock], share: H.logic.share, source: [H.logic.a, H.logic.b], result: H.result, placed: H.logic.placed,
  photo: { title: L.photo.title, self: L.photo.self, group: L.photo.G.length }, message: H.message, vessel: H.tone.map((t) => [t.fresh, t.k]), shader: window.__shader?.(),
});

await runScene({
  total: TOTAL, cover: 7.1, background: 0xcdbba6, exposure: 1, pressLife: 1,
  cam: { halfw: 2.3, dist: 10, mintg: .30, near: .3, far: 140, parallax: REDUCED ? false : [.22, .10] },
  environment: { sky: 0x8f7a66, power: .62, soft: .03, cards: [[26, 10, 0x9cc4f5, 1.7, 0, 5, -15], [7, 9, 0xffe2ba, 5.5, -13, 8, -5], [18, 18, 0xe8c8a6, .9, 0, -13, 0], [16, 7, 0xfff1dc, 1.5, 3, 9, 14], [5, 10, 0xffe9cf, 1.8, 14, 3, 3], [14, 14, 0xf6dfc4, 1.2, 0, 14, 0]] },
  bloom: [.16, .5, 1.25], dof: { power: 1.05, max: .0105 }, color: { vignette: .10, contrast: 0, saturation: 1, grain: .010, aberration: .002 }, warmup: [6.6, 17.8, 24.4, 28.6, 29.8, 32], shadow: true,
  async build({ scene, camera, renderer, Q }) {
    renderer.toneMapping = THREE.NeutralToneMapping;             // does not spoil the hues: the liquid on screen is close to its HEX
    const sun = new THREE.DirectionalLight(0xffdfb4, 4.1), sc = sun.shadow.camera; sun.position.copy(SUN).multiplyScalar(24); sun.target.position.set(0, 0, -1); sun.position.add(sun.target.position);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(Q.shadow); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 2.4; Object.assign(sc, { left: -7.5, right: 7.5, top: 7.5, bottom: -6, near: 1, far: 60 });
    const hemi = new THREE.HemisphereLight(0xdfe9ff, 0xe2b48c, .75), front = new THREE.DirectionalLight(0xffe8cf, .75); front.position.set(3, 6, 12); scene.add(sun, sun.target, hemi, front);

    const dome = buildScenery(); scene.add(dome); const hall = buildHall(scene, Q); buildMarble(scene, renderer, Q);
    const head = new THREE.WebGLCubeRenderTarget(4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cube = new THREE.WebGLCubeRenderTarget(Q.low ? 256 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    U.tCube.value = head.texture; const white = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); white.needsUpdate = true; MU.uRt.value = white;
    const villa = buildVilla(scene, Q), needed = [...scene.children];
    const glass = buildGlass(scene), lid = buildLid(scene), liquid = buildLiquid(scene, 7), stream = buildStream(scene, 8), droplet = buildDrop(scene, 64), tilePiece = buildTilePiece(scene), picture = buildPicture(scene, Q); picture.texture(white, 1.6);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); renderer.setRenderTarget(rt); const assemble = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await assemble; rt.dispose();

    // once: the sample photo, then the cube picture of the hall (the surroundings seen through the glass and reflected in it)
    const fresh = scene.children.filter((o) => !needed.includes(o)); fresh.forEach((o) => { o.visible = false; });
    const nk = villa.take(renderer, dome, sun); putPhoto(nk, pixels(nk, ...VILLA_SIZE), T.sample, false);
    const cc = new THREE.CubeCamera(.2, 140, cube); cc.position.copy(CUBE_CENTER); dome.position.set(0, .6, 6); scene.add(cc); renderer.shadowMap.needsUpdate = true; cc.update(renderer, scene); scene.remove(cc); bakeScenery(renderer, dome, Q.low);
    U.tCube.value = cube.texture; MU.uCubeK.value = 1; fresh.forEach((o) => { o.visible = true; });

    const event = buildEvent({ glass, lid, liquid, stream, droplet, tilePiece, picture }), tk = new Map();
    const texture = (s) => {
      let t = tk.get(s); if (t) return t;
      t = new THREE.CanvasTexture(s.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; tk.set(s, t);
      if (tk.size > 3) { const [k, e] = [...tk].find(([q]) => q !== s && q.self) || []; if (k) { e.dispose(); tk.delete(k); } }
      return t;
    };
    let show = null, w = 1, h = 1; const focal = new THREE.Vector3(), W = new THREE.Vector3(), s2 = new THREE.Sphere();
    const inFlask = (ray) => { if (!ray) return -1; let e = -1, d = 1e9; for (let i = 0; i < 5; i++) { s2.set(event.place[i], FLASK.r * 1.08); const p = ray.intersectSphere(s2, W); if (p) { const q = p.distanceTo(ray.origin); if (q < d) { d = q; e = i; } } } return e; };
    window.__shader = () => renderer.info.programs.length; window.__vesselPlace = (i) => { W.copy(event.place[i]).project(camera); return [(W.x + 1) / 2 * w, (1 - W.y) / 2 * h]; };
    // for tests: center and half size of a liquid or tile area on screen (px)
    window.__trialPlace = (i, kind) => {
      const tilesU = kind === 'tilePiece'; W.copy(tilesU ? tilePiece[i].position : event.place[i]); if (!tilesU) W.y -= FLASK.inside * .42;
      const o = W.clone().project(camera), e = W.add(s2.center.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(tilesU ? .27 : .22)).project(camera);
      return [(o.x + 1) / 2 * w, (1 - o.y) / 2 * h, (e.x - o.x) / 2 * w].map(Math.round);
    };
    let step = null, stepT = -99;

    return {
      resize() { w = innerWidth; h = innerHeight; ui.resize(w, h); },
      update(s) {
        const v = updateState(s); U.uClock.value = s.live ? s.clock : v;
        if (H.photo !== show && (H.swap > .5 || !show || !s.live)) { show = H.photo; picture.texture(texture(show), show.canvas.width / show.canvas.height); }
        const upright = h > w, k = cameraTally(v, upright, H.front.reduce((a, q, i) => a + q * i, 0) / Math.max(.001, H.front.reduce((a, q) => a + q, 0)), s.wave); putCamera(camera, k, ui.place(), w, h);
        event.update(v, s.wave); focal.copy(event.focus(v));
        // the mouse is over a flask: a label
        const p = v > 8.8 && v < 28.4; let u = p ? inFlask(s.ray) : -1; if (u >= 0) { step = u; stepT = s.clock; } else if (p && step !== null && s.clock - stepT < 3.2 && s.ray === null) u = step;
        if (!s.live && v > 11 && v < 13.9) u = Math.min(4, Math.floor((v - 11) / .58)); H.over = u; let j = null;
        if (u >= 0) { W.copy(event.place[u]); W.y += FLASK.mouth - FLASK.m + (H.lock[u] > .5 ? .50 : .08); W.project(camera); j = { x: (W.x + 1) / 2 * w, y: (1 - W.y) / 2 * h }; }
        ui.update(v, u, j);
      },
      focus: () => focal,
      press(b) {
        if (B.v < 8.8 || B.v > 28) return false; const i = inFlask(b.ray); if (i < 0) return false; step = i; stepT = b.clock; ui.select(i);
        if (phase(B.v) === 3) action.lockIt(i); else action.touch(); return true;
      },
    };
  },
});
