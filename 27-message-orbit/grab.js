// Catching from orbit: press a capsule or drag it to the port, turn the opened model, press the archive capsule
import * as THREE from 'three';
import { T } from './timeline.js';

export function buildHolding({ H, B, KP, camera, port, archivePod, canvas }) {
  const ray = new THREE.Raycaster(), dragPlane = new THREE.Plane(), a = new THREE.Vector3(), n = new THREE.Vector3(),
    pt = new THREE.Vector2();
  let press = null;
  const U = { drag: null, twisting: 0, near: false };
  const toScreen = (p) => {
    a.copy(p).project(camera); return { x: (a.x + 1) / 2 * innerWidth, y: (1 - a.y) / 2 * innerHeight, z: a.z };
  };
  const radius = (p, r) => r * innerHeight / 2 * camera.projectionMatrix.elements[5] / Math.max(
    .1, camera.position.distanceTo(p)
  );
  U.toScreen = toScreen; U.radius = radius;
  const planeHit = (x, y) => {
    pt.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2);
    ray.setFromCamera(pt, camera);
    return ray.ray.intersectPlane(dragPlane, a) ? a.clone() : null;
  };
  function whatAt(x, y) {
    const v = B.v, s = H.s; let most = null, em = 1e9;
    for (const m of [0, 1, 2]) {
      if (!H.arrived(v, m) || s.archived[m] || !KP.K[m].G.visible || (s.chosen === m && v > T.close + .4)) continue;
      const e = toScreen(KP.place[m]), d = Math.hypot(e.x - x, e.y - y),
        r = Math.max(34, radius(KP.place[m], KP.RK) * (KP.openness[m] > .1 ? 2 : 1.25));
      if (e.z < 1 && d < r && d / r < em) { em = d / r; most = m; }
    }
    if (most !== null) return { m: most, port: KP.D.dk[most] > .5 };
    if (archivePod.G.visible && v > 30.5) {
      const e = toScreen(archivePod.G.position);
      if (Math.hypot(e.x - x, e.y - y) < Math.max(40, radius(archivePod.G.position, .6))) return { archive: true };
    } return null;
  }
  const overPort = (x, y) => {
    const e = toScreen(port.M); return Math.hypot(e.x - x, e.y - y) < Math.max(64, radius(port.M, 1.25));
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (press || e.button > 0) return;
    const t = whatAt(e.clientX, e.clientY);
    if (!t) return;
    press = { id: e.pointerId, t, x: e.clientX, y: e.clientY, ox: e.clientX, moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch { canvas.className = 'press'; }
    if (t.m !== undefined && !t.port) {
      camera.getWorldDirection(n);
      dragPlane.setFromNormalAndCoplanarPoint(n, KP.place[t.m]);
      const k = planeHit(e.clientX, e.clientY);
      press.base = KP.place[t.m].clone().sub(KP.D.shift[t.m]);
      press.gap = k ? k.sub(KP.place[t.m]) : new THREE.Vector3();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!press) {
      if (e.pointerType === 'mouse') {
        const t = whatAt(e.clientX, e.clientY), open = t?.port && H.s.shownDetail !== null;
        canvas.className = !t ? '' : open ? 'hold' : t.port || t.archive ? 'press' : 'hold';
      } return;
    }
    if (e.pointerId !== press.id) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) press.moved = true;
    if (!press.moved) return;
    const { t } = press;
    if (t.port) {
      if (H.s.shownDetail !== null && B.v > T.openedNow) {
        H.takeOver(); U.twisting += (e.clientX - press.ox) * .011; canvas.className = 'caught';
      } press.ox = e.clientX;
      return;
    }
    if (t.m === undefined) return;
    const k = planeHit(e.clientX, e.clientY);
    if (!k) return;
    H.takeOver();
    U.drag = t.m;
    U.near = overPort(e.clientX, e.clientY);
    KP.D.held = t.m;
    KP.D.heldPlace.copy(k).sub(press.gap).sub(press.base).clampLength(0, 9);
    canvas.className = 'caught';
  });
  const placed = (e, cancelled) => {
    if (!press || e.pointerId !== press.id) return;
    const { t, moved } = press;
    press = null;
    KP.D.held = null;
    U.drag = null;
    U.near = false;
    canvas.className = '';
    if (cancelled) return;
    if (!moved) {
      if (t.archive) H.activePane('archive'); else if (H.s.shownDetail === null || !t.port) H.dock(t.m);
    } else if (t.m !== undefined && !t.port && overPort(e.clientX, e.clientY)) H.dock(t.m);
  };
  canvas.addEventListener('pointerup', (e) => placed(e, false));
  canvas.addEventListener('pointercancel', (e) => placed(e, true));
  return U;
}
