// Endless portfolio: a museum of arches with one project in each. The title is edited in place, the frame and the picture adapt to it
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { buildMuseum, INTERVAL, HOLE } from './museum.js';
import { buildSky } from './sky.js';
import { buildPool } from './pool.js';
import { buildPhoto, ORDER } from './photo.js';
import { Frame } from './frame.js';
import { buildShell, buildMarks, buildDust } from './shell.js';
import { uber, uPhase } from './materials.js';
import { Stream, TOTAL, filmText } from './state.js';
import { buildStructure } from './structure.js';
import { buildCamera } from './camera.js';
import { buildPanel } from './panel.js';
import { ease, lerp } from '../shared/utils.js';

const V = THREE.Vector3,
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  SUN = new V(-0.5, 0.8, 0.62).normalize();
// reflections and soft light: blue sky, warm walls, turquoise water
function environment(e, card) {
  e.add(
    new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x6fa3cf, side: THREE.BackSide })),
  );
  card(40, 40, 0x8fb9dc, 1.5, 0, 15, 0);
  card(16, 18, 0xd07a5c, 1.05, -13, 1, -3);
  card(16, 18, 0xd07a5c, 0.85, 13, 1, -3);
  card(30, 14, 0xd98c6c, 0.9, 0, -1, -15);
  card(40, 40, 0x2b7f84, 0.8, 0, -14, 0);
  card(7, 6, 0xfff0d2, 9, -8, 12, 9);
  card(3, 12, 0xffffff, 4.5, 11, 5, 8);
  card(20, 5, 0xe9c0a2, 1.0, 0, 3, 16);
  card(9, 1.6, 0x4a2a20, 0.6, 0, 0.5, 14);
}
await runScene({
  total: TOTAL,
  cover: 26.2,
  background: 0xb9d3e4,
  environment,
  exposure: 0.98,
  cam: { halfw: 2.35, dist: 10, mintg: 0.37, near: 0.12, far: 260, parallax: calm ? false : [0.16, 0.09] },
  bloom: [0.3, 0.55, 1.55],
  dof: { power: 0.16, max: 0.005 },
  color: { vignette: 0.14, contrast: 0.16, saturation: 0.98, grain: 0.01, aberration: 0.003 },
  warmup: [2, 7.4, 13, 26.2, 32],
  async build({ scene, camera, renderer, Q, lang }) {
    scene.environmentIntensity = 0.62;
    scene.fog = new THREE.Fog(0xd6c3c0, 16, 95);
    const day = new THREE.DirectionalLight(0xffe6c8, 3.0),
      air = new THREE.HemisphereLight(0xd6e4f5, 0xd09a86, 1.0),
      bulb = new THREE.PointLight(0xffb45e, 0, 6, 1.6);
    scene.add(day, day.target, air, bulb);
    day.target.position.set(0, 1.5, -1.5);
    day.position.copy(SUN).multiplyScalar(24).add(day.target.position);
    day.castShadow = true;
    day.shadow.mapSize.setScalar(Q.shadow);
    day.shadow.bias = -0.0004;
    day.shadow.normalBias = 0.025;
    day.shadow.radius = 2.4;
    Object.assign(day.shadow.camera, { left: -9, right: 9, top: 9.5, bottom: -7.5, near: 4, far: 46 });
    const mz = buildMuseum(scene, Q),
      sky = buildSky({ top: 0x2f7fcf, horizon: 0xcfe2ee, sun: SUN, cloud: 0.8 }),
      water = buildPool(scene, Q, SUN);
    scene.add(sky.m);
    water.u.uFog.value.copy(scene.fog.color);
    water.u.uFz.value.set(16, 74);
    const mat = uber(),
      mark = buildMarks(mat, 4),
      photo = buildPhoto(renderer, scene.environment, Q),
      px = Q.name === 'cinema' ? 1 : Q.low ? 0.5 : 0.75;
    mz.G.add(mark.G);
    const A = new Frame(mat, photo, Q, [Math.round(2048 * px), Math.round(1024 * px)]),
      B = new Frame(mat, photo, Q, [Math.round(2048 * px), Math.round(1024 * px)]),
      shell = buildShell(mat),
      dust = buildDust(Q);
    A.G.add(shell.G);
    scene.add(A.G, B.G, dust);
    const O = new Stream(lang, calm),
      TZ = buildStructure(),
      cam = buildCamera(camera),
      Pn = buildPanel({ lang, stream: O }),
      lit = [0, 0, 0, 0, 0],
      a = new V();
    let R = null,
      ppu = 200,
      sPpu = 200,
      H = 800,
      warmed = false;
    for (const id of ORDER) photo.take(id);
    photo.replaceWith('courtyard');

    // ---------- choosing an arch ----------
    const archTop = (ray) => {
      // the first arch whose wall was touched; when the ray passes through the middle, the nearest one
      const d = O.interval - Math.floor(O.interval + 1e-6),
        z0 = d * INTERVAL;
      for (let j = 0; j < 4; j++) {
        const z = z0 - j * INTERVAL,
          t = (z - ray.origin.z) / ray.direction.z;
        if (t < 0.3) continue;
        const x = ray.origin.x + ray.direction.x * t,
          y = ray.origin.y + ray.direction.y * t;
        if (y < 0) return j ? -1 : Math.abs(x) < 1.4 ? 0 : -1;
        const inside = Math.abs(x) < HOLE.breadth / 2 && (y < HOLE.shoulder || Math.hypot(x, y - HOLE.shoulder) < HOLE.breadth / 2);
        if (!inside) return Math.abs(x) < 2.15 && y < 5 ? j : -1;
      }
      return 0;
    };
    const number = (j) => (((Math.floor(O.interval + 1e-6) + j) % 4) + 4) % 4;
    const screen = (o, x, y, z) => {
      a.set(x, y, z);
      o.localToWorld(a).project(camera);
      return [((a.x + 1) / 2) * innerWidth, ((1 - a.y) / 2) * innerHeight];
    };
    const box = (o, pt) => {
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (const p of pt) {
        const [x, y] = screen(o, ...p);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    };
    const boardQ = (F) => {
      const p = F.p;
      F.G.updateMatrixWorld(true);
      return box(F.boardG, [
        [-p.L.w / 2, 0, 0.02],
        [p.L.w / 2, 0, 0.02],
        [-p.L.w / 2, p.hp, 0.02],
        [p.L.w / 2, p.hp, 0.02],
      ]);
    };
    const frameQ = (F) => {
      const p = F.p;
      return box(F.G, [
        [-p.W / 2, 0, 0],
        [p.W / 2, 0, 0],
        [-p.W / 2, p.H, 0],
        [p.W / 2, p.H, 0],
      ]);
    };

    function marks(v, s, dt) {
      const film = !O.B.manual,
        over = v < 4.2 && !O.flight ? O.above : -1,
        ray3 = s.live && s.ray && v < 4.1 && !O.flight && Pn.onCanvas ? archTop(s.ray) : -1;
      O.litArch = ray3;
      const d = O.interval - Math.floor(O.interval + 1e-6);
      mz.G.position.z = d * INTERVAL;
      water.u.dragU.value = O.interval * INTERVAL;
      mark.L.forEach((b, j) => {
        const n = number(j),
          m = (over === n && j < 4) || ray3 === j ? 1 : 0,
          f =
            j === 0
              ? Math.max(ease(3.9, 5.2, v) * (1 - ease(9.4, 10.4, v)), film ? ease(2.5, 3.6, v) * 0.34 * (1 - ease(5, 6, v)) : 0)
              : 0;
        b.digit.value = n;
        // while a project is open the sign sinks into the wall and does not hang between the frames
        b.mark.position.z = j ? 0.045 : 0.045 - 0.12 * ease(4.4, 5.4, v) * (1 - ease(35, 36.4, v));
        lit[j] = s.live ? lerp(lit[j], m, 1 - Math.exp(-dt * 9)) : 0;
        const k = O.flight ? 0 : f,
          q = v > 4 && v < 35 && j === 0 ? ease(3.9, 5.2, v) : 1;
        b.ray.uP.value = q;
        b.ray.uK.value = Math.max(lit[j] * 0.75, k);
      });
    }
    window.__page = () => ({
      v: O.v,
      manual: O.B.manual,
      waiting: O.B.waiting,
      id: O.id,
      text: O.text,
      titles: { ...O.titles },
      edit: O.edit && O.edit.which,
      appearance: O.appearance,
      px: O.px,
      flight: !!O.flight,
      message: O.message,
      A: {
        W: R.A.W,
        H: R.A.H,
        hp: R.A.hp,
        x: R.A.x,
        f: R.A.L.f,
        total: R.A.L.total,
        cutOut: R.A.L.cutOut,
        building: R.A.o.building,
        line: R.A.L.Q.map((q) => q.word.map((z) => z.m).join(' ')),
      },
      B: { view: R.B.view, W: R.B.W, hp: R.B.hp, building: R.B.o.building, line: R.B.L.Q.map((q) => q.word.map((z) => z.m).join(' ')) },
      // the blurred background shader that the quality levels of the engine switch does not count
      program: renderer.info.programs.filter((p) => !p.cacheKey.includes('NDOF')).length,
    });
    window.__places = () => ({
      // the inside of the first arch, and the wall of the others that shows through the arch in front
      arch: [0, 1, 2, 3].map((j) => {
        a.set([0, 1.55, 1.5, 1.42][j], j ? 1.2 : 1.6, -j * INTERVAL).project(camera);
        return { x: ((a.x + 1) / 2) * innerWidth, y: ((1 - a.y) / 2) * innerHeight };
      }),
    });
    return {
      resize({ h }) {
        H = h;
        water.resize((h * innerWidth) / innerHeight, h);
        dust.material.uniforms.uPx.value = h;
      },
      update(s) {
        const F = O.update(s),
          v = O.v,
          dt = O.B.dt,
          upright = innerWidth / innerHeight < 0.8;
        uPhase.value = s.f;
        photo.replaceWith(O.id);
        const kr = Pn.cursor(s, F, O),
          place = Pn.place();
        R = TZ.tally({
          v,
          text: O.text,
          seat: O.M.untitled,
          px: s.live ? O.px : null,
          manual: O.B.manual,
          live: s.live,
          dt,
          upright,
          P: photo.P,
          filmText: (x) => filmText(x, lang).text,
          inEdit: O.edit ? O.edit.which : F.write ? 'single' : null,
          cursor: kr.i,
          cursorView: kr.view ? kr.i : -1,
          choice: kr.choice,
        });
        marks(v, s, dt);
        const detail = O.flight ? O.flight.u : 0;
        // the free space is very low (keyboard open on a phone held sideways): the camera moves close to the plaque being written
        const toPlaque = O.edit && (place[3] - place[2]) * innerHeight < 230 ? (O.edit.which === 'wide' ? R.B : R.A) : null;
        ppu = cam.lay(v, R, place, s, { dt, calm, detail, upright, toPlaque });
        sPpu = ((ppu * H) / innerHeight) * (Q.low ? 0.85 : 1.0);
        R.A.ppu = R.B.ppu = sPpu;
        A.lay(R.A);
        B.lay(R.B);
        shell.lay(R.Q);
        bulb.position.set(0, 2.2, 1.0 + 1.2 * R.s.exit);
        bulb.intensity = 5 * R.s.ray + 6 * R.Q.side * (1 - R.s.seam);
        const h = water.u.uH.value;
        h[0].set(0, -0.1, ...R.s.ring);
        h[1].set(R.A.x, R.A.z, 9, 0);
        for (let i = 0; i < 2; i++) {
          const b = s.presses[s.presses.length - 1 - i];
          if (b && b.water) h[2 + i].set(b.water[0], b.water[1], b.age * 1.2, Math.exp(-b.age * 0.9) * 0.8 * Math.min(1, b.age * 5));
          else h[2 + i].w = 0;
        }
        dust.material.uniforms.uF.value = s.f;
        dust.material.uniforms.uK.value = 0.9 * R.s.ray * ease(5, 6, v) + 0.8 * R.e;
        dust.position.set(0, 0, lerp(0.3, 1.2, R.s.exit));
        sky.m.position.copy(camera.position);
        const liveL = s.live && O.isOpen && R.s.lift > 0.97;
        Pn.update({
          v,
          R,
          s,
          boardA: liveL ? boardQ(A) : null,
          boardB: liveL && R.s.sideBySide > 0.9 ? boardQ(B) : null,
          frame: liveL && R.s.sh > 0.97 ? frameQ(R.s.sideBySide > 0.5 ? B : A) : null,
          ppu,
          P: photo.P,
        });
      },
      drawMirror(r, c) {
        if (!warmed && O.v > 31.9) {
          warmed = true;
          photo.warmup(A.rt);
        }
        A.drawPhoto();
        B.drawPhoto();
        r.shadowMap.needsUpdate = true;
        water.mirror(r, c);
      },
      focus() {
        const v = O.v;
        return a.set(0, 1.7, lerp(lerp(0, 1.6, R.s.exit), 0, ease(34.5, 36.4, v))).clone();
      },
      press(b) {
        O.touch();
        if (O.edit) return false;
        if (O.v < 4.1 && !O.flight) {
          const j = archTop(b.ray);
          if (j >= 0) {
            O.open(ORDER[number(j)]);
            return true;
          }
        }
        if (b.ray.direction.y < 0) {
          const t = -b.ray.origin.y / b.ray.direction.y;
          b.water = [b.ray.origin.x + b.ray.direction.x * t, b.ray.origin.z + b.ray.direction.z * t];
          return b.water[1] > -30;
        }
        return false;
      },
    };
  },
});
