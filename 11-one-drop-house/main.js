// Architecture from a single drop: drop -> plan -> frame -> paper house -> stone and glass -> inside
import * as THREE from 'three';
import { runScene, LANG } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { U } from './glsl.js';
import { BOXES, PANES, LINES } from './plan.js';
import { houseMat, paneMat, Assembly } from './house-mat.js';
import { buildStripe } from './lines.js';
import { buildSheet, buildCurlSheets, buildPiece } from './paper.js';
import { buildInkDrop, TR } from './ink-drop.js';
import { buildTree } from './tree.js';
import { buildTable } from './table.js';
import { buildSky, buildWater } from './sky.js';
import { addRoom } from './room.js';
import { buildControls } from './controls.js';
import { buildVisitor } from './visitor.js';
import * as F from './film.js';

const Y1 = new THREE.Vector3(0, 1, 0);
const B = buildControls({ total: F.TOTAL, gate: F.GATE, end: F.INSIDE - .02, free: 3.9 });
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, DOF = { power: 1.7, max: .0125 }, CAM = { halfw: 10, dist: 34, mintg: .33, near: .1, far: 260, parallax: CALM ? false : [.32, .2] };
if (LANG === 'en') document.title = 'Architecture from a Single Drop';

const environment = { sky: 0x2b2018, power: .62, cards: [[14, 9, 0xffdcae, 4.2, -11, 8, -7], [10, 14, 0xffe9cc, 2.6, -13, 4, 5], [24, 9, 0xffd9ae, 1.0, 0, 13, 5], [3, 9, 0xfff2de, 6, 9, 5, 9], [12, 7, 0x9db8dc, 1.5, 10, 7, -9], [30, 30, 0x8a5f38, .55, 0, -12, 0], [2, 6, 0xffffff, 7, -5, 7, 11]] };

await runScene({
  total: F.TOTAL, cover: 26.6, background: 0x1a100a, environment, exposure: 1, cam: CAM, bloom: [.16, .55, 1.6], dof: DOF, color: { vignette: .30, contrast: .20, saturation: 1.06, grain: .012, aberration: .004 },
  shadow: 'always', warmup: [1, 5.2, 12, 17.5, 20, 26, 33],
  async build({ scene, camera, renderer, Q }) {
    const day = new THREE.DirectionalLight(0xffdfb4, 4.2); day.castShadow = true; day.shadow.mapSize.setScalar(Q.low ? 1536 : Math.max(2048, Q.shadow)); day.shadow.bias = -.0005; day.shadow.normalBias = .05; day.shadow.radius = 2.2; day.shadow.camera.near = 5; day.shadow.camera.far = 130;
    const sky = new THREE.HemisphereLight(0xdfe6f4, 0x9a6a40, .5), hall = new THREE.PointLight(0xffb565, 0, 13, 1.7), side = new THREE.PointLight(0xffb565, 0, 10, 1.7), up = new THREE.PointLight(0xffb565, 0, 10, 1.7);
    hall.position.set(-.6, 5.6, -1.2); side.position.set(-6.5, 2.9, .3); up.position.set(6.6, 6.4, -1.6); scene.add(day, day.target, sky, hall, side, up);

    // the house: solid objects, glass and lines from one list
    const Y = new Assembly(); for (const d of BOXES) Y.box(d); addRoom(Y); const trees = buildTree(Y, Q), house = Y.mesh(houseMat()); scene.add(house, trees.leaf);
    const O = new Assembly(); for (const d of PANES) O.box(d); const oMat = paneMat(), glass = O.mesh(oMat, false); glass.renderOrder = 4; scene.add(glass);
    const lines = buildStripe([...LINES, ...trees.lines]); scene.add(lines);

    const sheet = buildSheet(Q), curl = buildCurlSheets(), piece = buildPiece(), drop = buildInkDrop(), table = buildTable(), dome = buildSky(), water = buildWater(); scene.add(sheet, curl.group, piece.group, drop.mesh, drop.particle, table, dome, water.group);

    const T = buildVisitor({ B, F, U, camera, house, calm: CALM });
    const D = new THREE.Vector3(), c = new THREE.Vector3(), l = new THREE.Vector3(), fk = new THREE.Vector3(), pos = new THREE.Vector3(), mr = new THREE.Vector3(); let upright = 0, dofU = null, dofA = 1, dofK = 1;
    // strength of the background blur by stage: distances are small inside, so it goes down
    // Thin brass and ink lines slightly out of focus must not break into dots: blur below 1.3 px is switched off completely
    const patched = new WeakSet(), sharpen = (m) => {
      if (patched.has(m)) return; patched.add(m); const old = m.fragmentShader;
      m.fragmentShader = old.replace(/return min\(uA\*abs\((.+?)\), ?uMaxR\);/, 'return clamp(uA*abs($1)-1.3,0.,uMaxR);').replace('w=clamp(cs-r+1.,0.,1.);', 'w=clamp(cs-r+1.,0.,1.)*min(1.,cs*2.);'); if (m.fragmentShader !== old) m.needsUpdate = true;
    };
    const draw0 = renderer.render.bind(renderer); renderer.render = (o, k) => { const u = o.material?.uniforms; if (u?.uA && u.uFocus) { dofU = u.uA; sharpen(o.material); } if (dofU) dofU.value = dofA * dofK; draw0(o, k); };

    return {
      resize({ h, ratio }) {
        upright = 1 - ease(.62, 1.15, ratio); U.uThick.value = lerp(1, 1.45, upright); dofA = DOF.power * CAM.dist * .00625 * h; T.ui.resize();
        const p = T.ui.shift(); camera.setViewOffset(innerWidth, innerHeight, p[0], p[1], innerWidth, innerHeight);
      },
      update(s) {
        const v = B.update(s), w = F.construction(v), h = F.state(w), dr = CALM ? 0 : 1; T.update(s, v, w, h);
        U.uClock.value = s.clock; U.uPx.value = s.px; U.uFront.value = h.front; U.uBlot.value = h.blot; U.uH.value = h.H; U.uBuild.value = h.build; U.uMat.value = h.mat; U.uLeaf.value = h.leaf; U.uInside.value = h.inside; U.uDrop.value.copy(T.drop);
        U.uDoor.value = F.door(v); U.uSkyMix.value = F.skyMix(v);

        // the drop
        const tu = Math.min(1, h.fall / .52), hanging = T.place; pos.copy(hanging); if (w > 4) { pos.x = T.drop.x; pos.z = T.drop.y; pos.y = lerp(hanging.y, -3.6, tu * tu); }
        const stretch = 1 + .22 * ease(0, .4, tu) , m = drop.mesh; m.visible = tu < 1; m.position.copy(pos); m.position.y += .1 * s.wave(9); m.scale.set(1 / Math.sqrt(stretch) + .012 * s.wave(17), stretch * (1 + .012 * s.wave(17, 1)), 1 / Math.sqrt(stretch)); m.rotation.set(T.lean.y, s.clock * 0, -T.lean.x);
        const score = Math.max(0, pos.y - TR), stream = U.uShadowT.value; stream.set(pos.x - D.x / Math.max(.2, D.y) * score * .3, pos.z - D.z / Math.max(.2, D.y) * score * .3, m.visible ? .8 * (1 - ease(0, .9, tu) * .2) : 0, 1.0 + score * .16);
        drop.splash(w - 4.5, T.drop);

        sheet.twisted(h.twisted, s.wave(4) * dr); piece.update(h.k1, h.k2, s.clock * .9, upright); water.update(h.water);
        house.visible = h.build > .001; glass.visible = h.build > .3; oMat.depthWrite = h.mat < .98; trees.leaf.visible = h.leaf > .001; lines.visible = h.front > -3 && h.mat < 1;

        // light
        F.sun(v, D); U.uSun.value.copy(D); const inside = ease(29.2, 31, v) * (1 - ease(34, 35.2, v)), sa = U.uSkyMix.value, R = F.shadowHalf(v); l.set(lerp(0, -.6, inside), lerp(1.5, 2.5, inside), lerp(-1, -1.5, inside)); day.target.position.copy(l); day.position.copy(D).multiplyScalar(62).add(l);
        Object.assign(day.shadow.camera, { left: -R, right: R, top: R, bottom: -R }); day.shadow.camera.updateProjectionMatrix(); day.shadow.normalBias = R * .0018;
        day.intensity = lerp(lerp(4.4, 4.0, sa), 4.9, inside); sky.intensity = lerp(.35, .72 + .28 * inside, sa) + .1 * h.mat * (1 - sa) + .35 * inside; scene.environmentIntensity = lerp(.55, .70 + .15 * inside, Math.max(sa, h.mat * .35)); hall.intensity = 26 * h.inside * (1 - .55 * inside); side.intensity = 13 * h.inside; up.intensity = 15 * h.inside;
        const pk = 1 - .5 * ease(19, 23, v) * (1 - ease(35.2, 37, v)) - .8 * ease(14.6, 16.4, v) * (1 - ease(20.4, 22, v)); U.uGrid.value = pk;

        // camera
        const k = F.cam(v, upright, CALM), turn = T.angle(v) * Math.PI / 180; curl.update(h.curl, s.clock * .8, turn + Math.atan2(k[0], k[2]));
        const cs = Math.cos(turn), sn = Math.sin(turn), move = dr * (1 - .8 * inside);
        c.set(k[0] * cs + k[2] * sn + .30 * move * s.wave(3) * (1 - ease(4.4, 5.6, v) * (1 - ease(9.4, 11, v))), k[1] + .18 * move * s.wave(4, 1), -k[0] * sn + k[2] * cs + .2 * move * s.wave(2, 2)); l.set(k[3] * cs + k[5] * sn, k[4], -k[3] * sn + k[5] * cs);
        if (T.gaze.x || T.gaze.y) { mr.copy(l).sub(c); mr.applyAxisAngle(Y1, T.gaze.x); mr.y += T.gaze.y * mr.length(); l.copy(c).add(mr); }
        camera.position.copy(c); camera.up.set(0, 1, 0); camera.lookAt(l); if (Math.abs(camera.zoom - k[6]) > 1e-5) { camera.zoom = k[6]; camera.updateProjectionMatrix(); }
        const tf = 1 - ease(4.2, 5.4, v) * (1 - ease(36.6, 37.8, v)); fk.set(0, 3, 2).lerp(pos, tf); if (inside > 0) fk.lerp(mr.set(0, 2.6, -9), inside); dofK = lerp(1, .13, ease(28.6, 30.6, v) * (1 - ease(34.2, 35.6, v))) * (1 - .5 * ease(9, 12, v) * (1 - ease(36, 37.5, v)));
        T.draw(s, v, w, h);
      },
      focus: () => fk,
      press: (b) => T.press(b),
    };
  },
});
