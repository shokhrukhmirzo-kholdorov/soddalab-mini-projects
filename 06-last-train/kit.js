// Building kit: merges all pieces with the same material into one mesh. The table of the track is here too.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ease } from './utils.js';

const M = new THREE.Matrix4(), QQ = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
export function prepare(g) {
  const b = new THREE.BufferGeometry(), n = g.attributes.position.count;
  for (const k of ['position', 'normal', 'uv']) b.setAttribute(k, g.attributes[k] ? g.attributes[k].clone() : new THREE.BufferAttribute(new Float32Array(n * (k === 'uv' ? 2 : 3)), k === 'uv' ? 2 : 3));
  b.setIndex(g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i)); return b;
}
export class Kit {
  constructor() { this.m = new Map(); }
  q(mat, geo, p = [0, 0, 0], r = [0, 0, 0], k = 1) {
    const g = prepare(geo); S.set(...(Array.isArray(k) ? k : [k, k, k]));
    M.compose(V.set(...p), QQ.setFromEuler(E.set(...r)), S); g.applyMatrix4(M);
    if (S.x * S.y * S.z < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } }
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  geo(mat) { return mergeGeometries(this.m.get(mat)); }
  group(shadow = true) {
    const G = new THREE.Group();
    for (const [mat, l] of this.m) { const h = new THREE.Mesh(mergeGeometries(l), mat); h.castShadow = shadow && !mat.userData.noShadow; h.receiveShadow = !mat.userData.noShadow; G.add(h); }
    return G;
  }
}
export const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
export const cylinder = (r, h, n = 28, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
export const lathe = (r, w, n = 48, m = 10) => new THREE.TorusGeometry(r, w, m, n);
export const turned = (p, n = 40) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const tube = (p, r, n = 24, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((a) => new THREE.Vector3(...a))), n, r, m);
// ornament: a scroll curled at both ends, in the XY plane
export function scroll(e = 1, b = .3, r = .014) {
  const p = [], N = 40;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 3.1, k = .06 + .94 * i / N; p.push([-e * .5 + b * .5 * (1 - k * Math.cos(a)) * .9, -b * .5 * k * Math.sin(a) + b * .1, 0]); }
  const o = p.slice().reverse().map(([x, y]) => [-x, -y, 0]); const u = p[p.length - 1], w = o[0];
  return tube([...p, [(u[0] + w[0]) / 2, 0, 0], ...o], r, 110, 5);
}
// a shape with the profile (x, y), centered along z
export function extrude(shape, d, o = {}) { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 14, ...o }); g.translate(0, 0, -d / 2); return g; }
export function archShape(w, h) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, -h / 2); s.lineTo(r, -h / 2); s.lineTo(r, h / 2 - r); s.absarc(0, h / 2 - r, r, 0, Math.PI, false); s.lineTo(-r, -h / 2); return s; }
export function archFrame(w, h, q) { const a = archShape(w + q * 2, h + q * 2); a.holes.push(new THREE.Path(archShape(w, h).getPoints(14))); return a; }

// ---------- track ----------
export const PORTAL = 50, PX = 9, EDGE = -13;   // z of the tunnel mouth, its x, z of the edge of the cliff
export function cx(z) {
  if (z < -11) { const u = -11 - z; return 9.5 * ease(0, 34, u) * Math.sin(u / 17) + u * .05 * ease(0, 40, u); }
  return PX * ease(10, 42, z);
}
const Z0 = -210, Z1 = 150, DZ = .25, N = Math.round((Z1 - Z0) / DZ), sJ = new Float64Array(N + 1);
for (let i = 1; i <= N; i++) { const a = Z0 + i * DZ; sJ[i] = sJ[i - 1] + Math.hypot(DZ, cx(a) - cx(a - DZ)); }
const s0 = sJ[Math.round(-Z0 / DZ)]; for (let i = 0; i <= N; i++) sJ[i] -= s0;
export const zS = (s) => { let a = 0, b = N; if (s <= sJ[0]) return Z0; if (s >= sJ[N]) return Z1; while (b - a > 1) { const m = (a + b) >> 1; if (sJ[m] <= s) a = m; else b = m; } return Z0 + DZ * (a + (s - sJ[a]) / (sJ[b] - sJ[a])); };
export const sZ = (z) => { const f = (z - Z0) / DZ, i = Math.max(0, Math.min(N - 1, Math.floor(f))); return sJ[i] + (sJ[i + 1] - sJ[i]) * (f - i); };
export function onTrack(s, out, y = 0) { const z = zS(s); return out.set(cx(z), y, z); }
export const corner = (s) => { const a = zS(s - .6), b = zS(s + .6); return Math.atan2(cx(b) - cx(a), b - a); };
