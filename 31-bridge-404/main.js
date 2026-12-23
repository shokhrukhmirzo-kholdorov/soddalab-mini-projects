// A bridge to the lost page: a robot left on a 404 page finds the right lesson and builds a path to it over a cable
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { buildSky, buildClouds, buildCurtain, SUN } from './sky.js';
import { buildWorld } from './world.js';
import { buildRobot } from './robot.js';
import { buildServo } from './servo.js';
import { buildObjects } from './object.js';
import { buildWorkshop } from './workshop.js';
import { buildCable, buildHook } from './cable.js';
import { buildCableCase } from './cablestate.js';
import { buildBridge, pathShare } from './bridge.js';
import { buildMagnifier, OPEN_BUTTON } from './magnifier.js';
import { buildCamera } from './camera.js';
import { buildPanel } from './panel.js';
import { Assemble, time } from './materials.js';
import { pose, MAGNIFIER, TILT, SLANTED, walk, D0, D1 } from './pose.js';
import { Stream, state, lensTarget, filmAngle, filmText, TOTAL, IDS } from './state.js';
import { search } from './catalog.js';
import { ISLAND, HOME, ease, lerp } from './place.js';

const V = THREE.Vector3,
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
await runScene({
  total: TOTAL,
  cover: 25.4,
  background: 0x9fb0cf,
  environment: false,
  exposure: 1,
  cam: { halfw: 2.6, dist: 10, mintg: 0.37, near: 0.12, far: 400, parallax: [0.1, 0.06] },
  bloom: [0.3, 0.55, 1.35],
  dof: { power: 0.22, max: 0.0065 },
  color: { vignette: 0.1, contrast: 0.16, saturation: 1.1, grain: 0.012, aberration: 0.004 },
  warmup: [1, 6.4, 13, 19, 24.5, 32],
  async build({ scene, camera, renderer, Q, lang }) {
    const sky = buildSky(renderer, scene, Q.low ? 512 : 768);
    scene.fog = new THREE.Fog(0xa3aecb, 15, 78);
    scene.fog.color.setRGB(0.42, 0.48, 0.66);
    scene.environmentIntensity = 0.62;
    const day = new THREE.DirectionalLight(0xffe0b4, 3.6),
      air = new THREE.HemisphereLight(0xcfdcff, 0x8a7c78, 0.45),
      bulb = new THREE.PointLight(0xffa24c, 0, 7, 1.7),
      glowLight = new THREE.PointLight(0xff8a2a, 0, 5, 1.8);
    scene.add(day, day.target, air, bulb, glowLight);
    day.castShadow = true;
    day.shadow.mapSize.setScalar(Q.shadow);
    day.shadow.bias = -0.0005;
    day.shadow.normalBias = 0.022;
    day.shadow.radius = 2;
    const sc = day.shadow.camera;
    const world = buildWorld(scene, Q),
      rob = buildRobot(scene),
      servo = buildServo(),
      over = buildWorkshop(scene, world.uM),
      il = new Assemble();
    scene.add(servo.G);
    buildObjects(scene, world.uM);
    buildHook(il);
    scene.add(il.mesh(world.uM));
    const cable = buildCable(scene),
      kCase = buildCableCase(),
      many = buildBridge(scene),
      magnifier = buildMagnifier(scene, Q),
      cloud = buildClouds(scene, Q, sky),
      curtain = buildCurtain(scene),
      cam = buildCamera(camera);
    const O = new Stream(lang),
      P = buildPanel({ lang, stream: O }),
      hp = pose(state(0), { wave: () => 0 }),
      LN = { c: new V(), p: new V(), f: 40 },
      LH = { c: new V(), p: new V(), f: 40, present: false },
      lit = IDS.map(() => 0),
      a = new V(),
      island = { k: 0, id: 'spool' };
    const title = new THREE.Object3D(),
      nq = new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT, SLANTED, 0, 'YXZ')),
      newView = () => ({ c: new V(), p: new V(), f: 0 });
    over.G.updateMatrixWorld();
    over.lamp[1].applyMatrix4(over.G.matrixWorld);
    let Hs = null,
      oldS = 0,
      soft = 0;

    // ---------- the view in the magnifier: turns to the islands of the matching lessons ----------
    function lens(H, s, dt) {
      const v = H.v,
        live = s.live,
        match = live ? O.match() : search(filmText(v), lang);
      if (live) {
        lensTarget(match, LN);
        const xn = O.text.trim() && !match.length ? 1 : 0,
          k = LH.present ? 1 - Math.exp(-dt * 3.4) : 1;
        LH.present = true;
        LH.c.lerp(LN.c, k);
        LH.p.lerp(LN.p, k);
        LH.f = lerp(LH.f, LN.f, k);
        soft = lerp(soft, xn, k);
      } else {
        const A = lensTarget([], newView()),
          B = lensTarget(search('ser', lang), newView()),
          C = lensTarget(['servo'], newView()),
          k1 = ease(10.7, 11.8, v),
          k2 = ease(15.35, 16.2, v);
        LH.c.copy(A.c).lerp(B.c, k1).lerp(C.c, k2);
        LH.p.copy(A.p).lerp(B.p, k1).lerp(C.p, k2);
        LH.f = lerp(lerp(A.f, B.f, k1), C.f, k2);
        soft = 0;
      }
      const K = magnifier.fewer;
      K.fov = LH.f;
      K.position.copy(LH.p);
      K.position.x += 0.25 * s.wave(2) - 0.3 * Math.sin((v - 5.6) * 1.9) * (1 - H.kL);
      K.lookAt(LH.c);
      K.updateProjectionMatrix();
      K.updateMatrixWorld();
      magnifier.u.uX.value = soft;
      magnifier.ray.value = 1.5 * ease(6.0, 7.0, v) * (1 - ease(8.8, 9.8, v)) * H.magnifier;
      const open = v > 4 && v < 35;
      IDS.forEach((id, i) => {
        if (live) lit[i] += ((open && match.includes(id) ? 1 : 0) - lit[i]) * (1 - Math.exp(-dt * 4));
        else lit[i] = (search('ser', lang).includes(id) ? ease(10.7, 11.5, v) : 0) * (id === 'servo' ? 1 : 1 - ease(15.3, 16, v)) * (1 - ease(34.9, 35.9, v));
        world.rays[i].w = lit[i] * (id === 'servo' ? 1.25 + 0.5 * ease(16, 17, v) : 1.1) * (0.9 + 0.1 * s.wave(12)) * (1 - 0.6 * ease(28, 30, v));
      });
    }
    function lighting(H, rb) {
      const v = H.v,
        yk = ease(27.5, 29.5, v),
        wide = Math.max(H.kO, ease(16, 17.5, v) * (1 - yk));
      bulb.position.copy(over.lamp[1]);
      bulb.intensity = 9 * yk;
      if (v > 21) glowLight.position.set(hp.x + 0.15, hp.y + 0.22, hp.z + 0.85);
      else glowLight.position.copy(title.position).addScaledVector(a.set(0, 0, 1).transformDirection(title.matrixWorld), 0.35);
      glowLight.intensity = 1.3 * ease(23, 23.6, v) * (1 - ease(27.2, 28.4, v)) + 0.9 * H.magnifier * (1 - H.kL);
      const R = lerp(lerp(4.4, 7.4, wide), 3.6, yk),
        g = (R / Q.shadow) * 2;
      a.set(lerp(lerp(0.4, 3.4, wide), hp.x, yk), 1, lerp(lerp(0, -1.6, wide), hp.z, yk));
      if (island.k > 0.01) a.lerp(ISLAND[island.id].p, island.k);
      a.set(Math.round(a.x / g) * g, Math.round(a.y / g) * g, Math.round(a.z / g) * g);
      day.target.position.copy(a);
      day.position.copy(SUN).multiplyScalar(26).add(a);
      if (Math.abs(sc.right - R) > 0.02) {
        Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 4, far: 52 });
        sc.updateProjectionMatrix();
      }
    }
    function draw(H, s, dt) {
      const v = H.v,
        S = H.servo,
        turn = O.servoAngle ?? filmAngle(v),
        watching = s.live && O.B.waiting && v < 5 ? 1 : 0;
      time.value = s.f * Math.PI * 6;
      world.update(s);
      H.glanceX = s.mouse.x * watching;
      H.glanceY = -s.mouse.y * watching;
      pose(H, s, hp);
      rob.put(hp);
      servo.G.position.copy(S.p);
      servo.G.quaternion.copy(S.q);
      servo.G.scale.setScalar(S.o);
      servo.bracket.rotation.y = (-((v > 28 ? turn : 90) - 90) * Math.PI) / 180 + 0.35;
      servo.ring.uE.value = H.linked ? 3.2 + 0.8 * s.wave(18) : 0.25;
      magnifier.put(rob, H.magnifier, MAGNIFIER, TILT, SLANTED, s.f);
      title.position.copy(rob.world(MAGNIFIER.x, MAGNIFIER.y, MAGNIFIER.z, a));
      title.quaternion.copy(rob.G.quaternion).multiply(nq);
      title.updateMatrix();
      title.matrixWorld.copy(title.matrix);
      lens(H, s, dt);
      island.k = O.degree;
      island.id = O.lessonPlace || 'spool';
      cam.put(H, hp, { G: title }, s, dt, calm, island, O.atHome);
      const kh = kCase(H, rob, S),
        d = walk(v),
        rb = d > D0 && d < D1 ? (d - D0) / (D1 - D0) : -1;
      kh.clock = s.clock;
      cable.put(kh);
      cable.u.uE.value = (H.linked ? 0.16 + 0.05 * s.wave(18) : 0.03) * (1 - ease(34, 35.5, v));
      many.update(v > 21 ? H.b : -1, rb, s.f * 12);
      lighting(H, rb);
      sky.u.uB.value = 0.03 * s.wave(1);
      cloud.update(camera, s);
      curtain.update(H.curtain, H.pv, innerWidth / innerHeight);
      world.stone.userData.u.uLang.value = 0.75 + 0.2 * s.wave(4);
      Hs = H;
    }
    // ---------- state for tests ----------
    const screen = (p) => {
        a.copy(p).project(camera);
        return { x: ((a.x + 1) / 2) * innerWidth, y: ((1 - a.y) / 2) * innerHeight, old: a.z < 1 };
      },
      islandScreen = (id) => screen(new V().copy(ISLAND[id].p).setY(ISLAND[id].p.y + 0.6));
    window.__page = () => ({
      v: O.v,
      manual: O.B.manual,
      waiting: O.B.waiting,
      text: O.text,
      match: O.match(),
      pane: P.pane,
      message: O.message,
      X: O.X && { id: O.X.id, x: O.X.x, w: O.X.w, untie: !!O.X.untie },
      linked: Hs.linked,
      magnifier: Hs.magnifier,
      road: pathShare(Hs.b),
      rob: [hp.x, hp.y, hp.z],
      detail: cable.plug.position.toArray(),
      servoAngle: O.servoAngle,
      bracket: servo.bracket.rotation.y,
      lesson: O.lesson,
      degree: O.degree,
    });
    window.__places = () => ({
      robot: screen(new V(hp.x, hp.y + 0.85, hp.z)),
      robotTop: screen(new V(hp.x, hp.y + 1.7, hp.z)),
      robotTag: screen(new V(hp.x, hp.y, hp.z)),
      servo: screen(Hs.servo.p),
      spool: islandScreen('spool'),
      magnifier: screen(title.position),
      panel: P.place(),
    });
    // ---------- pressing the robot, an island or an island in the lens ----------
    const sf = new THREE.Sphere(),
      pl = new THREE.Plane(),
      islandPt = new V(),
      rc = new THREE.Raycaster(),
      n = new V();
    const islandTop = (ray) => {
      let most = 1e9,
        t = null;
      for (const id of IDS) {
        sf.center.copy(ISLAND[id].p).y += 0.55;
        sf.radius = ISLAND[id].r * 0.72;
        const q = ray.intersectSphere(sf, a),
          d = q ? q.distanceTo(ray.origin) : 1e9;
        if (d < most) {
          most = d;
          t = id;
        }
      }
      return t;
    };
    const throughLens = (ray) => {
      n.set(0, 0, 1).transformDirection(title.matrixWorld);
      pl.setFromNormalAndCoplanarPoint(n, title.position);
      const q = ray.intersectPlane(pl, a);
      if (!q) return null;
      title.worldToLocal(q);
      const x = -q.x / OPEN_BUTTON,
        y = q.y / OPEN_BUTTON,
        r = x * x + y * y;
      if (r > 1) return null;
      const k = 0.8 + 0.17 * r * r;
      rc.setFromCamera({ x: x * k, y: y * k }, magnifier.fewer);
      return islandTop(rc.ray);
    };
    return {
      update(s) {
        const dt = Math.min(0.06, Math.max(0, s.clock - oldS));
        oldS = s.clock;
        const H = O.update(s);
        draw(H, s, dt);
        P.update(H, O.v);
      },
      drawMirror(r) {
        magnifier.draw(r, scene, [rob.G, cable.plug]);
      },
      focus() {
        const v = Hs.v;
        if (island.k > 0.5) return islandPt.copy(ISLAND[island.id].p).setY(ISLAND[island.id].p.y + 0.75);
        if (Hs.kL > 0.5) return title.position;
        if (Hs.kO > 0.5 && v < 21.6) return new V(lerp(HOME.x, Hs.n.hit.x, 0.35), 1.2, lerp(HOME.z, Hs.n.hit.z, 0.35));
        return new V(hp.x, hp.y + 0.9, hp.z);
      },
      press(b) {
        const seek = O.v > 4 && O.v < 21.05 && O.pane === 'searching';
        if (seek && Hs.kL > 0.5) {
          const id = throughLens(b.ray);
          if (id) return O.select(id);
        }
        sf.center.set(hp.x, hp.y + 0.95, hp.z);
        sf.radius = 0.8;
        if (b.ray.intersectsSphere(sf)) {
          O.touch();
          O.jumpT = 0;
          return true;
        }
        if (seek) {
          const id = islandTop(b.ray);
          if (id) return O.select(id);
        }
        return false;
      },
    };
  },
});
