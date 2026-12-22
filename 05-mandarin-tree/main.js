// SoddaLab mini projects: 05 Mandarin Tree
// A mandarin peels itself, its peel winds up into a glowing tree, and a glass bauble closes around it. No models, no image files: everything is code.
// Controls: move the mouse, click the scene.
import * as THREE from 'three';
import { runScene } from './engine.js';
import { ease, lerp, keys, mulberry32 } from './utils.js';
import { snowfall, spruce } from './nature.js';
import { peel, leaf, treePoint, TREE_H } from './peel.js';
import { buildSegments } from './segments.js';
import { juice, sparkles, star, wireLights } from './sparks.js';
import { bauble, SR } from './bauble.js';
import { backdrop, bokeh, table, mirror, lantern, snowDrifts, branches, pineCone, fruits } from './backdrop.js';

const YB = 9.9, YO = 7.2, TM = 13.35;       // height of the branch, center of the hanging bauble, time of the new mandarin
const peeling = (t) => .45 * ease(.5, 3.1, t) + .67 * ease(2.5, 5.4, t);

await runScene({
  total: 16, heavy: 8.9, background: 0x0a0f1c, exposure: .98, grade: { saturation: 1.12, contrast: .16 },
  environment: { sky: 0xffffff, power: .4, cards: [[4, 5, 0xffa04a, 5, -6, 4, 4], [3, 6, 0x8ea6d8, 2.2, 7, 4, -3], [6, 2, 0xffd9a8, 2.4, 1, 8, 3], [2, 2, 0xff7a20, 5, -3, 1, -6]] },
  cam: { halfw: 2.05, dist: 10, mintg: .36, near: .3, far: 90, parallax: [.4, .22] },
  bloom: [.28, .5, 1.9], dof: { power: 1 }, warmup: [.3, 3.2, 6.6, 8.3, 9.6, 12.8], clickLife: 6,
  async build({ scene, renderer, Q }) {
    const V = THREE.Vector3, ik = (o) => { o.traverse((x) => x.layers.enable(2)); return o; };
    const mz = backdrop(); scene.add(mz); const bk = bokeh(Q); scene.add(bk);
    // light
    const keyLight = new THREE.DirectionalLight(0xffbd80, 2.7), aim = new THREE.Object3D(); keyLight.target = aim; keyLight.castShadow = true; keyLight.shadow.mapSize.set(Q.shadow, Q.shadow); Object.assign(keyLight.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 2, far: 24 }); keyLight.shadow.bias = -.0006; keyLight.shadow.normalBias = .025; keyLight.shadow.radius = 4;
    const coolLight = new THREE.DirectionalLight(0x8fa8dc, .55), kt = new THREE.Object3D(); coolLight.target = kt; const inner = new THREE.PointLight(0xffa040, 0, 7, 1.7), hemi = new THREE.HemisphereLight(0x56688f, 0x6a2c0c, .26);
    for (const l of [keyLight, coolLight, inner, hemi]) { l.layers.enable(2); scene.add(l); } scene.add(aim, kt);
    // table and props
    const st = table(Q), ak = mirror(st); scene.add(st);
    const fn = lantern(); fn.position.set(-1.78, 0, -2.1); fn.rotation.y = .52; fn.scale.setScalar(1.32); scene.add(ik(fn));
    const home = snowDrifts([[1.75, 0, -.9, .62, .22, .4], [2.35, 0, -.3, .5, .26, .42], [-1.9, 0, -.7, .5, .16, .34], [1.75, 0, 1.75, .46, .26, .36], [1.35, 0, 2.1, .15, .09, .13], [-.2, 0, -2.6, .7, .17, .3], [3.2, 0, .8, .7, .3, .5], [-3.1, 0, .6, .8, .3, .6], [2.15, 0, 1.5, .26, .14, .2]]); const mr = mulberry32(61), ud = []; for (let i = 0; i < 130; i++) { const o = i < 100, a = mr() * 6.283, d = Math.pow(mr(), .8), z = .012 + .06 * Math.pow(mr(), 3.5); ud.push([(o ? 1.75 : -1.9) + Math.cos(a) * d * 1.05, 0, (o ? 1.75 : 1.2) + Math.sin(a) * d * .75, z, z * .8, z]); } scene.add(home, snowDrifts(ud, 7, 3));
    const gu = new THREE.Group(); for (const [x, y, z, a, b, c, s] of [[1.78, .52, -.75, .22, .3, -.18, .86], [2.6, .46, -1.7, .3, 1.8, .5, .75], [-2.7, .40, .5, 1.4, 2, .3, .6]]) { const g = pineCone(); g.position.set(x, y, z); g.rotation.set(a, b, c); g.scale.setScalar(s); gu.add(g); } scene.add(gu);
    const mv = []; for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .1 + .035 * i; mv.push([-1.72 + Math.cos(a) * r * .8, .11 + (i < 5 ? .13 : 0), 1.02 + Math.sin(a) * r * .75, .105 + .025 * ((i * 7) % 5) / 5]); } mv.push([1.5, .1, -.1, .1], [1.72, .1, .05, .11]); scene.add(ik(fruits(mv)));
    scene.add(branches(Q, [[-2.9, .16, 1.5, .25, .06, 0, 1.5], [-3.0, .22, .5, -.25, .05, 1, 1.6], [-2.75, .12, -.6, .1, .12, 2, 1.3], [3.1, .16, -1.0, 2.9, .10, 0, 1.6], [3.0, .14, .1, 3.35, .05, 1, 1.3]], { density: .8, seed: 4 }));
    scene.add(branches(Q, [[-3.5, 5.0, -2.6, .15, -.28, 0, 2.6], [-2.6, 5.5, -3.2, -.2, -.45, 1, 2.2], [3.6, 5.1, -2.8, 3.0, -.25, 0, 2.6], [2.5, 5.7, -3.4, 3.4, -.5, 2, 2.2], [.4, 6.1, -4, .3, -.6, 1, 1.9]], { density: .6, seed: 9 }));
    // hanging branch and what is around it
    scene.add(branches(Q, [[2.9, YB + .75, -.25, Math.PI - .06, -.24, .4, 3.6], [2.5, YB + .95, -.7, 2.85, -.5, 1, 2.4], [2.7, YB + .5, .2, 3.5, -.45, 2, 2.0], [-.4, YB + .75, -1.2, 3.3, -.2, 0, 2.6]], { density: 1, seed: 12, snow: .75 }));
    scene.add(branches(Q, [[-3.7, 9.3, .4, .1, -.55, 0, 2.4], [-3.6, 8.1, .5, -.1, -.5, 1, 2.2], [-3.7, 6.9, .2, .15, -.45, 2, 2.4], [-3.6, 5.8, .5, 0, -.4, 0, 2.2], [-3.6, 7.5, -.6, .1, -.5, 1, 2.6], [-3.6, 6.3, -.6, .1, -.5, 0, 2.6]], { density: .7, seed: 21, snow: .4 }));
    for (const [x, z, h, s] of [[-5.2, -8.2, 9.5, 5], [6.6, -9, 9, 8]]) { const a = spruce({ Q, height: h, tiers: 13, snow: .3, seed: s, density: .16, shadow: false }); a.position.set(x, -.6, z); scene.add(a); }
    // snowy branches close to the camera (shot of the bauble)
    const yq = new THREE.Group(), y1 = new THREE.Group(), y2 = new THREE.Group(); y1.add(branches(Q, [[-2.7, YO - 2.95, 2.5, .10, .34, .4, 2.3], [-2.5, YO - 3.2, 2.8, -.12, .20, 1, 1.9]], { density: .9, seed: 31, snow: .8 }), ik(fruits([[-.95, YO - 2.52, 2.75, .10], [-.76, YO - 2.60, 2.85, .11], [-.86, YO - 2.72, 2.95, .10], [-.62, YO - 2.75, 2.7, .09]])));
    y2.add(branches(Q, [[2.8, YO - 2.85, 2.3, 3.0, .22, 0, 2.0], [2.6, YO - 3.2, 2.7, 3.3, .3, 1, 1.8]], { density: .9, seed: 33, snow: .8 }), ik(fruits([[1.30, YO - 2.56, 2.65, .10], [1.13, YO - 2.67, 2.75, .10]]))); yq.add(y1, y2); scene.add(yq);
    // the main characters
    const po = peel(Q), po2 = po.makeNew(), bg = leaf(), bo = buildSegments(), sh = juice(Q, peeling), uc = sparkles(Q, peeling), yu = star(), si = wireLights(Q), sr = bauble(Q); ik(po); ik(po2); ik(bg); ik(bo); ik(yu);
    const T = new THREE.Group(); T.matrixAutoUpdate = false; T.add(yu, si, uc); po.matrixAutoUpdate = false; sr.matrixAutoUpdate = false; scene.add(po, po2, bg, bo, sh, T, sr, sr.ip);
    const qy = snowfall(Q.amount(420), { box: [13, 13, 9], size: .055, speed: 2, sway: .4, power: .9, seed: 5 }); scene.add(qy); const qy2 = snowfall(Q.amount(80), { box: [5, 9, 2.4], size: .11, speed: 3, sway: .5, power: .5, seed: 9 }); scene.add(qy2);
    const piv = new THREE.Matrix4(), rot = new THREE.Matrix4(), M = new THREE.Matrix4(), TM4 = new THREE.Matrix4(), I4 = new THREE.Matrix4(), e = new THREE.Euler(), look = new V(), mark = new V(), b0 = new V(), b1 = new V(1.02, .07, 1.62), q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(.25, -.6, -.10)), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(.25, -.5, .22)), sun = new V(-4.6, 7.4, 6.4);
    let clickGlow = 0;
    return {
      update(s) {
        const { t, camera, wave, clicks } = s, p = peeling(t), tel = ease(5.7, 7.3, t);
        clickGlow = 0; for (const b of clicks) clickGlow = Math.max(clickGlow, Math.exp(-b.age * 2.2) * Math.min(1, b.age * 12));
        // movement of the bauble
        const wait = ease(10.7, 12.5, t), yc = lerp(SR, YO, wait), Lq = YB - yc, w = ease(10.6, 11.3, t) * Math.exp(-Math.max(0, t - 11.4) * .20), swing = w * .17 * Math.sin((t - 10.6) * 2.35) + ease(10.8, 12, t) * .012 * wave(3) + clickGlow * .02 * Math.sin(t * 6);
        piv.makeTranslation(0, YB, 0); rot.makeRotationFromEuler(e.set(swing * .35, 1.9 * ease(10.2, 16.4, t), swing)); M.copy(piv).multiply(rot).multiply(I4.makeTranslation(0, -Lq, 0)); I4.identity();
        const k = ease(8.95, 10.1, t), sc = lerp(1, .66, k); if (k <= 0) TM4.identity(); else TM4.copy(M).multiply(I4.makeScale(sc, sc, sc).setPosition(0, lerp(-SR, -1.20, k), 0)); I4.identity();
        const hung = t < 15.6; po.visible = hung; po.matrix.copy(TM4); T.matrix.copy(TM4); sr.matrix.copy(M);
        Object.assign(po.U.uP, { value: p }); po.U.uT.value = tel; po.U.uL.value = ease(5.05, 5.9, t) * (1 - ease(6.2, 7.3, t)); po.U.uW.value = t; po.U.uShow.value = .84; po.U.uD.value = lerp(1, .25, k);
        // the new mandarin (the loop goes on)
        const isNew = t > TM; po2.visible = isNew;
        const u = ease(.55, 1.65, t), uu = isNew ? 0 : u; b0.set(0, 1.68, 0); bg.position.lerpVectors(b0, b1, uu); bg.position.y += 1.25 * Math.sin(Math.PI * Math.min(1, uu * 1.02)) * (1 - uu * .4); bg.quaternion.slerpQuaternions(q0, q1, uu); if (uu > 0 && uu < 1) bg.rotateZ(.9 * Math.sin(uu * Math.PI * 2) * (1 - uu));
        bo.update(t, TM4, isNew);
        mark.set(0, t < 5 ? 1 : 1.6, 0).applyMatrix4(TM4); sh.update(t, clicks, mark); sh.visible = t < TM;
        uc.visible = t > .4 && t < 15.6; uc.update(t, s.px, ease(5.3, 6.8, t) * (1 - .15 * ease(12, 12.8, t)) * (1 - ease(14.4, 15, t)), 0, 1);
        const ys = ease(6.85, 7.45, t), yk = ys * (1 + .5 * Math.sin(Math.PI * ys)); yu.visible = ys > .001 && hung; treePoint(0, yu.position); yu.position.y = .20 + TREE_H + .10; yu.scale.setScalar(Math.max(.001, yk) * .95); yu.rotation.y = .5 * wave(1) + 6.283 * (1 - ys); yu.m.emissiveIntensity = .85 + .2 * wave(8) + clickGlow * 1.5; yu.glow.material.opacity = .5 + .08 * wave(6);
        const sy = ease(9.7, 10.6, t); si.visible = sy > 0 && hung; si.points.geometry.setDrawRange(0, Math.floor(58 * sy)); si.points.U.uPx.value = s.px; si.points.U.uF.value = s.f; si.children[0].geometry.setDrawRange(0, Math.floor(si.children[0].geometry.index.count * sy / 3) * 3);
        // glass
        const gb = ease(8.95, 10.15, t); sr.visible = gb > 0 && hung; sr.U.uB.value = lerp(-SR - .2, SR + .5, gb); sr.U.uT.value = t; sr.U.uZ.value = -1; for (const b of clicks) if (b.age < 2.5) sr.U.uZ.value = b.age; const qs = Math.max(.001, ease(8.95, 9.7, t)); sr.snow.scale.setScalar(qs); sr.snow.position.y = -SR * (1 - qs);
        const qp = ease(9.75, 10.25, t); sr.cap.visible = qp > 0; sr.cap.position.y = SR - .04 + 1.6 * (1 - qp); sr.cap.scale.setScalar(.6 + .4 * qp); sr.cap.rotation.y = 4 * (1 - qp);
        const ip = sr.ip; ip.visible = t > 9.7 && hung; mark.set(0, SR + .76, 0).applyMatrix4(M); mark.y += 1.6 * (1 - qp); ip.position.copy(mark); b0.set(0, YB + .25, 0).sub(mark); ip.scale.set(1, b0.length(), 1); ip.quaternion.setFromUnitVectors(look.set(0, 1, 0), b0.normalize());
        // lights
        const blink = .93 + .05 * wave(23) + .04 * wave(37, 1); fn.glow.intensity = 16 * blink; fn.glowTex.material.opacity = .50 * blink; fn.flame.value = blink; inner.position.set(0, .75, 0).applyMatrix4(TM4); inner.intensity = lerp(9, 3.6, k) * ease(4.4, 7.6, t) * (1 - ease(15, 15.7, t)) * (1 + clickGlow);
        // camera
        const d = keys(t, [[0, 8.5], [1.2, 8.2], [3.2, 10.2], [5, 10.6], [6.2, 10.4], [8.3, 9.7], [10.2, 10.2], [12.4, 10.6], [13.9, 10.1], [15.5, 8.5]]) - .16 * wave(1), ly = keys(t, [[0, 1.12], [1.2, 1.25], [3.2, 1.95], [5, 2.35], [6.2, 2.2], [8.3, 1.85], [10.2, 1.95], [12.3, YO + .05], [13.9, YO], [15.5, 1.12]]) + .03 * wave(1);
        const el = keys(t, [[0, .16], [3.2, .10], [6, .12], [8.3, .155], [10.2, .13], [12.3, .0], [13.9, .0], [15.5, .16]]), az = keys(t, [[0, .10], [4, -.12], [8.3, .10], [12.4, -.10], [14.0, .06], [15.5, .10]]) + .045 * wave(1);
        look.set(0, ly, 0); camera.position.set(d * Math.sin(az) * Math.cos(el), ly + d * Math.sin(el), d * Math.cos(az) * Math.cos(el)); camera.lookAt(look); s.mark = mark.set(0, Math.min(ly, t > 10.6 ? yc : 1.6), .7);
        const hy = keys(t, [[0, 1.4], [10.7, 1.6], [12.5, YO], [14.0, YO], [15.4, 1.4]]); aim.position.set(0, hy, 0); keyLight.position.copy(sun).add(aim.position); kt.position.set(0, hy, 0); coolLight.position.set(5, hy + 4.5, -6);
        bk.U.uF.value = s.f; bk.U.uK.value = ease(10.8, 12.2, t) * (1 - ease(14.6, 15.5, t)); const ko = ease(10.8, 12.2, t) * (1 - ease(14, 14.8, t)); mz.position.y = 4 + (ly - 1.6) * .62; mz.position.x = 1.9 * ease(10.4, 12.2, t) * (1 - ease(13.3, 14.5, t)); yq.position.y = .42; yq.visible = ko > 0; yq.children[0].position.x = -3.4 * (1 - ko); yq.children[1].position.x = 3.4 * (1 - ko); bk.position.y = (ly - 1.6) * .42; st.U.uBo.value = isNew ? 0 : ease(7.3, 8.2, t); st.U.uSo.value = Math.max(1 - ease(5, 6.2, t), ease(14.2, 15.2, t)); qy.position.set(0, ly + .5, -1.5); qy.update(s); qy2.position.set(0, ly, 4.2); qy2.update(s);
      },
      focus: (t, s) => s && s.mark ? s.mark : mark,
      onClick: () => true,
      resize({ px, aspect }) { ak.resize(px, aspect, Q.mirror); mz.sides.visible = aspect > 1.8; },
      drawMirror(r, camera) { ak.draw(r, scene, camera); },
    };
  },
});
