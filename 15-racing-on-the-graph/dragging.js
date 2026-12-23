// Dragging on the road itself: the shift of the pointer is projected onto the direction of the road on screen and turned into meters
import * as THREE from 'three';
import { L } from './data.js';

// road(): track of the current lane; spotAt(): distance of the cursor; open(): whether dragging is allowed
export function buildDragging({ canvas, handle, screen, track, spotAt, opened, cursor, ended }) {
  const p = new THREE.Vector3(); let grip = null;
  // the camera follows the cursor, so even in a close shot 1 pixel is at least .3 meters: one drag is enough to get from 640 to 700
  const pointAt = (s) => screen(track().pointAt(s, p));
  const isNear = (e) => {
    const s0 = spotAt(); let d = 1e9;
    for (let s = Math.max(0, s0 - 130); s <= Math.min(L, s0 + 130); s += 6) {
      const [x, y] = pointAt(s); d = Math.min(d, Math.hypot(x - e.clientX, y - 14 - e.clientY));
    }
    return d < 64;
  };
  const begin = (e, el) => {
    if (!opened() || (el === canvas && !isNear(e))) return false;
    const s = spotAt(), a = pointAt(s), b = pointAt(s + 4), kx = (b[0] - a[0]) / 4, ky = (b[1] - a[1]) / 4;   // how many pixels one meter takes
    grip = { x: e.clientX, y: e.clientY, s, kx, ky, kk: Math.max(4, kx * kx + ky * ky) / Math.max(1, .3 * Math.hypot(kx, ky)), moved: false };
    el.setPointerCapture(e.pointerId); return true;
  };
  for (const el of [canvas, handle]) {
    el.addEventListener('pointerdown', (e) => { if (begin(e, el)) e.preventDefault(); });
    el.addEventListener('pointermove', (e) => {
      if (!grip) return; const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
      if (!grip.moved && Math.hypot(dx, dy) < 5) return;
      grip.moved = true; cursor(grip.s + (dx * grip.kx + dy * grip.ky) / grip.kk);
    });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { if (grip?.moved) ended(); grip = null; });
  }
}
