// Dragging: moves time in the mechanism and strap steps, turns the watch everywhere else. The arrow keys work too
const bound = (x, a, b) => Math.min(b, Math.max(a, x));

export class Dragging {
  constructor({ canvas, B, MEX, PULL }) {
    Object.assign(this, { x: 0, y: 0, tx: 0, ty: 0, yx: 0, v: 0, B, held: null });
    const interval = () => (B.v > 4.6 && B.goal < MEX[1] ? MEX : B.v > 21.4 && B.goal < PULL[1] ? PULL : null);
    const drag = (R, d) => B.goTo(bound(Math.max(R[0], B.goal) + d * (R[1] - R[0]), R[0], R[1] + .02));
    canvas.addEventListener('pointerdown', (e) => { if (e.button) return; this.held = { x: e.clientX, y: e.clientY, R: interval(), shifted: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } });
    canvas.addEventListener('pointermove', (e) => {
      const p = this.held; if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.shifted += Math.hypot(dx, dy); if (p.shifted < 6) return;
      if (p.R) { drag(p.R, (dx + (p.R === PULL ? dy : 0)) / (Math.min(innerWidth, innerHeight) * .62)); return; }
      B.touch(); const k = 3.4 / Math.min(innerWidth, innerHeight); this.ty += dx * k; this.tx = bound(this.tx + dy * k, -1.1, 1.1);
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { this.held = null; });
    canvas.addEventListener('keydown', (e) => {
      const K = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!K) return; e.preventDefault(); const R = interval();
      if (R) { drag(R, (K[0] + K[1]) * .08); return; } B.touch(); this.ty += K[0] * .22; this.tx = bound(this.tx + K[1] * .16, -1.1, 1.1);
    });
  }
  update(v, dt) {
    const free = this.B.manual && v > 28.6 && v < 34.3;   // the finished watch stays where it was turned, at other times it turns back
    if (!free && !this.held) { const D = Math.PI * 2, nearest = Math.round(this.ty / D) * D, q = 1 - Math.exp(-dt * 1.8); this.ty += (nearest - this.ty) * q; this.tx -= this.tx * q; }
    const q = 1 - Math.exp(-dt * 9); this.x += (this.tx - this.x) * q; this.y += (this.ty - this.y) * q; this.yx = Math.sin(this.y);
  }
}
