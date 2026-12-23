// A harbour in a drop: a working port panel inside a ball of water on a desk
import * as THREE from 'three';
import { runScene, LANG } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { TOTAL, GATE, BERTH, GROUND, CONTAINER, SLOT_X, HANG_SPOT, TRUCK_Z, RP, MY, K, YB, place } from './setting.js';
import { buildPort } from './port.js';
import { buildDrop } from './water-drop.js';
import { buildDesk } from './desk.js';
import { buildPath } from './road.js';
import { buildTruck, CHASSIS } from './truck.js';
import { buildCamera } from './camera.js';
import * as Vq from './event.js';
import { buildChoice } from './choice.js';
import { buildPanel } from './panel.js';
import { buildCue } from './cue.js';

const V = THREE.Vector3, Y = new V(0, 1, 0), LITE_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.title = LANG === 'en' ? 'A Harbour in a Drop' : 'Tomchidagi bandargoh';
const BOLLARD_STEP = 22;   // distance between two bollards: the rope meets a bollard again
const B = buildControls({ total: TOTAL, gate: GATE });

await runScene({
  total: TOTAL, cover: 26.1, background: 0x030a0b, exposure: 1.02, warmup: [7, 18, 27],
  environment: { sky: 0x0a1d1e, power: .8, soft: .02, cards: [[7, 5, 0xcdefff, 6, -11, 9, 7], [2.5, 12, 0x9fe6de, 5, 13, 5, 2], [1.6, 11, 0xffa95c, 6, -13, 1.5, -6], [12, 2.4, 0xd8f6ff, 3.4, 2, 14, -4], [12, 1.4, 0x57b9b4, 1.6, 5, -2, -14], [20, 8, 0x9fc4c0, .5, 0, 5, 15]] },
  cam: { halfw: 2.1, dist: 10, mintg: .30, near: .1, far: 200, parallax: false },
  bloom: [.2, .5, 1.6], dof: { power: .35, max: .011 }, color: { vignette: .3, contrast: .16, saturation: 1.06, grain: .014, aberration: .006 },
  async build({ scene, camera, renderer, Q }) {
    const P = await buildPort({ renderer, Q }), waterDrop = buildDrop({ scene, Q }),
      desk = buildDesk({ scene, Q }), road = buildPath({ deskS: scene, portS: P.scene, Q }),
      truck = buildTruck(3 / K);
    scene.add(truck);
    const cam = buildCamera(waterDrop, LITE_MOTION), H = buildChoice({ B }), panel = buildPanel({ B, H, camera, waterDrop, lang: LANG }),
      fk = new V(), v1 = new V(), v2 = new V(), m4 = new THREE.Matrix4(), qb = new THREE.Quaternion().setFromAxisAngle(Y, -YB);
    [P.crane2, P.crane3].forEach((k, i) => k.grip.add(P.hangingCargo(i)));
    // the shaders of the port compile in the background together with those of the desk
    renderer.setRenderTarget(waterDrop.rt);
    renderer.compile(P.scene, waterDrop.cam);
    renderer.setRenderTarget(null);
    let upright = 0, W = 1, HH = 1, oldPort = -1, queue = 0, paintedId = ''; road.build(BERTH[2], 2); P.crate.configure(BERTH[2].cargoes[0]);

    const driveTruck = (m, world, s, g) => {   // puts the truck on the road
      const q = road.point(s);
      m4.makeBasis(q.t, q.u, q.y);
      m.quaternion.setFromRotationMatrix(m4);
      if (world === 'port') {
        waterDrop.toPort(q.p, YB, m.position);
        m.quaternion.premultiply(qb);
        m.scale.setScalar(g * K);
      } else { m.position.copy(q.p); m.scale.setScalar(g); } m.rollTo(s / g * 1);
      return q;
    };
    const S = {
      resize({ w, h, ratio }) {
        W = innerWidth;
        HH = innerHeight;
        upright = ratio < .8 ? 1 : 0;
        waterDrop.resize(w, h);
        const mk = Q.low ? .5 : .7;
        P.mirror.resize(w * mk * .8, h * mk * .8);
        desk.mirror.resize(w * mk * .7, h * mk * .7);
        panel.resize(W, HH);
      },
      update(s) {
        const v = B.update(s), wave = s.wave, f = s.f;
        H.update(s, v);
        const h = H.current, pr = h.pr, p = BERTH[pr], yk = p.cargoes[h.yk], z = p.slots[h.yk];
        if (road.current.berth !== pr) road.build(p, pr); if (P.crate.cargo !== yk) { P.crate.cargo = yk; P.crate.configure(yk); }
        // ---- camera ----
        const kh = { P: p, P0: BERTH[h.pr0], k: h.prK, z: lerp(z, h.z0 ?? z, 1 - h.ykK), z0: BERTH[h.pr0].slots[0], kd: upright, yaw: h.yaw, pitch: h.pitch, orb: h.orb, orbP: h.orbP },
          c = cam(v, kh), calmK = LITE_MOTION ? .3 : 1;
        camera.position.copy(c.p);
        camera.up.set(0, 1, 0);
        const ic0 = waterDrop.toPort(c.p, h.yaw, v1).distanceTo(v2.set(0, MY, 0)) < RP * 1.3,
          viewLength = camera.position.distanceTo(c.l);
        const pa = (s.live && !LITE_MOTION ? 1 : 0) * viewLength * .035;
        camera.lookAt(c.l);
        camera.updateMatrixWorld();
        v1.setFromMatrixColumn(camera.matrixWorld, 0);
        v2.setFromMatrixColumn(camera.matrixWorld, 1);
        camera.position.addScaledVector(v1, (s.mouse.x * pa + wave(3) * viewLength * .006 * calmK)).addScaledVector(v2, s.mouse.y * pa * .5 + wave(2, 1) * viewLength * .004 * calmK);
        camera.lookAt(c.l);
        camera.updateMatrixWorld();
        const inside = ic0, md = waterDrop.toPort(camera.position, h.yaw, v1).distanceTo(v2.set(0, MY, 0)),
          insideK = Math.max(1 - ease(RP * .98, RP * 1.28, md), ease(6.5, 7.6, v) * (1 - ease(22.6, 23.3, v)));
        // ---- port ----
        const kr = Vq.craneState(v, p, lerp(h.z0 ?? z, z, h.ykK)), holder = Vq.containerHolder(v), aj = Vq.separation(v);
        P.B.forEach((b, i) => {
          const a = h.liveK[i], q = BERTH[i], su = i === 0 ? 17 * h.giveWay[0] : i === 2 ? BOLLARD_STEP * h.giveWay[1] : 0, bz = q.craneZ + su + wave(1, i * 2.1) * 3.2 * a,
            bx = HANG_SPOT.x + (wave(3, i) * 8 - 1) * a, by = 34 - (.5 + .5 * wave(5, i * 1.7)) * 5 * a;
          if (i === pr) b.crane.setPose(kr.z + (bz - q.craneZ) * a, kr.x + (bx - HANG_SPOT.x) * a, kr.y + (by - 34) * a + 4.1 * ease(0, .55, aj) + wave(5) * .1 * aj, kr.b, holder === 'crane' ? wave(6) * .10 : 0);
          else b.crane.setPose(bz, bx, by);
          b.box.forEach((o, j) => { o.visible = !(i === pr && j === h.yk && holder !== 'slot'); });
          b.ship.position.y = wave(4, i * 1.3) * .16; b.ship.rotation.z = wave(3, i) * .004;
        });
        const su3 = BOLLARD_STEP * h.giveWay[1];
        P.B[2].ship.position.z = P.B[2].ropes.position.z = su3;
        P.foam(2, su3);
        P.B[0].ship.position.z = P.B[0].ropes.position.z = 9 * h.giveWay[0];
        P.foam(0, 9 * h.giveWay[0]);
        P.crane2.setPose(-23 + su3 + wave(1) * 4, -2 + wave(2, .6) * 12, 30 + wave(4, 2) * 4.5);
        P.crane3.setPose(-14 + wave(1, 2) * 3, wave(3, 1.4) * 11, 29 + wave(4, 4) * 5);
        // the container on the crane
        if (paintedId !== yk.id) { paintedId = yk.id; for (const k of [P.container, truck.container, P.truck.container]) { k.color(yk.color); k.writeNumber(yk.id); } }
        const container = P.container, held = holder === 'crane'; container.visible = held; P.crate.visible = held && aj > .001;
        if (held) {
          const tb = wave(6) * .10 * (1 - aj);
          place(p, kr.x + tb, kr.y - CONTAINER.h / 2, kr.z, container.position);
          container.rotation.set(0, p.heading + kr.b, 0);
          container.separate(aj, wave(5));
          container.updateMatrixWorld();
          P.crate.update(aj, container.matrixWorld, s.clock, h.row, wave);
        }
        // ---- truck and water road ----
        const yh = road.current, gk = yh.magnitude, sG = gk(yh.gate), ms = Vq.truckWay(v, yh, sG),
          g = gk(ms), half = 9 * g, came = v < 22.9, pm = P.truck;
        pm.container.visible = v > 23.45;
        truck.container.visible = true;
        truck.container.separate(0);
        pm.container.separate(0);
        pm.visible = v > 18.8 && ms - half < yh.wall; truck.visible = !inside && ms + half > yh.wall && ms < yh.total - .05;
        if (came) {
          const u = ease(18.8, 20.9, v), e = 1 - u;
          place(p, lerp(-33, SLOT_X, 1 - e * e), GROUND + .05, lerp(33, TRUCK_Z, u), pm.position);
          pm.rotation.set(0, p.heading - Math.PI / 2 * u, 0);
          pm.scale.setScalar(1);
          pm.rollTo(u * 24 - 24);
        } else if (pm.visible) { driveTruck(pm, 'port', ms, g); }
        if (truck.visible) driveTruck(truck, 'desk', ms, g);
        const u1 = Vq.roadEnd(v, yh), yb = u1 > .02;
        for (const o of road.L.port) o.visible = yb;
        for (const o of road.L.desk) o.visible = yb && !inside && u1 > yh.wall - .05;
        road.U.uS1.value = u1;
        road.U.uF.value = f;
        road.U.uMs.value.set(ms, g, v > 23.4 && v < 34.7 ? 1 : 0, v < 34.7 ? 1 : 0);
        const ab = Vq.archHeight(v);
        road.gate.visible = !inside && ab > .01;
        road.gate.scale.set(lerp(.7, 1, ab), Math.max(.001, ab), lerp(.6, 1, ab));
        road.UG.uOpen.value = Vq.curtainOpen(v);
        road.UG.uView.value = ease(0, .15, ab);
        const back = ms - 7.4 * g, wetness = 1 - ease(33.4, 36.2, v);
        road.drops(v > 28.5 ? back : -9, inside ? 0 : wetness);
        road.current.trail.forEach((q, i) => desk.u.uIz.value[i].copy(q));
        desk.u.uIzS.value.set(v > 28.6 ? back - yh.iz1 : 0, v > 28.6 && back > yh.iz1 ? wetness : 0, ease(32.5, 36, v) * 1.2 - .1);
        if (truck.visible) {
          const q = road.point(ms), kk = ease(.5, .02, q.p.y);
          desk.u.uM.value.set(q.p.x, q.p.z, q.t.x, q.t.z);
          desk.u.uMk.value.set(kk, g);
        } else desk.u.uM.value.y = -50;
        desk.u.uF.value = f;
        // ---- drop ----
        const U = waterDrop.U;
        U.uF.value = f;
        U.uNear.value = 1 - ease(RP * 2.4, RP * 1.45, md);
        const dv = road.point(yh.wall).p;
        v1.copy(dv).sub(waterDrop.C).normalize();
        U.uT.value[0].set(v1.x, v1.y, v1.z, Math.sin((v - 24.3) * 9) * ease(24.2, 24.7, v) * Math.exp(-Math.max(0, v - 24.8) * 1.5));
        for (let i = 1; i < 4; i++) {
          const b = h.touching[i - 1];
          if (b) U.uT.value[i].set(b.x, b.y, b.z, Math.sin((s.clock - b.t) * 11) * Math.exp(-(s.clock - b.t) * 1.7) * .9);
          else U.uT.value[i].w = 0;
        }
        waterDrop.shell.visible = !inside; waterDrop.screen.visible = inside; for (const o of desk.group) o.visible = !inside; desk.keyLight.visible = true;
        const hk = Math.max(ease(5.0, 6.2, v) * (1 - ease(7.6, 9.0, v)), ease(22.6, 23.3, v) * (1 - ease(24.0, 24.9, v))),
          t1 = v < 15;
        waterDrop.ring.visible = hk > .004;
        waterDrop.filmU.uRing.value = ease(0, .25, hk);
        waterDrop.filmU.uHole.value = t1 ? lerp(1.95, lerp(.86, 1.95, ease(7.5, 9.0, v)), ease(5.0, 6.35, v)) : lerp(2.0, lerp(1.02, 2.0, ease(24.0, 24.9, v)), ease(22.6, 23.7, v));
        waterDrop.filmU.uShake.value = .30 * hk * hk * Math.exp(-(((v - (t1 ? 5.9 : 23.7)) / .8) ** 2)) * (LITE_MOTION ? 0 : 1);
        // ---- port pass ----
        const Ru = lerp(RP, 900, insideK);
        P.dome.position.set(0, inside ? 0 : MY, 0);
        P.dome.scale.setScalar(Ru * .999);
        P.sea.material.uniforms.uR.value = Ru;
        P.sea.material.uniforms.uInside.value = insideK;
        P.sea.material.uniforms.uF.value = f;
        P.coast.visible = insideK > .5;
        P.scene.fog.density = .0022 * insideK;
        P.lampGlow.material.uniforms.uK.value = .9;
        const bk = insideK, kn = P.target;
        place(p, 0, 12, Math.min(26, z), v1);
        kn.set(0, 10, 0).lerp(v1, bk);
        P.sun.target.position.copy(kn);
        P.sun.position.copy(kn).add(v1.set(-62, 62, 78));
        const ks = P.sun.shadow.camera, ky = lerp(98, 46, bk);
        if (Math.abs(ks.right - ky) > .3) {
          ks.left = ks.bottom = -ky;
          ks.right = ks.top = ky;
          ks.near = 5;
          ks.far = 260;
          ks.updateProjectionMatrix();
        }
        P.placeCraneLights();
        const near = inside ? .6 : Math.max(.6, md - RP * 1.25), far = inside ? 1400 : md + RP * 1.4,
          lens = 1 + .42 * ease(RP * 1.6, RP * 3.6, md) * (1 - ease(22, 22.1, v) * (1 - ease(25.2, 27.4, v)));
        waterDrop.cameraMatch(camera, h.yaw, near, far, lens);
        waterDrop.border(camera, inside);
        P.lampGlow.material.uniforms.uPx.value = s.px * lens;
        const fz = inside ? this_focus(v, p, z) : 1;
        S.focal = inside ? 3 - 1.6 * ease(15.2, 17, v) * (1 - ease(21, 22.3, v)) : null;
        waterDrop.filmU.uZk.value = inside ? S.focal / fz : .05;
        waterDrop.filmU.uFk.value = S.focal || 3;
        waterDrop.filmU.uSoft.value = ease(6.6, 8.2, v) * (1 - ease(22, 22.8, v));   // the picture stays sharp while flying through
        desk.uZ0.value.x = camera.position.distanceTo(waterDrop.C) + 1.9;
        if (!inside) {
          this_focalDesk(v, truck, fk);
          fk.lerp(v1.copy(camera.position).sub(waterDrop.C).setLength(RP / K).add(waterDrop.C), ease(RP * 2.6, RP * 1.8, md));   // near the film of water the focus is on the surface of the ball
        }
        if (s.tier !== oldPort) { oldPort = s.tier; waterDrop.setSamples(s.tier > 3 ? 0 : s.tier > 1 ? 2 : Q.ms); }
        const shadow = s.tier < 2 || queue++ % 2 === 0; if (shadow) renderer.shadowMap.needsUpdate = true;
        if (inside || !Q.low) {
          renderer.setClearAlpha(0);
          P.mirror.draw(renderer, waterDrop.cam, P.scene, [P.sea, P.dome, P.lampGlow]);
          renderer.setClearAlpha(1);
          P.sea.material.uniforms.uMirrorK.value = 1;
        } else P.sea.material.uniforms.uMirrorK.value = 0;
        renderer.setRenderTarget(waterDrop.rt); renderer.clear(); renderer.render(P.scene, waterDrop.cam); renderer.setRenderTarget(null);
        renderer.shadowMap.needsUpdate = shadow && !inside;
        if (!inside) desk.mirror.draw(renderer, camera, scene, [desk.surface, waterDrop.ring, waterDrop.screen]);
        panel.update(s, v, { h, p, yk, inside, waterDrop, ms, yh, curtain: c.curtain });
      },
      focus: () => S.focal ?? fk,
      press: (b) => pressed(b),
    };
    const this_focus = (v, p, z) => {
      place(p, v > 9.3 ? HANG_SPOT.x : 4, v > 9.3 ? 28 : 12, v > 9.3 ? z : 20, v1);
      return Math.max(6, v1.sub(waterDrop.cam.position).dot(waterDrop.cam.getWorldDirection(v2)));
    };
    const this_focalDesk = (v, m, o) => { o.set(0, 1.9, 1.35); if (m.visible) o.lerp(m.position, ease(25, 26.6, v) * (1 - ease(33.4, 34.6, v))); };
    window.__page = () => ({ v: B.v, manual: B.manual, waiting: B.waiting, berth: BERTH[H.current.pr].number, cargo: BERTH[H.current.pr].cargoes[H.current.yk].id, holder: Vq.containerHolder(B.v), separation: Vq.separation(B.v), yaw: H.current.yaw, orb: H.current.orb, shipped: H.amount(B.v), truckOnDesk: truck.visible, row: H.current.row, tracking: H.current.tracking, innermost: waterDrop.screen.visible, giveWay: H.current.giveWay.map((x) => +x.toFixed(2)), curtain: +panel.curtain.style.opacity || 0, places: pressed.places() });
    const pressed = buildCue({ B, H, waterDrop, camera, truck, canvas: renderer.domElement, M: panel.M });
    return S;
  },
});
