// Roll back time like a rug: one camera, one window, two eras
import { runScene, THREE } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { TOTAL } from './script.js';
import { ROOM, CAMERA, WINDOW, PLACE, GROUP } from './size.js';
import { buildRoll, buildCoil, EU } from './roll.js';
import { roomMat, depthMat, U } from './material.js';
import { shells } from './room.js';
import { furnishings } from './furniture.js';
import { buildGarden } from './garden.js';
import { buildNoise } from './noise.js';
import { buildState } from './state.js';
import { buildPanel } from './panel.js';
import { connectDragging } from './dragging.js';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, C = (h) => new THREE.Color(h);
const SUN = { day: new THREE.Vector3(-.36, .47, -1), evening: new THREE.Vector3(-.62, .30, -1) }, RAY = [C(0xffdcae), C(0xff8a42)], SKY = [C(0xf2f1ea), C(0x8e93c0)];
// left and right edge of a group on the floor, and its depth: an object stands up while the roll passes this range
const INTERVAL = [
  [GROUP.carpet, -1.9, 2.1, 1.5], [GROUP.sofaRight, .75, 2.15, .3], [GROUP.sofaMiddle, -.7, .7, .3], [GROUP.sofaLeft, -2.15, -.75, .3], [GROUP.table, PLACE.table.x - .66, PLACE.table.x + .66, 1.55],
  [GROUP.lampRight, 2.7, 3.35, .1], [GROUP.lampLeft, -3.0, -2.32, .4], [GROUP.tree, 1.75, 3.2, -.6], [GROUP.pouf, .9, 1.82, 2.4], [GROUP.chandelier, -.86, .86, .3, 2.98],
];

await runScene({
  total: TOTAL, cover: 13.6, background: 0x1b1714, exposure: 1, shadow: true, warmup: [6.5, 13.6, 26, 31],
  cam: { halfw: 3, dist: 10, mintg: .42, near: .1, far: 40, parallax: false },   // the camera never moves, so the comparison is exact
  bloom: [.16, .5, 1.25], dof: false, color: { vignette: .26, contrast: .12, saturation: 1.02, grain: .014, aberration: 0 },
  environment: { sky: 0x2a2622, power: .32, soft: .04, cards: [[8, 5, 0xe9f2dc, 5, 0, 2, -9], [6, 6, 0xffc88a, 1.6, 9, 3, 3], [6, 6, 0xb9c4d6, 1.2, -9, 3, 3], [12, 8, 0xd8b48a, .7, 0, 9, 2]] },

  async build({ scene, Q, lang, renderer }) {
    buildNoise(); const roll = buildRoll(), H = buildState(), P = buildPanel({ lang, H, roll });
    const mat = roomMat(), shadowMat = depthMat(), room = new THREE.Mesh(shells(), mat), furniture = new THREE.Mesh(furnishings(Q), mat), coil = buildCoil();
    furniture.castShadow = true; furniture.customDepthMaterial = shadowMat; for (const o of [room, furniture]) { o.receiveShadow = true; o.frustumCulled = false; } furniture.renderOrder = -2; scene.add(coil, furniture, room, buildGarden());
    const qu = new THREE.DirectionalLight(0xffffff, 1); qu.castShadow = true; qu.shadow.mapSize.setScalar(Math.min(2048, Q.shadow)); qu.shadow.bias = -.0022; qu.shadow.normalBias = .035; qu.shadow.radius = 2.2; qu.target.position.set(.3, 0, .9);
    Object.assign(qu.shadow.camera, { left: -4.6, right: 4.6, top: 3.6, bottom: -3.2, near: 1, far: 18 }); scene.add(qu, qu.target);

    let J = { x: 0, y: 0, w: 1, h: 1 }, kw = 1, kh = 1, Tq = .42, unit = .6, upright = false; const g = U.uG.value, object = {}, dW = WINDOW.x / (CAMERA.z - ROOM.ZB);
    const q = (px, py) => [(px - J.x - J.w / 2) / (J.h / 2), -(py - J.y - J.h / 2) / (J.h / 2)], toPixels = (x, y) => [J.x + J.w / 2 + x * J.h / 2, J.y + J.h / 2 - y * J.h / 2];
    const point = (x, y, z) => { const d = CAMERA.z - z; return [x / d / Tq, (y - CAMERA.y) / d / Tq + CAMERA.horizon]; };
    P.drag = (dx, dy) => H.portholeDrag(H.U.cx + dx, H.U.cy + dy, ...border()); const border = () => [Math.max(.1, roll.A - unit * .55), Math.max(.1, 1 - unit * .5)];
    P.dragPx = (dx, dy) => H.portholeDrag(dx / (J.h / 2) * 1.35, -dy / (J.h / 2) * 1.35, ...border());
    connectDragging({ canvas: renderer.domElement, handle: P.handle, H, roll, P, q, unit: border });
    const quantity = { lamp: 0, items: 0 };
    window.__page = () => ({ v: H.v, manual: H.manual, waiting: H.nextStep(), phase: H.phase(), p: H.E.p, pU: H.U.p, share: roll.share(H.E.p), k: H.E.k, porthole: { x: EU.uPorthole.value.x, y: EU.uPorthole.value.y, r: EU.uPorthole.value.z, px: toPixels(EU.uPorthole.value.x, EU.uPorthole.value.y) }, evening: H.E.o, object: { ...object }, quantity: { ...quantity }, place: J, rollPx: [-.8, 0, .8].map((y) => toPixels(roll.x(H.E.p, y), y)), lampPx: [PLACE.lampLeft, PLACE.lampRight].map((c) => [-.36, .36].map((d) => toPixels(...point(c.x + d, .8, c.z))[0])), windowPx: [toPixels(...point(-WINDOW.x, WINDOW.y1, ROOM.ZB)), toPixels(...point(WINDOW.x, WINDOW.y0, ROOM.ZB))] });

    return {
      resize({ w }) {
        kw = innerWidth; kh = innerHeight; J = P.place(); const d = w / kw; upright = J.w < J.h * 1.05; roll.A = J.w / J.h; roll.m = Math.min(1, roll.A * .78); Tq = Math.max(.42, (upright ? .545 : .60) / roll.A);
        EU.uQ.value.set(2 / (J.h * d), 2 / (J.h * d), -(J.x + J.w / 2) * 2 / J.h, -((kh - J.y - J.h / 2) * 2) / J.h); EU.uM.value = roll.m; coil.uPixel.set(1 / (kw * d), 1 / (kh * d), 0, 0);
        unit = Math.min(dW / Tq * 1.22, roll.A * .74, .72); EU.uPorthole.value.w = unit; document.documentElement.classList.toggle('upright', upright);
      },
      update(s) {
        const E = H.update(s), cam = s.camera, ox = (J.x + J.w / 2) / kw, moon = (J.y + J.h / 2 - CAMERA.horizon * J.h / 2) / kh;
        cam.position.set(0, CAMERA.y, CAMERA.z); cam.quaternion.identity(); const zoom = Math.tan(cam.fov * Math.PI / 360) / (Tq * kh / J.h);
        const vw = cam.view; if (cam.zoom !== zoom || !vw?.enabled || Math.abs(vw.offsetX - (.5 - ox) * kw) > .01 || Math.abs(vw.offsetY - (.5 - moon) * kh) > .01) { cam.zoom = zoom; cam.setViewOffset(kw, kh, (.5 - ox) * kw, (.5 - moon) * kh, kw, kh); }

        EU.uWind.value = s.wave(3) * 1.6 + s.wave(5, 1) * .7; EU.uEvening.value = E.o; roll.update(E.p, CALM ? 0 : (s.wave(6) * .35 + s.wave(11, 2) * .2) * (E.p > 0 && E.p < 1 ? 1 : 0));
        // objects stand up where the roll has passed: this depends on the state of the roll only
        for (const [i, x0, x1, z, y = 0] of INTERVAL) {
          const [a, qy] = point(x0, y, z), [b] = point(x1, y, z), yy = Math.max(-1.1, qy), f = roll.x(E.p, yy) + roll.radius(E.p, yy) * .9, u = Math.min(1, Math.max(0, (Math.min(b, roll.A) + .03 - f) / Math.max(.12, (b - a) * .62)));
          const t = u - 1, o = CALM ? .0 : 1.15; g[i] = i ? (u <= 0 ? 0 : 1 + (o + 1) * t * t * t + o * t * t) : 1; for (const n in GROUP) if (GROUP[n] === i) object[n] = +g[i].toFixed(3);
        }
        const yo = (i) => ease(.55, 1, g[i]), L = lerp(.92, 1.5, E.o); U.uLamp.value.set(yo(6) * L, yo(5) * L, yo(9) * L, lerp(.92, 1.35, E.o)); quantity.lamp = [5, 6, 9].filter((i) => g[i] > .5).length; quantity.items = [1, 4, 7, 8].filter((i) => g[i] > .5).length;
        const d = U.uSun.value.copy(SUN.day).lerp(SUN.evening, E.o); qu.position.copy(qu.target.position).addScaledVector(d, 9); qu.color.copy(RAY[0]).lerp(RAY[1], E.o); qu.intensity = lerp(9.5, 6, E.o); U.uSky.value.copy(SKY[0]).lerp(SKY[1], E.o).multiplyScalar(lerp(1, .42, E.o));

        // the porthole opens over the window: the window is in exactly the same place in both eras
        const [, dy] = point(0, (WINDOW.y0 + WINDOW.y1) / 2, ROOM.ZB), T = EU.uPorthole.value; T.x = E.cx; T.y = dy - unit * .12 + E.cy; T.z = unit * E.k; coil.uK.value = E.k;
        P.update(E, quantity); const yq = upright ? -.1 : -.18, f = roll.x(E.p, yq) + roll.handlePlace(E.p, yq), [px, py] = toPixels(Math.min(Math.max(f, -roll.A + 34 / (J.h / 2)), roll.A - 34 / (J.h / 2)), yq); P.putHandle(px, py, E.k < .02 && !E.pressed);
      },
    };
  },
});
