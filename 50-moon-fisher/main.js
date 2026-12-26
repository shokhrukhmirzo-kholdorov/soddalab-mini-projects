// SoddaLab mini projects: 50 Moon Fisher
// A felt snowman on the moon fishes a sign-in form, and then a golden star, out of a sea of clouds. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter), click for sparks.
import * as THREE from 'three';
import { runScene } from './engine.js';
import { ease, lerp, keys, Cord, woodMaterial, ropeMaterial } from './utils.js';
import { buildMoon } from './moon.js';
import { buildFisher } from './fisher.js';
import { buildSky } from './clouds.js';
import { buildSparks, buildStar } from './sparks.js';
import { buildForm, buildBobber } from './form.js';
import { Tube } from './felt.js';

const V3 = THREE.Vector3, TOTAL = 18, SEA = -2.75, HOOK_X = .74, HOOK_Z = .8, DROP = 9.45;
const TEXT = { en: { username: 'Username', password: 'Password', signin: 'Sign in', welcome: ['Welcome!'] }, uz: { username: 'Login', password: 'Parol', signin: 'Kirish', welcome: ['Xush', 'kelibsiz!'] } };
const easeOut = (x) => 1 - (1 - x) ** 3, nibble = (t, t0) => t > t0 ? ease(0, .1, t - t0) * (1 - ease(.18, .55, t - t0)) : 0, BITES = [1.0, 1.86, 2.6, 17.05], spring = (d) => d <= 0 ? 0 : Math.exp(-d * 2.2) * Math.sin(d * 7.5);

await runScene({
  total: TOTAL, heavy: 13, background: 0x040c30, exposure: 1,
  // a moonlit night: cold light from above, warm lamps around
  environment: { sky: 0x18244c, power: .42, cards: [[24, 7, 0x6f86d8, 2.2, 0, 14, 4], [5, 5, 0xffdcae, 15, -7, 8, 8], [7, 9, 0xffab55, 5, 0, 2, -13], [3, 7, 0xffc27a, 7, 11, 3, 3], [12, 1.2, 0xff9f4c, 4, 0, -4, 8], [3, 3, 0x9db8ff, 5, 8, 9, 7], [20, 9, 0xffd9a8, 1.5, 0, 6, 15]] },
  cam: { halfw: 2.45, dist: 10.3, mintg: .375, near: 1, far: 140 },
  bloom: [.3, .55, 1.6], dof: { power: .6, max: .0019 }, grade: { vignette: .34, contrast: .2, saturation: 1.12 },
  warmup: [0, 5, 13], form: { wait: 6.2 },
  async build({ scene, Q, lang }) {
    const Y = TEXT[lang];
    scene.fog = new THREE.FogExp2(0x0f1c3f, .022);
    const key = new THREE.DirectionalLight(0xc4d6ff, 1.5); key.position.set(4.5, 8, 8); key.castShadow = true; key.shadow.mapSize.setScalar(Math.min(Q.shadow, 1024)); key.shadow.intensity = .52; key.shadow.bias = -.0004; key.shadow.normalBias = .07; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 4.4, bottom: -4.4, near: 1, far: 26 }); scene.add(key);
    const rimLight = new THREE.DirectionalLight(0x7894d8, 1.25); rimLight.position.set(-6, 4, -5); const edgeLight = new THREE.DirectionalLight(0xffc070, .9); edgeLight.position.set(6, 1, -4); scene.add(rimLight, edgeLight, new THREE.HemisphereLight(0x5f78c4, 0x0c1a52, .5));
    // both point lights are always on, because shaders are rebuilt when their number changes: the moon, and a golden light that moves around
    const moonLamp = new THREE.PointLight(0xffb554, 7, 9, 1.6), goldLamp = new THREE.PointLight(0xffa93c, 0, 5, 1.6); moonLamp.position.set(-1.9, 3.12, .93); scene.add(moonLamp, goldLamp);

    const moon = buildMoon({ Q }); moon.group.position.set(-1.0, 2.45, -.25); moon.group.scale.setScalar(1.08); moon.group.rotation.y = .16; scene.add(moon.group);
    const fisher = buildFisher({ Q }); scene.add(fisher.group); fisher.group.scale.setScalar(.98);
    const sky = buildSky({ Q, total: TOTAL, SEA, HOOK_X, HOOK_Z }); scene.add(sky.group);
    const sparks = buildSparks({ Q, total: TOTAL, SEA, HOOK_X, HOOK_Z }); scene.add(sparks.group);
    const star = buildStar({ Q, text: Y.welcome }); scene.add(star.group);
    const form = buildForm({ Q, Y, total: TOTAL }); scene.add(form.group);
    const bobber = buildBobber({ Q }); scene.add(bobber);

    // the rod, its rope knots, the twigs and the line
    const wood = woodMaterial(0x9a5f30, 'y', { density: 3, gap: 0, r: .6, lacquer: .15 }), rod = new Tube(wood, 44, 12, (u, a) => { const r = lerp(.05, .017, u) * (1 + .1 * Math.sin(u * 37) + .07 * Math.sin(a * 3 + u * 20)); return [Math.cos(a) * r, Math.sin(a) * r]; }); scene.add(rod);
    const rope = ropeMaterial(0xd9b27a), knots = [.36, .7].map((u) => { const g = new THREE.Group(), r = lerp(.05, .017, u) + .016; for (let i = -2; i <= 2; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .0135, 8, 20), rope); m.rotation.x = Math.PI / 2 + .08; m.position.y = i * .025; m.castShadow = true; g.add(m); } scene.add(g); return { g, u }; });
    const twigs = [[.5, 1, .2], [.24, -1, .13]].map(([u, k, L]) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(.009, .019, L, 8), wood); m.position.y = L / 2; m.castShadow = true; g.add(m); scene.add(g); return { g, u, k }; });
    const line = new Cord(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb648).multiplyScalar(1.25) }), .013, 26, 6); line.castShadow = false; scene.add(line);

    const H = new V3(), T = new V3(), M = new V3(), a = new V3(), b = new V3(), c = new V3(), UP = new V3(0, 1, 0), hook = new V3();
    const point = (u, o) => o.copy(H).multiplyScalar((1 - u) ** 2).addScaledVector(M, 2 * u * (1 - u)).addScaledVector(T, u * u);
    let focus = 9.6;
    return {
      resize: ({ aspect }) => sky.showSides(aspect > 1.9),
      form,
      update(s) {
        const t = s.t, cam = s.camera;
        const close = ease(11.2, 13, t) * (1 - ease(15, 17, t)), formIn = ease(3, 5.4, t) * (1 - ease(9.4, 11, t));
        const zoomIn = ease(5.3, 7.1, t) * (1 - ease(8.9, 10.6, t)) * (cam.aspect > 1.2 ? .3 : lerp(.25, 1, ease(.6, 1, cam.aspect))), tall = 1 - ease(.6, 1, cam.aspect), wideK = ease(1.2, 1.5, cam.aspect);   // the camera slowly comes closer while the form is up
        cam.position.set(.12 - .31 * tall + .3 * zoomIn + .16 * s.wave(1) - .1 * formIn, 1.0 + .08 * s.wave(2, 1) - .1 * formIn + .1 * zoomIn, 10.4 - .5 * close - .18 * formIn - 1.3 * zoomIn + .95 * tall); cam.lookAt(.1 - .31 * tall + .3 * zoomIn + .06 * close, .56 - .05 * formIn - .1 * formIn * wideK + .04 * close + .1 * zoomIn, 0);
        moon.group.rotation.z = .012 * s.wave(2); moon.group.position.y = 2.45 + .025 * s.wave(2, .6);

        // timeline
        const risen = t < 9 ? easeOut(ease(3.3, 5.1, t)) : 0, starUp = ease(10.75, 12.2, t), goBack = ease(15.1, 16.3, t), fallen = t - DROP;
        const bite = .75 * nibble(t, BITES[0]) + nibble(t, BITES[1]), bob = .05 * s.wave(9) + .02 * s.wave(14, 1);
        const sway = -.32 * spring(t - 2.62) + .1 * s.wave(6);
        let hy = SEA + .12 + bob - .15 * bite - .2 * Math.max(0, spring(t - 2.6));
        if (risen) hy = lerp(hy, .8, risen) + .16 * spring(t - 4.7);
        if (t >= 9) hy = Math.max(SEA - .35, .8 - 4.6 * Math.max(0, fallen) ** 2);
        const big = t > 10.6 && t < 16.4, starY = lerp(-4.7, -.42, easeOut(starUp)) + .1 * spring(t - 12), S = lerp(1, .12, goBack) * lerp(.9, 1, starUp);
        if (t > 15) hy = lerp(-.42, SEA + .12 + bob, ease(16.1, 17.05, t) ** 1.6) - .16 * Math.max(0, spring(t - 17.05)) * (1 - ease(17.4, 17.95, t));
        const wide = cam.aspect > 1.2 ? ease(3.3, 4.8, t) : 0, w0 = wide * (t < 11 ? 1 : 0), w = w0 * (1 - ease(9.45, 9.95, t)), hookX = HOOK_X + .36 * w, hy0 = hy, hookZ = HOOK_Z + .75 * w; hy += .62 * w;   // the form is bigger on wide screens
        const midY = big ? lerp(starY, -.42, goBack) : hy; hook.set(hookX, big ? midY + star.R * S * .8 : hy + .15, hookZ);
        const load = keys(t, [[0, 0], [2.55, 0], [2.72, .9], [2.95, .35], [3.3, 1.1], [4.4, 1], [5.4, .5], [9.4, .5], [9.62, -.35], [9.9, .12], [10.2, 0], [10.8, .1], [11.1, 1.35], [12.2, .95], [15.1, .8], [16.2, .1], [16.6, 0], [18, 0]]) + .03 * s.wave(6, 1) + .5 * bite;
        const effort = ease(3.1, 3.6, t) * (1 - ease(4.9, 5.7, t)) + ease(10.9, 11.3, t) * (1 - ease(12.2, 13, t)), smile = keys(t, [[0, 0], [2.6, 0], [2.8, .55], [5.4, .75], [6.4, .45], [9.4, .5], [11.2, .7], [12.2, 1], [14.8, 1], [16, .1], [16.6, 0], [18, 0]]), eyes = keys(t, [[0, 0], [1.95, 0], [2.1, .5], [2.4, .5], [2.6, 1], [11.4, 1], [11.9, 0], [18, 0]]);
        const blink = t > 5.6 && t < 9 && s.clock % 2.6 < .13 ? 0 : 1, giggle = smile > .85 ? s.wave(54) * (smile - .85) / .15 : 0;

        fisher.group.position.set(-.6, 1.27 + .012 * s.wave(4), .16); fisher.group.rotation.set(0, .5, 0);
        fisher.body.rotation.set(-.06 - .2 * effort - .07 * smile * ease(11, 12, t) * (1 - ease(15, 16, t)) + .012 * giggle, 0, .03 * s.wave(4, .7) + .06 * effort);
        fisher.head.rotation.set(lerp(.12, -.14, ease(11, 12, t) * (1 - ease(15, 16.4, t))) + .1 * ease(5, 6, t) * (1 - ease(9.4, 9.8, t)) - .1 * effort, .1 * s.wave(3, .4) - .1, -.05 + .05 * s.wave(4, 1.6) + .03 * giggle);
        fisher.group.updateMatrixWorld(true); fisher.update(s, { eyes: eyes * blink, grin: smile, kick: .7 + .6 * smile, wind: .5 + .4 * s.wave(4) });

        H.set(.02, .5 - .02 * effort, .86); fisher.body.localToWorld(H); T.set(hookX + .02 * s.wave(4), 3.62 - .45 * load, HOOK_Z - .02); M.set(lerp(H.x, T.x, .42 - .1 * load), lerp(H.y, T.y, .78 + .2 * load), lerp(H.z, T.z, .5));
        rod.update(point, (u, o) => o.set(0, 0, 1)); point(.045, a); point(.2, b); a.y -= .02; b.y -= .02; fisher.reach(a, b);
        const along = (u) => { point(u, a); point(u + .02, b); return b.sub(a).normalize(); };
        for (const q of knots) { q.g.quaternion.setFromUnitVectors(UP, along(q.u)); q.g.position.copy(a); } for (const q of twigs) { along(q.u); c.set(-b.y * q.k, b.x * q.k, .25).multiplyScalar(1.1).add(b).normalize(); q.g.quaternion.setFromUnitVectors(UP, c); q.g.position.copy(a); }

        // line: from the tip to the hook, slightly slack when nothing hangs on it
        const slack = Math.max(0, .12 - .12 * Math.abs(load) * 2) + (t > DROP && t < 10.9 ? .1 * (1 - ease(10.7, 10.9, t)) : 0); line.update((u, o) => { o.lerpVectors(T, hook, u); o.x += Math.sin(u * Math.PI) * (slack * .5 + .02 * s.wave(12, u * 6)) + Math.sin(u * Math.PI * 3) * .03 * bite * s.wave(150); });

        const formOn = t > 3 && t < 10.9; form.group.visible = formOn; form.group.position.set(hookX, (t >= 9 ? .8 : hy0) + .62 * w, hookZ); form.group.scale.setScalar(1 + .27 * w0); if (formOn) form.pose(s, { drop: DROP, drip: ease(3.6, 4.1, t) * (.35 + .65 * (1 - ease(5.5, 6.8, t))), swing: .05 * s.wave(4) + .16 * spring(t - 4.75) });
        bobber.visible = !(t > 10.35 && t < 16.0); bobber.position.set(hookX, hy, hookZ + (formOn ? .06 : 0)); bobber.rotation.set(0, .5 * s.wave(4), .15 * sway); const pulse = 1 + .18 * s.wave(18); bobber.userData.h.material.opacity = .75 * pulse;

        // the big star
        star.group.visible = big; const beat = 1 + .06 * s.wave(18); star.group.position.set(lerp(HOOK_X, .62, starUp * (1 - goBack)), midY, HOOK_Z + .1); star.group.scale.setScalar(S * 1.1); star.group.rotation.set(-.04, lerp(-1.6, 0, easeOut(starUp)) + .1 * s.wave(4) * (1 - goBack) + 6.2832 * goBack, .045 * s.wave(5) + .22 * spring(t - 11.9));
        const glowK = starUp * (1 - goBack * .6); star.h3.u.uK.value = glowK * beat; star.h3.u.uA.value = s.clock / TOTAL * 6.2832; star.h3.rotation.z = -star.group.rotation.z; star.h1.material.opacity = .42 * glowK * beat; star.h2.material.opacity = .6 * glowK * beat; for (const u of star.lits) u.value = .22 + .08 * beat + .5 * goBack + .8 * (1 - starUp);
        sparks.uS.value.copy(star.group.position); star.textMat.opacity = 1 - ease(14.5, 15.05, t);
        sky.uStar.value.set(big ? star.group.position.x : hookX, big ? midY : hy, hookZ); sky.uSize.value = big ? lerp(.12, .8, (S - .12) / .88) : .12; sky.uPower.value = big ? .3 + .5 * glowK * beat : 1 - .75 * risen; BITES.forEach((x, i) => { const h = (t - x + TOTAL) % TOTAL; sky.uRings.value.setComponent(i, h < 2.4 ? h : -1); });
        sky.update(s); sky.ringPower.value = lerp(1, .55, formIn) * (1 + .5 * ease(10.4, 11, t) * (1 - ease(14.5, 16.5, t))) + 1.2 * Math.max(0, spring(t - 17.05)) * (1 - ease(17.4, 17.95, t));
        sparks.update(s, { twinkle: .9, swirl: ease(10.7, 11.5, t) * (1 - ease(15, 16.2, t)), burst: ease(11.8, 12.6, t) * (1 - ease(15.2, 16.4, t)) });
        // golden light: bobber on the hook → button → star
        if (t > 10.45 && t < 16.2) { goldLamp.position.set(star.group.position.x - .3 * S, midY + .1 * S, HOOK_Z + .1 + 1.15 * S); goldLamp.intensity = 8.5 * glowK * beat * S; goldLamp.distance = 14; }
        else { const toButton = formOn ? ease(3.8, 5, t) * (1 - ease(9.4, 9.9, t)) : 0; form.button.g.getWorldPosition(c); goldLamp.position.set(hookX, hy + .25, HOOK_Z + .3).lerp(c.setZ(c.z + .7), toButton); goldLamp.intensity = lerp(3 * pulse, 1.6 + 2 * s.hover + 5 * s.pressed, toButton) * (1 - ease(10.1, 10.35, t) * (t < 12 ? 1 : 0)) * (t > 12 ? ease(16.2, 16.9, t) : 1); goldLamp.distance = 4.5; }
        rimLight.intensity = 1.25 - .4 * glowK; focus = cam.position.z - HOOK_Z - .1 * glowK;
      },
      focus: () => focus,
    };
  },
});
