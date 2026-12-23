// The falcon that won't look at your password: egg, waking, covering the eyes, access, vortex, plane and the trail of the flight
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { ENVIRONMENT58 } from './light.js';
import { Falcon } from './falcon.js';
import { Vortex, buildSpark } from './vortex.js';
import { buildPlane } from './plane.js';
import { buildHangar, goldenPlatform, FloorMirror } from './hangar.js';
import { buildMap } from './map.js';
import { buildCloud } from './cloud.js';
import { FLIGHT, tashkentCity } from './flights.js';
import { buildUi } from './ui.js';
import * as F from './film.js';

const V3 = THREE.Vector3,
  OPENED = new THREE.Color(0x030817),
  FOG = new THREE.Color(0x0c1c4c),
  PLANE = 1;
const B = buildControls({ total: F.TOTAL, gate: F.GATE, calm: 25 }),
  stillness = matchMedia('(prefers-reduced-motion: reduce)').matches;
const moveCloser = (a, b, q) => a + Math.max(-q, Math.min(q, b - a)); // linear approach

await runScene({
  total: F.TOTAL,
  cover: 19.9,
  background: 0x030817,
  environment: ENVIRONMENT58,
  exposure: 1.02,
  cam: { halfw: 2, dist: 10, mintg: 0.345, near: 0.3, far: 120, parallax: stillness ? false : [0.3, 0.16] },
  bloom: [0.3, 0.55, 1.35],
  dof: { power: 1.1, max: 0.01 },
  color: { vignette: 0.26, contrast: 0.16, saturation: 1.04, grain: 0.014, aberration: 0.006 },
  shadow: 'always',
  warmup: [1, 11.5, 13.4, 19.9, 24, 27.8, 31.5],

  async build({ scene, camera, Q, lang }) {
    scene.fog = new THREE.FogExp2(0x0c1c4c, 0.012);
    // ---------- light ----------
    const base = new THREE.SpotLight(0xffe2bb, 165, 34, 0.46, 0.7, 1.8);
    base.position.set(-5.2, 8.6, 8.4);
    base.target.position.set(0, 2, 0);
    base.castShadow = true;
    base.shadow.mapSize.setScalar(Q.shadow);
    base.shadow.bias = -0.0006;
    base.shadow.normalBias = 0.02;
    base.shadow.camera.near = 3;
    base.shadow.camera.far = 22;
    const outline = new THREE.DirectionalLight(0x5f8cff, 2.6);
    outline.position.set(4, 7, -9);
    const outline2 = new THREE.DirectionalLight(0xffc27a, 1.1);
    outline2.position.set(-8, 3, -5);
    const low = new THREE.PointLight(0xffc48a, 8, 9, 1.7);
    low.position.set(1.4, 0.35, 3.0);
    const whirlN = new THREE.PointLight(0xffa040, 0, 16, 1.6);
    whirlN.position.set(0, 0.1, 2.4);
    const stoneN = new THREE.PointLight(0x4a8cff, 0, 4, 1.8);
    stoneN.position.set(0, 2.2, 1.6);
    scene.add(base, base.target, outline, outline2, low, whirlN, stoneN);
    // ---------- hangar ----------
    const hangar = new THREE.Group(),
      room = buildHangar({ Q }),
      platform = goldenPlatform(),
      silver = buildPlane({ silver: true });
    silver.scale.setScalar(1.55);
    silver.position.set(9.6, 1.05, -9.6);
    silver.rotation.y = Math.PI + 0.38;
    hangar.add(room, platform, silver);
    scene.add(hangar);
    const { flooring, pu, u: du, FLOOR } = room.userData,
      mirror = new FloorMirror(flooring, pu, FLOOR),
      rayQ = [-4.3, 4.3].map((x) => {
        const p = new THREE.PointLight(0xffa24a, 26, 12, 1.8);
        p.position.set(x, 3.8, -5.2);
        scene.add(p); // not inside the hangar: hiding it would change the number of lights and recompile every shader
        return p;
      });
    // ---------- hero ----------
    const L = new Falcon(Q);
    scene.add(L);
    const plane = buildPlane();
    plane.scale.setScalar(PLANE);
    scene.add(plane);
    const G = new Vortex(L),
      sparks = buildSpark(Q);
    scene.add(sparks);
    const map = buildMap({ Q }),
      cloud = buildCloud();
    scene.add(map.G, cloud);
    for (const o of [L, plane]) o.traverse((q) => (q.renderOrder = 2)); // drawn after the cloud layer
    const ui = buildUi({ lang, B, live: true, calm: stillness }),
      raycaster = new THREE.Raycaster();

    // ---------- state of the visitor: takes over smoothly from the demo values ----------
    const Z = {
      C: 0,
      M: 0,
      yaw: 0,
      pitch: 0,
      kyaw: 0,
      kpitch: 0,
      trail: FLIGHT.map(() => ({ p: 0, k: 0 })),
      sy: FLIGHT[0].east ? 1 : -1,
      mx: 0,
      mz: 0,
      narrow: 0,
      head: 200,
      mouse: null,
    };
    const target = new V3(),
      kb = new V3(),
      n1 = new V3(),
      n2 = new V3(),
      fk = new V3(),
      color = new THREE.Color();
    let kind = 'pc',
      sx = 1,
      sy = 1,
      uprightK = 0,
      view = '';
    addEventListener('pointermove', (e) => {
        Z.mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
      });
    window.__page = () => ({
      v: B.v,
      manual: B.manual,
      waiting: B.waiting,
      C: Z.C,
      M: Z.M,
      kyaw: Z.kyaw,
      kpitch: Z.kpitch,
      yaw: Z.yaw,
      pitch: Z.pitch,
      flight: ui.S.flight,
      trail: Z.trail.map((q) => +q.p.toFixed(3)),
      east: Z.sy,
      falcon: screen(n1.set(0, 2.4, 0)),
      eye: screen(kb),
    });
    const screen = (p) => {
      const q = p.clone().project(camera);
      return { x: ((q.x + 1) / 2) * innerWidth, y: ((1 - q.y) / 2) * innerHeight };
    };

    function states(v, s) {
      const q = B.manual,
        dt = s.live ? B.dt : 1e3,
        S = ui.S;
      let C = F.closing(v),
        M = F.peeking(v),
        fast = 2.2;
      if (q && v < 15.2) {
        const ch = S.departed === 'password' && S.focus !== 'password',
          o = (performance.now() - S.departedT) / 1000,
          awake = v > 5.4;
        C = awake && (S.focus === 'password' || (ch && !(S.focus === 'login' && o > 2.2))) ? 1 : 0;
        M = ch && C ? 1 : 0;
        fast = 0.85;
        // when the focus is lost, it slowly peeks between its wings
      }
      Z.C = moveCloser(Z.C, C, dt * fast);
      Z.M = moveCloser(Z.M, M, dt * fast);
      // gaze: a point on the screen -> turn of the head, the rest is done by the eyes
      const awakeHead = ease(0.55, 1, F.waking(v)),
        stillK = ease(15, 15.8, v) * (1 - ease(17.4, 18.4, v)),
        g = ui.gaze(v, Z.mouse);
      let ax = 0,
        ay = 0;
      if (g && awakeHead > 0 && v < 17) {
        camera.updateMatrixWorld();
        target
          .set((g.x / innerWidth) * 2 - 1, 1 - (g.y / innerHeight) * 2, 0.5)
          .unproject(camera)
          .sub(camera.position)
          .normalize();
        const u = (3.6 - camera.position.z) / target.z;
        target
          .multiplyScalar(u)
          .add(camera.position)
          .sub(kb.set(0, 3.66, 0.6));
        ax = Math.atan2(target.x, target.z);
        ay = -Math.atan2(target.y, Math.hypot(target.x, target.z));
      }
      const mag = ease(18.2, 19.6, v) * (v < 30 ? 1 : 0);
      ax = lerp(ax * (1 - stillK), 0.46, mag);
      ay = lerp(ay * (1 - stillK), -0.2, mag);
      const cl = (x, m) => Math.max(-m, Math.min(m, x)),
        close = 1 - 0.75 * ease(0.2, 0.8, Z.C) * (1 - 0.5 * Z.M),
        e1 = s.live ? 1 - Math.exp(-dt * 5) : 1,
        e2 = s.live ? 1 - Math.exp(-dt * 13) : 1;
      const yw = cl(ax * 0.5, 0.5) * close * awakeHead,
        pt = cl(ay * 0.5, 0.34) * close * awakeHead;
      Z.yaw += (yw - Z.yaw) * e1;
      Z.pitch += (pt - Z.pitch) * e1;
      Z.kyaw += (cl(ax - Z.yaw, 0.5) * awakeHead - Z.kyaw) * e2;
      Z.kpitch += (cl(ay - Z.pitch, 0.36) * awakeHead - Z.kpitch) * e2;
      // flight: the chosen one is drawn, the old one folds back
      const fp = F.trail(v),
        fk2 = F.izK(v);
      Z.trail.forEach((z, i) => {
        const m = i === S.flight;
        z.p = s.live ? moveCloser(z.p, m ? fp : 0, dt * (m ? 0.42 : 1.1)) : m ? fp : 0;
        z.k = s.live ? moveCloser(z.k, m || z.p > 0.01 ? fk2 : 0, dt * 2) : m ? fk2 : 0;
      });
      const R = FLIGHT[S.flight],
        ek = s.live ? 1 - Math.exp(-dt * 2.2) : 1;
      Z.sy += ((R.east ? 1 : -1) - Z.sy) * ek;
      const o1 = map.f(tashkentCity.lon, tashkentCity.lat, 0, n1).x,
        o3 = map.f(R.lon, R.lat, 0, n2).x;
      Z.mx += ((o1 + o3) / 2 - Z.mx) * ek;
      // on an upright screen a city in the south must not hide behind the ticket: the map moves farther away
      Z.mz += (1.5 * Math.max(0, map.f(R.lon, R.lat, 0, n2).z) - Z.mz) * ek;
    }

    return {
      resize() {
        const w = innerWidth,
          h = innerHeight;
        kind = w < 700 && h > w ? 'upright' : h < 500 ? 'landscape' : 'pc';
        sx = kind === 'upright' ? 0.82 : 1;
        sy = kind === 'upright' ? 1.12 : 0.92;
        uprightK = kind === 'upright' ? 1 : 0;
        mirror.resize(w * Math.min(2, devicePixelRatio), h * Math.min(2, devicePixelRatio), Math.min(0.5, Q.mirror));
        view = '';
      },
      update(s) {
        const v = B.update(s),
          { wave, clock } = s;
        // ---------- camera ----------
        let [d, ly, cy] = F.cam(v, kind === 'upright'),
          [mx, my] = F.center(v, kind);
        // on-screen keyboard: the head of the falcon fits into the space left above the ticket
        const head = ui.narrowness();
        if (head) Z.head = head;
        Z.narrow = s.live ? moveCloser(Z.narrow, head ? 1 : 0, B.dt * 3) : head ? 1 : 0;
        const tk = ease(0, 1, Z.narrow) * F.ui(v).ticket;
        if (tk > 0) {
          const uz = Math.max(4.2, (camera.projectionMatrix.elements[5] * innerHeight * 0.95) / Z.head);
          d = lerp(d, uz, tk);
          ly = lerp(ly, 3.5, tk);
          cy = lerp(cy, 3.6, tk);
          my = lerp(my, (Z.head * 0.52 + 6) / innerHeight, tk);
          if (kind !== 'upright') mx = lerp(mx, 0.5, tk);
        }
        const flat = stillness ? 0 : 1,
          flyG = v > 24 && v < 36 ? ease(24, 26, v) * (1 - ease(34.5, 36, v)) : 0;
        camera.position.set((wave(1) * 0.32 + Math.sin(v * 0.42) * 0.12 * flyG) * flat, cy + wave(2, 1) * 0.05 * flat, d);
        camera.lookAt(0, ly, 0);
        const vk = `${mx.toFixed(4)},${my.toFixed(4)},${innerWidth},${innerHeight}`;
        if (vk !== view || !camera.view?.enabled) {
          view = vk;
          camera.setViewOffset(innerWidth, innerHeight, (0.5 - mx) * innerWidth, (0.5 - my) * innerHeight, innerWidth, innerHeight);
        }
        states(v, s);
        // ---------- surroundings: out of the cloud to the map and back ----------
        const fogMix = F.fog(v),
          inner = F.onMap(v);
        hangar.visible = !inner;
        map.G.visible = inner;
        color.copy(OPENED).lerp(FOG, fogMix);
        scene.background.copy(color);
        scene.fog.color.copy(color);
        scene.fog.density = lerp(0.01, 0.75, fogMix * fogMix);
        du.uFogMix.value = pu.uFogMix.value = Math.min(1, fogMix * 1.15);
        du.uTR.value.copy(color);
        pu.uColor.value.copy(color);
        du.uClock.value = wave(1) * 6;
        hangar.position.y = -3.2 * fogMix * fogMix;
        for (const p of rayQ) {
          p.position.y = 3.8 + hangar.position.y;
          p.intensity = inner ? 0 : 26;
        }
        // ---------- falcon ----------
        const awake = F.waking(v),
          K = F.spreading(v),
          ms = ease(5.6, 6.4, v) * (v < 30 ? 1 : 0),
          pyr = Math.exp(-((((s.f * 9 + 0.37) % 1) - 0.5) ** 2) * 1800);
        const flapT = F.flap(v) + 0.05 * wave(9) * ease(18.8, 20, v) * (v < 22 ? 1 : 0);
        L.compute({
          awake,
          C: Z.C,
          M: Z.M * 0.72,
          K,
          flapAngle: flapT,
          upright: uprightK,
          stone: F.stone(v),
          stoneGlow: F.stoneGlow(v),
          yaw: Z.yaw,
          pitch: Z.pitch,
          roll: -0.1 * Z.yaw + 0.05 * Z.M,
          kyaw: Z.kyaw,
          kpitch: Z.kpitch,
          blink: Math.max(1 - ms, pyr * ms, 0.92 * ease(0.35, 0.8, Z.C) * (1 - Z.M)),
          side: ms,
          wave,
        });
        // ---------- clouds of the transition ----------
        const bk = F.cloud(v),
          bu = cloud.userData.u;
        cloud.visible = bk > 0.002;
        if (cloud.visible) {
          const e = screen(n1.set(0.2, 3.3, 0.35));
          bu.uK.value = bk;
          bu.uV.value = v * (stillness ? 0.4 : 1) * 1.6;
          bu.uRatio.value = innerWidth / innerHeight;
          bu.uCenter.value.set(e.x / innerWidth, 1 - e.y / innerHeight);
          bu.uGold.value = ease(25.4, 26.4, v) * (1 - ease(28, 29, v)) + 0.6 * ease(34.8, 35.4, v) * (1 - ease(36, 36.5, v));
        }
        // ---------- plane, vortex, sparks ----------
        const ot = ease(29.2, 33, v),
          yw = lerp(-(Math.PI - 0.56), -0.52, (Z.sy + 1) / 2);
        plane.visible = v > 26.4 && v < 35.45;
        plane.scale.setScalar(kind === 'upright' ? 0.72 : PLANE);
        plane.position.set(
          (kind === 'upright' ? 0.1 : 0.45) * Z.sy,
          (kind === 'upright' ? lerp(3.3, 2.75, ease(27.4, 29.2, v) * (1 - ease(34.3, 35.2, v))) : 3.3) + 0.1 * wave(5) + 0.15 * ot,
          0.6,
        );
        plane.rotation.set(0, yw, 0);
        plane.rotateZ(0.1 + 0.02 * wave(4, 1));
        plane.rotateX((0.3 + 0.12 * (1 - Math.abs(Z.sy)) + 0.03 * wave(3)) * (Z.sy > 0 ? 1 : -1));
        plane.userData.u.uBuild.value = F.construction(v);
        if (v >= F.T.wing) {
          if (v > 34.4) G.save();
          G.update(v, { sx, sy, fast: stillness ? 0.4 : 1 }, plane);
        }
        L.writeAll();
        L.melt(F.melt(v));
        L.head.G.visible = L.core.visible = L.foot.visible = !(v > 24.6 && v < 35.2);
        if (v > 24.6 && v < 35.2) L.stone.G.visible = false;
        const gk = ease(22.2, 23.2, v) * (1 - ease(26.2, 27.4, v)) + 0.55 * ease(34.8, 35.6, v) * (1 - ease(36.2, 36.9, v));
        sparks.visible = gk > 0.003;
        Object.assign(sparks.userData.u.uV, { value: v });
        sparks.userData.u.uK.value = gk;
        sparks.userData.u.uPx.value = s.px;
        sparks.userData.u.uS.value.set(sx, sy, ease(24.6, 27.2, v) * 1.1);
        whirlN.intensity = 13 * gk;
        stoneN.intensity = 3.2 * F.stoneGlow(v) * (1 - ease(22.6, 23.4, v));
        pu.uLit.value = gk * 1.6;
        low.intensity = inner ? 0 : 8;
        base.intensity = lerp(165, 225, ease(17, 19, v) * (v < 30 ? 1 : 0));
        outline.intensity = 2.6;
        // ---------- map ----------
        const yq = kind === 'upright' ? -2.6 : -2.2;
        map.G.position.set(-Z.mx, lerp(yq - 7, yq, ease(26.7, 28.1, v) * (1 - ease(34.6, 35.5, v))), kind === 'upright' ? 0.8 - Z.mz : 1.4);
        if (inner) {
          map.G.updateMatrixWorld();
          camera.updateMatrixWorld();
          map.update({ clock, px: s.px, trail: Z.trail, fogMix, fogMixR: color, camera });
        }
        ui.update(v, Z.trail);
        const R = FLIGHT[ui.S.flight];
        if (inner)
          ui.cities(
            screen(map.f(tashkentCity.lon, tashkentCity.lat, 0.55, n1).add(map.G.position)),
            screen(map.f(R.lon, R.lat, 0.55, n2).add(map.G.position)),
            ease(28.8, 29.4, v) * (1 - ease(34.3, 34.6, v)),
          );
        else ui.cities({ x: 0, y: 0 }, { x: 0, y: 0 }, 0);
        kb.setFromMatrixPosition(L.head.G.matrix);
        fk.set(0, lerp(1.6, 3.3, awake), lerp(1.1, 0.55, awake));
      },
      drawMirror(r, c) {
        if (hangar.visible) mirror.draw(r, scene, c, [flooring, sparks]);
      },
      focus: () => fk,
      press(b) {
        raycaster.ray.copy(b.ray);
        const o = b.ray.closestPointToPoint(n1.set(0, 2, 0), n2),
          touchedNow = o.distanceTo(n1) < (B.v > 19 && B.v < 22 ? 3.4 : 1.9);
        if (touchedNow && (B.v < F.T.opening + 0.3 || B.v > 35.9)) {
          ui.opening();
          return true;
        }
        if (touchedNow && B.v > 19 && B.v < F.T.wing + 0.2) {
          ui.flap();
          return true;
        }
        return false;
      },
    };
  },
});
