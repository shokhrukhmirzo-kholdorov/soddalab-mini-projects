// Dragging the clock ring and pressing the envelope. A finger moving along the ring turns one hour into 15 degrees
import * as THREE from 'three';

export function buildHolding({ H, B, K, I, D, camera, screen, canvas }) {
  const U = { dragging: false, minutes: null }, a = new THREE.Vector3(), ray = new THREE.Raycaster(), q = new THREE.Vector2();
  let grip = null;
  const radius = () => {
    const o = screen(a.set(0, 0, 0)), x = o.x, y = o.y, r = screen(a.set(2.25, 0, 0).applyQuaternion(camera.quaternion));
    return { x, y, r: Math.hypot(r.x - x, r.y - y) };
  };
  const onEnvelope = (x, y) => {
    if (!D.envelope.G.visible || B.v < 30.2 || B.v > 34) return false;
    q.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(q, camera);
    const e = screen(D.envelope.G.position);
    return ray.intersectObject(D.envelope.G, true).length > 0 || Math.hypot(e.x - x, e.y - y) < 40;
  };
  const onGlobe = (x, y) => { const s = radius(); return Math.hypot(x - s.x, y - s.y) < Math.max(90, s.r * 1.25); };
  canvas.addEventListener('pointerdown', (e) => {
    if (grip || e.button > 0) return;
    const k = onEnvelope(e.clientX, e.clientY);
    if (!k && !onGlobe(e.clientX, e.clientY)) return;
    grip = { id: e.pointerId, k, x: e.clientX, y: e.clientY, minutes: K.minutes, r: Math.max(110, radius().r), moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer cannot be captured */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!grip) {
      if (e.pointerType === 'mouse') canvas.className = onEnvelope(e.clientX, e.clientY) ? 'press' : H.s.mark && onGlobe(e.clientX, e.clientY) ? 'grab' : '';
      return;
    }
    if (e.pointerId !== grip.id || grip.k) return;
    const dx = e.clientX - grip.x;
    if (!grip.moved && Math.abs(dx) < 7) return;
    if (!grip.moved) { grip.moved = true; grip.x = e.clientX; if (!H.s.mark) { grip = null; H.takeOver(); return; } }
    U.dragging = true; canvas.className = 'grabbed';
    U.minutes = Math.min(1410, Math.max(0, grip.minutes - (e.clientX - grip.x) / grip.r * 1440 / (Math.PI * 2)));
    H.time(U.minutes);
  });
  const put = (e, cancelled) => {
    if (!grip || e.pointerId !== grip.id) return;
    const b = grip; grip = null; U.dragging = false; U.minutes = null; canvas.className = '';
    if (!cancelled && b.k && Math.hypot(e.clientX - b.x, e.clientY - b.y) < 14) {
      H.save();
      I.say();
    } else if (!cancelled && !b.moved && B.waiting === 'mark') H.markHome();
  };
  canvas.addEventListener('pointerup', (e) => put(e, false)); canvas.addEventListener('pointercancel', (e) => put(e, true));
  return U;
}
