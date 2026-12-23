// An auction inside time: an old camera in a giant clock, a price lever, coins and a glass dome
import { runScene, THREE } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { TIME, coin, ownBid } from './auction.js';
import { TOTAL, target, demoTarget, leverAngle } from './script.js';
import { buildControls } from './controls.js';
import { pose, demoPose, putCamera } from './poses.js';
import { primaryMat, buildRay } from './material.js';
import { buildCamera } from './camera-lot.js';
import { buildPlatform } from './platform.js';
import { buildLever, REMOTE, STRUT } from './lever.js';
import { buildHall, CLOCK } from './hall.js';
import { buildDome } from './dome.js';
import { buildMirror } from './mirror.js';
import { buildParticle } from './particles.js';
import { meshing } from './gears.js';
import { buildInterface } from './interface.js';
import { buildDragging } from './dragging.js';

const HALFW = 2.3, DIST = 10, MINTG = .345, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// speed of reaching a target (1/s)
const FAST = { e: 5, domeDown: 3, tooth: 7, priceK: 16, lock: 9, gold: 7, silver: 2.6, lift: 2.4, amber: 5, red: 5, desk: 3.4 };

await runScene({
  total: TOTAL, cover: 37, background: 0x1a0c06, exposure: 1.0, shadow: true,
  cam: { halfw: HALFW, dist: DIST, mintg: MINTG, near: .12, far: 60, parallax: calm ? false : [.22, .12] },
  environment: (stage, card) => {
    stage.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x1c0d07, side: THREE.BackSide })));
    card(9, 9, 0xffb45e, 2.4, 0, 3, -14);
    card(4.5, 12, 0xffd9a2, 5.0, -12, 5, 7); card(3, 11, 0xffc27c, 4.0, 13, 4, 4);
    card(12, 4, 0xffe6c0, 4.6, 1, 14, 5); card(24, 14, 0x5a2a14, .8, 0, -13, 2);
    for (let i = 0; i < 4; i++) card(1.5, 6, 0xffc88a, 3.4, -4.5 + i * 2.1, 6, 14);
    card(18, 6, 0xc88a50, .95, 1, -2.2, 15); card(11, 5, 0xe9e6e4, 1.5, -1, 5, 15); card(5, 2, 0xffffff, 3.2, 6, 9, 11);
  },
  bloom: [.30, .55, 1.35], dof: { power: .30, max: .0075 }, color: { vignette: .34, contrast: .18, saturation: 1.06, grain: .014, aberration: .004 },
  warmup: [1, 6.5, 18, 25, 33, 37],
  async build({ scene, camera, renderer, Q, lang }) {
    scene.fog = new THREE.FogExp2(0x2a1309, .036); scene.environmentIntensity = .62;
    const { m: mat, u: mu } = primaryMat(), B = buildControls(), I = buildInterface(B, lang), mirror = buildMirror({ scene, mat, Q });
    const D = { lot: buildCamera(mat, mirror.glass), platform: buildPlatform(mat), lever: buildLever(mat), hall: buildHall({ scene, mat, Q }), dome: buildDome(mat) };
    D.platform.lift.add(D.lot.G, D.dome.G); scene.add(D.platform.G, D.lever.G);
    const gilt = buildParticle(Q); scene.add(gilt.o);

    // ---------- light: the number stays the same, only the power changes ----------
    const L = {
      keys: new THREE.DirectionalLight(0xffe6c8, 1.9), back: new THREE.PointLight(0xffa850, 60, 14, 1.6), side: new THREE.PointLight(0xffb870, 22, 12, 1.7),
      sector: new THREE.PointLight(0xffa030, 0, 4.5, 1.8), left: new THREE.PointLight(0xff2010, 0, 9, 1.5), right: new THREE.PointLight(0xff2010, 0, 9, 1.5),
    };
    L.keys.position.set(-4.2, 7.2, 7.5); L.keys.target.position.set(0, -.4, 1.4); L.keys.castShadow = true; L.keys.shadow.mapSize.setScalar(Q.shadow); L.keys.shadow.bias = -.0005; L.keys.shadow.normalBias = .018; L.keys.shadow.radius = 3;
    Object.assign(L.keys.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 20 });
    L.back.position.set(0, 2.2, -4.4); L.side.position.set(3.4, 2.4, 3.6); L.left.position.set(-2.6, .4, -.9); L.right.position.set(2.6, .4, -.9);
    for (const k in L) { L[k].layers.enable(2); scene.add(L[k]); } scene.add(L.keys.target);
    scene.traverse((o) => { if (o.isMesh && o.layers.mask === 1 && o !== D.lot.glass) o.layers.enable(2); });

    const ray = { clock: buildRay(0xffa24a, 9.5), lower: buildRay(0xff8a3a, 7, { stretch: .55 }), star: buildRay(0xffc070, .62, { star: 1 }), sector: buildRay(0xffa030, 1.5) };
    ray.clock.position.set(CLOCK.x, CLOCK.y - .3, -4.9); ray.lower.position.set(0, -.2, -3.3); ray.star.position.set(.13 + .285, .43 + .285, .735); D.lot.G.add(ray.star);
    ray.sector.position.set(STRUT.x + .52, STRUT.y + .32, .30); D.lever.G.add(ray.sector); scene.add(ray.clock, ray.lower);

    // ---------- following values ----------
    const K = { ...demoTarget(0) }, p = {}; let oldN = null, oldA = 0, upright = false, focal = 8, lensAt = 0; const tg = { x: .3, y: .3 }, amber = new THREE.Color(1.7, .62, .07), red = new THREE.Color(1.25, .035, .012), jv = new THREE.Vector3(), redColor = new THREE.Color(0xff2a14), emberColor = new THREE.Color(0xffa030);
    const US = buildDragging({ B, K, D, camera, canvas: renderer.domElement });
    window.__page = () => ({
      v: B.v, manual: B.manual, e: B.e, remaining: B.remaining(), slider: B.slider, lock: B.lock, appearance: B.appearance, finished: B.finished, message: B.message, round: B.h.round, offers: B.h.offers.map((x) => ({ ...x })), ...B.state(),
      coins: { gold: K.gold, silver: K.silver, own: coin(ownBid(B.h, 'you')), rival: coin(ownBid(B.h, 'rival')) }, K: { ...K }, pose: { ...p }, domeY: D.dome.G.position.y,
      ball: US.ball(), lot: US.screen(jv.set(-.5, .3 + K.lift, .3)), lensAt: US.screen(jv.set(.13, .43 + K.lift, .7)), drag: US.drag,
      meshing: [...D.hall.gearTrains.map((x) => x.Z), mirror.P.Z].flatMap(meshing), program: renderer.info.programs.length,
    });

    return {
      resize() {
        const W = innerWidth, H = innerHeight, A = W / H, tv = Math.max(HALFW / DIST / A, MINTG), [x0, y0, x1, y1] = I.field(W, H);
        upright = A < .8; tg.x = tv * A * (x1 - x0) / W; tg.y = tv * (y1 - y0) / H; tg.q = H < 500;
        camera.setViewOffset(W, H, W / 2 - (x0 + x1) / 2, H / 2 - (y0 + y1) / 2, W, H); camera.updateProjectionMatrix(); oldA = -1;
      },
      drawMirror: (r) => { mirror.glass.uniforms.uK.value = 1; jv.set(.13, .43 + K.lift, .72); mirror.draw(r, jv, lensAt > .15); },
      focus: () => focal,
      update(s) {
        const v = B.update(s), dt = B.dt, wave = s.wave;
        // target -> the value shown
        const N = B.manual ? target({ ...B, e: Math.min(B.e, TIME), slider: B.unsnapped }) : demoTarget(v), P = B.manual ? pose(B.appearance, tg, K.lift, upright) : demoPose(v, tg, K.lift, upright);
        if (!s.live || oldA === -1 && !Object.keys(p).length) { Object.assign(K, N); Object.assign(p, B.manual ? P : demoPose(v, tg, K.lift, upright)); oldN = null; } else {
          const fresh = oldA !== B.swapped || !oldN;   // the mode changed: the earlier target does not count
          for (const k in N) {
            const d = fresh ? 0 : N[k] - oldN[k], q = !B.manual || ((k === 'e' || k === 'domeDown') && Math.abs(d) < .3);
            if (q) K[k] += d;
            K[k] += (N[k] - K[k]) * (1 - Math.exp(-dt * (B.manual ? FAST[k] : 3)));
          }
          for (const k in P) { if (!B.manual && !calm && !fresh && oldN.P) p[k] += P[k] - oldN.P[k]; p[k] += (P[k] - p[k]) * (1 - Math.exp(-dt * (calm ? 1.6 : B.manual ? 2.7 : 2))); }
          oldN = { ...N, P: { ...P } }; oldA = B.swapped;
        }

        // ---------- mechanism ----------
        const T = K.e * 2, tooth = T - .12 * Math.sin(Math.PI * 2 * T) + K.tooth;   // two teeth per second, in steps like a clock
        const ending = ease(33.6, 35, K.e);
        D.hall.update({ tooth, e: K.e, soft: (1 - .16 * ending) * (1 - .22 * K.red) }); mirror.update(tooth);
        D.platform.lift.position.y = K.lift;
        const g = K.domeDown; D.dome.G.position.y = -.485 + 6.2 * (1 - g); D.dome.G.visible = g > .001;
        D.lever.update({ spin: leverAngle(K), gold: K.gold, silver: K.silver, exit: K.desk });

        // ---------- light ----------
        const qk = K.red, ak = K.amber * K.lock, pulse = .85 + .15 * wave(20);
        mu.uSector.value.setRGB(...['r', 'g', 'b'].map((k) => (amber[k] * ak + red[k] * qk) * pulse));
        L.sector.color.copy(emberColor).lerp(redColor, qk / Math.max(.001, qk + ak)); L.sector.intensity = 2.2 * (ak + qk) * K.desk; L.sector.position.set(REMOTE.x + STRUT.x + .6, D.lever.G.position.y + .42, REMOTE.z + .62);
        ray.sector.userData.u.uC.value.copy(L.sector.color); ray.sector.userData.u.uK.value = .10 * (ak + qk);
        L.left.intensity = L.right.intensity = 11 * qk * (.9 + .1 * wave(16)); L.back.intensity = 20 * (1 - .15 * ending) * (.97 + .03 * wave(9)); L.side.intensity = 9;
        L.keys.intensity = 1.9 - .2 * qk;
        ray.clock.userData.u.uK.value = .10 * (.94 + .06 * wave(3)); ray.lower.userData.u.uK.value = .10;

        // ---------- camera ----------
        const float = calm ? 0 : 1; putCamera(camera, p, float * .8 * wave(2), float * .35 * wave(3, 1)); camera.updateMatrixWorld();
        lensAt = 1 - ease(2.4, 5.5, p.d); ray.star.userData.u.uK.value = lensAt * (.55 + .30 * wave(7));
        jv.set(REMOTE.x, REMOTE.y + .5, REMOTE.z + .1); const dp = camera.position.distanceTo(jv); jv.set(0, .5 + K.lift, .45); const dl = camera.position.distanceTo(jv);
        focal = lerp(lensAt > 0 ? lerp(dl, camera.position.distanceTo(jv.set(.13, .43 + K.lift, .68)), lensAt) : dl, lerp(dp, dl, .12), K.desk * (1 - lensAt));
        const o = B.h.offers.at(-1), age = o ? (B.manual ? B.e : Math.min(v, 39)) - o.t : -1; gilt.u.uE.value = K.e; gilt.u.uY.value = age < 3 ? age : -1; gilt.u.uPx.value = s.px;
        I.update();
      },
    };
  },
});
