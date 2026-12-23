// One-year island: islands of three plans, the wheel of time, the count of coins and the yearly bill in a glass globe
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease, lerp, keys } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { TOTAL, T, PANEL_BACK, GATES, SEASON_0, SEASON_D, stageAt } from './timeline.js';
import { G } from './materials.js';
import { buildIsland } from './island.js';
import { buildSky, mountains, environment, OU } from './sky.js';
import { bakeClouds, clouds, cloudPlan, BU } from './clouds.js';
import { buildWheel } from './wheel.js';
import { Coins } from './coins.js';
import { buildJar, guideArrow, JAR_H } from './jars.js';
import { buildRoom, ZG, WALL_Z } from './room.js';
import { buildGlobe, SR } from './globe.js';
import { particles, rays } from './effects.js';
import { KINDS, screenKind, frameView, returnK } from './camera.js';
import { placeCoins, jarSpot, APEX, LEAVE } from './flow.js';
import { billFor } from './prices.js';
import { buildPanel } from './panel.js';

const V3 = THREE.Vector3, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
await runScene({
  total: TOTAL, cover: 24.6, background: 0x2f8a8e, environment, exposure: 1.12,
  cam: { halfw: 2.9, dist: 14, mintg: .34, near: .5, far: 260, parallax: calm ? false : [.45, .28] },
  bloom: [.2, .5, 1.5], dof: { power: .42, max: .0055 }, color: { vignette: .08, contrast: .42, saturation: 1.24, grain: .010, aberration: .004 }, warmup: [1, 7, 12, 19, 25, 32.5],
  async build({ scene, camera, renderer, Q, lang }) {
    const B = buildControls({ total: TOTAL, gate: GATES, speed: calm ? 9 : Infinity }), H = [0, 1, 2].map((i) => { const h = billFor(i); return { ...h, wholeExtra: Math.floor(h.extra + 1e-9) }; });
    // ---------- light ----------
    const sunLight = new THREE.DirectionalLight(0xffe3bb, 3.6); sunLight.castShadow = true; sunLight.shadow.mapSize.setScalar(Q.shadow); sunLight.shadow.bias = -.0005; sunLight.shadow.normalBias = .025; sunLight.shadow.radius = 2; scene.add(sunLight, sunLight.target);
    const fillLight = new THREE.DirectionalLight(0xe6e4d2, .8); scene.add(fillLight, fillLight.target); const homeLight = new THREE.PointLight(0xffa651, 0, 5, 1.7); scene.add(homeLight); for (const l of [sunLight, fillLight, homeLight]) l.layers.enable(2);
    // ---------- sky ----------
    const skyDome = buildSky(), mountain = mountains(Q), tex = bakeClouds(renderer, Q.low), R = cloudPlan(Q); skyDome.layers.enable(2);
    const far = clouds(tex, R.far, { order: -12 }), sea = clouds(tex, R.sea, { order: -6 }), front = clouds(tex, R.front, { order: 14 }); scene.add(skyDome, mountain, far, sea, front);
    // ---------- islands ----------
    const O = [0, 1, 2].map((i) => { const g = buildIsland(Q, i, [4, 2, 7][i]); scene.add(g); const b = clouds(tex, [[-.9, -1.9, 1.2, 3.4], [1.0, -2.2, 1.4, 3.6], [0, -2.7, 1.8, 4.2], [-1.7, -.9, 1.9, 2.8], [1.8, -.7, 2.0, 2.9], [.2, -.6, 2.5, 3.2]].map(([x, y, z, s], j) => ({ x, y, z, s, kind: (i * 2 + j) % 6, drift: .14, al: .96, haze: .25 })), { order: 11 }); g.add(b); return { g, U: g.userData.U, b, p: new V3(), k: 1 }; });
    // ---------- wheel, coins, jars ----------
    const wheel = buildWheel(renderer, Q, scene.environment); scene.add(wheel.g, wheel.month); const hm = new THREE.Matrix4(), hq = new THREE.Quaternion(), hs = new V3(); wheel.placeMonth = (i, p, r, present) => wheel.month.setMatrixAt(i, hm.compose(p, hq, hs.setScalar(present ? Math.max(r, 1e-5) : 1e-5)));
    const N = new Coins(Q, 25); N.m.layers.enable(2); scene.add(N.m); const jars = [buildJar(), buildJar()]; scene.add(...jars);
    const y0 = JAR_H + .3, guides = [-1, 1].map((k) => guideArrow([new V3(k * .56, APEX.y + .12, APEX.z), new V3(k * .95, APEX.y + .16, APEX.z - .1), new V3(k * 1.36, APEX.y - .1, APEX.z - .2), new V3(k * 1.44, y0 + .12, -1.0)])); scene.add(...guides);
    const trails = [1.0, 1.045, .955].map((k, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .0032, 6, 160), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...G, uA: { value: 0 }, uS: { value: i } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uF,uA,uS; void main(){ float k=fract(vU.x+uF*(4.+uS)+uS*.31); gl_FragColor=vec4(vec3(1.5,1.12,.6)*(.18+pow(k,3.)*1.1)*uA,1.); }' })); m.userData.k = k; scene.add(m); return m; });
    // ---------- globe and room ----------
    const room = buildRoom(Q, scene), globe = buildGlobe(Q), innerClouds = clouds(tex, [[-.9, -2.0, -.9, 2.3], [.9, -2.05, -.8, 2.3], [0, -2.15, -.2, 2.6], [-1.0, -2.15, .7, 2.0], [1.0, -2.2, .8, 2.0], [0, -2.35, 1.2, 2.1]].map(([x, y, z, s], j) => ({ x, y, z, s, kind: j, drift: .1, al: .95 })), { order: 10 }); globe.g.add(innerClouds); globe.g.traverse((o) => o.layers.enable(2)); scene.add(globe.g);
    const motes = particles(Q), ray = rays(); scene.add(motes, ray);

    // ---------- state of the visitor ----------
    let J = KINDS.broad, chosen = 1, turned = 1, billPlan = 1, swapK = 0, wheelTurn = 0, wheelGoal = 0, litMonth = null, litK = 0, tappedAt = -9, hovered = -1, lastClock = 0, showTags = 1, ny = null;
    const ui = buildPanel({ lang, action: () => goNext(), choose: (i) => choose(i), setPeriod: (i) => { B.touch(); if (B.v > PANEL_BACK) { if (i) B.inNextLoop('yearly'); return; } if (i) { if (B.v < T.yearly) B.resume('yearly'); } else if (B.v >= T.yearly && B.v < T.save) B.goTo(3.2); }, close: () => B.resume('close') });
    const goNext = () => { if (B.v > PANEL_BACK) return B.inNextLoop('yearly'); const b = stageAt(B.v + .02), i = B.waiting ? GATES.findIndex((d) => d.gateName === B.waiting) : b; if (GATES[i]?.gateName === 'close') return B.touch();   // the sheet is opening while the button has not faded yet: a press does not close it
      if (i < GATES.length) { if (GATES[i].gateName === 'open') tappedAt = lastClock; if (!B.resume(GATES[i].gateName)) B.goTo(GATES[i].t + .05); } };
    const choose = (i) => {   // another plan: the count is put together again for that plan
      const old = chosen; B.touch(); chosen = i; if (B.waiting === 'select') { if (old === i) return B.resume('select'); }
      if (old !== i && B.v > LEAVE(0) && B.v < T.select + .3) B.goTo(T.compare + .75);
    };
    const hitTest = (n) => { if (B.v > T.save + 1.5 && B.v < T.close + .5) return n.intersectSphere(ball.set(globe.g.position, SR), pt) ? 'globe' : null; if (B.v > T.months + 1.8 && B.v < LEAVE(0)) { const i = N.place.slice(0, 12).findIndex((j) => j.r > 0 && n.intersectSphere(ball.set(j.p, j.r * 1.25), pt)); if (i >= 0) return i; } let y = null, d = 1e9; O.forEach((o, i) => { if (o.g.visible && n.intersectSphere(ball.set(pt2.copy(o.p).setY(o.p.y - .3 * o.k), 2.35 * o.k), pt)) { const q = pt.distanceTo(n.origin); if (q < d) { d = q; y = 'o' + i; } } }); return y; };
    const ball = Object.assign(new THREE.Sphere(), { set(c, r) { this.center.copy(c); this.radius = r; return this; } }), pt = new V3(), pt2 = new V3();
    // dragging turns the wheel
    const canvas = renderer.domElement; let drag = null; canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, move: false }; });
    addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.move && Math.hypot(dx, dy) < 10) return; drag.move = true; if (B.v > T.months + 1 && B.v < T.compare + 1.2) { B.touch(); wheelGoal += (dx - dy * .3) / Math.min(innerWidth, 900) * 4; litMonth = null; } drag.x = e.clientX; drag.y = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; });
    // keyboard: an arrow key goes to the next month and the wheel turns that way
    const goToMonth = (i) => { const old = litMonth ?? (i ? -1 : 0); B.touch(); litMonth = ((i % 12) + 12) % 12; wheelGoal -= (i - old) / 12 * Math.PI * 2 * .5; };
    canvas.addEventListener('keydown', (e) => { if (canvas.tabIndex < 0) return; const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], i = litMonth ?? -1; if (d) goToMonth(i < 0 ? (d > 0 ? 0 : 11) : i + d); else if (e.key === 'Home') goToMonth(0); else if (e.key === 'End') goToMonth(11); else if (e.key === 'Escape') litMonth = null; else return; e.preventDefault(); });
    const toScreen = (p, y = 0) => { pt2.copy(p); pt2.y += y; pt2.project(camera); return { x: (pt2.x + 1) / 2 * innerWidth, y: (1 - pt2.y) / 2 * innerHeight }; };
    let areaA, areaB, areaC, S = {};
    const measureViews = () => { J = KINDS[screenKind(innerWidth, innerHeight)]; areaA = ui.freeArea(false); areaB = ui.freeArea(true); areaC = ui.freeArea('globe'); };
    window.__page = () => ({ v: B.v, manual: B.manual, waiting: B.waiting, chosen, billPlan, stageAt: stageAt(B.v), wheelTurn, litMonth, jar: { a: 12, b: H[billPlan].coin, extra: H[billPlan].extra }, islands: O.map((o) => ({ ...toScreen(o.p), z: o.p.z })), globe: toScreen(globe.g.position), coins: N.place.slice(0, 25).map((j) => ({ ...toScreen(j.p), r: j.r, Y: j.p.y })) });

    return {
      resize: ({ w, h, px }) => { measureViews(); room.resize(w, h); motes.userData.u.uPx.value = globe.zu.uPx.value = px; },
      update(s) {
        const v = B.update(s), dt = s.live ? Math.min(.06, Math.max(0, s.clock - lastClock)) : 0, tz = (k) => (s.live ? 1 - Math.exp(-dt * k) : 1); lastClock = s.clock; const t2 = s.live ? chosen : 1; if (s.live && !B.manual && B.v < T.yearly) chosen = 1;
        // smooth choice: the carousel turns by the shortest way
        let f = t2 - turned; f -= Math.round(f / 3) * 3; turned += Math.abs(f) < 1e-3 ? f : f * tz(3.2); turned = ((turned % 3) + 3) % 3;
        const canSwitch = v < LEAVE(0) + .02 || v > T.close + 1.6; if (!s.live) { billPlan = 1; swapK = 0; } else if (billPlan === t2) swapK = Math.max(0, swapK - dt * 1.7); else if (canSwitch) billPlan = t2; else if (v > T.select + 1.8) { swapK = Math.min(1, swapK + dt * 2.6); if (swapK === 1) billPlan = t2; }
        wheelTurn += (wheelGoal - wheelTurn) * tz(7); if (!s.live) wheelTurn = wheelGoal = 0; if (!B.manual) wheelGoal = wheelTurn * .98;
        const w = (i) => { let d = Math.abs(((i - turned) % 3 + 3) % 3); d = Math.min(d, 3 - d); return Math.max(0, 1 - d); };
        G.uF.value = s.f; const qa = returnK(v), [Hx, Hy, Hz, HR] = J.wheel;
        // ---------- time lines ----------
        const n = ease(T.months + .1, T.months + 1.9, v) * (1 - qa), deep = keys(v, [[0, 0], [T.months, 0], [T.months + 1.9, .85], [T.compare + .5, .85], [T.compare + 2.4, .25], [T.select, .25], [T.select + 2, 1], [T.save + .4, 1], [31.4, .25], [T.close, .25], [TOTAL, 0]]), litUp = ease(T.select + .4, T.select + 1.7, v) * (1 - qa), shY = ease(T.save + .15, T.save + 1.0, v) * (1 - ease(36.1, 36.9, v));
        const travel = ease(T.save + .8, 31.3, v) * (1 - ease(T.close + .25, 36.7, v)), gz = ZG * travel, gy = .8 * Math.sin(travel * Math.PI);
        OU.uDeep.value = deep; BU.uDeep.value = deep; wheel.u.uDeep.value = deep; G.uTR.value.setRGB(lerp(.20, .055, deep), lerp(.52, .25, deep), lerp(.53, .275, deep));
        // ---------- seasons ----------
        const fq = (v - SEASON_0) / SEASON_D, fk = ease(SEASON_0 - .5, SEASON_0 + .1, v) * (1 - ease(SEASON_0 + 4 * SEASON_D - .1, SEASON_0 + 4 * SEASON_D + .8, v)), fv = [0, 1, 2, 3].map((i) => fk * (i === 0 ? 1 - ease(.8, 1.2, fq) : ease(i - .2, i + .2, fq) * (i === 3 ? 1 : 1 - ease(i + .8, i + 1.2, fq))));
        motes.userData.u.uFs.value.set(...fv); motes.visible = fk > .01; motes.userData.u.uB.value.set(J === KINDS.upright ? 9 : 19, J === KINDS.upright ? 13 : 10, 7);
        // ---------- islands ----------
        const [kx, kz, ky] = J.carousel, spacing = lerp(2.6, 1, ease(T.select + .2, T.select + 1.6, v)), spread = ease(T.select + 1.6, T.save - .6, v);
        O.forEach((o, i) => {
          const a = (i - turned) * 2.0944, m = w(i), P = J.island[i]; pt.set(Math.sin(a) * kx * spacing * 1.155 * (1 + .10 * spread), (1 - m) * (ky - .55 * spread), kz * (Math.cos(a) - 1) * (spacing * .85 + .15) * .667 * (1 + .35 * spread));
          o.p.set(...P).lerp(pt, n); o.k = lerp(J.islandK[i], lerp(.92 * Math.sqrt(J.islandK[i]), 1, m), n); o.p.y += .09 * s.wave(3, i * 2.1) * (1 - travel * m) + (1 - n) * .22 * m * ease(.6, 1, m) * (s.live && B.manual ? 1 : 0); o.p.z += gz * m; o.p.y += (gy + .5 * shY) * m; o.k *= 1 - .03 * shY * m;
          o.g.position.copy(o.p); o.g.scale.setScalar(o.k); o.g.rotation.y = .035 * s.wave(2, i) + (1 - m) * n * Math.sin(a) * -.25; const U = o.U; U.uSeason.value.set(...fv); U.uCh.value = lerp(.34, 1.12, litUp * m * (1 - qa)) + .28 * Math.max(0, (hovered === i ? 1 : 0)) + (B.manual ? .12 * m : 0) - .16 * deep * (1 - m); U.uHaze.value = (1 - m) * n * lerp(.55, lerp(.45, .72, spread), litUp); U.uWater.value = lerp(4.6, 2.55, Math.max(shY, ease(T.months + .2, T.months + 1.5, v) * (1 - ease(LEAVE(5), LEAVE(11) + .8, v))) * m);
          o.g.visible = !(n > .98 && m < .02 && v < T.select) && !(travel > .5 && m < .02); o.b.userData.u.uAl.value = (1 - m) * n * ease(T.select + .9, T.select + 3.2, v) * (1 - qa); o.b.visible = o.b.userData.u.uAl.value > .01; o.b.userData.u.uMoved.value.set((1 - spread) * 1.6 * Math.sign(Math.sin(a) || 1), -(1 - spread) * .7, 0);
        });
        const T1 = O.reduce((a, o, i) => (w(i) > w(a) ? i : a), 0), heroIsland = O[T1];
        // ---------- wheel of time ----------
        const open = ease(T.yearly + .05, T.yearly + 1.35, v), gather = ease(T.months + .55, T.months + 1.9, v), ko = open * (1 - gather); wheel.g.visible = ko > .003; wheel.g.userData.R = HR; wheel.sizeK = lerp(.12, 1, 1 - Math.pow(1 - open, 2.2)) * lerp(1, .7, gather); wheel.g.position.set(Hx, Hy, Hz); wheel.g.scale.setScalar(HR * wheel.sizeK); wheel.g.rotation.set(-.05, .06 * s.wave(1), 0); wheel.u.uO.value = Math.min(1, open * 1.05) * (1 - gather); wheel.u.uSeasonNow.value = Math.min(3, Math.max(0, fq - .5)); wheel.u.turnU.value = -Math.min(3, Math.max(0, keys(fq, [[-.6, -.6], [.6, 0], [1.2, 1], [1.7, 1], [2.2, 2], [2.7, 2], [3.2, 3]]))) * 1.5708; wheel.u.uY.value = .10 * (v - T.yearly) - .3;
        placeCoins(N, S = { v, J, wheel, turn: .16 * (v - T.months - 1) + wheelTurn, s, bill: H[billPlan], swapK, litMonth: litK > .02 ? litMonth : null, island: heroIsland.p }); wheel.month.instanceMatrix.needsUpdate = true; wheel.month.visible = v > T.yearly && v < T.months + 3.2; N.m.visible = v > T.months && v < 37.2;
        const ia = ease(T.months + 1.2, T.months + 2.4, v) * (1 - ease(LEAVE(6), LEAVE(11) + .5, v)); trails.forEach((m) => { m.visible = ia > .01; m.material.uniforms.uA.value = ia; const k = m.userData.k; m.scale.set(J.orbit[0] * k, Math.hypot(J.orbit[1], 1.5) * k, 1); m.position.set(0, .1 - .28, -.34); m.rotation.x = -Math.atan(1.5 / J.orbit[1]); });
        // ---------- jars ----------
        jars.forEach((g, k) => { jarSpot(k, v, g.position); g.position.add(pt.set(0, heroIsland.p.y, 0)); g.visible = v > T.compare && v < T.select + 1.75; g.userData.u.uMarks.value = ease(T.compare + 1, T.compare + 2, v); }); guides.forEach((g) => { g.visible = v > LEAVE(9) && v < T.select + .6; g.userData.u.uK.value = ease(LEAVE(9), LEAVE(11) + 1, v) * (1 - ease(T.select, T.select + .5, v)); });
        // ---------- globe ----------
        globe.g.visible = shY > .002; globe.g.position.set(0, gy, gz); globe.u.uY.value = shY; globe.u.uRoom.value = travel; const te = s.live ? (s.clock - tappedAt) / 1.1 : (v - T.open) / 1.1; globe.u.touchU.value = te > 0 && te < 1 ? te : 0; globe.zu.uA.value = shY; innerClouds.userData.u.uAl.value = ease(T.save + .5, T.save + 1.6, v) * (1 - ease(35.8, 36.5, v)); innerClouds.visible = innerClouds.userData.u.uAl.value > .01;
        ray.visible = litUp * (1 - travel) > .01; ray.userData.k = 0; ray.material.uniforms.uA.value = litUp * (1 - ease(T.save + .2, 30, v)) * (.92 + .08 * s.wave(4)); ray.position.set(heroIsland.p.x, heroIsland.p.y + .75, heroIsland.p.z - 2.9);
        // ---------- camera and light ----------
        const bv = ease(T.save + .5, 31, v) * (1 - qa), freeRect = {}; for (const k in areaA) freeRect[k] = lerp(areaA[k], lerp(areaC[k], areaB[k], ease(T.open, T.open + 1.1, v)), bv); const K = frameView(camera, v, J, freeRect, s, calm); room.g.visible = camera.position.z > WALL_Z + .3; front.visible = camera.position.z < 26;
        const kv = ease(T.save + .9, 31, v) * (1 - ease(T.close + .3, 36.8, v)), so = lerp(lerp(lerp(10.5, 6.2, n), 12.5, kv), J === KINDS.upright ? 8 : 10.5, 1 - Math.max(n, kv)); sunLight.target.position.set(0, kv * 1.0, gz); pt.set(-.52, .72, .56).lerp(pt2.set(.44, .47, -.86), kv).normalize(); sunLight.position.copy(sunLight.target.position).addScaledVector(pt, 32); sunLight.shadow.normalBias = .025 + .035 * kv; sunLight.intensity = lerp(4.0, 1.9, litUp * (1 - kv)) + kv * 3.4; const c = sunLight.shadow.camera; if (Math.abs(c.right - so) > .01) { Object.assign(c, { left: -so, right: so, top: so, bottom: -so, near: 4, far: 62 }); c.updateProjectionMatrix(); }
        fillLight.position.set(4 * (1 - kv) - 5 * kv, 3, gz + 10); fillLight.target.position.set(0, 0, gz); fillLight.intensity = lerp(.6, 1.15, kv); homeLight.position.set(heroIsland.p.x + .25, heroIsland.p.y + .55, heroIsland.p.z + 1.25); homeLight.intensity = 7 * litUp * (1 - qa);
        const ha = Math.tan(camera.fov * Math.PI / 360); OU.uSun.value.set(-ha * camera.aspect * .82, J === KINDS.upright ? .3 : .19, -1).normalize().applyAxisAngle(pt.set(0, 1, 0), camera.rotation.y * 0); G.uSunD.value.copy(OU.uSun.value); OU.uQk.value = 1 - .55 * deep; scene.environmentIntensity = lerp(.46, .34, deep * (1 - kv));
        // ---------- interface ----------
        camera.updateMatrixWorld(); if (litMonth !== null && (v > LEAVE(0) || v < T.months + 1.8)) litMonth = null; litK += ((litMonth !== null ? 1 : 0) - litK) * tz(10); let monthLabel = null; if (litMonth !== null) { ny = litMonth; } if (litK > .02 && ny !== null) monthLabel = { ...toScreen(N.place[ny].p, .62), i: ny, k: litK };
        showTags += ((billPlan === t2 ? 1 : 0) - showTags) * tz(8); if (!s.live) showTags = 1; const coinCount = litMonth !== null ? litMonth + 1 : Math.min(12, Math.max(0, Math.floor((v - T.months - .9) / .085 / 1.6 + 1))), jY = [0, 1].map((k) => toScreen(jars[k].position, JAR_H + .16));
        ui.update({ v, chosen: t2, showTags, coinCount, point: { a: jY[0], b: jY[1], f: toScreen(pt.copy(APEX), .62), month: monthLabel }, live: s.live && B.manual, waiting: B.waiting });
        ui.wheel(s.live && v > T.months + 1.8 && v < LEAVE(0), litMonth);
        if (s.live) { const q = s.ray ? hitTest(s.ray) : null; hovered = typeof q === 'string' && q[0] === 'o' ? +q[1] : -1; canvas.style.cursor = q !== null ? 'pointer' : v > T.months + 1.8 && v < T.compare + 1 ? 'grab' : 'default'; } else hovered = -1;
        S.d = K.d; S.f = K.p;
      },
      focus: () => S.f,
      drawMirror: (r, cam) => room.mirror(r, cam),
      press(b) {
        const q = hitTest(b.ray); if (q === null) { if (B.waiting === 'months') { B.resume('months'); return true; } return false; }
        if (q === 'globe') { tappedAt = lastClock; if (B.v < T.open + .2) B.resume('open'); else B.touch(); return true; }
        if (typeof q === 'number') { B.touch(); litMonth = litMonth === q ? null : q; return true; }
        const i = +q[1]; if (B.v > PANEL_BACK) { choose(i); B.inNextLoop('yearly'); return true; } if (B.waiting === 'yearly' || B.v < T.yearly) { choose(i); B.resume('yearly'); return true; } if (B.waiting === 'months' && i === chosen) { B.resume('months'); return true; } choose(i); return true;
      },
    };
  },
});
