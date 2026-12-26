// Decorations: the golden box with a village inside, stars, golden dust, spruces, a snowdrift and berries
import * as THREE from 'three';
import { mulberry32, ease, lerp } from './utils.js';
import { spruce, snowMaterial, glowSprite } from './nature.js';
import { pattern } from './pattern.js';
import { buildBox, goldBoxMaterial, goldBandMaterial } from './box.js';
import { Batch, Trail, starGeometry } from './particles.js';
import { pushBehind } from './behind.js';
import { buildVillage } from './village.js';
import { goldMaterial } from './form.js';

const TAU = 6.283185307, PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- golden box ----
export function buildGoldBox({ scene, Q, lamp }) {
  const outside = goldBoxMaterial(), lining = goldBoxMaterial(0xcfa25a); lining.metalness = .45; lining.emissive.set(0xdc9a44); const h = 1.5;
  const q = buildBox({ w: 3.8, d: 3.5, h, c: .55, outside, lining, band: goldBandMaterial(0xfadf98, 9), bandX: [0], bandWidth: .42, lidH: .6, overhang: .06, t: .11 });
  // hinge
  const goldM = goldMaterial(); const o = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.2, 18), goldM); o.rotation.z = PI / 2; o.position.set(0, q.hingeY + .02, -1.80); o.castShadow = true; q.body.add(o);
  const G = new THREE.Group(), I = new THREE.Group(); G.add(I); I.add(q.group); q.group.position.y = -h / 2; scene.add(G);
  const y0 = h - .36, village = buildVillage({ parent: q.body, y0, Q, lamp });
  const n1 = glowSprite(0xffb048, 3.4, 1), n2 = glowSprite(0xffe0a0, 1.5, 1.2); n1.position.set(0, h + .1, .2); n2.position.copy(n1.position); q.body.add(n1, n2);
  const boxLight = new THREE.PointLight(0xffa648, 0, 7, 1.5); scene.add(boxLight);   // the lights always stay in the scene: when their number changes, all shaders are compiled again
  return { G,
    update(s, { x, y, z, k, ax = 0, ay = 0, az = 0, open, showVillage, glow }) { boxLight.intensity = 0; G.visible = k > .002; if (!G.visible) return; G.position.set(x, y, z); G.scale.setScalar(k); G.rotation.set(ax, ay, az, 'YXZ');
      q.lid.rotation.x = -2.74 * open; village.g.visible = showVillage; if (showVillage) village.update(s, open); lining.emissiveIntensity = .02 + .10 * glow;
      n1.visible = n2.visible = glow > .01; n1.material.opacity = .5 * glow; n2.material.opacity = .6 * glow; n1.scale.setScalar(3.4 * k); n2.scale.setScalar(1.5 * k); boxLight.intensity = 4 * glow * k; if (glow > 0) { G.updateMatrixWorld(); q.body.localToWorld(boxLight.position.set(0, h + 1.2, .2)); } } };
}

// ---- ring of stars ----
export function buildStars({ scene, count = 30 }) {
  const m = goldMaterial(); m.emissive = new THREE.Color(0xffa030); m.emissiveIntensity = .28; const T = new Batch(starGeometry(1, .45, .3), m, count); T.frustumCulled = false; T.castShadow = false; scene.add(T);
  const J = new THREE.Vector3(), r = mulberry32(77), A = Array.from({ length: count }, (_, i) => ({ f: (i + r() * .6) / count, n: r() > .45 ? 2 : 1, d: .86 + r() * .34, y: r() * 2 - 1, s: .045 + r() * r() * .085, a: 2 + Math.floor(r() * 4), b: r() * TAU, k: r() }));
  return { update(s, { x, y, z, rx, ry, rz, tilt, size }, camera, l) { for (let i = 0; i < count; i++) { const p = A[i], a = TAU * (p.f + p.n * s.f), c = Math.cos(a) * p.d, e = Math.sin(a) * p.d; J.set(x + c * rx, y + e * tilt * ry + p.y * ry * .62 + .08 * Math.sin(s.wave(4, i)), z + e * rz); const f = pushBehind(J, camera, l); T.put(i, J.x, J.y, J.z, p.s * size * f, .4 * Math.sin(s.wave(3, i * 2)), TAU * p.a * s.f + p.b, .5 * Math.sin(s.wave(2, i))); } T.commit(); } };
}

// ---- golden dust ----
export function buildDust({ scene, Q }) {
  const make = (n, o) => { const p = new Trail(Q.amount(n), o); scene.add(p); return p; };
  const swirl = [make(620, { size: .06, spread: .2, seed: 3, power: 3.4 }), make(420, { size: .05, spread: .34, seed: 4, power: 2.6 })], arcs = [0, 1, 2, 3].map((i) => make(340, { size: .055, spread: .16, seed: 11 + i, power: 3.6 })), air = make(420, { size: .05, spread: 4.2, seed: 21, power: 1.5 }), burst = make(900, { size: .075, spread: 1.9, seed: 31, power: 1.9 }), rising = [make(420, { size: .06, spread: .62, seed: 41, power: 2.4 }), make(260, { size: .045, spread: .34, seed: 42, power: 2.4 })];
  const goldM = goldMaterial(); goldM.emissive = new THREE.Color(0xffb040); goldM.emissiveIntensity = .9; const sh = new THREE.Shape(); sh.moveTo(.13, 0); sh.lineTo(-.09, .095); sh.lineTo(-.04, 0); sh.lineTo(-.09, -.095); sh.closePath();
  const arrowG = new THREE.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 2 }), arrows = arcs.map(() => { const o = new THREE.Mesh(arrowG, goldM); scene.add(o); return o; }), a = V(0, 0, 0), b = V(0, 0, 0);
  const arc = (P, Z, bend) => (u, o) => { const w = 1 - u; o.set(0, 0, 0).addScaledVector(P, w * w).addScaledVector(bend, 2 * u * w).addScaledVector(Z, u * u); o.y += .05 * Math.sin(u * 14); o.x += .04 * Math.sin(u * 11 + 1); };
  return { update(s, d) {
      for (const [i, p] of swirl.entries()) p.update(s, (u, o) => { const q = TAU * (u * 1.15 + i * .5) + s.t * TAU * .15 + i, R = lerp(1.55, 2.0, Math.sin(PI * u)) * 1.05; o.set(Math.cos(q) * R, (u * 2.6 - 1.4) * 1.05 + .25 * Math.sin(q * 2), Math.sin(q) * R * .75); }, 1, 1, d.swirl);
      air.update(s, (u, o) => o.set(lerp(-3.4, 3.4, u), Math.sin(u * 9) * 1.1, -1 + Math.cos(u * 7)), 1, 1, .8);
      d.arcs.forEach((y, i) => { const f = arc(y.from, y.to, y.bend); arcs[i].update(s, f, y.head * 1.25, .85, y.alpha); const k = Math.min(1, y.head), o = arrows[i]; o.visible = y.alpha > .05 && y.head > .06 && y.head < 1.0; if (o.visible) { f(k, a); f(Math.max(0, k - .03), b); o.position.copy(a); o.rotation.set(0, 0, Math.atan2(a.y - b.y, a.x - b.x)); o.scale.setScalar(1.15 * ease(.06, .2, y.head) * ease(1, .9, y.head)); } });
      d.rising.forEach((q, i) => rising[i].update(s, (u, o) => { const w = TAU * u * 1.6 + s.t * TAU * .2; o.set(q.x + Math.cos(w) * q.r * (.75 - .35 * u) + q.r * .5 * u, q.y + u * q.h, q.z + Math.sin(w) * q.r * .6); }, 1, 1, q.a));
      burst.update(s, (u, o) => o.set(d.burst.x + .5 * Math.sin(u * 5), d.burst.y + u * 2.9, d.burst.z), d.burst.head, .9, d.burst.alpha); } };
}

// ---- spruces at the bottom, snow and berries ----
// darker needles, and one simple material for the inner volume and the trunk
const coreM = new THREE.MeshStandardMaterial({ color: 0x07130c, roughness: 1, envMapIntensity: .3 });
const darkSpruce = (o) => { const a = spruce(o); a.traverse((m) => { if (m.isInstancedMesh) m.material.color.setRGB(.60, .70, .66); else if (m.isMesh) m.material = coreM; }); return a; };
export function buildFront({ scene, Q }) {
  const F = new THREE.Group(); scene.add(F); const z = Q.lite ? .10 : .16;
  for (const [x, y, zz, h, sd, k] of [[-2.25, -5.15, -2.6, 3.9, 5, 1.25], [-1.05, -5.1, -3.9, 2.1, 9, 1], [-3.7, -5.3, -4.2, 2.9, 13, 1], [2.5, -5.2, -3.4, 3.1, 17, 1], [1.62, -5.2, -4.6, 1.7, 21, .9], [4.4, -5.2, -4, 3.8, 25, 1], [-5.5, -5.2, -3.4, 4.1, 29, 1], [6.1, -5.2, -3.4, 2.8, 33, 1]]) { const a = darkSpruce({ Q, height: h, width: h * (.25 + .11 * ((sd * .37) % 1)), tiers: Q.lite ? 11 : 15, snow: .5, seed: sd, density: z * k, shadow: false }); a.position.set(x, y, zz); a.rotation.y = sd; F.add(a); }
  // snowdrift
  const D = new THREE.Group(); scene.add(D); const g = new THREE.PlaneGeometry(16, 5, 160, 50); g.rotateX(-PI / 2); const P = g.attributes.position; const bump = (x, zz) => .42 * Math.exp(-((x + 1.7) ** 2) / .9) + .36 * Math.exp(-((x - 1.95) ** 2) / 1.1) + .5 * Math.exp(-((Math.abs(x) - 4.8) ** 2) / 2.4) + .12 * Math.sin(x * 1.7 + zz) * Math.sin(zz * 1.3 + 1) + .03 * Math.sin(x * 6 + zz * 4) - .32 * zz * zz;
  for (let i = 0; i < P.count; i++) P.setY(i, bump(P.getX(i), P.getZ(i))); g.computeVertexNormals(); const snowM = snowMaterial({ tint: 0xf6e4ea, fine: 1.4 }); const q = new THREE.Mesh(g, snowM); q.receiveShadow = true; D.add(q);
  const r = mulberry32(5), berryM = pattern(new THREE.MeshPhysicalMaterial({ color: 0xc01420, roughness: .26, clearcoat: 1, clearcoatRoughness: .08, emissive: 0xffffff, emissiveIntensity: 1 }), 'berry', `vec3 bn=normalize(vNormal), bv=normalize(vViewPosition); float f=1.-abs(dot(bn,bv)); vec3 hl=normalize(vec3(-.42,.62,.66)); float d=dot(bn,hl); diffuseColor.rgb*=mix(vec3(.16,.08,.14),vec3(1.25,1.05,.95),smoothstep(-.55,.85,d))*(1.-.45*f*f)*(.85+.3*n3(vP*5.)); float eye=smoothstep(.90,.96,dot(normalize(vP),normalize(vec3(.35,-.55,.75)))); diffuseColor.rgb*=1.-.85*eye; slR=1.+eye*2.; slE=vec3(1.,.90,.82)*smoothstep(.945,.985,d)*1.5+vec3(.30,.05,.05)*pow(f,3.);`), twigM = new THREE.MeshStandardMaterial({ color: 0x4a2c20, roughness: .9 }), n = Q.lite ? 90 : 150, B = new Batch(new THREE.SphereGeometry(1, 16, 12), berryM, n), S = new Batch(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, 1.3), snowM, n + 160), C = new Batch(new THREE.CylinderGeometry(.35, 1, 1, 6).translate(0, .5, 0), twigM, n + 160), BR = new Batch(new THREE.SphereGeometry(1, 10, 6).scale(1, .10, .42), new THREE.MeshPhysicalMaterial({ color: 0x1c4a2a, roughness: .42, clearcoat: .5, side: THREE.DoubleSide }), 120);
  const spots = [[-1.62, .55], [-2.05, .25], [1.72, .45], [2.15, .2], [-4.4, .4], [4.5, .4], [-3.3, .2], [3.4, .3]], UP = V(0, 1, 0), mt = new THREE.Matrix4(), qt = new THREE.Quaternion();
  const twig = (i, p, q, w) => { const d = q.clone().sub(p), L = d.length(); C.setMatrixAt(i, mt.compose(p, qt.setFromUnitVectors(UP, d.divideScalar(L)), V(w, L, w))); };
  // 5 branches in every bush; berries hang from the twigs with a little snow on top
  const branches = []; for (let i = 0; i < 40; i++) { const [x, zz] = spots[i % 8], a = (Math.floor(i / 8) + r() * .6) / 5 * TAU, R = .22 + r() * .20, H = .30 + r() * .26, X = x + Math.cos(a) * .05, Z = zz + Math.sin(a) * .04, y = bump(X, Z) - .03; branches.push((u) => V(X + Math.cos(a) * R * u, y + H * Math.sin(u * 1.75), Z + Math.sin(a) * R * .7 * u)); }
  branches.forEach((f, i) => { for (let k = 0; k < 4; k++) { const p = f(k / 4), q = f((k + 1) / 4 + .02); twig(n + i * 4 + k, p, q, .013 - k * .0022); q.lerp(p, .4); S.put(n + i * 4 + k, q.x, q.y + .004, q.z, .016 + r() * .012); } for (let k = 0; k < 3; k++) { const p = f(.45 + k * .25), a = r() * TAU; BR.put(i * 3 + k, p.x + Math.cos(a) * .06, p.y + .01, p.z - Math.abs(Math.sin(a)) * .06, .065 + r() * .025, (r() - .5) * .9, -a, .35); } });
  for (let i = 0; i < n; i++) { const f = branches[i % 40], p = f(.30 + .70 * r()), R = .045 + r() * .024, a = r() * TAU, q = V(p.x + Math.cos(a) * .055, p.y - .035 - r() * .05, p.z + Math.sin(a) * .05 + .02); q.y = Math.max(q.y, bump(q.x, q.z) + R * .7); B.put(i, q.x, q.y, q.z, R, (r() - .5) * .8, (r() - .5), 0); S.put(i, q.x, q.y + R * .30, q.z, R * (i % 3 ? .98 : .6)); twig(i, p, q.setY(q.y + R * .8), .006); }
  for (const o of [B, S, C, BR]) { o.commit(); o.frustumCulled = false; o.castShadow = false; D.add(o); }
  const a1 = darkSpruce({ Q, height: 1.0, width: .34, tiers: 10, snow: .5, seed: 41, density: .08, shadow: false }), a2 = darkSpruce({ Q, height: .8, width: .28, tiers: 10, snow: .5, seed: 43, density: .08, shadow: false }); a1.position.set(-2.25, bump(-2.2, -.4) - .1, -.4); a2.position.set(2.3, bump(2.3, -.4) - .1, -.4); D.add(a1, a2);
  return D;
}
