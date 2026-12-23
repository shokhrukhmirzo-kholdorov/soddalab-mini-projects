// Turning the golden time ring with the mouse or a finger
import * as THREE from 'three';

export function connectWinding({ canvas, camera, H, ring, size, can }) {
  const R = new THREE.Raycaster(), TAU = Math.PI * 2; let drag = null, recent = -1e9;
  const cut = (e) => { const [w, h] = size(); R.setFromCamera({ x: e.clientX / w * 2 - 1, y: 1 - e.clientY / h * 2 }, camera); return ring.cut(R.ray); };
  const above = (e) => { if (!can()) return null; const k = cut(e); return k && k.r > .17 && k.r < .36 ? k : null; };
  canvas.addEventListener('pointerdown', (e) => { const k = !drag && above(e); if (!k) return; H.begin(); drag = { a: k.a, clock: H.x.clock, id: e.pointerId, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) { canvas.style.cursor = above(e) ? 'grab' : ''; return; } if (e.pointerId !== drag.id) return; const k = cut(e); if (!k) return;
    const d = ((k.a - drag.a) % TAU + TAU * 1.5) % TAU - Math.PI; drag.a = k.a; drag.clock -= d / TAU * 24; drag.moved += Math.abs(d); canvas.style.cursor = 'grabbing'; if (drag.moved > .012) H.clock(drag.clock, false);
  });
  const put = (e) => { if (!drag || e.pointerId !== drag.id) return; if (drag.moved > .012) { H.clock(drag.clock); recent = performance.now(); } drag = null; canvas.style.cursor = ''; };
  canvas.addEventListener('pointerup', put); canvas.addEventListener('pointercancel', put);
  return { busy: () => !!drag || performance.now() - recent < 150 };
}
