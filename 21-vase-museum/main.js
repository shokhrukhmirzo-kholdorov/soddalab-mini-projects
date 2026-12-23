// The museum inside a vase: the pattern of a vase in a courtyard turns into a menu and then into a door; inside is a domed hall
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease } from '../shared/utils.js';
import { U } from './materials.js';
import { buildCourtyard, buildFloor, buildMirror, SUN } from './courtyard.js';
import { buildTrees } from './tree.js';
import { buildVase, SHELF } from './vase.js';
import { buildPortals, THRESHOLD_Y, DOOR_Z } from './portal.js';
import { buildHall, MZ, TABLE_H } from './hall.js';
import { buildExhibit } from './exhibit.js';
import { buildFlower, prepareFlower, buildPetalNote } from './flower.js';
import { buildState, TOTAL } from './state.js';
import { buildCamera } from './camera.js';
import { buildPanel } from './panel.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
await runScene({
  total: TOTAL, cover: 25.6, background: 0x9fb4c8, exposure: 1.02, cam: { halfw: 2.3, dist: 10, mintg: .345, near: .1, far: 420, parallax: false },
  environment: { sky: 0x6f8fc0, power: .62, soft: .03, cards: [[40, 14, 0xd9a870, 1.1, 0, 1, -16], [16, 14, 0xc99562, .8, 15, 2, 0], [16, 12, 0xe0b27c, .9, -15, 1, -4], [40, 40, 0x9c7a56, .55, 0, -12, 0], [5, 5, 0xfff0d0, 26, -9, 9, 8], [22, 8, 0xe8d2b4, .7, 0, 3, 16]] },
  dof: { power: .62, max: .0075 }, bloom: [.20, .55, 1.25], color: { vignette: .26, contrast: .16, saturation: 1.05, grain: .012, aberration: .004 }, warmup: [2, 7.5, 13, 14.9, 17, 20, 25.6],
  async build({ scene, camera, renderer, Q, lang }) {
    const W = new THREE.Group(), courtyard = new THREE.Group();
    renderer.debug.checkShaderErrors = false;
    scene.add(W);
    U.uThreshold.value.set(0, SHELF + THRESHOLD_Y, DOOR_Z);
    const sun = new THREE.DirectionalLight(0xffe2bd, 4.3), sky = new THREE.HemisphereLight(0xa9c6f0, 0xb98a5c, .75);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(Q.shadow);
    scene.add(sun, sun.target, sky);
    const mirror = buildMirror(Q), floor = buildFloor(Q, mirror), me = buildCourtyard(Q), lemonTrees = buildTrees(Q, [[-5.7, -4.2, .98], [5.7, -4.2, .98], [-4.1, -10.6, .85], [4.1, -10.6, .85]]), vase = buildVase(Q), portalSet = buildPortals(Q);
    courtyard.add(me, floor, lemonTrees, vase, portalSet);
    const hall = buildHall(Q), exhibits = buildExhibit(Q, renderer), flower = buildFlower(Q), keepsake = buildPetalNote();
    hall.position.copy(U.uThreshold.value);
    hall.add(exhibits, flower);
    courtyard.add(keepsake);
    W.add(courtyard, hall);
    const H = buildState(calm), KM = buildCamera(camera, W, calm), PN = buildPanel(H, KM, lang), canvas = renderer.domElement, fk = new THREE.Vector3(), t1 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), rc = new THREE.Raycaster(), nq = new THREE.Vector3(), q4 = new THREE.Quaternion();
    exhibits.obtain(3, 0);
    H.drawn = exhibits.drawn;
    // the patterns of the chosen department are drawn in parts while the door opens: about 5 ms per frame at most
    let work = null, jobK = '';
    const inAdvance = () => {
      const [b, d] = H.wanted, k = `${b}-${d}`;
      if (k !== jobK) {
        jobK = k;
        work = (function* () {
          yield* portalSet.prepare(b, renderer);
          while (!exhibits.prepare(b, d)) yield;
          yield* prepareFlower(b, renderer);
        })();
      }
      for (const t0 = performance.now(); work && performance.now() - t0 < 5;) if (work.next().done) work = null;
    };

    // ---------- dragging and the wheel ----------
    let slider = null, onCanvas = false;            // on the canvas: the pointer is not over the interface
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => { slider = [e.clientX, e.clientY, 0]; });
    addEventListener('pointermove', (e) => {
      onCanvas = e.target === canvas;
      if (!slider) return;
      const dx = e.clientX - slider[0], dy = e.clientY - slider[1];
      slider[2] += Math.abs(dx) + Math.abs(dy);
      if (slider[2] > 4) {
        H.touch();
        KM.drag(dx, dy, H.v);
      }
      slider[0] = e.clientX;
      slider[1] = e.clientY;
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { slider = null; });
    canvas.addEventListener('wheel', (e) => {
      if (H.onTable()) {
        e.preventDefault();
        H.open((H.putFlower ?? H.unfold) - Math.sign(e.deltaY) * .08);
      }
    }, { passive: false });

    // what the ray has hit: { kind: portal, vase, exhibit or flower, i }
    const target = (ray) => {
      if (!ray) return null;
      rc.ray.copy(ray);
      rc.far = 1e4;
      if (H.v < 9.3 || H.v > 33.5) {
        const p = rc.intersectObjects(portalSet.P.filter((o) => o.visible).map((o) => o.front), false)[0];
        if (p) return { kind: 'portal', i: p.object.userData.department };
        return rc.intersectObject(vase.vessel, false)[0] ? { kind: 'vase' } : null;
      }
      if (H.inHall() && H.v < 18.9) {
        const p = rc.intersectObject(hall.shelves, false)[0];
        return p ? { kind: 'exhibit', i: p.instanceId } : null;
      }
      if (H.onTable()) {
        t1.set(0, 1.75, MZ).applyMatrix4(hall.matrixWorld);
        return ray.distanceToPoint(t1) < 1.15 * KM.k * U.uS.value ? { kind: 'flower' } : null;
      }
      return null;
    };
    window.__page = () => ({ v: H.v, manual: H.B.manual, waiting: H.B.waiting, department: H.department, craft: H.craft, exhibit: H.exhibit, ray: H.ray, unfold: H.unfold, keepsake: H.keepsake, travel: H.travel, menu: H.menuOpened(), unfolded: H.unfolded, active: H.active, swap: H.k.p, turn: KM.turn, screen: PN.screen(), inMotion: H.B.busy(), curtain: H.B.curtain, program: renderer.info.programs.length });
    let targetT = 0, count = 0;
    PN.connect({
      // bounds of the flower on the screen [left, top, right, bottom]
      blossomBox() {
        const p = flower.leaf.geometry.attributes.position, q = [1e9, 1e9, -1e9, -1e9];
        for (let i = 0; i < p.count; i += 3) {
          t1.fromBufferAttribute(p, i).applyMatrix4(flower.leaf.matrixWorld).project(camera);
          const x = (t1.x + 1) / 2 * innerWidth, y = (1 - t1.y) / 2 * innerHeight;
          q[0] = Math.min(q[0], x);
          q[1] = Math.min(q[1], y);
          q[2] = Math.max(q[2], x);
          q[3] = Math.max(q[3], y);
        }
        return q;
      },
      // place of an exhibit or a portal on the screen
      place(kind, i) {
        if (kind === 'portal') portalSet.P[i].getWorldPosition(t1);
        else if (kind === 'flower') t1.set(0, 1.75, MZ).applyMatrix4(hall.matrixWorld);
        else {
          hall.shelves.getMatrixAt(i, M4);
          t1.set(0, .8, -.4).applyMatrix4(M4).applyMatrix4(hall.matrixWorld);
        }
        t1.project(camera);
        return [(t1.x + 1) / 2 * innerWidth, (1 - t1.y) / 2 * innerHeight, t1.z];
      },
    });
    const M4 = new THREE.Matrix4();

    return {
      resize({ w, h }) { mirror.resize(w, h); },
      update(s) {
        const v = H.update(s), dt = s.live ? H.B.dt : 0;
        if (s.live) inAdvance();
        KM.update(s, v, dt, PN.place(innerWidth, innerHeight, s), innerWidth, innerHeight);
        const k = KM.k, inside = U.uInside.value > .5;
        U.uClock.value = s.clock;
        // courtyard
        courtyard.visible = !inside;
        hall.visible = inside || (v > 11.3 && v < 33.3);
        // lamps are dimmed, not switched off: a change in their number would rebuild every shader
        sun.intensity = inside ? 0 : 4.3;
        sky.intensity = inside ? 0 : .75;
        if (!inside) {
          const yq = ease(9.8, 12.5, v) * (1 - ease(32.2, 34, v)), y = 11 * (1 - yq) + 1.3 * yq, c = sun.shadow.camera, yy = 1 + yq * .8;
          sun.target.position.set(0, yy * k, (-2.4 * (1 - yq)) * k);
          sun.position.copy(SUN).multiplyScalar(22 * k).add(sun.target.position);
          Object.assign(c, { left: -y * k, right: y * k, top: y * k, bottom: -y * k, near: .5 * k, far: 48 * k });
          c.updateProjectionMatrix();
          sun.shadow.bias = -.0005;
          sun.shadow.normalBias = (.03 * (1 - yq) + .004 * yq) * k;
          lemonTrees.update(s.wave);
          vase.update(ease(4.1, 6.3, v) * (1 - ease(9.25, 10.9, v)), v > 10.66 ? 1 - ease(33.0, 33.75, v) : 0, s.wave(7) * 1.2);
          portalSet.update({ v, choice: H.department, above: H.above, upright: KM.isUpright || (innerWidth - 404) / innerHeight < 1.1, wave: s.wave, largeAllowed: v > 9.3 && v < 34.4, live: s.live });
          // petal: comes out of the mouth of the vase and lands softly on the pedestal
          const e = H.keepsake;
          keepsake.visible = e > .012;
          if (keepsake.visible) {
            const a = Math.min(1, e / .28), b = ease(.2, 1, e), t = 1 - b;
            keepsake.position.set(b * .60 + Math.sin(b * 9) * .07 * t, SHELF + (1.40 + .28 * ease(0, 1, a)) * (1 - b) ** 1.15 * 1 + .012, b * .40 + Math.cos(b * 7) * .06 * t * b);
            keepsake.rotation.set(Math.sin(b * 11) * .7 * t - .9 * (1 - a) + .22 * b, .95 + t * 4, Math.cos(b * 9) * .6 * t + .10);
            keepsake.scale.setScalar(.42 + 1.05 * a);
            keepsake.department(H.department);
          }
        }
        // hall
        if (hall.visible) {
          hall.update(H.table, s.px);
          const turn = .30 + s.wave(1) * .10 + KM.turn;
          exhibits.update({ k: H.k, chosen: H.exhibit, travel: H.travel, over: H.ray, overPower: H.rayK, turn, uz: ease(.05, .4, H.unfold) });
          const A = exhibits.patternAt, m = 1.12;
          KM.tall = A.p[1];
          flower.position.set(...A.p).multiplyScalar(m).applyAxisAngle(Y, turn);
          flower.position.y += TABLE_H + .006;
          flower.position.z += MZ;
          nq.set(...A.n).normalize().lerp(Y, .35 + .3 * H.unfold).normalize();
          flower.quaternion.setFromUnitVectors(Y, nq).premultiply(q4.setFromAxisAngle(Y, turn));
          flower.update({ b: H.unfold * (H.travel > .98 ? 1 : 0), clock: s.clock, wave: s.wave, bowl: A.k, size: A.o * m, dept: H.department, px: s.px });
        }
        // focus
        const fz = v < 9.4 ? [0, 1.9, .3] : v < 14.8 || v > 31 ? (v > 33 ? [0, 1.9, .3] : [0, 1.75, .5]) : null;
        if (fz) fk.set(...fz).multiplyScalar(k);
        else fk.set(0, 1.5055 + (v < 19 || v > 29.4 ? 2 : 1.9) * .125, .445 + (v < 19 || v > 29.4 ? -13.5 : MZ) * .125).multiplyScalar(k);
        if (!fz && v >= 19 && v <= 29.4) fk.addScaledVector(t1.copy(camera.position).sub(fk).normalize(), .42 * .125 * k);
        PN.update(s);
        if (s.live && s.ray && onCanvas && !slider && count++ % 3 === 0) {
          const n = target(s.ray), key = n ? n.kind + (n.i ?? '') : '';
          if (key !== targetT) {
            targetT = key;
            canvas.style.cursor = n ? 'pointer' : 'grab';
            if (H.B.manual || n) {
              if (n?.kind === 'portal' && H.B.manual) H.gaze(n.i);
              if (n?.kind === 'exhibit' && H.B.manual) H.ray = n.i;
            }
          }
        }
      },
      focus: () => fk,
      drawMirror(r, cam) {
        const v = H.v, y = U.uInside.value > .5 || (v > 12 && v < 32.4);
        mirror.U.uMirrorB.value = y ? 0 : 1;
        if (!y) mirror.draw(r, cam, scene, [floor, hall]);
      },
      press(b) {
        H.touch();
        if (H.over) {
          H.menu(false);
          return true;
        }
        const n = target(b.ray);
        if (!n) return false;
        if (n.kind === 'vase') H.v < 4 || H.v > 33.5 ? H.menu(true) : 0;
        else if (n.kind === 'portal') H.select(n.i, 0);
        else if (n.kind === 'exhibit') H.obtain(n.i);
        else H.pressFlower();
        return true;
      },
    };
  },
});
