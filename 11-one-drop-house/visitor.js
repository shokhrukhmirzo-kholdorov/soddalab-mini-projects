// What a visitor can do: move the drop, press, scroll, drag, choose a material, use the keyboard
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { STONES, WINDOWS } from './glsl.js';
import { buildInterface } from './interface.js';

const LIMIT = 40, GROUND = 3.9;
export function buildVisitor({ B, F, U, house, camera }) {
  const canvas = document.getElementById('stage'), T = { drop: F.DROP0.clone(), place: new THREE.Vector3(), lean: { x: 0, y: 0 }, gaze: { x: 0, y: 0 } };
  const film = new THREE.Vector3(), mine = new THREE.Vector3(F.DROP0.x, GROUND, F.DROP0.y), target = mine.clone(), old = mine.clone(), plane = new THREE.Plane(), ray = new THREE.Vector3(), box = new THREE.Box3(new THREE.Vector3(-9.8, .8, -5.6), new THREE.Vector3(11, 8.7, 3.2));
  plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, .5, .866), new THREE.Vector3(0, GROUND, 0));
  let ku = 0, mouse = false, yaw = 0, yawN = 0, kb = 0, twistedNow = 0, qx = 0, qy = 0, active = false, view = 0;
  let queued = null;   // a stage pressed while the house folds into a drop: it runs at the start of the loop
  const choice = { stone: 0, pane: 0 }, queue = { stone: null, pane: null };

  // ---------- material: a wave from the old one to the new one ----------
  const put = (kind, i, k) => {
    if (kind === 'stone') { const t = STONES[i]; U['uA' + k].value.set(t.a); U['uB' + k].value.set(t.b); U['uP' + k].value.set(t.kind, t.r); }
    else { const c = new THREE.Color(WINDOWS[i].a); U['uO' + k].value.set(c.r, c.g, c.b, WINDOWS[i].k); }
  };
  const waves = { stone: U.uStoneWave, pane: U.uGlassWave };
  T.select = (kind, i) => {
    B.touch(); if (B.waiting === 'material' || B.v >= 20.9) B.resume('material');
    if (i === choice[kind]) return; if (waves[kind].value < 1) { queue[kind] = i; choice[kind] = i; return; }
    put(kind, current[kind], 0); put(kind, i, 1); waves[kind].value = 0; current[kind] = choice[kind] = i;
  };
  const current = { stone: 0, pane: 0 };
  const original = () => { for (const t of ['stone', 'pane']) { if (current[t] || choice[t]) { put(t, 0, 0); put(t, 0, 1); } current[t] = choice[t] = 0; queue[t] = null; waves[t].value = 1; } };

  // ---------- the main action: every stage has its own ----------
  T.lower = () => { if (B.v > 4.05) return false; return B.resume('inkDrop'); };
  T.enter = () => { if (B.v < 24.6 || B.v > 28.05) return false; B.resume('material'); return B.resume('enter'); };
  T.assemble = () => { if (B.v < 30 || B.v > F.INSIDE + .05) return false; B.resume('enter'); return B.resume('assemble'); };
  T.drag = (d) => { if (d > 0 && B.v <= 4 && B.v + d < 4.6) d = 4.6 - B.v; B.drag(d); };
  T.toPhase = (i) => { B.touch(); if (B.v > F.INSIDE + .03) { queued = i; return; } B.goToAndHold([.6, 3.98, 9, 15, 21, F.INSIDE - .03][i]); };   // the start of each stage: the action from the hint is still ahead
  T.height = (m) => { B.goToAndHold(m > F.HIGH_LIMIT ? 14.98 : 9 + reversed(m / F.state(15).H) * 6); };
  T.swivel = (g) => { B.touch(); if (kb < .5) { yaw = yawN = T.turnAngle; } kb = 1; active = true; twistedNow += Math.abs(g - yawN); yawN = Math.max(-LIMIT, Math.min(LIMIT, g)); if (twistedNow > 8 && B.v > 14.6 && B.v < 21) { B.resume('drag'); B.resume('angle'); } };
  const reversed = (y) => { let a = 0, b = 1; y = Math.min(1, Math.max(0, y)); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (m * m * (3 - 2 * m) < y) a = m; else b = m; } return a; };
  T.angleNow = () => yawN;

  {
    const QUIET_READY = () => window.__state && canvas.isConnected;
    addEventListener('wheel', (e) => { if (!QUIET_READY() || e.ctrlKey) return; e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 500 : 1); T.drag(Math.max(-1.2, Math.min(1.2, d * .0048))); }, { passive: false });
    let p = null;
    canvas.addEventListener('pointerdown', (e) => { p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, axis: null, isTouch: e.pointerType !== 'mouse' }; B.touch(); try { canvas.setPointerCapture(e.pointerId); } catch { /* works without it too */ } });
    canvas.addEventListener('pointermove', (e) => {
      mouse = true; if (e.pointerType === 'mouse' && Math.hypot(e.movementX, e.movementY) > .5) B.touch();
      if (!p || p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (B.v < 4.05) return;
      if (!p.axis) { if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8) return; p.axis = !p.isTouch || B.v > 30.2 || Math.abs(e.clientX - p.x0) > Math.abs(e.clientY - p.y0) ? 'x' : 'y'; if (p.isTouch && B.v > 30.2 && Math.abs(e.clientY - p.y0) > 1.6 * Math.abs(e.clientX - p.x0)) p.axis = 'y'; }
      p.x = e.clientX; p.y = e.clientY; const S = Math.min(innerWidth, 900);
      if (p.axis === 'y') T.drag(-dy * 11 / innerHeight);   // finger up = page moves down
      else if (B.v > 30.2) { B.touch(); qx = Math.max(-.62, Math.min(.62, qx + dx / S * 1.5)); qy = Math.max(-.2, Math.min(.28, qy + dy / S * .8)); }
      else if (B.v > 8.5 && B.v < 28.4) T.swivel((kb > .5 ? yawN : T.turnAngle) - dx / S * 95);
    });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { p = null; });
    addEventListener('keydown', (e) => {
      const a = document.activeElement, busy = a && a !== document.body && a !== canvas, q = e.key;
      if (e.ctrlKey || e.metaKey || e.altKey || (busy && /^(INPUT|SELECT)$/.test(a.tagName))) return;
      const side = q === 'ArrowLeft' ? -1 : q === 'ArrowRight' ? 1 : 0, upright = q === 'ArrowDown' || q === 'PageDown' ? 1 : q === 'ArrowUp' || q === 'PageUp' ? -1 : 0;
      if (side && B.v < 4.05) { B.touch(); mouse = false; ku = Math.max(ku, .001); keyboard.x = Math.max(-9, Math.min(9, (keyboard.goTo ? keyboard.x : T.place.x) + side * .8)); keyboard.goTo = true; } else if (side && B.v > 30.2) { B.touch(); qx = Math.max(-.62, Math.min(.62, qx - side * .1)); } else if (side && B.v > 8.5) T.swivel((kb > .5 ? yawN : T.turnAngle) + side * 5);
      else if (upright) T.drag(upright * (q.startsWith('Page') ? 2.4 : .7)); else if (q === 'Home') T.toPhase(0); else if (q === 'End') T.toPhase(5);
      else if ((q === 'Enter' || q === ' ') && !busy) { if (!(T.lower() || T.enter() || T.assemble())) return; } else return; e.preventDefault();
    });
  }
  const keyboard = { x: 0, goTo: false };
  T.press = (b) => { if (B.v <= 4.05) return T.lower(); if (B.v >= 24.6 && B.v <= 28.05 && b.ray?.intersectsBox(box)) return T.enter(); return false; };
  T.turnAngle = 0;

  T.update = (s, v, w) => {
    if (B.manual && v > 14.2 && v < 15) B.release();   // once at the end, the stage completes by itself
    if (queued !== null && v < 2) { const i = queued; queued = null; T.toPhase(i); }
    const dt = B.dt, e = (k) => 1 - Math.exp(-dt * k), y0 = GROUND + .22 * s.wave(5, .6), m = v < 10 ? ease(2.7, 3.8, v) : 1 - ease(37.7, 38, v);
    film.set(F.DROP0.x + 2.5 * s.wave(6) * (1 - m), y0, F.DROP0.y + 1.3 * s.wave(10) * (1 - m));
    if (!s.live) { T.place.copy(film); if (w >= 4) T.drop.copy(F.DROP0); else T.drop.set(film.x, film.z); T.lean.x = T.lean.y = 0; T.gaze.x = T.gaze.y = 0; T.turnAngle = F.frameAngle(v); kb = 0; original(); return; }
    ku += ((B.manual && w < 4.6 ? 1 : 0) - ku) * e(5); if (ku < .002) ku = 0;
    if (w >= 4) { mine.set(T.drop.x, GROUND, T.drop.y); target.copy(mine); keyboard.goTo = false; }
    else {
      if (mouse && s.ray && s.ray.intersectPlane(plane, ray)) { target.set(Math.max(-9.5, Math.min(9.5, ray.x)), 0, 0); const y = Math.max(3.3, Math.min(6.6, ray.y)); target.y = y; target.z = -(y - GROUND) * .5 / .866 * 2.2; keyboard.goTo = false; }
      else if (keyboard.goTo) target.set(keyboard.x, GROUND, 0);
      mine.lerp(target, e(6.5));
    }
    T.place.lerpVectors(film, mine, ku); if (ku) T.place.y += .12 * s.wave(5, .6); if (w < 4) T.drop.set(T.place.x, T.place.z);
    if (dt > 0) { const q = Math.min(1, dt * 9), vx = (T.place.x - old.x) / dt, vz = (T.place.z - old.z) / dt, cl = (x) => Math.max(-.42, Math.min(.42, x)); T.lean.x += (cl(vx * .035) * +(w < 4) - T.lean.x) * q; T.lean.y += (cl(vz * .035) * +(w < 4) - T.lean.y) * q; } old.copy(T.place);
    // angle: a smooth mix of the demo value and the visitor's own
    if (!B.manual || v < 6 || v > 34) { active = false; twistedNow = 0; } if (active) kb = 1; else kb = Math.max(0, kb - dt / 1.2);
    yaw += (yawN - yaw) * e(9); T.turnAngle = lerp(F.frameAngle(v), yaw * (1 - ease(28.2, 30, v)), ease(0, 1, kb));
    if (v < 29 || v > 34 || !B.manual) { qx *= Math.exp(-dt * 3); qy *= Math.exp(-dt * 3); } T.gaze.x += (qx - T.gaze.x) * e(8); T.gaze.y += (qy - T.gaze.y) * e(8);
    for (const t of ['stone', 'pane']) { if (waves[t].value < 1) waves[t].value = Math.min(1, waves[t].value + dt / 1.7); else if (queue[t] !== null) { const i = queue[t]; queue[t] = null; choice[t] = current[t]; T.select(t, i); } }
    if (!B.manual && w < 15) original();
  };
  T.angle = () => T.turnAngle; T.choice = choice;
  T.ui = buildInterface({ T, B, F });
  T.draw = (s, v, w, h) => { T.ui.update(s, v, w, h); };
  window.__page = () => ({ v: B.v, manual: B.manual, waiting: B.waiting, drop: [T.drop.x, T.drop.y], inkDrop: [T.place.x, T.place.y, T.place.z], angle: T.turnAngle, height: U.uH.value, stone: choice.stone, pane: choice.pane, waves: U.uStoneWave.value, color: '#' + U.uA1.value.getHexString(), paneK: U.uO1.value.w, door: U.uDoor.value, gaze: T.gaze.x, cam: camera.position.toArray(), house: house.visible, front: U.uFront.value });
  return T;
}
