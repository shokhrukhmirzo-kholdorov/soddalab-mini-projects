// SoddaLab mini projects: 54 Northern Lights
// A lake freezes at night, the aurora comes down and draws a sign-in form. Signing in lights a green path across the ice. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields } from './fields.js';
import { snowfall } from './nature.js';
import { ease, lerp } from './utils.js';
import { buildAurora } from './aurora.js';
import { buildMountains } from './mountains.js';
import { buildSky } from './sky.js';
import { buildLake } from './lake.js';
import { buildShore } from './shore.js';
import { fieldLabels } from './labels.js';
import { flare, outline, pour, constellation, buildButton } from './strokes.js';

const TOTAL = 14, WAIT = 5, B = WAIT + 2.85, TAU = Math.PI * 2, WIDTH = 3.3, FORM_Y = 2.72;
// bright text starts to glow at 1.5: u = 0..1 leads its brightness slowly through that point
const ramp = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a))), softGlow = (c, u) => { const L = c.r * .2126 + c.g * .7152 + c.b * .0722; return (u < .7 ? lerp(1.49, 1.515, u / .7) : lerp(1.515, L, ease(.7, 1, u))) / L; };
const smooth = (x) => x * x * (3 - 2 * x), bell = (x) => Math.exp(-Math.pow(x, 2));

await runScene({
  total: TOTAL, heavy: 7.2, background: 0x01040a, exposure: 1.06,
  environment: { sky: 0xffffff, power: .5, blur: .04, cards: [[9, 3, '#3dffa0', 3.2, -4, 6, -6], [4, 6, '#9a5cff', 2.2, 7, 4, -4], [5, 1.2, '#eafff4', 5, 1, 7, 5], [3, 3, '#5aa8ff', 1.1, -8, 3, 5]] },
  cam: { halfw: 2.2, dist: 10, mintg: .345, near: .1, far: 700, parallax: [.25, .12] },
  bloom: [.17, .5, 1.5], dof: false, grade: { vignette: .26, contrast: .12, saturation: 1.06, grain: .018, aberration: .006 }, shadow: 'once',
  warmup: [3, 10], form: { wait: WAIT, ready: 3.1 },
  async build({ scene, camera, renderer, Q, lang, total }) {
    const aurora = buildAurora({ Q }), compiled = aurora.prepare(renderer), mountains = buildMountains(renderer, Q), sky = buildSky({ mountains, aurora }), lake = buildLake({ Q }), shore = await buildShore({ Q }); await Promise.all([mountains.ready, compiled]);
    scene.add(sky.m, lake.m, lake.frost, shore.left, shore.right);
    const needles = new Set(); for (const g of [shore.left, shore.right]) g.traverse((o) => { if (o.isInstancedMesh && o.geometry.userData.shadow) needles.add(o.geometry); });   // the reflection draws fewer needles

    // lights: moon, green aurora, violet side light, dawn
    const moon = new THREE.DirectionalLight(0x9fc4ff, 1.05); moon.castShadow = true; moon.shadow.mapSize.setScalar(Q.lite ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 50 }); moon.shadow.bias = -.0004; moon.shadow.normalBias = .03; scene.add(moon, moon.target);
    const ground = new THREE.HemisphereLight(0x3fffa6, 0x0a1a30, .55), violet = new THREE.DirectionalLight(0x8a50ff, .7), sun = new THREE.DirectionalLight(0xffa24a, 0); violet.position.set(9, 5, -4); sun.position.set(1, 1.6, -20); scene.add(ground, violet, sun);

    // --- the form: two capsules drawn by the aurora, and a green button ---
    const shown = (t) => ease(2.0, 3.0, t) * (1 - ease(B + .2, B + .8, t));
    const F = await buildFields({ scene, Q, lang, total }, { width: WIDTH, shade: 0x030b1a, density: .66, glow: .3, text: '#ffffff', textPower: 1.75, corner: .46, buttonWidth: 2.5, frame: false, grow: false, welcomeShade: .5, shown: (s) => shown(s.t) });
    const labels = fieldLabels({ Q }, F, WIDTH, lang); F.group.position.set(0, FORM_Y, 0); scene.add(F.group);
    for (const [g, c] of [[F.username, [.10, 1.0, .48]], [F.password, [.62, .30, 1.0]]]) g.traverse((o) => { o.material?.userData?.u?.uN?.value.set(...c); });
    F.buttonG.position.y += .1; const cap = F.buttonG.children[0]; cap.children.forEach((c) => { c.visible = false; }); const button = buildButton(2.5, .84, lang === 'uz' ? 'Kirish' : 'Sign in'); cap.add(button.g);
    const line1 = outline(WIDTH, .92, [.02, 1.0, .12], [.02, .95, .36]), line2 = outline(WIDTH, .92, [.34, .16, 1.0], [.72, .12, 1.0]); line1.m.position.y = 1.2; line2.m.position.y = 0; const lines = new THREE.Group(); lines.position.copy(F.group.position); lines.add(line1.m, line2.m); scene.add(lines);
    const flares = [[-1, 1.2, 0x7dffc0], [1, 1.2, 0x9dffe0], [-1, 0, 0xb69aff], [1, 0, 0xe0a0ff]].map(([x, y, c]) => { const m = flare(c, 1.3); m.position.set(x * WIDTH / 2, y, .12); lines.add(m); return m; });
    const pour1 = pour(Q, [.01, 1, .06], [.01, .70, .20], 1.05), pour2 = pour(Q, [.40, .05, 1], [.30, .10, .95], 1.15); scene.add(pour1.m, pour2.m); const stars = constellation(); scene.add(stars.g);
    const snow = snowfall(Q.amount(260), { box: [14, 9, 14], size: .035, speed: 1, sway: .4, tint: 0xcfeee8, power: .5, seed: 5 }); snow.position.set(0, 3, 0); scene.add(snow);
    const colors = [button.y.material.color.clone(), F.welcome.material.color.clone()], uA = new THREE.Vector4(), look = new THREE.Vector3(); let wide = 1;

    return {
      form: F, focus: () => 10,
      resize({ w, h, aspect }) {
        const tall = aspect < 1, halfW = Math.max(.22 / aspect, .345) * aspect * 1.18; wide = tall ? 0 : 1; aurora.resize(aspect, halfW); lake.resize(w, h); sky.U.uHX.value = halfW; mountains.bake(tall); sky.U.uK.value.x = mountains.X;
        shore.left.position.set(tall ? -3.2 : -7.0, 0, tall ? -13 : -6.5); shore.left.scale.setScalar(tall ? .76 : .86); shore.right.position.set(tall ? 7.6 : 15.5, 0, tall ? -24 : -20);
        const c = shore.left.scale.x; lake.U.uHouse.value.set(shore.left.position.x + 1.5 * c, shore.left.position.z + 3.6 * c, 1, .16); moon.target.position.copy(shore.left.position); moon.position.copy(shore.left.position).add(new THREE.Vector3(7, 9, 11)); moon.target.updateMatrixWorld();
        stars.g.position.set(tall ? 2.2 : 5.6, tall ? 6.6 : 5.4, -4); stars.g.scale.setScalar(tall ? .95 : 1.25);
        // the way of the light that pours down: from the upper left into the first field
        const P = tall ? [[-4.2, 9.4, -5], [-2.7, 8.5, -5], [.1, 7.7, -4.2], [1.45, 6.6, -3], [.35, 5.65, -1.8], [-1.4, 4.95, -.7], [-1.66, 3.92, 0], [-1.2, 3.7, 0]] : [[-10, 8.6, -5], [-7.2, 7.6, -5], [-2.6, 7.2, -4.2], [.3, 6.3, -3], [-1.6, 5.45, -1.8], [-3.5, 4.75, -.7], [-1.66, 3.92, 0], [-1.0, 3.8, 0]];
        const size = tall ? 1 : 1.26, y = tall ? FORM_Y + .24 : FORM_Y - .02; F.group.scale.setScalar(size); lines.scale.setScalar(size); F.group.position.y = lines.position.y = y; const up = y + 1.2 * size - 3.92; P[5][1] += up * .7; P[6][0] = -1.66 * size; P[6][1] += up; P[7][1] += up;
        P.forEach((a, i) => { pour1.U.uP.value[i].set(...a); pour2.U.uP.value[i].set(a[0] - (i < 6 ? .25 : 0), a[1] - (i < 4 ? .55 : i === 4 ? .85 : (i === 5 ? 1.08 : 1.2) * size), a[2] - .3 * (i < 5)); });
      },
      update(s) {
        const t = s.t, after = t - B, rise = ease(0, .16, after), k = ease(B + .3, B + 2.6, t) * (1 - ease(11.6, 13.8, t)), dawn = ease(8.3, 10.8, t) * (1 - ease(11.6, 13.7, t)), e = shown(t);
        // camera: drifts slightly, at the high point it rises and tilts towards the path
        camera.position.set(.16 * s.wave(1, .4), lerp(1.12, 1.95, k) + .04 * s.wave(2), 10 - .55 * k + .12 * s.wave(1, 2)); look.set(.05 * s.wave(1), camera.position.y + lerp(.86, .10, k), 0); camera.lookAt(look);
        uA.set(TAU * s.clock / total, TAU * 2 * s.clock / total, TAU * 3 * s.clock / total, 0);
        for (const u of [aurora.U.uA, sky.U.uA, lake.U.uA, line1.U.uA, line2.U.uA, pour1.U.uA, pour2.U.uA, button.U.uA, shore.smokeM.uniforms.uA]) u.value.copy(uA);
        aurora.U.uPower.value = (1 + .10 * s.wave(2, 1) + .12 * k) * (1 - .5 * ease(.5, 1.4, t) * (1 - ease(3.0, 4.4, t))); sky.U.uDawn.value = dawn; lake.U.uDawn.value = dawn;
        lake.U.uIce.value = smooth(ease(.35, 3.9, t)); lake.U.uMelt.value = ease(11.7, 13.9, t);
        const p = ease(B + .15, B + 2.0, t); lake.U.uPath.value.set(lerp(9.5, 1.6, Math.min(1, p * 1.7)), Math.exp(lerp(Math.log(10.2), Math.log(190), p)), (p > 0 ? 1 : 0) * (1 - ease(11.5, 13.2, t)), ease(B + .15, B + .43, t));
        lake.U.uRing.value.set(0, 0, Math.max(0, after) * 7.5, after > 0 ? .8 * Math.exp(-after * 1.3) * rise : 0);
        sky.U.uForm.value.w = e; ground.intensity = .4 + .2 * k; sun.intensity = 2.2 * dawn;

        // the light comes down and draws the capsules
        pour1.U.uT.value = ease(.45, 1.9, t); pour1.U.uD.value = ease(2.5, 3.7, t); pour2.U.uT.value = ease(.75, 2.2, t); pour2.U.uD.value = ease(2.7, 3.9, t); pour1.m.visible = pour2.m.visible = t > .44 && t < 3.92;
        const c1 = ease(1.65, 3.0, t), c2 = ease(1.95, 3.3, t), stay = 1 - ease(B + .3, B + .95, t), flash = after > 0 ? Math.exp(-after * 2.2) * rise : 0; lines.visible = c1 > 0 && stay > .003;
        line1.U.uT.value = c1; line2.U.uT.value = c2; line1.U.uE.value = line2.U.uE.value = stay; line1.U.uGlow.value = (s.typed.f === 0 ? .35 : 0) + flash * 1.3; line2.U.uGlow.value = (s.typed.f === 1 ? .35 : 0) + flash * 1.3;
        flares.forEach((m, i) => { const c = i < 2 ? c1 : c2, on = i % 2 ? ease(.86, 1, c) : ease(.02, .14, c), glint = i % 2 ? bell((c - .97) * 9) : bell((c - .1) * 7); m.material.uniforms.uK.value = on * stay * (.62 + .16 * s.wave(4 + i, i * 2) + glint * (1 - ease(i < 2 ? 3.0 : 3.3, i < 2 ? 3.4 : 3.7, t)) + flash); m.rotation.z = .06 * s.wave(2, i); });
        labels.update(s, e); button.mat.opacity = e; button.y.material.opacity = e; button.g.position.z = .05 * s.pressed;   // pressed, but still in front of the glow of the lines
        const hello = ease(B + .7, B + 1.3, t) * (1 - ease(B + 3.2, B + 4, t));   // the texts fade in from zero, and their glow comes slowly
        for (const [m, c, o, u] of [[button.y.material, colors[0], e, Math.min(ramp(2.95, 3.55, t), 1 - ramp(B - .4, B + .2, t))], [F.welcome.material, colors[1], hello, Math.min(ramp(B + 1.25, B + 1.85, t), 1 - ramp(B + 2.6, B + 3.2, t))]]) { m.alphaTest = Math.max(1e-4, .02 * o); m.color.copy(c).multiplyScalar(softGlow(c, u)); }
        button.U.uGlow.value = s.hover * .3 + flash * .9 + .05 * s.wave(3);
        stars.update(ease(2.6, 4.3, t), 1 - ease(12.2, 13.6, t), s);

        // shooting star
        const m1 = ease(.15, 1.0, t), m2 = ease(12.3, 13.1, t), m = m2 > 0 ? m2 : m1; sky.U.uMeteor.value.set(lerp(.02, -.22, m) * (wide ? 2 : 1), lerp(.52, .36, m), Math.sin(Math.PI * m), 0);
        shore.U.windowM.emissiveIntensity = 2.0 + .2 * s.wave(5) + .15 * s.wave(11, 2); shore.U.lamp.intensity = 8 + .8 * s.wave(7, 1); snow.update(s);
      },
      // the aurora texture first, then the reflection: dimmer lights, fewer needles, a brighter button
      drawMirror(r, cam) {
        aurora.draw(r); const moon0 = moon.intensity, ground0 = ground.intensity, env0 = scene.environmentIntensity, glow0 = button.U.uGlow.value, crust = shore.U.snow, shine0 = crust.specularIntensity;
        sky.U.uStars.value = .12; scene.environmentIntensity = env0 * .25; moon.intensity *= .15; ground.intensity *= .5; button.U.uGlow.value = glow0 + 1.9; crust.specularIntensity = 0;   // no single blinding pixel from the lamp under the porch
        for (const g of needles) g.setDrawRange(0, g.userData.shadow * .75 | 0);
        lake.drawMirror(r, scene, cam, [lake.frost, button.y, F.welcome, snow]);
        for (const g of needles) g.setDrawRange(0, Infinity); sky.U.uStars.value = 1; moon.intensity = moon0; ground.intensity = ground0; button.U.uGlow.value = glow0; crust.specularIntensity = shine0; scene.environmentIntensity = env0;
      },
    };
  },
});
