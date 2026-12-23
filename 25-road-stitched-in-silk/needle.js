// The golden needle, the amber pins and the golden thread that joins the stops
import * as THREE from 'three';
import { pattern, Rope } from '../shared/utils.js';
import { threadMat } from './silk.js';
import { shadowOf } from './fold.js';
import { PLACES, PLACE } from './geo.js';

const goldM = (name, r = .2) => pattern(new THREE.MeshStandardMaterial({ color: 0xf0bb58, metalness: 1, roughness: r }), 'gold25' + name, `float n=n3(vP*36.), t=sin(vP.y*420.)*.5+.5; diffuseColor.rgb*=.86+.22*n; slR=.8+.5*n; slH=t*.0002;`);

export function buildNeedle() {   // the tip is at (0,0,0), the body runs along +y, length 1.9
  const G = new THREE.Group(), L = 1.9, p = []; for (let i = 0; i <= 14; i++) { const f = i / 14; p.push(new THREE.Vector2(Math.max(.0006, .034 * Math.min(1, f * 1.9) ** .7), f * L * .86)); }
  const m = goldM('needle', .27), body = new THREE.Mesh(new THREE.LatheGeometry(p, 20), m); G.add(body);
  // eye: an elongated ring
  const c = new THREE.CatmullRomCurve3([[0, -.15], [.03, -.08], [.036, .02], [.022, .11], [0, .135], [-.022, .11], [-.036, .02], [-.03, -.08]].map(([x, y]) => new THREE.Vector3(x, y, 0)), true), k = new THREE.Mesh(new THREE.TubeGeometry(c, 40, .0155, 8, true), m); k.position.y = L * .92; G.add(k);
  G.traverse((o) => { o.castShadow = true; }); G.userData.eye = L * .93; return G;
}
const Y = new THREE.Vector3(0, 1, 0), yq = new THREE.Vector3(), q1 = new THREE.Quaternion();
export function poseNeedle(G, x, y, z, dx, dy, dz) { G.position.set(x, y, z); G.quaternion.copy(q1.setFromUnitVectors(Y, yq.set(dx, dy, dz).normalize())); G.updateMatrixWorld(); }

// ---------- pin: an amber ball in a flower cup ----------
export function makePins(uF) {
  const stem = new THREE.LatheGeometry([[.15, 0], [.152, .012], [.13, .02], [.118, .012], [.05, .014], [.03, .024], [.017, .05], [.012, .2], [.013, .36], [.024, .42], [.05, .47], [.066, .50], [.058, .505], [.02, .47]].map(([a, b]) => new THREE.Vector2(a, b)), 20), gb = [];
  for (let i = 0; i < 7; i++) { const s = new THREE.Shape(); s.moveTo(-.022, 0); s.quadraticCurveTo(-.045, .06, 0, .125); s.quadraticCurveTo(.045, .06, .022, 0); const g = new THREE.ShapeGeometry(s, 6), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const y = P.getY(k); P.setZ(k, .05 + .062 * Math.sin(Math.min(1, y / .125) * 1.7) - P.getX(k) ** 2 * 5); } g.rotateY(i / 7 * 6.283); g.translate(0, .47, 0); g.computeVertexNormals(); gb.push(g); }
  const om = goldM('stem', .24), bm = goldM('leaf', .3); bm.side = THREE.DoubleSide; const ball = new THREE.SphereGeometry(.118, 32, 22);
  const ease = pattern(new THREE.MeshPhysicalMaterial({ color: 0xc25a08, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xffffff, envMapIntensity: 1.3 }), 'amber25', `float n=fb3(vP*16.+vec3(0.,0.,3.)), t=smoothstep(.45,.8,n); diffuseColor.rgb=mix(vec3(.55,.16,.01),vec3(.95,.48,.07),t); slR=1.;`, { uniforms: { uF }, head: 'uniform float uF;' });
  const e = ease.onBeforeCompile; ease.onBeforeCompile = (sh, r) => { e.call(ease, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `{ float n=fb3(vP*15.+vec3(0.,0.,3.)), f=pow(clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.6); totalEmissiveRadiance=vec3(1.,.27,.018)*(.22+1.5*f*smoothstep(.32,.75,n)+.8*smoothstep(-.05,-.11,vP.y))*(.92+.08*sin(uF*3.)); }`); };
  return () => { const G = new THREE.Group(), a = new THREE.Mesh(stem, om), s = new THREE.Mesh(ball, ease); G.add(a); for (const g of gb) { const b = new THREE.Mesh(g, bm); b.castShadow = true; G.add(b); } s.position.y = .61; a.castShadow = s.castShadow = true; G.add(s);
    G.userData.grow = (k) => { G.visible = k > .003; const u = Math.min(1, k * 1.6), v = Math.max(0, (k - .45) / .55); G.scale.set(u, Math.max(.001, k), u); s.scale.setScalar(Math.max(.001, v)); s.scale.y *= u / Math.max(k, .001); }; return G; };
}

// ---------- route: the order of stops -> a smooth curve on the cloth ----------
export const THREAD_N = 220, TAIL_N = 26;
const BARRIERS = PLACES.flatMap((j) => j.id === 'charvak' ? [[j.x, j.z, 1.22], [j.x + .39, j.z - 1.43, 1.69]] : [[j.x, j.z, j.r]]);
const cache = new Map();
export function route(plan) {   // { raw points, length, stops: the length up to each stop }
  const keys = plan.join(); let y = cache.get(keys); if (y) return y; const raw = [], weave = [0];
  for (let i = 0; i < plan.length - 1; i++) {
    const a = PLACE[plan[i]], b = PLACE[plan[i + 1]], reverse = a.lx > b.lx, A = reverse ? b : a, B = reverse ? a : b, dx = B.lx - A.lx, dz = B.lz - A.lz, d = Math.hypot(dx, dz), n = Math.max(12, Math.round(d / .05)), s = [];
    for (let k = 0; k <= n; k++) { const f = k / n, w = Math.sin(f * 6.283) * Math.min(.42, d * .11) + Math.sin(f * 3.1416) * Math.min(.2, d * .05); s.push([A.lx + dx * f - dz / d * w * .3, A.lz + dz * f + Math.abs(dx / d) * w]); }
    for (let t = 0; t < 60; t++) { for (let k = 1; k < n; k++) { const p = s[k]; for (const [tx, tz, r] of BARRIERS) { const ex = p[0] - tx, ez = p[1] - tz, e = Math.hypot(ex, ez) || 1e-4, R = r + .1; if (e < R) { p[0] += ex / e * (R - e) * .6; p[1] += ez / e * (R - e) * .6; } } } for (let k = 1; k < n; k++) { s[k][0] = s[k][0] * .5 + (s[k - 1][0] + s[k + 1][0]) * .25; s[k][1] = s[k][1] * .5 + (s[k - 1][1] + s[k + 1][1]) * .25; } }
    if (reverse) s.reverse(); let length = weave.at(-1); s.forEach((p, k) => { if (k) length += Math.hypot(p[0] - s[k - 1][0], p[1] - s[k - 1][1]); if (k || !i) raw.push([p[0], p[1], length]); }); weave.push(length);
  }
  if (plan.length === 1) { const j = PLACE[plan[0]]; raw.push([j.lx, j.lz, 0]); }
  y = { raw, length: weave.at(-1), stopLengths: weave }; cache.set(keys, y); return y;
}
// n points from the start up to the length L
export function along(y, L, exit) {
  const X = y.raw, l = Math.min(L, y.length); let k = 0; if (!X.length) return false;
  for (let i = 0; i < THREAD_N; i++) { const s = l * i / (THREAD_N - 1); while (k < X.length - 2 && X[k + 1][2] < s) k++; const a = X[k], b = X[Math.min(k + 1, X.length - 1)], f = b[2] > a[2] ? Math.min(1, Math.max(0, (s - a[2]) / (b[2] - a[2]))) : 0; exit[i * 3] = a[0] + (b[0] - a[0]) * f; exit[i * 3 + 1] = .022; exit[i * 3 + 2] = a[1] + (b[1] - a[1]) * f; } return true;
}

export class StitchLine {
  constructor() {
    this.shine = { uGlow: { value: new THREE.Vector4(.3, 0, 0, 0) }, uLen: { value: 1 } }; this.p = new Float32Array(THREAD_N * 3);
    const m = threadMat(0xf0ac3e, 'route', { r: .28, shine: this.shine }); this.mesh = shadowOf(new Rope(m, .037, THREAD_N + TAIL_N - 1, 8)); this.mesh.receiveShadow = true;
  }
  // pts: THREAD_N points (in the space of the cloth); tail: 0..1; eye: the eye of the needle
  update(pt, visible, tail, eye) {
    this.mesh.visible = visible; if (!visible) return; const o = THREAD_N - 1, ex = pt[o * 3], ey = pt[o * 3 + 1], ez = pt[o * 3 + 2], n = THREAD_N + TAIL_N - 1, d = Math.hypot(eye.x - ex, eye.z - ez), grow = Math.min(.5, .12 + d * .1);
    let length = 0; for (let i = 1; i < THREAD_N; i++) length += Math.hypot(pt[i * 3] - pt[i * 3 - 3], pt[i * 3 + 2] - pt[i * 3 - 1]);
    this.mesh.update((f, c) => { const i = Math.round(f * n); if (i < THREAD_N) return c.set(pt[i * 3], pt[i * 3 + 1], pt[i * 3 + 2]); const u = (i - o) / TAIL_N * tail, v = 1 - u, w = u * u; const yy = v * v * ey + 2 * u * v * Math.max(.03, ey - grow * .2) + w * eye.y; return c.set(ex + (eye.x - ex) * (u * .75 + w * .25) + .16 * Math.sin(u * 6.28) * tail * v, Math.max(.022, yy), ez + (eye.z - ez) * (u * .75 + w * .25) + .22 * Math.sin(u * 3.14) * tail); });
    const U = this.mesh.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setY(i, U.getY(i) / .13); this.shine.uLen.value = Math.max(length, .01) / .13;
  }
}
// sparks: around the tip of the thread
export function makeSparks(n = 26) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('i', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0 }, uK: { value: 0 }, uPx: { value: 500 } }, vertexShader: `attribute float i; uniform float uF,uK,uPx; varying float vA; float h(float n){ return fract(sin(n*127.1+3.3)*43758.5453); }
    void main(){ float u=fract(uF*(1.+floor(h(i)*2.))+h(i+9.)), a=h(i+3.)*6.283, r=.05+.5*u*h(i+5.); vec3 p=vec3(cos(a)*r,.05+u*(.18+.4*h(i+7.)),sin(a)*r); vA=uK*(1.-u)*smoothstep(0.,.1,u); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*.028*(.4+h(i+1.))/-v.z; }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*4.)*vA; gl_FragColor=vec4(vec3(1.,.55,.14)*4.*a,a); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}
