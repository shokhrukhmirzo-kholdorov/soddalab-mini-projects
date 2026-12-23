// Mouse and finger: the needle follows the cursor, a tap adds or removes a stop, a drag changes the order
import { PLACES } from './geo.js';

export function connectPointer({ THREE, camera, B, H, ui, SPOTS }) {
  const K = document.getElementById('stage'), R = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.1), a = new THREE.Vector3(), A = H.action; let press = null;
  const cloth = (e) => {
    R.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera);
    const p = R.ray.intersectPlane(flat, a); return p && Math.abs(p.x) < 6.1 && Math.abs(p.z) < 4 ? [p.x, p.z] : null;
  };
  // distance to the axis of a model: from its base (m) to its top (t)
  const toAxis = (x, y, [ax, ay], [bx, by]) => {
    const dx = bx - ax, dy = by - ay, f = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - dx * f, (y - ay - dy * f) * 1.15);
  };
  // the nearest place: the model itself (its minaret or mountain peak too) or the point where its thread is pinned
  const findPlace = (e, minR = 34) => {
    let y = null, best = 1;
    for (const j of PLACES) {
      const E = SPOTS[j.id], r = Math.max(minR, Math.min(E.r, 150)), q = Math.min(toAxis(e.clientX, e.clientY, E.m, E.t) / r, Math.hypot(e.clientX - E.l[0], e.clientY - E.l[1]) / minR);
      if (q < best) { best = q; y = j.id; }
    }
    return y;
  };
  K.addEventListener('pointermove', (e) => {
    const u = H.ui;
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) { if (!press.drag && press.id && u.plan.includes(press.id)) A.hold(press.id); press.drag = true; }
    if (!B.manual) { if (e.pointerType !== 'mouse') return; A.takeOver(); }
    const p = cloth(e), t = H.ui.unrolled ? findPlace(e) : null; A.cursor(p); B.touch(); ui.above(t);
    K.style.cursor = !H.ui.unrolled || t || H.ui.book ? 'pointer' : 'crosshair';
  });
  K.addEventListener('pointerleave', () => { A.cursor(null); ui.above(null); });
  K.addEventListener('pointerdown', (e) => {
    K.setPointerCapture?.(e.pointerId); A.takeOver(); press = { x: e.clientX, y: e.clientY, id: H.ui.unrolled ? findPlace(e) : null, drag: false }; A.cursor(cloth(e));
  });
  const release = (e, cancelled) => {
    const q = press; press = null; A.hold(null); if (e.pointerType !== 'mouse') { A.cursor(null); ui.above(null); }
    if (!q || cancelled) return; const u = H.ui; if (!u.unrolled) return A.unroll();
    const t = findPlace(e, q.drag ? 44 : 34);
    if (!q.drag) { if (u.book) A.book(); else if (t) A.toggle(t); return; }
    if (!t || t === q.id) return; const from = q.id && u.plan.includes(q.id);
    if (u.plan.includes(t)) { if (from) A.swapStops(q.id, t); } else A.add(t, from ? u.plan.indexOf(q.id) + 1 : undefined);
  };
  K.addEventListener('pointerup', (e) => release(e)); K.addEventListener('pointercancel', (e) => release(e, true));
}
