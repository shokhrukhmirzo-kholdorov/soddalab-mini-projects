// SoddaLab mini projects: 09 Frozen Clock
// A clock is frozen at 11:58. Its hands draw a sign-in form, and signing in starts the New Year. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields } from './fields.js';
import { snowfall } from './nature.js';
import { gold, mulberry32 } from './utils.js';
import { TOTAL, WAIT, PRESS, STRIKE, RETURN, TAU, MIN0, HOUR0, world, movement, tick, second, warm, ease, lerp, keys } from './timeline.js';
import { clock } from './clock.js';
import { ice, shards } from './ice.js';
import { crystals } from './crystal.js';
import { landscape } from './landscape.js';
import { sparkles, trails, capsule } from './sparks.js';

// cold night: a blue top, and thin warm cards that make the gold sparkle
const ENVIRONMENT = { sky: 0x0a1434, power: .36, cards: [[24, 6, 0x5f8cf0, 1.6, 0, 14, 4], [3, 8, 0xffe2bc, 8, -8, 5, 7], [2.2, 8, 0xffd6a4, 6, 7, 4, 6], [3, 7, 0x8fb8ff, 6, 6, 9, -9], [10, 1, 0xffc48a, 2.2, 0, -4, 8], [3, 3, 0xa8c8ff, 7, 5, 9, 7], [9, 3, 0xffe4c4, 1.5, -3, 9, 13]] };
const OPEN = 3.02; // the fields open in one piece at this moment
const CY = 3.7, FY = CY - .12, FZ = 1.35;

// frost pattern in the corners of the fields
function frostImage(w, h, seed) {
  const c = document.createElement('canvas'), K = 340; c.width = w * K; c.height = h * K; const x = c.getContext('2d'), r = mulberry32(seed); x.lineCap = 'round';
  const branch = (a, b, u, l, q, n) => { let px = a, py = b; const S = 16; for (let i = 0; i < S; i++) { const k = i / S; u += (r() - .5) * .10; const nx = px + Math.cos(u) * l / S, ny = py + Math.sin(u) * l / S; x.strokeStyle = `rgba(225,243,255,${.85 * (1 - k * .75)})`; x.lineWidth = q * (1 - k * .8); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); if (n > 0 && i > 0) for (const s of [-1, 1]) branch(nx, ny, u + s * 1.0, l * .36 * (1 - k * .75) * (.7 + r() * .5), q * .6, n - 1); px = nx; py = ny; } };
  const W = c.width, H = c.height;
  x.beginPath(); x.roundRect(0, 0, W, H, H / 2); x.clip();
  [[W * .995, H * .84, Math.PI * 1.10, 92], [W * .955, H, Math.PI * 1.24, 84], [W, H * .58, Math.PI * 1.02, 50], [W * .90, H, Math.PI * 1.36, 46], [0, H * .84, -.22, 50], [W * .045, H, -.62, 52]].forEach(([a, b, u, l]) => branch(a, b, u, l * K / 340, 3.4, 2));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

// on wide screens the clock would look small: move closer, except while the form is open
let CAM = null;
const zoomAt = (t) => { if (!CAM) return 1; const a = ease(1, 1.6, CAM.aspect), f = ease(1.3, 3.5, t) * (1 - ease(PRESS + .15, STRIKE + .75, t)); return 1 + a * (1 - f) * (.28 - (.14 + .14 * ease(12.4, 13.4, t)) * ease(STRIKE, STRIKE + 1.5, t) * (1 - ease(14.5, 16, t))); };
await runScene({
  total: TOTAL, heavy: 11, environment: ENVIRONMENT, background: 0x03071a, cam: { halfw: 2.15, dist: 10, mintg: .34, near: .3, far: 240, zoom: (t) => zoomAt(t) },
  bloom: [.22, .5, 2.1], dof: { power: .22 }, warmup: [3.2, 8.75, 9.6, 11], form: { wait: WAIT, ready: 4.4 },
  async build({ scene, camera, Q, lang, total }) {
    CAM = camera;
    const uWarm = { value: .2 };
    const moonLight = new THREE.DirectionalLight(0xa9c6ff, 1.5); moonLight.position.set(6.5, 11, 8.5); moonLight.target.position.set(0, 2.5, 0); moonLight.castShadow = true; moonLight.shadow.mapSize.setScalar(Q.shadow); moonLight.shadow.bias = -.0004; moonLight.shadow.normalBias = .02; Object.assign(moonLight.shadow.camera, { left: -6, right: 6, top: 7, bottom: -6, near: 1, far: 34 }); scene.add(moonLight, moonLight.target);
    const back = new THREE.DirectionalLight(0x86b4ff, 2.2); back.position.set(9, 13, -16); scene.add(back);
    const leftLight = new THREE.DirectionalLight(0xffdfb8, .7); leftLight.position.set(-8, 4, 8); scene.add(leftLight);
    scene.add(new THREE.HemisphereLight(0x4a74cc, 0x0a1430, .42));
    const warmLight = new THREE.PointLight(0xffc583, 0, 26, 1.7); warmLight.position.set(0, CY, 2.2); scene.add(warmLight);

    const S = await clock({ Q }); S.G.position.y = CY; scene.add(S.G, S.minute, S.hour);
    const M = ice({ Q, G: S.G, CY, uWarm }), ER = landscape({ Q, scene, uWarm }); ER.U.uC.value.set(0, CY, 0);
    const PZ = shards({ Q, scene, uWarm }); crystals({ Q, scene, uWarm });
    const snow = snowfall(Q.amount(900), { box: [15, 11, 15], size: .045, speed: 5, sway: .3, power: .9, seed: 8 }); snow.position.set(0, 5.4, 3); scene.add(snow);
    const U = await sparkles({ Q, scene, CY });

    // ---------- the form ----------
    const folded = (t) => 1 - ease(PRESS + .55, PRESS + .85, t);
    const EN = 2.62, BH = .92, rm = gold(0xffdf9c, .15); rm.emissive = new THREE.Color(0xffb860); rm.emissiveIntensity = .3;
    const F = await buildFields({ scene, Q, lang, total }, { width: EN, corner: .46, shade: 0x04102e, buttonShade: 0x8c5a14, density: .92, glow: 0x7fb4ff, text: '#fffaf0', textPower: 1.5, buttonWidth: 1.95, frame: false, welcomeShade: .72, grow: false, shown: (s) => (s.t > OPEN && s.t < PRESS + .86 ? 1 : 0) });
    F.group.position.set(0, FY, FZ); F.buttonG.traverse((o) => { const u = o.material?.userData.u; if (u) { o.material.color.set(0xa8650c); u.uN.value.set(1.5, .95, .34); } }); scene.add(F.group); if (F.welcome) { F.welcome.position.set(0, .98 - FY, .5); F.welcome.material.color.set(0xffdf9e).multiplyScalar(1.35); }
    {
      // the glass does not fade: it opens and closes like a lid, and the text appears after it has opened
      const parts = [[F.username, 0], [F.password, .10], [F.buttonG, .26]].map(([g, k]) => ({ g, k, b: g.children[0].children }));
      const baseUpdate = F.update; F.update = (s) => { baseUpdate(s); const yo = folded(s.t); for (const { g, k, b } of parts) { const a = ease(OPEN + k, OPEN + k + .30, s.t); b[0].scale.y = Math.max(.001, a); b[1].material.opacity = ease(OPEN + k + .24, OPEN + k + .46, s.t); g.scale.y = Math.max(.001, yo); }
        const xk = ease(STRIKE + .50, STRIKE + .78, s.t); F.welcome.visible = F.welcome.visible && xk > 0; F.welcome.material.opacity *= xk; F.welcome.children.forEach((c) => { c.material.opacity *= xk; }); }; // appears only once the whole text fits in the frame
    }
    const ay = [0, 1].map((i) => { const m = new THREE.MeshBasicMaterial({ map: frostImage(EN, BH, 3 + i * 8), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }); const o = new THREE.Mesh(new THREE.PlaneGeometry(EN - .05, BH - .05), m); o.position.set(0, i ? 0 : 1.2, .075); o.renderOrder = 2; F.group.add(o); return m; });
    const iz = new THREE.Group(); iz.position.copy(F.group.position); scene.add(iz); const IZ = trails({ F: iz, capsules: [{ w: EN, h: BH, y: 1.2, b: -1 }, { w: EN, h: BH, y: 0, b: 1 }] });

    // thin golden rims, drawn behind the trails
    const HL = [{ w: EN, h: BH, y: 1.2, b: -1 }, { w: EN, h: BH, y: 0, b: 1 }, { w: 1.95, h: .84, y: -1.2, b: 1 }].map((k, i) => { rm.transparent = true; const o = new THREE.Mesh(new THREE.TubeGeometry(capsule(k), 200, i > 1 ? .020 : .024, 10, true), rm); o.renderOrder = 3; F.group.add(o); return o; });
    // ---------- movement of the hands ----------
    const tip = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    const phase = (t) => { // flight: ch to the drawing, u drawing, us above the form, qa back to the dial
      return { ch: ease(1.95, 2.5, t), u: ease(2.4, 3.22, t), us: ease(3.12, 3.52, t), qa: ease(PRESS + .1, STRIKE - .12, t), or: ease(RETURN + .3, TOTAL - .5, t) }; };
    function moveHand(o, i, t, h) {
      const y = i ? 1 : -1, head = i ? HOUR0 : MIN0, z0 = i ? .34 : .405;
      // drawing
      IZ.point(i, h.u, tip).add(iz.position); const th = y * (2.30 + .38 * Math.sin(h.u * TAU + .4)) + (i ? 0 : 0); a.set(tip.x + Math.sin(th) * o.L, tip.y - Math.cos(th) * o.L, tip.z + .16);
      // above the form, like a crown: they point to 10 and 2 and stay clear of the text
      const px = 0, py = FY + 1.80, pr = i ? 1.10 : -1.02;
      let x = 0, yy = CY, z = z0, r = head;
      x = lerp(x, a.x, h.ch); yy = lerp(yy, a.y, h.ch); z = lerp(z, a.z, h.ch) + Math.sin(h.ch * Math.PI) * .5; r = lerp(r, th, h.ch);
      x = lerp(x, px, h.us); yy = lerp(yy, py, h.us); z = lerp(z, FZ - .22 + i * .03, h.us); r = lerp(r, pr, h.us);
      r = lerp(r, 0, h.qa); const spin = -TAU * (i ? 1 : 3); x = lerp(x, 0, h.qa); yy = lerp(yy, CY, h.qa); z = lerp(z, z0, h.qa); r += spin * h.qa;
      if (h.qa >= 1) { r = -ease(STRIKE + .3, RETURN, t) * (i ? .02 : .20); r = lerp(r, head + TAU * (i ? 0 : 1), h.or); }
      if (t < PRESS) yy += s0 * .012 * h.us; o.position.set(x, yy, z); o.rotation.z = r; void b;
    }
    let s0 = 0; const aim = new THREE.Vector3(), focusAt = new THREE.Vector3();

    return { form: F, focus: () => focusAt,
      resize({ w, h, px }) { ER.resize(w * Q.mirror, h * Q.mirror); U.resize(px, h, w); },
      drawMirror(R, cam) { ER.drawMirror(R, cam, [F.group, iz, snow]); },
      update(s) {
        const { t, camera, wave } = s, d = world(t), heat = warm(t), h = phase(t); s0 = wave(6);
        uWarm.value = heat * (1 - .2 * ease(STRIKE + 1, STRIKE + 3, t)); const oc = ease(2.5, 4.0, t) * (1 - ease(PRESS + .2, STRIKE - .1, t)), tq = tick(t); S.update({ t, s, d: movement(t) + wave(2) * .035 * oc, heat, u: oc, tick: tq * 6 }); S.sec.rotation.z = second(t) - tq * .10 + wave(16) * .02 * oc; M.update({ t, s, d }); PZ.update({ d }); snow.update({ f: d, px: s.px }); ER.update({ s, d, peak: ease(STRIKE, STRIKE + .8, t) * (1 - ease(RETURN - .2, TOTAL - .7, t)) }); if (F.welcome) F.welcome.traverse((o) => { if (o.material && !o.userData.upper) { o.userData.upper = 1; o.material.transparent = true; o.material.depthTest = false; o.renderOrder += 20; } }); if (F.welcome) F.welcome.scale.setScalar(Math.max(.001, ease(STRIKE + .15, STRIKE + .65, t) * keys(t, [[STRIKE + .4, 1.28], [10.5, 1.84], [12.2, 1.5]]))); U.update({ t, s, d, heat });
        ER.U.uStrike.value = Math.exp(-Math.max(0, t - STRIKE) * .7) * (t > STRIKE ? 1 : 0);
        moveHand(S.minute, 0, t, h); moveHand(S.hour, 1, t, h); const trailK = ease(2.4, 2.55, t) * (1 - ease(3.95, 4.7, t)); IZ.update(h.u, trailK);
        ay.forEach((m) => { m.opacity = ease(3.5, 4.0, t) * (1 - .45 * ease(WAIT, PRESS, t)) * (1 - ease(PRESS + .4, PRESS + .7, t)) * .75; });
        rm.emissiveIntensity = .10 + heat * .35; rm.opacity = 1 - ease(PRESS + .80, PRESS + .88, t); const yo = folded(t); HL.forEach((o, i) => { const k = i > 1 ? ease(2.75, 3.3, t) : h.u; o.scale.y = Math.max(.001, yo); o.position.y = (1.2 - 1.2 * i) * (1 - yo); o.visible = k > .002 && rm.opacity > .01; o.geometry.setDrawRange(0, Math.floor(k * 200) * 60); });
        warmLight.intensity = heat * 3 + (t > STRIKE ? 26 * Math.exp(-(t - STRIKE) * 1.6) : 0); leftLight.intensity = .5 + heat * .5;
        // ---------- camera ----------
        const near2 = ease(1.3, 3.5, t) * (1 - ease(PRESS + .15, STRIKE + .75, t)), glide = 1 - near2, W = TAU * t / TOTAL, tremor = t > STRIKE ? Math.exp(-(t - STRIKE) * 4.5) * .06 : 0;
// after midnight: close strike -> low and wide -> around the side -> close again
        const kx = keys(t, [[STRIKE, 0], [10.4, -1.5], [12.2, 2.4], [14.1, 2.0], [16, 0], [TOTAL, 0]]), kz = keys(t, [[STRIKE - .5, 0], [STRIKE + .35, -1.7], [10.5, 1.5], [12.2, 1.5], [13.7, -1.5], [16, 0], [TOTAL, 0]]), ky = keys(t, [[STRIKE, 0], [10.5, -.45], [12.2, .9], [14.2, .2], [16, 0], [TOTAL, 0]]), kq = keys(t, [[STRIKE, 0], [STRIKE + .4, .1], [10.5, .95], [12.2, .75], [13.7, 1.0], [15.4, 0], [TOTAL, 0]]);
        camera.position.set(Math.sin(W) * .8 * (.12 + .88 * glide) + kx + wave(1) * .05 + Math.sin(t * 61) * tremor, lerp(1.05, CY - .12, near2) + ky + wave(2) * .03 + Math.sin(t * 73) * tremor, lerp(11.5 - 1.0 * Math.sin(W) + kz, FZ + 7.62, near2));
        aim.set(Math.sin(W) * .18 * glide, lerp(3.45 + kq, FY + .12, near2), lerp(0, FZ, near2)); camera.lookAt(aim);
        ER.moonPos(camera.position, camera.aspect, 3.1 * ease(12.7, 13.6, t) * (1 - ease(14.5, 15.5, t)) - 1.3 * ease(10.4, 11.5, t) * (1 - ease(11.8, 13, t)), (zoomAt(t) - 1) * 19); focusAt.set(0, lerp(CY, FY, near2), lerp(.3, FZ, near2));
      } };
  },
});
