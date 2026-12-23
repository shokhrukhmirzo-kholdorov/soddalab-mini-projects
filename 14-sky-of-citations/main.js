// A sky of citations: table -> sheets and copper columns -> citation threads -> seal -> book
import * as THREE from 'three';
import { runScene, attachPanel, LANG } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { TOTAL, controls } from './state.js';
import { buildPanel } from './panel.js';
import { environment, buildHall } from './hall.js';
import { buildDesk } from './desk.js';
import { stageObjects } from './event.js';
import { WORKS, citation, CITING } from './data.js';
import { CAM, LOOK, CENTER } from './placement.js';

const V = THREE.Vector3, B = controls(LANG), P = buildPanel(B, LANG);
document.title = LANG === 'en' ? 'A Sky of Citations' : 'Iqtiboslar osmoni';
document.getElementById('stage').setAttribute('aria-hidden', 'true');
attachPanel({ center: P.center });   // the 3D subject stands in the middle of the area the panel leaves free
const LITE_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

let cam = null;
await runScene({
  total: TOTAL, cover: 33.6, background: 0x070d0a, environment, exposure: 1.02,
  cam: { halfw: 4.35, dist: 10, mintg: .45, near: .12, far: 90, parallax: LITE_MOTION ? false : [.28, .16] },
  bloom: [.30, .55, 1.25], dof: { power: .85, max: .008 }, color: { vignette: .34, contrast: .22, saturation: 1.05, grain: .014, aberration: .006 },
  warmup: [3, 8, 13, 18, 19.6, 25, 30.5, 33.6],
  async build({ scene, camera, Q, total }) {
    cam = camera;
    scene.fog = new THREE.FogExp2(0x0d1f18, .021);
    const { G: desk, brass, lamps, armillaryModel, globeModel, needle } = buildDesk(), hall = buildHall(Q, brass); scene.add(desk, hall.G);
    const sky = new THREE.DirectionalLight(0xd8efdf, 1.55); sky.position.set(3.2, 14, 4.5); sky.target.position.set(0, 1, .2);
    sky.castShadow = true; sky.shadow.mapSize.setScalar(Q.shadow); sky.shadow.bias = -.0004; sky.shadow.normalBias = .018;
    sky.shadow.radius = 4;
    Object.assign(sky.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 3, far: 24 });
    scene.add(sky, sky.target, new THREE.HemisphereLight(0x9dbfae, 0x3a2414, .42));
    const outline = new THREE.DirectionalLight(0xffc488, .75); outline.position.set(-5, 5, -9); scene.add(outline);
    const front = new THREE.PointLight(0xffdcae, 14, 16, 1.6); front.position.set(1.5, 5.5, 7.5); scene.add(front);

    const Vq = await stageObjects({ scene, camera, Q, B, lang: LANG, total, brass });
    // camera: every stage has its own point [place, look]
    const K = { a: [[0, 3.35, 9.5], [0, 1.05, -1]], s: [[.55, 3.55, 9.2], [0, 1.25, -1.2]], b: [[0, 7.7, 7.9], [0, .45, -.05]], f: [[0, 2.75, 8.9], [0, 1.75, 0]], m: [CAM.toArray(), LOOK.toArray()], k: [[.15, 2.15, 7.7], [0, 1.85, 0]] };
    for (const n in K) K[n] = K[n].map((x) => new V(...x));
    const place = new V(), glance = new V(), focal = new V(), t1 = new V(), t2 = new V(), t3 = new V(); let low = 1;
    let fade = 0; const canvas = document.getElementById('stage');
    // with reduced motion the camera does not fly: the picture fades for a moment and opens from the next point
    const stepCut = (e) => { if (!LITE_MOTION) return e; fade = Math.max(fade, 1 - ease(.03, .24, Math.abs(e - .5))); return e < .5 ? 0 : 1; }, motion = LITE_MOTION ? 0 : 1;
    const between = (n, e) => { place.lerp(K[n][0], e); glance.lerp(K[n][1], e); };

    return {
      resize({ pane }) { low = pane < 1 ? 1 : 0; },
      update(s) {
        B.update(s); const q = B.q, { wave } = s;
        const kc = ease(.0, .3, q.binding), qc = ease(.3, 1, q.leave), mc = stepCut(ease(0, 1, q.near)), inside = ease(0, .7, q.mapK);
        place.copy(K.a[0]); glance.copy(K.a[1]); const trail = stepCut(inside); between('s', motion * ease(0, 1, q.column) * (1 - trail)); between('b', stepCut(ease(0, 1, q.high)) * (1 - trail)); between('f', stepCut(ease(0, 1, q.statusFilter)) * (1 - trail)); between('m', trail);
        between('k', stepCut(kc)); between('a', stepCut(qc));
        place.x += wave(1) * .26 * motion * (1 - mc); place.y += wave(1, 1.4) * .10 * motion * (1 - mc); place.z += wave(2, .6) * .12 * motion * (1 - mc) + low * .25;
        Vq.update(s, q, mc);
        if (mc > 0) {   // close shot of the seal: a low slanted look along the paper
          Vq.sealPlace(t1, t2, t3); const uz = LITE_MOTION ? 1.32 : lerp(1.5, 1.22, ease(.2, .85, q.seal));
          place.lerp(t2.multiplyScalar(uz * .98).addScaledVector(t3, -uz * .88).add(t1).add(focal.set(-.10 + .16 * (LITE_MOTION ? .5 : ease(.2, .9, q.seal)), 0, 0)), mc);
          glance.lerp(t1.addScaledVector(t3, .16), mc);
        }
        if (LITE_MOTION) { canvas.style.opacity = (1 - fade).toFixed(3); fade = 0; }
        camera.position.copy(place); camera.up.set(0, 1, 0); camera.lookAt(glance); camera.updateMatrixWorld();
        focal.set(0, .8, lerp(.6, 2.6, ease(0, 1, q.statusFilter))); focal.lerp(CENTER, inside); focal.lerp(t2.set(0, 1.9, .7), kc); focal.lerp(t2.set(0, .2, .6), qc);
        if (mc > 0) { Vq.sealPlace(t1, t2, t3); focal.lerp(t1, mc); }
        armillaryModel.userData.inside.rotation.set(.3, s.clock / total * Math.PI * 2, .25); globeModel.userData.ball.rotation.y = s.clock / total * Math.PI * 2;
        hall.large.userData.inside.rotation.set(.35 + wave(1) * .06, s.clock / total * Math.PI * 2, .4); needle.rotation.z = .6 + wave(3) * .12;
        hall.rayM.uniforms.uT.value = s.clock / total * Math.PI * 4; hall.rayM.uniforms.uK.value = 1 - .35 * inside;
        for (const l of lamps) l.userData.ray.intensity = lerp(13, 8, ease(0, 1, q.statusFilter) * (1 - kc));
        const night = ease(.05, .6, q.mapK) * (1 - .55 * kc), lineup = ease(0, 1, q.statusFilter) * (1 - kc);   // the hall darkens when the sky opens
        scene.environmentIntensity = lerp(.55, .38, night * (1 - mc)); hall.gm.uniforms.uK.value = 1 - .78 * night * (1 - .3 * mc);
        for (const [l, k] of hall.wallLights) l.intensity = k * (1 - .5 * night);
        sky.intensity = lerp(lerp(1.35, .7, lineup), .75, inside); front.intensity = lerp(lerp(8, 4, inside * (1 - kc)), 3, mc);
        P.update(s, Vq);
      },
      focus: () => focal,
      press: (b) => Vq.press(b),
    };
  },
});
window.__page = () => ({ spot: cam?.position.toArray(), fade: +(document.getElementById('stage').style.opacity || 1), v: B.v, manual: B.manual, waiting: B.manual ? B.D.page : null, ...JSON.parse(JSON.stringify(B.D)), q: { ...B.q }, active: B.active, order: [...B.newOrder], citation: citation(B.D.id), citing: [...CITING[B.D.id]], total: WORKS.length });
