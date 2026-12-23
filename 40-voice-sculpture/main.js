// Carve sound like a sculpture: headphones, thread of light, crystal sculpture, golden edges, cassette
import * as THREE from 'three';
import { runScene, LANG, attachPanel } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { makeSample, SAMPLE } from './sample.js';
import { prepareSignal } from './signal.js';
import { H, B, D, TOTAL, updateState, phase } from './state.js';
import { buildHall, XA } from './hall.js';
import { buildHeadphones } from './headphones.js';
import { buildIp } from './thread.js';
import { buildSculpture, timeToX } from './sculpture.js';
import { buildPlane, HALF_Z } from './planes.js';
import { buildCassette, CASSETTE } from './cassette.js';
import { cameraTally, putCamera, KO, SLOW } from './camera.js';
import { buildTouching } from './touch.js';
import { buildUi } from './ui.js';
import { sound } from './playback.js';
import { TEXT } from './text.js';

const T = TEXT[LANG], ON_SCREEN = { a: null, b: null, cassette: null }; document.title = T.title;
H.specimen = H.z = prepareSignal(makeSample());
const ui = buildUi(T), CAMERA = { halfw: 1.5, dist: 10, mintg: .205 };
// the 3D scene fits into the free space between the header and the lower deck
const freeSpace = () => { const { y0, y1 } = ui.place(), h = innerHeight; return { x: .5, y: (y0 + y1) / 2 / h, w: 1, h: Math.min(1, Math.max(.25, (y1 - y0) / h)) }; };
window.__page = () => ({
  v: B.v, manual: B.manual, waiting: B.waiting, phase: phase(B.v), a: +H.A.toFixed(2), b: +H.B.toFixed(2), pos: H.pos, playback: sound.pos(), message: H.message?.keys ?? null, file: H.file, busy: H.busy,
  recording: { title: H.z.title, D: H.z.D, specimen: H.z.specimen, hz: H.z.hz, channel: H.z.channels.length }, screen: { ...ON_SCREEN }, shader: window.__shader?.(), piece: window.__piece?.(),
});

// checksum of the original samples: shows that cutting and downloading do not change them
window.__checksum = () => H.z.channels.map((k) => { let h = 2166136261; const b = new Uint32Array(k.buffer, k.byteOffset, k.length); for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; }).join();

await runScene({
  total: TOTAL, cover: 31.6, background: 0x0b0612, exposure: 1.08, shadow: 'single',
  cam: { ...CAMERA, near: .2, far: 200, parallax: SLOW ? false : [.16, .10] },
  environment: { sky: 0x120a1c, power: .75, soft: .025, cards: [[4, 12, 0xb79cff, 5.5, -11, 4, 5], [3, 9, 0xff8a66, 5, 12, 2, 2], [12, 5, 0xc9b2ff, 4, 0, 13, 0], [14, 3, 0x7a4fd0, 2.4, 0, 3, -13], [9, 5, 0xffd9c0, 2.6, -3, 5, 14], [5, 7, 0xb79cff, 2.0, 7, 1, 13], [20, 20, 0x1a0e22, .5, 0, -13, 0]] },
  bloom: [.34, .62, 1.05], dof: { power: 1.1, max: .0075 }, color: { vignette: .30, contrast: .16, saturation: 1.05, grain: .014, aberration: .004 },
  warmup: [2, 8, 13, 18, 24.5, 30, 32],
  async build({ scene, camera, renderer, Q }) {
    const keys = new THREE.DirectionalLight(0xd9c4ff, 4.2), back = new THREE.DirectionalLight(0xff7a58, 2.2);
    keys.position.set(XA - 5, 8, 6); keys.target.position.set(XA, 1.6, 0); keys.castShadow = true; keys.shadow.mapSize.setScalar(Q.shadow); keys.shadow.bias = -.0005; keys.shadow.normalBias = .025;
    Object.assign(keys.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 22 }); back.position.set(XA + 9, 3, -6); back.target.position.set(XA, 1.6, 0); scene.add(keys, keys.target, back, back.target);
    const hall = buildHall({ Q }), headphonesModel = buildHeadphones(), sculpture = buildSculpture(), thread = buildIp(XA + .25), planes = buildPlane(), cassetteModel = buildCassette();
    headphonesModel.G.position.set(XA, 0, 0); headphonesModel.G.rotation.set(-.05, .62, 0); scene.add(hall.G, headphonesModel.G, sculpture.G, thread.o, planes.G, cassetteModel.G);
    window.__shader = () => renderer.info.programs.length; window.__piece = () => Array.from(sculpture.loudness);
    // st: place and size of the sculpture; all of it is computed again in resize() and update()
    const st = { y: 2.1, yk: 1.41, tall: 3, table: 0, yz: HALF_Z, ky: 2.1, upright: false, cx: 0, sx0: 0, sx: 1, sy: 1, xb: 0 }, labels = { a: null, b: null }, touch = buildTouching({ canvas: document.getElementById('stage'), camera, st, planes });
    let k = null, xb = null, current = null, spin = 0;
    attachPanel({ center: freeSpace });
    return {
      resize({ w, h, ratio }) {
        const e = freeSpace(), tg = Math.max(CAMERA.halfw / CAMERA.dist / ratio / e.w, CAMERA.mintg / e.h); KO.ty = tg * e.h * .97; KO.tx = tg * ratio * e.w * .97; hall.resize(w, h);
        const n = KO.tx / KO.ty; st.upright = n < 1.15; st.tall = st.upright ? Math.min(5.4, 3 * Math.max(1, 1.8 / n)) : 3; st.y = st.tall / 2 + .62; st.yk = CASSETTE.h / 2 + .01;
      },
      update(s) {
        const v = updateState(s), d = H.z.D; if (current !== H.z) { current = H.z; sculpture.recording(current); thread.recording(current); }
        const a = timeToX(H.A, d), b = timeToX(H.B, d), en = Math.max(.02, b - a), cut = ease(D.cut + 1.0, D.cut + 3.2, v), inner = ease(D.cassette - .1, D.cassette + 1.5, v);
        const layer = Math.min(1.35, Math.max(1, (st.upright ? 3.6 : 3.2) / en)), most = Math.max(.05, sculpture.most ** .92 * st.tall), layerY = Math.min(st.upright ? 1.05 : 1.12, layer);
        st.cx = (a + b) / 2 * cut; st.sx0 = (a + b) / 2 * (1 - cut); st.sx = lerp(lerp(1, layer, cut), Math.min(1.35, CASSETTE.pane[0] * .88 / en), inner); st.sy = lerp(lerp(1, layerY, cut), CASSETTE.pane[1] * .86 / most, inner);
        if (xb === null || (v < D.innermost && !H.drag)) xb = b; else if (!H.drag) xb += (b - xb) * (1 - Math.exp(-B.dt * 3));      // the close camera does not move during a drag
        st.xb = s.live ? xb : timeToX(v < 21 ? H.B : SAMPLE.b, d);
        // stage 4: the sculpture sinks to the table, and the silence lies there as thin stones. ky: the height at which a plane is held
        st.table = ease(D.innermost, D.innermost + 1.6, v) * (1 - ease(21, 22.5, v)); st.yz = lerp(HALF_Z, .36, st.table); st.ky = lerp(st.y, .34, st.table);
        k = cameraTally(v, st, s.wave); putCamera(camera, k); camera.updateMatrixWorld();
        sculpture.update(v, { ...st, y: lerp(st.y, st.yk + CASSETTE.gy, inner) }); thread.update(v, s, st); planes.update(v, st, touch.over, B.dt || .016);
        if (H.pos !== null && v > D.cassette) spin += B.dt * 2.2;
        cassetteModel.update(v, -(v - D.cassette) * .55 - spin, st.yk, s.live && B.manual ? (H.busy === 'encoder' ? 1 : 0) : ease(D.take - .2, D.take, v) * (1 - ease(D.take + .1, D.take + .4, v)));
        hall.update(s);
        for (const n of ['a', 'b']) {
          if (!planes.showing) { labels[n] = ON_SCREEN[n] = null; continue; }
          const x = n === 'a' ? a : b, e = freeSpace(), q = touch.ek(x, st.y * 2 - .1, st.yz), w = 64, y = Math.max((e.y - e.h / 2) * innerHeight + 6, q[1]); if (q[0] < -20 || q[0] > innerWidth + 20) { labels[n] = ON_SCREEN[n] = null; continue; }
          labels[n] = { x: n === 'a' ? Math.max(w + 4, q[0] - 6) : Math.min(innerWidth - w - 4, q[0] + 6), y }; ON_SCREEN[n] = touch.ek(x, lerp(st.y * .55, st.ky, st.table), st.yz);
        }
        ON_SCREEN.cassette = v > D.cassette + 2.6 && v < D.goingBack + .6 ? touch.ek(0, st.yk + 1.1, .3) : null;
        ui.update(v, s, labels);
      },
      drawMirror(r, c) { hall.drawMirror(r, c, scene); },
      focus: () => k.d,
    };
  },
});
