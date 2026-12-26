// SoddaLab mini projects: 49 Runaway Star
// The star (*) jumps out of a line of code, builds a New Year tree on a floating island and lands on its top. Signing in sets off fireworks. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields, flatText, roundedRect } from './fields.js';
import { snowfall } from './nature.js';
import { ease, lerp, keys, pattern } from './utils.js';
import { buildSky } from './sky.js';
import { buildIsland } from './island.js';
import { buildCodeLine, buildStar, buildTrail, buildBrace, clampLight, softShade } from './code.js';
import { buildPath, buildSparks, TIMES } from './path.js';

const T = TIMES, B = T.press, TAU = Math.PI * 2;
const between = (a, b, c, d, t) => ease(a, b, t) * (1 - ease(c, d, t));   // rises, then falls
const kick = (t0, k, t) => t < t0 ? 0 : Math.exp(-(t - t0) * k) * ease(t0, t0 + .04, t);
const formBlend = (t) => ease(B + .3, B + 1.8, t) * (1 - ease(12.6, 15, t));
// outline without repeated points, otherwise a notch shows in the bevel
const noRepeats = (a) => a.filter((p, i) => p.distanceTo(a[(i + 1) % a.length]) > .004);

await runScene({
  total: T.total, heavy: 11.3, background: 0x040816, exposure: .92,
  environment: { sky: 0x18244c, power: .27, cards: [[24, 7, 0x6f86d8, 2.2, 0, 14, 4], [5, 5, 0xffdcae, 15, -7, 8, 8], [7, 9, 0xffab55, 5, 0, 2, -13], [3, 7, 0xffc27a, 7, 11, 3, 3], [12, 1.2, 0xff9f4c, 4, 0, -4, 8], [3, 3, 0x9db8ff, 5, 8, 9, 7], [20, 9, 0xffd9a8, 1.5, 0, 6, 15]] },
  cam: { halfw: 2.05, dist: 10, mintg: .36, near: .3, far: 220 },
  bloom: [.3, .55, 1.7], dof: { power: .55 }, grade: { vignette: .28, contrast: .22, saturation: 1.08, grain: .02, aberration: .008 },
  warmup: [T.total * .3, T.total * .75, 11.3], form: { wait: T.wait },
  async build({ scene, Q, total, lang }) {
    const moon = new THREE.DirectionalLight(0x9db8ff, 1.45); moon.position.set(-6, 10, 6); moon.target.position.set(0, 2, -1); moon.castShadow = true;
    moon.shadow.mapSize.setScalar(Q.shadow); moon.shadow.bias = -.0004; moon.shadow.normalBias = .025; Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6.5, bottom: -6, near: 1, far: 26 }); scene.add(moon, moon.target);
    const rimLight = new THREE.DirectionalLight(0x6f98ff, 1.7); rimLight.position.set(-7, 9, -12); scene.add(rimLight);
    const warm = new THREE.DirectionalLight(0xff9a4e, 1.9); warm.position.set(8, 1.6, -5); scene.add(warm);   // warm edge light from under the clouds
    const below = new THREE.DirectionalLight(0xff8f4a, .8); below.position.set(3, -7, 5); scene.add(below);

    const sky = buildSky({ scene, Q }), island = buildIsland({ scene, Q });
    const line = buildCodeLine({ Q }); line.group.position.set(0, -.62, 2.7); line.group.rotation.x = -.1; line.group.scale.setScalar(.94); scene.add(line.group); line.group.updateMatrixWorld(true);
    const path = buildPath(line.group.localToWorld(line.home.clone()));
    const trail1 = buildTrail(path.at, T.escape, T.arrive, 1100, .17), trail2 = buildTrail(path.at, T.descend, T.land, 900, .15); trail2.u.uLife.value = 1.5; scene.add(trail1.mesh, trail2.mesh);
    const star = buildStar(); scene.add(star.group); const starLight = new THREE.PointLight(0xffa63c, 0, 9, 1.8); scene.add(starLight);

    const braces = [-1, 1].map((k) => { const q = buildBrace(k); q.group.position.set(k * 1.6, 2.2, 1.85); scene.add(q.group); return q; });
    const braceLight = new THREE.PointLight(0x2af0d0, 0, 7, 1.8); braceLight.position.set(0, 1.2, 1.3); scene.add(braceLight);
    const sparks = buildSparks({ Q, path, braces, lineY: -.4 }); scene.add(sparks.mesh); const fireLight = new THREE.PointLight(0xffffff, 0, 40, 1.1); scene.add(fireLight);

    // --- the form: glass fields with a warm glowing rim, and a golden button ---
    const rimM = new THREE.MeshPhysicalMaterial({ color: 0xfff1dc, metalness: .5, roughness: .2, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: .5, transparent: true });
    clampLight(pattern(rimM, 'runaway-rim', 'float k=smoothstep(.15,.75,abs(vNo.y)), f=smoothstep(.97,.55,abs(vNo.z)); diffuseColor.rgb*=.12+.3*f; diffuseColor.a*=mix(.34,1.,f); totalEmissiveRadiance*=mix(vec3(.42,.30,.17),mix(vec3(1.25,1.15,1.),vec3(2.1,1.25,.48),k),f);'), 1.25);
    const F = await buildFields({ scene, Q, lang, total }, { width: 2.62, shade: 0x0a1222, glow: 0xffd2a0, density: .92, textPower: 1.3, corner: .44, buttonWidth: 2.05, welcome: false, frame: rimM });
    F.group.traverse((o) => { if (o.material !== rimM) return; const { shapes, options } = o.geometry.parameters, h = new THREE.Shape(noRepeats(shapes.getPoints(14))); h.holes.push(new THREE.Path(noRepeats(shapes.holes[0].getPoints(14)))); o.geometry.dispose(); o.geometry = new THREE.ExtrudeGeometry(h, options); o.geometry.translate(0, 0, -options.depth / 2); });
    F.group.position.set(0, 2.2, 2.0); scene.add(F.group); F.group.traverse((o) => { o.renderOrder += 20; });   // the lights of the tree are not drawn over the glass and the text
    F.buttonG.children[0].visible = false;
    const button = new THREE.Group(), buttonGeo = new THREE.ExtrudeGeometry(new THREE.Shape(noRepeats(roundedRect(1.93, .7, .35).getPoints(18))), { depth: .12, bevelEnabled: true, bevelSize: .055, bevelThickness: .06, bevelSegments: 6, curveSegments: 18 }); buttonGeo.translate(0, 0, -.14);
    const goldM = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .8, roughness: .24, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.4, emissive: 0xffffff, emissiveIntensity: .3 }), 'runaway-button', 'float a=fb3(vP*4.), k=smoothstep(-.36,.36,vP.y); vec3 gold=mix(vec3(1.,.50,.09),vec3(1.,.80,.30),k); diffuseColor.rgb*=gold*(.92+.16*a); totalEmissiveRadiance*=gold*gold; slR=.85+.4*a;');
    const label = flatText(lang === 'uz' ? 'Kirish' : 'Sign in', { height: .46, tint: 0x1c0d02, power: 1, shadow: null }); label.position.z = .05; button.add(new THREE.Mesh(buttonGeo, goldM), label); F.buttonG.add(button);

    const welcome = flatText(lang === 'uz' ? 'Xush kelibsiz!' : 'Welcome!', { height: 1.3, width: 6.3, tint: 0xffbe3c, power: 1.9, shadow: 'rgba(0,0,0,.9)' }); scene.add(welcome); const welcomeShade = softShade(welcome);
    const snow = snowfall(Q.amount(620), { box: [15, 14, 15], size: .04, speed: 2, sway: .3, power: .8 }); snow.position.set(0, -4, 1); scene.add(snow);

    const J = new THREE.Vector3(), J2 = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), focus = new THREE.Vector3(), fireWarm = new THREE.Color(0xffb064);
    const EYE = [[0, [1.0, 1.3, 14.6]], [1.3, [.45, 1.5, 12.9]], [4.2, [0, 2.4, 12.15]], [B + .25, [0, 2.4, 11.9]], [10.6, [-1.7, 4.4, 20.6]], [12.4, [-.9, 4.6, 20.9]], [15.2, [.7, 1.6, 14.4]], [total, [1.0, 1.3, 14.6]]];
    const LOOK = [[0, [.1, 1.2, 0]], [1.3, [0, 2.3, 0]], [4.2, [0, 2.06, 2]], [B + .25, [0, 2.06, 2]], [10.6, [0, 3.0, -1.5]], [12.4, [0, 2.9, -1.5]], [15.2, [.05, 1.5, 0]], [total, [.1, 1.2, 0]]];
    const follow = (o, q, t) => o.set(...[0, 1, 2].map((i) => keys(t, q.map(([a, v]) => [a, v[i]]))));

    return {
      form: F, focus: (t) => focus.set(0, lerp(1.9, 3, formBlend(t)), lerp(1.7, -.6, formBlend(t))),
      update(s) {
        const { t, camera } = s, party = between(T.burst, T.burst + .7, T.descend, T.land - .3, t);
        // camera
        follow(eye, EYE, t); follow(look, LOOK, t); eye.x += .10 * s.wave(1); eye.y += .05 * s.wave(2, 1); camera.position.copy(eye); camera.lookAt(look);

        // the star: squats, jumps out, spins on its way, stretches with its speed, bounces when it lands
        const g = star.group, home = 1 - ease(T.escape, T.escape + .25, t) + ease(T.land - .12, T.land, t), onTop = between(T.arrive - .5, T.arrive + .1, T.descend, T.descend + .5, t); path.at(t, J); path.at(t - .04, J2); const speed = J.distanceTo(J2) / .04;
        const squat = between(.12, .46, .5, .6, t) * .42, bounce = kick(T.land, 5, t) * Math.cos((t - T.land) * 19) * .4, size = lerp(.215, .46, ease(T.escape, T.escape + .3, t) * (1 - ease(T.land - .45, T.land, t))) + .22 * between(T.escape + .1, 1.0, 1.4, 2.0, t) + onTop * (.06 + .02 * s.wave(6)) + party * .22 + kick(T.burst, 5, t) * .45;
        const stretch = Math.min(.28, speed * .02) * (1 - home); g.position.copy(J); g.position.y -= squat * .1; g.scale.set(size * (1 + squat * .5 + bounce * .5 - stretch * .3), size * (1 - squat - bounce + stretch), size * (1 + squat * .3));
        const spin1 = TAU * 4 * ease(T.escape, T.arrive + .25, t), spin2 = TAU * 2 * ease(T.jump - .1, T.burst + .5, t), spin3 = TAU * -3 * ease(T.descend - .1, T.land, t);
        g.rotation.set(.25 * Math.sin(spin1) * (1 - home), spin1 * .5 + spin2 + spin3 * (2 / 3) + .35 * onTop * s.wave(2), spin1 * .5 + spin3 / 3 - .12 * between(.1, .45, .5, .7, t) + .06 * home * s.wave(4));
        star.mat.emissiveIntensity = 1 + .1 * onTop + .2 * party + 1.2 * kick(T.burst, 3, t); const halo = .55 + .35 * onTop + .7 * party + 1.8 * kick(T.burst, 2.5, t); star.h1.material.opacity = Math.min(1, halo * .42); star.h1.scale.setScalar(4.4 * (.8 + halo * .5)); star.h2.material.opacity = Math.min(1, halo * .3);
        starLight.position.copy(J); starLight.position.z += .5; starLight.intensity = 2.2 + 7 * (1 - home) + 3 * party + 60 * kick(T.burst, 3, t);
        line.update(s, { home: Math.min(1, home), hit: kick(T.land, 3.2, t) + .5 * kick(T.escape, 5, t) });

        // trail
        trail1.u.uT.value = t; trail1.u.uK.value = (1 - .45 * ease(4.2, 5.2, t)) * (1 - ease(T.descend, T.descend + 1.6, t)) * (1 + .5 * party); trail2.u.uT.value = t; trail2.u.uK.value = 1 - ease(T.land, total - .25, t);
        // the tree: it is built, its lights go on, a wave of light runs down
        island.update(s, { built: path.built(t), lights: .9 * ease(3.6, 5, t) + 2.4 * ease(T.burst + .1, T.burst + 1.2, t) * (1 - .6 * ease(T.descend, T.descend + 1, t)), wave: t > T.burst && t < T.burst + 1.35 ? lerp(7.2, -1.5, ease(T.burst, T.burst + 1.3, t)) : 60, flare: .05 * party });

        // braces
        const open = ease(2.1, 3.7, t), stay = 1 - ease(B + .55, B + 1.15, t); braces.forEach((q, i) => { q.group.visible = open > 0 && stay > .004; q.u.uOpen.value = open * 1.01; q.mat.depthWrite = stay >= 1; q.depth.visible = stay < 1; q.u.uStay.value = stay; q.u.uGain.value = stay * (1 + .7 * kick(B, 3, t)); q.u.uPhase.value = s.f; q.glow.material.opacity = .5 * open * stay; q.group.position.y = 2.2 + .03 * s.wave(3, i * 1.6); }); braceLight.intensity = 1.8 * open * stay;
        // button
        const e = ease(T.wait - 3.2, T.wait - 2.05, t) * (1 - ease(B + .5, B + 1.0, t)), filled = s.typed.p > 0 ? 1 : 0; button.visible = e > .003; rimM.opacity = e; button.scale.setScalar(Math.max(.001, e * (1 + .12 * Math.sin(Math.min(1, e) * Math.PI)))); button.position.z = -.09 * s.pressed + .04 * s.hover; goldM.emissiveIntensity = .42 + .28 * filled + .35 * s.hover + 1.3 * kick(B, 3, t); label.material.opacity = ease(.5, 1, e);

        // light of the fireworks
        let flash = 0; fireLight.intensity = 0; for (const [a, c, j] of sparks.flashes) { const k = kick(a, 2.6, t); flash = Math.max(flash, k); if (k * 18 > fireLight.intensity) { fireLight.intensity = k * 18; fireLight.color.copy(c).lerp(fireWarm, .65); fireLight.position.set(j.x, j.y - 1, j.z + 3); } } sky.update(s, flash); sparks.update(s); snow.update(s);
        // greeting: always faces the camera, at the bottom of the screen
        const x = between(B + 1.5, B + 2.3, 12.1, 12.7, t), pm = camera.projectionMatrix.elements, far = 15; welcome.visible = x > .003; welcome.material.opacity = x; welcomeShade.material.opacity = .9 * x; welcome.scale.setScalar(lerp(.7, 1, x) * Math.min(1, 1.72 * far / pm[0] / 6.3)); welcome.quaternion.copy(camera.quaternion); welcome.position.set(0, -.79 * far / pm[5], -far).applyQuaternion(camera.quaternion).add(camera.position);
      },
    };
  },
});
