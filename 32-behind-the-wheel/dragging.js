// Input of the visitor: mouse wheel, swipes with inertia, keyboard. In the wheel chapter turning the wheel opens it too.
import * as THREE from 'three';

export function buildDragging({ canvas, B, camera, center, select, selected }) {
  const closed = () => { if (selected() >= 0) select(-1); };
  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (Math.abs(d) > 2) closed();
    B.drag(Math.max(-240, Math.min(240, d)) * .0062);
  }, { passive: false });

  let p = null;
  const _v = new THREE.Vector3();
  // center and radius of the wheel on the screen (only in the wheel chapter)
  const discScreen = () => {
    if (B.v < 9.6 || B.v > 14.4) return null;
    _v.copy(center).project(camera);
    const uz = camera.position.distanceTo(center);
    return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight, r: .36 / uz * camera.projectionMatrix.elements[5] / 2 * innerHeight };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (p || (e.pointerType === 'mouse' && e.button)) return;
    const d = discScreen(), m = d ? Math.hypot(e.clientX - d.x, e.clientY - d.y) : 0;
    p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, fast: 0, circle: !!d && m < d.r * 1.15 && m > d.r * .12, shifted: false };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!p || e.pointerId !== p.id) return;
    if (!p.shifted) {
      if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8) return;
      Object.assign(p, { shifted: true, x: e.clientX, y: e.clientY, t: e.timeStamp });
      B.holdingOn = true; closed(); canvas.style.cursor = 'grabbing'; return;
    }
    let d = null;
    if (p.circle) {   // clockwise is forward
      const q = discScreen();
      if (!q) p.circle = false;
      else {
        let a = Math.atan2(e.clientY - q.y, e.clientX - q.x) - Math.atan2(p.y - q.y, p.x - q.x);
        if (a > Math.PI) a -= Math.PI * 2;
        if (a < -Math.PI) a += Math.PI * 2;
        d = a * 1.5;
      }
    }
    d ??= -(e.clientY - p.y) / innerHeight * 8.5;
    const dt = Math.max(1, e.timeStamp - p.t) / 1000;
    p.fast = p.fast * .6 + d / dt * .4; p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp;
    B.drag(d);
  });
  const finish = (e) => {
    if (!p || e.pointerId !== p.id) return;
    const q = p; p = null; B.holdingOn = false; canvas.style.cursor = '';
    if (q.shifted && e.timeStamp - q.t < 90 && Math.abs(q.fast) > .6) B.push(q.fast * .75);
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);

  const STEP = { ArrowDown: .9, ArrowRight: .9, ArrowUp: -.9, ArrowLeft: -.9, PageDown: 4, PageUp: -4 };
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') return closed();
    const head = e.key === ' ' && !e.target.closest?.('button');
    if (e.key === 'Home' || e.key === 'End') B.goTo(e.key === 'Home' ? 0 : 99);
    else if (e.key in STEP || head) B.drag(head ? (e.shiftKey ? -3 : 3) : STEP[e.key]);
    else return;
    closed(); e.preventDefault();
  });
}
