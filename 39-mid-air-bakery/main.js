// Baked in Mid-Air: a gift box builder
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { CLOCK } from './materials.js';
import { TOTAL, TEXT } from './data.js';
import { buildMacarons, commonGeo, CENTER } from './macaron.js';
import { buildVortices } from './vortex.js';
import { buildBox, buildRoom } from './box.js';
import { buildRibbon } from './ribbon.js';
import { buildGreetingCard } from './greeting-card.js';
import { buildState } from './state.js';
import { buildCamera } from './camera.js';
import { buildLight, buildDust, ENVIRONMENT } from './light.js';
import { buildPanel } from './panel.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
await runScene({
  total: TOTAL, cover: 33.4, environment: ENVIRONMENT, background: 0x9c5a60, exposure: 1,
  cam: { halfw: 1.1, dist: 10, mintg: .27, near: .3, far: 100, parallax: calm ? [.04, .02] : [.16, .1] },
  dof: { power: .5, max: .010 }, bloom: [.2, .5, 1.5], color: { vignette: .2, contrast: .14, saturation: 1.06, grain: .012, aberration: .004 }, warmup: [2.4, 7.4, 13, 18.6, 25, 31, 33.4],
  async build({ scene, camera, renderer, Q, lang }) {
    scene.fog = new THREE.Fog(new THREE.Color().setRGB(.50, .235, .25), 9, 24);
    const lit = buildLight(scene, Q), G = commonGeo(!!Q.low), box = buildBox(), sweets = buildMacarons({ G, lite: !!Q.low }),
      whirl = buildVortices(G, Q), ribbon = buildRibbon(), card = buildGreetingCard(Math.min(8, renderer.capabilities.getMaxAnisotropy())),
      dust = buildDust(Q);
    scene.add(buildRoom(), box, sweets, whirl, ribbon, card, dust);
    let PN = null;
    const H = buildState(TEXT[lang].sample, (n, f) => PN?.say(n, f), calm ? .3 : 1), KM = buildCamera(camera), fk = new THREE.Vector3(),
      canvas = renderer.domElement, NR = new THREE.Raycaster(), nq = new THREE.Vector2();
    PN = buildPanel(H, lang); let W = 1, Hh = 1;
    const place = () => {
      W = innerWidth;
      Hh = innerHeight;
      const j = PN.spot(W, Hh);
      KM.spot(j, W, Hh);
      const i = document.querySelector('.cue');
      i.style.top = W / Hh < .8 ? j.y + j.h + 3 + 'px' : '';
    };
    let view = ''; new ResizeObserver(() => { if (view) place(); }).observe(PN.sheet);
    // ---------- touching the 3D objects ----------
    const ray = (e) => { nq.set(e.clientX / W * 2 - 1, 1 - e.clientY / Hh * 2); NR.setFromCamera(nq, camera); return NR; };
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      H.touch(); const k = H.waiting(), b = H.U.stepNow; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, id: e.pointerId }; try { canvas.setPointerCapture(e.pointerId); } catch { /* a synthetic event */ }
      if (b === 3) H.pouring(true); else if (k === 'open' && ray(e).intersectObject(box, true).length) drag.open = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (drag && H.U.stepNow === 2) { H.rotateIt((e.clientX - drag.x) * (W < 600 ? .016 : .011)); drag.x = e.clientX; }
    });
    const put = (e) => {
      if (!drag) return;
      H.pouring(false);
      const press = e.type === 'pointerup' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y) < 14, s0 = drag;
      drag = null;
      if (!press) return;
      if (s0.open) H.open(); else if (H.U.stepNow === 1 && whirl.raspberryAt(ray(e).ray, e.pointerType === 'touch' ? .3 : .22) >= 0) H.add(0);
      else if (H.U.stepNow >= 4 && ray(e).intersectObject(ribbon, true).length) H.U.knot ? H.untie() : H.tie();
    };
    canvas.addEventListener('pointerup', put);
    canvas.addEventListener('pointercancel', put);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('keydown', (e) => {
      const ok = ['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key);
      if (!ok) return;
      e.preventDefault();
      H.touch();
      const b = H.U.stepNow, drop = e.key === 'Enter' || e.key === ' ';
      if (!drop) { if (b === 2) H.rotateIt(e.key === 'ArrowLeft' ? -.5 : .5); return; }
      if (b === 3 && H.amount() < 6) { H.pouring(true); return; } if (e.repeat) return;
      if (!H.U.open) H.open();
      else if (b >= 1 && b <= 3 && H.amount() >= 6) H.arrange();
      else if (b === 1 || b === 2) H.add(b - 1);
      else if (b === 4) H.tie();
      else if (b === 5) H.untie();
    });
    canvas.addEventListener('keyup', () => H.pouring(false)); canvas.addEventListener('blur', () => H.U.pouring && H.pouring(false));
    const v = new THREE.Vector3();
    window.__page = () => ({ v: H.v, manual: H.manual, waiting: H.waiting(), phase: H.phase() + 1, busy: H.busy, choice: H.choice(), text: H.text(), opened: H.isOpen(), knot: H.isTied(), message: H.message,
      D: { slot: H.D.slot.map((s) => ({ ...s })), o: H.D.o, tie: H.D.tie, lie: H.D.lie, g: [...H.D.g], c: H.D.c, l: H.D.l, fewer: [...H.D.fewer], turn: [...H.D.turn], pour: H.D.pour, text: H.D.text }, greetingCard: { dimension: card.dimension, row: card.row, fits: card.fits }, program: renderer.info.programs.length,
      raspberries: whirl.L[0].JM.map((_, i) => { whirl.raspberrySpot(i, v).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; }), knotXY: (() => { v.copy(ribbon.center).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; })() });
    return {
      resize({ px }) { place(); view = 'ok'; dust.px(px * .27 * 2); },
      update(s) {
        const D = H.update(s, PN.isTyping()), clock = s.live ? s.clock : s.t;
        CLOCK.value = calm ? 0 : 2 * Math.PI * 8 * s.f;
        const w = calm ? 0 : clock;
        box.update(D.o);
        sweets.update(D, w, KM.wide, 0);
        whirl.update(D, w, KM.wide);
        ribbon.update({ k: D.tie, lie: D.lie, clock: w, narrow: KM.narrow, retreat: D.fewer[1] * 1.1 + D.fewer[2] * .12 + D.fewer[3] * .35 });
        card.update({ c: D.c, l: D.l, o: D.o, text: D.text, clock: w, J: KM.J });
        dust.update(s, D, KM.narrow);
        lit.near.intensity = 1.0 * D.over + 1.6 * D.dust;
        KM.update(D.fewer, s.wave, calm, D.o);
        scene.fog.near = KM.distance() + 3.5;
        scene.fog.far = KM.distance() + 19;
        PN.update(s);
        if (s.live) canvas.style.cursor = H.phase() === 2 ? 'grab' : 'pointer';
        camera.getWorldDirection(fk); fk.multiplyScalar(KM.distance() - .35 * D.fewer[1]).add(camera.position);
      },
      focus: () => fk,
    };
  },
});
