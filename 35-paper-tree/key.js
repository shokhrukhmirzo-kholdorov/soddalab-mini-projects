// The brass key: a solid four-pointed star for a correct code. A wrong character grows an extra tooth on its side, windows open in two wings and the key no longer fits the socket
import * as THREE from 'three';
import { mulberry32, ease } from '../shared/utils.js';
import { STAR, starRadius, toothAngle } from './sizes.js';
import { brassMat, brassShadow } from './materials.js';

const A = STAR - .02, N = 224, THICK = .1, B0 = .3;
// window outline (measured without errors): the inner trace of a star wing; a rim and ribs stay around the center
const CENTER = .16, WINDOWS = [0, Math.PI].map((o) => {
  const L = [], n = 40, D = .62, q = (i) => { const u = i / n * 2 - 1; return Math.sign(u) * u * u * D; };
  for (let i = 0; i <= n; i++) { const t = o + q(i), r = starRadius(t, A) * .71; L.push([Math.cos(t) * r, Math.sin(t) * r]); } for (let i = 12; i >= 0; i--) { const t = o + (i / 6 - 1) * D * .93; L.push([Math.cos(t) * .098, Math.sin(t) * .098]); }
  return { m: [Math.cos(o) * CENTER, 0], L };
});
const shrink = (d, f) => d.L.map((p) => [d.m[0] + (p[0] - d.m[0]) * f, d.m[1] + (p[1] - d.m[1]) * f]);
function engraving() {   // engraving: border, small claws, a twig in the middle. R channel: 1 is shiny relief, 0 is dark recess
  const c = document.createElement('canvas'), S = c.width = c.height = 768, x = c.getContext('2d'), k = S / 2 / A;
  x.fillStyle = '#4a4a4a'; x.fillRect(0, 0, S, S); x.translate(S / 2, S / 2); x.lineCap = 'round'; x.lineJoin = 'round';
  const starPath = (a) => { x.beginPath(); for (let i = 0; i <= 240; i++) { const t = i / 240 * Math.PI * 2, r = starRadius(t, a) * k; x.lineTo(Math.cos(t) * r, Math.sin(t) * r); } x.closePath(); };
  const r = mulberry32(5); starPath(A * .80); x.fillStyle = '#202020'; x.fill(); x.save(); x.clip(); x.fillStyle = '#3a3a3a'; for (let i = 0; i < 2600; i++) x.fillRect((r() - .5) * S, (r() - .5) * S, 2, 2); x.restore();
  x.strokeStyle = '#e8e8e8'; x.lineWidth = 7; starPath(A * .80); x.stroke(); x.lineWidth = 6; starPath(A * .975); x.stroke();
  // curls on the border
  x.strokeStyle = '#d8d8d8'; x.lineWidth = 5;
  for (let i = 0; i < 60; i++) {
    const t = i / 60 * Math.PI * 2 + .02, a = starRadius(t, A * .885) * k, e = i % 2 ? 1 : -1; x.save(); x.translate(Math.cos(t) * a, Math.sin(t) * a); x.rotate(t + Math.PI / 2);
    x.beginPath(); x.arc(-6, e * 2, 9, 0, Math.PI * 1.5, e < 0); x.stroke(); x.beginPath(); x.arc(8, -e * 4, 4, 0, 6.3); x.stroke(); x.restore();
  }
  // twig (its tip points back, not toward +z)
  x.strokeStyle = x.fillStyle = '#f4f4f4'; const leaf = (px, py, a, l) => { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .35, -l * .34, l * .8, -l * .24, l, 0); x.bezierCurveTo(l * .7, l * .22, l * .3, l * .24, 0, 0); x.fill(); x.strokeStyle = '#5a5a5a'; x.lineWidth = 2; x.beginPath(); x.moveTo(l * .15, 0); x.lineTo(l * .85, 0); x.stroke(); x.restore(); };
  x.lineWidth = 8; x.beginPath(); x.moveTo(0, S * .33); x.quadraticCurveTo(-14, S * .05, 0, -S * .27); x.stroke();
  for (const [y, l] of [[.24, 46], [.16, 66], [.07, 92], [-.03, 86], [-.12, 62], [-.20, 42]]) for (const e of [-1, 1]) leaf(e * 2, y * S, -Math.PI / 2 + e * (.95 - y * .5), l);
  leaf(0, -S * .24, -Math.PI / 2, 56);
  // B channel: rises toward the middle of a window (its value decides how far the window is open), G: window border
  const c2 = document.createElement('canvas'); c2.width = c2.height = S; const y = c2.getContext('2d', { willReadFrequently: true }); y.fillStyle = '#000'; y.fillRect(0, 0, S, S); y.translate(S / 2, S / 2); y.lineJoin = 'round'; y.globalCompositeOperation = 'lighten';
  const trail = (d, f) => { y.beginPath(); for (const p of shrink(d, f)) y.lineTo(p[0] * k, p[1] * k); y.closePath(); };
  for (const d of WINDOWS) { trail(d, 1); y.strokeStyle = '#0f0'; y.lineWidth = 16; y.stroke(); for (let i = 60; i > 0; i--) { trail(d, i / 60); y.fillStyle = `rgb(0,0,${Math.round(255 * (B0 + (1 - B0) * (1 - i / 60)))})`; y.fill(); } }
  x.setTransform(1, 0, 0, 1, 0, 0); const a = x.getImageData(0, 0, S, S), b = y.getImageData(0, 0, S, S).data; for (let i = 0; i < b.length; i += 4) { a.data[i + 1] = b[i + 1]; a.data[i + 2] = b[i + 2]; } x.putImageData(a, 0, 0);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
// surface profile: [share from the center, height]; a repeated point is a sharp edge
const PROFILE = [[.02, -.006], [.72, -.006], [.785, .004], [.80, .008], [.96, .008], [.985, .002], [1, -.012], [1, -.012], [1.004, -THICK * .5], [1, -THICK], [1, -THICK], [.02, -THICK]];
export function buildKey(uRay) {
  const G = new THREE.Group(), g = new THREE.BufferGeometry(), M = PROFILE.length, P = new Float32Array(M * (N + 1) * 3), U = new Float32Array(M * (N + 1) * 2), ix = [];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  for (let j = 0; j + 1 < M; j++) if (j !== 6 && j !== 9) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(ix);
  const TH = Array.from({ length: N + 1 }, (_, i) => { const c = Math.floor(i / (N / 4)), u = i / (N / 4) - c, s = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); return (c + s) * Math.PI / 2; });
  for (let j = 0; j < M; j++) for (let i = 0; i <= N; i++) { const q = (j * (N + 1) + i) * 2, r = starRadius(TH[i], A) * PROFILE[j][0]; const o = j < 7 ? 0 : j > 9 ? -3 : null; U[q] = o === null ? -1 : o + .5 + Math.cos(TH[i]) * r / A / 2; U[q + 1] = o === null ? -1 : o + .5 - Math.sin(TH[i]) * r / A / 2; }
  // window walls
  const W = WINDOWS.map((d) => { const n = d.L.length, w = new THREE.BufferGeometry(), I = []; w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); w.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4).fill(-1), 2)); for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2; I.push(a, a + 1, b, b, a + 1, b + 1); } w.setIndex(I); return w; });
  const openU = { value: 0 };
  let old = '';
  G.userData.reshape = (err) => {   // err[i] 0..1: error of character i
    const k = err.map((e) => Math.round(e * 200)).join(); if (k === old) return; old = k;
    const radius = (t) => {
      let r = starRadius(t, A); for (let b = 0; b < 8; b++) if (err[b] > .001) { const d = Math.abs(Math.atan2(Math.sin(t - toothAngle(b)), Math.cos(t - toothAngle(b)))); const e = err[b]; r += e * (.27 * Math.max(0, 1 - d / .40) ** 1.25 - .045 * Math.exp(-(((d - .62) / .2) ** 2))); }
      return r;
    };
    for (let i = 0; i <= N; i++) {
      const r = radius(TH[i]); for (let j = 0; j < M; j++) { const q = (j * (N + 1) + i) * 3; P[q] = Math.cos(TH[i]) * r * PROFILE[j][0]; P[q + 1] = PROFILE[j][1]; P[q + 2] = Math.sin(TH[i]) * r * PROFILE[j][0]; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j < M; j++) { const a = j * (N + 1), b = a + N, v = [0, 1, 2].map((q) => n.array[a * 3 + q] + n.array[b * 3 + q]); for (const i of [a, b]) n.setXYZ(i, ...v); }
    const o = openU.value = ease(.05, .95, Math.max(...err)), f = Math.min(1, Math.max(0, 1 - (1 + (.15 - 1) * o - B0) / (1 - B0)));
    WINDOWS.forEach((d, i) => { const w = W[i].attributes.position; shrink(d, f).forEach((p, j) => { const t = Math.atan2(p[1], p[0]), l = Math.hypot(...p) / starRadius(t, A) * radius(t), x = Math.cos(t) * l, z = Math.sin(t) * l; w.setXYZ(j * 2, x, PROFILE[0][1], z); w.setXYZ(j * 2 + 1, x, -THICK, z); }); w.needsUpdate = true; W[i].computeVertexNormals(); wall[i].visible = o > .001; });
  };
  const map = engraving(), mat = brassMat({ color: 0xc08a40, r: .36, variety: 1, map, uniforms: { uRay, openU } }); mat.envMapIntensity = 1.9; const pl = new THREE.Mesh(g, mat); pl.castShadow = pl.receiveShadow = true; pl.frustumCulled = false; pl.customDepthMaterial = brassShadow(map, openU); G.add(pl);
  const wall = W.map((w) => { const o = new THREE.Mesh(w, mat); o.receiveShadow = true; o.frustumCulled = false; G.add(o); return o; });
  // handle: a turned shaft with rings
  const pr = [[0, -.02], [.15, -.02], [.155, .0], [.15, .02], [.125, .03], [.118, .05], [.135, .065], [.138, .085], [.12, .1], [.082, .115], [.07, .14], [.066, .2], [.075, .5], [.09, .95], [.1, 1.2], [.13, 1.24], [.135, 1.29], [.1, 1.34], [.075, 1.42], [.095, 1.7], [.12, 1.95], [.09, 2.15], [.05, 2.25], [.11, 2.38], [.13, 2.5], [.1, 2.62], [0, 2.68]].map((p) => new THREE.Vector2(...p));
  const d = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(150).map((p) => (p.x = Math.max(0, p.x), p)), 40), brassMat({ color: 0xb07a34, r: .36 })); d.scale.set(.46, .72, .46); d.position.set(0, .012, -.235); d.castShadow = true; G.add(d); G.userData.thick = THICK; G.userData.brass = d.material;
  G.userData.reshape(new Array(8).fill(0)); return G;
}
