// The city on a headphone wire: the checkout road from the basket to the locker
import { runScene, attachPanel, LANG } from '../shared/engine.js';
import * as THREE from 'three';
import { ease, Rope } from '../shared/utils.js';
import { glow } from '../shared/props.js';
import { mat, TIME } from './materials.js';
import { buildHeadphones, buildPlug } from './headphones.js';
import { buildBasket } from './basket.js';
import { buildPath, WIRE_LENGTH } from './road.js';
import { buildCity, TREE, BASKET, BOX, STATION, CABINET, BO, SHO } from './city.js';
import { buildTrees, buildPetal } from './trees.js';
import { buildStation, buildTrain } from './station.js';
import { buildLocker, lockerPlace, buildLabels } from './lockers.js';
import { buildHouse, buildScooter } from './house.js';
import { buildGift, buildCoin } from './gift.js';
import { moveHeadphones, moveWire, moveScooter, moveGift, moveCoin, moveIz } from './motion.js';
import { State, TOTAL } from './state.js';
import { buildCamera, SLOW } from './camera.js';
import { buildMirror } from './reflection.js';
import { buildPanel, placement } from './panel.js';
import { text, LOCKER } from './data.js';

const T = text(LANG), H = new State(), K = buildCamera(), P = buildPanel(H, T);
document.title = T.title; attachPanel({ center: placement });
window.__page = () => ({ v: H.v, manual: H.manual, waiting: H.waiting, ...H.state, p: { ...H.p }, shot: H.shot.b, frameK: H.shot.k });

await runScene({
  total: TOTAL, cover: 7.7, background: 0xf4a78e, exposure: .98,
  cam: { halfw: 3, dist: 10, mintg: .262, near: .3, far: 160, parallax: SLOW ? false : [.28, .16] },
  bloom: [.22, .5, 1.5], dof: { power: .42, max: .005 }, color: { vignette: .16, contrast: .27, saturation: 1.08, grain: .012, aberration: .004 }, warmup: [0, 8, 11, 19, 24, 33],
  environment: (e, card) => {
    e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0xe6dcda, side: THREE.BackSide })));
    card(26, 12, 0xfff6f2, 2.1, 0, 14, 4); card(7, 10, 0xfff0dc, 7, -12, 6, 7); card(5, 9, 0xffc79a, 4.5, 12, 4, 3);
    card(24, 24, 0xd8cccb, .6, 0, -13, 0); card(26, 5, 0xffe0d0, 1.2, 0, 3, -15); card(16, 7, 0xfff4ee, 1.3, 0, 6, 15);
  },
  async build({ scene, Q, renderer }) {
    renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the color of the product from turning red
    // ---------- light: warm evening sun, coral rim light from behind ----------
    scene.environmentIntensity = .42; scene.fog = new THREE.FogExp2(0xfac6b4, .0105);
    const sun = new THREE.DirectionalLight(0xfff0dc, 4.1), sc = sun.shadow.camera; sun.castShadow = true; sun.shadow.mapSize.setScalar(Q.shadow); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
    const outline = new THREE.DirectionalLight(0xff9a6a, .75); outline.position.set(9, 5, -12); scene.add(outline, new THREE.HemisphereLight(0xf6f2ff, 0xc9b0b4, .42));
    const rayQ = new THREE.PointLight(0xffc27a, 0, 7, 1.7), rayB = new THREE.PointLight(0xffa860, 0, 9, 1.6), rayK = new THREE.PointLight(0xffd2a0, 0, 2.6, 1.5); scene.add(rayQ, rayB, rayK);

    // ---------- objects ----------
    const marble = mat('marble', { r: .34, take: .9 }), stone = mat('stone', { r: .52, take: .7 }), labels = buildLabels(T.station);
    buildCity(scene, marble, stone); buildTrees(scene, TREE, Q); const petal = buildPetal(scene, Q.amount(110));
    const S = buildBasket(mat('marble', { r: .32, take: 2.6 })), phones = buildHeadphones(), Y = buildPath(scene, marble, Q), B = buildStation(marble, Y.my, labels), C = buildLocker(marble, labels), U = buildHouse(stone, marble);
    const sk = buildScooter(), G = buildGift(), coin = buildCoin(), train = buildTrain(), plug = buildPlug(); S.G.position.set(...BASKET); sk.G.scale.setScalar(1.12); B.G.scale.set(BO, BO, 1); C.G.scale.setScalar(SHO); train.position.set(0, 5.54, -30);
    const wire = new Rope(mat('leather', { r: .7, zi: 12 }), .055, 90, 10), quantity = wire.geometry.attributes.position.count, r0 = new THREE.Color(0xe5662a);
    wire.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(quantity * 3).map((_, i) => [r0.r, r0.g, r0.b][i % 3]), 3));
    const blaze = glow(0xffc58a, 3.4, .42), blazeQ = glow(0xffc58a, 3.6, .6); blaze.position.set(BASKET[0], 1.15, BASKET[2]); blazeQ.position.set(BOX[0], 1, BOX[2]);
    scene.add(S.G, phones.G, B.G, C.G, U.G, sk.G, G.G, coin, train, wire, plug, blaze, blazeQ);
    const drawMirror = buildMirror(scene, [BASKET, BOX], [S.G, phones.G, G.G, coin, wire], Q);
    const izM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .95, .42), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const trail = [0, 1, 2].map((i) => { const o = new Rope(izM, .010 + i * .004, 40, 5); o.castShadow = false; scene.add(o); return o; });
    const detail = new THREE.Vector3(), place = new THREE.Vector3(), side = new THREE.Vector3(), W = new THREE.Vector3(); let skE = 0, reversed = 0;
    const lift = (k) => ease(0, 1, k) + .012 * Math.sin(ease(.7, 1, k) * Math.PI);

    window.__lockerPoint = (i) => { const [x, y] = lockerPlace(i); C.G.updateWorldMatrix(true, false); W.set(x, y, .05).applyMatrix4(C.G.matrixWorld).project(ko.camera); return [(W.x + 1) / 2 * innerWidth, (1 - W.y) / 2 * innerHeight]; };
    const ko = {};
    return {
      resize: (o) => K.resize(o), drawMirror,
      update(s) {
        ko.camera = s.camera; H.update(s); const p = H.p, h = H.state, { wave, f } = s, homeward = h.deliveryBy === 'courier'; TIME.value.set(wave(2) * 2.2, wave(2, 1.57) * 2.2); moveGift(G, p.road, homeward, H.lockerPlace); K.update(s.camera, H, wave, G.G.position);
        // the shadow map follows the place the camera looks at
        const l = K.gaze, uz = s.camera.position.distanceTo(l), R = Math.min(17, Math.max(5, uz * .82)); sun.target.position.set(l.x, l.y, l.z + uz * .1); sun.position.copy(sun.target.position).add(W.set(-9.5, 15, 12.5));
        if (Math.abs(sc.right - R) > .05) { Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 48 }); sc.updateProjectionMatrix(); }

        S.open(ease(0, .75, Math.min(1, p.road))); moveHeadphones(phones.G, Math.min(4.5, p.road), wave); phones.inNest(detail);
        // wire: from hanging loosely to the ribbon of the road
        const hanging = p.road < 1.985, snap = ease(2, 2.16, p.road); wire.visible = hanging; Y.update({ kg: p.kg, kb: p.kb, yg: p.yg, cut: hanging ? WIRE_LENGTH : WIRE_LENGTH * snap }); let tip = 1;
        if (hanging) moveWire(wire, detail, p.road, place, side);
        else { const mintRoad = p.yg > .001, k = mintRoad ? p.yg : p.kg, L = mintRoad ? Y.mintRoad : Y.courierRoad, s0 = WIRE_LENGTH / L.L, uu = Math.min(1, s0 + (1.13 - s0) * k); L.bend.getPointAt(uu, place); L.bend.getTangentAt(uu, side); tip = (1 - ease(.9, .99, uu)) * (k > .001 ? 1 : 1 - snap); }
        plug.visible = tip > .01; plug.scale.setScalar(Math.max(.01, tip)); plug.position.copy(place); plug.lookAt(W.copy(place).add(side));

        B.G.position.set(STATION[0], STATION[1] - 5.6 * (1 - lift(p.bk)), STATION[2]); B.G.visible = p.bk > 0; C.G.position.set(CABINET[0], CABINET[1] - 5.9 * (1 - lift(p.pk)), CABINET[2]); C.G.visible = p.pk > 0; C.update(p.e.map((x) => ease(0, 1, x)));
        if (p.sc !== skE) { reversed = H.manual && p.sc < skE ? 1 : 0; skE = p.sc; } moveScooter(sk, p.sc, reversed * ease(0, .1, p.sc) * ease(0, .06, 1 - p.sc));
        moveCoin(coin, p, homeward, H.lockerPlace, wave); moveIz(trail, izM, p, coin.position); U.lantern(p.fo);

        // warm light inside the box and the basket, lights of the station and the locker
        const work = .55 * ease(2.5, 3, p.road) + .45 * ease(3, 3.8, p.road) - ease(4.1, 4.5, p.road), sa = ease(.1, 1, p.road) * (1 - ease(1, 1.5, p.road)); blazeQ.material.opacity = Math.max(0, work) * .5; blaze.material.opacity = sa * .34;
        if (p.road < 1.6) { rayQ.position.set(BASKET[0], .8, BASKET[2]); rayQ.intensity = sa * 1.3; } else { rayQ.position.set(BOX[0], .75, BOX[2]); rayQ.intensity = Math.max(0, work) * 9; }
        rayB.position.set(STATION[0], 2.6, STATION[2] - 1.6); rayB.intensity = 5.5 * ease(.5, 1, p.bk); const i = p.e.indexOf(Math.max(...p.e)), [x, y] = lockerPlace(i); rayK.position.set(CABINET[0] + x * SHO, CABINET[1] + (y + .28) * SHO, CABINET[2] - .28 * SHO); rayK.intensity = .42 * p.e[i];
        train.position.x = -46 + ((f * 3 + .86) % 1) * 128; petal.update(s); P.update(s);
      },
      focus: () => H.shot.b === 'courier' || H.shot.b === 'pickup' ? 15 : K.gaze,
      press(b) {   // pressing an object in the scene itself
        const r = new THREE.Raycaster(b.ray.origin, b.ray.direction), hit = (o) => r.intersectObject(o, true).length > 0, h = H.state;
        if (h.stepNow === 0 && (hit(S.G) || hit(phones.G))) { H.mainAction(); return true; }
        if (h.stepNow === 1 && H.p.pk > .5 && hit(C.G)) { H.deliveryBy('pickup'); return true; }
        if (h.stepNow === 1 && (hit(U.G) || hit(sk.G))) { H.deliveryBy('courier'); return true; }
        if (h.stepNow === 2 && h.deliveryBy === 'pickup') {
          const o = C.G.worldToLocal(W.copy(r.ray.origin)), d = r.ray.direction, k = (.05 - o.z) / d.z, x = o.x + d.x * k, y = o.y + d.y * k, i = LOCKER.findIndex((_, j) => { const [a, c] = lockerPlace(j); return Math.abs(x - a) < .63 && Math.abs(y - c) < .5; });
          if (i >= 0) { P.shake(i, H.locker(i)); return true; }
        }
        if (h.stepNow === 3 && hit(coin)) { H.payment('payLater'); return true; }
        return false;
      },
    };
  },
});
