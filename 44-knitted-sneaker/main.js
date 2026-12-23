// Sneaker knitted in mid-air: a size finder page
import { runScene, attachPanel } from '../shared/engine.js';
import { buildControls } from './controls.js';
import { TOTAL, GATE } from './times.js';
import { buildState } from './state.js';
import { buildPanel } from './panel.js';
import { buildAction } from './actions.js';
import { buildEvent } from './events.js';
import { putCamera } from './camera.js';
import { ENVIRONMENT } from './hall.js';
import { commonPart } from './sneaker.js';

const B = buildControls({ total: TOTAL, gates: GATE }), H = buildState(B),
  lite = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).get('quality') === 'lite';
const U = commonPart(lite), A = buildAction({ B, H }), P = buildPanel({ B, H, action: A, ringQuantity: U.rings.length });
A.connect(P); P.update(0, {});

// the free space for the 3D view: outside the panel and the heading
const place = () => { P.tallOl(); const w = innerWidth, h = innerHeight, r = P.panel.getBoundingClientRect(), t = P.root.querySelector('.top').offsetHeight,
  upright = P.upright; return upright ? { upright, x0: 0, x1: w, y0: t, y1: h - P.most } : { upright, x0: 0, x1: r.left, y0: t, y1: h }; };
attachPanel({ center() { const j = place();
  return { x: (j.x0 + j.x1) / 2 / innerWidth, y: (j.y0 + j.y1) / 2 / innerHeight, w: (j.x1 - j.x0) / innerWidth, h: (j.y1 - j.y0) / innerHeight };
  } });

await runScene({
  total: TOTAL, cover: 25.6, background: 0xb9a48f, environment: ENVIRONMENT, exposure: .98,
  cam: { halfw: 1.95, dist: 10, mintg: .2, near: .5, far: 60, parallax: [.22, .12] },
  bloom: [.20, .45, 1.6], dof: { power: .8, max: .008 }, color: { vignette: .20, contrast: .16, saturation: 1.04, grain: .012, aberration: 0 },
  shadow: 'always', warmup: [2, 7, 10.6, 13.4, 19, 22.6, 24.5, 26.2, 29.8, 32.5, 34.8],

  async build({ THREE, scene, camera, Q, renderer }) {
    scene.fog = new THREE.Fog(0xb9a48f, 13, 30);
    const V = buildEvent({ scene, U, Q, lite }), c = new THREE.Vector3(); let J = place(), narrow = J.upright;
    A.connectStage(document.getElementById('stage'));
    const arrange = (e, p, k, dx = 0, dy = 0, left = false) => {
      if (k > .01) { c.copy(p).project(camera); const w = e.offsetWidth, h = e.offsetHeight;
        let x = (c.x + 1) / 2 * innerWidth + dx - (left ? w : 0), y = (1 - c.y) / 2 * innerHeight + dy - h / 2;
        x = Math.min(J.x1 - w - 8, Math.max(J.x0 + 8, x));
        y = Math.min(J.y1 - h - 8, Math.max(J.y0 + 8, y));
        P.arrange(e, x, y, k);
        } else P.arrange(e, 0,
        0, 0);
    };
    window.__page = () => ({ v: B.v, manual: B.manual, waiting: B.waiting, stepBlock: P.counter(), eu: H.eu(), recommendation: H.recommendation(), choice: H.U.choice,
      cart: H.U.cart.map((x) => ({ ...x })), quantity: H.U.quantity, twisting: A.twisting(), ...V.measurement(), shader: renderer.info.programs.length });
    return {
      update(s) {
        const v = B.update(s); A.frame(s); const h = H.stage(s);
        P.update(v, s);
        if (narrow) { J.y1 = innerHeight - P.ph; if (camera.view) { camera.view.offsetY = (.5 - (J.y0 + J.y1) / 2 / innerHeight) * camera.view.fullHeight; camera.updateProjectionMatrix(); } }
        putCamera(camera, v, narrow, s.wave, (J.x1 - J.x0) / (J.y1 - J.y0)); camera.updateMatrixWorld();
        V.update(v, s, h, { narrow, twisting: A.twisting() });
        const mark = V.marks(v, h, narrow);
        P.parts.forEach((e, i) => { const b = mark.part[i]; arrange(e, b.p, b.k, narrow ? (i === 1 ? -66 : 0) : b.dx, 0, narrow ? b.leftT : b.leftSide); });
        P.measure.forEach((e, i) => { const b = mark.measure[i]; if (e.textContent !== b.m) e.textContent = b.m; e.classList.toggle('long', b.long);
          arrange(e, b.p, b.k, -e.offsetWidth / 2, narrow || J.y1 < 500 ? -4 : 22); });
      },
      focus: () => V.focus,
      resize() { J = place(); narrow = J.upright; },
    };
  },
});
