// Textures drawn on a canvas: the text of a sheet, the atlas of sheets, the citation map, the cover pattern
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { constellation } from './data.js';

export const RATIO = .775;   // sheet width / height
const INK = '#2b2117', SOFT = '#6d5c47';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export function texture(c, color = true) {
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function wrap(g, text, breadth) {
  const q = []; let s = '';
  for (const x of text.split(' ')) { const y = s ? s + ' ' + x : x; if (g.measureText(y).width > breadth && s) { q.push(s); s = x; } else s = y; }
  q.push(s); return q;
}

// One sheet. The same function serves the atlas and the large sheet, so nothing changes in look when the size changes
export function drawSheet(g, x0, y0, w, h, work, lang, number) {
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.translate(x0, y0); g.scale(w / 300, w / 300);
  const H = h / w * 300, r = mulberry32(31 + work.i);
  g.fillStyle = '#efe3cb'; g.fillRect(0, 0, 300, H);
  for (let i = 0; i < 26; i++) { g.fillStyle = r() < .5 ? '#fff6e20c' : '#8a65300a'; g.beginPath(); g.ellipse(r() * 300, r() * H, 20 + r() * 70, 14 + r() * 50, r() * 3, 0, 7); g.fill(); }
  g.textBaseline = 'alphabetic'; g.fillStyle = SOFT; g.font = '600 12px Georgia, serif';
  if (number) g.fillText('№ ' + number, 24, 44); g.textAlign = 'right'; g.fillText(String(work.year), 276, 44); g.textAlign = 'left';
  g.fillStyle = INK; g.font = '700 23px Georgia, serif'; let y = 76;
  for (const s of wrap(g, work[lang], 252).slice(0, 4)) { g.fillText(s, 24, y); y += 27; }
  g.fillStyle = SOFT; g.font = 'italic 13px Georgia, serif'; g.fillText(work.author, 24, y); y += 13;
  g.fillStyle = '#a98a55'; g.fillRect(24, y, 44, 1.6); y += 19;
  // lines of text: dashes as long as words
  g.fillStyle = '#4a3b2ab0';
  for (let k = 0; y < H - 24; y += 9.4, k++) {
    if (k % 9 === 8) { y += 4; continue; }
    let x = 24; const end = k % 9 === 7 ? 120 + r() * 90 : 276;
    while (x < end - 6) { const q = Math.min(end - x, 7 + r() * 22); g.fillRect(x, y, q, 1.9 + r() * .7); x += q + 4; }
  }
  g.restore();
}
export function buildAtlas(works, lang, columns, rows, breadth) {
  const kw = Math.floor(breadth / columns), kh = Math.floor(kw / RATIO), [c, g] = canvas(kw * columns, kh * rows);
  works.forEach((m, k) => drawSheet(g, (k % columns) * kw, Math.floor(k / columns) * kh, kw, kh, m, lang, m.own ? m.i + 1 : 0));
  return texture(c);
}
export class LargeSheet {   // the sharp sheet of the selected work: its contents change
  constructor(breadth) { [this.c, this.g] = canvas(breadth, Math.round(breadth / RATIO)); this.tex = texture(this.c); this.id = -1; }
  lay(work, lang) { if (this.id === work.i) return; this.id = work.i; drawSheet(this.g, 0, 0, this.c.width, this.c.height, work, lang, work.own ? work.i + 1 : 0); this.tex.needsUpdate = true; }
}

// Citation map: R = line and star, G/R = opening order (0..1), B = soft glow
export class Map {
  constructor(breadth = 1024) { [this.c, this.g] = canvas(breadth, breadth); this.tex = texture(this.c, false); this.id = -1; }
  lay(id) {
    if (this.id === id) return; this.id = id;
    const { g } = this, N = this.c.width, T = constellation(id), R = N * .44, X = (p) => N / 2 + p.x * R, Y = (p) => N / 2 - p.y * R, color = (o) => `rgb(255,${Math.round(o * 250)},0)`, dense = Math.min(1, Math.sqrt(14 / T.nodes.length) + .25);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter';
    T.P.forEach((p, k) => {
      const q = N * (k ? .062 : .15) * p.k * dense, n = g.createRadialGradient(X(p), Y(p), 0, X(p), Y(p), q); n.addColorStop(0, 'rgb(0,0,150)');
      n.addColorStop(.35, 'rgb(0,0,46)'); n.addColorStop(1, 'rgb(0,0,0)');
      g.fillStyle = n; g.fillRect(X(p) - q, Y(p) - q, q * 2, q * 2);
    });
    g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
    T.P.forEach((p, k) => {
      if (!k) return; const o = T.P[T.parent[k]], n = g.createLinearGradient(X(o), Y(o), X(p), Y(p)); n.addColorStop(0, color(T.order[T.parent[k]]));
      n.addColorStop(1, color(T.order[k]));
      g.strokeStyle = n; g.lineWidth = N * .0031; g.beginPath(); g.moveTo(X(o), Y(o)); g.lineTo(X(p), Y(p)); g.stroke();
    });
    T.P.forEach((p, k) => {
      g.fillStyle = color(T.order[k]); const q = N * .0145 * p.k * dense; g.beginPath(); g.arc(X(p), Y(p), q, 0, 7); g.fill();
      if (k && p.k < .85) return;   // works with many citations are eight-pointed stars
      for (let a = 0; a < 8; a++) { const b = a * Math.PI / 4, l = q * (a % 2 ? 2 : 4.2); g.beginPath(); g.moveTo(X(p) + Math.cos(b) * l, Y(p) + Math.sin(b) * l); g.lineTo(X(p) + Math.cos(b + 1.57) * q * .3, Y(p) + Math.sin(b + 1.57) * q * .3); g.lineTo(X(p) - Math.cos(b + 1.57) * q * .3, Y(p) - Math.sin(b + 1.57) * q * .3); g.fill(); }
    });
    this.tex.needsUpdate = true;
  }
}

// The gilded pattern on the cover: a double border, corner flowers, a circle around the map
export function coverPatternOf(W = 1024, H = 1336) {
  const [c, g] = canvas(W, H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  g.lineWidth = 9; g.strokeRect(46, 46, W - 92, H - 92); g.lineWidth = 3.5; g.strokeRect(66, 66, W - 132, H - 132);
  g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H / 2, W * .405, 0, 7); g.stroke(); g.lineWidth = 1.6; g.beginPath();
  g.arc(W / 2, H / 2, W * .425, 0, 7); g.stroke();
  for (let a = 0; a < 72; a++) { const b = a / 72 * Math.PI * 2, q = a % 6 ? .431 : .442; g.beginPath(); g.moveTo(W / 2 + Math.cos(b) * W * .425, H / 2 + Math.sin(b) * W * .425); g.lineTo(W / 2 + Math.cos(b) * W * q, H / 2 + Math.sin(b) * W * q); g.stroke(); }
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    g.save(); g.translate(sx > 0 ? 74 : W - 74, sy > 0 ? 74 : H - 74); g.scale(sx, sy);
    for (const m of [0, 1]) {
      g.save(); if (m) g.transform(0, 1, 1, 0, 0, 0); g.lineWidth = 5;
      g.beginPath(); g.moveTo(6, 6); g.bezierCurveTo(70, 10, 120, 34, 118, 70); g.bezierCurveTo(116, 98, 78, 96, 82, 70);
      g.bezierCurveTo(84, 56, 102, 60, 98, 72); g.stroke();
      g.beginPath(); g.moveTo(60, 12); g.bezierCurveTo(100, 4, 150, 18, 164, 8); g.stroke();
      for (const [x, y, q, b] of [[96, 26, 17, .5], [134, 26, 13, .2], [58, 40, 15, .95], [140, 62, 9, .7]]) { g.beginPath(); g.ellipse(x, y, q, q * .38, b, 0, 7); g.fill(); }
      g.restore();
    }
    g.beginPath(); g.arc(30, 30, 10, 0, 7); g.fill(); g.beginPath(); g.ellipse(62, 62, 24, 9, .785, 0, 7); g.fill(); g.restore();
  }
  return texture(c, false);
}
