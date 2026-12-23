// Mouse and finger: drag the sun along the arc, turn the island from any free spot
import { V3 } from './size.js';
import { sunPlace } from './tally.js';

export function connectCue({ canvas, camera, H, B }) {
  const p = V3(), N = 200, turn = { az: 0, el: 0, targetAz: 0, targetEl: 0 }; let kind = null, head = null, above = false, shifted = false;
  const screen = (w) => { p.copy(w).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, placeAt = (u) => screen(sunPlace(u, p));
  const near = (x, y) => { const q = placeAt(H.E.u); return Math.hypot(q[0] - x, q[1] - y) < Math.max(34, Math.min(innerWidth, innerHeight) * .075); };
  // the point of the arc nearest to the pointer; it does not jump to a branch far from the present place
  const top = (x, y) => { let most = 1e9, u = H.uGoal(); const u0 = u; for (let i = 0; i <= N; i++) { const k = i / N, q = placeAt(k), d = Math.hypot(q[0] - x, q[1] - y) + Math.abs(k - u0) * 90; if (d < most) { most = d; u = k; } } return u; };
  canvas.addEventListener('pointerdown', (e) => {
    if (kind || (e.button ?? 0) > 0) return; shifted = false; kind = near(e.clientX, e.clientY) ? 'sun' : 'island'; head = [e.clientX, e.clientY, turn.targetAz, turn.targetEl, e.pointerId]; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('grab'); if (kind === 'sun') H.grab(true);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!kind) { const y = near(e.clientX, e.clientY); if (y !== above) { above = y; canvas.classList.toggle('onSun', y); } return; }
    if (e.pointerId !== head[4]) return; if (Math.hypot(e.clientX - head[0], e.clientY - head[1]) > 5) shifted = true;
    if (kind === 'sun') { if (shifted) H.moveSun(top(e.clientX, e.clientY)); return; }
    if (shifted) { H.grab(false); turn.targetAz = Math.max(-55, Math.min(55, head[2] - (e.clientX - head[0]) * .22)); turn.targetEl = Math.max(-12, Math.min(22, head[3] + (e.clientY - head[1]) * .12)); }
  });
  const release = (e) => { if (!kind || e.pointerId !== head[4]) return; if (kind === 'sun') H.grab(false); kind = null; canvas.classList.remove('grab'); };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  document.addEventListener('pointerdown', () => { if (B.manual) B.touch(); }, true); addEventListener('keydown', () => { if (B.manual) B.touch(); });
  let oldB = 0;
  return {
    turn, placeAt, screen, wasDragged: () => shifted, active: () => kind, above: () => above || kind === 'sun',
    update(dt, clock, live) {
      if (!live) { turn.az = turn.el = turn.targetAz = turn.targetEl = 0; return; } const b = H.phase(); if (b !== oldB && kind !== 'island') { turn.targetAz = turn.targetEl = 0; } oldB = b; if (!B.manual) turn.targetAz = turn.targetEl = 0;
      const e = 1 - Math.exp(-dt * (B.manual ? 9 : 2)); turn.az += (turn.targetAz - turn.az) * e; turn.el += (turn.targetEl - turn.el) * e;
    },
  };
}
