// SoddaLab mini projects: 51 Paper Winter
// A single sheet folds into a snowy village, a sign-in form and a crane, and then into a sheet again. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { mulberry32, ease, lerp } from './utils.js';
import { paperMaterial, bakePaper } from './paper.js';
import { buildSheet } from './sheet.js';
import { buildCrane, buildStarTrail } from './crane.js';
import { buildTerrain } from './terrain.js';
import { buildVillage } from './village.js';
import { buildRidges } from './ridges.js';
import { buildBranches, flakeGeometry } from './branches.js';
import { behindBanner } from './behind.js';
import { buildForm } from './form.js';
import { TOTAL, WAIT, curve, sheetPose, cranePose, cranePlace, follow, villageOpen } from './timeline.js';

const RED = new THREE.Color(0xc2202a), WHITE = new THREE.Color(0xffffff);   // the crane unfolds from the red back of the sheet and turns white
function buildFlakes(scene, Q) {   // paper snowflakes: falling, and lying on the ground
  const r = mulberry32(33), mat = paperMaterial({ relief: .6, edge: .3 }), N = Q.amount(46), M = new THREE.Matrix4(), K = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const L = Array.from({ length: N }, (_, i) => ({ x: ((i * .618) % 1 - .5) * 13 * (i % 3 ? .5 : 1.2), z: lerp(-6, 5.4, r()), f: r(), c: 1 + (i % 2), s: .10 + .17 * r() ** 1.6, a: r() * 6, k: i % 2 }));
  const Y = [[-1.55, 4.3, .42], [1.35, 5.1, .36], [.35, 3.4, .28], [-.6, 5.9, .24], [2.3, 3.0, .34], [-3.3, 3.2, .4], [4.2, 4.4, .42], [-5.2, 4.8, .38], [6.0, 2.6, .4]].map(([x, z, s], i) => ({ x, z, s, lying: 1, k: i % 2, a: i }));
  const I = [0, 1].map((k) => { const l = [...L, ...Y].filter((p) => p.k === k), o = new THREE.InstancedMesh(flakeGeometry(k), mat, l.length); o.l = l; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; });
  return (s, o, l) => I.forEach((m) => { m.l.forEach((p, i) => {
    if (p.lying) { P.set(p.x, .06 - o * .5, p.z); E.set(-Math.PI / 2 + .05, .04, p.a); S.setScalar(p.s * (1 - ease(0, .12, o)) + 1e-5); }
    else { const u = (p.f + s.clock * p.c / TOTAL) % 1; P.set(p.x + .5 * s.wave(p.c + 1, p.a), 10.5 * (1 - u), p.z + .3 * s.wave(2, p.a * 2)); E.set(p.a + 1.1 * s.wave(3, p.a), s.clock / TOTAL * 6.2832 * (2 + p.k), .8 * s.wave(2, p.a)); S.setScalar(p.s * ease(0, .08, u) * (1 - ease(.80, .93, u)) + 1e-5); for (const x of l) S.multiplyScalar(behindBanner(P, s.camera, x)); }
    M.compose(P, K.setFromEuler(E), S); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; });
}

await runScene({
  total: TOTAL, heavy: 8.6, background: 0x7fb2cb, exposure: .96,
  // a cold winter studio with one warm window
  environment: { sky: 0x3a4a66, power: .55, cards: [[22, 12, 0xbcd2ff, 2.4, 0, 14, 2], [4, 10, 0xeaf3ff, 7, -12, 4, 5], [4, 5, 0xffc98a, 7, 11, 2, 5], [26, 26, 0x9fb4d6, .5, 0, -13, 0], [10, 2, 0xffffff, 3, 0, 5, -13], [20, 9, 0xf4ead8, 1.3, 0, 6, 15]] },
  bloom: [.16, .5, 2.2], dof: { power: .6, max: .0045 }, grade: { vignette: .26, contrast: .14, saturation: 1.06 },
  warmup: [0, 3.4, 5, 7, 10.5, 13], form: { wait: WAIT },
  async build(ctx) {
    const { scene, renderer, Q } = ctx; bakePaper(renderer, Q);
    scene.fog = new THREE.Fog(0xa4cadd, 16, 52);
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.75), T = sun.target; sun.position.set(-8.5, 15, 10); T.position.set(0, 3, -2.5); sun.castShadow = true; const c = sun.shadow; c.mapSize.setScalar(Q.shadow); Object.assign(c.camera, { left: -12, right: 12, top: 11, bottom: -11, near: 1, far: 42 }); c.bias = -.0006; c.normalBias = .03; c.radius = 4;
    const coldLight = new THREE.DirectionalLight(0xbfe2ff, .9); coldLight.position.set(9, 8, -9); scene.add(sun, T, coldLight, new THREE.HemisphereLight(0xd6ecf8, 0x6f93a8, .55));
    const terrain = buildTerrain(); scene.add(terrain.m, ...terrain.paths); const q = buildVillage(ctx, terrain), V = buildSheet(Q), U = buildCrane(), F = await buildForm(ctx), X = buildBranches(Q), flakes = buildFlakes(scene, Q), ridges = buildRidges(q.m); scene.add(ridges);
    U.castShadow = U.receiveShadow = true; U.rotation.order = 'YZX'; const trail = buildStarTrail(Q.amount(120), cranePlace, 11.7, 15.7); scene.add(V, U, F.group, X, trail);
    let aspect = .5625; const point = new THREE.Vector3(), focusAt = new THREE.Vector3(), bannerAt = new THREE.Vector3(), formAt = new THREE.Vector3();
    return {
      resize(o) { aspect = o.aspect; }, form: F,
      update(s) {
        const t = s.t, k = s.camera, wide = ease(.8, 1.6, aspect), o = villageOpen(t);
        // camera
        const L = t > 15 ? t - TOTAL : t, cy = curve(L, [[-1.2, 5.0], [.6, 5.0], [3.2, 5.1], [5.6, 4.9], [9.2, 4.9], [12, 5.15], [15, 5.15]]), cz = curve(L, [[-1.5, 9.6], [0, 9.0], [1.2, 9.2], [3.4, 11.6], [5.8, 11.0], [8.8, 10.7], [11, 11.0], [13, 11.4], [15, 11.4]]), ly = curve(L, [[-1.2, 3.35], [.8, 3.35], [3.2, 3.9], [5.4, 3.35], [9, 3.35], [11.9, 6.1], [15, 6.1]]);
        const goBack = t > 15 && t < 18.8 ? ease(15, 18.5, t) : t >= 18.8 ? 1 : 0, y = t > 15 ? lerp(5.15, cy, goBack) : cy, z = t > 15 ? lerp(11.4, cz, goBack) : cz, l = t > 15 ? lerp(6.1, ly, goBack) : ly;
        const kx = follow(t); k.position.set(kx + .32 * s.wave(1, .5) + .08 * s.wave(3), y + .06 * s.wave(2), z); k.lookAt(kx + .05 * s.wave(1), l, 0); k.updateMatrixWorld();
        // sheet and crane
        const v = sheetPose(s, lerp(7.2, 11.8, wide)); V.visible = v.shown; if (v.shown || t > 10 && t < 12 || t > 17) { V.position.set(v.x, v.y, v.z); V.rotation.set(v.rx, v.ry, v.rz); V.update({ ...v, phase: s.clock / TOTAL * 6.2832 * 3 }); }
        const u = cranePose(s); U.visible = u.shown; if (u.shown) { cranePlace(t, U.position); U.rotation.set(u.roll, u.yaw, u.pitch); U.scale.set(u.size, u.size * lerp(.62, 1, u.white), u.size); U.material.color.lerpColors(RED, WHITE, u.white); U.update(u, V, t > 15); }
        trail.visible = t > 11.5; if (trail.visible) trail.update(t, wide);
        terrain.update(o); q.update(s, o, ease(4.2, 5.6, t) * (1 - ease(16.4, 17.2, t)), Math.max(ease(10.6, 12.4, t) * (1 - ease(16.4, 17.6, t)), 1 - ease(1.5, 2.7, t), ease(18.0, 19.4, t))); F.update(s, lerp(1, 1.24, wide)); ridges.update(t);
        const B = s.times.press, grow = lerp(1, 1.24, wide); F.group.updateMatrixWorld(true); F.banner.getWorldPosition(bannerAt).applyMatrix4(k.matrixWorldInverse); formAt.set(0, 2.6, 1.2).applyMatrix4(F.group.matrixWorld).applyMatrix4(k.matrixWorldInverse);
        flakes(s, o, [{ x: formAt.x, y: formAt.y, d: -formAt.z, hx: 1.95 * grow, hy: 1.5 * grow, k: ease(2.4, 3.0, t) * (1 - ease(B + 1.1, B + 1.6, t)) }, { x: bannerAt.x, y: bannerAt.y, d: -bannerAt.z, hx: 2.0 * grow, hy: .8 * grow, k: ease(B + .4, B + .85, t) * (1 - ease(B + 3.0, B + 3.4, t)) }]);
        const d = 4.2, hh = Math.tan(k.fov * Math.PI / 360) * d; X.update(s, hh * k.aspect, hh, d, lerp(1, 1.12, wide));
      },
      focus: (t) => { const b = ease(10, 11.5, t) * (1 - ease(17.8, 18.8, t)); focusAt.set(0, 3.5, 1.2); if (b > 0) focusAt.lerp(cranePlace(t, point), b); return focusAt; },
    };
  },
});
