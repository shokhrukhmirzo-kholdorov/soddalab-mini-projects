// SoddaLab mini projects: 52 Upside-Down World
// Two snowy villages hang from each other, with a sign-in form between them. Signing in turns the upper one over and joins them into one island. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { keys, ease, lerp } from './utils.js';
import { skyDome, mountains, SUN } from './sky.js';
import { lowerWorld, upperWorld } from './worlds.js';
import { cloudSea } from './clouds.js';
import { buildForm, outline } from './form.js';
import { trail, ring, flakes, snowDust } from './trails.js';
import { snowfall } from './nature.js';

const TOTAL = 18, PI = Math.PI;

await runScene({
  total: TOTAL, heavy: 12.6, background: 0x1a1240, warmup: [5.4, 13.5, 12.6],
  environment: { sky: 0x4a3f9a, power: .55, blur: .035, cards: [[16, 5, 0xffa05a, 5, 0, 1, -14], [9, 7, 0x7c6cff, 2.2, 11, 5, 5], [8, 8, 0xffd2a0, 2.4, -10, 7, 7], [14, 4, 0x3a2f8a, 1.5, 0, -9, 4]] },
  cam: { halfw: 2.3, dist: 10, near: .3, far: 200, mintg: .30 }, bloom: [.28, .5, 1.7], dof: { power: .35, max: .004 },
  form: { ready: 4.5, wait: 4.8 },
  async build({ scene, camera, renderer, Q, lang, total }) {
    const lit = { value: 1.5 }, sky = skyDome(), clouds = cloudSea(renderer, Q), ridges = mountains(); scene.add(sky, clouds, ridges); scene.fog = new THREE.FogExp2(0x241a52, .010);
    const low = lowerWorld(Q, lit), up = upperWorld(Q, lit); scene.add(low.G, up.G);

    // --- lights ---
    const key = new THREE.DirectionalLight(0xb9b4ff, 1.35), rimLight = new THREE.DirectionalLight(0xff7a3c, 1.7), fill = new THREE.DirectionalLight(0x8a7cff, .7), ground = new THREE.HemisphereLight(0x8c86ff, 0x5a3a4a, .42);
    const squareLamp = new THREE.PointLight(0xffa040, 6.5, 4.5, 1.7), treeLamp = new THREE.PointLight(0xffb050, 7, 3.2, 1.6), upLamp1 = new THREE.PointLight(0xffb878, 11, 7, 1.5), upLamp2 = new THREE.PointLight(0xffb878, 8.5, 6, 1.5);
    scene.add(treeLamp, key, key.target, rimLight, fill, ground, squareLamp); rimLight.position.copy(SUN).multiplyScalar(20).setY(3); fill.position.set(8, 2, 8);
    key.castShadow = true; key.shadow.mapSize.setScalar(Q.shadow); key.shadow.bias = -.0004; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: 1, far: 40 });

    // --- the form and its trails ---
    const form = await buildForm({ scene, Q, lang, total }), F = form.F, FY = .35, FZ = 1.2, V3 = THREE.Vector3;
    F.group.position.set(0, FY, FZ); F.group.rotation.set(-.03, -.10, 0); scene.add(F.group); F.welcome.traverse((q) => q.geometry?.scale(.76, .76, 1)); F.group.updateMatrixWorld(true);
    scene.add(upLamp1, upLamp2);
    // a trail leaves the peak of a world, winds in a spiral for the first SPIRAL part, then runs along the outline of a field
    const SPIRAL = .40, topStart = new V3(0, 1.72, -1.9), lowStart = new V3(0, -1.85, -1.7), sparks = Q.lite ? 1800 : 4200;
    const route = (start, y0, y1, side, fieldY, o) => {
      const N = [start.clone()]; for (let i = 1; i <= 16; i++) { const u = i / 17, a = side * (u * 4.4 * PI + 1.2), r = .12 + 1.5 * ease(0, .7, u); N.push(new V3(Math.cos(a) * r * (1 + u * .25), lerp(y0, y1, u), Math.sin(a) * r * .8 - 1.0 + u)); }
      const p = outline(o), q = outline(o - .06); N.push(new V3(q[0] * 1.25, q[1] * 1.3 + fieldY, .1), new V3(p[0], p[1] + fieldY, .06)); const curve = new THREE.CatmullRomCurve3(N);
      return (u, v) => { if (u < SPIRAL) curve.getPoint(u / SPIRAL, v); else { const e = outline(o + (u - SPIRAL) / (1 - SPIRAL)); v.set(e[0], e[1] + fieldY, .06); } return v; };
    };
    const goldTrail = trail(sparks, route(topStart, 1.5, .1, 1, 1.2, 0), [2.1, .95, .26], 3), iceTrail = trail(sparks, route(lowStart, -1.5, -.2, -1, 0, .5), [1.0, .55, 2.6], 4); F.group.add(goldTrail, iceTrail);
    // sparks of the button and the two fields turn into the ring
    const source = (u, i, v) => { if (i % 5 === 0) v.set((u - .5) * 1.8, -1.2 + ((i * .618034) % 1 - .5) * .74, .1); else { const p = outline(u); v.set(p[0], p[1] + (i % 2 ? 1.2 : 0), .06); } return v.applyMatrix4(F.group.matrixWorld); };
    const halo = ring(Q.lite ? 1500 : 3400, source, 3.45), floating = flakes(Q.lite ? 20 : 34), dust = snowDust(Q.lite ? 240 : 520), snow = snowfall(Q.lite ? 220 : 480, { box: [9, 12, 12], size: .042, speed: 2, tint: 0xd8d0ff, power: .8 }); snow.position.set(0, 0, 1); scene.add(halo, floating, dust, snow);

    const w = new V3(), ringCenter = new V3(.1, .15, -.7), focus = new V3(), formPoint = new V3(0, FY, FZ), islandPoint = new V3(0, .2, .2);
    return {
      form: F, resize({ aspect }) { const wide = aspect > 1.2; clouds.setWide(wide); ridges.setWide(wide); },   // on a wide window the ends of the ridges and the clouds stay out of view
      focus: (t) => focus.lerpVectors(formPoint, islandPoint, ease(8, 10, t) * (1 - ease(15, 17, t))),
      update(s) {
        // L: 0 on a tall screen, 1 on a wide one; k: 0 while the worlds are apart, 1 when they are one island
        const t = s.t, L = Math.min(1, Math.max(0, (camera.aspect - .8) / .7)), closer = L * ease(1.5, 3.4, t) * (1 - ease(8.2, 9.6, t)), k = keys(t, [[0, 0], [8.4, 0], [11.4, 1], [14.6, 1], [17.4, 0], [18, 0]]);

        // the two worlds
        low.G.position.set(0, keys(t, [[0, -3.2], [2.8, -4.68], [8, -4.68], [11, -.75], [14.6, -.75], [17.6, -3.2], [18, -3.2]]) + .04 * Math.sin(s.wave(3)) + .17 * closer, -.5); low.G.scale.setScalar(1 + .16 * k);
        up.G.rotation.set(.22 * (1 - k), 0, PI + keys(t, [[0, 0], [8.6, 0], [11, PI], [15.0, PI], [17.5, 2 * PI], [18, 2 * PI]])); up.G.scale.setScalar(lerp(.75, 1.12, k));
        up.G.position.set(
          keys(t, [[0, 0], [8.6, 0], [11, .45], [14.8, .45], [17.4, 0], [18, 0]]),
          keys(t, [[0, 3.45], [3.4, 5.42], [8.2, 5.42], [9.1, 9.2], [10.0, 9.0], [11.3, .05], [14.5, .05], [15.9, 6.2], [17.7, 3.45], [18, 3.45]]) - .04 * Math.sin(s.wave(3)) - 1.2 * closer,
          keys(t, [[0, -.7], [8.2, -.7], [9.6, -3.0], [14.6, -3.0], [16.2, -3.0], [17.7, -.7], [18, -.7]]));
        F.group.position.y = formPoint.y = FY - .42 * L; F.group.scale.setScalar(1 - .25 * L);

        // the camera turns only a little (the sun stays clear of the roofs), the island itself does the rest of the turn
        const turn = keys(t, [[0, 0], [9, 0], [10.8, -.24], [15, .16], [17.2, 0], [18, 0]]), camTurn = keys(t, [[0, 0], [9, 0], [10.8, lerp(-.05, -.15, L)], [15, lerp(.015, -.02, L)], [17.2, 0], [18, 0]]);
        const spin = camTurn - turn, ox = up.G.position.x, oz = up.G.position.z + .5, cz = lerp(10.9 + 1.1 * L, 17.6, k);
        low.G.rotation.y = up.G.rotation.y = spin; up.G.position.x = ox * Math.cos(spin) + oz * Math.sin(spin); up.G.position.z = oz * Math.cos(spin) - ox * Math.sin(spin) - .5;
        camera.position.set(.25 * Math.sin(s.wave(1)) + Math.sin(camTurn) * (cz + 1.4), lerp(-.7, 1.7, k) + .25 * k * Math.sin(s.wave(2)), Math.cos(camTurn) * (cz + 1.4) - 1.4); camera.lookAt(.2 * k, lerp(.1, -.25, k), lerp(0, -1.4, k));
        sky.update(s); clouds.update(s); clouds.glow.set(0, lerp(-3, -1.5, k), 1, 1); low.update(s, k, ease(7.6, 8.0, t) * (1 - ease(8.3, 10, t))); up.update(s);

        // trails: the spiral first, then they draw the rims of the fields. They start from the star of the tree and from the peak of the tower
        const h1 = keys(t, [[0, 0], [.7, 0], [2.4, SPIRAL], [3.8, 1], [7, 2.7], [18, 2.7]]), h2 = keys(t, [[0, 0], [.9, 0], [2.6, SPIRAL], [4.0, 1], [7.2, 2.7], [18, 2.7]]), drawn = (h) => (t > 9 ? 0 : Math.min(1, Math.max(0, (h - SPIRAL) / (1 - SPIRAL))));
        low.G.updateMatrixWorld(true); up.G.updateMatrixWorld(true); goldTrail.update(s, h1); iceTrail.update(s, h2);
        F.group.worldToLocal(up.G.localToWorld(w.copy(up.peak))); goldTrail.u.uB.value.subVectors(w, topStart); F.group.worldToLocal(low.G.localToWorld(w.set(0, low.starY, 0))); iceTrail.u.uB.value.subVectors(w, lowStart);
        form.update(s, { drawn: drawn(h1), drawnIce: drawn(h2), shown: ease(3.5, 4.4, t) * (1 - ease(8.25, 8.7, t)), gone: ease(7.95, 8.75, t) });
        halo.update(s, { morph: keys(t, [[0, 0], [8, 0], [11.4, 1], [18, 1]]), glow: ease(7.95, 8.35, t) * (1 - ease(15, 16.5, t)), spread: ease(14.6, 16.5, t), center: ringCenter, tilt: [.42, 0, -.20, 'ZYX'], size: [1.10, 1, .95] });
        floating.update(s, k); dust.position.set(0, -.6, -1.4); dust.update(s, t - 10.75); snow.update(s);

        // the greeting keeps its place on the screen
        if (F.welcome.visible) { camera.updateMatrixWorld(); F.welcome.position.copy(F.group.worldToLocal(w.set(0, .68 + .75 * ease(10.1, 10.7, t), .5).unproject(camera).sub(camera.position).setLength(8.5).add(camera.position))); }
        key.position.set(-7, 6, 9); key.target.position.set(0, lerp(0, -1, k), -1); squareLamp.position.set(.1, low.G.position.y + 1.2, 1.0); treeLamp.position.set(-.55, low.G.position.y + 2.1, .45);
        upLamp1.position.set(-1.2, 1.9, 2.2).applyMatrix4(up.G.matrixWorld); upLamp2.position.set(1.4, 1.6, 2.0).applyMatrix4(up.G.matrixWorld);
      },
    };
  },
});
