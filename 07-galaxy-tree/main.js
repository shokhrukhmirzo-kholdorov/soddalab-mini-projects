// SoddaLab mini projects: 07 Galaxy Tree
// A galaxy gathers into a New Year tree, shows a sign-in form, and bursts into hyperspace. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields } from './fields.js';
import { ease, lerp, keys } from './utils.js';
import { U, PI2, noiseTexture } from './morph.js';
import { buildSky } from './sky.js';
import { buildGalaxy } from './galaxy.js';
import { buildStar, buildPlanets, buildGifts } from './gifts.js';
import { buildWarp } from './warp.js';
import { fieldMaterial, buttonMaterial, plate } from './panel.js';

const TOTAL = 15, WAIT = 4.5, B = WAIT + 2.85;

await runScene({
  total: TOTAL, heavy: 5.6, background: 0x02040c, exposure: 1.05, environment: { sky: 0x0a1836, power: 1, blur: .03, cards: [[7, 5, 0xffd9a0, 9, -5, 6, 6], [5, 7, 0x35ffd0, 5, 8, 1, 2], [6, 4, 0x6a7bff, 5, -8, -2, 1], [4, 2, 0xffffff, 14, 2, 8, 5]] },
  cam: { halfw: 2.05, dist: 10, mintg: .34, near: .2, far: 100, parallax: [.4, .25] }, bloom: [.24, .5, 1.05], dof: false, shadow: false, warmup: [0, 2, 5.5, B + 1.2],
  grade: { vignette: .3, contrast: .16, saturation: 1.08, grain: .02, aberration: .012 }, form: { wait: WAIT },
  async build(ctx) {
    const { scene, camera, Q, total, lang } = ctx; U.uN.value = noiseTexture();
    const sky = buildSky(ctx), galaxy = buildGalaxy(ctx), star2 = buildStar(), planets = buildPlanets(ctx), gifts2 = buildGifts({ Q, times: B }), warp = buildWarp(ctx);
    galaxy.g.add(planets.g); scene.add(sky.g, galaxy.g, star2.g, gifts2.g); camera.add(warp.m); scene.add(camera);
    const k1 = new THREE.DirectionalLight(0xffe2b8, 2.6); k1.position.set(-4, 6, 7); const k2 = new THREE.DirectionalLight(0x39ffd8, 2); k2.position.set(6, 0, -3); const k3 = new THREE.PointLight(0xffb24a, 14, 9, 1.6); scene.add(k1, k2, k3);

    // the form: thin neon capsules and a golden glass button
    const EN = 2.8, BO = .52, TE = 1.9, TB = .56;
    const F = await buildFields({ scene, Q, lang, total }, { width: EN, shade: 0x02161c, buttonShade: 0xffb02e, density: .92, glow: 0x4fffe0, text: '#ffffff', textPower: 1, corner: .46, buttonWidth: TE, frame: false, welcomeShade: .5,
      shown: (s) => ease(WAIT - 3.2, WAIT - 2.05, s.t) * (1 - ease(B + .16, B + .56, s.t)) });
        F.welcome.material.color.setRGB(1.02, .98, .88); // below the bloom threshold: the text does not blur into the light
        scene.add(F.group); F.group.traverse((o) => { o.renderOrder += 20; }); F.welcome.traverse((o) => o.geometry?.scale(.88, .88, 1)); F.username.position.y = .7; F.password.position.y = .05; F.buttonG.position.y = -.65;
    const swapMaterial = (g, mat, w, h) => { let u, m; g.traverse((o) => { if (o.isMesh && o.material.userData?.u?.uShow) { u = o.material.userData.u; m = o; } }); m.geometry = plate(w, h); m.material = mat; return () => { mat.uniforms.uShow.value = u.uShow.value; mat.uniforms.uY.value = u.uGlow.value; }; };
    const syncs = [swapMaterial(F.username, fieldMaterial(EN, BO), EN, BO), swapMaterial(F.password, fieldMaterial(EN, BO), EN, BO), swapMaterial(F.buttonG, buttonMaterial(TE, TB), TE, TB)];
    F.buttonG.traverse((o) => { if (o.isMesh && o.material.emissive) { o.material.color.set(0x1c0d02); o.material.emissive.set(0); o.material.roughness = .6; o.scale.multiplyScalar(.92); } });
    F.fields.forEach((m) => { m.h = .6; }); F.button.h = .66; const base = F.update;
    F.update = (s) => { base(s); const { t } = s; syncs.forEach((y) => y());
      const x = ease(B + 1.55, B + 2.05, t) * (1 - ease(B + 3.5, B + 4.1, t)); F.welcome.visible = x > .003; F.welcome.material.opacity = x; F.welcome.children.forEach((c) => { c.material.opacity = x * (c.power ?? 1); }); F.welcome.position.set(.07 * (1 - wide), -1.3 + .12 * wide, .2); F.welcome.quaternion.copy(F.group.quaternion).invert().multiply(camera.quaternion); };

    const up = new THREE.Vector3(), aim = new THREE.Vector3(), qd = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(); let wide = 0;
    return { form: F, focus: () => F.group.position,
      resize({ aspect }) { wide = ease(.7, 1.6, aspect); },
      update(s) {
        const { t, f } = s, w = ease(B + .15, B + 1, t) * (1 - ease(B + 2.7, B + 4.4, t)), z = keys(t, [[0, 0], [B + .1, 0], [B + .55, 1], [B + 2, .35], [B + 4, 0], [total, 0]]);
        U.uPx.value = s.px; U.uWide.value = lerp(1, 1.35, wide); U.uF.value = f; U.uA.value = -PI2 * f * 2 - .4;
        U.uM.value = ease(.05, 2.05, t) * (1 - ease(B + .25, B + 2.1, t));
        const ring = ease(B + .5, B + 2, t) * (1 - ease(B + 3.5, B + 5.7, t)), m = U.uM.value; U.uH.value = ring; U.uZ.value = z; U.uK.value = lerp(2.75, 3.5, wide) - lerp(.75, 1.2, wide) * ring;

        // the whole group: the disk is tilted, the tree is upright
        e.set(lerp(.52, .86, ring), 0, lerp(-.2, .34, ring)); qd.setFromEuler(e); e.set(.03 * s.wave(1), 0, .025 * s.wave(1, 1)); qa.setFromEuler(e);
        const mg = ease(0, .8, m); galaxy.g.quaternion.slerpQuaternions(qd, qa, mg); galaxy.g.position.set(0, lerp(lerp(-1.75, .95, ring), -.42, mg), 0);
        // star
        aim.set(.42 + .1 * s.wave(1), 2.05, 0).lerp(up.set(0, .95, .1), ring); up.set(0, 3.2, 0).applyQuaternion(galaxy.g.quaternion).add(galaxy.g.position); aim.lerp(up, mg);
        star2.g.position.copy(aim); star2.g.scale.setScalar(lerp(lerp(.66, .8, ring), .86, mg)); star2.body.rotation.set(.1 * s.wave(2), .55 * s.wave(1, .5), .08 * s.wave(1)); star2.glow.value = 1 + .12 * s.wave(5) + z * 1.1; k3.position.copy(aim).add(up.set(0, 0, .8)); k3.intensity = 14 + 30 * ring;
        galaxy.g.updateMatrixWorld(); galaxy.ribbon.u.uStar.value.copy(aim); galaxy.g.worldToLocal(galaxy.ribbon.u.uStar.value); galaxy.ribbon.u.uKo.value = (1 - m) * (1 - ease(0, .35, ring));

        // camera
        const kx = keys(t, [[0, .5], [2.4, -.35], [4.2, 0], [B, 0], [B + 2, -.3], [total, .5]]), ky = keys(t, [[0, .6], [2.4, .1], [4.2, .1], [B, .1], [B + 2, .35], [total, .6]]), kz = keys(t, [[0, 9.9], [2.4, 10.4], [4.3, 9.75], [B + .1, 9.45], [B + .9, 10.6], [B + 2.6, 9.2], [total, 9.9]]);
        const lift = .28 * wide * mg; // wide screens: the star of the tree stays inside the frame
        camera.position.set(kx + .06 * s.wave(2), ky + lift, kz); camera.lookAt(kx * .3, lerp(.1, .02, mg) + lift, 0); camera.rotateZ(.16 * w * Math.sin((t - B) * .9));
        warp.u.uK.value = w * 1.15; warp.u.uT.value = 13 * Math.max(0, t - B) - .8 * Math.max(0, t - B) ** 2 * w;
        sky.update(s, w, camera); planets.update(s); gifts2.update(s, galaxy.g, camera, wide);
        U.uForm.value.set(ease(WAIT - 3.2, WAIT - 2.05, t) * (1 - ease(B + .16, B + .56, t)), lerp(1, 1.32, wide), camera.position.z - 2, (-.4 - lift) / lerp(1, 1.32, wide));
        U.uFormAll.value = ease(WAIT - 3.95, WAIT - 3.15, t) * (1 - ease(B + .16, B + .56, t));
        F.group.scale.setScalar(lerp(1, 1.32, wide)); F.group.position.set(0, -.3 + .02 * s.wave(3), 2); F.group.rotation.set(.012 * s.wave(2), .03 * s.wave(1, 1), 0);
      } };
  },
});
