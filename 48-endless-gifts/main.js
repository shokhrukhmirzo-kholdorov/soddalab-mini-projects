// SoddaLab mini projects: 48 Endless Gifts
// Every gift box holds another one, and the boxes become a sign-in form. Signing in opens the last, golden box: a whole village lives inside. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { ease, lerp } from './utils.js';
import { buildSky, environment } from './sky.js';
import { buildGifts, L1, L2 } from './gifts.js';
import { buildForm, buildGreeting } from './form.js';
import { buildGoldBox, buildStars, buildDust, buildFront } from './decor.js';

const TOTAL = 20, WAIT = 7.2, B = WAIT + 2.85, PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
// a smooth path that never stops at its key points (monotone cubic); j: which column of K
const flow = (t, K, j) => {
  const n = K.length; if (t <= K[0][0]) return K[0][j]; if (t >= K[n - 1][0]) return K[n - 1][j];
  let i = 0; while (t > K[i + 1][0]) i++;
  const slope = (a) => a < 0 || a > n - 2 ? 0 : (K[a + 1][j] - K[a][j]) / (K[a + 1][0] - K[a][0]), speed = (a) => { const p = slope(a - 1), q = slope(a); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
  const h = K[i + 1][0] - K[i][0], x = (t - K[i][0]) / h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * K[i][j] + (x3 - 2 * x2 + x) * h * speed(i) + (3 * x2 - 2 * x3) * K[i + 1][j] + (x3 - x2) * h * speed(i + 1);
};
// camera: time, distance, turn, height angle, and the point it looks at
const CAMERA = [[0, 10, 0, .045, 0, 0, 0], [3.0, 9.6, .03, .045, 0, 0, 0], [5.6, 10, 0, -.02, 0, 0, 0], [B, 10, 0, -.02, 0, 0, 0], [B + 1.3, 7.6, -.26, .30, 0, .0, 0], [13.0, 5.5, -.46, .36, .20, .12, 0], [15.0, 4.7, -.20, .34, .26, .10, .1], [16.6, 6.2, .16, .30, .06, .18, 0], [18.9, 10, 0, .045, 0, 0, 0], [TOTAL, 10, 0, .045, 0, 0, 0]];
const OPEN_AT = V(0, -.95, 0);   // where the golden box opens

await runScene({
  total: TOTAL, heavy: 3.8, background: 0x0b1230, environment, exposure: 1,
  cam: { halfw: 2.05, dist: 10, mintg: .36, near: .1, far: 400, parallax: [.3, .18] },
  bloom: [.28, .5, 1.5], dof: { power: .8, max: .0036 }, grade: { vignette: .15, saturation: 1.12, contrast: .24 },
  warmup: [2.5, 6.5, 12.5], form: { wait: WAIT },
  async build({ scene, camera, Q, lang }) {
    const sky = buildSky(scene, { lite: Q.lite });
    const sun = new THREE.DirectionalLight(0xffe0cc, 3.0); sun.position.set(-4.5, 6.5, 7); sun.castShadow = true; sun.shadow.mapSize.setScalar(Q.shadow);
    Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.6, bottom: -4.6, near: 1, far: 20 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
    const rimLight = new THREE.DirectionalLight(0xff9a5c, 3.2); rimLight.position.set(-3, 1.6, -8); const fill = new THREE.HemisphereLight(0xe8a8b0, 0x9a6470, .5); scene.add(sun, rimLight, fill);
    const gifts = buildGifts({ scene, Q }), form = await buildForm({ scene, Q, lang }), goldBox = buildGoldBox({ scene, Q, lamp: gifts.lamp1 }), stars = buildStars({ scene }), dust = buildDust({ scene, Q }), snowdrift = buildFront({ scene, Q });
    scene.add(camera); const greeting = await buildGreeting({ parent: camera, red: gifts.red, lang });
    const SUN_TINT = [new THREE.Color(0xffe0cc), new THREE.Color(0xffdcc0)], FILL_TINT = [new THREE.Color(0xe8a8b0), new THREE.Color(0x7f9cd2)];

    let formSize = 1, wide = false, focus = 9.6;
    const look = V(0, 0, 0), greenTop = V(0, 0, 0), pinkTop = V(0, 0, 0), goldTop = V(0, 0, 0), v = V(0, 0, 0);
    const arcs = [0, 1, 2, 3].map(() => ({ from: V(0, 0, 0), to: V(0, 0, 0), bend: V(0, 0, 0), head: 0, alpha: 0 }));
    return {
      form: { fields: form.fields, button: form.button }, focus: () => focus,
      resize({ aspect }) { wide = aspect > 1; formSize = form.resize(aspect); gifts.resize(formSize); },
      update(s) {
        const t = s.t, tt = t > 14 ? t - TOTAL : t;   // tt < 0: the next green box is already on its way

        // ---- camera ----
        const near = wide ? ease(B + .4, B + 2.6, t) * (1 - ease(15.8, 17.2, t)) : 0, dist = flow(t, CAMERA, 1) * (1 - .24 * near), turn = flow(t, CAMERA, 2), lift = flow(t, CAMERA, 3) - .05 * near;
        look.set(flow(t, CAMERA, 4) - .16 * near, flow(t, CAMERA, 5), flow(t, CAMERA, 6));
        camera.position.set(look.x + dist * Math.sin(turn) * Math.cos(lift), look.y + dist * Math.sin(lift), look.z + dist * Math.cos(turn) * Math.cos(lift)); camera.lookAt(look); camera.updateMatrixWorld();

        // ---- sky: the sun stands above the bow, and sets behind the mountain while the form is shown ----
        const dusk = ease(B + .5, B + 1.7, t) * (1 - ease(16.6, 18.4, t));
        sky.group.rotation.y = turn * .75 * near - .31 * ease(1.6, 3.4, tt) * (1 - ease(4.8, 6.6, tt)); sky.update(s, camera, dusk, ease(1.2, 3.6, t) * (1 - ease(16.75, 17.4, t)));
        gifts.G.visible = tt > -2.5 && tt < 5.8; if (gifts.G.visible) gifts.update(s, tt); else gifts.lamp1.intensity = gifts.lamp2.intensity = 0;
        form.update(s, B);

        // ---- golden box: comes out of the pink one, waits under the button, then opens in the middle ----
        const rise = ease(3.25, 3.95, tt), drop = ease(4.85, 5.55, tt), jump = ease(B + .3, B + 1.15, t), shut = ease(16.7, 17.5, t), fall = ease(17.4, 19.2, t), small = wide ? .30 : .24, low = -2.72 * (wide ? 1.24 : 1);
        gifts.P.group.updateMatrixWorld(); pinkTop.set(0, .5, 0).applyMatrix4(gifts.P.group.matrixWorld); greenTop.set(0, 1.1, 0).applyMatrix4(gifts.Y.group.matrixWorld);
        let x, y, z, k, ax, ay, open;
        if (t <= 14 && t < B + .3) {
          x = lerp(lerp(pinkTop.x, 1.12, rise), 0, drop); y = lerp(lerp(pinkTop.y, 1.75, rise), low, drop) + .35 * Math.sin(PI * rise) + .06 * Math.sin(s.wave(4)) * rise * (1 - drop); z = lerp(lerp(pinkTop.z, .25, rise), .55, drop) + .5 * Math.sin(PI * drop);
          k = small * lerp(.05, 1, rise) * (t > 3.2 ? 1 : 0) * (1 + .14 * Math.sin(PI * ease(B + .02, B + .3, t))); ax = lerp(.55, .30, drop); ay = lerp(-.55, 0, drop) + 2.4 * (1 - rise); open = ease(3.75, 4.2, t) * (1 - ease(5.75, 6.2, t));
        } else {
          x = lerp(0, OPEN_AT.x, jump); y = lerp(low, OPEN_AT.y, jump) + .9 * Math.sin(PI * jump) - 6.2 * fall * fall; z = lerp(.55, OPEN_AT.z, jump) - 3 * fall;
          k = lerp(small, 1, jump) * (1 - .6 * fall); ax = lerp(.30, 0, jump) - .25 * fall; ay = TAU * jump - .05 * jump + .7 * fall; open = (.075 * ease(B + .30, B + .60, t) + .925 * ease(B + .62, B + 1.5, t)) * (1 - shut);
        }
        const glow = Math.max((t < 9 ? 1 : 0) * open * .9, t > B + .25 && t < 14 ? .55 * ease(B + .28, B + .6, t) * (1 - ease(B + 1.1, B + 2.4, t)) : 0);
        goldBox.update(s, { x, y, z, k: k * (1 - ease(19.05, 19.3, t)), ax, ay, open: Math.max(0, open), showVillage: t > B + .3 && t < 17.6, glow }); goldBox.G.updateMatrixWorld(); goldTop.set(0, .9, .2).applyMatrix4(goldBox.G.matrixWorld);

        // ---- golden dust: a swirl around the green box, arcs from box to box, a burst from the last one ----
        const swirl = ease(-3.2, -1.2, tt) * (1 - ease(1.9, 3.0, tt));
        const arc = (i, from, to, bendX, bendY, t0, t1, t2, t3) => { const q = arcs[i]; q.from.copy(from); q.to.copy(to); q.bend.copy(from).add(to).multiplyScalar(.5); q.bend.x += bendX; q.bend.y += bendY; q.bend.z += .3; q.head = tt < t0 ? 0 : ease(t0, t1, tt) * 1.0001; q.alpha = ease(t0, t0 + .2, tt) * (1 - ease(t2, t3, tt)); };
        arc(0, greenTop, pinkTop, -.5, .5, 2.2, 3.0, 3.9, 4.6); arc(1, pinkTop, goldTop, -.5, .4, 3.0, 3.75, 4.3, 5.0);
        arc(2, goldTop, v.set(L1.x + .9 * formSize, L1.y * formSize + .1, .25), .9, .3, 3.95, 4.8, 5.4, 6.2); arc(3, goldTop, v.set(L2.x + 1.1 * formSize, L2.y * formSize, .25), 1.3, -.2, 4.15, 5.1, 5.8, 6.6);
        dust.update(s, { swirl, arcs, burst: { x, y: y + .6 * k, z, head: t > B ? ease(B + .38, B + 2.1, t) * 1.9 : 0, alpha: t > B && t < 14 ? 1 - ease(B + 2.3, B + 3.6, t) : 0 },
          rising: [{ x: greenTop.x, y: greenTop.y - .75, z: greenTop.z, r: .55, h: 1.7, a: ease(1.6, 2.2, tt) * (1 - ease(4.2, 4.9, tt)) }, { x: pinkTop.x, y: pinkTop.y - .25, z: pinkTop.z, r: .34, h: .9, a: ease(3.0, 3.4, tt) * (1 - ease(4.5, 5.2, tt)) }] });

        const near2 = ease(4.4, 5.7, t) * (1 - ease(B + .1, B + .95, t)); snowdrift.visible = near2 > .001; snowdrift.position.set(0, (wide ? -3.27 : -2.98) - 1.8 * (1 - near2), .9);

        // ---- light: dusk, a cool violet fill and a warm sun from behind while the village is open ----
        sun.intensity = lerp(3.1, .80, dusk); sun.color.lerpColors(SUN_TINT[0], SUN_TINT[1], dusk); fill.intensity = lerp(.42, .30, dusk); fill.color.lerpColors(FILL_TINT[0], FILL_TINT[1], dusk); rimLight.intensity = lerp(3.4, 4.0, dusk);

        // ---- greeting: the ribbon hangs at the focus distance, so its text stays sharp ----
        const tg = Math.tan(camera.fov * PI / 360), gz = dist - .35, gk = (wide ? 1.12 : tg * camera.aspect * 5 / 1.55) * gz / 5, gy = tg * gz * (wide ? .70 : .62);
        greeting.g.position.set(0, gy, -gz); greeting.g.scale.setScalar(gk); greeting.g.rotation.set(.05, .06 * Math.sin(s.wave(5)), .02 * Math.sin(s.wave(4)));
        greeting.update(s, ease(B + 1.7, B + 2.5, t), ease(15.6, 16.4, t), v.set(0, .75, .3).applyMatrix4(goldBox.G.matrixWorld).applyMatrix4(camera.matrixWorldInverse)); camera.updateMatrixWorld();

        // ---- stars: the ring grows with every box ----
        const p2 = ease(1.6, 3.2, tt), p3 = ease(4.2, 5.8, tt), p4 = t < 14 ? ease(B + .2, B + 1.6, t) : 1 - ease(-3.4, -1.2, tt), far = wide ? 1.6 : 1, mix = (a, b, c, d) => lerp(lerp(lerp(a, b, p2), c, p3), d, p4);
        stars.update(s, { x: 0, y: mix(-.1, .3, .45, .5), z: mix(0, -.2, -.5, -.3), rx: mix(1.75, 1.85 * far, 1.92 * far * 1.05, 2.15), ry: mix(1.25, 1.7, 2.3, 1.2), rz: mix(1.5, 1.0, .5, 1.9), tilt: mix(.35, .6, 1, .2), size: mix(1.1, 1, .95, .7) }, camera, { x: 0, y: gy, d: gz, hx: 1.6 * gk, hy: .36 * gk, k: ease(B + 1.3, B + 1.7, t) * (1 - ease(16.4, 16.8, t)) });
        focus = lerp(lerp(9.6, 9.9, ease(5, 6, t)), dist - .35, t < 14 ? ease(B + .3, B + 1.4, t) : 1 - ease(17, 19, t));
      },
    };
  },
});
