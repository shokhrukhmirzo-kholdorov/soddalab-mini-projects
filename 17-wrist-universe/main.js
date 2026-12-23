// A Universe on Your Wrist: a wristwatch assembled from planets. Scene = story time (v) + the choice of the visitor
import * as THREE from 'three';
import { runScene, attachPanel } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { PART, KEY, DEMO, PHASE, READY, M, total, find, link, fromLink } from './data.js';
import { TOTAL, MEX, PULL, ISH, END, GATE, CHOOSING, moment, phase } from './script.js';
import { buildInterface } from './interface.js';
import { Choice } from './choice.js';
import { buildCasing } from './casing.js';
import { buildMechanism } from './movement.js';
import { buildBackground, buildStar, buildDust, buildGalaxy, buildSun, moonGlow, buildPlanet } from './sky.js';
import { buildDial, planetCrossSection, SR } from './dial.js';
import { buildStrap, strapU } from './strap.js';
import { buildStream } from './molten-stream.js';
import { metalMat } from './materials.js';
import { Dragging } from './dragging.js';

const V3 = THREE.Vector3, SOFT = matchMedia('(prefers-reduced-motion: reduce)').matches, QS = new V3(-1.62, 2.02, .35);
const B = buildControls({ total: TOTAL, gate: GATE }), T = new Choice(B);
let waitOpen = false, U = null, tabManual = null, savedOne = false, duplicateT = -9, clockH = 0, priceK = null, H = null;

const gateOf = (n) => { const d = GATE.find((x) => x.name === n); return d; };
function select(k, id) {
  B.touch(); T.select(k, id); const d = gateOf(k), x = find(k, id);
  if (B.goal < d.t - .05) B.goTo(k === 'strap' ? d.t : d.t + .02); else if (k !== 'strap') B.proceed(k);
  if (B.v > 28) tabManual = k;
  if (savedOne) history.replaceState(null, '', link(T.show()));
  U.say(`${PART[k].name}: ${x.name}. ${M.total}: ${total(T.show())}`);
}
async function duplicate() {
  B.touch(); const t = T.show(); for (const k of KEY) T.select(k, t[k]);
  savedOne = true; history.replaceState(null, '', link(t)); const ok = await U.duplicate(t); if (ok) duplicateT = clockH; U.say(ok ? M.copied : M.byHand);
}
const work = {
  select,
  tab(k) { B.touch(); if (B.v > 28) { tabManual = k; return; } const d = gateOf(k); B.goTo(d.t); },
  drag(q) { const R = B.v > 15 ? PULL : MEX; B.goTo(R[0] + (R[1] - R[0]) * q + (q > .995 ? .02 : 0)); },
  startOver() { savedOne = false; tabManual = null; B.calm = 25; history.replaceState(null, '', location.pathname + location.search); T.clean(); B.goTo(END + .02); },
  duplicate,
  primary() {
    if (H?.ready) { duplicate(); return; }
    if (B.v > END + 2.4) { B.touch(); waitOpen = true; return; }   // end of the loop: the case opens at the start of the next one
    const i = phase(B.v), d = GATE[i];
    if (d.name === 'casing' || d.name === 'dial') { if (B.v <= d.t + .05) { select(d.name, T.match(d.name)); return; } }
    else if (B.v < (d.until ?? d.t) + .015) { if (B.v < d.t - .05) B.goTo((d.until ?? d.t) + .02); else B.proceed(d.name); return; }
    B.goTo(GATE[i + 1].t);
  },
};
function openLink() {
  const t = fromLink(); if (!t) return false;
  for (const k of KEY) T.select(k, t[k]); savedOne = true; B.begin(32); B.calm = Infinity; return true;
}

U = buildInterface(work);
U.update({ phase: 0, ready: false, choice: { casing: 'steel', dial: null, strap: null }, price: total({}), tab: 'casing', slider: null, dragQ: 0 });   // the height of the panel must be known before the scene is built
attachPanel({ center: () => U.place(), frame() {} });

const environment = (s, card) => {
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0b1226, side: THREE.BackSide })));
  card(5, 9, 0xfff1dc, 9, -9, 7, 9); card(1.2, 14, 0xffffff, 13, 7.5, 3, 11); card(16, 3, 0xffe0b4, 5, 0, 14, 3); card(3, 12, 0x86a8ff, 5, 13, 2, -3); card(14, 2.2, 0xffa550, 4, 2, -9, 9);
  card(7, 7, 0x2f8f76, 1.6, -13, -5, -3); card(10, 10, 0x40507a, 1.1, 4, 5, 16); card(20, 20, 0x0c1020, 1, 0, -14, 0); card(2, 10, 0xffd9a0, 6, -13, 0, 3);
};

await runScene({
  total: TOTAL, cover: 30.4, background: 0x04060f, environment, exposure: 1.08,
  cam: { halfw: 1.95, dist: 10, mintg: .24, near: .3, far: 90, parallax: [.22, .14] },
  bloom: [.24, .5, 2.2], dof: { power: .4, max: .006 }, color: { vignette: .26, contrast: .18, saturation: 1.06, grain: .014, aberration: .006 },
  warmup: [1, 4.6, 6.5, 12, 17.6, 24, 27, 30.4],

  async build({ scene, camera, renderer, Q }) {
    scene.environmentIntensity = .95;
    const day = new THREE.DirectionalLight(0xfff0da, 2.5); day.position.set(2.5, 8.5, 6.5); day.castShadow = true; day.shadow.mapSize.setScalar(Q.shadow); day.shadow.bias = -.0004; day.shadow.normalBias = .012; day.shadow.radius = 2.5;
    Object.assign(day.shadow.camera, { left: -3, right: 3, top: 3.2, bottom: -3.2, near: 2, far: 22 }); const back = new THREE.DirectionalLight(0xb4c8ff, 1.1); back.position.set(6, 3, -7); scene.add(day, back);
    const fire = new THREE.PointLight(0xffbe82, 0, 16, 1.5); scene.add(fire);

    const background = buildBackground(renderer, Q), star = buildStar(Q.amount(1500)), dust = buildDust(Q.amount(1500)); scene.add(background, star, dust);
    const W = new THREE.Group(); scene.add(W);
    const K = buildCasing(), mex = buildMechanism(Q), galaxy = buildGalaxy(Q.amount(15000)), dial = buildDial(), stream = buildStream(Q); W.add(K.group, mex.group, galaxy.group, stream.group, dial.group); galaxy.group.position.z = -.16;
    const strapSet = buildStrap(dial.hand); W.add(strapSet.group);
    const sun = buildSun(.34); scene.add(sun.group);
    const S = planetCrossSection(); scene.add(S.ball, ...S.slices.map((k) => k.G));
    const moon = buildPlanet('moon', .135, Q), moonG = new THREE.Group(), moonPath = new THREE.Mesh(new THREE.TorusGeometry(1, .0042, 6, 200), metalMat(0xffc46a, .25, 2, { emissive: 0x8a4c10, emissiveIntensity: .9 })); moonG.add(moonPath, moon); W.add(moonG); moonG.rotation.set(-.30, .16, .5); moonG.position.z = .66;
    const moonRayOf = new THREE.PointLight(0xe8eeff, 0, 2.2, 1.8); scene.add(moonRayOf);   // always in the scene: a change in the number of lights would recompile every shader
    // a cue for the place to press
    const cue = new THREE.Mesh(new THREE.RingGeometry(.945, 1, 96), new THREE.MeshBasicMaterial({ color: 0xffe2ae, transparent: true, depthTest: false, depthWrite: false })); cue.renderOrder = 20; scene.add(cue);

    const env = (o, k) => o.traverse((x) => { for (const m of [x.material].flat()) if (m?.isMeshStandardMaterial) { m.envMap = scene.environment; m.envMapIntensity = k; } });
    env(mex.group, .9); env(strapSet.group, .75); env(S.ball, .4); S.slices.forEach((k) => env(k.G, .5)); env(dial.group, .36); dial.hand.envMapIntensity = 1.35; K.pane.material.envMap = scene.environment; for (const x of mex.planet) env(x, .35);
    let narrow = false; const qp = new THREE.Quaternion(), qu = new THREE.Quaternion(), e = new THREE.Euler(), a = new V3(), b = new V3(), target = new V3(), fk = new V3(), clockTime = { time: 0, r: 0 };
    const Hq = new Dragging({ canvas: renderer.domElement, B, MEX, PULL, camera });
    let first = true; addEventListener('hashchange', () => { if (!openLink() && !location.hash) savedOne = false; });

    const update = (s) => {
      if (s.live && first) { first = false; openLink(); }
      const v = B.update(s); if (waitOpen && v < 1.7) { waitOpen = false; B.proceed('opening'); }
      const dt = B.dt, L = moment(v, narrow, SOFT); clockH = s.clock; T.update(v, dt); if (v < 27) tabManual = null;
      // ---------- pose of the watch and camera ----------
      const float = SOFT ? 0 : 1; e.set(L.rx + s.wave(2) * .018 * float, L.ry + s.wave(1, .7) * .030 * float, L.rz); qp.setFromEuler(e);
      if (Hq) { Hq.update(v, dt); e.set(Hq.x, Hq.y, 0); qu.setFromEuler(e); } W.quaternion.copy(qu).multiply(qp); W.position.set(L.x, L.y + s.wave(3, 1) * .018 * float, 0); W.updateMatrixWorld();
      camera.position.set(L.cx, L.cy, L.cz); camera.lookAt(L.cx, L.cy, 0); background.position.x = -(Hq?.yx ?? 0) * 1.5 + s.wave(1) * .5; background.position.y = s.wave(1, 2) * .3; star.position.x = background.position.x * 1.25; star.u.uPx.value = dust.u.uPx.value = s.px; star.u.uT.value = s.clock; dust.u.uT.value = 30 * Math.sin(Math.PI * 2 * s.f) * .25 + s.clock * 0; dust.rotation.set(.30, 0, .34); dust.u.uK.value = .8 + .5 * ease(28, 30, v) * (1 - ease(35, 37, v));

      // ---------- galaxy -> solar system ----------
      const exit = ease(3.7, 5.3, v), p = ease(0, 1, (v - MEX[0]) / (MEX[1] - MEX[0])) * .35 + Math.min(1, Math.max(0, (v - MEX[0]) / (MEX[1] - MEX[0]))) * .65, gq = Math.max(1 - ease(3.6, 4.9, v), ease(35.3, 36.9, v));
      galaxy.put(gq, v < 20 ? ease(3.4, 5.0, v) : 0, Math.PI * 2 * 3 * s.f, s.px, s.clock);
      const vq = trackTime(v, dt, s), view = v > 3.5 && v < 35.1; mex.group.visible = view;
      const detail = mex.update({ exit, p, lay: s.clock * .45 + p * 7, amount: -(vq.amount * Math.PI / 30) - p * 5, clock: s.clock, narrow });
      const ko = ease(1.75, 3.5, v) * .75 + ease(3.6, 5.3, v) * 2.45, tu = ease(7.9, 9.5, v); K.high.position.z = ko * (1 - tu); K.high.rotation.z = -(ease(1.7, 3.6, v) * 2.4 + ease(3.6, 5.3, v) * .6) + ease(7.9, 9.5, v) * 3;
      K.pane.visible = v > 20.7 && v < 35.3; K.pane.material.envMapIntensity = .15 * ease(21.2, 22, v) * (1 - ease(34.5, 35.2, v)); K.pane.material.specularIntensity = K.pane.material.envMapIntensity * 1.5; K.pane.position.z = 1.2 * (1 - ease(20.7, 21.7, v)) + 5 * ease(34.2, 35.5, v);   // the glass always rises in front of the hands

      // sun: at the tip of the axle, then to the corner, then away
      const qk = ease(3.5, 5.0, v) * (1 - ease(14.3, 15.6, v)); sun.group.visible = qk > .002; W.localToWorld(a.set(0, 0, detail + .02)); W.localToWorld(b.copy(QS)); sun.group.position.copy(a).lerp(b, ease(8.3, 9.8, v)); sun.group.position.x -= 3.6 * ease(13.9, 15.6, v); sun.group.position.y += 3.2 * ease(13.9, 15.6, v); sun.group.position.z += .5 * Math.sin(Math.PI * ease(8.3, 9.8, v)); sun.group.scale.setScalar(Math.max(.001, lerp(.05, 1, ease(3.5, 5.0, v)))); sun.u.uT.value = s.clock; sun.u.uK.value = Math.min(1, qk * 1.6); sun.crown.quaternion.copy(camera.quaternion);
      fire.position.copy(sun.group.position); fire.position.z += .15; fire.intensity = lerp(7, 2.2, ease(6.5, 8.6, v)) * qk;

      // ---------- metal ----------
      T.metal(); const m = T.current.casing; stream.group.visible = v > 10 && v < 15; stream.u.uT.value = s.clock; stream.u.uPx.value = s.px; stream.u.uB.value = ease(10.05, 12.9, v) * 1.08; stream.u.uA.value = ease(12.4, 14.7, v) * 1.1 - .06; stream.u.uColor.value.set(m.color).lerp(new THREE.Color(0xffa040), m.id === 'titanium' ? .45 : .12); dial.hand.color.lerpColors(new THREE.Color(T.old.casing.hand), new THREE.Color(m.hand), T.g.casing); dial.hand.emissive.copy(dial.hand.color).multiplyScalar(.09);
      dial.hand.roughness = .34 + .22 * ease(34.3, 34.7, v) * (1 - ease(35.6, 36, v));   // keeps the flying hands from flashing

      // ---------- planet -> dial ----------
      T.stone(dial.u, S.u, ...S.slices.map((k) => k.u)); const sh = ease(13.9, 15.6, v), small = 1 - ease(17.3, 19.2, v); S.ball.visible = v > 13.9 && small > .003; if (narrow) a.set(-.52, 1.22, -.3); else a.set(-1.62, .05, -.3); S.ball.position.copy(a); S.ball.position.x += (1 - sh) * -5; S.ball.position.y += (1 - sh) * 1.6; S.ball.position.z += (1 - sh) * -7; S.ball.rotation.set(.35, s.clock * .16, .2); S.ball.scale.setScalar(Math.max(.001, small));
      const lift = 1.15 * (1 - ease(19.7, 20.9, v)), slices = (o, k, z) => { W.localToWorld(b.set(0, 0, z)); o.position.copy(a).lerp(b, k); o.position.z += .35 * Math.sin(Math.PI * k); o.quaternion.copy(W.quaternion); };
      dial.group.visible = v > 16.1 && v < 36.9; const dk = ease(16.1, 17.9, v); W.localToWorld(b.set(0, 0, -.03 + lift)); W.worldToLocal(target.copy(a).lerp(b, dk).add(fk.set(0, 0, .35 * Math.sin(Math.PI * dk)))); dial.group.position.copy(target);
      S.slices.forEach((k, i) => { const x = Math.min(1, Math.max(0, (v - 16.45 - i * .30) / (2.0 + i * .18))), q = x * x * (3 - 2 * x); k.G.visible = v > 16.2 && q < .999; if (!k.G.visible) return; slices(k.G, q, -.03 + lift - .01 * i); k.u.uSoft.value = .62 * (1 - ease(.86, 1, q)); k.G.children[1].scale.setScalar(1); });
      dial.u.uErode.value = ease(35.2, 36.8, v); const fall = 3.4 * (1 - ease(18.7, 20.1, v)) + 3.4 * ease(34.4, 35.6, v); dial.put({ markK: ease(17.9, 19.3, v) * (1 - ease(34.6, 35.4, v)), fall, sB: vq.s, dB: vq.d, nB: vq.n });

      // ---------- strap ----------
      const tp = v < 30 ? Math.min(1, Math.max(0, (v - PULL[0]) / (PULL[1] - PULL[0]))) : 1 - ease(34.2, 35.8, v), enter = v < 30 ? ease(20.9, 22.2, v) : 1 - ease(35.0, 36.8, v); T.strap(strapU, strapSet.thread); strapSet.put({ p: tp, enter, sway: s.wave(3) * .10 + (v < 30 ? (v - 21) * .03 : 0), narrow, threads: T.threads });

      // ---------- moon ----------
      const ok = ease(28.3, 30.0, v) * (1 - ease(34.3, 35.7, v)), oa = s.clock * .8 + .9, or = .80 + (1 - ok) * 4.6; moonG.visible = ok > .002; moon.position.set(Math.cos(oa) * or, Math.sin(oa) * or, 0); moon.rotation.z = s.clock * .3; moonPath.scale.set(.80, .80, 1).multiplyScalar(Math.max(.001, ok)); moonGlow.value = .10 + .10 * ok; moon.getWorldPosition(moonRayOf.position); moonRayOf.intensity = .6 * ease(29.4, 30.3, v) * (1 - ease(34.1, 34.5, v));

      // ---------- cues and interface ----------
      const n = B.waiting, r = .16 + .05 * Math.sin(s.clock * 3.4); cue.visible = !!n && n !== 'saving' && s.live;
      if (cue.visible) { const R = { opening: [0, 0, .1, 1.38], mechanism: null, casing: [...QS.toArray(), .48], dial: null, strap: null, time: [1.42, 0, -.1, .30] }[n]; if (R) { W.localToWorld(cue.position.set(R[0], R[1], R[2])); cue.scale.setScalar(R[3] * (1 + r * .5)); } else if (n === 'dial') { cue.position.copy(S.ball.position); cue.scale.setScalar(SR * 1.1 * (1 + r * .4)); } else cue.visible = false; cue.quaternion.copy(camera.quaternion); cue.material.opacity = .30 + .45 * (.5 + .5 * Math.sin(s.clock * 3.4)); }
      ui(v, s, vq);
    };

    // the real time (once the visitor starts it) or the demo time 10:09
    function trackTime(v, dt, s) {
      const shownTime = 36540 + Math.max(0, v - ISH), d = new Date(), realTime = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000, needed = s.live && B.manual && v > ISH && v < 34.4;
      clockTime.r = !s.live ? 0 : Math.min(1, Math.max(0, clockTime.r + (needed ? dt / 2.4 : -dt / 1.6))); let f = ((realTime - shownTime) % 43200 + 64800) % 43200 - 21600; const x = shownTime + f * ease(0, 1, clockTime.r); clockTime.real = clockTime.r > .5; clockTime.v = realTime;
      const flat = Math.floor(x % 60) + ease(.0, .22, (x % 1 + 1) % 1), count = clockTime.r > 0 && clockTime.r < 1 ? x % 60 : x < 36540.001 ? 0 : flat;   // the seconds hand moves in small steps
      return { s: x / 43200 * Math.PI * 2, d: x / 3600 * Math.PI * 2, n: count / 60 * Math.PI * 2, amount: x, text: clockTime.real ? realTime : shownTime };
    }
    function ui(v, s, vq) {
      const i = phase(v), t = T.show(), needed = total(t); priceK = priceK === null || !s.live ? T.price() : Math.abs(needed - priceK) < 1500 ? needed : priceK + (needed - priceK) * (1 - Math.exp(-dtH(s) * 7));
      const ready = v > 30.2 && v < 36.4, drag = v >= 4.4 && v < MEX[1] ? 'mechanism' : v >= 21.2 && v < PULL[1] ? 'strap' : null, R = drag === 'strap' ? PULL : MEX, nT = s.live ? clockH - duplicateT < 2.6 : v > 32.2 && v < 33.9, sv = ((vq.text % 86400) + 86400) % 86400, ik = (x) => String(Math.floor(x)).padStart(2, '0');
      const d = GATE[i], completed = s.live && B.manual && !ready && v > (d.until ?? d.t) + .1, qk = { 2: 'casing', 3: 'dial' }[i];
      H = { phase: i, completed, before: s.live && B.manual && !!qk && !!T.manual[qk],   // on the way back the earlier choice is kept
         name: completed && qk ? `${PART[qk].name}: ${find(qk, t[qk] ?? 'steel').name}` : '', ready, choice: t, price: Math.round(priceK / 1000) * 1000, tab: ready && tabManual ? tabManual : tabManual && v > 28 ? tabManual : i < 3 ? 'casing' : i === 3 ? 'dial' : i === 4 ? 'strap' : 'casing', slider: drag, dragQ: Math.min(1, Math.max(0, (v - R[0]) / (R[1] - R[0]))), duplicate: nT, savedOne: ready && (s.live && B.manual ? savedOne : nT),
        time: v > ISH && v < 34.6 ? `${clockTime.real ? M.real : M.demoTime}: ${ik(sv / 3600)}:${ik(sv / 60 % 60)}:${ik(sv % 60)}` : '', cue: !s.live || completed ? '' : ready ? (savedOne && B.manual ? '' : READY.cue) : PHASE[i].cue };
      U.update(H);
    }
    let latest = 0; const dtH = (s) => { const d = Math.min(.06, Math.max(0, s.clock - latest)); latest = s.clock; return d; };

    const near = (ray, point, r) => ray.distanceToPoint(point) < r;
    window.__page = () => ({ v: B.v, manual: B.manual, waiting: B.waiting, phase: H?.phase, ready: !!H?.ready, choice: H?.choice, price: H?.price, total: H && total(H.choice), turning: Hq ? [Hq.x, Hq.y] : [0, 0], real: !!clockTime.real, savedOne, program: renderer.info.programs.length, cam: camera.position.toArray(), duplicate: !!H?.duplicate,
      point: Object.fromEntries(Object.entries({ sun: sun.group.position, planet: S.ball.position, center: W.position, crownKnob: W.localToWorld(new V3(1.42, 0, -.1)) }).map(([k, p]) => { const q = p.clone().project(camera); return [k, [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]]; })) });
    return {
      update, resize({ pane }) { narrow = pane < 1.05; background.scale.setScalar(narrow ? 1.3 : 1); },
      focus: (t) => { const v = B.v, y = ease(25.6, 27, v) * (1 - ease(27.8, 29.2, v)); fk.copy(W.position); fk.z += .1; W.localToWorld(a.set(.1, -1.45, .02)); return fk.lerp(a, y); },
      press(bb) {
        const v = B.v, w = near(bb.ray, W.position, 1.6);
        if (v > END + 2.4 && w) { B.touch(); waitOpen = true; return true; }
        if (v < 1.75 && w) { B.proceed('opening'); return true; }
        if (v > 9 && v < 9.95 && near(bb.ray, sun.group.position, .6)) { select('casing', 'gold'); return true; }
        if (v > 14.8 && v < 15.65 && near(bb.ray, S.ball.position, SR * 1.05)) { select('dial', 'emerald'); return true; }
        if (v > 28 && v < 28.65 && (w || near(bb.ray, W.localToWorld(a.set(1.42, 0, -.1)), .5))) { B.proceed('time'); return true; }
        return false;
      },
    };
  },
});
