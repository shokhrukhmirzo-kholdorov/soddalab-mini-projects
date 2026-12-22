// SoddaLab mini projects: 04 Tashkent
// Light from the Tashkent TV Tower draws a sign-in form of ice, then fireworks and "2027". No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { ease, lerp, keys, mulberry32 } from './utils.js';
import { tower } from './tower.js';
import { sky, lake, snow } from './sky.js';
import { city } from './city.js';
import { shore } from './shore.js';
import { buildForm, snowflake, crystalMaterial } from './form.js';
import { ribbons, spiral, bokeh } from './light.js';
import { fireworks, lettering } from './fireworks.js';

const TOTAL = 18, WAIT = 5, B = 7.85;   // B: the press
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// periodic curve: no overshoot between keys, and the speed matches at the loop point
function periodic(q) {
  const n = q.length, T = q.map((a) => a[0]), val = q.map((a) => a[1]), h = T.map((t, i) => (i < n - 1 ? T[i + 1] : T[0] + TOTAL) - t), d = val.map((y, i) => (val[(i + 1) % n] - y) / h[i]);
  const m = val.map((_, i) => { const a = (i + n - 1) % n; return d[a] * d[i] <= 0 ? 0 : (h[a] + h[i]) * 3 / ((2 * h[i] + h[a]) / d[a] + (h[i] + 2 * h[a]) / d[i]); });
  return (t) => { t = ((t - T[0]) % TOTAL + TOTAL) % TOTAL + T[0]; let i = n - 1; while (i > 0 && t < T[i]) i--; const j = (i + 1) % n, x = (t - T[i]) / h[i], x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * val[i] + (x3 - 2 * x2 + x) * h[i] * m[i] + (3 * x2 - 2 * x3) * val[j] + (x3 - x2) * h[i] * m[j]; };
}
// [time, camera x, y, z, look-at x, y, z] for tall and for wide screens
const PATH = [
  [[0, 3.4, 3, 82, 8.6, 14.5, 0], [1.4, 3.15, 3.05, 78, 7.9, 14.0, 0], [2.7, 2.3, 5.2, 46, 1.8, 11.2, 0], [4.1, 1.85, 6.7, 21.4, 1.85, 6.9, 0], [6.4, 1.8, 6.65, 21.05, 1.75, 6.8, 0], [8.1, 1.75, 6.6, 20.8, 1.6, 7.0, 0], [9.6, .7, 4.6, 58, .3, 14, 0], [11.2, .1, 3.2, 86, 0, 17.3, 0], [14.6, 0, 3.0, 89, 0, 17.6, 0], [16.6, 2.0, 2.95, 86, 4.4, 15.6, 0]],
  [[0, 1.6, 2.9, 84, 7.5, 12.5, 0], [1.5, 1.7, 3.0, 79, 6.6, 12.2, 0], [2.7, 2.6, 5.6, 46, 4, 11.0, 0], [4.1, 4.9, 7.55, 20.4, 4.9, 7.7, 0], [6.4, 4.9, 7.5, 20.05, 4.8, 7.6, 0], [8.1, 4.8, 7.45, 19.8, 4.6, 7.8, 0], [9.6, 2.2, 4.8, 56, 4, 13, 0], [11.2, .4, 3.1, 85, 6.6, 16.6, 0], [14.6, .2, 2.95, 88, 6.8, 16.8, 0], [16.6, 1.0, 2.9, 86.5, 7.2, 14.2, 0]],
].map((l) => [1, 2, 3, 4, 5, 6].map((i) => periodic(l.map((a) => [a[0], a[i]]))));

runScene({
  total: TOTAL, heavy: 13.2, background: 0x070a1c, warmup: [0, 3.6, 6, 11.5, 13],
  cam: { halfw: 2.3, dist: 10, near: .3, far: 700, parallax: [.35, .2], zoom: 1.1 },
  environment: { sky: 0x263064, power: .55, cards: [[9, 3, 0xffb469, 5, 7, 1, 4], [8, 8, 0x6f9dff, 3, -7, 6, 3], [20, 3, 0xd08a8a, 1.5, 0, 0, -12]] },
  bloom: [.3, .55, 1.6], dof: { power: .34, max: .004 }, grade: { vignette: .3, contrast: .12, saturation: 1.03 },
  form: { wait: WAIT, press: B },
  async build({ scene, camera, Q, lite, lang, total }) {
    const skyDome = sky(), towerG = tower(), cityG = city({ Q, lite }), water = lake({ scene, Q, lite }), shoreG = shore({ Q, lite });
    scene.add(skyDome, towerG.group, cityG.group, water, shoreG.group);
    const q1 = snow(Q.amount(4200), [9, 9, 9], .034, { fall: 3, power: .85, seed: 3 }), q2 = snow(Q.amount(9000), [60, 40, 60], .085, { fall: 2, power: .6, seed: 9 }); scene.add(q1, q2);
    const moon = new THREE.DirectionalLight(0xaccfff, 1.25); moon.position.set(-9, 22, 88); moon.target.position.set(3, 0, 68); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03;
    const dusk = new THREE.DirectionalLight(0xffa08a, .16); dusk.position.set(-40, 14, -60); scene.add(moon, moon.target, dusk, new THREE.HemisphereLight(0x9cc0e2, 0x2a3a48, .45));

    // the rim is drawn, then the ice freezes; after the press both turn into light
    const form = await buildForm({ scene, Q, lang, total, lite }, (s) => (s.t > 2.3 && s.t < B + .95 ? 1 : 0));
    const ribbonsG = ribbons({ scene, Q }), tree = spiral({ scene, Q }), bokehs = bokeh({ scene }), shells = fireworks({ scene, Q }), year = lettering({ scene, Q });
    // crystal flakes in the swirl
    const flakes = new THREE.InstancedMesh(snowflake(.2, 21), crystalMaterial(), 11), r = mulberry32(3), flakeSpots = Array.from({ length: 11 }, (_, i) => [lerp(1.75, -2.7, i / 10) + (r() - .5) * .2, .35 + r() ** 2 * .75, r() * 6, r() * .6 - .2]); flakes.frustumCulled = false; scene.add(flakes);
    const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), formAt = V(0, 0, 0), look = V(0, 0, 0); let k = -1;
    return {
      form,
      resize({ w, h, aspect }) {
        water.resize(w, h); const y = ease(.7, 1.45, aspect); if (Math.abs(k - y) < 1e-4) return; k = y;
        formAt.set(lerp(1.8, 6.05, k), lerp(6.05, 7.5, k), lerp(12.95, 12.75, k)); form.group.position.copy(formAt); ribbonsG.build(formAt, k); bokehs.build(formAt, k); shells.resize(k);
        year.group.position.set(lerp(0, 25, k), lerp(45.2, 31.5, k), 0); year.group.scale.setScalar(lerp(7.1, 6.8, k));
      },
      drawMirror(R, c) { water.mirror(R, c); },
      update(s) {
        const t = s.t, c = PATH[0].map((f, i) => lerp(f(t), PATH[1][i](t), k)); camera.position.set(c[0] + .05 * s.wave(3), c[1] + .035 * s.wave(4, 1), c[2]); camera.lookAt(look.set(c[3] + .1 * s.wave(2, 2), c[4], c[5]));
        const late = ease(8, 10.5, t) * (1 - ease(15.4, 17.8, t));
        skyDome.update(s, late); towerG.update(s, { warm: (1 + .15 * late) * (1 - .45 * ease(2, 3.6, t) * (1 - ease(8.4, 9.8, t))) }); cityG.lamps.update(s, 1 + .25 * late); water.update(s); shoreG.update(s, ease(2.4, 4, t) * (1 - ease(16.6, 17.8, t))); q1.material.uniforms.uC.value.setScalar(.85 * (1 - .85 * ease(2.8, 4, t) * (1 - ease(B + .5, B + 1.4, t)))); q1.update(s); q2.update(s);
        const fade = 1 - ease(B + .35, B + .95, t); form.group.position.set(formAt.x + .02 * s.wave(4), formAt.y + .03 * s.wave(5), formAt.z); form.group.rotation.y = .02 * s.wave(3, 1);
        form.move(s, ease(2.3, 3.3, t) * fade, ease(2.8, 4.1, t) * fade);
        ribbonsG.update(s, { head: ease(1.5, 3.0, t) * 1.07, power: lerp(1.7, .3, ease(4.6, 5.6, t)) * (1 - ease(B - .1, B + .5, t)), swirl: ease(2.5, 3.9, t) * 1.01, fade: lerp(1, .6, ease(4.6, 5.2, t)) * (1 - ease(B + .5, B + 1.4, t)) });
        const swirlK = ease(2.7, 3.9, t) * (1 - ease(B + .3, B + 1.1, t)); flakes.visible = swirlK > .003; bokehs.update(s, swirlK);
        if (flakes.visible) { flakeSpots.forEach(([a, o, f, z], i) => { const b = a + .07 * s.wave(2, f); flakes.setMatrixAt(i, m4.compose(V(formAt.x + Math.cos(b) * lerp(1.62, 2.2, k), formAt.y + .1 + Math.sin(b) * lerp(2.35, 2.0, k), formAt.z - .35 + z), qt.setFromEuler(eu.set(.5 * s.wave(2, f), .6 * s.wave(3, f), f + s.wave(1, f))), V(1, 1, 1).multiplyScalar(Math.max(o * swirlK, .001)))); }); flakes.instanceMatrix.needsUpdate = true; }
        tree.update(s, keys(t, [[8.25, 0], [11.1, 1.001]]), keys(t, [[15.2, -.15], [17.2, 1.15]]), t > 8.2 && t < 17.3 ? 1 : 0, ease(10.9, 11.5, t) * (1 - ease(16.4, 17.3, t)));
        const ch = shells.update(s); skyDome.u.uFlash.value.copy(ch); water.u.uFlash.value.copy(ch).multiplyScalar(1);
        year.update(s, keys(t, [[11.0, 0], [12.7, 1]]), 1 - ease(16.7, 17.3, t), Math.max(t - 15.3, 0));
        // the greeting floats with the camera
        camera.updateMatrixWorld(); form.welcomeG.scale.setScalar(4); form.welcomeG.quaternion.copy(camera.quaternion); shoreG.front.update(s, camera, k, ease(10.7, 12.2, t) * (1 - ease(15.6, 16.8, t))); form.welcomeG.position.set(0, lerp(-9.6, -7.6, k), -36).applyMatrix4(camera.matrixWorld);
      },
      focus: (t) => Math.exp(keys(t, [[0, Math.log(26)], [1.6, Math.log(30)], [3.0, Math.log(16)], [4.0, Math.log(8.2)], [8.1, Math.log(8.2)], [9, Math.log(36)], [11, Math.log(40)], [12, Math.log(55)], [15, Math.log(70)], [18, Math.log(26)]])),
    };
  },
});
