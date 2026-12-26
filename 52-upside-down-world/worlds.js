// The two worlds: the lower island (tree, cottages, bridge) and the dense village above it
import * as THREE from 'three';
import { mulberry32, lerp, ease } from './utils.js';
import { spruce, glowSprite } from './nature.js';
import { island, smallTrees } from './island.js';
import { waterfall } from './waterfall.js';
import { smoke, people, softShadows } from './life.js';
import { Batch, place } from './batch.js';
import { Builder, houseMaterials, lampGlows } from './houses.js';

const starGeometry = (R, r, d) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const p = [], f = [0, 0, d], pts = s.getPoints(); const n = 10; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; p.push(a.x, a.y, 0, b.x, b.y, 0, ...f, b.x, b.y, 0, a.x, a.y, 0, 0, 0, -d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
const inside = (T, x, y, z, ry = 0, s = 1, f) => { T.M.copy(place(x, y, z, 0, ry, 0, s)); f(); T.M.identity(); };

export function lowerWorld(Q, lit) {
  const G = new THREE.Group(), surface = (x, z) => .26 * Math.exp(-(x * x + (z + .1) ** 2) / .7) + .20 * ease(.3, -1.4, z) - .12 * ease(.6, 1.7, z);
  const o = island({ rx: 2.2, rz: 1.75, deep: 3.7, seed: 4, surface }); G.add(o); const b = o.height, r = mulberry32(21);
  // a lower step with stairs, and an islet on the left
  const step = island({ rx: 1.0, rz: .62, deep: 1.7, seed: 15, surface: () => 0, nn: 130 }), STEP = [.85, -1.0, 1.85]; step.position.set(...STEP); G.add(step);
  const islet = island({ rx: .60, rz: .52, deep: 1.5, seed: 9, surface: () => 0, nn: 130 }); islet.position.set(-1.95, -.40, 1.62); G.add(islet);
  const T = new Batch(), U = new Builder(T, 5), m = houseMaterials(lit);
  const SHADES = [[0, b(0, 0) + .02, 0, 1.05]], house = (x, z, a, k, p) => { SHADES.push([x, b(x, z) + .015, z, (p.w + .5) * k * .85]); inside(T, x, b(x, z) - .02, z, a, k, () => U.house(p)); };
  house(-1.18, .52, .38, .60, { w: .98, d: .9, n: 1, q: .46, roof: .50 });
  house(1.22, .50, -.36, .62, { w: 1.05, d: .86, n: 1, q: .46, roof: .46, plaster: true });
  house(-1.52, -.34, .55, .60, { w: .84, d: .8, n: 2, q: .40, roof: .52, plaster: true, balcony: false });
  house(.98, -.62, -.2, .60, { w: .84, d: .8, n: 2, q: .40, roof: .50, balcony: false });
  house(-.80, -.92, .15, .58, { w: .8, d: .8, n: 2, q: .38, roof: .52, balcony: false });
  inside(T, 1.60, b(1.6, -.42) - .05, -.42, -.2, .60, () => U.tower({ w: .52, h: 1.35, spire: 1.2 }));
  inside(T, -2.02, -.37, 1.55, .3, .5, () => U.house({ w: .72, d: .66, n: 1, q: .46, roof: .56, pointed: true }));
  inside(T, -1.27, -.24, 1.36, .42, 1, () => U.bridge(.80, .26));
  inside(T, 1.32, STEP[1] + .03, 1.80, -.3, .5, () => U.house({ w: .74, d: .66, n: 1, q: .46, roof: .52 }));
  for (const [x, z] of [[-.52, .95], [.56, .96], [-.98, 1.10], [1.10, 1.02], [1.72, .30], [-1.72, .42], [-.22, 1.38], [.36, 1.36]]) U.lamppost(x, b(x, z) - .02, z, .34);
  for (const [x, z] of [[.36, 1.98], [.95, 2.22], [1.50, 2.10]]) U.lamppost(x, STEP[1] + .02, z, .30);
  { const a = []; for (let i = 0; i < 6; i++) { const x = -.45 - i * .24, z = 1.34 - i * i * .028; a.push([x, b(x, z) - .03, z]); } U.fence(a); } { const a = []; for (let i = 0; i < 6; i++) a.push([.25 + i * .27, STEP[1] + .0, 2.30 - Math.abs(i - 2) * .035]); U.fence(a); }
  U.stairs([0, b(0, .5) + .03, .52], [.02, b(0, 1.3) + .02, 1.34], 9, .28); U.stairs([.12, b(.1, 1.4) - .02, 1.40], [.45, STEP[1] + .04, 2.0], 12, .26);
  // gift boxes
  for (const [x, z, s, c, d] of [[-.40, .66, .15, 0xa3202c, 0xffc85a], [.38, .70, .14, 0x3c3a9c, 0xffc85a], [.53, .54, .11, 0xb5701f, 0xe8e4ff], [-.56, .50, .12, 0x4a2a80, 0xffc85a]]) { const y = b(x, z) + s * .42; T.box('plaster', s, s * .9, s, x, y, z, c, 0, x * 2); T.box('gold', s * 1.03, s * .92, s * .16, x, y, z, d, 0, x * 2); T.box('gold', s * .16, s * .92, s * 1.03, x, y, z, d, 0, x * 2); T.box('snow', s * .9, .02, s * .9, x, y + s * .47, z, 0xffffff, 0, x * 2); }
  G.add(T.build(m), U.icicles());
  const J = [];
  for (const [x, z, h] of [[-1.86, -.1, 1.0], [-1.75, -.75, 1.35], [-1.25, -1.1, 1.25], [1.92, -.05, .95], [1.88, -.85, 1.3], [1.28, -1.2, 1.35], [.30, -1.38, 1.3], [-.35, -1.42, 1.15], [.80, -1.32, 1.0], [-1.62, -1.1, .9], [-1.86, .36, .62], [1.90, .42, .6], [-.80, .80, .40], [.84, .82, .42], [1.52, .85, .48], [-1.42, .92, .44], [-.55, -1.15, 1.0]]) J.push([x, b(x, z) - .05, z, h, r() * 6]);
  J.push([-2.33, -.42, 1.58, .55, 1], [-1.68, -.42, 1.88, .30, 2], [-2.10, -.42, 1.26, .64, 3], [1.66, STEP[1] - .03, 1.72, .5, 1], [.98, STEP[1] - .03, 1.55, .42, 2], [.12, STEP[1] - .03, 1.9, .34, 4]); G.add(smallTrees(J));
  // the main tree
  const H = 2.45, d = spruce({ Q, height: H, width: .92, tiers: 15, snow: .45, seed: 11, density: Q.lite ? .42 : .56 }), dy = b(0, 0) - .06; d.position.set(0, dy, 0); G.add(d);
  const M = new THREE.Matrix4(), L = d.tips.filter((_, i) => i % 4 !== 3), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.0165, 8, 6), new THREE.MeshBasicMaterial(), L.length), LIGHTS = [[5.4, 2.4, .55], [5.0, 1.7, .32], [5.4, 2.9, .85]];
  L.forEach((u, i) => { bulbs.setMatrixAt(i, M.makeTranslation(u.p.x, u.p.y - .02, u.p.z)); bulbs.setColorAt(i, new THREE.Color(...LIGHTS[i % 3])); }); bulbs.position.copy(d.position); bulbs.frustumCulled = false; G.add(bulbs);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.036, 16, 12), new THREE.MeshStandardMaterial({ metalness: .9, roughness: .18 }), 60), BALLS = [0xffb13a, 0xc42a3c, 0x7a5cff, 0xffd98a];
  for (let i = 0; i < 60; i++) { const u = d.tips[(i * 7 + 1) % d.tips.length]; balls.setMatrixAt(i, M.makeTranslation(u.p.x * .97, u.p.y - .055, u.p.z * .97)); balls.setColorAt(i, new THREE.Color(BALLS[i % 4])); } balls.position.copy(d.position); G.add(balls);
  const starY = dy + H + .10, star = new THREE.Mesh(starGeometry(.19, .078, .06), new THREE.MeshStandardMaterial({ color: 0xffc04a, metalness: .6, roughness: .25, emissive: 0xffa030, emissiveIntensity: 3.6, flatShading: true }));
  star.position.set(0, starY, 0); G.add(star); const starGlow = glowSprite(0xffb648, 1.5, .8); starGlow.position.set(0, starY, .1); G.add(starGlow);
  d.traverse((q) => { if (q.isMesh && q.material.emissive) { q.material.emissive.set(0xff8a14); q.material.emissiveIntensity = .10; q.material.color.multiply(new THREE.Color(.82, 1.12, .50)); } });
  const lampGlow = lampGlows(U.lights); G.add(lampGlow); const treeGlow = lampGlows([...L.map((u) => [u.p.x * 1.02, u.p.y + dy, u.p.z * 1.02, .40]), ...Array.from({ length: 2 }, (_, i) => [0, dy + .75 + i * .8, .3, 2.6 - i])]);
  G.add(treeGlow);
  // waterfalls: under the bridge and at the front edge
  const falls = [waterfall(.34, 2.7, .42, 1), waterfall(.26, 2.4, .38, 2), waterfall(.20, 1.7, .28, 3)], rimPoint = (x) => { const a = Math.atan2(1, x); return [Math.cos(a) * o.edge(a) * 2.2 * .98, Math.sin(a) * o.edge(a) * 1.75 * .98]; };
  { const [x, z] = rimPoint(-1.15); falls[0].position.set(x, b(x, z) - .16, z); falls[0].rotation.y = -.6; } { const [x, z] = rimPoint(-.45); falls[1].position.set(x, b(x, z) - .16, z); falls[1].rotation.y = -.25; } falls[2].position.set(-1.78, -.52, 2.10);
  G.add(...falls);
  const smokes = smoke(U.chimneys), stepY = () => STEP[1] + .02, folk = people(m, [{ a: [-.30, 1.16], b: [-1.05, .98], y: (x, z) => b(x, z) - .01, walks: 1, lantern: true }, { a: [.34, 1.05], b: [.05, .4], y: (x, z) => b(x, z) - .01, h: .25 }, { a: [.50, 1.02], b: [.1, .4], y: (x, z) => b(x, z) - .01, h: .16 }, { a: [.62, 2.16], b: [1.62, 2.06], y: stepY, walks: 1, phase: 2, lantern: true, h: .23 }, { a: [-1.27, 1.40], b: [-1.1, 2.2], y: () => -.05, h: .22, lantern: true }]);
  G.add(smokes, folk, softShadows(SHADES));
  const tint = new THREE.Color();
  return { G, starY, update(s, k, flash = 0) { starGlow.scale.setScalar(1.5 * (1 + .12 * Math.sin(s.wave(9)) + flash * 1.3)); star.scale.setScalar(1 + flash * .35); falls.forEach((q) => q.update(s, k)); smokes.update(s); folk.update(s); lampGlow.update(s); treeGlow.update(s); L.forEach((u, i) => { const a = .55 + .6 * Math.sin(s.wave(2 + i % 4, i * .37)) ** 2, c = LIGHTS[i % 3]; bulbs.setColorAt(i, tint.setRGB(c[0] * a, c[1] * a, c[2] * a)); }); bulbs.instanceColor.needsUpdate = true; star.rotation.y = s.wave(2); } };
}

export function upperWorld(Q, lit) {
  const G = new THREE.Group(), surface = (x, z) => .80 * ease(.75, -.9, z) + .12 * Math.sin(x * 2.1 + 1);
  const o = island({ rx: 2.75, rz: 1.6, deep: 2.0, seed: 8, surface }); G.add(o); const b = o.height, r = mulberry32(77);
  const T = new Batch(), U = new Builder(T, 12), m = houseMaterials(lit), SHADES = []; U.flipped = true; let peak;
  // every house stands on its own: [x, z, turn, scale, width, depth, floors, roof, plaster, pointed]
  for (const [x, z, a, k, w, d, n, roof, plastered, pointy] of [
    [-1.90, .80, 1.25, .62, .84, 1.05, 1, .56, 0, 0], [-.92, .94, .14, .60, .92, .80, 2, .46, 0, 0], [1.12, .94, -1.30, .62, .84, 1.10, 1, .54, 1, 0], [2.02, .64, -.34, .62, .90, .80, 2, .48, 0, 0],
    [-2.18, -.10, .34, .66, .84, .80, 3, .50, 0, 1], [-1.34, .10, 1.45, .68, .84, 1.10, 2, .54, 1, 0], [-.42, .16, .08, .68, .84, .80, 3, .48, 0, 0], [1.20, .08, .12, .68, .96, .82, 3, .46, 0, 0], [2.14, -.22, -1.25, .66, .82, 1.0, 2, .54, 1, 0],
    [-1.72, -.86, .22, .72, .96, .80, 3, .48, 1, 0], [-.70, -.80, 1.42, .74, .86, 1.15, 3, .52, 0, 0], [.46, -.72, .10, .78, .90, .82, 4, .54, 0, 1], [1.62, -.86, -1.36, .72, .86, 1.15, 3, .52, 0, 0]]) {
    SHADES.push([x, b(x, z) + .015, z, (w + .5) * k * .85]);
    inside(T, x, b(x, z) - .04, z, a, k, () => U.house({ w, d, n, q: .42, roof, plaster: !!plastered, pointed: !!pointy, shingled: Math.abs(a) > 1, balcony: n > 1 && r() < .7 })); }
  inside(T, .24, b(.24, .60) - .05, .60, 0, .56, () => { peak = U.tower({ w: .50, h: 1.35, spire: 1.95 }); });
  for (const [x, z] of [[-.9, 1.16], [-.22, 1.2], [.62, 1.15], [1.5, 1.1], [-1.5, 1.12]]) U.lamppost(x, b(x, z) - .03, z, .36);
  G.add(T.build(m), U.icicles());
  const J = [];
  for (const [x, z, h] of [[-2.3, .55, .95], [-2.1, .95, .62], [2.3, .6, 1.0], [2.12, .98, .66], [-.32, .98, .48], [.56, 1.0, .5], [-2.4, -.3, 1.15], [2.4, -.35, 1.1], [-.72, -1.15, 1.05], [.8, -1.15, 1.0], [-.98, 1.12, .36], [1.08, 1.16, .38]]) J.push([x, b(x, z) - .05, z, h, r() * 6]); G.add(smallTrees(J));
  const lampGlow = lampGlows(U.lights); const smokes = smoke(U.chimneys, .55); G.add(lampGlow, smokes, softShadows(SHADES)); return { G, peak, update(s) { lampGlow.update(s); smokes.update(s); } };
}
