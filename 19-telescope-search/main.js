// Search inside a telescope: desert -> lens portal -> Saturn's rings -> observatory desk
import { runScene } from '../shared/engine.js';
import { ease, lerp, keys } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { buildState } from './state.js';
import { buildInterface } from './interface.js';
import { CATALOG } from './catalog.js';
import { backgroundQueue } from './background.js';
import { bakeSky, skyDome, stars, ringSection } from './space.js';
import { buildBody, R } from './bodies.js';
import { iceField } from './ice.js';
import { buildLens } from './lens.js';
import { buildDesert } from './desert.js';
import { buildHall, rayColumn, DESK_Y } from './hall.js';
import { buildDrag } from './dragging.js';
import * as Y from './path.js';

const B = buildControls({ total: Y.TOTAL, gates: Y.GATES, calm: 25 }), H = buildState(B);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Layout by the kind of screen. sh*: place of the lens centre on the screen (0..1)
const PLACE = {
  pc: { a: 2.62, b: 1.62, zA: 9.9, zC: 9.3, yA: -1.85, yC: .35, shA: [.5, .385], shF: [.5, .44], shC: [.36, .47], house: [-14.6, -1.3, -21, .92], tT: .30, left: [-3.7, -1.5], right: [3.15, -1.7], sand: 0, yL: .62, lensY: 1.42 },
  landscape: { a: 2.62, b: 1.62, zA: 8.3, zC: 7.9, yA: -1.75, yC: .35, shA: [.315, .47], shF: [.5, .40], shC: [.275, .50], house: [20.5, -1.5, -21, .74], tT: .30, left: [-3.1, -1.6], right: [2.75, -1.7], sand: 0, yL: .62, lensY: 1.42 },
  phone: { a: 2.12, b: 1.80, zA: 13.6, zC: 13.2, yA: 1.0, yC: 1.0, shA: [.5, .57], shF: [.5, .38], shC: [.5, .275], house: [-2.7, -3.75, -1.6, .33], tT: .42, left: [-2.6, -1.7], right: [2.25, -1.8], sand: -.9, yL: .8, lensY: 1.22 },
};
const screenKind = () => (innerWidth / innerHeight < .8 ? 'phone' : innerHeight <= 520 ? 'landscape' : 'pc');

await runScene({
  total: Y.TOTAL, cover: 25.6, background: 0x04060f, shadow: true,
  cam: { halfw: 2.3, dist: 10, mintg: .36, near: .05, far: 400, parallax: false },
  bloom: [.30, .55, 1.7], dof: { power: .2, max: .005 },
  color: { vignette: .30, contrast: .16, saturation: 1.05, grain: .014, aberration: .008 },
  warmup: [1.2, 7, 12, 17.6],   // the hall and the ice are prepared in the background after the page is open
  environment: { sky: 0x0c1226, power: .75, soft: .015, cards: [
    [9, 4, 0xffe0b4, 9, -6, 9, 8], [3, 10, 0xffc98e, 7, -12, 0, 3], [2.6, 9, 0xffd2a0, 5, 12, 2, 5], [2, 8, 0x86a6ff, 4, 12, 5, -4], [16, 3, 0xffb878, 2.6, 0, -8, 9], [24, 7, 0xe8c8a0, .55, 0, 3, 15], [10, 3, 0x5f7fe0, 3, 3, 12, -5], [3, 3, 0xffe2b0, 16, 5, 7, 9], [22, 5, 0x3a2412, 1.4, 0, -12, -2]] },

  async build({ THREE, scene, camera, renderer, Q, lang }) {
    const V3 = THREE.Vector3, UI = buildInterface(H, B, lang), skyR = bakeSky(renderer), sky = skyR.tex, ringT = ringSection();
    const portal = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.min(Q.ms, 4) });
    const lens = buildLens({ tex: portal.texture, Q }), desert = buildDesert({ Q }), hall = buildHall({ Q }), rayU = rayColumn({ Q });
    scene.add(lens.group, desert.group); scene.fog = new THREE.FogExp2(0x101c40, .02);

    // lights: the same number in both settings, only place and power change
    const keyLight = new THREE.DirectionalLight(0xffffff, 1); keyLight.castShadow = true; keyLight.shadow.mapSize.setScalar(Q.shadow); keyLight.shadow.bias = -.0005;
    keyLight.shadow.normalBias = .03;
    Object.assign(keyLight.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 }); scene.add(keyLight, keyLight.target);
    const p1 = new THREE.PointLight(0xffa04a, 1, 0, 1.7), p2 = new THREE.PointLight(0xffa04a, 1, 0, 1.7), p3 = new THREE.PointLight(0x7fa0ff, 1, 0, 1.7), half = new THREE.HemisphereLight(0x3a55a0, 0x3a2010, .5);
    scene.add(p1, p2, p3, half);
    for (const x of [keyLight, p1, p2, p3, half]) x.layers.enable(2);   // the number of lights is equal for both cameras, so every material stays in one program

    // sky: outside (desert, hall) and inside the telescope (layer 2)
    const osA = skyDome(sky, { horizon: 1 }), yuA = stars(Q.amount(2200), 5, { lower: -.02 }), osF = skyDome(sky), yuF = stars(Q.amount(2600), 11);
    scene.add(osA, yuA, osF, yuF); for (const x of [osF, yuF]) x.layers.set(2);

    const J = Object.fromEntries(CATALOG.map((o) => { const j = buildBody(o, { ringT, Q }); j.layer(2); j.p = j.f = 0; j.sx = j.sy = 0;
      return [o.id, j]; }));
    // blocks of ice in front of the rings: [forward, right, height, size, shape]
    const ice = iceField({ Q, viewPoint: Y.RING_CAMERA, forward: Y.RING_FORWARD, mainBlocks: [[1.72, 1.02, .52, .50, 0], [2.7, 1.62, 1.22, .42, 1], [1.55, -.80, .28, .27, 1], [1.62, .10, .12, .19, 2], [3.5, -.95, .72, .17, 0], [3.0, -.12, .52, .19, 1], [3.3, .55, 1.42, .17, 2], [5.2, .35, .62, .19, 0], [4.8, -2.2, .45, .20, 2], [2.0, 1.75, .18, .30, 2], [6.4, 1.6, 1.9, .10, 0], [7.5, -.6, 1.05, .16, 1]] });
    // only the bodies needed for the first frames load at the start, the others queue in the background
    const F0 = backgroundQueue({ scene, camera, renderer, target: portal, ms: Q.ms }); let iceAdded = false, hallAdded = false;
    const addBody = (j) => { if (!j.ready) { j.ready = true; scene.add(j.group); } }, addHall = () => { if (!hallAdded) { hallAdded = true; scene.add(hall.group, rayU); } };
    const addIce = () => { if (!iceAdded) { iceAdded = true; J.saturn.tilted.add(ice); ice.traverse((x) => x.layers.set(2)); } };
    addBody(J.saturn); addBody(J.sadalmelik);
    F0.queue([hall.group, rayU], addHall); F0.queue([ice], addIce); for (const j of Object.values(J)) if (!j.ready) F0.queue([j.group], () => addBody(j));

    const spaceCam = new THREE.PerspectiveCamera(); spaceCam.matrixAutoUpdate = true;
    const SUN = new V3(-.70, .46, .55).normalize(), F = new V3(), place = new V3(), turn = new THREE.Quaternion(), far = new V3(), t1 = new V3(), t2 = new V3(), O = new V3(), MINI = new V3(), t3 = new V3();
    let C = PLACE.pc, w = 1, h = 1, tanV = .36, dS = Y.D0, turnS = 0, holdS = 0, drawS = 0, oldK = 0, labels = [], lastState = null;
    const follow = (a, b, q, dt, live) => (live ? a + (b - a) * (1 - Math.exp(-dt * q)) : b);
    const screen = (p) => { t3.copy(p).project(camera); return [(t3.x + 1) / 2 * w, (1 - t3.y) / 2 * h]; };

    // ---------- places of the results in the lens ----------
    const SLOTS = { 1: [[0, 0]], 2: [[-.43, .13], [.45, -.10]], 3: [[-.52, .18], [.02, -.34], [.52, .16]], 4: [[-.56, .26], [-.19, -.34], [.22, .30], [.57, -.22]] };
    function placeResult(v, state, k, dt, live) {
      const inHall = v > 28.3, ax = C.a * Y.LENS_DEPTH / C.zA, by = C.b * Y.LENS_DEPTH / C.zA, n = Math.min(4, state.result.length), firstIndex = Math.max(0, Math.min(state.active - 1, state.result.length - n)), appear = state.result.slice(firstIndex, firstIndex + n), selected = state.active >= 0 ? state.result[state.active] : null;
      labels = [];
      for (const j of Object.values(J)) {
        const o = j.o, i = appear.indexOf(o), pastGate = v >= 14.9, shown = j.ready && (pastGate ? o === state.obj : i >= 0), focused = pastGate ? o === state.obj : o === selected;
        const pN = !shown ? 0 : live ? 1 : ease(5.7, 7.4, v), fN = !focused ? 0 : live ? 1 : ease(9.4, 12, v), u = i >= 0 ? SLOTS[n][i] : [j.sx, j.sy], edge = selected && !focused ? 1 : 0, chN = live ? edge : edge * ease(9.4, 12, v);
        if (j.p < .01 && shown) { j.sx = u[0] * .1; j.sy = u[1] * .1; j.ch = 0; }   // stars part from the middle to both sides
        const otherP = !live && pastGate && i >= 0 ? 1 - ease(14.9, 16, v) : null;
        j.p = otherP !== null && !shown ? otherP : follow(j.p, pN, shown ? 2.2 : 5, dt, live); j.f = follow(j.f, fN, 2.4, dt, live);
        j.ch = follow(j.ch || 0, chN, 2.4, dt, live);
        if (live) { j.sx = follow(j.sx, u[0], 2.4, dt, 1); j.sy = follow(j.sy, u[1], 2.4, dt, 1); } else { const q = ease(5.7, 8, v); j.sx = u[0] * q;
          j.sy = u[1] * q; }
        const visibility = v < 34.0 || o === state.obj ? j.p : 0; j.group.visible = visibility > .004 && !(v > 35.6 || v < .5); if (!j.group.visible) continue;
        const ray0 = o.shape === 'star' ? .55 : 1, smaller = Math.min(.33 * ax / (R * j.extent), .40 * by / R) * ray0, larger = Math.min(.76 * ax / (R * j.extent), .60 * by / R), s0 = lerp(smaller, larger, j.f) * lerp(1, .72, j.ch) * j.p;
        const m = o === state.obj && pastGate ? k : 0, wipe = (1 - j.f) * (1 - m);
        t1.set((j.sx * wipe + Math.sign(j.sx) * .24 * j.ch) * ax, (j.sy * wipe + Math.sign(j.sy) * .12 * j.ch) * by, 0);
        j.group.position.copy(F).add(t1); j.s = lerp(s0, 1, inHall ? 1 : ease(0, .75, m)); j.soft = lerp(1, .30, j.ch) * lerp(.85, 1, j.f);
      }
    }
    // In the hall: the body passes through the lens, shrinks and lands on the desk (v 29.6 to 32), at the end it returns to the lens
    function mini(v, j, phase) {
      const k = ease(29.5, 31.0, v) * (1 - ease(34.1, 35.5, v)), low = ease(31.3, 32.5, v) * (1 - ease(34.0, 34.8, v)), en = Math.min(.42, .98 / j.extent) / R * (j.o.shape === 'star' ? 1.25 : 1);
      if (v < 29.5) return 0;
      const zR = lerp(Math.log(Y.LENS_DEPTH), Math.log(C.zC - 1.25), k); t1.set(0, C.yC, C.zC); t2.set(0, C.yL, 0).sub(t1).setLength(Math.exp(zR)).add(t1);
      MINI.set(0, -C.tT - .25 + .04 * Math.sin(phase), .15); j.group.position.copy(t2).lerp(MINI, low);
      const yo = v > 33.9 ? 1 - ease(34.2, 35.5, v) : 1;
      j.s = Math.exp(lerp(0, Math.log(en), k)) * Math.max(.0001, v > 33.9 ? lerp(.02, 1, yo) * (yo < .001 ? 0 : 1) : 1); j.group.visible = v < 35.5;
      j.soft = lerp(1, .92, k); return k;
    }

    function update(s) {
      if (s.live) F0.begin();
      const v = B.update(s), state = H.stateNow(v, s.live), dt = B.dt, jl = s.live, zd = Y.inHall(v), inside = Y.indoors(v), o = state.obj, j = J[o.id];
      const bx = CALM ? 0 : s.mouse.x, by = CALM ? 0 : s.mouse.y; C = PLACE[screenKind()]; lens.fit(C.a, C.b);
      if (v > 14.9) { addBody(j); if ((s.live) && (dS > .4 || v > 21)) addIce(); } if (zd && !inside) addHall();   // no empty place even when the background queue is late
      tanV = Math.tan(camera.fov * Math.PI / 360); w = innerWidth; h = innerHeight;
      if (jl && Math.abs(v - oldK) > 12) { dS = state.d; } oldK = v;
      dS = follow(dS, state.d, 4.5, dt, jl); const k = CALM ? Y.stillK(v) : Y.flightK(v);

      // ---------- main camera: always looks to -z, the lens centre is at C.sh* on the screen ----------
      const z0 = zd ? C.zC : C.zA, zL = CALM ? z0 : Y.lensDistance(v, z0), ratio = Math.max(0, (zL - Y.NEAREST) / (z0 - Y.NEAREST)), yL = zd ? C.yL : 0, lifted = ease(30.7, 31.8, v) * (1 - ease(34.1, 35.3, v)), yK = lerp(yL, zd ? C.yC : C.yA, ratio);
      camera.quaternion.identity(); camera.position.set((bx * .38 + s.wave(1) * .10) * ratio, yK + (by * .16 + s.wave(1, 1.2) * .05) * ratio, zL);
      const shF = C.shF, shA = zd ? C.shC : C.shA, kF = v < 23 ? Math.max(ease(15.4, 18.6, v), 1 - ease(0, 1.7, v)) : Math.max(1 - ease(28.3, 30.4, v), ease(35.2, 36.95, v)), nx = lerp(shA[0], shF[0], kF), ny = lerp(shA[1], shF[1], kF), aspect = w / h;
      const lx = -camera.position.x / (zL * tanV * aspect) / 2, ly = (camera.position.y - lerp(yL, 0, lifted)) / (zL * tanV) / 2, og = inside ? [0, 0] : [lx, ly];
      { const q = Y.LENS_DEPTH / z0, yc = zd ? C.yC : C.yA; F.set(0, yc + (yL - yc) * q, z0 - Y.LENS_DEPTH); }   // centre of the bodies behind the lens

      // ---------- bodies and the space camera ----------
      placeResult(v, state, k, dt, jl); j.tilted.updateWorldMatrix(true, false); const zk = mini(v, j, s.wave(4) * 1.2);
      Y.bodyPose(o, dS, { upright: C === PLACE.phone, quaternion: j.tilted.quaternion, time: s.wave(2) * 1.5 }, place, turn); far.copy(camera.position).sub(F);
      Y.flightPose(k, far, place, turn);
      const nearM = k * Math.min(1.6, place.length() * .03); spaceCam.quaternion.copy(turn); spaceCam.position.copy(F).add(place);
      t1.set(1, 0, 0).applyQuaternion(turn); t2.set(0, 1, 0).applyQuaternion(turn);
      spaceCam.position.addScaledVector(t1, (bx * .5 + s.wave(1) * .16) * nearM).addScaledVector(t2, (by * .3) * nearM);
      if (inside) { camera.position.copy(spaceCam.position); camera.quaternion.copy(spaceCam.quaternion); camera.layers.set(2);
        } else { camera.layers.set(0); camera.layers.enable(1); }
      camera.setViewOffset(w, h, (.5 + og[0] - nx) * w, (.5 + og[1] - ny) * h, w, h); camera.updateMatrixWorld();
      spaceCam.projectionMatrix.copy(camera.projectionMatrix); spaceCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      spaceCam.near = camera.near; spaceCam.far = camera.far; spaceCam.layers.set(2);

      // ---------- painting the bodies ----------
      const phase = s.clock / Y.TOTAL * Math.PI * 2, nearR = (o.id === 'saturn' ? ease(.50, .88, dS) : ease(.22, .9, dS)) * k;
      for (const q of Object.values(J)) {
        if (!q.group.visible) continue; q.group.scale.setScalar(Math.max(1e-4, q.s)); q.group.updateMatrixWorld(true);
        const m = q === j ? k : 0; q.surface(q.o.shape === 'star' ? Math.max(ease(.25, .85, m), zk) : 1);
        q.update({ sun: SUN, turn: phase, phase: phase * 5, px: s.px, approach: q === j ? nearR : 0, soft: q.soft });
        const old = q === j && v > 29.6 && v < 35.6 ? 2 : 1; if (q.ql !== old) { q.ql = old; q.layer(...(old === 2 ? [0, 2] : [2]));
          q.group.traverse((x) => { x.renderOrder = (x.original ??= x.renderOrder) + (old === 2 ? 10 : 0); });   // drawn in front of the glass
           if (q === J.saturn) ice.traverse((x) => x.layers.set(2)); }
      }
      if (o.id === 'saturn' && k > 0) { ice.update({ os: ease(.50, .94, dS) * ease(18, 20, v) * (1 - ease(28.2, 28.7, v)), phase: phase * 2, wipe: s.wave(1) * .5, sun: j.U.uQ.value });
        } else ice.visible = false;

      // ---------- sky and flight lines ----------
      const fast = v < 9.4 || v > 30.2 ? 0 : v < 14.8 ? .34 * ease(9.4, 10.6, v) * (1 - ease(12.6, 14.4, v)) : v < 21 ? 1.5 * ease(15, 17.3, v) * (1 - ease(18.6, 20.8, v)) : 1.1 * ease(27.5, 28.4, v) * (1 - ease(28.9, 30, v));
      const streak = CALM ? 0 : fast; for (const [y, power] of [[yuA, .8], [yuF, 1.15]]) { y.u.uStreak.value = streak;
        y.u.uPx.value = 1.35 * tanV / h * Math.max(1, h / 800); y.u.uPhase.value = phase; y.u.uPower.value = power; }
      yuA.u.uWhite.value.set(0, 0); yuF.u.uWhite.value.set(-camera.position.x / zL * (inside ? 0 : 1), inside ? 0 : (yL - yK) / zL);
      const result = v > 4.6 && v < 15 && state.result.length > 1 ? 1 : 0; oldSplit = follow(oldSplit, jl ? result : result * ease(5.6, 7.6, v), 2, dt, jl);
      yuF.u.uSplit.value = oldSplit * (1 - k);
      const large = lerp(1.45, 1, Math.max(k, ease(halfwayZ(z0), Y.NEAREST, zL))); yuF.u.uLarge.value = osF.u.uLarge.value = large;
      osF.u.uPower.value = lerp(1.15, .9, k); osA.u.uHorizon.value = zd ? .001 : 1; osA.u.uPower.value = zd ? 1.1 : 1;

      // ---------- lens ----------
      const slip = state.active >= 0 && v < 34.4 ? (state.active + 1) * .085 : 0, demoShare = jl ? null : ease(9.4, 11.8, v) * (1 - ease(34.3, 35.6, v));
      turnS = jl ? follow(turnS, slip, 2.6, dt, 1) : .085 * demoShare;
      const gap = jl ? (slip - turnS) / .085 : v > 9.4 && v < 11.8 ? 4 * demoShare * (1 - demoShare) * .7 : 0;
      const turnedB = state.turned / (Math.PI * 2) * .55, og0 = Math.max(-1, Math.min(1, gap)) * (CALM ? .1 : .30);
      holdS = (turnS / .085) * 1.25 + state.turned * 1.6;
      lens.group.position.set(0, lerp(yL, C.lensY, lifted) + .03 * s.wave(3) * (1 - lifted), 0);
      lens.group.rotation.set(1.13 * lifted + og0 + .012 * s.wave(2), .02 * s.wave(1, .7), 0);
      lens.update({ turn: turnS + turnedB + s.wave(1) * .004, handle: holdS, arc: v > 31 ? Math.min(1, -state.turned / 1.7) : 0, side: Math.max(ease(1.7, 2.6, v) * (1 - ease(15, 17, v)), lifted), phase: phase * 6 });
      const focusB = ease(1.8, 3.4, v), sayB = v > 5.6 && v < 14.9 ? .30 * (1 - Math.max(0, ...state.result.map((x) => J[x.id].f))) * ease(5.6, 6.4, v) : 0;
      lens.uO.uSoft.value = v < 28 ? Math.max(0, 1 - focusB) * .95 * ease(0, .8, v) + sayB : 0;
      yuF.u.uPower.value *= 1 - .92 * Math.min(1, lens.uO.uSoft.value * 2);
      const shell = lifted * (1 - ease(34.2, 35.2, v)); lens.uO.uPortal.value = 1 - ease(0, .75, shell); lens.uO.uMirror.value = 1 - .65 * ease(.35, 0, ratio);
      lens.uO.uBright.value = shell; lens.pane.material.depthWrite = shell < .4;
      const rs = renderer.getPixelRatio(); lens.uO.uRes.value.set(Math.floor(w * rs), Math.floor(h * rs)); lens.group.visible = !inside;

      // ---------- surroundings and light ----------
      desert.group.visible = !zd && !inside; hall.group.visible = zd && !inside; osA.visible = yuA.visible = !inside; scene.fog.density = zd ? .004 : .020;
      scene.fog.color.setHex(zd ? 0x120a08 : 0x0e1a3c);
      if (!zd) {
        const [ux, house, uz, us] = C.house; desert.observatory.position.set(ux, house, uz); desert.observatory.scale.setScalar(us);
        desert.observatory.rotation.y = .30; desert.group.position.y = -3.95 + C.sand; desert.observatory.position.y -= desert.group.position.y;
        const jon = ease(1.9, 3, v) * (1 - ease(33, 36, v));
        keyLight.color.setHex(0xffcf9c); keyLight.position.set(-9, 3.4, -4.2); keyLight.target.position.set(0, -2.2, -3); keyLight.intensity = 1.9;
        half.color.setHex(0x3f5cae); half.groundColor.setHex(0x2a1a14); half.intensity = .7;
        p1.color.setHex(0xffa24c); p1.position.set(.4, -.6, 2.4); p1.intensity = 3 + 7 * jon; p2.color.setHex(0xff9a40);
        p2.position.set(ux + 3.2 * us, house + 1.7, uz + 5.4 * us); p2.intensity = 55 * us; p3.color.setHex(0x7fa0ff); p3.position.set(7, 5, -4);
        p3.intensity = 38;
      } else {
        keyLight.color.setHex(0xffd0a0); keyLight.position.set(3.4, 8.5, 5.5); keyLight.target.position.set(0, -2, 0); keyLight.intensity = 1.0;
        half.color.setHex(0x34406e); half.groundColor.setHex(0x3a1c0c); half.intensity = .35;
        p1.color.setHex(0xffa040); p1.position.set(0, -1.35, .9); p1.intensity = 1.6 + 4.4 * lifted; p2.color.setHex(0xff9238);
        p2.position.set(-6.5, 1.6, -7.5); p2.intensity = 22; p3.color.setHex(0x6f8fff); p3.position.set(6, 5, -5); p3.intensity = 20;
        hall.update({ phase, side: .10 + 1.5 * lifted }); hall.left.position.set(C.left[0], 0, C.left[1]); hall.right.position.set(C.right[0], 0, C.right[1]);
        hall.rear.visible = C !== PLACE.phone; hall.stretch(C === PLACE.phone ? 2.6 : 1);
      }
      t1.set(0, lerp(yL, C.lensY, lifted) - .1, 0); t2.set(0, DESK_Y + .05, .15);
      rayU.update({ A: t1, B: t2, power: zd && !inside ? lifted * ease(31.2, 32.4, v) * (1 - ease(34, 34.6, v)) : 0, phase: phase * 5, px: s.px });

      if (inside !== insideOld) { insideOld = inside; renderer.shadowMap.needsUpdate = true; } keyLight.shadow.autoUpdate = !inside;
      if (!inside && lens.uO.uPortal.value > .01) { const shadowK = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; const old = renderer.getRenderTarget(); spaceCam.updateMatrixWorld();
        renderer.setRenderTarget(portal); renderer.clear(); renderer.render(scene, spaceCam); renderer.setRenderTarget(old); renderer.shadowMap.needsUpdate = shadowK; }

      // ---------- interface ----------
      if (v > 5.8 && v < 14.9) for (const x of state.result) { const q = J[x.id]; if (!q.group.visible || q.p < .3) continue; O.copy(q.group.position);
        O.y -= R * q.s * (q.extent > 1.5 ? 1.0 : 1.12) + 2.2; const [X, Yy] = screen(O);
        labels.push({ x: X, y: Yy, text: x.title[lang], k: ease(.5, .95, q.p) * (1 - q.ch) * (1 - q.f) }); }
      const shownDistance = Y.rangeValue(o, dS, place.length() / (j.small || 1));
      UI.update(v, { ...state, d: jl ? dS : state.d }, { searchField: ease(.5, 1.4, v) * (1 - ease(14.9, 15.7, v)), panel: ease(19.4, 20.4, v) * (1 - ease(27.5, 28.0, v)), card: ease(32.1, 32.8, v) * (1 - ease(34.05, 34.5, v)) }, labels, shownDistance, jl); if (CALM) UI.curtain(Y.curtainK(v));
      lastState = { v, manual: B.manual, waiting: B.waiting, text: state.text, result: state.result.map((x) => x.id), active: state.active, obj: o.id, d: dS, turned: state.turned, indoors: inside, inHall: zd, ice: ice.visible ? ice.hangUp : 0, distance: shownDistance, cam: zL, k };
    }
    let oldSplit = 0, insideOld = false; const halfwayZ = (z0) => Y.NEAREST + (z0 - Y.NEAREST) * .5;
    window.__page = () => lastState;

    buildDrag({ H, B, lens, bodies: () => (lastState ? lastState.result.map((id) => J[id]) : []), screen });
    await skyR.streak(); 

    return {
      update,
      focus() { const v = B.v; if (!Y.indoors(v)) return v > 30 ? Math.max(3, camera.position.z - .3) : camera.position.z;
        return H.obj.id === 'saturn' ? lerp(place.length(), 2.5, ease(.55, .95, dS)) : Math.max(3, place.length() - R * .8); },
      resize({ w: W, h: Hh }) { const q = Q.low ? .8 : 1; portal.setSize(Math.max(2, Math.round(W * q)), Math.max(2, Math.round(Hh * q))); },
    };
  },
});
