// Watermark: a medallion with two equal sides. The number of leaves, twigs and berries comes from the numbers of the record's tree. R relief, G teal tint, B light line
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { R } from './sizes.js';

// right half: [start, two control points, end, thickness, pairs of leaves]; y points up, the circle radius is 1
const BRANCH = [
  [[.05, -.50], [.02, .06], [.40, -.12], [.70, .02], .072, 3], [[.03, -.20], [.05, .26], [.36, .18], [.53, .47], .058, 2],
  [[.02, .06], [-.02, .40], [.20, .42], [.24, .70], .044, 2], [[.07, -.62], [.08, -.24], [.50, -.20], [.68, -.36], .064, 3],
];
const curve = (p, u) => [0, 1].map((i) => { const v = 1 - u; return v * v * v * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u * u * u * p[3][i]; });
const TINT = 'rgb(205,235,0)', TRUNK = 'rgb(235,215,0)', WHITE = 'rgb(90,0,190)';

function half(x, d) {   // one side; the other is the same drawing in a mirror
  const r = mulberry32(d.seed), taken = [], leaves = [], berries = [];
  const leaf = (p, a, l) => {
    const c = [p[0] + Math.cos(a) * l / 2, p[1] + Math.sin(a) * l / 2], detail = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];
    if (Math.hypot(...detail) > .87 || c[0] < l * .20 || taken.some((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) < (l + o[2]) * .285)) return false; taken.push([...c, l]); leaves.push([p, a, l]); return true;
  };
  for (const [a, b, c, e, w, pair] of BRANCH) {
    const j = () => (r() - .5) * .05, P = [a, [b[0] + j(), b[1] + j()], [c[0] + j(), c[1] + j()], [e[0] * lerp(1, d.wide, .5), e[1] * lerp(1, d.tall, .5)]], n = 22;
    for (const [color, q] of [[WHITE, .022], [TRUNK, 0]]) { x.strokeStyle = color; for (let i = 0; i < n; i++) { x.lineWidth = lerp(w, .012, (i / n) ** .7) + q; x.beginPath(); x.moveTo(...curve(P, i / n)); x.lineTo(...curve(P, (i + 1) / n)); x.stroke(); } }
    const side = (u) => { const p = curve(P, Math.max(0, u - .02)), q = curve(P, Math.min(1, u + .02)); return Math.atan2(q[1] - p[1], q[0] - p[0]); }, L = .225 * lerp(1, d.leaf, .8);
    leaf(curve(P, 1), side(1), L * 1.08);
    for (let i = 0; i < pair; i++) for (const s of [1, -1]) { const u = lerp(.94, .40, pair > 1 ? i / (pair - 1) : 0) - (s < 0 ? .07 : 0); leaf(curve(P, u), side(u) + s * (.85 + r() * .15), L * (1 - i * .06)); }
    berries.push([curve(P, .70), side(.70)]);
  }
  for (const [p, a, l] of leaves) {
    x.save(); x.translate(...p); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .22, l * .36, l * .68, l * .30, l, 0); x.bezierCurveTo(l * .68, -l * .30, l * .22, -l * .36, 0, 0);
    x.strokeStyle = WHITE; x.lineWidth = .026; x.stroke(); x.fillStyle = TINT; x.fill(); x.strokeStyle = 'rgb(110,70,200)'; x.lineWidth = .010; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .84, 0); x.stroke(); x.restore();
  }
  berries.slice(0, Math.round(d.flower / 6) + 1).forEach(([p, a]) => { const q = [p[0] + Math.cos(a - 1.57) * .055, p[1] + Math.sin(a - 1.57) * .055]; x.beginPath(); x.arc(...q, .022, 0, 7); x.strokeStyle = WHITE; x.lineWidth = .02; x.stroke(); x.fillStyle = TRUNK; x.fill(); });
}
export function drawWatermark(canvas, d) {
  const S = canvas.width, x = canvas.getContext('2d', { willReadFrequently: true }), k = S / (2 * R + .1) * R;
  x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.save(); x.translate(S / 2, S / 2); x.scale(k, -k); x.lineCap = x.lineJoin = 'round';
  // border: a double circle and petal arcs inside
  x.strokeStyle = 'rgb(120,40,255)'; x.lineWidth = .017; x.beginPath(); x.arc(0, 0, .975, 0, 7); x.stroke(); x.lineWidth = .010; x.beginPath(); x.arc(0, 0, .925, 0, 7); x.stroke();
  x.save(); x.beginPath(); x.arc(0, 0, .925, 0, 7); x.clip(); x.lineWidth = .013; for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * Math.PI * 2; x.beginPath(); x.arc(Math.cos(a) * 1.02, Math.sin(a) * 1.02, .225, 0, 7); x.stroke(); } x.restore();
  for (const s of [1, -1]) {
    x.save(); x.scale(s, 1); half(x, d);
    // roots: from under the trunk to both sides
    for (const [w, h, q] of [[.52, -.60, .040], [.30, -.74, .034]]) { x.beginPath(); x.moveTo(0, -.58); x.quadraticCurveTo(w * .30, h - .10, w, h); for (const [color, e] of [[WHITE, .022], [TRUNK, 0]]) { x.strokeStyle = color; x.lineWidth = q + e; x.stroke(); } } x.restore();
  }
  // trunk: thinner toward the top, one leaf at the tip
  for (const [color, q] of [[WHITE, .014], [TRUNK, 0]]) { x.fillStyle = color; x.beginPath(); x.moveTo(-.17 - q, -.72); x.bezierCurveTo(-.02 - q, -.52, -.045 - q, -.2, -.006 - q, .60); x.lineTo(.006 + q, .60); x.bezierCurveTo(.045 + q, -.2, .02 + q, -.52, .17 + q, -.72); x.quadraticCurveTo(0, -.56, -.17 - q, -.72); x.fill(); }
  x.fillStyle = TINT; x.strokeStyle = WHITE; x.lineWidth = .026; x.beginPath(); x.moveTo(0, .58); x.bezierCurveTo(.085, .66, .07, .77, 0, .85); x.bezierCurveTo(-.07, .77, -.085, .66, 0, .58); x.stroke(); x.fill(); x.restore();
  // softening: no stair steps on the edges of the relief
  const y = document.createElement('canvas'); y.width = y.height = S / 2; const z = y.getContext('2d'); z.imageSmoothingQuality = x.imageSmoothingQuality = 'high'; z.drawImage(canvas, 0, 0, S / 2, S / 2); x.globalAlpha = .6; x.drawImage(y, 0, 0, S, S); x.globalAlpha = 1;
}
export function watermarkTexture(o) { const c = document.createElement('canvas'); c.width = c.height = o; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
