// Racing on the graph: a speed graph turns into a road, and two laps are compared at the same distance
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { Lap, SAMPLE, CORNER } from './data.js';
import { Track, Road, place, X } from './road.js';
import { Car } from './car.js';
import { environment } from './surroundings.js';
import { FOG, SUN, mountains, sky, Mirror, iceGround, cloudLayerOf } from './scenery.js';
import { buildRing, Beam, glowSpot, Threads, Smoke, markers, veil } from './effect.js';
import { TOTAL, LOOP, cam } from './camera.js';
import { buildState } from './state.js';
import { buildDragging } from './dragging.js';
import { buildInterface } from './interface.js';

const V = THREE.Vector3, NAMES = ['A', 'B'], COLORS = { A: 0xc4040c, B: 0x0094ab }, LIGHT_COLORS = { A: 0xffb3aa, B: 0xb4f6ff };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

await runScene({
  total: TOTAL, cover: 25.5, background: 0xc9d2de, environment, exposure: 1.0,
  cam: { halfw: 3.0, dist: 10, mintg: .30, near: .3, far: 1900, parallax: calm ? false : [.5, .3] },
  bloom: [.24, .55, 1.35], dof: { power: .55, max: .006 }, color: { vignette: .20, contrast: .22, saturation: 1.10, grain: .010, aberration: .004 }, warmup: [1, 7, 12, 19, 25, 31],
  async build({ scene, camera, Q, lang }) {
    const D = { A: new Lap('A'), B: new Lap('B') }, H = buildState({ D }), U = H.U;
    scene.background = FOG; scene.fog = new THREE.FogExp2(FOG, .0052);
    const sunLight = new THREE.DirectionalLight(0xffeedb, 4.8); sunLight.castShadow = true; sunLight.shadow.mapSize.setScalar(Q.shadow);
    sunLight.shadow.bias = -.0004; sunLight.shadow.normalBias = .025; sunLight.shadow.radius = 2.5; scene.add(sunLight, sunLight.target);
    const backLight = new THREE.DirectionalLight(0xbfd6ff, .7); backLight.position.set(-6, 5, -8); scene.add(backLight, new THREE.HemisphereLight(0xdbe6f5, 0x8f98a6, .22));

    const skyMesh = sky(), mountainMesh = mountains(Q), cloud = cloudLayerOf(Q), ring = buildRing(), M = {}, T = {}, Y = {};
    NAMES.forEach((n, i) => { T[n] = new Track(D[n], i); Y[n] = new Road(T[n], COLORS[n], LIGHT_COLORS[n]); M[n] = new Car(COLORS[n], Q); scene.add(Y[n], M[n]); });
    const beam = new Beam(), low = new Beam(), threads = new Threads(), d1 = glowSpot(0xffc46a, 3.4, .55), d2 = glowSpot(0xffc46a, 3.4, .55), smoke = new Smoke(Q.low ? 34 : 70), distanceMarks = markers(), veilMesh = veil();
    const fireLight = new THREE.PointLight(0xff6a1e, 0, 5, 2), bright = new THREE.PointLight(0xffb84a, 0, 14, 1.6);
    scene.add(skyMesh, mountainMesh, cloud, ring, ring.lampK, beam, low, threads, d1, d2, smoke, distanceMarks, veilMesh, fireLight, bright);
    const mirror = new Mirror([]), ice = iceGround(mirror); scene.add(ice); mirror.hide.push(ice, skyMesh, mountainMesh, cloud, threads, smoke, distanceMarks, veilMesh, low);

    scene.traverse((o) => { if (o.material?.isMeshStandardMaterial) o.material.envMap = scene.environment; });   // each material sets its own reflection strength
    const I = buildInterface({ lang, D, visitorActions: H.visitorActions });
    let W = 1, Hh = 1, spot = { x: 0, y: 0, w: 1, h: 1 }, narrow = 1, figures = {};
    const P = new V(), P2 = new V(), c = new V(), l = new V(), a = new V(), b = new V(), q0 = new THREE.Quaternion(), UP = new V(0, 1, 0), fk = new V(), yc = new V(), yl = new V();
    const screen = (p) => { a.copy(p).project(camera); return [(a.x + 1) / 2 * W, (1 - a.y) / 2 * Hh]; };

    buildDragging({
      canvas: document.getElementById('stage'), handle: I.handle, screen, track: () => T[U.lead], spotAt: () => U.S,
      opened: () => figures.step >= 2, cursor: H.visitorActions.cursor, ended: H.visitorActions.cursorEnded,
    });
    for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => H.B.touch(), true);

    window.__page = () => ({ ...figures, manual: H.B.manual, waiting: H.B.waiting, v: H.B.v, lead: U.lead, s: U.S, camPos: camera.position.toArray(), side: camera.quaternion.toArray(), half: { A: D.A.total, B: D.B.total } });

    function update(s) {
      const v = H.update(s), e = v > LOOP ? v - TOTAL : v, S = U.S, lead = U.yk > .5 ? 'B' : 'A', ik = lead === 'A' ? 'B' : 'A';
      // ---------- data: the harder the brake is pressed, the deeper the corner ----------
      const press = ease(9.95, 12.7, e), dL = H.depth(lead, U.barH) * press; D[lead].setDepth(dL); D[ik].setDepth(H.depth(ik, SAMPLE[ik]));
      // ---------- roads: the first rises from the line, the second opens from left to right ----------
      const q1 = ease(5.0, 8.7, e), old2 = lerp(300, 1500, ease(15.5, 18.6, e)), uz = lerp(0, 1430, Math.pow(ease(.95, 4.0, e), 1.7)) * (e < 5 ? ease(0, 1, Math.abs(U.yk - .5) * 2) : 1), head1 = lerp(0, -140, ease(4.9, 6, e)), two = e > 15.4;
      T[lead].g = (x) => ease(0, 1, q1 * 1.7 - .7 * Math.min(1, Math.abs(x - 215) / 520)); T[ik].g = two ? (x) => ease(0, 78, old2 - x) : () => 0;
      Y[lead].update(`${lead}1|${q1.toFixed(4)}|${D[lead].d.toFixed(3)}`); Y[ik].update(`${ik}2|${old2.toFixed(1)}|${D[ik].d.toFixed(3)}`);
      const uL = Y[lead].u, uI = Y[ik].u; uL.uStart.value = head1; uL.uEnd.value = uz; uI.uStart.value = -140;
      uI.uEnd.value = two ? old2 : -999; Y[ik].visible = two; Y[lead].visible = uz > .01;
      const tk = ease(10.2, 11.4, e) * (1 - ease(15.25, 16.3, e)); uL.uBrake.value.set(CORNER.a, CORNER.apex + 6, tk); uI.uBrake.value.z = 0; uL.uRay.value = 1 - .34 * tk; uI.uRay.value = 1;      // in the close shot the edge of the road does not burn out
      const cursorLine = ease(5, 7, e) * (1 - ease(9, 9.8, e)) + ease(15, 16.5, e) * (1 - ease(28.6, 29.4, e)) + U.mix * .8;
      uL.uCursor.value.set(S, Math.min(1, cursorLine)); uI.uCursor.value.set(S, Math.min(1, cursorLine) * ease(18.4, 19.4, e));

      // ---------- cars: first at the same distance, at the finish at the same time ----------
      const w6 = ease(28.4, 30.3, e), fast = D.A.total <= D.B.total ? 'A' : 'B', tau = D[fast].t(S), jy = {};
      for (const n of NAMES) { let x = lerp(S, D[n].spot(tau), w6); if (n !== lead) x -= 175 * Math.pow(1 - ease(15.9, 20.6, e), 1.6); if (e < 5) { const k = n === 'B' ? U.yk : 1 - U.yk; x = lerp(-150 - (n === 'B' ? 0 : 6), Math.max(0, S), ease(0, 1, k)); } jy[n] = x; }
      const alone = e >= 5 && e < 15.9; M[ik].visible = !alone;
      for (const n of NAMES) if (M[n].visible) {
        const m = M[n], x = jy[n], near = n === lead; place(m, T[n], x); const travelled = e < 5 || !near ? x * X : S * X;
        m.setPose({ path: travelled, heat: near ? tk : 0, brake: .8 + 7 * ease(6, 30, D[n].pressure(x)) * (T[n].g(x) > .5 ? 1 : 0), lampK: e < 5 ? 1.2 + 5.5 * (near ? ease(0, .5, Math.abs(U.yk - .5)) : 0) : 6.5 });
      }

      // ---------- camera ----------
      const kS = U.mix > .01 ? U.sCam : S > 1100 ? 1100 + (S - 1100) * .3 : S, pairK = ease(16.2, 19, e); T[lead].pointAt(kS, P);
      const w5 = pairK * (1 - .55 * w6); T[ik].pointAt(kS, P2); if (e < 5) P.z = -8 * ease(0, 1, U.yk); P.lerp(P2, w5 * .5);
      if (w5 > 0 && w6 < 1) P.y = lerp(P.y, Math.min(T.A.pointAt(kS, a).y, T.B.pointAt(kS, b).y), pairK * (1 - w6));
      let [az, el, ma, ox, lookY, er] = cam(e);
      if (calm) er *= .3;                                                 // following the tilt of the car is reduced too
      const sw = ease(1020, 1170, kS) * pairK * (1 - w6); az += 46 * sw; el += 9 * sw;            // when the measured place is near the finish, the ring does not cover the cars
      if (W < 700) ox *= 1 - .45 * ease(5, 6.4, e) * (1 - ease(8.8, 10.2, e));     // on a narrow screen it looks less far ahead, so the car does not leave the left edge
      if (narrow < 1) { az += 9 * w6; ox -= 3.5 * w6; } az = az * Math.PI / 180 + s.wave(1) * .025 * (1 - er * .5);
      el = el * Math.PI / 180 + s.wave(1, 1.4) * .008;
      const mk = lerp(narrow * (1 - (W < 700 ? .06 : 0) * (1 - ease(4.4, 6, e))), 1, er * .9) * (1 + (1 - narrow) * .75 * w6);
      c.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(ma * mk); l.set(ox, lookY, 0);
      if (er > 0) { q0.identity().slerp(M[lead].quaternion, er); c.applyQuaternion(q0); l.applyQuaternion(q0); }
      // both roads stay in the frame whether their gap is large or small
      if (pairK > 0) l.y += pairK * (1 - w6) * (Math.abs(T.A.pointAt(kS, a).y - T.B.pointAt(kS, b).y) - 4.8) * .5;
      if (calm && s.live) { const k = 1 - Math.exp(-H.B.dt * 1.4); const b0 = yc.lengthSq() ? k : 1; yc.lerp(c, b0); yl.lerp(l, b0); c.copy(yc); l.copy(yl); }     // reduced motion: the camera turns slowly
      c.add(P); l.add(P); c.y = Math.max(1.05, c.y); camera.position.copy(c); camera.up.copy(UP);
      if (er > 0) camera.up.lerp(a.set(0, 1, 0).applyQuaternion(M[lead].quaternion), er * .5).normalize(); camera.lookAt(l);
      camera.updateMatrixWorld(); fk.copy(M[lead].position);
      if (er > .3) fk.lerp(a.set(1.4, .4, .8).applyQuaternion(M[lead].quaternion).add(M[lead].position), er);
      if (pairK > .5 && w6 < .5) fk.copy(P);

      // ---------- light and shadow follow the car ----------
      const mx = w6 > .3 ? P : M[lead].position, r0 = e < 5 ? 11 : lerp(7, 17, Math.max(pairK, 0)); sunLight.target.position.copy(mx);
      sunLight.position.copy(mx).addScaledVector(SUN, 40); if (e < 5) sunLight.position.y -= 5; const sc = sunLight.shadow.camera;
      if (sc.right !== r0) { Object.assign(sc, { left: -r0, right: r0, top: r0, bottom: -r0, near: 4, far: 90 }); sc.updateProjectionMatrix(); }

      // ---------- effects ----------
      const on = ease(21.9, 23.4, e) * (1 - ease(28.4, 29.2, e)), take = Math.max(on, U.mix * ease(19.6, 20.4, e) * (1 - w6)); T.A.pointAt(S, a);
      T.B.pointAt(S, b); const pA = a.clone(), pB = b.clone(), os = ease(0, .7, take) * 1.0; b.lerpVectors(pA, pB, os);
      beam.place(pA, b, camera.position, take, s.clock); const tp = pA.y < pB.y ? pA : pB; a.copy(tp); a.y -= 1.05; b.copy(tp); b.y = .02;
      low.place(b, a, camera.position, take * .34, s.clock, 1); d1.position.copy(pA).lerp(camera.position, .085);
      d2.position.copy(pB).lerp(camera.position, .085); d1.material.opacity = take * .5; d2.material.opacity = take * .6 * os;
      d1.visible = d2.visible = take > .01; bright.position.copy(pA).lerp(pB, .5); bright.position.z += 2; bright.intensity = 30 * take;
      threads.place(T.A, T.B, S, ease(18.7, 20.6, e) * (1 - ease(21.7, 22.9, e)));
      smoke.update(T[lead], S, s.clock, tk, new THREE.Color(COLORS[lead]));
      a.set(1.42, .4, 1.15).applyQuaternion(M[lead].quaternion).add(M[lead].position); fireLight.position.copy(a); fireLight.intensity = 1.1 * tk;
      const izK = ease(1.0, 1.6, e) * (1 - ease(5, 6.4, e));
      distanceMarks.update(lerp(0, -8, U.yk), uz, izK * (1 - Math.min(1, 2 * Math.min(U.yk, 1 - U.yk))));
      ice.u.uIz.value.set(lerp(0, -8, lead === 'B' ? 1 : 0), 0, uz * X, izK);
      ice.u.uIzR.value.set(...(lead === 'A' ? [1, .05, .06] : [.03, .75, .9]));
      ice.u.uGold.value.set(pA.x, 0, (pA.z + pB.z) / 2, take * .5);
      ring.visible = e > 26 || S > 700; ring.u.uK.value = lerp(.75, 1.15, w6); ring.position.z = -1.75;
      cloud.update(s.wave); skyMesh.position.copy(camera.position); mountainMesh.position.set(camera.position.x * .82, 0, camera.position.z * .5);
      ice.position.x = camera.position.x;
      const pk = Math.max(ease(34.95, LOOP - .1, v) * (1 - ease(LOOP + .1, TOTAL, v)), ease(0, 1, U.veil)); veilMesh.visible = pk > .001;
      veilMesh.u.uK.value = pk; veilMesh.u.uS.value = v; veilMesh.u.uA.value = W / Hh;

      // ---------- panel ----------
      const yo = { A: [0, 0, 0], B: [0, 0, 0], gap: [0, 0, 0], brake: [0, 0, 0], handle: [0, 0, 0], leaderLine: [0, 0, 0, 0, 0] }, isPhone = W < 700;
      const yk = Math.max(on, U.mix * ease(19.6, 20.4, e)) * (1 - w6);
      const above = (n, x, y, z) => screen(a.set(x, y, z).applyQuaternion(M[n].quaternion).add(M[n].position));
      if (yk > .01) {
        for (const n of NAMES) { const [x, y] = above(n, isPhone ? -3.1 : -3.6, .7, 0); yo[n] = [x - (isPhone ? 40 : 46), y, yk]; }
        const [x, y] = screen(b.lerpVectors(pA, pB, .5)); yo.gap = [x + (isPhone ? 88 : 124), y, ease(.5, 1, take) * (1 - w6)];
      }
      if (tk > .01) {
        const [x, y] = above(lead, 1.42, .345, .97), tx = isPhone ? spot.x + spot.w * .30 : x - 190, ty = spot.y + spot.h - (isPhone ? 40 : 60);
        yo.brake = [tx, ty, tk]; yo.leaderLine = [tx, ty - 22, x, y, tk];
      }
      const handleK = ease(6.4, 7.6, e) * (1 - ease(9, 9.8, e)) + ease(15.4, 17.2, e) * (1 - ease(28.4, 29, e));
      if (handleK > .01) {                                                   // the grip sits under the lower road
        const p0 = lead === 'A' ? pA : pB, p1 = lead === 'A' ? pB : pA, [x, y] = screen(T[ik].g(S) > .9 && p1.y < p0.y ? p1 : p0);
        yo.handle = [x, y + (isPhone ? 46 : 52), handleK];
      }
      const step = H.step();
      figures = { step, bar: U.barH, pressure: D[lead].pressure(S), speed: { A: D.A.speed(S), B: D.B.speed(S) }, spot: { ...jy }, height: { A: T.A.pointAt(S, a).y, B: T.B.pointAt(S, a).y } };
      I.update({
        s: S, lead, two: e > 15.6, selected: e >= .82, speedShown: e > 5.0, step: e < 0 ? 0 : step,
        next: e < 0 ? 'select' : H.next(), waiting: H.B.waiting, manual: H.B.manual,
        bar: U.barH, changed: Math.abs(U.barH - SAMPLE[lead]) > .5, barNow: D[lead].peakBar(), turning: tk,
        v: e, measuring: yk, held: U.held, resultK: ease(32.6, 33.3, e) * (1 - ease(35.0, 35.5, e)), tag: yo,
        opened: { [lead]: q1 <= 0 ? 0 : lerp(0, 1300, ease(4.9, 8.2, e)), [ik]: two ? old2 - 60 : 0 },
      });
    }
    return {
      update, focus: () => fk,
      resize({ w, h, Q }) { W = innerWidth; Hh = innerHeight; spot = I.resize(); camera.setViewOffset(W, Hh, W / 2 - (spot.x + spot.w / 2), Hh / 2 - (spot.y + spot.h / 2), W, Hh); narrow = W < 700 ? .86 : spot.w < W * .9 ? .9 : 1; mirror.resize(w, h, Q.mirror); },
      drawMirror: (r, cam) => mirror.draw(r, cam, scene), press: () => false,
    };
  },
});
