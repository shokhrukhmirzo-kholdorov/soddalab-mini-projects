// Pressing and dragging in the scene: press a slot, drag the block, turn the closed dial to change the day
import * as THREE from 'three';
import { COUNT, STEP, R_SLOT, BLOCK, angle } from './measures.js';
import { DAY, FIRST_DAY, nextFree } from './data.js';

const TAU = Math.PI * 2, step = (x) => x - Math.round(x / TAU) * TAU;
export function controller({ canvas, camera, H, dial, exactState }) {
  const R = new THREE.Raycaster(), N = new THREE.Vector2(), T = new THREE.Plane(), V = new THREE.Vector3(), toTop = new THREE.Vector3(0, 1, 0), ball = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 2.3);
  const ray = (x, y) => { N.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); R.setFromCamera(N, camera); return R.ray; };
  const point = (x, y, h) => { T.set(toTop, -h); return ray(x, y).intersectPlane(T, V) ? { phi: Math.atan2(V.x, V.z), r: Math.hypot(V.x, V.z) } : null; };
  const slot = (phi) => ((Math.round(phi / STEP + 3.5) % COUNT) + COUNT) % COUNT;
  const toScreen = (p) => { V.copy(p).project(camera); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight]; };
  // the hour block under the finger (-1: none)
  const slotTop = (x, y) => { const h = exactState(); if (!h || h.v < 6.8 || h.v > 35 || Math.abs(step(h.turn)) > .05) return -1; const n = point(x, y, .1); return n && n.r > BLOCK.r1 + BLOCK.spread * .6 && n.r < BLOCK.r2 + BLOCK.spread + .15 ? slot(n.phi) : -1; };
  let pressed = null, mouse = null;
  const D = {
    drag: null, over: -1, direction: 1, screen: toScreen,
    slotScreen: (k) => { const a = angle(k); return toScreen(new THREE.Vector3(Math.sin(a) * R_SLOT, 0, Math.cos(a) * R_SLOT)); },
    blockScreen: () => toScreen(dial.mine.position.clone().add(new THREE.Vector3(0, .3, 0))),
    update() {
      const h = exactState(); if (pressed?.slide) H.touch(); if (pressed?.place && D.drag) dragBlock(); H.drag = D.drag; D.over = mouse && !D.drag ? slotTop(...mouse) : -1;
      const c = D.drag ? 'grabbing' : !mouse ? '' : h.canGrab && isNear(...mouse) ? 'grab' : D.over >= 0 && h.v < 27.9 ? 'pointer' : H.v < 3.95 && onDial(...mouse) ? 'grab' : '';
      if (canvas.style.cursor !== c) canvas.style.cursor = c;
    },
  };
  // the block travels above the slot the finger points at; the camera moves away on long drags
  const dragBlock = () => {
    const n = point(...pressed.place, .1); if (!n || n.r < .6) return;
    const k = slot(n.phi), b = H.busy(H.j, H.d), far = Math.abs(step(n.phi - angle(H.choice.h ?? k))) > STEP * 1.4;
    D.drag = { kind: 'block', phi: n.phi, k, targetK: b[k] ? -1 : k, wide: D.drag?.wide || far };
  };
  const isNear = (x, y) => { const [a, b] = D.blockScreen(); return Math.hypot(a - x, b - y) < Math.max(56, Math.min(innerWidth, innerHeight) * .13); };
  const onDial = (x, y) => { const n = point(x, y, 0); return n && n.r < BLOCK.r2 + .3; };

  canvas.addEventListener('pointerdown', (e) => {
    if (pressed) return; const h = exactState(), x = e.clientX, y = e.clientY; if (!h) return;
    pressed = { id: e.pointerId, x, y, slide: false, block: h.canGrab && isNear(x, y), dial: h.v < 3.95 && onDial(x, y), phi0: point(x, y, 0)?.phi ?? 0, old: point(x, y, 0)?.phi ?? 0, turn: 0, slot: slotTop(x, y) };
    if (pressed.block || pressed.dial || pressed.slot >= 0) { H.touch(); try { canvas.setPointerCapture(e.pointerId); } catch { /* a synthetic event */ } }
    mouse = e.pointerType === 'mouse' ? [x, y] : null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const x = e.clientX, y = e.clientY; if (e.pointerType === 'mouse') mouse = [x, y];
    if (!pressed || e.pointerId !== pressed.id) return;
    if (!pressed.slide && Math.hypot(x - pressed.x, y - pressed.y) < 9) return;
    pressed.slide = true;
    if (pressed.block) { pressed.place = [x, y]; H.touch(); dragBlock(); } else if (pressed.dial && exactState().v < 3.95) {                        // turning the dial: one day for every 35 degrees
      const n = point(x, y, 0); if (!n) return; H.touch();
      pressed.turn += step(n.phi - pressed.old); pressed.old = n.phi;
      const d = Math.min(DAY.length - 1, Math.max(0, FIRST_DAY + Math.round(pressed.turn / .61)));
      D.drag = { kind: 'dial', turn: pressed.turn, day: d };
    } else if (pressed.slot >= 0) { const k = slotTop(x, y), b = H.busy(H.j, H.d); D.drag = { kind: 'slot', k, targetK: k >= 0 && !b[k] ? k : -1 }; }
  });
  const put = (e, cancel) => {
    if (!pressed || e.pointerId !== pressed.id) return; const b = pressed, s = D.drag, h = exactState(); pressed = null; D.drag = null; if (cancel) return;
    if (!b.slide) {                                                      // a plain press
      const k = b.slot; if (k >= 0) return void H.clock(k);
      if (h.v < 3.02 && (ray(b.x, b.y).intersectsSphere(ball) || b.dial)) H.equipment(H.choice.j ?? 0);
      return;
    }
    if (s?.kind === 'dial') { D.direction = Math.sign(s.turn) || 1; H.day(s.day); }
    else if (s?.kind === 'slot' && s.k >= 0) H.clock(s.k);
    else if (s?.kind === 'block') {                                     // dropped on a booked slot, it moves on to the next free one
      const q = H.busy(H.j, H.d), t = H.choice.h; const k = q[s.k] ? nextFree(q, s.k) : s.k;
      if (k >= 0 && k !== t) H.clock(k);
      if (q[s.k]) H.warning(s.k);
    }
  };
  canvas.addEventListener('pointerup', (e) => put(e, false)); canvas.addEventListener('pointercancel', (e) => put(e, true));
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  return D;
}
