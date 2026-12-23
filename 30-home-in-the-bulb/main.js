// The home inside the lamp: one room, and in the bulb inside it the same room again
import { runScene, THREE } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildControls } from './playback.js';
import { TOTAL, GATE, ringShown, stepAt } from './script.js';
import { buildState } from './state.js';
import { buildPanel } from './panel.js';
import { hourText } from './texts.js';
import { buildCamera } from './camera.js';
import { buildRoom, buildBrightness, shaderWarmup } from './assembly.js';
import { U } from './material.js';
import { hourColors, OU } from './sky.js';
import { QU, CHANDELIER } from './chandelier.js';
import { GU, LAMP } from './bulb.js';
import { WHITE } from './airflow.js';
import { connectWinding } from './ring-drag.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, PAR = [.03, .02], TAU = Math.PI * 2;
// calm mode: the camera does not fly, the place changes behind a curtain: [time of the change, moment shown]
const CROSS_SECTION = [[12.2, 7.5], [22.2, 17.5], [29.8, 26.8], [36.9, 33]], calmTime = (v) => { for (const [t, q] of CROSS_SECTION) if (v < t) return q; return .3; };

await runScene({
  total: TOTAL, cover: 26.9, background: 0x0b0806, exposure: 1.05, shadow: true, warmup: [8, 18, 25.5, 33],
  cam: { halfw: 2, dist: 10, mintg: .36, near: .02, far: 60, parallax: CALM ? false : PAR },
  bloom: [.3, .55, 1.5], dof: { power: .16, max: .0078 }, color: { vignette: .3, contrast: .12, saturation: .96, grain: .016, aberration: .006 },
  environment: { sky: 0x1a1512, power: .5, soft: .03, cards: [[9, 9, 0x5f86d8, 1.7, -9, 4, -9], [8, 7, 0x4a72c8, 1.3, -13, 3, 2], [4, 4, 0xffb060, 9, 0, 12, 0], [5, 8, 0xc07a3c, 1.1, 11, 3, -4], [16, 10, 0x4a2c18, .8, 3, -10, 2], [10, 6, 0xffcf98, .9, 2, 7, 13]] },

  async build({ scene, renderer, camera, Q, lang, lite }) {
    const low = !!lite, B = buildControls({ total: TOTAL, gate: GATE }), H = buildState(B), P = buildPanel({ lang, H, B }), cam = buildCamera();
    const Y = buildBrightness({ scene, low }), I = shaderWarmup({ scene, renderer, camera, low }); await new Promise((r) => setTimeout(r)); const X = buildRoom({ scene, low, Q, mat: I.mat, sky: I.sky }), pt = V3(), rp = V3(), rq = V3(), rm = V3(); await I.settle(); let D = null, upright = false, E = H.E, kw = 1, kh = 1;
    const winding = connectWinding({ canvas: renderer.domElement, camera, H, ring: X.ring, size: () => [kw, kh], can: () => D && !D.inside && ringShown(B.v) > .9 });
    addEventListener('keydown', () => { if (B.manual) B.touch(); }); document.addEventListener('pointerdown', () => { if (B.manual) B.touch(); });

    // 0 when the point is behind the bulb, 1 when it is in the open
    const t1 = V3(), t2 = V3(), clearView = (o) => { t1.copy(LAMP.m).sub(camera.position); t2.copy(o).sub(camera.position); const u = t2.length(), s = t1.dot(t2.divideScalar(u)); return s > u ? 1 : ease(LAMP.R * .97, LAMP.R * 1.03, Math.sqrt(Math.max(0, t1.lengthSq() - s * s))); };

    window.__page = () => {
      const e = (o) => { const p = o.clone().project(camera); return [(p.x + 1) / 2 * kw, (1 - p.y) / 2 * kh]; }, { bent, R } = X.ring; X.ring.group.updateWorldMatrix(true, true);
      const { room, on, level, targetTemp, clock, preset, applied } = H.display(B.v), ring = [0, .25, .5, .75].map((f) => e(bent.localToWorld(V3(Math.sin(f * TAU) * R, 0, Math.cos(f * TAU) * R))));
      return { v: B.v, manual: B.manual, waiting: B.waiting, stepAt: stepAt(B.v), room, on, level, targetTemp, clock, moment: hourText(clock), preset, applied, indoors: !!D?.inside, glow: E.glow, climate: E.climate, sky: E.clock, uL: U.uL.value, shownRoom: E.shownRoom, swap: E.swap, ring, innermostPx: [...X.inside.px], bulb: D?.inside ? null : e(LAMP.m) };
    };

    return {
      resize({ w, h, ratio }) {
        upright = ratio < 1; kw = innerWidth; kh = innerHeight; const j = P.place(); camera.setViewOffset(kw, kh, (.5 - j.x) * kw, (.5 - j.y) * kh, kw, kh);
        X.inside.resize(w, h); WHITE.uPx.value = h; OU.uMoon.value.x = upright ? -.52 : -.625; OU.uMoon.value.y = upright ? .26 : .27;
      },
      update(s) {
        const v = B.update(s), S = s.clock; if (B.waiting && (H.doneSteps.has(B.waiting) || B.waiting === 'light' && H.x.on)) B.proceed(B.waiting); E = H.update(v, B.dt, S, s.live);
        const kv = CALM ? calmTime(v) : v; D = cam(kv, upright, CALM ? () => 0 : s.wave); if (CALM) P.W.style.opacity = Math.max(0, ...CROSS_SECTION.map(([t]) => 1 - Math.abs(v - t) / .35)).toFixed(2);
        camera.position.copy(D.p); camera.lookAt(D.n); if (Math.abs(camera.zoom - D.zoom) > 1e-5) { camera.zoom = D.zoom; camera.updateProjectionMatrix(); }
        X.inside.primaryIndoors = D.inside; X.inside.rg = D.rg; const pk = D.inside ? .1 * ease(0, 1, .8 - D.gap / LAMP.R * D.rg) : lerp(.03 * ease(.02, .3, D.gap), .1, ease(1.1, 1.9, D.gap)); PAR[0] = pk; PAR[1] = pk * .6;

        // settings -> light. The inner room is drawn from exactly these values too
        const day = hourColors(E.clock), L = Y.update(E, day, s.wave); renderer.toneMappingExposure = lerp(1.7, 1.05, Math.max(day, ease(0, .3, L)));
        QU.uSide.value = E.glow * lerp(.42, 1.1, E.level / 100); QU.uUnfold.value = E.unfold; QU.uFront.value = E.front; QU.uV.value = S * TAU / TOTAL;
        GU.uHaze.value = E.haze; GU.uL.value = L; GU.uBlue.value.copy(OU.uMid.value).multiplyScalar(1.1); GU.uV.value = S * TAU / TOTAL; GU.uShine.value = lerp(-.3, .3, ease(2.3, 4, v)); GU.uMirror.value = D.inside ? 1 : ease(0, .16, D.gap);
        X.inside.planar = D.inside ? 0 : 1 - ease(.12, .3, D.gap); GU.uFlat.value.y = D.focal; X.inside.soft = D.inside ? 0 : (upright ? 4.6 : 4.2) * (v < 28 ? ease(.05, .25, D.gap) : v < 34 ? 1 - ease(28.2, 31, v) : ease(36.2, 37.8, v)); OU.uV.value = S * TAU / TOTAL; OU.uInnermost.value = L; OU.uCool.value = ease(20, 16.5, E.climate); OU.uDome.value = D.inside ? ease(12.6, 14, kv) * (1 - ease(20.6, 22, kv)) * (.35 + L) : 0;
        X.center(E.shownRoom, E.swap);

        // time ring and air flow
        const hk = ringShown(v); X.ring.update(hk, E.clock, upright, .46); U.uGilt.value = hk * (.5 + .5 * L); X.ring.group.updateWorldMatrix(true, true); X.airflow.uHM.copy(X.ring.bent.matrixWorld);
        WHITE.uRing.value = hk; WHITE.uPower.value = E.airflow * (.6 + .5 * L); WHITE.uHead.value = E.flowHead; WHITE.uHot.value = E.hot; WHITE.uV.value = S; X.airflow.update();
        camera.updateMatrixWorld(); const ek = (o) => { o.project(camera); o.x = (o.x + 1) / 2 * kw; o.y = (1 - o.y) / 2 * kh; return o; }, kr = ease(.8, 1, hk), pj = P.place(), receipt = pj.x === .5 ? kw : pj.x * 2 * kw;
        if (kr > 0) ek(rm.setFromMatrixPosition(X.ring.bent.matrixWorld));
        for (let i = 0; i < 12; i++) {
          if (kr <= 0) { P.drawNumeral(i, 0, 0, 0); continue; }
          const b = X.ring.numeral(i, E.clock, rp, rq), tu = clearView(rp); ek(rp); ek(rq); let nx = rq.y - rp.y, ny = rp.x - rq.x; const l = Math.hypot(nx, ny) || 1, y = (nx * (rp.x - rm.x) + ny * (rp.y - rm.y) < 0 ? -1 : 1) / l; nx *= y; ny *= y;
          const u = kh * .012 + 5 + Math.abs(nx) * 13 + Math.abs(ny) * 10, x = rp.x + nx * u, xc = Math.max(15, Math.min(receipt - 15, x)); P.drawNumeral(i, kr * tu * ease(.2, .36, b) * ease(20, 12, Math.abs(x - xc)), xc, rp.y + ny * u);
        }
        X.ring.point(pt).project(camera); P.timeLabel(ease(.85, 1, hk), (pt.x + 1) / 2 * kw, (1 - pt.y) / 2 * kh, hourText(B.manual ? H.x.clock : E.clock)); P.update(v, E);
      },
      focus: () => D.focal,
      press(b) {                                          // pressing the bulb or the chandelier: the light
        if (winding.busy()) return false; const n = D.inside ? pt.set(CHANDELIER.x, CHANDELIER.y - .22, CHANDELIER.z) : LAMP.m, r = D.inside ? .36 : LAMP.R * (kw < 900 ? 1.25 : 1.1);
        if (b.ray.distanceToPoint(n) > r) return false; H.light(); return true;
      },
    };
  },
});
