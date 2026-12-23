// The tree that grew from paper: marble table, a sheet with a carved pattern, a brass key, glowing roots and a tree with golden branches
import { runScene, attachPanel } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { glow } from '../shared/props.js';
import { buildControls } from './controls.js';
import { SURFACE, HALF, toothAngle, ramp } from './sizes.js';
import { REGISTRY } from './registry.js';
import { TOTAL, GATE } from './demo.js';
import { buildState } from './state.js';
import { buildPanel, freeArea } from './panel.js';
import { PAIR, screenKindOf } from './camera.js';
import { buildSheet } from './paper.js';
import { buildKey } from './key.js';
import { buildTree, DU } from './tree.js';
import { drawWatermark, watermarkTexture } from './watermark.js';
import { buildRoots, buildRays } from './roots.js';
import { buildTable, brassMat } from './table.js';
import { ball, magnifier, twig } from './ornaments.js';
import { buildHall } from './hall.js';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, RAD = Math.PI / 180;
let ui = null, H = null;
const B = buildControls({ total: TOTAL, gate: GATE, permission: () => H.returning() });
H = buildState(B, CALM, (k) => ui?.say(k));
attachPanel({ center: freeArea });

await runScene({
  total: TOTAL, cover: 27, background: 0x2a241b, exposure: 1.02, environment: false,
  cam: { halfw: .1, dist: 10, mintg: .40, near: .25, far: 80, parallax: CALM ? [.05, .04] : [.28, .16] },
  bloom: [.32, .55, 1.5], dof: { power: .7, max: .008 }, color: { vignette: .30, contrast: .16, saturation: 1.06, grain: .016, aberration: .006 },
  warmup: [2, 8, 12.5, 19.5, 27, 32.5], shadow: true,
  async build({ THREE, scene, camera, renderer, Q, lang }) {
    const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
    // reflections: the table and the brass mirror this very hall
    const hall = buildHall(), reflection = new THREE.Scene(); reflection.add(hall);
    for (const [w, h, r, k, ...p] of [[5, 3.5, 0xffe2b4, 13, -6, 9, 5], [3, 6, 0xffc88a, 5, 11, 4, 5], [12, 5, 0xffe9cf, 1.6, 0, 5, 12]]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(...p); o.lookAt(0, 0, 0); reflection.add(o);
    }
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(reflection, .012, .1, 100).texture; scene.environmentIntensity = .5; pm.dispose(); scene.add(hall);

    const sun = new THREE.DirectionalLight(0xffd6a2, 2.5), SIDE = V(-5.4, 6.4, -2.6).normalize();
    sun.castShadow = true; sun.shadow.mapSize.setScalar(Q.shadow); sun.shadow.bias = -.0004; sun.shadow.normalBias = .010; sun.shadow.radius = 2; scene.add(sun, sun.target);
    const old = new THREE.DirectionalLight(0xffc690, .42); old.position.set(4, 5, 8); scene.add(old, new THREE.HemisphereLight(0xcfe6e6, 0x4a3018, .26));
    const socketLight = new THREE.PointLight(0xff3020, 0, .95, 1.6), treeLight = new THREE.PointLight(0x46ffdc, 0, 9, 1.5); socketLight.position.set(0, SURFACE + .02, 0); scene.add(socketLight, treeLight);

    const brass = brassMat({}), table = buildTable(brass), sh = ball(brass), lp = magnifier(brass), nv = twig(brassMat({ color: 0x5a4024, r: .8 }));
    sh.position.set(-3.75, 0, -3.35); sh.scale.setScalar(.8); lp.position.set(3.55, 0, -3.35); lp.rotation.y = -.62; nv.position.set(-4.3, .62, -4.7); nv.scale.setScalar(1.15);
    const roots = buildRoots(Q), ray = buildRays(Q), tag = new THREE.Mesh(new THREE.LatheGeometry([[0, -1.9], [3, -1.8], [4.8, -1.4], [5.7, -.8], [6.05, -.05]].map((q) => new THREE.Vector2(...q)), 64), new THREE.MeshBasicMaterial({ color: 0x03201e, side: THREE.DoubleSide }));   // deep bowl under the glass
    const halo = glow(0x2fd6a8, 4.6, .24); halo.renderOrder = 3; scene.add(halo, table, sh, lp, nv, roots, ray, tag);

    const st = watermarkTexture(Q.low ? 640 : 1024), VAR = [buildSheet(st), buildSheet(st)]; scene.add(...VAR);
    const uRay = VAR[0].userData.u.uRay, keyIn = buildKey(uRay); scene.add(keyIn);
    // every record has its own tree: the one in the demo is built at once, the others later, one by one
    const TREES = {}; let markOwner = -1;
    const tree = (i) => { if (!TREES[i]) { TREES[i] = buildTree(REGISTRY[i].tree); scene.add(TREES[i]); } return TREES[i]; };
    tree(1); const buildNext = () => { const i = REGISTRY.findIndex((_, i) => !TREES[i]); if (i >= 0) { tree(i).userData.lay(0, 0); setTimeout(buildNext, 400); } }; setTimeout(buildNext, 3000);
    ui = buildPanel({ lang, H, B });

    const target = V(), RED = [1, .075, .045], TEAL = [.05, .95, .78], redC = new THREE.Color(...RED), tealC = new THREE.Color(...TEAL);
    function placeCamera(K, wave) {
      const m = freeArea(), tg = Math.tan(camera.fov * RAD / 2), d = Math.max(K[3] / 2 / (tg * camera.aspect * m.w), K[4] / 2 / (tg * m.h)), q = K[5] * RAD, br = (K[6] + (CALM ? 0 : 1.4 * wave(2))) * RAD;
      camera.setViewOffset(innerWidth, innerHeight, (.5 - m.x) * innerWidth, (.5 - m.y) * innerHeight, innerWidth, innerHeight);
      target.set(K[0], K[1], K[2]); camera.position.set(target.x + Math.sin(br) * Math.cos(q) * d, target.y + Math.sin(q) * d, target.z + Math.cos(br) * Math.cos(q) * d); camera.lookAt(target); camera.updateMatrixWorld();
      const sR = Math.min(7, Math.max(1.7, Math.max(K[3], K[4]) * .62 + K[1])), sc = sun.shadow.camera;
      sun.target.position.set(target.x, Math.min(target.y, 1.3), target.z); sun.position.copy(sun.target.position).addScaledVector(SIDE, 18);
      if (Math.abs(sc.right - sR) > .001) { Object.assign(sc, { left: -sR, right: sR, top: sR, bottom: -sR, near: 6, far: 32 }); sc.updateProjectionMatrix(); }
    }
    function placeSheets(Z) {   // the first sheet moves left with its watermark, a blank sheet comes from the right and takes its place
      const [ja, jb] = PAIR[screenKindOf()], [a, b] = VAR, k = ease(0, 1, Z.v2), al = Z.swap, goAway = ease(0, .62, al), come = ease(.25, .85, al), ua = a.userData.u;
      a.position.set(lerp(lerp(0, ja[0], k), -15, goAway * goAway), .9 * Math.sin(Math.min(1, goAway * 1.6) * Math.PI / 2), lerp(0, ja[1], k) + goAway * .6); a.rotation.y = .035 * k + .25 * goAway; a.visible = al < .999;
      b.position.set(lerp(lerp(14, jb[0], ease(0, .92, Z.v2)), 0, come), .55 * (1 - ease(.62, 1, Z.v2)), lerp(lerp(jb[1] + 1.2, jb[1], k), 0, come)); b.rotation.y = lerp(-.32, -.03, k) * (1 - come); b.visible = Z.v2 > .001; table.userData.middle.visible = Z.sink < .001;
      a.userData.lay(1 - ease(.42, .8, Z.flatten), ease(0, 1, Z.sink)); b.userData.lay(ease(.7, 1, al), 0);
      ua.uMark.value = ramp(.78, 1, Z.flatten); ua.uBend.value = .62 * ease(.08, .7, Z.grow) * (1 - ease(0, .55, Z.flatten)); ua.uScan.value = Z.scan; ua.uShadowK.value = ease(0, .15, Z.scan) * (1 - .5 * ease(.3, 1, Z.grow)) * (1 - ease(.2, .7, Z.flatten));
    }
    function placeKey(Z, wave) {   // the brass key drops from above; when it does not fit, it tilts and trembles over the socket
      const e = Math.max(...Z.err), y0 = lerp(3.4, .62, ease(0, 1, Z.keyIn)), y1 = lerp(y0, lerp(.24, .42, Z.red), ease(0, 1, Z.nearby)), t = ease(0, 1, Z.settle), tremble = Z.red * Z.nearby, shiver = CALM ? 0 : .012 * tremble, side = toothAngle(Z.err.indexOf(e)), cx = Math.cos(side), cz = Math.sin(side);
      keyIn.visible = Z.keyIn > .001; keyIn.position.set(-.05 * cx * tremble, SURFACE + lerp(y1 + .02 * wave(8) * (1 - .5 * Z.nearby), .035, t), -.05 * cz * tremble - .20 * tremble);
      keyIn.rotation.set(.13 * cz * tremble + shiver * wave(37), .42 * (1 - ease(0, 1, Z.keyIn)) + .10 * tremble + shiver * wave(52), -.13 * cx * tremble); keyIn.userData.reshape(Z.err);
    }
    function update(s) {
      const v = B.update(s), Z = H.update(v, B.dt, s.clock, s.live), wave = s.wave; ui.draw(); placeCamera(Z.view, wave); placeSheets(Z); placeKey(Z, wave);
      const price = .88 + .12 * wave(12), qk = 1.5 * Z.red * price, mk = 1.25 * Z.teal * (1 - .5 * ease(.1, .6, Z.scan)) * price; uRay.value.setRGB(...RED.map((c, i) => c * qk + TEAL[i] * mk));
      socketLight.color.copy(redC).lerp(tealC, Z.teal / (Z.teal + Z.red + 1e-4)); socketLight.intensity = (.34 * Z.red + .22 * Z.teal) * price;
      // the tree and its light; the watermark is drawn from the numbers of the same record
      const o = Z.grow, f = Z.flatten, i = H.rec; if (o > 0) tree(i); for (const n in TREES) { TREES[n].userData.lay(+n === i ? o : 0, f); TREES[n].position.copy(VAR[0].position); TREES[n].rotation.y = VAR[0].rotation.y; }
      if (f > .3 && markOwner !== i) { markOwner = i; drawWatermark(st.image, REGISTRY[i].tree); st.needsUpdate = true; }
      const g = ease(.1, .75, o) * (1 - ease(.1, .8, f)); treeLight.position.set(.05, .47, .58); treeLight.intensity = 2 * g; DU.uClock.value = s.clock; hall.userData.u.uTeal.value = g; halo.material.opacity = g * .55; halo.position.set(VAR[0].position.x, 1.25, VAR[0].position.z - .7);
      const N = ray.userData.u; N.uK.value = g; N.uClock.value = s.clock; N.uPx.value = s.px;
      const I = roots.userData.u; I.uO.value = (ease(0, 1, Z.roots) + Z.roots) / 2; I.uK.value = 1.1 * Z.rootGlow * ease(0, .1, Z.roots); I.uClock.value = s.clock; I.uMatched.value = Z.matched; I.uMissing.value = Z.noMatch; I.uQ.value = Z.searched * 1.12; I.uJ.value = i; I.uPx.value = s.px; roots.visible = I.uK.value > .001;
      const T = table.userData.u; T.uGlass.value = ease(0, 1, Z.glass); T.uReflection.value.setRGB(.05, .9, .72).multiplyScalar(g * 1.2 + Z.rootGlow * Z.roots * (1 - Z.noMatch * .8) * .5);
    }

    // pressing the sheet
    const flat = new THREE.Plane(V(0, 1, 0), -SURFACE), p = V(), nr = new THREE.Raycaster(), K = document.getElementById('stage');
    const onSheet = (r) => !!r && !!r.intersectPlane(flat, p) && VAR.some((o) => o.visible && Math.abs(p.x - o.position.x) < HALF && Math.abs(p.z - o.position.z) < HALF);
    K.addEventListener('pointermove', (e) => { nr.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera); K.style.cursor = onSheet(nr.ray) && !['searching', 'opened'].includes(H.ui.phase) ? 'pointer' : 'default'; });
    let focusV = -1e9; K.addEventListener('mousedown', (e) => { if (performance.now() - focusV < 700) e.preventDefault(); });   // the fake mouse event after a touch must not take the focus from the field
    const onScreen = (o) => { const q = o.position.clone().setY(SURFACE).project(camera); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; };
    window.__page = () => ({
      ...Object.fromEntries(Object.entries(H.Z).map(([k, q]) => [k, typeof q === 'number' ? +q.toFixed(3) : [...q].map((x) => +x.toFixed(3))])),
      v: B.v, manual: B.manual, phase: H.ui.phase, code: H.ui.code, rec: H.U.rec, w: H.w, still: H.still, waiting: B.manual && H.still ? H.ui.phase : null, program: renderer.info.programs.length,
      keyInY: +(keyIn.position.y - SURFACE).toFixed(3), treePresent: Object.keys(TREES).filter((n) => TREES[n].visible), sheet: onScreen(VAR[0]), sheet2: onScreen(VAR[1]), shadow: markOwner,
    });
    return {
      update, focus: () => target,
      press(b) {
        const q = H.ui.phase; if (!onSheet(b.ray) || q === 'searching' || q === 'opened') return false;
        if (q === 'closed' || q === 'fresh') H.action.open(); else if (q === 'found') H.action.primary(); else H.action.takeOver();
        ui.draw(); if (q !== 'found') { focusV = performance.now(); ui.field(); } return true;
      },
    };
  },
});
