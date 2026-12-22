// Morph between the disk of the galaxy and the cone of the tree: one formula for GLSL and JS
import * as THREE from 'three';
import { mulberry32 } from './utils.js';

export const PI2 = Math.PI * 2;
// all parts share these uniforms: uM disk->tree, uF share of the loop, uA rotation, uH ring, uK size of the disk, uZ strike
export const U = { uM: { value: 0 }, uF: { value: 0 }, uA: { value: 0 }, uH: { value: 0 }, uK: { value: 2.9 }, uZ: { value: 0 }, uPx: { value: 800 }, uWide: { value: 1 }, uN: { value: null }, uForm: { value: new THREE.Vector4(0, 1, 8, 0) }, uFormAll: { value: 0 } };

export const VEIL = /* glsl */`uniform vec4 uForm;
// fades what is behind the fields: uForm = (visibility, size, distance, y)
float veil(vec4 q){ vec2 p=q.xy*(uForm.z/max(.1,-q.z))/uForm.y; p.y-=uForm.w; vec2 a=abs(p-vec2(0.,.7)), b=abs(p-vec2(0.,.05)); float x=smoothstep(1.46,1.34,abs(p.x)); return 1.-uForm.x*x*max(smoothstep(.32,.24,a.y),smoothstep(.32,.24,b.y)); }`;
export const MORPH = /* glsl */`
uniform float uM,uF,uA,uH,uK,uZ,uPx,uWide,uFormAll;
${VEIL}
// the rectangle of the whole form (fields and button): fades the garlands a bit before the fields appear
float veilK(vec4 q){ vec2 p=q.xy*(uForm.z/max(.1,-q.z))/uForm.y; p.y-=uForm.w; return 1.-uFormAll*smoothstep(1.66,1.4,abs(p.x))*smoothstep(1.12,.96,p.y)*smoothstep(-1.,-.84,p.y); }
float gM(float v){ return smoothstep(v*.42, v*.42+.58, uM); }
float skirt(float a){ float c=.5+.5*cos(2.*a); return c*c*(3.-2.*c); }
float cone(float q){ return (.02+2.3*pow(max(q,0.),.94)+.75*pow(max(q,0.),6.))*uWide; }
vec3 morph(float v,float a,float dr,float dy){
  float m=gM(v), e=skirt(a), q=clamp(v,0.,1.2);
  float th=a+mix(3.1*log(q+.13), 16.4*q+2.4, m)+uA*(1.-.5*m);
  float rd=mix(q,.4+.68*q,uH)*uK*(1.+uZ*.35)+dr*.22;
  float rt=cone(q)*(.93+.1*e)+dr*(.05+.17*q);
  float yd=dy*(.09+.42*exp(-q*q*34.)*(1.-uH));
  float yt=3.-6.6*q+dy*.12;
  float r=mix(rd,rt,m)+m*(1.-m)*.7*q;
  return vec3(r*cos(th),mix(yd,yt,m)+m*(1.-m)*.8*(1.-q),r*sin(th));
}`;

const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function morphJs(v, a, dr, dy, o) {
  const { uM, uA, uH, uK, uZ, uWide } = U, m = ss(v * .42, v * .42 + .58, uM.value), c = .5 + .5 * Math.cos(2 * a), e = c * c * (3 - 2 * c), L = (x, y) => x + (y - x) * m;
  const th = a + L(3.1 * Math.log(v + .13), 16.4 * v + 2.4) + uA.value * (1 - .5 * m);
  const rd = (v + (.4 + .68 * v - v) * uH.value) * uK.value * (1 + uZ.value * .35) + dr * .22, rt = (.02 + 2.3 * Math.pow(v, .94) + .75 * v ** 6) * uWide.value * (.93 + .1 * e) + dr * (.05 + .17 * v);
  const r = L(rd, rt) + m * (1 - m) * .7 * v;
  return o.set(r * Math.cos(th), L(dy * .09, 3 - 6.6 * v + dy * .12) + m * (1 - m) * .8 * (1 - v), r * Math.sin(th));
}

// repeating noise texture: R, G, B are different fbm, A has thin fibres
export function noiseTexture(N = 256) {
  const r = mulberry32(77), d = new Uint8Array(N * N * 4), channel = [];
  for (let k = 0; k < 4; k++) {
    const out = new Float32Array(N * N); let amp = .5, head = k === 3 ? 8 : 4;
    for (let o = 0; o < 5; o++, amp *= .52, head *= 2) {
      const p = new Float32Array(head * head).map(() => r());
      const X = new Int32Array(N), F = new Float32Array(N); for (let i = 0; i < N; i++) { const f = i / N * head; X[i] = f | 0; const g = f - X[i]; F[i] = g * g * (3 - 2 * g); }
      for (let y = 0; y < N; y++) { const y0 = X[y] * head, y1 = (X[y] + 1) % head * head, fy = F[y];
        for (let x = 0; x < N; x++) { const x0 = X[x], x1 = (x0 + 1) % head, fx = F[x], a = p[y0 + x0] + (p[y0 + x1] - p[y0 + x0]) * fx, b = p[y1 + x0] + (p[y1 + x1] - p[y1 + x0]) * fx; let n = a + (b - a) * fy; if (k === 3) n = 1 - Math.abs(n * 2 - 1); out[y * N + x] += n * amp; } }
    }
    let lo = 9, hi = -9; for (const q of out) { if (q < lo) lo = q; if (q > hi) hi = q; } channel.push(out.map((q) => (q - lo) / (hi - lo) * 255));
  }
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = channel[k][i];
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
