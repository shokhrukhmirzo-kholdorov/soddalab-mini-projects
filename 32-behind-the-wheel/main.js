// What is behind the wheel: silhouette → liquid silver → iris wheel → tunnel → cabin → separate layers → the whole car again.
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './controls.js';
import { state, calm, cameraKey, NEAR, TOTAL, END } from './path.js';
import { studio, environment } from './studio.js';
import { buildCar } from './car.js';
import { buildLiquid } from './liquid.js';
import { buildTunnel } from './tunnel.js';
import { buildRays } from './rays.js';
import { buildUi } from './ui.js';
import { buildDragging } from './dragging.js';
import { G_OLD, G_R } from './shape.js';

const B = buildControls({ total: TOTAL, end: END }), TG = .27, PARALLAX = [0, 0];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const stretch = (y, m, k) => Math.exp(-Math.pow((y - m) * k, 2));

await runScene({
  total: TOTAL, cover: 7.1, environment, background: 0x050506, exposure: 1.05, dof: false, bloom: [.28, .5, 1.35], pressLife: 3, warmup: [7, 13.4, 24],
  cam: { halfw: .01, dist: 10, mintg: TG, near: .02, far: 40, parallax: PARALLAX },
  color: { vignette: .30, contrast: .14, saturation: 1.04, grain: .018, aberration: .003 },

  async build({ scene, camera, Q, lang }) {
    const st = studio(scene, Q), X = buildCar(scene, Q), S = buildLiquid(Q.low), T = buildTunnel(X.M, X.GG, Q.low), N = buildRays(scene, Q), U = X.M.U;
    scene.add(S.o, T.g); T.place(true); X.toTunnelDuplicate(T.g);

    // selection: the weight of every layer changes smoothly
    let chosen = -1, manualM = 0, upright = 0, flashAt = -9, hovered = -1, focal = 10, h = state(0), black = 0;
    const wU = [0, 0, 0], w = [0, 0, 0], K = new Float64Array(7), C = new Float64Array(7), SK = [0, 0, 0], dir = new THREE.Vector3(), look = new THREE.Vector3();
    const canvas = document.getElementById('stage');
    const select = (i, swap) => {
      B.touch();
      if (i >= 0 && B.v < 28.6) return;
      if (i >= 0 && B.v <= 35.2) B.aim = END;
      chosen = swap && i === chosen ? -1 : i;
    };
    const ui = buildUi({ lang, B, select, value: X.value(lang) });
    buildDragging({ canvas, B, camera, center: new THREE.Vector3(G_OLD, G_R, .9), select, selected: () => chosen });
    window.__page = () => ({ v: B.v, black, cam: camera.position.toArray(), aim: B.aim, manual: B.manual, selected: chosen, w: [...w], open: h.open, carBody: h.carBody, tub: h.tub, coat: h.coat, chapter: h.chapter, real: h.real, flash: flashAt > 0, edge: X.edge(camera), tiny: X.tinyScreen(camera), layer: X.layerScreen(camera) });

    function updateChoice(s, v, dt) {
      if (!s.live) { manualM = 0; chosen = -1; wU.fill(0); } else {
        manualM += ((B.manual ? 1 : 0) - manualM) * (1 - Math.exp(-dt * 4));
        if (v < 28.4 || !B.manual) chosen = -1;
        for (let i = 0; i < 3; i++) wU[i] += ((i === chosen ? 1 : 0) - wU[i]) * (1 - Math.exp(-dt * 3.4));
      }
      for (let i = 0; i < 3; i++) w[i] = lerp(i === 1 ? h.demoChosen : 0, wU[i] * h.carBody, manualM);
      return manualM > .5 ? chosen : h.demoChosen > .02 ? 1 : -1;
    }
    function updateCamera(v) {
      // with reduced motion the close-up fades through black instead of flying
      const still = REDUCED.matches, most = Math.max(...w); if (still) black = Math.max(black, ease(.12, .42, most) * (1 - ease(.58, .88, most)));
      cameraKey(v, upright, K);
      for (let i = 0; i < 3; i++) if (w[i] > 1e-3) {
        const q = still ? +(w[i] > .5) : w[i] * w[i] * (3 - 2 * w[i]);
        for (let j = 0; j < 7; j++) { C[j] = lerp(NEAR.landscape[i][j], NEAR.upright[i][j], upright); K[j] = lerp(K[j], C[j], q); }
      }
      const [x, y, z, az, el, uz, tg] = K;
      dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      camera.up.set(0, 1, 0); camera.position.set(x, y, z).addScaledVector(dir, uz); camera.lookAt(look.copy(camera.position).sub(dir));
      if (Math.abs(camera.zoom - TG / tg) > 1e-6) { camera.zoom = TG / tg; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
      const narrow = h.deepInside || (v > 13 && v < 16), pk = still ? 0 : narrow ? (v < 15.9 ? .02 : v < 21 ? .10 : .055) : Math.min(.55, Math.abs(uz) * .055);
      PARALLAX[0] = pk; PARALLAX[1] = pk * .5; focal = Math.max(.3, Math.abs(uz));
    }

    function update(s) {
      const original = B.update(s); let v = original, kv = original; black = 0;
      if (REDUCED.matches) [v, kv, black] = calm(original, SK);
      h = state(v); const active = updateChoice(s, original, B.dt), age = s.live ? s.clock - flashAt : 9;
      const indoors = h.inCabin * (1 - h.carBody), inTunnel = h.real && v < 21.35;
      U.uGlow.value = st.U.uGlow.value = h.lit; U.uLine.value = h.line; U.uLinePower.value = h.linePower; U.uCoat.value = h.coat; U.uClock.value = v;
      U.uTunnel.value = h.real || v > 13 ? 1 - ease(21, 22, v) : 0; U.uInside.value = Math.max(h.inCabin, .8 * h.tub); U.uPierce.value = !h.real && v > 14.4 ? 1 : 0; U.uClipX.value = inTunnel || U.uPierce.value ? 1.0 : 9;
      U.uHeadlight.value = h.headlight + 1.6 * (stretch(age, .15, 8) + stretch(age, .6, 7)); U.uStop.value = .12 + .75 * h.headlight;
      scene.environmentIntensity = lerp(.045, 1, h.lit) * (1 - .15 * indoors);
      st.U.uWhite.value = Math.sin(v / TOTAL * Math.PI * 2) * 3; st.U.uAmberGlow.value = h.amberGlow; st.U.uRing.value = h.ring; st.U.uFloorX.value = inTunnel ? 1.2 : 99; st.U.uTag.value = lerp(1, .55, h.tub);

      X.update({ v, h, w, active, hovered: s.live ? hovered : -1, st, age }); S.update(v); N.update(v, h, indoors, X.y, Math.max(...w));
      T.g.visible = h.within; if (h.within) T.place(h.real);
      updateCamera(kv);
      if (h.within) T.update(camera, h.spread, v * .55);
      ui.update(original, h, w, active, black);
      if (s.live) {
        const head = !B.holdingOn && s.ray;
        hovered = head && v > 28.8 && !h.end ? X.checkRay(s.ray) : -1;
        if (!B.holdingOn) canvas.style.cursor = hovered >= 0 || (head && v > 21.8 && v < 26.4 && X.tinyRay(s.ray)) ? 'pointer' : v > 9.6 && v < 14.4 ? 'grab' : '';
      }
    }
    return {
      update, focus: () => focal,
      resize(o) { upright = 1 - ease(.62, 1.45, o.ratio); st.resize(o); },
      drawMirror(r, c) { if (B.v < 15.1 || B.v > 21.2) st.drawMirror(r, c); },
      press(b) {
        const v = B.v;
        if (v > 28.8 && v < 33.2) { const i = X.checkRay(b.ray); if (i < 0 && chosen < 0) return false; select(i, true); return true; }
        if (v > 21.8 && v < 26.4 && X.tinyRay(b.ray)) { B.touch(); flashAt = b.clock; return true; }   // the tiny car flashes its headlights and turns around
        const d = X.rayCar(b.ray); if (!d) return false;
        if (v < 4) B.goTo(6.6); else if (v < 9.2 && d === 'carWheel') B.goTo(13); else if (v >= 9.2 && v < 13) B.goTo(13.4); else return false;
        return true;
      },
    };
  },
});
