// Actions on the canvas: turning the ring, touching a body, wheel, two fingers and vertical drag
import * as THREE from 'three';

const WHOLE = 1.7;   // backward turn that leads to the search, in radians

export function buildDrag({ H, B, lens, bodies, screen }) {
  const canvas = document.getElementById('stage'), point = new Map(), p = new THREE.Vector3(); let drag = null, pinch = 0, spring = 0;
  const atSearch = () => B.v > .8 && B.v < 14.9, inSpace = () => B.v > 19.4 && B.v < 27.6, atResult = () => B.v > 31.6 && B.v < 34.05;

  // ellipse of the lens on the screen: centre and half axes
  function ellipse() {
    const g = lens.group, c = screen(p.set(0, 0, 0).applyMatrix4(g.matrixWorld)); let rx = 0, ry = 0;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, [x, y] = screen(p.set(Math.cos(a) * lens.a, Math.sin(a) * lens.b, 0).applyMatrix4(g.matrixWorld));
      rx = Math.max(rx, Math.abs(x - c[0])); ry = Math.max(ry, Math.abs(y - c[1])); }
    return { x: c[0], y: c[1], rx, ry };
  }
  window.__lens = ellipse;
  const spot = (e, L) => { const x = (e.clientX - L.x) / L.rx, y = (e.clientY - L.y) / L.ry;
    return { r: Math.hypot(x, y), a: Math.atan2(y, x), edge: Math.abs(Math.hypot(x, y) - 1.08) * Math.min(L.rx, L.ry), onHandle: Math.abs(e.clientY - L.y) < 46 && Math.abs(x) > .9 && Math.abs(x) < 1.5 };
    };
  const onRing = (q) => q.edge < 44 || q.onHandle || (q.r > .8 && q.r < 1.35);

  H.turnBy = (d) => {   // positive is clockwise. A backward turn adds up and leads back to the search
    if (!atResult() || H.back) return; H.takeOver(); clearTimeout(spring); H.turned = Math.max(-WHOLE, Math.min(.35, H.turned + d));
    if (H.turned <= -WHOLE + .001) { H.goBack(); return; } spring = setTimeout(springBack, drag ? 1e9 : 1600);
  };
  const springBack = () => { if (H.back) return; const n = () => { if (H.back || drag) return; H.turned *= .86;
      if (Math.abs(H.turned) > .01) requestAnimationFrame(n); else H.turned = 0; }; n(); };

  canvas.addEventListener('pointerdown', (e) => {
    point.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
    if (point.size === 2) { const [a, b] = [...point.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; return; }
    if (inSpace()) { drag = { kind: 'distance', y: e.clientY, d: window.__page().d, moved: 0 }; return; }
    if (!atSearch() && !atResult()) return;
    const L = ellipse(), q = spot(e, L); if (onRing(q)) { clearTimeout(spring); drag = { kind: 'ring', L, a: q.a, gathered: 0 };
      if (atResult()) H.takeOver(); canvas.style.cursor = 'grabbing'; }
    else drag = { kind: 'tap', x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!point.has(e.pointerId)) { if (e.pointerType === 'mouse') { const can = (atResult() || atSearch()) && onRing(spot(e, ellipse()));
        canvas.style.cursor = can ? 'grab' : inSpace() ? 'ns-resize' : ''; } return; }
    point.set(e.pointerId, [e.clientX, e.clientY]);
    if (point.size === 2) { const [a, b] = [...point.values()], m = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (inSpace() && pinch > 0) H.setDistance((H.dUser ?? window.__page().d) + Math.log(m / pinch) * .55); pinch = m; return; }
    if (!drag) return;
    if (drag.kind === 'distance') { const f = drag.y - e.clientY; if (Math.abs(f) > 8 || drag.moved) { drag.moved = 1;
        H.setDistance(drag.d + f / innerHeight * 1.3); } return; }
    if (drag.kind !== 'ring') return;
    const q = spot(e, drag.L); let d = q.a - drag.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; drag.a = q.a;
    if (q.r < .15) return;
    if (atResult()) H.turnBy(d); else if (atSearch() && H.result.length + (H.owned ? 0 : 1)) { drag.gathered += d;
      if (Math.abs(drag.gathered) > .5) { H.moveChoice(Math.sign(drag.gathered)); drag.gathered = 0; } }
  });
  const put = (e) => {
    const held = drag; point.delete(e.pointerId); pinch = 0; drag = null; canvas.style.cursor = '';
    if (!held || e.type === 'pointercancel') { if (held?.kind === 'ring') springBack(); return; }
    if (held.kind === 'ring') { if (atResult()) springBack(); return; }
    if (held.kind === 'tap' && atSearch() && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 14) {   // a touch on a body in the lens
      let most = null; for (const j of bodies()) { if (!j.group.visible) continue;
        const [x, y] = screen(p.copy(j.group.position)), m = Math.hypot(x - e.clientX, y - e.clientY);
        if (m < Math.max(48, 90 * j.f) && (!most || m < most.m)) most = { m, j }; }
      if (most) { H.takeOver(); const i = H.result.indexOf(most.j.o); if (i >= 0) H.select(i);
        } else if (B.v < 4.6) document.getElementById('searchField').focus();
    }
  };
  canvas.addEventListener('pointerup', put); canvas.addEventListener('pointercancel', put);
  addEventListener('wheel', (e) => { if (e.ctrlKey || !inSpace()) return;
    H.setDistance((B.manual && H.dUser !== null ? H.dUser : window.__page().d) - Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1)) * .00055);
    }, { passive: true });
}
