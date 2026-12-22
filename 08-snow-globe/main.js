// SoddaLab mini projects: 08 Snow Globe
// Snow in a glass globe draws a sign-in form, then the camera dives through the glass into the village. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields } from './fields.js';
import { ease, lerp } from './utils.js';
import { path, uLamps, houseMaterial, single } from './kit.js';
import { world, archMaterial } from './world.js';
import { train } from './train.js';
import { globe, uTouch } from './globe.js';
import { waves } from './waves.js';
import { globeSnow } from './snow.js';
import { blizzard } from './blizzard.js';
import { street, STREET, roadMaterial } from './street.js';
import { interior } from './interior.js';
import { fieldGlass, goldButton } from './field.js';

const TOTAL = 24, CUT = 12.7, WAIT = 7, PRESS = 9.85; // CUT: the scenes change inside the white blizzard
const GONE = 21.45, S1 = 1.42, P1 = new THREE.Vector3(0, .44, 10.5); // size and place of the globe in the shop window; the camera path is relative to the globe; at GONE the street disappears
const FX = 0, FY = .42, FZ = 1.2, SCALE = .5;
// camera path: u = CUT..CUT+24 without a break (street -> shop window -> globe -> dive)
const PATH = path([...STREET.map(([u, a, b, c, d, e, f]) => [u, a / S1, (b - P1.y) / S1, (c - P1.z) / S1, d / S1, (e - P1.y) / S1, (f - P1.z) / S1]), [22.05, 0, .36, 5.25, 0, -.03, 0], [24, 0, .55, 11.6, 0, -.42, 0], [26.4, -.9, .75, 9.6, 0, -.30, 0], [28.4, -.75, .55, 7.0, 0, -.12, 0], [30, -.1, .30, 5.0, 0, .10, 0], [31, 0, .24, 4.55, 0, .12, 0], [33.85, .03, .22, 4.35, 0, .12, 0], [34.6, 0, .24, 3.7, -.02, .05, 0], [35.5, -.12, .16, 2.0, -.25, -.25, -.4], [36.15, -.30, -.05, 1.05, -.62, -.52, -.2], [36.75, -.52, -.42, .62, -.78, -.72, -.1]]);

await runScene({
  total: TOTAL, heavy: 6.4, background: '#04161d', exposure: 1.08,
  environment: { sky: 0xffffff, power: .7, cards: [[5, 7, '#ffb9a0', 5, -7, 5, 4], [3, 8, '#9fe6f2', 4, 8, 3, 2], [9, 2, '#ffb060', 3, 0, -4, 7], [6, 3, '#d8f2ff', 3, 0, 9, 0]] },
  cam: { halfw: 3, dist: 10, mintg: .36, near: .05, far: 460, parallax: false },
  bloom: [.3, .55, 2.2], dof: { power: .5, max: .0032 }, grade: { vignette: .3, contrast: .12, saturation: 1.08, grain: .018, aberration: .008 },
  warmup: [1, 10.6, 19], form: { wait: WAIT, ready: 5.6, release: 9.45, press: PRESS, close: 11.55 },
  async build(ctx) {
    const { scene, camera, Q, renderer } = ctx;
    // lights: their number never changes, only their place and power
    const sun = new THREE.DirectionalLight('#ffb0a0', 3); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.radius = 3; scene.add(sun, sun.target);
    const hemi = new THREE.HemisphereLight('#7fc4d8', '#1b3b46', .8); scene.add(hemi);
    const points = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffffff', 1, 0, 2); scene.add(l); return l; }); scene.fog = new THREE.FogExp2('#4a4f80', 0);
    // heavy shaders are compiled while the scene is being built, for the same kind of render target
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), useSingle = (ob) => ob.traverse((m) => { if (m.isMesh && m.material.customProgramCacheKey?.() === 'ss-house') single(m); }), precompile = (ob) => { useSingle(ob); renderer.setRenderTarget(target); renderer.compile(ob, camera, scene); renderer.setRenderTarget(null); };
    { const g = new THREE.PlaneGeometry(), m = houseMaterial(), n = new THREE.Group(); n.add(new THREE.InstancedMesh(g, archMaterial(), 1), new THREE.InstancedMesh(g, m, 1), new THREE.Mesh(g, roadMaterial({}))); precompile(n); }
    const globeWorld = new THREE.Group(); scene.add(globeWorld); const D = world(Q), P = train(Q, TOTAL, { phase: .79 }), S = globe(Q); const inside = new THREE.Group(); inside.add(D.group, P.group); globeWorld.add(inside, S.group);
    const W = waves(Q, TOTAL); scene.add(W.group);
    const F = await buildFields(ctx, { width: 2.95, corner: .46, glow: 1, text: '#fff6e6', textPower: 1.25, buttonWidth: 2.3, grow: false, welcome: false, shown: (s) => ease(s.times.ready - 1.2, s.times.ready - .05, s.t) * (1 - ease(s.times.press + .12, s.times.press + .92, s.t)), ...fieldGlass() });
    F.group.position.set(FX, FY, FZ); F.group.scale.setScalar(SCALE); F.group.traverse((o) => { if (o.isMesh) { o.castShadow = false; if (o.renderOrder < 10) o.renderOrder += 10; } }); scene.add(F.group); goldButton(F);
    for (const g of [F.username, F.password]) g.traverse((o) => { if (o.material?.isMeshBasicMaterial && o.material.map) o.onBeforeRender = () => { o.material.opacity = Math.max(0, Math.min(1, o.material.opacity * 1.9 - .9)); }; }); // the text fades before the snow
    const mk = (y) => [FX, FY + y * SCALE, FZ + .06, 2.95 * SCALE / 2 + .02, .46 * SCALE + .02]; const N = globeSnow(Q, TOTAL, [mk(1.2), mk(0), [FX, FY - 1.2 * SCALE, FZ + .06, 2.3 * SCALE / 2 + .02, .46 * SCALE + .02]]); globeWorld.add(N.mesh);
    precompile(globeWorld);
    const Ko = await street(ctx, TOTAL), Bo = blizzard(), I = interior(); scene.add(Bo.mesh, I.group);
    const rA = new THREE.Color(), rB = new THREE.Color(), v = new THREE.Vector3(), par = new THREE.Vector2(), o = new THREE.Vector3(), head = new THREE.Vector3();
    useSingle(scene); // the heavy house shader is compiled in one variant only: the scene opens faster
    scene.traverse((m) => { const x = m.material; if (x && x.isMeshStandardMaterial && (x.metalness > .5 || x === S.wood)) x.envMap = scene.environment; }); // only metal and lacquer reflect the environment; everything else is lit by the lights
    let wide = 0, shadowOn = true; const casters = []; globeWorld.traverse((m) => { if (m.isMesh && m.castShadow) casters.push(m); });
    return { form: F,
      resize({ aspect }) { wide = ease(.8, 1.6, aspect); },
      drawMirror(r, c, s) { const ov = globeWorld.visible; globeWorld.visible = false; const iv = I.group.visible; I.group.visible = false; Ko.drawMirror(r, c, s); globeWorld.visible = ov; I.group.visible = iv; }, // the distant globe would not be noticed in the puddles
      update(s) {
        const t = s.t, u = t < CUT ? t + TOTAL : t, ko = u < GONE && t >= CUT, k = ease(21.35, 20.4, u), Ms = ko ? S1 : 1; // k: 1 is the light of the street
        const c = PATH(u); camera.position.set(c[0], c[1], c[2]); o.set(c[3], c[4], c[5]); globeWorld.visible = !(ko && u < 15.2); /* at the start of the street the globe is behind the wall of the shop */ globeWorld.scale.setScalar(Ms); globeWorld.position.set(0, 0, 0); if (ko) { camera.position.multiplyScalar(Ms).add(P1); o.multiplyScalar(Ms).add(P1); globeWorld.position.copy(P1); }
        // a bit further away on wide screens, so the form fits
        const or = wide * ease(28.6, 30.4, u) * ease(35.8, 34.7, u) * .55; camera.position.z += or;
        const counter = wide * ease(17.4, 18.4, u) * ease(21.2, 20, u); camera.position.z += 4.2 * counter; o.y += .6 * counter; // the counter fits in the wide frame
        const dist = camera.position.distanceTo(o), pk = Math.min(dist, 14) * .035; camera.lookAt(o); v.set(s.mouse.x * pk + s.wave(3) * pk * .12, s.mouse.y * pk * .6 + s.wave(4, 1) * pk * .1, 0).applyQuaternion(camera.quaternion); camera.position.add(v); camera.lookAt(o);
        // globe: floats, and a shake lifts the snow
        const wobble = ease(26.3, 27.3, u) * ease(29.8, 28.6, u); const form0 = ease(28.6, 30, u) * ease(36, 34.6, u), tilt = -.15 * ease(23.6, 25.5, u) * (1 - form0); globeWorld.rotation.z = tilt - .10 * wobble + .035 * wobble * Math.sin((u - 26.3) * 9) + s.wave(2) * .014 * (1 - ease(29, 30, u) * ease(36, 35, u)); globeWorld.rotation.x = .05 * wobble; globeWorld.position.y += Ms * s.wave(3, .6) * .05 * (1 - ease(28.8, 30, u) * ease(36, 34.5, u));
        const start1 = P.update(t); W.update(s, false); W.group.visible = !ko; const ic = t < CUT ? 0 : ease(22.9, 21.6, u); W.u.uK.value = 1 - ic; I.group.scale.setScalar(Ms); I.group.position.set(0, 0, 0); if (ko) I.group.position.copy(P1); I.group.updateMatrixWorld(); I.update(ic, camera.position);
        const u0 = u - TOTAL; N.update(s, t, { head: start1, swirl: ease(2.6, 4.2, u0), shape: ease(3.9, 5.7, u0), burst: Math.max(0, Math.min(1, (u0 - PRESS - .12) / 1.5)) });
        uTouch.value = Math.max(0, Math.min(1, (u0 - PRESS - .05) / 1.1)); S.u.uA.value = lerp(1, .0, ease(10.9, 11.5, u0));
        Ko.update(s, u, ko, k); Bo.mesh.visible = t > 11.2 && t < 14.4; Bo.u.uG.value = t; Bo.u.uT.value = t - CUT; Bo.u.uN.value = camera.aspect; // ring of glass -> snowy corridor -> street
        // lighting
        scene.environmentIntensity = lerp(.07, .16, k); uLamps.value = 1 + .3 * (1 - k) + .05 * s.wave(23) + .03 * s.wave(37, 1);
        sun.color.copy(rA.set('#9dbdf0')).lerp(rB.set('#8fa6e6'), k); sun.intensity = lerp(.13, .40, k);
        const gl = ko; if (shadowOn === gl) { shadowOn = !gl; for (const m of casters) m.castShadow = shadowOn; } const sc = sun.shadow.camera, e = gl ? 40 : 2.7; if (sc.right !== e) { sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = .5; sc.far = gl ? 160 : 24; sc.updateProjectionMatrix(); sun.shadow.bias = gl ? -.0006 : -.0004; sun.shadow.normalBias = gl ? .12 : .008; }
        if (gl) { sun.target.position.set(-14, -4, 22); sun.position.set(lerp(-52, 34, k), lerp(50, 38, k), lerp(37, 44, k)).add(sun.target.position); } else { sun.target.position.set(0, 0, 0); sun.position.set(-6.5, 6.2, 4.6); }
        hemi.color.copy(rA.set('#79b9d6')).lerp(rB.set('#7f93d0'), k); hemi.groundColor.copy(rA.set('#17323e')).lerp(rB.set('#3a3350'), k); hemi.intensity = lerp(.15, .24, k);
        const ye = ease(21.7, 23.2, u); points[0].position.set(lerp(-1.9, 0, ye), lerp(2.3, -4.1, ye), lerp(3, 1.2, ye)); points[0].color.copy(rA.set('#ffa04e')).lerp(rB.set('#2fe0c0'), ye); points[0].intensity = lerp(3.2, 7, ye) * Ms * Ms; if (ko) points[0].position.multiplyScalar(Ms).add(P1); // green glow under the globe
        globeWorld.localToWorld(v.copy(start1)); points[1].position.copy(v); points[1].color.set('#ffd9a0'); points[1].intensity = .13 * Ms * Ms;
        points[2].color.set('#ff9a4a'); points[3].color.set('#ff9a4a');
        if (ko && k > .02) { const [a, b] = Ko.lamps(u); points[2].position.copy(a); points[2].intensity = 115 * k * lerp(1, .36, ease(15.5, 18, u)); points[3].position.copy(b); points[3].intensity = 115 * k; } else { points[2].position.set(-.75, -.25, .6); points[2].intensity = .13; points[3].position.set(.35, -.55, 1.15); points[3].intensity = .10; if (ko) for (const l of [points[2], points[3]]) { l.position.multiplyScalar(Ms).add(P1); l.intensity *= Ms * Ms; } }
        scene.fog.density = .0036 * k; },
      focus(t, s) { const u = t < CUT ? t + TOTAL : t; if (u > 29.3 && u < 34) return head.set(0, .1, FZ); if (u < GONE) return Math.min(60, camera.position.distanceTo(o) - S1 * ease(20, 21.3, u)); return Math.max(.6, camera.position.distanceTo(o) - 1); } };
  },
});
