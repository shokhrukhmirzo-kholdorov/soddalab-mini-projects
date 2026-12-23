// The city that came out of a parcel: the box opens, the delivery route rises from it and folds up again at the end
import { runScene, THREE } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { TOTAL, GATE, SWAP, phase, slip, untying, ipPulling, cityK } from './script.js';
import { buildMat, U } from './materials.js';
import { buildState, clockText } from './state.js';
import { texts } from './text.js';
import { buildPanel } from './panel.js';
import { buildFlaps, castPart, angles } from './box.js';
import { buildThread } from './thread.js';
import { buildTag } from './tag.js';
import { buildCity } from './city.js';
import { buildMotion, GROUND } from './motion.js';
import { buildLight } from './light.js';
import { buildTable, buildObjects, buildSky } from './table.js';
import { putCamera } from './camera.js';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, PAR = [.35, .2], TAU = Math.PI * 2;
// stations that can be pressed (city coordinates)
const TARGET = [[-2.4, .45, 1.2], [-1.8, .75, -.75], [.87, .5, .17], [2.38, .55, .8]];

await runScene({
  total: TOTAL, cover: 8.9, background: 0x140a05, exposure: 1.12, shadow: 'always', warmup: [6.6, 12.5, 26, 31.3],
  cam: { halfw: 2.3, dist: 10, mintg: .36, near: .05, far: 80, parallax: CALM ? false : PAR },
  bloom: [.24, .5, 1.7], dof: { power: .27, max: .0085 },
  color: { vignette: .3, contrast: .13, saturation: 1, grain: .014, aberration: .006 },
  environment: {
    sky: 0x4a4038, power: 1.05, soft: .03,
    cards: [[16, 10, 0xffe2b8, 2.6, 6, 13, 3], [8, 12, 0xffb873, 3.4, 13, 4, -3], [10, 8, 0x8fb4e0, 1.3, -12, 7, 4], [24, 24, 0x5a3018, .5, 0, -13, 0], [18, 7, 0xffd9ac, 1.1, 0, 5, 14]],
  },

  async build({ scene, renderer, camera, Q, lang, lite }) {
    const low = !!lite, M = buildMat(), MT = texts(lang);
    const B = buildControls({ total: TOTAL, gates: GATE, mostFast: CALM ? 5 : 11 }), H = buildState(B), P = buildPanel({ M: MT, H, B });
    buildTable(scene); buildObjects(scene, M);
    const OS = buildSky(scene), N = buildLight(scene, Q, low);

    // parcel: flaps + city + thread in one group that slides along the table
    const PG = new THREE.Group(), tiny = new THREE.Group(); scene.add(PG);
    const flapSet = buildFlaps(M), thread = buildThread(M); PG.add(flapSet.group, thread.mesh, tiny);
    tiny.add(castPart(flapSet, M, [thread.mesh]));
    const label = buildTag({ M: MT, flapSet, tiny }), SH = buildCity(M);
    SH.group.position.y = GROUND; PG.add(SH.group);
    const X = buildMotion({ M, PG, SH: SH.group, tiny });

    let upright = false, kw = 1, kh = 1, focal = 10, oxCode = '', E = { u: 0, clock: 0, accepted: 0 };
    const a = new THREE.Vector3(), pt = new THREE.Vector3();
    const screen = (p) => { p.project(camera); return [(p.x + 1) / 2 * kw, (1 - p.y) / 2 * kh, p.z]; };
    addEventListener('keydown', () => { if (B.manual) B.touch(); });
    document.addEventListener('pointerdown', () => { if (B.manual) B.touch(); });

    // for the intersection test: cardboard slabs, walls of the parcel, the thread and the vertices of the city
    window.__parts = (city) => {
      const p = new THREE.Vector3(), slab = [], ko = (title, o, q) => { o.updateWorldMatrix(true, false); slab.push([title, q.map((k) => PG.worldToLocal(p.fromArray(k).applyMatrix4(o.matrixWorld)).toArray())]); };
      flapSet.T.forEach(({ t, joint, lining }) => { joint.forEach((h, k) => ko(t.heading + k, h.children[0], h.children[0].userData.pt)); lining.forEach((o, j) => ko(t.heading + '-lining' + j, o, o.userData.pt)); });
      if (tiny.visible) for (const [n, a, b] of [['front', [-3, 0, 2.16], [3, 1.8, 2.2]], ['back', [-3, 0, -2.2], [3, 1.8, -2.16]], ['right', [2.96, 0, -2.2], [3, 1.8, 2.2]], ['left', [-3, 0, -2.2], [-2.96, 1.8, 2.2]], ['over', [-3, 1.76, -2.2], [3, 1.8, 2.2]]]) ko('parcel-' + n, tiny, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]));
      if (X.vanObj.visible) ko('car', X.vanObj, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? .5 : -.5, i & 2 ? .45 : .02, i & 4 ? .19 : -.19]));
      const g = SH.group.children[0].geometry.attributes, G = (n) => Array.from(g[n].array, (x) => +x.toFixed(4));
      return { slab, k: U.uCity.value, appear: SH.group.visible, y: GROUND, thread: thread.mesh.visible ? thread.white() : [], city: city ? { p: G('position'), t: G('aT'), b: G('aB') } : null };
    };
    window.__page = () => ({
      v: B.v, manual: B.manual, waiting: B.waiting, phase: phase(B.v), code: H.active(), entries: H.record().map(clockText),
      u: E.u, clock: clockText(E.clock), confirmed: H.confirmed(), canReceive: H.canReceive(), city: U.uCity.value, accepted: E.accepted,
      car: X.van.toArray(), gift: tiny.visible, giftSize: tiny.scale.x, trail: X.trailShare(),
      knot: screen(PG.localToWorld(thread.knot.clone())), stations: TARGET.map(([x, y, z]) => screen(a.set(x, y, z).clone())), programCount: renderer.info.programs.length,
    });

    return {
      resize({ ratio }) {
        upright = ratio < 1; kw = innerWidth; kh = innerHeight;
        const j = P.place(); camera.setViewOffset(kw, kh, (.5 - j.x) * kw, (.5 - j.y) * kh, kw, kh);
      },
      update(s) {
        const v = B.update(s); E = H.update(v, B.dt);
        if (H.stage !== oxCode) { oxCode = H.stage; label.write(oxCode); }
        const kS = cityK(v), pr = slip(v), S = s.clock / TOTAL * TAU, vq = v >= SWAP ? 0 : v, closed = vq < 4.3;
        U.uCity.value = kS; U.uSpin.value.set(Math.cos(S * 5), Math.sin(S * 5), Math.cos(S * 7), Math.sin(S * 7)); U.uIz.value = .85 + .15 * s.wave(9);

        PG.position.set(lerp(1.1, 0, pr), 0, lerp(-2.3, 0, pr));
        flapSet.put((t, i) => angles(t, i, vq)); flapSet.sheets(vq);
        thread.update(vq < 28 ? untying(vq) : 1, vq ? ipPulling(vq) : 1);
        SH.group.visible = !closed;
        X.update({ v, E, kS, clock: s.clock, closed });

        const d = putCamera(camera, v, { upright, accepted: E.accepted, wave: CALM ? () => 0 : s.wave });
        PAR[0] = d * .03; PAR[1] = d * .018; focal = d;
        focal = lerp(focal, camera.position.distanceTo(X.van), ease(10.8, 11.6, v) * (1 - ease(24, 25, v)) * .5 * (1 - E.accepted));
        if (v > 24.8 && v < 28.6) focal = lerp(d, camera.position.distanceTo(tiny.position), ease(24.8, 26, v) * .6);
        OS.uK.value = Math.max(ease(9.2, 10.6, v) * (1 - ease(28.6, 30.4, v)), E.accepted);
        N.update({ v, camera, d, pr, kS, accepted: E.accepted, upright });

        // the time label above the van
        camera.updateMatrixWorld(); const tag = screen(pt.copy(X.van).setY(X.van.y + .27));
        const within = tag[2] < 1 && tag[0] > 40 && tag[0] < kw - 40 && tag[1] > 90;
        P.update(v, E, [tag[0], tag[1], within ? ease(11, 11.5, v) * (1 - ease(24.8, 25.3, v)) : 0]);
      },
      focus: () => focal,
      press(b) {                                   // pressing the knot, the box or a station in the city
        const v = B.v, distance = ([x, y, z]) => b.ray.distanceToPoint(a.set(x, y, z).add(PG.position));
        if (H.active() && v < 4.3) return distance([0, 1.7, 0]) < 1.9 ? H.station(0) : false;
        if (v < 7.5 || v > 28.3) return false;
        const r = TARGET.map(distance), i = r.indexOf(Math.min(...r));
        return r[i] < (v < 10 ? .55 : .34) ? H.station(i) : false;
      },
    };
  },
});
