// Coin: raised emblems of the 12 months and a reeded edge. One instanced mesh holds 12 month coins and 12 recounted coins
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { om, std } from './materials.js';

export const TR = .48, TQ = .2;   // radius and thickness of a coin in the jar
const K = 256;
// emblems of the months: January .. December
function drawEmblem(x, i) {
  const c = K / 2, draw = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let j = 2; j < p.length; j += 4) x.quadraticCurveTo(p[j], p[j + 1], p[j + 2], p[j + 3]); x.stroke(); };
  const leaf = (a, b, uz, bu, en = .36) => { x.save(); x.translate(a, b); x.rotate(bu); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(uz * .5, -uz * en, uz, 0); x.quadraticCurveTo(uz * .5, uz * en, 0, 0); x.fill(); x.restore(); };
  const waves = (y, w, n = 3) => { x.beginPath(); for (let j = 0; j <= 40; j++) { const u = j / 40 * 2 - 1; x.lineTo(c + u * w, y + Math.sin(u * n * 3.14) * 8); } x.stroke(); };
  const sun = (y, r, half) => { x.beginPath(); x.arc(c, y, r, half ? Math.PI : 0, Math.PI * 2); x.fill(); const n = half ? 9 : 14; for (let j = 0; j < n; j++) { const a = half ? Math.PI + (j + .5) / n * Math.PI : j / n * 6.283; x.beginPath(); x.moveTo(c + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); x.lineTo(c + Math.cos(a) * r * 1.85, y + Math.sin(a) * r * 1.85); x.stroke(); } };
  const snow = (R) => { for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3 - Math.PI / 2, d = (r, q = 0) => [c + Math.cos(a) * r + Math.cos(a + 1.57) * q, c + Math.sin(a) * r + Math.sin(a + 1.57) * q]; x.beginPath(); x.moveTo(c, c); x.lineTo(...d(R)); for (const e of [.42, .7]) for (const s of [-1, 1]) { x.moveTo(...d(R * e)); x.lineTo(...d(R * (e + .22), s * R * .2)); } x.stroke(); } };
  const mountain = (y) => { x.beginPath(); x.moveTo(c - 72, y); x.lineTo(c - 26, y - 62); x.lineTo(c - 4, y - 32); x.lineTo(c + 22, y - 78); x.lineTo(c + 74, y); x.closePath(); x.fill(); };
  const twig = (n, uz) => { draw(c, c + 72, c - 8, c, c, c - 48); for (let j = 0; j < n; j++) { const y = c + 44 - j * 82 / n; for (const s of [-1, 1]) leaf(c, y, uz * (1 - j * .1), -Math.PI / 2 + s * (1.02 - j * .08)); } leaf(c, c - 38, uz * .9, -Math.PI / 2); };
  [() => snow(76), () => { mountain(c + 26); waves(c + 50, 62); }, () => { draw(c, c + 70, c - 6, c + 20, c, c - 12); leaf(c, c + 12, 74, -.62); leaf(c, c + 12, 74, Math.PI + .62); leaf(c, c - 8, 62, -Math.PI / 2); },
    () => { for (let j = 0; j < 5; j++) { const a = j * 1.2566 - 1.57; x.beginPath(); x.ellipse(c + Math.cos(a) * 40, c + Math.sin(a) * 40, 34, 23, a, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(c, c, 13, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.beginPath(); x.arc(c, c, 8, 0, 7); x.fill(); },
    () => twig(3, 58), () => sun(c, 34), () => { sun(c + 6, 32, true); waves(c + 28, 74); waves(c + 50, 58); }, () => { for (const [y, w] of [[c - 34, 56], [c - 10, 76], [c + 14, 78], [c + 38, 62]]) waves(y, w); },
    () => { leaf(c - 54, c + 56, 156, -.82, .34); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 5; draw(c - 44, c + 46, c, c + 4, c + 46, c - 44); x.globalCompositeOperation = 'source-over'; }, () => { for (let j = -2; j < 3; j++) leaf(c, c + 26, 92 - Math.abs(j) * 16, -Math.PI / 2 + j * .62, .3); draw(c, c + 78, c, c + 50, c, c + 20); },
    () => { mountain(c + 34); draw(c - 58, c + 56, c, c + 44, c + 58, c + 56); }, () => { for (let j = 0; j < 4; j++) { const y = c - 74 + j * 34, w = 24 + j * 14; x.beginPath(); x.moveTo(c, y); x.lineTo(c + w, y + 42); x.lineTo(c - w, y + 42); x.closePath(); x.fill(); } x.fillRect(c - 7, c + 66, 14, 18); }][i]();
}
function satin() {
  const k = document.createElement('canvas'); k.width = K * 4; k.height = K * 3; const x = k.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, k.width, k.height); const b = document.createElement('canvas'); b.width = b.height = K; const y = b.getContext('2d');
  for (let i = 0; i < 12; i++) { y.clearRect(0, 0, K, K); y.fillStyle = y.strokeStyle = '#fff'; y.lineWidth = 11; y.lineCap = y.lineJoin = 'round'; y.globalCompositeOperation = 'source-over'; drawEmblem(y, i); x.save(); x.beginPath(); x.rect((i % 4) * K, (i / 4 | 0) * K, K, K); x.clip(); x.globalCompositeOperation = 'lighter'; for (const [q, a] of [[7, .5], [2.5, .5]]) { x.filter = `blur(${q}px)`; x.globalAlpha = a; x.drawImage(b, (i % 4) * K, (i / 4 | 0) * K); } x.restore(); }
  const t = new THREE.CanvasTexture(k); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}
// turned section: a rim and a slightly sunken field. The height is in units, the thickness is set per instance
function geo(segments) { const p = [[0, .44], [.80, .44], [.835, .47], [.86, .5], [.965, .5], [.992, .47], [1, .42], [1, -.42], [.992, -.47], [.965, -.5], [.86, -.5], [.835, -.47], [.80, -.44], [0, -.44]].map(([x, y]) => new THREE.Vector2(Math.max(x, 1e-4), y)).reverse(); return new THREE.LatheGeometry(p, segments); }
const COIN_F = `vec2 q=vL.xz; float ro=length(q),an=atan(q.y,q.x); float surface=step(ro,.80)*step(.3,abs(vL.y)); vec2 kt=vec2(mod(vS.x+.5,4.)-.5,floor((vS.x+.5)/4.));
  vec2 uvb=(q*vec2(vL.y>0.?1.:-1.,1.)*.60+.5); float e=1./256.; vec2 at=(uvb+kt)/vec2(4.,3.);
  float h0=texture2D(tEmblem,at).r,hx=texture2D(tEmblem,at+vec2(e*1.5/4.,0.)).r,hy=texture2D(tEmblem,at+vec2(0.,e*1.5/3.)).r; gB=vec2(h0-hx,h0-hy)*surface*vec2(vL.y>0.?1.:-1.,1.)*2.9; tB2=h0*surface;
  float rim=step(.985,ro)*step(abs(vL.y),.46); float ti=sin(an*92.); gQ=cos(an*92.)*rim*.75; float a=fb3(vP*6.+vS.x),b=n3(vL*70.);
  diffuseColor.rgb=mix(vec3(1.,.58,.13),vec3(1.,.78,.30),a*.6+tB2*.55); diffuseColor.rgb*=mix(1.,.74+.34*ti,rim); diffuseColor.rgb*=mix(1.,.80,surface*(1.-tB2)*.6); diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.74,.55),vS.z); slR=(.85+.4*a+.12*b)*(1.+.35*vS.z); slE+=vec3(1.,.55,.14)*(vS.y+(.09+.10*tB2)*(1.-vS.z));`;
export function coinMat() {
  const t = satin(), m = om(std({ color: 0xffffff, metalness: 1, roughness: .27, envMapIntensity: 1.5 }), 'coin', { seed: true, bumpScale: 0, fb: 'uniform sampler2D tEmblem; varying vec3 vL,vTx,vTz; vec2 gB; float gQ,tB2;', f: COIN_F, uniforms: { tEmblem: { value: t } },
    n: 'normal=normalize(normal+vTx*gB.x+vTz*gB.y); { vec3 yo=normalize(cross(normalize(cross(vTx,vTz)),normal)); if(abs(gQ)>.001) normal=normalize(normal+yo*gQ); }' });
  const as = m.onBeforeCompile; m.onBeforeCompile = (shader) => { as(shader); shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vTx,vTz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position; { mat3 k=mat3(modelViewMatrix)*mat3(instanceMatrix); vTx=normalize(k[0]); vTz=normalize(k[2]); }'); };
  return m;
}
export class Coins {
  constructor(Q, n) {
    const g = geo(Q.low ? 56 : 96); this.m = new THREE.InstancedMesh(g, coinMat(), n); this.s = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aS', this.s); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true;
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.M = new THREE.Matrix4(); this.S = new THREE.Vector3(); this.n = n; this.place = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), r: 0 }));
  }
  // r is the radius, q the thickness; tilt rx, turn ry, sideways rz
  put(i, p, r, q, rx = 0, ry = 0, rz = 0, month = 0, ray = 0, table = 0) { const J = this.place[i]; J.p.copy(p); J.r = r; this.q.setFromEuler(this.e.set(rx, ry, rz, 'XYZ')); this.m.setMatrixAt(i, this.M.compose(p, this.q, this.S.set(Math.max(r, 1e-5), Math.max(q, 1e-5), Math.max(r, 1e-5)))); this.s.setXYZW(i, month, ray, table, 0); }
  finish() { this.m.instanceMatrix.needsUpdate = true; this.s.needsUpdate = true; }
}
