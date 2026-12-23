// The Box That Fell Up: a floating warehouse, the direction of gravity, placing a box by dragging, the cube and the log
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { buildSky, SUN } from './sky.js';
import { buildWarehouse, cellFront } from './warehouse.js';
import { buildBox, buildMarks } from './markers.js';
import { film, freshH, TOTAL } from './film.js';
import { Live } from './live.js';
import { buildPanel } from './panel.js';
import { SCREEN } from './shots.js';
import { ease } from '../shared/utils.js';

const V = THREE.Vector3, SOFT = matchMedia('(prefers-reduced-motion: reduce)').matches;
// with reduced motion, the large moves of the camera and the building are more than twice as slow
const slow = (v) => 1 - .58 * Math.max(ease(15.6, 16.4, v) * (1 - ease(19, 19.6, v)), ease(27.6, 28.3, v) * (1 - ease(30.8, 31.4, v)), ease(34.8, 35.3, v) * (1 - ease(37.3, 38, v)));
await runScene({
  total: TOTAL, cover: 21.4, background: 0x9cc3f0, environment: false, exposure: 1,
  cam: { halfw: 3.35, dist: 10, mintg: .46, near: .12, far: 400, parallax: SOFT ? false : [.10, .06] },
  bloom: [.26, .5, 1.5], dof: { power: .2, max: .009 }, color: { vignette: .16, contrast: .20, saturation: 1.10, grain: .012, aberration: .004 }, warmup: [1, 11.6, 21, 29.6, 32.6],
  async build({ scene, camera, renderer, Q, lang }) {
    const sky = buildSky(renderer, scene, Q.low ? 512 : 1024); scene.environmentIntensity = .66; scene.fog = new THREE.Fog(0x7fb0ea, 14, 130);
    const day = new THREE.DirectionalLight(0xfff0d8, 3.1); day.position.copy(SUN).multiplyScalar(24); day.castShadow = true; day.shadow.mapSize.setScalar(Q.shadow); day.shadow.bias = -.0004; day.shadow.normalBias = .025; day.shadow.radius = 2.4;
    Object.assign(day.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 6, far: 46 }); scene.add(day, new THREE.HemisphereLight(0xdfeaff, 0xaebbd4, .34));
    const hall = buildWarehouse(scene, Q), box = buildBox(scene), mark = buildMarks(scene), F = freshH(), J = new Live();
    let H = F, v = 0, started = false, manual = false, old = 0, filmFace = -1, W = 1, Hh = 1, place = { x0: 0, y0: 0, x1: 1, y1: 1 }, D = null;
    const placement = () => {   // the space the panel leaves; the center of the scene moves to its middle
      W = innerWidth; Hh = innerHeight; SCREEN.upright = W / Hh < .8; SCREEN.low = Hh < 500 && W > 640; if (!P) return; const phone = W <= 640, low = Hh < 500 && !phone, ph = P.left.offsetHeight; if (phone) P.root.style.setProperty('--q', ph + 'px');
      place = phone ? { x0: 0, x1: W, y0: 50, y1: Hh - ph - 118 } : low ? { x0: 236, x1: W, y0: 40, y1: Hh - 92 } : { x0: 312, x1: W, y0: 56, y1: Hh - 60 };
      camera.setViewOffset(W, Hh, W / 2 - (place.x0 + place.x1) / 2, Hh / 2 - (place.y0 + place.y1) / 2, W, Hh);
    };
    const c = new V(), n = new V(), canvas = renderer.domElement, touch = () => { if (!manual) { manual = true; J.take(F, old); } J.touch(); };
    let P = null; P = buildPanel(lang, {
      touch, cell(i) { touch(); J.toCell(i); }, undo() { touch(); J.undo(); }, turn(d) { touch(); J.turn(d); P.lay(J.M.gravity().charCodeAt(0) - 65); }, cube() { touch(); J.foldCube(); }, card() { touch(); if (J.card) J.openCard(); },
      taking() { touch(); if (J.inCube() || J.isBusy()) return; if (J.M.byHand) J.returnIt(); else J.toCell(J.M.place); },
      face(y) { touch(); if (J.isBusy()) return; if (J.inCube()) J.cubeFace(y.charCodeAt(0) - 65); else J.facing = J.side(y); }, resize: () => placement(),
    });
    P.open(innerWidth <= 640 ? null : 'map'); let phoneWas = innerWidth <= 640;
    const measured = () => { const phone = innerWidth <= 640; if (phone !== phoneWas) { phoneWas = phone; P.open(phone ? null : P.opened() ?? 'map'); } placement(); };   // the panel adapts too when the phone is turned

    // ---------- mouse and finger ----------
    const rayR = new THREE.Raycaster(), ball = new THREE.Sphere(), ray = (e) => { rayR.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / Hh * 2 }, camera); return rayR.ray.clone(); };
    const hits = (r) => { ball.set(H.p, .44 * H.sk.x); return r.intersectsSphere(ball); };
    const isInCell = (r) => { cellFront(J.M.place, 0, H.th, H.f, H.cube, c, n); ball.set(c, .5); return n.dot(r.direction) < 0 && r.intersectsSphere(ball); };
    const zone = (e) => {   // dragging to the edge turns the camera to that wall
      const x = (e.clientX - place.x0) / (place.x1 - place.x0), y = (e.clientY - place.y0) / (place.y1 - place.y0), q = J.facing;
      if (q === 'center' || q === 'box') return x < .16 ? 'left' : x > .84 ? 'right' : y < .13 ? 'top' : y > .87 ? 'low' : null;
      return (q === 'left' && x > .86) || (q === 'right' && x < .14) || (q === 'top' && y > .86) || (q === 'low' && y < .14) ? 'center' : q;
    };
    {
      canvas.addEventListener('pointerdown', (e) => {
        if (D || e.button > 0) return; const r = ray(e), topOf = !!hits(r); touch(); canvas.setPointerCapture(e.pointerId); D = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, kind: 'free', topOf, e };
        if (J.inCube()) D.kind = 'cube'; else if (topOf && J.grab(r)) { D.kind = 'box'; canvas.classList.add('grab'); }
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!D) { if (e.pointerType === 'mouse') canvas.classList.toggle('plain', !(hits(ray(e)) || H.f > .5)); return; } if (e.pointerId !== D.id) return;
        D.e = e; if (D.kind === 'cube') { touch(); J.turnCube((e.clientX - D.x) * .008, (e.clientY - D.y) * .006); } D.x = e.clientX; D.y = e.clientY;
      });
      const end = (e) => {
        if (!D || e.pointerId !== D.id) return; const d = D, dx = e.clientX - d.x0, dy = e.clientY - d.y0; D = null; canvas.classList.remove('grab');
        if (d.kind === 'box') { if (e.type === 'pointercancel') J.above = -1; return J.putting(); } if (e.type === 'pointercancel') return;
        if (d.kind === 'cube') { if (Math.hypot(dx, dy) < 9 && J.f > .95 && isInCell(ray(e))) J.openCard(); return; }
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) { J.turn(dx > 0 ? 1 : -1); P.lay(J.M.gravity().charCodeAt(0) - 65); }
      };
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
      addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyR') { if (e.repeat) return; touch(); J.turn(e.shiftKey ? -1 : 1); P.lay(J.M.gravity().charCodeAt(0) - 65); } else if (e.key === 'Escape') { touch(); if (J.card) J.openCard(); else J.returnIt(); }
      });
    }
    // where the mouth of a cell is on the screen (d: below it)
    const screen = (i, d = 0, side = 0) => {   // on the ceiling and the floor the tag goes to the side, on an upright phone to the left
      const lower = place.y1 - (SCREEN.low ? 18 : W <= 640 ? 0 : 88), edge = { ...place, y1: lower, x1: SCREEN.low && H.card ? W - 244 : place.x1 }, take = (dy, dx) => { cellFront(i, .02, H.th, H.f, H.cube, c, n); c.y -= dy; c.x += dx; c.project(camera); return { x: (c.x + 1) / 2 * W, y: (1 - c.y) / 2 * Hh, ...edge }; };
      if (d && !side && (SCREEN.upright || manual && H.M.byHand)) {   // on a phone and while dragging the tag is above the cell, or below it when it does not fit
        let y0 = 1e9, y1 = -1e9, x = 0; for (const a of [-.5, .5]) for (const b of [-.5, .5]) { cellFront(i, 0, H.th, H.f, H.cube, c, n, a, b); c.project(camera); const y = (1 - c.y) / 2 * Hh; x += (c.x + 1) / 8 * W; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return { x, y: y0 - 26 < place.y0 + 26 ? y1 + 26 : y0 - 26, ...place };
      }
      cellFront(i, 0, H.th, H.f, H.cube, c, n); if (!d || Math.abs(n.y) < .7) return take(d, side); return take(0, SCREEN.upright ? -1.25 : 1.15);
    };
    window.__page = () => ({ v, manual, waiting: manual ? H.message : null, phase: H.phase, place: H.M.place, byHand: H.M.byHand, k: H.M.k, gravity: H.M.gravity(), f: H.f, th: H.th, card: H.card, taken: manual && J.isBusy(), hint: manual ? J.hint() : -1, above: J.above, facing: J.facing, log: H.M.log.map((j) => ({ ...j })), tally: H.M.tally(), box: H.p.toArray() });
    window.__screen = (i) => { const q = screen(i); return [q.x, q.y]; }; window.__box = () => { c.copy(H.p).project(camera); return [(c.x + 1) / 2 * W, (1 - c.y) / 2 * Hh]; };

    return {
      resize: measured,
      update(s) {
        const dt = Math.min(.06, Math.max(0, s.clock - old)); old = s.clock;
        if (!s.live || !started) { v = s.t; manual = false; started = s.live; }
        else if (manual) { if (D?.kind === 'box') J.drag(ray(D.e), zone(D.e)); H = J.update(s.clock, dt); if (J.isHome()) { manual = false; v = 0; } }
        else v = (v + dt * (SOFT ? slow(v) : 1)) % TOTAL;
        if (!manual) H = film(v, F);
        hall.update(H.th, H.f, H.cube); box.position.copy(H.p); box.quaternion.copy(H.q); box.scale.copy(H.sk); mark.update(H, s.clock);
        camera.position.copy(H.cam); camera.up.set(0, 1, 0); camera.lookAt(H.target); camera.updateMatrixWorld(); sky.update(camera, s.wave(1) * .05);
        if (!manual) {   // in the demo the panel follows the story too
          const y = v < 9 || v > 34 ? 1 : 2, o = W <= 640 ? (v > 24.6 && v < 27.6 ? 'log' : null) : v > 23 && v < 36.6 ? 'log' : 'map'; if (y !== filmFace) { filmFace = y; P.lay(y); } if (P.opened() !== o) P.open(o);
        } else {   // in live mode the map opens the face where the box is or is going
          const y = J.above >= 0 ? J.above >> 4 : J.isBusy() ? J.targetK >> 4 : -1; if (y >= 0 && y !== filmFace) P.lay(y); filmFace = y;
        }
        let ku = null; if (H.cursor) { c.copy(H.cursor.p).project(camera); ku = { x: (c.x + 1) / 2 * W + 6, y: (1 - c.y) / 2 * Hh + 8, k: H.cursor.k, press: H.cursor.press }; }
        if (P.update(H, screen, ku)) placement();
      },
      focus: () => H.p, press: () => false,
    };
  },
});
