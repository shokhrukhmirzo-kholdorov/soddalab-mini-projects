// The ocean under the keyboard: a theme selected in the command palette covers the 3D keyboard with sand, then with water
import { runScene, LANG } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { TEXT } from './texts.js';
import { TOTAL, buildState, pressDemo } from './state.js';
import { U, ZN } from './glsl.js';
import { BUTTON, topCode, buildButtons, buttonTop } from './button.js';
import { buildGround } from './ground.js';
import { buildSky } from './sky.js';
import { buildWaves } from './waves.js';
import { buildGlass } from './glass.js';
import { buildLife } from './life.js';
import { buildParticles } from './particles.js';
import { CAMERA_AT, buildCamera, slowMotion } from './camera.js';
import { buildPanel } from './panel.js';

const M = TEXT[LANG], B = buildState(M), DEMO = pressDemo(M.word).map(([k, a, b]) => [topCode[k], a, b]);
document.title = M.heading;
setTimeout(() => { document.title = M.heading; }, 1500);

await runScene({
  total: TOTAL, cover: 25, background: 0x04060d, exposure: 1.02, pressLife: 5,
  environment: {
    sky: 0x141a2a,
    power: .5,
    soft: .03,
    cards: [[14, 5, 0xbcd0ff, 2.6, 0, 13, -5], [3, 9, 0x9fbcff, 4, -13, 4, 3], [3, 9, 0xffe2c4, 2.2, 13, 4, 2], [20, 3, 0x8fb0ff, 1.6, 0, 4, -14], [16, 5, 0xdfe8ff, .7, 0, 5, 14]]
  },
  cam: { ...CAMERA_AT, near: .5, far: 220, parallax: slowMotion ? null : [.4, .22] },
  bloom: [.30, .55, 1.35], dof: { power: .75, max: .006 }, color: { vignette: .3, contrast: .16, saturation: 1.06, grain: .014, aberration: .012 },
  warmup: [7, 13, 18, 24.5, 30.6],
  async build({ THREE, scene, camera, renderer, Q }) {
    const canvas = document.getElementById('stage'),
      panel = buildPanel({ B, M, canvas, slowMotion }),
      cameraAt = buildCamera({ camera, B });
    B.cam = (x) => cameraAt.follow(x);
    B.arrange = () => {
      panel.resize();
      cameraAt.resize();
    };
    const start = new THREE.DirectionalLight(0xffffff, 1);
    start.castShadow = true;
    start.shadow.mapSize.setScalar(Q.shadow);
    start.shadow.bias = -.0005;
    start.shadow.normalBias = .03;
    Object.assign(start.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 50 });
    scene.add(start, start.target);
    const half = new THREE.HemisphereLight(0xffffff, 0x000000, 1), back = new THREE.DirectionalLight(0x6f92ff, 1);
    back.position.set(-5, 5, -12);
    scene.add(half, back);
    const btn = buildButtons({ scene, renderer });
    buildGround({ scene, Q });
    const sky = buildSky({ scene }),
      waves = buildWaves({ scene, Q }),
      glass = buildGlass({ scene, Q }),
      life = buildLife({ scene, Q }),
      particles = buildParticles({ scene, Q });
    const n = BUTTON.length,
      press = new Float32Array(n),
      ray = new Float32Array(n),
      kC = topCode.ControlRight,
      kK = topCode.KeyK,
      R = (h) => new THREE.Color(h),
      mz = { desert: 1, sea: 0, snow: 0, night: 0 };
    const RA = {
      b: [R(0x8fa9e8), R(0xffb066), R(0xeaf2ff), R(0x8ff3ee)],
      t: [R(0x223056), R(0xff9a55), R(0xa9c4ea), R(0x2fb7bd)],
      p: [R(0x05070d), R(0x4a2510), R(0x5b6a80), R(0x0a3d44)]
    },
      c = R(0),
      ar = (r, v) => {
        c.setRGB(0, 0, 0);
        r.forEach((x, i) => {
          c.r += x.r * v[i];
          c.g += x.g * v[i];
          c.b += x.b * v[i];
        });
        return c;
      },
      assemble = (a, v) => a.reduce((s, x, i) => s + x * v[i], 0);
    let dragging = null;
    // moving the keyboard sideways; a press is handled in press()
      canvas.addEventListener('pointerdown', (e) => { dragging = { id: e.pointerId, x: e.clientX, drag: false }; });
      addEventListener('pointermove', (e) => {
        if (!dragging || e.pointerId !== dragging.id) return;
        if (!dragging.drag && Math.abs(e.clientX - dragging.x) < 14) return;
        dragging.drag = true;
        B.touch();
        cameraAt.drag(e.clientX - dragging.x);
        dragging.x = e.clientX;
      });
      for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { dragging = null; });
    let focusOnN = null;
    const fk = new THREE.Vector3();
    window.__page = () => ({
      v: B.v,
      manual: B.manual,
      waiting: B.waiting,
      phase: B.phase,
      P: { ...B.P },
      U: { ...B.U },
      theme: B.theme,
      scenery: B.scenery,
      pressedOne: BUTTON.filter((t) => press[t.i] > .5).map((t) => t.code),
      pressure: Object.fromEntries(BUTTON.filter((t) => press[t.i] > .05).map((t) => [t.code, +press[t.i].toFixed(2)])),
      shift: cameraAt.shift,
      line: panel.E.line,
      column: panel.E.column,
      cameraAt: camera.position.toArray(),
      shaders: renderer.info.programs.length
    });
    window.__button = (code) => {
      const t = BUTTON[topCode[code]], p = new THREE.Vector3(t.x, .66, t.z).project(camera);
      return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
    };
    return {
      resize: B.arrange,
      press(b) {   // a 3D key was pressed
        if (B.P.m > .4) return false;
        const k = -(b.ray.origin.y - .62) / b.ray.direction.y,
          x = b.ray.origin.x + b.ray.direction.x * k,
          z = b.ray.origin.z + b.ray.direction.z * k,
          i = k > 0 ? buttonTop(x, z) : -1;
        if (i >= 0) panel.pressButton(i);
        const k2 = -(b.ray.origin.z + 1.4) / b.ray.direction.z;
        b.place = { x: b.ray.origin.x + b.ray.direction.x * k2, y: b.ray.origin.y + b.ray.direction.y * k2 };
        return i >= 0 || B.P.w > .5;
      },
      update(s) {
        const v = B.update(s), P = B.P, t = s.clock;
        U.uT.value = t;
        U.uF.value = lerp(15.5, -17, P.w);
        U.uQ.value = P.q;
        U.uSnow.value = P.snow;
        U.uW.value = P.w;
        U.uO.value = Math.max(P.o, P.m);
        U.uM.value = P.m;
        U.uFlow.value = P.white;
        U.uPx.value = s.px;
        panel.update(s, P);
        for (let i = 0; i < n; i++) {
          press[i] = panel.pressure[i];
          ray[i] = panel.pressure[i] * .75;
        }
        if (!B.manual) for (const [i, a, b] of DEMO) {
          const k = ease(a, a + .1, v) * (1 - ease(b, b + .2, v));
          press[i] = Math.max(press[i], k);
          ray[i] = Math.max(ray[i], k * .75);
        }
        // Ctrl and K always give a hint in the night theme while the palette is closed
        const work = (1 - ease(0, .5, P.w)) * (1 - ease(0, .35, P.q)),
          breath = .86 + .14 * Math.sin(t * Math.PI * 2 * 26 / TOTAL),
          yq = panel.isSticky ? .35 : 0;
        for (const i of [kC, kK]) ray[i] = Math.max(ray[i], work * (breath + yq * (i === kC ? 1 : 0)) + P.o * .5);
        U.uSide.value[0].set(BUTTON[kC].x, BUTTON[kC].z, ray[kC] * work, 0);
        U.uSide.value[1].set(BUTTON[kK].x, BUTTON[kK].z, ray[kK] * work, 0);
        const g = B.scenery;
        if (g) for (const k in mz) {
          const q = g === k ? 1 : 0;
          mz[k] = s.live && P.m > .02 ? mz[k] + (q - mz[k]) * (1 - Math.exp(-B.dt * 4)) : q;
        }
        const q = P.q * (1 - P.w), V = [Math.max(0, 1 - P.w - q), q * (1 - P.snow), q * P.snow, P.w];
        start.color.copy(ar(RA.b, V));
        start.intensity = assemble([1.15, 6.4, 3.6, 1.7], V) * (1 - .55 * P.m);
        start.position.set(assemble([-5, 6.5, 7, 1], V), assemble([10, 5.6, 8, 16], V), assemble([-5, -12, -9, -3], V));
        start.shadow.intensity = 1 - .75 * P.w;
        half.color.copy(ar(RA.t, V));
        half.groundColor.copy(ar(RA.p, V));
        half.intensity = assemble([.75, .62, .8, .85], V);
        back.intensity = assemble([.9, .5, .4, .3], V);
        scene.environmentIntensity = assemble([.5, .26, .45, .35], V);
        glass.update(P, press, t, mz);
        btn.update(press, ray);
        life.update(P, t, s.presses.filter((b) => b.place).map((b) => ({ ...b.place, age: b.age })));
        waves.update(P);
        particles.update(P);
        const k = cameraAt.update(s, P);
        focusOnN = P.m > .5 ? glass.heroKey.position : P.o > .5 ? fk.set(.2, 3, 1) : fk.set(.2, .6, lerp(1, .6, P.w));
        sky.update(camera);
        return k;
      },
      focus: () => focusOnN,
    };
  },
});
