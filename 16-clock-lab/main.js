// The Laboratory Inside a Clock: a booking page where a robot arm brings you your time
import { Vector3, Quaternion } from 'three';
import { runScene, LANG } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { TOTAL, COVER, COUNT, SLOT, HOLD_Y, angle } from './measures.js';
import { EQUIPMENT, FIRST_DAY, chart } from './data.js';
import { buildState, smooth, near } from './state.js';
import { Robot, materials } from './robot.js';
import { buildDial } from './dial.js';
import { buildDome, studio, environment } from './dome.js';
import { buildKey } from './key.js';
import { buildCamera } from './camera.js';
import { armPose, timeline, REST, HOLDING, LOWERING } from './motion.js';
import { controller } from './dragging.js';
import { ui } from './panel.js';
import { forward } from './kinematics.js';

const TAU = Math.PI * 2, P = new Vector3(), P2 = new Vector3(), K = new Quaternion();
const H = buildState(), U = ui(H, LANG);

await runScene({
  total: TOTAL, cover: COVER, background: 0x86ad9d, exposure: 1.07, environment,
  cam: { halfw: .1, dist: 14, mintg: .268, near: .5, far: 220, parallax: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : [.5, .28] },
  bloom: [.2, .55, 1.6], dof: { power: .55, max: .0065 }, color: { vignette: .2, contrast: .1, saturation: 1.06, grain: .014, aberration: 0 },
  warmup: [0, 5.5, 12.5, 16, 24.5, COVER],
  async build({ THREE, scene, camera, renderer, Q }) {
    const background = studio(scene, Q), mat = materials(), robot = new Robot(mat), dial = buildDial({ renderer }), dome = buildDome(), key3 = buildKey(), rig = buildCamera(camera);
    scene.add(dial.group, robot, dome.group); robot.keyPlace.add(key3.group); key3.group.position.y = -.14; key3.group.scale.setScalar(1.12);
    const green = new THREE.PointLight(0x35ff96, 0, 5, 1.7), redRay = new THREE.PointLight(0xff2a20, 0, 4, 1.7); scene.add(green, redRay);

    const sPhi = smooth(), sRig = smooth(), turnS = smooth(), sBusy = Array.from({ length: COUNT }, smooth), sColor = [smooth(), smooth(), smooth()];
    const lift = Array(COUNT).fill(0), ray = Array(COUNT).fill(0), takenGlow = Array(COUNT).fill(0), busyN = Array(COUNT).fill(0);
    const color = EQUIPMENT.map((j) => new THREE.Color(j.color)), baseBusy = chart(0, FIRST_DAY), turning = { n: 0, day: null };
    let wide = 0, exact = null;
    const D = controller({ canvas: document.getElementById('stage'), camera, H, dial, exactState: () => exact });

    window.__page = () => ({ clock: exact?.clock,
      v: H.v, manual: H.B.manual, waiting: H.B.waiting, ...H.choice, plan: H.plan, awaits: !!H.waiting, offer: H.offer(), phi: exact?.phi, inPlace: H.inPlace(),
      day3d: exact?.turn, error: exact?.error, held: exact?.held, mine: dial.mine.position.toArray(), screen: D.screen, slotScreen: D.slotScreen, blockScreen: D.blockScreen,
    });

    return {
      resize({ w, h }) { rig.resize(innerWidth, innerHeight, U.place(), U.passPlace()); },
      update(s) {
        const v = H.update(s), T = timeline(v), t = H.choice, q = armPose(v, s), active = t.active, dt = s.live ? H.B.dt : 0, drag = D.drag;
        // angle of the arm: the chosen slot, or the angle under the finger while dragging
        const u0 = H.slot(v), search = (S, x) => (s.live ? near(x, S.value) : x), proceed = (f) => Math.min(1.9, .55 + f * .55);
        const phiH = drag?.kind === 'block' ? sPhi.take(s, 'slide', search(sPhi, drag.phi), .3) : sPhi.take(s, active ? 'q' + t.h : 'n', search(sPhi, u0), proceed);
        const phiK = sRig.take(s, drag ? 'q' + t.h : active ? 'q' + t.h : 'n', search(sRig, u0), proceed);
        // at the end the chosen slot must not hide behind the robot or under the pass: both the camera and the arm turn towards it
        const nH = search(sPhi, drag?.kind === 'block' ? drag.phi : u0), nK = search(sRig, u0), edge = nK - near(0, nK), G = Math.PI / 180;
        const turn2 = v > 20 && active ? Math.max(0, edge - 15 * G) + Math.min(0, edge + 55 * G) : 0, remaining = turn2 * ease(34, 36.5, v);
        const base = near(REST + turn2, nH) - remaining, baseK = near(0, nK) + turn2 - remaining, phi = lerp(base, phiH, q.inSlot);
        H.inPlace = () => !D.drag && sPhi.finished(s.clock);
        wide = s.live ? wide + ((drag?.wide ? 1 : 0) - wide) * (1 - Math.exp(-dt * 4)) : 0;

        // dial: one full turn when the day changes, the bookings move to the new day
        if (active && t.day !== null && t.day !== turning.day) { if (turning.day !== null && v > 5.4) turning.n += Math.sign(t.day - turning.day); turning.day = t.day; }
        if (!active || t.day === null) turning.day = t.day;
        const turnN = drag?.kind === 'dial' ? turnS.take(s, 'dialDrag', drag.turn, .12) : turnS.take(s, 'b' + turning.n, turning.n * TAU, (f) => (f > 3 ? 1.5 : .8));
        const turn = (D.direction || 1) * TAU * T.spin + turnN;
        const jd = H.busy(H.j, drag?.kind === 'dial' ? drag.day : H.d), kn = `${active}|${H.j}|${H.d}|${t.red}|${drag?.kind === 'dial' ? drag.day : ''}`, kk = drag?.kind === 'dial' ? 1 : T.dayK;
        for (let k = 0; k < COUNT; k++) busyN[k] = Math.max(0, sBusy[k].take(s, kn, lerp(baseBusy[k], k === t.red ? 0 : jd[k], kk), .9));

        // signs of light and lift
        const offer = H.offer(), waitS = v > 7.6 && t.h === null && active, pulse = .5 + .5 * s.wave(19);
        for (let k = 0; k < COUNT; k++) {
          const isFree = !jd[k] && k !== t.red, over = s.live && D.over === k && v > 7.2 && v < 27 && isFree, target = drag?.targetK === k;
          let n = waitS && isFree ? .16 + .1 * s.wave(12, -k * .8) : 0;
          if (!active) n = Math.max(n, k === 3 ? .55 * ease(8, 8.5, v) * (1 - ease(9.3, 10, v)) * (.6 + .4 * pulse) : 0);
          if (k === offer && t.clash) n = Math.max(n, ease(17.4, 18.2, v) * (1 - ease(21, 22, v)) * (.35 + .4 * pulse));
          if (k === t.h && !(t.clash && t.h === t.red)) n = Math.max(n, T.mineGlow * .95);
          if (target) n = Math.max(n, .7); if (over) n = Math.max(n, .4);
          const e = s.live ? 1 - Math.exp(-dt * 9) : 1; ray[k] += (n - ray[k]) * e; lift[k] += ((over ? .05 : 0) - lift[k]) * e;
          takenGlow[k] = k === t.red ? T.red * (.5 + .22 * pulse) : 0;
        }
        dial.update({ arc: T.arc, turn, busy: busyN, lift, ray, takenGlow }); background.spotSize(15.2 + 2.2 * T.arc);

        // paint and joints of the robot
        const c = color[H.j]; mat.paint.color.setRGB(...['r', 'g', 'b'].map((n, i) => sColor[i].take(s, 'j' + H.j, c[n], .9)));
        robot.lamp.material.emissiveIntensity = T.lamp * (1.6 + .5 * s.wave(5));
        robot.setPose({ phi, a1: q.a1, a2: q.a2, a3: q.a3, q: q.q }); robot.updateMatrixWorld(true);

        // the block of the visitor: grows in the slot, travels in the gripper, returns to the slot
        const mine = dial.mine, held = v >= HOLDING && v < LOWERING; mine.visible = T.mine > .004; mine.scale.set(1, Math.max(.004, T.mine), 1);
        if (held) { robot.holder.getWorldPosition(P); robot.holder.getWorldQuaternion(K); mine.quaternion.copy(K); mine.position.copy(P).add(P2.set(0, -HOLD_Y, 0).applyQuaternion(K)); }
        else dial.intoSlot(mine, angle(t.h ?? 3), T.arc, -SLOT.depth + (v < 12 ? lift[t.h ?? 3] : 0));
        dial.matMine.emissiveIntensity = .1 + .22 * T.mineGlow;
        dial.red.visible = t.red >= 0 && T.red > .004; dial.intoSlot(dial.red, angle(Math.max(0, t.red)), T.arc, -SLOT.depth); dial.red.scale.set(1, Math.max(.004, T.red), 1);
        dial.matRed.emissiveIntensity = .12 + .14 * pulse * T.red;
        green.position.copy(mine.position); green.position.y = .12; green.intensity = T.mineGlow * 1.2;
        redRay.position.copy(dial.red.position); redRay.position.y = -.03; redRay.intensity = dial.red.visible ? T.red * 2.2 : 0;

        dome.height(T.dome); key3.update(T.keys, .8 + .2 * s.wave(7));
        rig.update(v, { near: T.near, phi: phiK, base: baseK, wide, wave: s.wave, pass: ease(30, 32, v) * (1 - ease(34, 35.4, v)) });
        const f = forward(q); exact = { v, clock: s.clock, phi, phiH, turn, held, canGrab: !H.plan && (v > 13.4 && v < 15.02 || v > 17.6 && v < 21.06), error: Math.hypot(f.r - q.target.r, f.y - q.target.y), rig };
        D.update(s); U.update(v, s);
      },
      focus: () => rig.target,
      press: () => false,
    };
  },
});
