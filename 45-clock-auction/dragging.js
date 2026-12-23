// Actions on the canvas: dragging the lever (it only chooses a price), pressing the lens
import * as THREE from 'three';
import { STRUT, REMOTE, share, angle } from './lever.js';
import { HEAD, MOST } from './auction.js';
import { lerp } from '../shared/utils.js';

export function buildDragging({ B, K, D, camera, canvas }) {
  const R = new THREE.Raycaster(), leverPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -REMOTE.z), a = new THREE.Vector3(), S = { drag: false }; let gap = 0, stage = null;
  const ray = (e) => { R.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera); return R.ray; };
  const screen = (v) => { a.copy(v).project(camera); return { x: (a.x + 1) / 2 * innerWidth, y: (1 - a.y) / 2 * innerHeight, z: a.z }; };
  const turn = (e) => { if (!ray(e).intersectPlane(leverPlane, a)) return null; return Math.atan2(a.x - REMOTE.x - STRUT.x, a.y - REMOTE.y - STRUT.y) * 180 / Math.PI; };
  const ball = () => screen(D.lever.ball(angle(K.priceK, K.lock), K.desk));
  const inGlobe = (e) => { if (K.desk < .9) return false; const s = ball(); return Math.hypot(e.clientX - s.x, e.clientY - s.y) < Math.max(34, innerHeight * .055); };
  const overLot = (e) => { const r = ray(e); return R.intersectObject(D.lot.G, true).length > 0 && !!r; };
  canvas.addEventListener('pointerdown', (e) => {
    stage = { x: e.clientX, y: e.clientY };
    if (B.finished || !inGlobe(e)) return;
    B.touch(); if (B.finished) return;
    // after a bid was sent the lever still starts to move from the place of the price
    S.drag = true; gap = angle((B.unsnapped - HEAD) / (MOST - HEAD), 0) - turn(e); canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (S.drag) { const b = turn(e); if (b !== null && Math.hypot(e.clientX - stage.x, e.clientY - stage.y) > 3) { const n = lerp(HEAD, MOST, share(b + gap)); B.slide(n, n); } return; }
    if (e.pointerType === 'mouse') canvas.style.cursor = !B.finished && inGlobe(e) ? 'grab' : overLot(e) ? 'pointer' : '';
  });
  const put = (e) => {
    if (S.drag) { S.drag = false; canvas.style.cursor = ''; B.unsnapped = B.slider; return; }   // settles on the nearest step
    if (e.type === 'pointerup' && stage && Math.hypot(e.clientX - stage.x, e.clientY - stage.y) < 12 && overLot(e)) B.view(B.appearance === 'lens' ? (B.finished ? 'finale' : 'lot') : 'lens');
    stage = null;
  };
  canvas.addEventListener('pointerup', put); canvas.addEventListener('pointercancel', put);
  S.screen = screen; S.ball = ball;
  return S;
}
