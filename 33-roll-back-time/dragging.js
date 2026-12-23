// Dragging in the scene: the roll stays under the finger; a click moves the roll to that place; an open porthole moves instead
export function connectDragging({ canvas, handle, H, roll, P, q, unit }) {
  let work = null; const whereIs = (e) => q(e.clientX, e.clientY);
  const start = (e) => {
    if (e.button || work) return; const [x, y] = whereIs(e); H.touch();
    if (H.holding) work = { id: e.pointerId, kind: 'porthole', x, y, cx: H.U.cx, cy: H.U.cy };
    else { const fx = roll.x(H.E.p, y), ch = roll.A; work = { id: e.pointerId, kind: 'roll', x, y, fx: Math.max(-ch - .1, Math.min(ch + .02, fx)), shifted: false, px: e.clientX, py: e.clientY, t: performance.now(), handle: e.currentTarget === handle }; H.fast = true; }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a synthetic event */ }
    canvas.classList.add('grabbed'); e.preventDefault();
  };
  const drag = (e) => {
    if (!work) return edge(e); if (e.pointerId !== work.id) return; const [x, y] = whereIs(e);
    if (work.kind === 'porthole') { const [bx, by] = unit(); H.portholeDrag(work.cx + x - work.x, work.cy + y - work.y, bx, by); return; }
    if (!work.shifted && Math.hypot(e.clientX - work.px, e.clientY - work.py) < 5) return; work.shifted = true;
    const yy = Math.max(-1, Math.min(1, work.y)), nx = work.handle ? x - roll.handlePlace(H.U.p, yy) : work.fx + x - work.x; H.roll(nx >= roll.A ? 0 : roll.rollAt(nx, yy), .05);
  };
  const end = (e) => {
    if (!work || e.pointerId !== work.id) return; const j = work; work = null; H.fast = false; canvas.classList.remove('grabbed');
    if (j.kind === 'roll' && !j.shifted && !j.handle && e.type === 'pointerup' && performance.now() - j.t < 500) H.roll(j.x > roll.A * .97 ? 0 : roll.rollAt(j.x, j.y), .32);
    else if (j.kind === 'roll' && roll.share(H.U.p) > .97) H.roll(1, .2);        // the edge is reached: the layer rolls up completely
  };
  // when the cursor comes near the right edge, the corner of the floor lifts
  const edge = (e) => { if (e.pointerType === 'touch' || H.holding || e.currentTarget !== canvas) return; const [x] = whereIs(e), a = roll.A, k = Math.min(1, Math.max(0, (x - a * .62) / (a * .3))); if (H.E.p < .125 && (k > .02 || (H.manual && H.U.p < .125 && H.U.p > 0))) H.roll(k * .115, .16); };
  for (const n of [canvas, handle]) { n.addEventListener('pointerdown', start); n.addEventListener('pointermove', drag); for (const h of ['pointerup', 'pointercancel']) n.addEventListener(h, end); }
  canvas.addEventListener('pointerleave', () => { if (!work && H.manual && H.U.p > 0 && H.U.p < .125 && !H.holding) H.roll(0, .25); });
}
