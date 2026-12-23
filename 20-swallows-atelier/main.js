// Swallows' atelier: a suit ordered step by step
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildSuit } from './suit.js';
import { buildMannequin, buildTape } from './mannequin.js';
import { buildAtelier, buildRay } from './atelier.js';
import { buildFlorence } from './florence.js';
import { U, putCloth } from './cloth-material.js';
import { buildLight, ENVIRONMENT } from './lights.js';
import { buildFlock, buildStream, SPOOL } from './flock.js';
import { buildSpool } from './spool.js';
import { buildMaster } from './master-bird.js';
import { buildButtons } from './buttons.js';
import { buildState, TOTAL } from './state.js';
import { buildCamera } from './camera.js';
import { buildPanel } from './panel.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
await runScene({
  total: TOTAL, cover: 31.5, environment: ENVIRONMENT, exposure: 1.14, background: 0x1a1009, cam: {
    halfw: 1.6, dist: 10, mintg: .3, near: .12, far: 140, parallax: [.09, .06]
  },
  dof: { power: .95, max: .011 }, bloom: [.22, .5, 1.6], color: {
    vignette: .30, contrast: .16, saturation: 1.02, grain: .014, aberration: .005
  }, warmup: [2, 7.5, 13, 17.2, 19.5, 24, 31.5],
  async build({ scene, camera, renderer, Q, lang }) {
    const lit = buildLight(scene, Q);
    scene.add(buildAtelier(Q), buildFlorence(Q), buildSpool());
    const ray = buildRay(Q), suit = buildSuit(Q), mannequin = buildMannequin(Q), tape = buildTape(mannequin), flock = buildFlock(), stream = buildStream(), master = buildMaster(),
      buttons = buildButtons();
    scene.add(ray, suit, mannequin, tape, flock, stream, master, buttons);
    const H = buildState(), view = buildCamera(camera, calm), panel = buildPanel(H, lang), canvas = renderer.domElement, focusPoint = new THREE.Vector3(),
      birdPoint = new THREE.Vector3(), source = [SPOOL.clone().add(new THREE.Vector3(.4, 1, .3)), new THREE.Vector3(.3, 2.2, .6)];
    let overT = 0;
    // turning by drag (mouse and finger); a short press goes to press() of the engine
    let drag = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => {
      drag = e.clientX;
      H.touch();
    });
    addEventListener('pointermove', (e) => {
      if (drag === null) return;
      view.dragging((drag - e.clientX) * .0055);
      drag = e.clientX;
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; });
    const onBird = (rayR) => {
      master.bird.getWorldPosition(birdPoint);
      return master.bird.visible && rayR.distanceToPoint(birdPoint) < .34;
    };
    window.__page = () => ({
      v: H.v, manual: H.B.manual, waiting: H.B.waiting, stepNumber: H.currentStep(), viewing: H.viewing, choice: { ...H.choice }, garment: H.onScreen,
      amount: H.amount, D: { ...H.D }, lapel: { ...H.lapelK }, buttons: { ...H.buttonK }, cloth: { a: H.clothK.a, b: H.clothK.b, p: H.clothK.p },
      opened: H.opened, birds: flock.inAir, busy: H.busy, total: panel.total(), birdXY: panel.birdXY, cameraXYZ: camera.position.toArray()
    });
    return {
      resize() {
        const W = innerWidth, h = innerHeight;
        view.place({ W, H: h, ...panel.place(W, h) });
      },
      update(s) {
        const v = H.update(s), dt = s.live ? H.B.dt : 0, clock = s.clock, D = H.D;
        U.uD.value.set(D.k, D.w, D.l);
        const mk = H.clothK;
        putCloth(mk.a, mk.b, mk.p >= 1 ? 9 : mk.p <= 0 ? 0 : 7.5 * mk.p * mk.p * (1.6 - .6 * mk.p) + .1, source[mk.place || 0]);
        const lapelNow = H.lapelK;
        suit.visible = v > 10.6 && v < 36.9;
        suit.lapel(lapelNow.a, lapelNow.b, lapelNow.p >= .45 ? 1 : 0);
        flock.update(v, D, lapelNow, clock);
        stream.update(v);
        // mannequin: glass -> linen -> glass
        mannequin.update(D.k, v > 8 && v < 38 ? lerp(-.3, 4, ease(8.7, 10.3, v) * (1 - ease(36.4, 37.7, v))) : -1);
        const over1 = H.viewing === 1;
        overT = s.live ? Math.min(1, Math.max(0, overT + (over1 ? dt : -dt) / 1.4)) : 0;
        const q0 = Math.max(ease(-1.1, 1.9, v), ease(36.9, 39.9, v)) * (1 - ease(3.6, 4.9, v) * (1 - ease(36.7, 36.9, v))), e = ease(0, 1, overT);
        tape.update({
          part: Math.max(v > 36.9 ? ease(36.9, 39.9, v) : q0, e), squeeze: Math.max(ease(1.6, 2.9, v) * (1 - ease(10, 11, v)), e), k: D.k, amount: H.amount,
          clock: s.wave(6) * 1.1 + 1, wide: overT > 0 && v > 10 ? 1 : 0
        });
        master.update(v, D, clock, H.hop);
        buttons.update(v, D, H.buttonK, clock);
        ray.update(s);
        lit.near.intensity = 4 * ease(10, 13, v) * (1 - ease(35, 36.5, v)) + 11 * ease(17.8, 19, v) * (1 - ease(25.5, 27.5, v));
        // both facings stay in the frame while the lapel is tried
        view.update(v, H.viewing ?? (H.waiting === 'lapel2' ? 4 : null), dt, s.live, s.wave);
        camera.updateMatrixWorld();
        camera.getWorldDirection(focusPoint);
        focusPoint.multiplyScalar(view.focus).add(camera.position);
        master.bird.getWorldPosition(birdPoint);
        birdPoint.y += .02;
        birdPoint.project(camera);
        panel.update(s,
          master.bird.visible && v > 29.2 && v < 34.95 && !H.viewing ? { x: (birdPoint.x + 1) / 2 * innerWidth, y: (1 - birdPoint.y) / 2 * innerHeight } : null);
        canvas.style.cursor = s.ray && v > 29.3 && v < 34.9 && onBird(s.ray) ? 'pointer' : 'grab';
      },
      focus: () => focusPoint,
      press(b) {
        H.touch();
        return onBird(b.ray) ? H.pressBird() : false;
      },
    };
  },
});
