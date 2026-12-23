// The Sea That Left the Frame: a scene board made of film strips
import * as THREE from 'three';
import { runScene, LANG } from '../shared/engine.js';
import { TOTAL, CARD, PEOPLE, slotY, copy } from './settings.js';
import { texts } from './text.js';
import { buildControls } from './controls.js';
import { G, stripPlace, spliceStages } from './layout.js';
import { buildCamera } from './camera.js';
import { buildScenery } from './scenery.js';
import { makeStrip, makeCard, makeEdit } from './strip.js';
import { sheetWater, splash } from './overflow.js';
import { buildStudio } from './studio.js';
import { buildProjector } from './projector.js';
import { buildPanel } from './panel.js';

const SLOW = matchMedia('(prefers-reduced-motion: reduce)').matches,
  Mt = texts(LANG);
document.title = Mt.pageTitle;
let panel = null;
const B = buildControls({ slow: SLOW, message: (...a) => panel?.message(...a) });

await runScene({
  total: TOTAL,
  cover: 33.2,
  background: 0x0a0604,
  exposure: 1.06,
  warmup: [2, 6.4, 18, 24.6, 31, 33.2],
  environment: {
    sky: 0x0d0805,
    power: 0.75,
    soft: 0.03,
    cards: [
      [5, 5, 0xffb068, 9, 9, 8, 4],
      [2.5, 9, 0xff9a4a, 5, -12, 3, 4],
      [14, 1.4, 0xffa050, 3, 0, 2, -14],
      [10, 3, 0xffd0a0, 1.6, 0, 11, 9],
      [3, 6, 0x9fb8cc, 2.2, -11, 5, -8],
      [16, 6, 0x7a4526, 0.7, 0, -4, 14],
    ],
  },
  cam: { halfw: 1.9, dist: 10, mintg: 0.3, near: 0.15, far: 60, parallax: false },
  bloom: [0.3, 0.55, 1.25],
  dof: { power: 0.95, max: 0.01 },
  color: { vignette: 0.34, contrast: 0.16, saturation: 1.05, grain: 0.018, aberration: 0.006 },
  async build({ scene, camera, renderer, Q, lite: low }) {
    scene.fog = new THREE.FogExp2(0x0c0705, 0.035);
    const st = buildStudio({ scene, Q }),
      pr = buildProjector({ scene }),
      rig = buildCamera(camera, SLOW),
      strip = [0, 1, 2].map(() => {
        const t = makeStrip();
        scene.add(t);
        return t;
      });
    const sizes = low ? [320, 240] : [576, 432],
      views = CARD.map((k) => buildScenery(k.kind, { low, W: sizes[0], H: sizes[1] })),
      card = CARD.map((k, i) => {
        const g = makeCard();
        g.water = sheetWater();
        g.water.position.z = 0.012;
        g.add(g.water);
        g.water.U.uWater.value.set([0x16333a, 0x0c5560, 0x14284e, 0x0a6478][i]);
        g.water.U.uLight.value.set([0xff9a55, 0xaef0f0, 0xb4c6ff, 0xffd2a0][i]);
        scene.add(g);
        return g;
      });
    renderer.setRenderTarget(views[0].rt);
    const ready = views.map((m) => renderer.compileAsync(m.S, m.cam));
    renderer.setRenderTarget(null);
    Promise.all(ready).catch(() => {}); // not awaited: compiled side by side with the shaders of the room
    const splice = makeEdit({ Q }),
      droplets = splash({ Q });
    scene.add(splice, droplets.T, droplets.P);
    const makeTarget = (w, h, mip) =>
        new THREE.WebGLRenderTarget(w, h, {
          type: THREE.HalfFloatType,
          samples: low ? 2 : 4,
          generateMipmaps: mip,
          minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
          anisotropy: 4,
        }),
      large = makeTarget(low ? 800 : 1408, low ? 600 : 1056, true),
      wall = makeTarget(low ? 720 : 1280, low ? 450 : 800, true);
    pr.U.uT.value = wall.texture;
    panel = buildPanel({ B, rig, M: Mt, canvas: renderer.domElement });
    let kn = 0;
    const T = {},
      fk = { v: 7 },
      ob = new THREE.Vector3(),
      q4 = new THREE.Quaternion();

    window.__page = () => ({
      v: B.v,
      manual: B.manual,
      waiting: B.waiting,
      returning: B.returning,
      state: copy(B.L),
      amount: [0, 1, 2].map((u) => B.amount(u)),
      spill: B.X.k.map((k) => +k.spill.toFixed(3)),
      levelSurface: B.X.k.map((k) => +k.fi.toFixed(3)),
      lean: B.X.k.map((k) => +k.og.toFixed(3)),
      drop: droplets.T.count,
      projector: B.X.pk,
      ray: B.X.ray,
      drag: B.drag && { ...B.drag },
      place: B.X.k.map((k) => [k.x, k.y, k.z]),
      pin: B.X.k.map((k) => (k.kl > 0.5 ? PEOPLE[k.klR].title : null)),
      weld: B.X.k.map((k) => k.mT),
    });
    return {
      resize({ ratio }) {
        const W = innerWidth,
          H = innerHeight;
        G.upright = ratio < 0.8;
        G.gx = G.upright ? 1.24 : 2.2;
        const R = panel.freeArea(W, H);
        G.narrow = !G.upright && R.w / R.h < 1.6; // phone sideways: the panel is on the right, the free space is almost square
        pr.putProjection(G.upright, G.narrow);
        st.place(G.upright);
        rig.resize(W, H, R);
      },
      update(s) {
        const v = B.update(s),
          X = B.X,
          L = B.L,
          f = s.f,
          wave = s.wave;
        kn++;
        rig.update(s, B);
        fk.v = rig.focal;
        st.update(f, Math.min(1, X.pk * 0.75 + X.ray * 0.25), s.px);
        // strips
        strip.forEach((t, i) => {
          const j = stripPlace(i, X, T);
          t.position.set(j.x, j.y, j.z);
          t.rotation.set(0, j.yaw, wave(2, i * 2) * (SLOW ? 0 : 0.004) * (1 - j.eg));
          t.scale.setScalar(j.sc);
          t.E.uEg.value.set(0, j.eg, X.projectedY);
          t.U.uGlow.value = X.target[i] * 0.9 + X.sf[i] * 0.12;
          t.U.uRefused.value = X.target[i] > 0.3 && B.drag && B.reason(B.drag.i, i) ? 1 : 0;
          t.U.uF.value = i * 3.1;
          t.hook.visible = j.eg < 0.02;
        });
        // cards and the sea inside them
        const mi = X.k.findIndex((k) => k.mT > 0 && k.mT < 1);
        card.forEach((g, i) => {
          const k = X.k[i],
            c = L.k[i],
            Ma = spliceStages(k.mT),
            eg = c.lane === 2 ? X.pk : 0,
            tan = L.choice === i ? 1 : 0;
          g.position.set(k.x, k.y, k.z);
          const er = Math.min(1, Math.hypot(k.d.x, k.d.y) / 0.28),
            lean = k.og * er * er * (3 - 2 * er);
          g.rotation.set(0, k.w, lean);
          g.scale.setScalar(k.s);
          g.half.forEach(({ E, h, r }, j) => {
            h.visible = r.visible = !j || Ma.active;
            E.uHalf.value.set(Ma.active ? (j ? 1 : -1) : 0, Ma.interval, Math.max(Ma.ray * (1 - Ma.seam * 0.4), 0));
            E.uEg.value.set(Ma.closeUp, eg, X.projectedY);
            E.uSlide.value.set(0, eg > 0 ? slotY(c.slot) : 0);
            h.material.U.uGlow.value = tan * 0.22 + (B.drag?.i === i ? 0.35 : 0) + Ma.ray * 0.3;
            h.material.U.uRefused.value = tan ? X.refused * 0.8 : 0;
            h.material.U.uF.value = i * 7.7;
            r.material.U.uT.value = mi === i ? large.texture : views[i].rt.texture;
            r.material.U.uK.value = 1.0 + tan * 0.12;
          });
          g.trail.visible = k.ov > 0.002;
          g.izU.uOv.value = k.ov;
          g.izU.uF.value = f;
          g.ulU.uK.value = k.mT >= 1 ? k.mk : 0;
          g.ul.visible = g.ulU.uK.value > 0.01;
          const kq = 1 - (1 - k.kl) ** 3,
            za = Math.sin(Math.min(1, k.kl) * Math.PI) * 0.1;
          g.pin.visible = k.kl > 0.004;
          g.pin.position.set(0.115 + (1 - kq) * 0.5, 0.375 - (1 - kq) * 0.9, 0.052 + za + (1 - kq) * 1.5);
          g.pin.rotation.set((1 - kq) * -1.2, (1 - kq) * 1.4, 0);
          g.pin.scale.setScalar(0.25 + 0.75 * kq);
          g.pinMat.color.set(PEOPLE[k.klR].color);
          const side = Math.max(-1, Math.min(1, (k.fi - lean) * 3.2));
          g.water.visible = (k.spill > 0.012 && !Ma.active) || (Ma.active && k.spill > 0.012 && k.mT < 0.1);
          g.water.U.uO.value = Math.min(1, k.spill * 1.15) * (Ma.active ? 1 - k.mT * 10 : 1);
          g.water.U.uY.value = side;
          g.water.U.uF.value = f;
          g.water.U.uT.value = views[i].rt.texture;
          // small scene: the selected card every frame, the others take turns
          ob.set(camera.position.x - k.x, camera.position.y - k.y, camera.position.z - k.z).applyQuaternion(
            q4.setFromAxisAngle(ob.clone().set(0, 1, 0), -k.w),
          );
          const o = {
            f,
            E: k.E,
            og: Math.max(-0.3, Math.min(0.3, k.fi - lean)),
            px: Math.max(-1.6, Math.min(1.6, (ob.x / ob.z) * 2.6)),
            py: Math.max(-0.4, Math.min(0.5, (ob.y / ob.z) * 1.4)),
          };
          if (mi === i) views[i].draw(renderer, large, o);
          if (mi < 0 || kn < 3 || !s.live)
            if (X.pk < 1 || c.lane === 2 || !s.live)
              if (!s.live || k.E > 0.03 || (tan && (!low || kn % 2 === 0)) || kn % (low ? 8 : 4) === i) views[i].draw(renderer, null, o);
        });
        const mt = mi >= 0 ? spliceStages(X.k[mi].mT) : spliceStages(0);
        splice.lay(mi >= 0 ? X.k[mi] : X.k[0], mt, mi >= 0 ? X.k[mi].mT * 5.9 : 0, f, s.px);
        droplets.update(B.particles, B.time, s.px);
        // projector
        const e = X.projectedCard,
          my = CARD[e].kind === 'lighthouse' ? 1 : 0;
        if (X.ray > 0.002 && (!low || kn % 2 || !s.live)) views[e].draw(renderer, wall, { f, wide: 1, ratio: 1.6 });
        pr.update(X.ray, f, X.turn + X.turnL, Math.cos((f * 5 - 0.342) * Math.PI * 2), my, views[e].uv);
        panel.update(s, v);
      },
      focus: () => fk.v,
    };
  },
});
