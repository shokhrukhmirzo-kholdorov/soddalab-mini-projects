// Actions in the scene itself: drag the drop, press a ship, a container or the gate, use the keyboard
import * as THREE from 'three';
import { BERTH, T, GROUND, CONTAINER, SLOT_X, HANG_SPOT, R, place } from './setting.js';

export function buildCue({ B, H, waterDrop, camera, truck, canvas, M }) {
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(); let dragging = false, moved = 0, x0 = 0, y0 = 0, t0 = 0;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', M.stage);
  H.connectMessage((id) => { const e = document.getElementById('message'); if (e) e.textContent = M.message(id, H.amount(B.v)); });
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    dragging = true;
    moved = 0;
    x0 = e.clientX;
    y0 = e.clientY;
    t0 = performance.now();
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    H.u.fast = 0;
    B.touch();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || !e.isPrimary) return;
    const t = performance.now(), dx = e.clientX - x0, dy = e.clientY - y0;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 5) H.drag(dx, dy, (t - t0) / 1000); x0 = e.clientX; y0 = e.clientY; t0 = t;
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => {
    dragging = false;
    canvas.style.cursor = 'grab';
    if (performance.now() - t0 > 90) H.u.fast = 0;
  });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); H.spinBy(d); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { B.touch(); H.backward(); } });
  for (const n of ['pointerdown', 'keydown']) document.querySelector('.panel').addEventListener(n, () => B.touch());
  // distance on the screen, in pixels
  const distance = (b, cam) => { v1.project(cam); return Math.hypot((v1.x - b.x) * innerWidth / 2, (v1.y - b.y) * innerHeight / 2); };

  const pressed = (b) => {
    if (moved > 14) return false; const v = B.v, p = BERTH[H.current.pr], cam = waterDrop.cam;
    if (v <= T.ship + .06) {   // drop: a ripple on the water; hitting a ship opens its berth
      const d = b.ray.direction, q = v2.copy(waterDrop.C).sub(b.ray.origin), t = q.dot(d), r2 = q.lengthSq() - t * t; if (r2 > R * R) return false;
      const n = v1.copy(d).multiplyScalar(t - Math.sqrt(R * R - r2)).add(b.ray.origin).sub(waterDrop.C).normalize(); H.touching(n.x, n.y, n.z);
      let most = 34, ei = -1;
      BERTH.forEach((a, i) => { for (const u of [-.36, -.18, 0, .18, .36]) {
        place(a, a.breadth / 2 + 5, 7, u * a.long + 6, v1);
        const m = distance(b, cam);
        if (m < most) { most = m; ei = i; }
      } });
      if (ei >= 0) H.selectShip(ei); return true;
    }
    if (v > 6.8 && v <= T.cargo + .06) {
      let most = 60, ej = -1;
      p.cargoes.forEach((_, j) => {
        place(p, SLOT_X, GROUND + CONTAINER.h / 2, p.slots[j], v1);
        const m = distance(b, cam);
        if (m < most) { most = m; ej = j; }
      });
      return ej >= 0 && H.selectCargo(ej);
    }
    if (v > 13.2 && v <= T.contents + .06) { place(p, HANG_SPOT.x, HANG_SPOT.y, p.slots[H.current.yk], v1); return distance(b, cam) < 130 && H.contents(); }
    if (v > 27.9 && v <= T.gate + .06) { v1.copy(truck.position); return distance(b, camera) < 190 && H.gate(); }
    return false;
  };
  // where the pressable objects are on the screen (for checks)
  pressed.places = () => {
    const p = BERTH[H.current.pr], e = (cam) => { v1.project(cam); return [Math.round((v1.x + 1) / 2 * innerWidth), Math.round((1 - v1.y) / 2 * innerHeight)]; };
    return {
      ship: BERTH.map((a) => { place(a, a.breadth / 2 + 5, 7, 6, v1); return e(waterDrop.cam); }),
      cargo: p.cargoes.map((_, j) => { place(p, SLOT_X, GROUND + CONTAINER.h / 2, p.slots[j], v1); return e(waterDrop.cam); }),
      suspended: (place(p, HANG_SPOT.x, HANG_SPOT.y, p.slots[H.current.yk], v1), e(waterDrop.cam)),
      truckPos: (v1.copy(truck.position), e(camera)),
    };
  };
  return pressed;
}
