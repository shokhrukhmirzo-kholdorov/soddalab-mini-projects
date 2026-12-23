// Actions on the canvas: dragging a golden plane and pressing the cassette
import * as THREE from 'three';
import { H, B, D, moveEdge, can, touched } from './state.js';
import { timeToX, xToTime } from './sculpture.js';
import { CASSETTE } from './cassette.js';
import { takeMp3 } from './files.js';

export function buildTouching({ canvas, camera, st, planes }) {
  const p = new THREE.Vector3(), ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), o = { over: null };
  const ek = (x, y, z) => { p.set(x, y, z).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  const placeX = (ev, z) => { ray.setFromCamera({ x: ev.clientX / innerWidth * 2 - 1, y: 1 - ev.clientY / innerHeight * 2 }, camera); flat.constant = -z; return ray.ray.intersectPlane(flat, hit) ? hit.x : null; };
  const near = (ev) => {                                  // is the pointer between the front and the back edge of a plane
    if (!planes.showing) return null; let most = null;
    for (const n of ['a', 'b']) {
      const x = timeToX(n === 'a' ? H.A : H.B, H.z.D), q0 = ek(x, st.ky, st.yz)[0], q1 = ek(x, st.ky, -st.yz)[0], lo = Math.min(q0, q1), hi = Math.max(q0, q1);
      const d = Math.max(lo - ev.clientX, ev.clientX - hi, 0) + Math.abs(ev.clientX - q0) * .05; if (d < (ev.pointerType === 'touch' ? 30 : 16) && (!most || d < most.d)) most = { n, d };
    }
    return most?.n ?? null;
  };
  const onCassette = (ev) => {
    if (B.v < D.cassette + 2.6 || B.v > D.goingBack + .6) return false;
    const a = ek(-CASSETTE.w / 2, st.yk + CASSETTE.h / 2, .3), b = ek(CASSETTE.w / 2, st.yk - CASSETTE.h / 2, .3); return ev.clientX > a[0] && ev.clientX < b[0] && ev.clientY > a[1] && ev.clientY < b[1];
  };
  let drag = null, press = null, cursor = '';
  canvas.addEventListener('pointerdown', (ev) => {
    press = [ev.clientX, ev.clientY]; const n = can() && near(ev); if (!n) return; const x = placeX(ev, st.yz); if (x === null) return;
    touched(); H.smooth = null; drag = { n, dx: x - timeToX(H[n], H.z.D) }; H.drag = n; canvas.setPointerCapture(ev.pointerId); ev.preventDefault();
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (drag) { const x = placeX(ev, st.yz); if (x !== null) moveEdge(drag.n, xToTime(x - drag.dx, H.z.D)); return; }
    o.over = can() ? near(ev) : null; const c = o.over ? 'ew-resize' : onCassette(ev) ? 'pointer' : ''; if (c !== cursor) canvas.style.cursor = cursor = c;
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (ev) => {
    const s = drag; drag = null; H.drag = null; if (!s && n === 'pointerup' && press && Math.hypot(ev.clientX - press[0], ev.clientY - press[1]) < 12 && onCassette(ev)) takeMp3(); press = null;
  });
  canvas.addEventListener('pointerleave', () => { o.over = null; });
  return Object.assign(o, { ek });
}
