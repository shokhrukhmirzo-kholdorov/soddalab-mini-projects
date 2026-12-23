// Case: lower ring, lugs, crown, the upper ring that opens (bezel) and the glass. The z axis faces the viewer, the dial has radius 1
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { casingMat } from './materials.js';

// a profile with rounded corners: [r, z, bevel]
function profile(point, q = 5) {
  const P = point.map((p) => new THREE.Vector2(p[0], p[1])), n = P.length, result = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], f = point[i][2] ?? .012;
    const u = a.clone().sub(b), v = c.clone().sub(b), k = Math.min(f, u.length() * .45, v.length() * .45);
    const s = b.clone().addScaledVector(u.normalize(), k), e = b.clone().addScaledVector(v.normalize(), k);
    for (let j = 0; j <= q; j++) {
      const t = j / q, w = 1 - t;
      result.push(new THREE.Vector2(w * w * s.x + 2 * w * t * b.x + t * t * e.x, w * w * s.y + 2 * w * t * b.y + t * t * e.y));
    }
  }
  result.push(result[0].clone());
  return result;
}
export function ring(point, piece = 160) {
  const g = new THREE.LatheGeometry(profile(point), piece); g.rotateX(Math.PI / 2);   // y -> z
  return g;
}
const clean = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(n)) o.deleteAttribute(n); return o; };
export const merge = (...g) => mergeGeometries(g.map(clean));

// lug: in front view its inner edge is straight, the outer one flows out of the side of the case
function lug(sx, sy) {
  const B = 40, K = 36, P = [], U = [], I = [], sq = (c) => Math.sign(c) * Math.abs(c) ** .42;
  for (let i = 0; i <= B; i++) {
    const s = i / B, y = .80 + .86 * s, e = s * s * (3 - 2 * s);
    const enter = Math.min(1, s / .34), inner = Math.max(.535, Math.sqrt(Math.max(0, 1.09 ** 2 - y * y)) * (1 - enter) + .535 * enter), outer = Math.max(.742, Math.sqrt(Math.max(.01, 1.236 ** 2 - y * y)) * (1 - Math.min(1, Math.max(0, (s - .30) / .5))) + .742 * Math.min(1, Math.max(0, (s - .30) / .5)));
    const top = .115 - .62 * e ** 1.55, low = -.235 - .36 * e ** 1.2, detail = s > .93 ? Math.sqrt(Math.max(0, 1 - ((s - .93) / .07) ** 2)) : 1;
    const cx = (inner + outer) / 2, cz = (top + low) / 2, wx = (outer - inner) / 2 * (.25 + .75 * detail), wz = (top - low) / 2 * (.12 + .88 * detail);
    for (let j = 0; j < K; j++) { const a = j / K * Math.PI * 2; P.push(sx * (cx + wx * sq(Math.cos(a))), sy * y, cz + wz * sq(Math.sin(a))); U.push(j / K, s); }
  }
  for (let i = 0; i < B; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K, c = a + K, d = b + K; if (sx * sy > 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  const o = B * K, m = P.length / 3; P.push(sx * .64, sy * 1.662, -.55); U.push(0, 1);
  for (let j = 0; j < K; j++) { const a = o + j, b = o + (j + 1) % K; if (sx * sy > 0) I.push(a, m, b); else I.push(a, b, m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
function crownKnob() {   // toothed crown
  const N = 168, tooth = 28, Z = [[0, .0], [.10, .0], [.148, .012], [.160, .03], [.160, .165], [.150, .185], [.118, .200], [.06, .208], [0, .21]], P = [], I = [], U = [];
  Z.forEach(([r, h], i) => { for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, t = i > 1 && i < 6 ? Math.max(-.35, Math.cos(a * tooth)) * .009 : 0; P.push(1.285 + h, Math.cos(a) * (r + t), -.1 + Math.sin(a) * (r + t)); U.push(j / N, i / 8); } });
  for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; I.push(a, b, a + N, b, b + N, a + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const shaft = new THREE.CylinderGeometry(.075, .085, .14, 32); shaft.rotateZ(Math.PI / 2); shaft.translate(1.25, 0, -.1);
  return [g, shaft];
}

export function buildCasing() {
  const mat = casingMat(), group = new THREE.Group(), high = new THREE.Group();
  const body = ring([[1.0, .055, .01], [1.165, .055, .02], [1.185, .095, .012], [1.225, .085, .03], [1.252, -.06, .05], [1.245, -.24, .05], [1.19, -.335, .03], [1.06, -.372, .02], [.985, -.365, .012], [.985, -.05, .008]], 200);
  const spring = [1, -1].map((s) => { const g = new THREE.CylinderGeometry(.024, .024, 1.09, 14); g.rotateZ(Math.PI / 2); g.translate(0, s * 1.475, -.485); return g; });
  const lower = new THREE.Mesh(merge(body, lug(1, 1), lug(-1, 1), lug(1, -1), lug(-1, -1), ...crownKnob(), ...spring), mat);
  const decorate = new THREE.Mesh(merge(
    ring([[1.018, .062, .006], [1.158, .062, .01], [1.176, .115, .02], [1.150, .185, .028], [1.10, .222, .03], [1.055, .226, .016], [1.026, .196, .01]], 200),
    ring([[1.0, -.012, .004], [1.03, .06, .004], [1.045, .17, .006], [1.036, .185, .006], [1.02, .17, .004], [.984, -.012, .004]], 160)), mat);   // inner sloped ring
  const pane = new THREE.Mesh(new THREE.SphereGeometry(4.4, 64, 12, 0, Math.PI * 2, 0, Math.asin(1.03 / 4.4)), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .04, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, specularIntensity: .4 }));
  pane.geometry.rotateX(Math.PI / 2); pane.geometry.translate(0, 0, -4.4 + .262); pane.renderOrder = 5;
  for (const m of [lower, decorate]) { m.castShadow = m.receiveShadow = true; }
  high.add(decorate); group.add(lower, high, pane);
  return { group, lower, high, pane, mat };
}
