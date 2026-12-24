// The shapes of the shadow on the wall: a distance field (SDF) texture made from the outlines of a tree and "2027"
import * as THREE from 'three';
import { mulberry32, lerp } from './utils.js';

const N = 512, INF = 1e9;
export const TREE_BOX = 5, YEAR_BOX = 5;          // size of the texture on the wall, in world units

function drawn(draw, blur = 0) {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round'; draw(x);
  if (blur) { const k = document.createElement('canvas'); k.width = k.height = N; const y = k.getContext('2d', { willReadFrequently: true }); y.filter = `blur(${blur}px)`; y.drawImage(c, 0, 0); return y.getImageData(0, 0, N, N).data; }   // rounds the edges
  return x.getImageData(0, 0, N, N).data;
}

function star(x, cx, cy, R, r) {
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  x.closePath(); x.fill();
}

// a natural tree outline: tiers of hanging branches with thin tips, each one shaped like a bent leaf
function drawTree(x) {
  const r = mulberry32(41), cx = N / 2, top = 62, bottom = 384, TIERS = 9;
  x.fillRect(cx - 14, bottom - 50, 28, 160);
  x.beginPath(); x.moveTo(cx, top - 8); x.quadraticCurveTo(cx + 26, bottom - 150, cx + 84, bottom + 4); x.quadraticCurveTo(cx, bottom + 26, cx - 84, bottom + 4); x.quadraticCurveTo(cx - 26, bottom - 150, cx, top - 8); x.fill();
  for (let q = 0; q < TIERS; q++) {
    const h = (q + .5) / TIERS, y0 = top + (bottom - top - 30) * Math.pow(q / TIERS, 1.05), W = 20 + 158 * h, T = 12 + 15 * h;
    for (const side of [-1, 1]) for (const [f, hang] of [[1, .3], [.78, .5], [.54, .66], [.28, .76]]) {
      const w = W * f * (.88 + r() * .24), d = (24 + 62 * h) * (hang + .25) * (.9 + r() * .25), X = cx + side * w, Y = y0 + d, thick = T * (.85 + r() * .4);
      x.beginPath(); x.moveTo(cx - side * 3, y0 - 6); x.bezierCurveTo(cx + side * w * .35, y0 + d * .35, cx + side * w * .7, Y - thick * .55, X, Y);
      x.bezierCurveTo(cx + side * w * .78, Y + thick * .35, cx + side * w * .4, Y + thick * .9, cx - side * 3, y0 + d * .7 + thick); x.closePath(); x.fill();
    }
  }
  star(x, cx, top - 22, 31, 13);
}

// "2027": written flat, then bent into a perspective that grows to the right
function drawYear(x) {
  const K = 1400, c = document.createElement('canvas'); c.width = K; c.height = 400; const y = c.getContext('2d');
  y.fillStyle = '#fff'; y.textAlign = 'center'; y.textBaseline = 'alphabetic'; y.font = '700 480px Arial, Helvetica, sans-serif';
  const e = y.measureText('2027').width; y.setTransform((K - 20) / e, 0, 0, 1.1, K / 2, 388); y.fillText('2027', 0, 0);
  x.imageSmoothingQuality = 'high';
  for (let i = 0; i < 480; i += .5) { const u = i / 480, h = lerp(136, 262, u), t = lerp(404, 372, u), sx = K * Math.pow(u, .82); x.drawImage(c, Math.min(K - 3, sx), 0, 3, 400, 16 + i, t - h, 1.2, h); }
}

// exact Euclidean distance (Felzenszwalb)
function distances(f) {
  const v = new Int32Array(N), z = new Float64Array(N + 1), g = new Float64Array(N), o = new Float64Array(N);
  const line = () => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < N; q++) {
      let s; do { const p = v[k]; s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1);
      v[++k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, j = 0; q < N; q++) { while (z[j + 1] < q) j++; const p = v[j]; o[q] = (q - p) ** 2 + g[p]; }
  };
  for (let x = 0; x < N; x++) { for (let y = 0; y < N; y++) g[y] = f[y * N + x]; line(); for (let y = 0; y < N; y++) f[y * N + x] = o[y]; }
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) g[x] = f[y * N + x]; line(); for (let x = 0; x < N; x++) f[y * N + x] = o[x]; }
  return f;
}
function field(d) {
  const inside = new Float64Array(N * N), outside = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) { const a = d[i * 4 + 3] / 255; inside[i] = a > .5 ? 1e6 : 0; outside[i] = a > .5 ? 0 : 1e6; }
  distances(inside); distances(outside);
  return (i) => (Math.sqrt(outside[i]) - Math.sqrt(inside[i])) / N;   // negative inside the shape
}

export function shadowTexture() {
  const A = field(drawn(drawTree, 2.5)), Y = field(drawn(drawYear, 1.2)), b = new Uint16Array(N * N * 2), H = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = ((N - 1 - y) * N + x) * 2; b[o] = H(A(i)); b[o + 1] = H(Y(i)); }
  const t = new THREE.DataTexture(b, N, N, THREE.RGFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
