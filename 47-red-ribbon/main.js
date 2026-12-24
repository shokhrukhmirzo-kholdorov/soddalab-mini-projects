// SoddaLab mini projects: 47 Red Ribbon
// A ribbon winds into a tree, wraps a sign-in form and ties a bow. Signing in folds a gift box with a golden tree inside. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields, text3d, roundedRect } from './fields.js';
import { ease, lerp, keys, pattern } from './utils.js';
import { satinMaterial, trimMaterial, Ribbon, buildPath, Bow } from './ribbon.js';
import { buildBox } from './box.js';
import { buildBackdrop, buildSparkles, starGeometry, rimGeometry } from './decor.js';

const TOTAL = 16, WAIT = 4.6, B = WAIT + 2.85, USER_Y = 4.78, PASS_Y = 3.3, BUTTON_Y = 1.5, FZ = 1.5, TAU = Math.PI * 2;
const soft = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };

await runScene({
  total: TOTAL, heavy: 12, background: 0xf8f1ea,
  // a bright studio: big soft lights, and two dark cards that give the satin its depth
  environment: { sky: 0xe0d5ca, power: .7, blur: .02, cards: [[9, 5, 0xfff6ea, 6, -3, 13, 5], [2.4, 13, 0xffffff, 10, -12, 4, 5], [2, 10, 0xffe2b8, 9, 12, 4, 4], [1.2, 12, 0xffffff, 6, 7, 3, 12], [5, 14, 0x2a1008, 1, -7, 4, 13], [5, 14, 0x2a1008, 1, 12, 3, -5], [22, 5, 0xb09a84, .8, 0, -12, 2], [14, 3, 0xffc98a, 2.5, 0, 3, -14]] },
  cam: { halfw: 2.42, dist: 9.4, mintg: .335, near: .3, far: 60, parallax: [.35, .2] },
  bloom: [.24, .5, 2.6], dof: { power: .9, max: .008 }, grade: { vignette: .1, contrast: .32, saturation: 1.14, grain: .02, aberration: .008 },
  warmup: [0, 1.5, 3.8, 6, 8.6, 12], form: { wait: WAIT },
  async build({ scene, camera, Q, lang, total }) {
    scene.fog = new THREE.Fog(0xf8f1ea, 15, 34);
    const sun = new THREE.DirectionalLight(0xffead0, 3.7); sun.position.set(-5, 10, 8); sun.target.position.set(0, 2.6, 0); sun.castShadow = true; sun.shadow.mapSize.setScalar(Q.shadow); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -6, near: 1, far: 30 });
    const rimLight = new THREE.DirectionalLight(0xffb878, 2.2); rimLight.position.set(6, 6, -4); const fill = new THREE.HemisphereLight(0xfff6ee, 0xb89a84, .55);
    scene.add(sun, sun.target, rimLight, fill);

    const satin = satinMaterial(), trim = trimMaterial(), gold = new THREE.MeshStandardMaterial({ color: 0xe5a84c, metalness: 1, roughness: .24, envMapIntensity: 1.35 });
    const backdrop = buildBackdrop({ Q, gold }), sparkles = buildSparkles({ Q, gold }); scene.add(backdrop.group, sparkles.group);

    // on a wide screen the form is built wider too
    const wideBuild = innerWidth > innerHeight * 1.2, WIDTH = wideBuild ? 3.9 : 2.8;

    // --- the ribbon: one closed path, and two moving ends ---
    const path = buildPath({ userY: USER_Y, passY: PASS_Y, z: FZ, step: Q.lite ? .075 : .05, half: WIDTH / 2 }), m = path.marks, L = path.L, ribbon = new Ribbon(Math.ceil(110 / path.ds), satin, trim); scene.add(ribbon);
    const HEAD0 = lerp(m.tree0, m.tree1, .86), TAIL0 = -.5, end = m.end;
    // [time, place on the path, easing]: 1 slows down, otherwise smooth at both ends. Every loop moves on by one full path
    const travel = (K) => (t) => {
      const n = Math.floor(t / TOTAL), x = t - n * TOTAL; let i = 1; while (i < K.length - 1 && K[i][0] < x) i++;
      const [a, u] = K[i - 1], [c, v, slow] = K[i]; let k = Math.min(1, Math.max(0, (x - a) / (c - a)));
      k = slow ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k); return lerp(u, v, k) + n * L;
    };
    const head = travel([[0, HEAD0], [2.05, m.tree1 - .3, 1], [2.6, m.tree1], [4.05, m.offstage], [B + .15, m.offstage], [B + 1.5, end], [12.9, end], [13.5, L + 3], [14.5, L + m.tree0 + 6], [16, L + HEAD0, 1]]);
    const tail = travel([[0, TAIL0], [2.2, m.tree0 - 2.6], [3.3, m.tree1], [4.4, m.above], [B + .1, m.above], [B + 1.2, m.offstage + 1], [13.5, m.offstage + 1.4], [15.3, L - 3.5], [16, L + TAIL0]]);

    // --- the form: cream porcelain plates with golden rims ---
    const F = await buildFields({ scene, Q, lang, total }, { width: WIDTH, corner: .46, shade: 0xfff4e4, buttonShade: 0xa80616, density: .12, glow: .06, text: '#4a0a12', textPower: 1, buttonWidth: 1.62, frame: false, welcome: false, grow: false, shadow: true, shown: (s) => soft(2.86, 3.06, s.t) * (1 - soft(B + .55, B + .85, s.t)) });
    scene.add(F.group); F.group.position.set(0, PASS_Y, FZ + .08); F.username.position.y = USER_Y - PASS_Y; F.password.position.y = 0; F.buttonG.position.set(0, BUTTON_Y - PASS_Y, .72);
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x8c0312, roughness: .3, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .8 }), buttonBody = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(1.62, .84, .3), { depth: .1, bevelEnabled: false, curveSegments: 20 }), lacquer), buttonRim = new THREE.Mesh(rimGeometry(1.66, .88, .32, .05), gold);
    buttonBody.position.z = -.135; buttonBody.castShadow = buttonRim.castShadow = true; F.buttonG.children[0].add(buttonBody, buttonRim);
    const porcelain = pattern(new THREE.MeshPhysicalMaterial({ color: 0xfbf0df, roughness: .34, clearcoat: .45, clearcoatRoughness: .3, envMapIntensity: .7 }), 'ribbon-porcelain', `float a=n3(vP*2.2); diffuseColor.rgb*=.96+.05*a; slH=0.;`, { relief: 0 });
    const plateG = new THREE.ExtrudeGeometry(roundedRect(WIDTH, .92, .46), { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 20 });
    const plates = [USER_Y, PASS_Y].map((y) => { const g = new THREE.Group(), body = new THREE.Mesh(plateG, porcelain), rim = new THREE.Mesh(rimGeometry(WIDTH + .06, .98, .49, .048), gold); body.position.z = -.12; rim.position.z = .02; body.castShadow = body.receiveShadow = rim.castShadow = true; g.add(body, rim); g.position.set(0, y, FZ); scene.add(g); return g; });

    const bow = new Bow(satin, trim, gold); scene.add(bow); const box = buildBox({ Q, satin, gold }); box.group.position.set(-.12, 0, -.55); scene.add(box.group, box.light);
    // the star on top of the ribbon tree, and the greeting
    const star = new THREE.Mesh(starGeometry(.42, .13), gold); star.castShadow = true; scene.add(star);
    const welcome = new THREE.Group(), red = new THREE.MeshPhysicalMaterial({ color: 0x7e000a, roughness: .6, specularIntensity: .25, envMapIntensity: .4 });
    const greeting = await text3d(lang === 'uz' ? 'Xush kelibsiz!' : 'Welcome!', { size: .62, depth: .07, bevel: .026, smooth: 16, width: 3.9, mat: [red, gold] }); greeting.traverse((o) => { o.castShadow = false; }); welcome.add(greeting); scene.add(welcome);

    const v = new THREE.Vector3(), w = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), E = new THREE.Euler();
    let wide = 0;
    return {
      form: F, resize({ aspect }) { wide = aspect > 1.2 ? 1 : 0; },
      focus: (t) => v.set(0, 3.3, t > WAIT - 1.2 && t < B + .6 ? FZ : t > 10 && t < 13 ? .1 : 0),
      update(s) {
        const t = s.t;
        path.fill(ribbon, tail(t), head(t), s.f); ribbon.draw({ bulge: .09, notch: [.3, .3] });

        // camera: a slow arc
        const cx = .5 * s.wave(1, -.6) + .18 * s.wave(2, 1), cy = keys(t, [[0, 2.5], [2.4, 3.3], [4.2, 3.5], [B, 3.45], [9, 3.1], [11.2, 3.5], [12.6, 3.5], [14, 3.1], [16, 2.5]]), cz = keys(t, [[0, 8.7], [2.2, 9.5], [4.4, 9.4], [B, 9.1], [9, 9.6], [12, 9.7], [14, 9.6], [16, 8.7]]);
        const away = wideBuild && !wide ? 1.42 : wide ? keys(t, [[0, 1.16], [2.4, 1.2], [4.2, 1.1], [B, 1.1], [9.2, 1.08], [12.8, 1.08], [16, 1.16]]) : 1; camera.position.set(cx, cy, cz * away);
        camera.lookAt(0, keys(t, [[0, 2.7], [2.2, 3.2], [4.4, 3.32], [B, 3.32], [9, 3], [10.8, wide ? 2.88 : 3.75], [12.6, wide ? 2.88 : 3.75], [14, 3.1], [16, 2.7]]), 0);
        backdrop.update(s, wide * soft(9.6, 10.3, t) * (1 - soft(12.8, 13.5, t)));

        // star: comes down, sits on the tree, leaves with the ribbon.
        // On the way back it is the star of the golden tree that rises and starts the next loop
        const tx = t > 8 ? t - TOTAL : t, rise = soft(-3.4, -.6, tx), leave = soft(2.75, 3.5, tx); star.visible = tx > -3.4 && leave < 1; box.star.visible = !(tx > -3.4 && tx < 0);
        star.position.set(lerp(-.12, 0, rise) + 3.4 * leave + .9 * Math.sin(rise * Math.PI), lerp(5.32, 5.75, rise) + .25 * Math.sin(rise * Math.PI) + 2.2 * leave * leave, lerp(-.55, -.5, rise) + .6 * Math.sin(rise * Math.PI) + 1.1 * soft(-3.4, -3, tx) * (1 - soft(-2.5, -.9, tx)));
        star.rotation.set(0, rise * TAU + leave * 7 + .4 * Math.sin(tx * 2) * ease(-1, 0, tx), 0); star.scale.setScalar(lerp(1, 1.05, rise) * (1 - .6 * leave) + .25 * Math.exp(-(((t - 2.15) / .13) ** 2)));

        // plates; the icon and the text move with their plate
        plates.forEach((g, i) => {
          const a = soft(2.88 + i * .2, 3.4 + i * .18, t), c = soft(B + .2 + i * .1, B + .9 + i * .1, t); g.visible = a > .001 && c < 1; g.scale.setScalar(Math.max(.001, lerp(.55, 1, a) * ease(0, .06, a) * (1 - c)));
          g.rotation.set(-.5 * (1 - a), c * (i ? .7 : -.7), 0); g.position.set((i ? 1 : -1) * 1.6 * c * c, (i ? PASS_Y : USER_Y) + 1.2 * c, FZ - .5 * (1 - a) - 1.4 * c);
          const f = i ? F.password : F.username; f.scale.copy(g.scale); f.rotation.copy(g.rotation); f.position.set(g.position.x, g.position.y - PASS_Y, g.position.z - FZ); g.position.x += Math.sin(s.clock * 46) * .07 * s.shake;
        });
        { const a = soft(3.25, 3.95, t), c = soft(B + .12, B + .48, t); F.buttonG.scale.setScalar(Math.max(.001, (a + .18 * Math.sin(a * Math.PI)) * (1 - c))); }

        // the box closes, the lid lands, trembles and springs open, the tree grows
        const bloom = soft(2.35, 3.7, t), squeeze = s.pressed, fly = soft(B + .25, B + 1.35, t), gone = soft(14.2, 15.1, t), small = 1 - gone, fold = soft(B + .15, B + 1.15, t);
        const land = soft(B + .75, B + 1.62, t), after = Math.max(0, t - (B + 1.62)), open = t < 9.35 ? 0 : t > 12.4 ? 1 - soft(12.55, 13.35, t) : 1 - Math.exp(-(t - 9.35) * 3.4) * Math.cos((t - 9.35) * 6.5);
        const tremble = t > 9.0 && t < 9.36 ? Math.sin(t * 70) * .02 * ease(9, 9.3, t) : 0, grow = soft(9.45, 11.1, t) * (1 - soft(12.6, 13.25, t));
        box.update({ wide, fold, lidY: (1 - land) * 3.4 + .05 * Math.exp(-after * 6) * Math.abs(Math.sin(after * 14)) * (after > 0 ? 1 : 0), lidScale: ease(B + .7, B + 1.1, t), open: Math.max(0, open), grow, small, turn: gone * gone * 4 + .05 * s.wave(2, 0), tremble, clock: s.clock, loops: soft(B + 1.3, B + 1.75, t) });

        // bow: opens on the button, is squeezed by the press, then flies to the lid
        scene.updateMatrixWorld(true); box.bowSpot.getWorldPosition(v); box.bowSpot.getWorldQuaternion(q2); q2.multiply(q1.setFromEuler(E.set(-.95 + .55 * Math.max(0, open), 0, 0)));
        w.set(0, BUTTON_Y + .04, FZ + .02); bow.position.lerpVectors(w, v, fly); bow.position.y += Math.sin(fly * Math.PI) * .5; bow.quaternion.identity().slerp(q2, fly); bow.scale.setScalar(lerp(1.02, .62, fly) * (1 - squeeze * .06) * Math.max(.001, fly > .5 ? small : 1));
        bow.update(bloom * (small > .02 ? 1 : 0), Math.sin(s.clock * 1.7), lerp(1, .34, fly), squeeze);

        // greeting
        const xa = soft(9.9, 10.9, t), xc = soft(12.5, 13.2, t); welcome.visible = xa > .001 && xc < 1; welcome.position.set(wide ? -3.1 : 0, (wide ? 5.45 : 7.1) + (1 - xa) * 1.7 + xc * 1.6 + .03 * s.wave(3, 0), .1); welcome.rotation.set((1 - xa) * -1.4 + xc * 1.2, .08 * s.wave(2, 1), 0); welcome.scale.setScalar(Math.max(.001, xa * (1 - xc)));
        sparkles.update(s, { pop: t - 9.4, swirl: Math.min(1, Math.max(0, (t - 14.1) / 1.6)), trail: (age, out) => { const h0 = head(t - age), h1 = head(t - age + .05); return h1 - h0 < .12 ? null : path.point(h0, out); } });
      },
    };
  },
});
