// SoddaLab mini projects: 06 Last Train
// A night train brings a sign-in form on its carriages, then leaves for 2027 through a golden tunnel. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields, text3d } from './fields.js';
import { snowfall, glowSprite } from './nature.js';
import { ease, lerp, NOISE, gold } from './utils.js';
import { A, windowMaterial, uCold } from './materials.js';
import { PORTAL, PX, cx, onTrack } from './kit.js';
import { locomotive, wheelKit, OLD } from './locomotive.js';
import { carriage, tender, CARRIAGE } from './carriage.js';
import { sky, mountains, clouds, skyPhase, MOON } from './sky.js';
import { ground, woods } from './ground.js';
import { railway } from './railway.js';
import { station } from './station.js';
import { tunnel } from './tunnel.js';
import { smoke, sparks, ribbons } from './particles.js';
import { TOTAL, WAIT, PRESS, S0, TENDER, CARS, LEAVE, RETURN, sceneTime, distanceAt, cameraPath, onRails, carPose } from './motion.js';

await runScene({
  total: TOTAL, heavy: 7.2, background: 0x050b22, exposure: 1,
  environment: { sky: 0x16245a, power: .5, cards: [[8, 5, 0xffb466, 3.2, -7, 4, 6], [8, 5, 0xffa050, 2.6, 8, 3, 5], [14, 8, 0x8fb2ff, 1.5, 0, 11, 7], [6, 12, 0x9dbcff, 2, -11, 6, -7], [3, 8, 0xffd9a0, 4, 5, 6, 10], [20, 3, 0x6f86c8, .8, 0, -5, 8]] },
  cam: { halfw: 2.3, dist: 10, mintg: .345, near: .12, far: 460, parallax: [.3, .16] },
  bloom: [.2, .5, 1.9], dof: { power: .6, max: .0045 }, grade: { vignette: .3, contrast: .2, saturation: 1.16, grain: .018, aberration: .008 },
  form: { wait: WAIT, ready: 6.4, release: 9.85, press: PRESS, close: 11.6 }, warmup: [1, 7, 13, 15.6],

  async build({ scene, Q, total, lang, lite }) {
    const V = (...a) => new THREE.Vector3(...a);
    scene.fog = new THREE.FogExp2(0x070f30, .0062);
    const moon = new THREE.DirectionalLight(0xa9c4ff, 3.1); moon.castShadow = true; moon.shadow.mapSize.setScalar(Q.shadow); moon.shadow.bias = -.0005; moon.shadow.normalBias = .03;
    Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 }); scene.add(moon, moon.target);
    const old = new THREE.DirectionalLight(0x7c9cff, .8); old.position.set(6, 9, 14); scene.add(old);
    const hemi = new THREE.HemisphereLight(0x4c6cc8, 0x16204c, .5); scene.add(hemi);
    const point = (r, uz, k = 1.7) => { const l = new THREE.PointLight(r, 0, uz, k); scene.add(l); return l; };
    const L1 = point(0xffa04a, 13), L2 = point(0xffa04a, 13), LF = point(0xffc07a, 12), LT = point(0xffbf80, 17, 1.6), LV = point(0xffa850, 14);
    L1.position.set(-2.8, 3.2, 3.2); L2.position.set(2.8, 3.2, 3.2);

    const share = lite ? .55 : 1, Y = railway({ Q }), T = await tunnel({ lang }), BU = clouds(lite ? 13 : 24);
    scene.add(sky(), mountains(share), BU, ground(share), woods({ Q }), Y, station(), T.g);

    // the train
    const window = windowMaterial(1), P = locomotive({ window, Q }), TN = tender({ seed: 3 });
    const V4 = [0, 1, 2, 3].map((i) => carriage({ window, seed: i + 2, form: i < 2, ik: i })); scene.add(P.g, TN, ...V4);
    const wheels = []; const addWheel = (g, z, r) => { const w = wheelKit(r, 8, 1.08, .06).group(); w.position.set(0, r, z); g.add(w); wheels.push([w, r]); };
    V4.forEach((v) => CARRIAGE.axles.forEach((z) => addWheel(v, z, CARRIAGE.r))); [-.6, .6].forEach((z) => addWheel(TN, z, .27));

    // the form: the fields are on the boards of the carriages, the button is on the front of the locomotive
    const goldR = new THREE.MeshPhysicalMaterial({ color: 0xffc266, metalness: 1, roughness: .26, clearcoat: .5 });
    const F = await buildFields({ scene, Q, lang, total }, { width: 3.02, shade: 0xfff0d2, buttonShade: 0x7a0d12, density: .16, glow: 0xffb85a, text: '#3a1206', textPower: 1, buttonWidth: 2.24, frame: goldR, welcome: false, grow: false });
    scene.add(F.group); [F.username, F.password].forEach((m, i) => { V4[i].add(m); m.position.set(CARRIAGE.W / 2 + .075, CARRIAGE.boardY, 0); m.rotation.y = Math.PI / 2; });
    F.buttonG.traverse((o) => { const m = o.material; if (m && m.isMeshStandardMaterial && m.color.getHex() === 0xfff1d6) { m.color.set(0xffc04a); m.emissive.set(0xff9a24); m.emissiveIntensity = .5; m.metalness = .85; m.roughness = .28; } });
    const yearMat = gold(0xffc85a, .3); yearMat.emissive.set(0xff9a24); yearMat.emissiveIntensity = .42; const year = await text3d('2027', { size: .52, depth: .06, mat: yearMat }); year.position.set(0, 1.08, OLD + .075); P.g.add(year);
    P.g.add(F.buttonG); F.buttonG.position.set(0, 1.08, OLD + .1);

    // light beams
    const N1 = glowSprite(0xffb35c, 1.5, .4), N2 = [-1.5, 1.5].map((x) => { const y = glowSprite(0xffa94f, 1.1, .8); y.position.set(x, 1.05, 2.42); P.g.add(y); return y; }); N1.position.set(0, 1.92, 2.75); P.g.add(N1);
    const beamG = new THREE.ConeGeometry(3.2, 26, 40, 1, true); beamG.translate(0, -13, 0); beamG.rotateX(-Math.PI / 2 + .05);
    const beam = new THREE.Mesh(beamG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying float d; varying float n; void main(){ d=clamp(position.z/26.,0.,1.); vec4 m=modelViewMatrix*vec4(position,1.); n=abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float d; varying float n; uniform float k; void main(){ gl_FragColor=vec4(vec3(1.,.74,.4)*k*n*n*pow(max(0.,1.-d),2.2)*smoothstep(0.,.02,d)*.34,1.); }' }));
    beam.position.set(0, 1.92, 2.5); beam.renderOrder = 9; P.g.add(beam);

    // particles
    const D = Q.lite ? .6 : 1, NT = Math.round(400 * D), NB = Math.round(120 * D), NU = Math.round(1700 * D);
    const puffs = smoke(NT, { name: 1 }), steam = smoke(NB, { name: 2 }), drift = smoke(Q.amount(26), { name: 5 }), tip = sparks(NU), streaks = ribbons(8, 34); scene.add(puffs, steam, drift, tip, streaks);
    const snows = [0, 1, 2].map(() => { const q = snowfall(Q.amount(520), { box: [15, 14, 14], size: .05, speed: 2, power: .8, seed: 5 }); scene.add(q); return q; });

    // curtain of golden light: covers the loop seam, then opens to show the valley
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, f: { value: 0 }, n: { value: 1 }, o: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 u; uniform float k,f,n,o; ${NOISE} void main(){ vec2 p=u*vec2(n,1.)-vec2(0.,.04); p.x*=1.06; float r=max(length(p),abs(p.x)*1.02+max(0.,-p.y)*.25), d=.62/max(r,.02), g=atan(p.y,p.x)*3.5, z=d+f;
        float qt=floor(z*3.), gi=smoothstep(0.,.1,.5-abs(fract(z*3.)-.5))*smoothstep(0.,.05,.5-abs(fract(g+mod(qt,2.)*.5)-.5)), q=fract(z*.7), rb=smoothstep(.0,.05,q)*smoothstep(.34,.29,q), a=fb3(vec3(cos(g/3.5)*3.,sin(g/3.5)*3.,z*3.));
        vec3 t=mix(vec3(.34,.2,.1),vec3(.6,.36,.17),rb)*(.45+1.*a)*(.5+.5*gi); vec3 c=t*mix(vec3(2.1,1.,.28),vec3(5.,2.7,.8),smoothstep(.55,4.,d))+vec3(1.,.5,.13)*(.12+1.6*exp(-r*2.2)); c+=vec3(.7,.36,.1)*pow(.5+.5*sin(g*3.4+a*3.),6.)*exp(-r*1.1)*.5;
        c+=vec3(1.2,.55,.15)*exp(-abs(r-o)*26.)*step(.01,o); gl_FragColor=vec4(c,k*smoothstep(o-.03,o+.03,r+.04*(a-.5)*step(.01,o))); }` })); veil.frustumCulled = false; veil.renderOrder = 60; scene.add(veil);

    let aspect = .5625; const eye = V(), aim = V(), focusAt = V(), m0 = V(), m1 = V(), O = { p: V() }, O2 = { p: V() }, W = V();

    return {
      form: F,
      resize(o) { aspect = o.aspect; veil.material.uniforms.n.value = aspect; },
      update(s) {
        const { t, clock, wave, camera } = s, tt = sceneTime(t), S = distanceAt(tt), wide = ease(.75, 1.7, aspect), tur = ease(3.9, 4.8, tt) * (1 - ease(11.45, 12, tt)), formK = ease(5.4, 6.4, tt) * (1 - ease(10.6, 11.2, tt));
        const pressK = s.clicks.reduce((a, b) => a + Math.exp(-b.age * 2.2), 0), burst = tt > PRESS ? Math.exp(-(tt - PRESS) * 2.1) * ease(PRESS, PRESS + .08, tt) : 0;
        cameraPath(tt, eye, aim, wide); const lean = Math.max(0, 1 - Math.abs(tt - 13.4) / 1.6);
        camera.position.copy(eye); camera.position.x += wave(2) * .1 * tur; camera.position.y += wave(3, 1) * .035 + wave(97) * .012 * lean; camera.lookAt(aim);

        onRails(S, P.g); P.update(S, 1); onRails(S - TENDER, TN);
        const rumble = tur < 1 ? 1 : 0; P.g.position.y += rumble * .008 * Math.sin(S * 2.1); P.g.position.y += .006 * tur * wave(36);
        V4.forEach((v, i) => {
          if (i > 1) { onRails(S - CARS[i], v); return; }
          carPose(i, tt, S, O); const h = O.k; v.position.copy(O.p); v.position.y += h * .05 * wave(3, i * 1.7); v.position.x += h * .03 * wave(2, i * 2.1);
          v.rotation.set(0, O.yaw + h * .018 * wave(2, i + .5), O.roll + h * .008 * wave(3, i * 2), 'YXZ');
        });
        const yk = 1 - ease(4.9, 5.5, tt) * (1 - ease(11.5, 11.9, tt)); year.visible = yk > .02; year.scale.set(1, Math.max(.02, yk), 1);
        wheels.forEach(([w, r]) => { w.rotation.x = S / r; });

        // lighting
        W.copy(tt > 11.4 ? P.g.position : focusAt.set(0, 0, 0)); W.z = tt > 11.4 ? Math.min(W.z - 4 * ease(11.4, 13, tt), PORTAL - 9) : -1; focusAt.lerpVectors(m0.set(0, 0, -1), W, ease(11.4, 12.4, tt));
        moon.target.position.copy(focusAt); moon.position.copy(focusAt).addScaledVector(m1.set(-9, 13, -15).normalize(), 36);
        uCold.value = .8 * ease(4.4, 6, tt) * (1 - ease(11.2, 12.4, tt));
        const st = 1 - ease(12.4, 13.3, tt), fn = ease(13.35, 14, tt); L1.position.set(fn > 0 ? PX - 3.02 : -2.8, 3.2, fn > 0 ? PORTAL - 1.9 : 3.2); L2.position.set(fn > 0 ? PX + 3.02 : 2.8, 3.2, L1.position.z); L1.intensity = L2.intensity = 15 * st + 9 * fn; LF.position.set(0, 3.1, 4.6); LF.intensity = (3 + 3 * burst + 2 * pressK) * formK + 2 * burst;
        LT.position.set(PX, 2.1, PORTAL - .9); LT.intensity = 95 * ease(12.6, 14, tt);   // from inside the mouth: golden light on the edges of the stones and on the snow
        LV.position.copy(P.g.position); LV.position.x -= 3.2; LV.position.y = 1.7; LV.position.z -= 7; LV.intensity = 16 * ease(12.2, 13.2, tt);
        N1.material.opacity = lerp(.42, .1, ease(1.6, 3.6, tt) * (1 - ease(16, 17, tt))) + burst * .12; N1.scale.setScalar(lerp(2.4, .8, ease(1.2, 3.4, tt)) * (1 + burst * .5)); beam.material.uniforms.k.value = lerp(.8, .03, Math.max(tur, ease(1.6, 3.6, tt) * .9)) * (1 - .75 * ease(12.4, 13.4, tt)) + burst * .15; N2.forEach((n, i) => { n.material.opacity = .7 + .12 * wave(7, i * 2); });
        if (Y.userData.px) Y.userData.px.value = s.px; skyPhase(s.f); T.update(ease(12.5, 15.4, tt)); BU.position.x = wave(1) * 2;

        // smoke from the chimney
        const life = lerp(4.6, 2.7, ease(4.4, 7.3, tt) * (1 - ease(11.4, 13.5, tt)));
        const mz = P.chimney.z, my = P.chimney.y; const age = (b) => ((clock - b) % total + total) % total;
        puffs.update((i, f, o) => {
          const a = age(i * total / NT); if (a > life) return; const u = a / life, tb = tt - a, sb = distanceAt(tb); onTrack(sb + mz, m0);
          const v = Math.abs(distanceAt(tb + .05) - distanceAt(tb - .05)) * 10, fast = Math.min(1, v / 12), ke = 1 - Math.exp(-a * 1.6);
          o.x = m0.x + (f[0] - .5) * (.15 + a * .65) - a * .25; o.y = my + ke * (1.5 + f[1] * .5) + a * lerp(.62, .34, fast); o.z = m0.z + (f[2] - .5) * (.15 + a * .8) + ke * v * .05 - a * .3 * (1 - fast);
          o.size = lerp(.16, 1.35 + f[3] * .75, Math.sqrt(u)) * lerp(.8, 1.15, fast); o.yaw = a * (f[0] - .5) * 1.2; o.blur = ease(0, .06, u) * (1 - ease(.35, 1, u)) * lerp(.5, .82, fast) * (1 - .8 * ease(PORTAL - 26, PORTAL - 8, m0.z)) * (1 - .5 * tur); o.warm = Math.exp(-a * 3.2) * .8;
        });
        // steam under the wheels
        const burstAt = tt - PRESS;
        steam.update((i, f, o) => {
          if (i % 3 === 0) {   // sign in: strong steam to both sides
            const a = burstAt - f[3] * .5; if (a < 0 || a > 2.3) return; const ya = i % 2 ? 1 : -1, k = 1 - Math.exp(-a * 2.6);
            o.x = ya * (.9 + k * (1.6 + f[0] * 2.4)); o.y = .35 + k * f[1] * 1.3 + a * .25; o.z = -.3 - f[2] * 2.2 + k * .5; o.size = .25 + k * 1.25; o.blur = ease(0, .1, a) * (1 - ease(.7, 2.3, a)) * .62; o.warm = .3 * Math.exp(-a * 2); o.yaw = a * .6; return;
          }
          const L = 3, a = age(f[3] * total); if (a > L) return; const tb = tt - a, ya = i % 2 ? 1 : -1; onTrack(distanceAt(tb) + 1.6 - f[2] * 3.4, m0); const k = 1 - Math.exp(-a * 1.5);
          o.x = m0.x + ya * (.95 + k * (.6 + f[0])); o.y = .3 + k * .5 * f[1] + a * .16; o.z = m0.z + k * .3; o.size = .2 + k * .85; o.blur = ease(0, .3, a) * (1 - ease(1, L, a)) * .42 * (1 - .5 * ease(PORTAL - 14, PORTAL - 4, m0.z)); o.warm = .12 + .8 * ease(PORTAL - 16, PORTAL - 3, m0.z); o.yaw = a * .3;
        });

        // snow blown along the ground
        drift.update((i, f, o) => { const u = ((clock / total * 3 + f[2]) % 1 + 1) % 1, z = 9 + f[3] * 34; o.x = PX * ease(9, 40, z) + lerp(6.5, -6.5, u) + Math.sin(u * 7 + i) * .4; o.y = -.05 + .3 * f[1]; o.z = z - u * 2.5; o.size = .7 + f[0] * .8; o.yaw = u * 1.5; o.warm = 0; o.blur = .3 * ease(0, .25, u) * (1 - ease(.7, 1, u)) * ease(12, 13.2, tt) * (1 - ease(15.6, 16.2, tt)); });

        // golden sparks: trails of the carriages, the burst of the button, embers from the chimney, dust around the form
        tip.update((i, f, o) => {
          const g = i % 10;
          if (g < 6) {
            const w = i % 2, returnAt = g > 3, [t0, t1] = (returnAt ? RETURN : LEAVE)[w], tb = lerp(t0, t1 - .05, f[3]), a = tt - tb, L = .7 + f[4] * 1.1; if (a < 0 || a > L) return;
            carPose(w, tb, distanceAt(tb), O2); const b = O2.yaw, lz = (f[0] - .5) * 4.2, ly = f[1] * .5, u = a / L;
            o.x = O2.p.x + Math.sin(b) * lz + (f[2] - .5) * (1 + a * 1.4); o.y = O2.p.y + ly - a * .5 - a * a * .5; o.z = O2.p.z + Math.cos(b) * lz + (f[4] - .5) * a; o.k = (1 - u) ** 1.4 * (.65 + .35 * Math.sin(a * 22 + f[0] * 6)) * 1.05; o.o = .026 + f[2] * .045; return;
          }
          if (g === 6) { const a = tt - PRESS - f[4] * .12, L = .8 + f[3] * .9; if (a < 0 || a > L) return; const q = f[0] * 6.283, r = .95 + (1 - Math.exp(-a * 3)) * (.4 + f[1] * 2.6); o.x = Math.cos(q) * r * 1.15; o.y = 1.08 + Math.sin(q) * r * .8 - a * a * .8; o.z = .35 + (1 - Math.exp(-a * 3)) * f[2] * 2.4; o.k = (1 - a / L) ** 1.3 * 1.2; o.o = .035 + f[2] * .05; return; }
          if (g < 9) { const a = age(f[4] * total * .5) % (total / 2), L = .9 + f[3]; if (a > L) return; const tb = tt - a; onTrack(distanceAt(tb) + mz, m0); o.x = m0.x + (f[0] - .5) * (.1 + a * 1.6); o.y = my + (1 - Math.exp(-a * 2)) * (1.3 + f[1] * 1.6); o.z = m0.z + (f[2] - .5) * a * 1.5; o.k = (1 - a / L) * (.6 + .4 * Math.sin(a * 17 + i)) ; o.o = .02 + f[1] * .025; return; }
          if (formK <= .01) return; const n = 1 + Math.floor(f[4] * 3); o.x = (f[0] - .5) * 5 + .25 * wave(n, i); o.y = .4 + f[1] * 7.6 + .3 * wave(1 + (i % 2), i * 2); o.z = 1.4 + f[2] * 2; o.k = formK * Math.max(0, wave(2 + n * 2, f[3] * 6.28)) ** 2 * .8; o.o = .022 + f[3] * .02;
        }, s.px);

        streaks.update((j, u, o) => {
          const w = j % 2, returnAt = tt > 9, [t0, t1] = (returnAt ? RETURN : LEAVE)[w], tb = tt - u * Math.min(.95, tt - t0); if (tt <= t0 || tt > t1 + .95) return; carPose(w, tb, distanceAt(tb), O2);
          const h = j >> 1, b = O2.yaw, lz = (h % 2 ? 1 : -1) * 2, a = u * 7 + h * 1.7 + w; o.x = O2.p.x + Math.sin(b) * lz + Math.sin(a) * u * .5; o.y = O2.p.y + (h < 2 ? .35 : 1.9) + Math.cos(a) * u * .4 - u * .5; o.z = O2.p.z + Math.cos(b) * lz; o.k = (1 - u) ** 1.5 * ease(0, .06, u) * .9 * ease(0, .15, tt - t0) * (1 - ease(t1 - .1, t1 + .9, tt));
        });

        // snow: repeating blocks that stay in the world
        const k0 = Math.floor(camera.position.z / 14), behind = aim.z > eye.z ? 1 : -1;
        snows.forEach((q, i) => { q.position.set(camera.position.x, camera.position.y, (k0 + (behind > 0 ? i : -i + 1) + .5 - (behind > 0 ? 0 : 1)) * 14); q.update(s); });

        const u = veil.material.uniforms; const te = tt > 10 ? tt - total : tt; u.k.value = tt > 10 ? ease(16.72, 17.06, tt) : tt < 0 ? 1 : 0; u.f.value = te * 5; u.o.value = te < -.86 ? 0 : 2.6 * ((te + .86) / .84) ** 2.6; veil.visible = u.k.value > .003;
      },
      focus(t, s) { const tt = sceneTime(t); return tt < 3.4 ? P.g.position : tt < 11.6 ? m0.set(0, 3.4, 1.0) : m0.copy(P.g.position).setZ(P.g.position.z - 5 * ease(13.5, 13.9, tt)).lerp(m1.set(PX, 4.5, PORTAL), ease(13.4, 14.05, tt)); },
    };
  },
});
