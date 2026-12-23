// The clock that holds three cities: a mechanism inside a glass globe finds the shared work hours of three cities
import { runScene, THREE } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { buildState } from './state.js';
import { TOTAL, T, GATE, growth, allowed, minute, split, moods, SHOWN_CITIES } from './timeline.js';
import { TRIO, EXTRA_CITIES, HOME, CITIES, LENGTH, clock } from './timezones.js';
import { buildWorld, light } from './world.js';
import { globeTurn, ringPose, putCamera, roomShift, envelopePlace, smallPlace } from './poses.js';
import { buildInterface } from './interface.js';
import { buildHolding } from './dragging.js';

const D2 = Math.PI * 2, HALFW = 2.9, DIST = 10, MINTG = .345, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const atNight = (d) => 1 - ease(330, 430, d) * (1 - ease(1030, 1125, d));

await runScene({
  total: TOTAL, cover: 26.6, background: 0x0a1026, exposure: 1.02, shadow: true,
  cam: { halfw: HALFW, dist: DIST, mintg: MINTG, near: .3, far: 120, parallax: calm ? false : [.3, .18] },
  environment: (stage, card) => {
    stage.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x2a2622, side: THREE.BackSide })));
    card(12, 6, 0xfff0d8, 3.6, -3, 13, 5); card(4, 13, 0xffe2b8, 5.2, -13, 3, 4); card(3, 10, 0xdfe8ff, 4.6, 13, 4, 3);
    card(26, 8, 0x9fb8e8, 1.1, 0, 5, -14);
    card(26, 20, 0x6a4a30, .7, 0, -13, 0);
    card(14, 8, 0xfff0d8, 2.2, 3, 5, 15);
    card(12, 5, 0xffe0b0, 1.2, -4, -4, 15);
    card(1.4, 9, 0xffffff, 6, 7, 3, 12);
  },
  bloom: [.26, .5, 1.5], dof: { power: .16, max: .006 }, color: { vignette: .2, contrast: .14, saturation: 1.06, grain: .012, aberration: .004 },
  warmup: [3, 8, 13, 19, 26.6, 32],
  async build({ scene, camera, renderer, Q, lang }) {
    const B = buildControls({ total: TOTAL, gate: GATE }), H = buildState(B, { lang }), D = buildWorld({ scene, renderer, Q, lang });
    const qG = new THREE.Quaternion(), poses = {}, seat = {}, ek = {}, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), top = new THREE.Vector3(0, 1, 0);
    for (const id of TRIO) poses[id] = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
    // live followers: they move smoothly between the values of the demo and of the viewer
    const K = { grown: {}, fit: {}, minutes: 900, mood: null, allMatch: 0, open: 0 };
    for (const id of SHOWN_CITIES) { K.grown[id] = 0; K.fit[id] = 1; }
    const green = new THREE.Color(.10, 1.25, .42), red = new THREE.Color(1.5, .16, .05), gilt = new THREE.Color(1.5, .85, .30), color = new THREE.Color(), dimmed = new THREE.Color();
    const I = buildInterface(H, B, lang), tg = { x: .3, y: .3 }; let upright = false, focal = 10, roomU = 0;
    const screen = (p) => {
      c.copy(p).project(camera);
      return { x: (c.x + 1) / 2 * innerWidth, y: (1 - c.y) / 2 * innerHeight, z: c.z };
    };
    const US = buildHolding({ H, B, K, I, D, camera, screen, canvas: renderer.domElement });
    window.__page = () => ({
      v: B.v, manual: B.manual, waiting: B.waiting, meetingDate: H.meetingDate, ...JSON.parse(JSON.stringify(H.s)), rows: H.row(), interval: H.tally().interval, everyoneFits: H.everyoneFits(),
      file: H.file, grown: { ...K.grown }, ringMinutes: K.minutes, dragging: US.dragging, ring: screen(a.set(0, 0, 2.28).applyQuaternion(D.globeG.quaternion)), envelope: { ...screen(D.envelope.G.position), view: D.envelope.G.visible }, program: renderer.info.programs.length,
    });
    const near = (x, y, dt, tz) => x + (y - x) * (1 - Math.exp(-dt * tz));

    return {
      resize() {
        const W = innerWidth, Hh = innerHeight, A = W / Hh, tv = Math.max(HALFW / DIST / A, MINTG), [x0, y0, x1, y1] = I.freeArea(W, Hh);
        upright = A < .8; tg.x = tv * A * (x1 - x0) / W; tg.y = tv * (y1 - y0) / Hh;
        camera.setViewOffset(W, Hh, W / 2 - (x0 + x1) / 2, Hh / 2 - (y0 + y1) / 2, W, Hh); camera.updateProjectionMatrix();
      },
      focus: () => focal,
      press: (x) => !!x.ray && x.ray.distanceToPoint(a.set(0, 0, 0)) < 2.3,
      update(s) {
        const v = B.update(s), st = H.update(v, s.live), dt = B.dt, f = s.f, wave = s.wave, phase = f * D2, rowsNow = H.row();
        // ---------- followers ----------
        for (const id of SHOWN_CITIES) {
          const ratio = B.manual ? (st.city.includes(id) ? allowed(v, id) * (1 - ease(33.7, 35.1, v)) : 0) : growth(v, id), q = rowsNow.find((x) => x.id === id), m = !q || q.fit ? 1 : 0;
          if (s.live) {
            const e = dt / (B.manual ? 2.3 : 1.2);
            K.grown[id] += Math.min(e, Math.max(-e * 1.6, ratio - K.grown[id]));
            K.fit[id] = near(K.fit[id], m, dt, 5);
          } else {
            K.grown[id] = ratio;
            K.fit[id] = m;
          }
        }
        const wanted = US.minutes ?? (B.manual ? st.minutes : minute(v)); K.minutes = s.live ? near(K.minutes, wanted, dt, US.dragging ? 30 : 7) : wanted;
        const w = moods(v), day = w[4];   // the time chosen by the viewer changes the sky too
        if (B.manual && day > 0) {
          const t = atNight(K.minutes), sh = 4 * t * (1 - t);
          w[4] = day * (1 - t);
          w[1] += day * t * (1 - sh * .8);
          w[0] += day * t * sh * .8;
        }
        if (s.live) { K.mood ??= [...w]; for (let i = 0; i < 5; i++) K.mood[i] = near(K.mood[i], w[i], dt, 4); } else K.mood = null;
        const W5 = K.mood || w; light(D, W5, scene);
        const allMatch = st.mark && rowsNow.every((q) => q.fit) ? 1 : 0; K.allMatch = s.live ? near(K.allMatch, allMatch, dt, 4) : allMatch;
        const open = st.isOpen ? 1 : 0; K.open = s.live ? near(K.open, open, dt, 5) : ease(15.4, 17, v) * (1 - ease(34, 35, v));

        // ---------- globe and mechanism ----------
        globeTurn(v, qG); D.globeG.quaternion.copy(qG); const float = .035 * wave(3); D.root.position.set(0, float, 0);
        let push = 0, twisted = 0;   // when the globe is pressed, the core flashes and the wheels give a jerk
        for (const x of s.presses) { const y = x.age; push = Math.max(push, ease(0, .12, y) * Math.exp(-y * 2.2)); twisted += 26 * y * y * Math.exp(-y * 2.6); }
        const aj = split(v), kernel = .35 + .25 * ease(15.6, 18, v) * (1 - ease(21.4, 24, v)) + .6 * ease(29.2, 30.6, v) * (1 - ease(34, 35.6, v)) + .7 * push;
        D.globe.update({ isOpen: aj, yaw: .55 + .10 * wave(1), ray: kernel, f });
        D.mechanism.update({ teeth: f * 120 + (K.minutes - 900) / 1440 * 60 + twisted, f });
        const O = H.tally().interval, o = O[0] ? [O[0][0], O.at(-1)[1] + LENGTH] : [0, 0];
        color.copy(red).lerp(green, K.allMatch); if (!st.mark) color.copy(gilt);
        D.ring.update(K.minutes, color, o, K.open);
        D.inside.intensity = 1.6 + 4.5 * kernel;
        D.inside.position.set(0, .1 + float, 1.15);
        D.kernel.position.set(0, .05, .25);
        D.kernel.scale.setScalar(2.1);
        D.kernel.userData.u.uK.value = .16 * kernel + .22 * ease(29.4, 30.8, v) * (1 - ease(34, 35.4, v));

        // ---------- cities ----------
        const nightU = .5 * W5[0] + .62 * W5[1] + .16 * W5[3];
        for (const id of SHOWN_CITIES) {
          const h = D.H[id], g = K.grown[id], q = rowsNow.find((x) => x.id === id), k = ease(0, .34, g);
          h.G.visible = g > .004;
          if (!h.G.visible) continue;
          h.u.uGrown.value = ease(.18, 1, g) * .5 + Math.max(0, (g - .18) / .82) * .5;
          h.u.uNight.value = Math.max(nightU, q ? atNight(q.minutes) : 0);
          h.u.uVq.value = Math.sin(phase) * 3;
          if (!st.isOpen && !st.mark) h.led.copy(gilt); else h.led.copy(red).lerp(green, K.fit[id]);
          h.led.multiplyScalar(.85);
          if (TRIO.includes(id)) {
            const p = ringPose(id, v, upright, poses[id]); const low = 1 - k;   // rises from inside the globe
            h.G.position.copy(p.p).addScaledVector(a.set(0, 1, 0).applyQuaternion(p.q), -.32 * low * p.s);
            h.G.quaternion.copy(p.q);
            h.G.position.y += (1 - K.fit[id]) * -.30 * ease(22.5, 25, v) * (1 - ease(28, 28.8, v));   // a city that does not fit hangs lower than the row
            h.G.scale.setScalar(Math.max(.001, p.s * (.25 + .75 * k) * Math.min(1, g * 12)));
          } else {
            seat[id] = I.slotOf(id);
            smallPlace(seat[id], v, h.G.position);
            h.G.position.y -= aj * .85;
            h.G.quaternion.identity();
            h.G.scale.setScalar(Math.max(.001, .36 * k));
          }
        }
        // arms: from the center at stage 4, from the clock ring at stage 5
        const k4 = ease(16.2, 18, v) * (1 - ease(21.2, 22.5, v)), k5 = ease(24.6, 25.6, v) * (1 - ease(27.9, 28.5, v));
        for (const id of TRIO) {
          const t = D.T[id], h = D.H[id], k3 = id === 'dubai' && v < 16 ? ease(15.6, 15.3, v) : id === 'tokyo' && v < 9.3 ? ease(9.3, 9, v) : 0, e = Math.max(k3, k4, k5) * ease(.1, .4, K.grown[id]);
          t.g.visible = e > .01;
          if (!t.g.visible) continue;
          b.set(0, -.22, 0).applyQuaternion(h.G.quaternion).multiplyScalar(h.G.scale.x).add(h.G.position);
          if (k3 > 0) a.copy(b).setLength(1.99);
          else if (k4 > 0) {
            if (id === HOME) a.set(0, 2.02 + aj, 0);
            else {
              a.copy(b).setY(b.y * .25).setLength(.42);
              a.z += .2;
            }
          } else a.copy(b).setY(0).setLength(2.17).setY(.14);
          c.copy(b).sub(a);
          const l = c.length() * e;
          c.normalize();
          t.g.position.copy(a);
          t.g.quaternion.setFromUnitVectors(top, c);
          const r = k4 > 0 || k3 > 0 ? .055 : .038;
          t.a.scale.set(r * 1.35, l * .55, r * 1.35);
          t.b.scale.set(r, l, r);
          t.y.scale.setScalar(k4 > 0 ? .9 * e : .5 * e);
          t.t.visible = k4 > 0 && !k3 && id !== HOME;
          t.t.position.y = l * .5;
          t.t.scale.setScalar(Math.max(.001, e));
          t.t.rotation.y = f * D2 * 5 * (id === 'tokyo' ? 1 : -1);
        }

        // ---------- room ----------
        const xs = roomShift(v); D.room.G.position.z = xs; D.room.G.visible = xs < 19; roomU = Math.max(0, 1 - xs / 10);
        D.lampLight.position.copy(D.room.bulb);
        D.lampLight.position.z += xs + .6;
        D.lampLight.intensity = 26 * roomU * (.94 + .06 * wave(9));
        D.room.globe.material.color.setRGB(3.2, 1.35, .35).multiplyScalar(.9 + .1 * wave(9));
        D.bulbN.userData.u.uK.value = .30 * roomU;

        // ---------- camera ----------
        const cam = putCamera(camera, v, { tg, upright, calm, wave }); camera.updateMatrixWorld(); focal = cam.d - 1.4;
        D.sky.update(W5, f, (cam.el + (upright ? .02 : .055)) * Math.max(cam.k2, W5[1]));   // in close and night views the horizon rises to the top of the globe, and Fuji stays in the picture

        // ---------- bright line ----------
        const present = TRIO.filter((id) => K.grown[id] > .5), kv = ease(24.9, 26, v) * (1 - ease(28, 28.7, v)), P = {};
        for (const id of TRIO) {
          const h = D.H[id];
          P[id] = (P[id] || new THREE.Vector3()).set(0, .05, .9).applyQuaternion(h.G.quaternion).multiplyScalar(h.G.scale.x).add(h.G.position);
          P[id].y += float;
          const n = D.point[id], y = ease(24.2, 25, v) * (1 - ease(28.2, 29, v));
          n.position.copy(P[id]);
          n.position.z += .06;
          n.scale.setScalar(.36);
          n.userData.u.uC.value.copy(color.copy(red).lerp(green, K.fit[id]));
          n.userData.u.uK.value = y * K.grown[id] * (.85 + .15 * wave(12));
          n.visible = K.grown[id] > .1;
        }
        const yk = (o3, A, Z, score, head, power) => {
          const u = o3.userData.u;
          u.uA.value.copy(A);
          u.uZ.value.copy(Z);
          u.uM.value.copy(A).add(Z).multiplyScalar(.5);
          u.uM.value.y += score;
          u.uM.value.z += score * .12;
          u.uB.value = head * 1.04;
          u.uK.value = power;
          u.uF.value = phase * 6;
          o3.visible = power > .01 && head > .001;
        };
        const A0 = P[present[0] || HOME], Z0 = P[present.at(-1) || HOME], single = K.allMatch * (present.length > 1 ? 1 : 0);
        yk(D.arc, A0, Z0, 2.9, kv, single);
        yk(D.stripe[0], A0, P[present[1]] || A0, .14, ease(.2, .8, kv), single * .8);
        yk(D.stripe[1], P[present[1]] || A0, Z0, .14, ease(.4, 1, kv), present.length > 2 ? single * .8 : 0);

        // ---------- envelope ----------
        const kk = ease(29.6, 31, v), goAway = ease(33.7, 35.2, v), kj = envelopePlace(upright), KG = D.envelope.G, head = b.set(1.08, .4 + float, 1.3);
        KG.visible = kk > .003 && goAway < .995;
        c.copy(head).lerp(kj, kk);
        c.y += Math.sin(Math.PI * kk) * .3 + .05 * wave(4) + goAway * 5;
        c.x += goAway * 2.5;
        c.z += Math.sin(Math.PI * kk) * .5;
        KG.position.copy(c);
        const removed = B.manual ? (st.saved && v > T.save - .1 ? 1 : 0) : ease(31.7, 32, v), oc = ease(31.4, 32.1, v) * (B.manual ? removed : 1) * (1 - ease(33.5, 34, v)), ch = ease(31.9, 32.8, v) * (B.manual ? removed : 1) * (1 - ease(33.3, 33.8, v));
        KG.scale.setScalar(Math.max(.001, (upright ? .82 : .98) * kk));
        KG.rotation.set(-.12 + .05 * wave(3), -.32 + .12 * wave(2) + (1 - kk) * 2.4, .12 + .04 * wave(3, 1));
        D.envelope.update({ open: oc, exit: ch, turn: phase * 3 });
        if (KG.visible) D.envelope.write(I.meetingDate(H.meetingDate), `${clock(st.minutes)}–${clock((st.minutes + LENGTH) % 1440)}`);
        for (const x of [D.trail, D.detail]) {
          const u = x.userData.u;
          u.uA.value.copy(head);
          u.uM.value.set(upright ? 2.5 : 3.0, .5, 1.6);
          u.uZ.value.copy(KG.position);
          u.uZ.value.y -= .3;
          u.uB.value = 1.05 * ease(29.6, 30.6, v);
          u.uO.value = -.05 + 1.1 * ease(33.5, 34.6, v);
          u.uK.value = 1;
          u.uF.value = phase * 6;
          x.visible = v > 29.6 && v < 34.7;
        }
        D.detail.userData.u.uP.value = s.px * 1; D.trail.userData.u.uK.value = .75;

        // ---------- labels and panel ----------
        for (const id of SHOWN_CITIES) {
          const h = D.H[id];
          ek[id] ??= {};
          const e = ek[id];
          e.k = h.G.visible ? ease(.55, .8, K.grown[id]) * (1 - ease(33.2, 33.9, v)) : 0;
          if (e.k <= 0) continue;
          const small = !TRIO.includes(id);
          a.set(0, small ? -.3 : -.24, .97).multiplyScalar(h.G.scale.x);
          if (small) a.applyQuaternion(qG);
          a.y = 0;
          h.G.getWorldPosition(b);
          a.set(0, -.3 * h.G.scale.x, 0);
          b.add(a).addScaledVector(c.set(0, 0, 1), .9 * h.G.scale.x);
          if (!small) b.y -= (upright ? .5 : .74) * ease(28.6, 29.6, v);
          const x = screen(b); e.x = x.x; e.y = x.y + 4; if (x.z > 1) e.k = 0;
        }
        const waist = TRIO.find((id) => B.waiting === id || (id === HOME && B.waiting === 'mark')); let work = null;
        if (waist) { ringPose(waist, v, upright, poses[waist]); work = { id: waist, ...screen(poses[waist].p) }; }
        I.update(v, st, { ek, work, rowsNow, live: s.live });
      },
    };
  },
});
