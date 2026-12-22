// Near plan: snowy shore path, railing, lanterns, spruce with a star, frosted tree and bushes
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern, mulberry32, ease, lerp } from './utils.js';
import { spruce, hills, glowSprite } from './trees.js';
import { rod } from './tower.js';
import { bareTree, lightPoints } from './city.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), merge = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
export const shoreX = (z) => { const d = Math.max(84 - z, 0); return 1.6 + .0039 * d * d; };          // line of the right shore
const leftX = (z) => { const d = Math.max(84 - z, 0); return -1.5 - .013 * d * d; };                  // headland on the left
export const ground = (x, z) => { const u = x - shoreX(z); return lerp(-.5, .42, ease(-.35, .45, u)) - .07 * ease(.55, .85, u) * ease(1.75, 1.45, u) + ease(1.6, 5, u) * (.35 + (hills(x * .5 + 9, z * .5) - .4) * 1.1) + (hills(x * 1.6, z * 1.6 + 5) - .45) * .13; };
const groundL = (x, z) => lerp(-.5, .55, ease(.35, -.9, x - leftX(z))) * ease(64, 67, z) - .3 * ease(67, 64, z) + (hills(x * .9 + 3, z * .9) - .4) * .5 * ease(0, -1.5, x - leftX(z));
export const SPRUCE = [6.5, 66.5], LAMPS = [59.5, 50.5, 41, 31].map((z) => [shoreX(z) + 2.35, z]), SMALL_LAMPS = [[shoreX(72.2) + .42, 72.2], [shoreX(63.5) + .42, 63.5], [shoreX(55) + .42, 55]];

// five-pointed star with a tube outline
export function star(R = .5, q = .04, tint = [3.4, 1.7, .5]) {
  const n = [], G = new THREE.Group(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .44 : R; n.push(V(Math.cos(a) * r, Math.sin(a) * r, 0)); }
  const l = []; n.forEach((p, i) => { l.push(rod(p, n[(i + 1) % 10], q, q, 8)); const s = new THREE.SphereGeometry(q, 8, 6); s.translate(p.x, p.y, 0); l.push(s); });
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...tint) }), inner = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(n.map((p) => new THREE.Vector2(p.x, p.y)))), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, .5, .12), transparent: true, opacity: .10, side: 2, depthWrite: false, blending: THREE.AdditiveBlending }));
  G.add(new THREE.Mesh(merge(l), mat), inner); G.mat = mat; G.inner = inner.material; return G;
}

export function shore({ Q, lite }) {
  const G = new THREE.Group(), r = mulberry32(91), lampPoints = [...LAMPS.map(([x, z]) => V(x, ground(x, z) + 2.75, z)), ...SMALL_LAMPS.map(([x, z]) => V(x, ground(x, z) + 1.05, z)), V(SPRUCE[0], 2.2, SPRUCE[1])];
  // ---- snow surface: the warm light of the lanterns is computed right here ----
  const L = lampPoints.length, snowM = pattern(new THREE.MeshStandardMaterial({ color: 0xdfeef4, roughness: .86 }), 'roof-snow1', `
    float d0=max(84.-vP.z,0.), u=vP.x-(1.6+.0039*d0*d0), g=fb3(vP*3.1), g2=n3(vP*34.);
    float trail=smoothstep(.5,.8,u)*smoothstep(1.75,1.45,u); // trodden path and footprints
    float tracks=0.; for(int k=0;k<2;k++){ float o=float(k), z=vP.z+o*3.17, id=floor(z/.37), s=mod(id,2.)*2.-1., h=h12(vec2(id,o+3.)); vec2 q=vec2(u-1.02-o*.27-s*.095-(h-.5)*.09,(fract(z/.37)-.5)*.37); q.x/=.055+.012*step(0.,q.y); q.y/=.135; tracks=max(tracks,smoothstep(1.15,.72,length(q))); }
    slH=g*.09+g2*.006-tracks*.05*trail-trail*.02+trail*.03*n3(vP*12.); diffuseColor.rgb*=.80+.28*g; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.66,.88),tracks*trail*.85+trail*.12);
    float glint=step(.9955,h13(floor(vP*70.)))*step(.55,g2); totalEmissiveRadiance+=vec3(.8,.9,1.2)*glint*.35;
    vec3 glowL=vec3(0.); for(int i=0;i<${L};i++){ vec3 v=uL[i]-vP; float a=dot(v,v); glowL+=max(dot(normalize(v),normalize(vNo+(g2-.5)*.35)),0.)*(i==${L - 1}?.8:(i<${LAMPS.length}?1.5:.42))/(1.+a*(i<${LAMPS.length}?.42:1.1)); }
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.47,.15)*glowL*uI*(1.-tracks*trail*.5);`, { uniforms: { uL: { value: lampPoints }, uI: { value: 2.6 } }, head: `uniform vec3 uL[${L}]; uniform float uI;` });
  const strip = (nx, nz, fx, fy, z0, z1) => { const g = new THREE.PlaneGeometry(1, 1, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = (p.getZ(i) + .5), z = lerp(z0, z1, 1 - (1 - f) ** 1.6), x = fx(p.getX(i) + .5, z); p.setXYZ(i, x, fy(x, z), z); } g.computeVertexNormals(); const m = new THREE.Mesh(g, snowM); m.receiveShadow = true; m.frustumCulled = false; G.add(m); };
  const detail = lite ? .55 : 1; strip(Math.round(110 * detail), Math.round(230 * detail), (f, z) => shoreX(z) - .5 + 34 * f ** 2.1, ground, 2, 96); strip(Math.round(80 * detail), Math.round(90 * detail), (f, z) => leftX(z) + .5 - 26 * (1 - f) ** 2, groundL, 63, 96);

  // ---- railing ----
  { const t = [], railSnow = [], y = (z) => ground(shoreX(z) + .3, z), n = 46, q = 1.05; for (let i = 0; i < n; i++) { const z = 80 - i * q, a = V(shoreX(z) + .3, y(z), z), z2 = z - q, b = V(shoreX(z2) + .3, y(z2), z2); t.push(rod(a.clone().setY(a.y - .15), a.clone().setY(a.y + .62), .026, .022, 8)); const s = new THREE.SphereGeometry(.036, 8, 6); s.translate(a.x, a.y + .64, a.z); t.push(s);
      if (i < n - 1) { for (const h of [.18, .56]) t.push(rod(a.clone().setY(a.y + h), b.clone().setY(b.y + h), .014, .014, 6)); railSnow.push(rod(a.clone().setY(a.y + .578), b.clone().setY(b.y + .578), .024, .024, 7)); for (let k = 1; k < 6; k++) { const c = a.clone().lerp(b, k / 6); t.push(rod(c.clone().setY(c.y + .18), c.clone().setY(c.y + .56), .007, .007, 4)); } } }
    const m = new THREE.Mesh(merge(t), new THREE.MeshStandardMaterial({ color: 0x3a3f4e, metalness: .75, roughness: .42 })), k = new THREE.Mesh(merge(railSnow), new THREE.MeshStandardMaterial({ color: 0xe3ecff, roughness: .9 })); m.castShadow = true; G.add(m, k); }

  // ---- lanterns ----
  const iron = new THREE.MeshStandardMaterial({ color: 0x23262f, metalness: .8, roughness: .38 }), capM = new THREE.MeshStandardMaterial({ color: 0xe6eeff, roughness: .9 }), flameM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.1, 1.55, .5) }), halos = [];
  const lantern = (x, z, H, k) => { const g = new THREE.Group(), y = ground(x, z), profile = [[.11, 0], [.12, .05], [.075, .1], [.07, .3], [.035, .36], [.028, H / k * .94], [.06, H / k * .96], [.03, H / k]].map((a) => new THREE.Vector2(...a)); g.position.set(x, y - .05, z); g.scale.setScalar(k);
    const topY = H / k, metalParts = [new THREE.LatheGeometry(profile, 14)]; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); metalParts.push(rod(V(c * .085, topY, s * .085), V(c * .15, topY + .34, s * .15), .011, .011, 5)); } const roof = new THREE.CylinderGeometry(.03, .19, .13, 4); roof.rotateY(Math.PI / 4 + Math.PI / 4); roof.translate(0, topY + .4, 0); metalParts.push(roof); const collar = new THREE.CylinderGeometry(.1, .06, .04, 4); collar.rotateY(Math.PI / 2); collar.translate(0, topY, 0); metalParts.push(collar);
    const inner = new THREE.CylinderGeometry(.125, .072, .3, 4, 1, true); inner.rotateY(Math.PI / 2); inner.translate(0, topY + .18, 0); const snowCap = new THREE.SphereGeometry(.17, 12, 6, 0, 6.3, 0, 1.4); snowCap.scale(1, .55, 1); snowCap.translate(0, topY + .425, 0);
    const a = new THREE.Mesh(merge(metalParts), iron); a.castShadow = true; g.add(a, new THREE.Mesh(inner, flameM), new THREE.Mesh(snowCap, capM)); G.add(g); const h = glowSprite(0xffa04a, H > 2 ? 2.1 : 1.0, .55); h.position.set(x, y + H + .18 * k, z); G.add(h); halos.push(h); };
  LAMPS.forEach(([x, z]) => lantern(x, z, 2.6, 1.25)); SMALL_LAMPS.forEach(([x, z]) => lantern(x, z, .92, .8));

  // ---- spruce with a star ----
  const [ax, az] = SPRUCE, ay = ground(ax, az) - .1, A = spruce({ Q, height: 7.2, width: 2.05, tiers: lite ? 15 : 20, snow: 1.8, seed: 12, density: lite ? .44 : .5 }); A.position.set(ax, ay, az); G.add(A);
  const mirrorSpruce = spruce({ Q, height: 7.2, width: 2.05, tiers: lite ? 11 : 20, snow: 1, seed: 12, density: lite ? .08 : .12, shadow: false }); mirrorSpruce.position.copy(A.position); mirrorSpruce.visible = false; mirrorSpruce.userData.mirrorOnly = A.userData.noMirror = true; G.add(mirrorSpruce);   // sparse copy for the reflection in the lake
  const bulbs = []; A.tips.forEach((c, i) => { bulbs.push([c.p.x, c.p.y, c.p.z, .15, r()]); for (const f of lite ? [.8, .62] : [.88, .74, .58]) { const q = c.p.clone().multiply(V(f, 1, f)); bulbs.push([q.x + (r() - .5) * .16, q.y + .06 + r() * .1, q.z + (r() - .5) * .16, .10, r()]); } });
  const bulbLights = lightPoints(bulbs, [3.1, 1.02, .16], [3.2, 1.55, .4]); bulbLights.position.copy(A.position); G.add(bulbLights);
  const topStar = star(.56, .042); topStar.position.set(ax, ay + 7.2 + .42, az); topStar.rotation.y = -.15; G.add(topStar); const starGlow = glowSprite(0xffb050, 2.4, .5); starGlow.position.copy(topStar.position); G.add(starGlow);

  // ---- large frosted tree and bushes ----
  const frost = pattern(new THREE.MeshStandardMaterial({ color: 0x5b4a4e, roughness: .9 }), 'roof-frost', `float a=n3(vP*22.), q=smoothstep(-.55,.2,normalize(vNo).y+.6*(a-.4)); diffuseColor.rgb=mix(diffuseColor.rgb*(.5+a*.6),vec3(.84,.90,1.),q); slH=a*.02; totalEmissiveRadiance+=diffuseColor.rgb*vec3(.05,.07,.13);`);
  const D = bareTree({ seed: 8, height: 8.4, levels: lite ? 6 : 7, sides: 4, thick: .062, spread: .6, lean: .14 }), bigTree = new THREE.Mesh(D.geo, frost); bigTree.position.set(-5.1, .1, 74.5); bigTree.castShadow = true; G.add(bigTree);
  // frosted limb that frames the opening shot at the top left, then slides away
  const limb = bareTree({ seed: 14, height: 5.2, levels: lite ? 5 : 6, sides: 4, thick: .036, spread: .7, lean: .1 }), limbMesh = new THREE.Mesh(limb.geo, frost); limbMesh.rotation.z = -1.75; G.add(limbMesh);
  // thick puffs of snow at the branch tips
  const puffM = pattern(new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: .92 }), 'roof-puff', 'float a=n3(vP*30.), b=n3(vP*9.); slH=a*.012+b*.03; diffuseColor.rgb*=(.74+.26*smoothstep(-.7,.5,vNo.y))*(.86+.2*b); totalEmissiveRadiance+=diffuseColor.rgb*vec3(.03,.045,.09);');
  // uneven drift shapes: not a smooth ball but snow with a few bumps
  const drift = (det) => Array.from({ length: 6 }, (_, n) => { const w = mulberry32(300 + n), y = Array.from({ length: 6 }, () => V(w() - .5, w() - .35, w() - .5).normalize()); let g = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3);
    const p = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let q = .74; y.forEach((c, k) => { q += (.2 + .05 * k) * Math.exp(-(1 - v.dot(c)) * 7); }); if (v.y < -.2) q *= 1 + (v.y + .2) * .5; p.setXYZ(i, v.x * q, v.y * q, v.z * q); } g.computeVertexNormals(); return g.toNonIndexed(); });
  const DRIFTS = { 1: drift(1), 2: drift(2), 3: drift(4) };
  const puff = (tips, a, b, seed, det = 2) => { const w = mulberry32(seed), l = tips.map(({ p }) => { const g = DRIFTS[det][Math.floor(w() * 6)].clone(), q = a + (b - a) * w() ** 2; g.scale(q * (1 + w() * .5), q * .84, q * (1 + w() * .3)); g.rotateY(w() * 6.28); g.translate(p.x, p.y + q * .3, p.z); return g; }); return merge(l); };
  const pick = (d, n, k, s) => { const w = mulberry32(s); return d.tips.filter((c) => c.n <= n && w() < k); };
  const treePuffs = new THREE.Mesh(puff(pick(D, 2, .8, 4), .02, .058, 5, 1), puffM); treePuffs.castShadow = true; bigTree.add(treePuffs);
  const limbTips = pick(limb, 2, .9, 6).map((c) => ({ p: V(c.p.x, c.p.y, c.p.z).applyAxisAngle(V(0, 0, 1), -1.75) })), limbPuffs = new THREE.Mesh(puff(limbTips, .018, .062, 7, 2), puffM); limbPuffs.rotation.z = 1.75; limbMesh.add(limbPuffs);
  const B = bareTree({ seed: 77, height: 1.5, levels: 5, sides: 3, thick: .035, spread: .95 }), bushSpots = [], M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < (lite ? 46 : 110); i++) { const onLeft = i % 3 === 0, z = onLeft ? 71 + r() * 12 : 80 - r() * 45, u = r(); if (onLeft) { const x = leftX(z) - .5 - u * 4; bushSpots.push([x, groundL(x, z) - .06, z, .55 + r() * .6]); } else { const x = shoreX(z) + 1.95 + u * u * 7; if (Math.hypot(x - ax, z - az) < 2.1 || LAMPS.some(([a, b]) => Math.hypot(x - a, z - b) < .6)) continue; bushSpots.push([x, ground(x, z) - .06, z, .45 + r() * .75]); } }
  const bushes = new THREE.InstancedMesh(B.geo, frost, bushSpots.length); bushSpots.forEach(([x, y, z, s], i) => bushes.setMatrixAt(i, M4.compose(V(x, y, z), q.setFromEuler(e.set((r() - .5) * .3, r() * 6.28, (r() - .5) * .3)), V(s, s * .8, s)))); bushes.castShadow = true; bushes.frustumCulled = false; G.add(bushes);
  const bushPuffs = new THREE.InstancedMesh(puff(pick(B, 2, .6, 8).slice(0, lite ? 15 : 24), .05, .135, 9, 1), puffM, bushSpots.length); bushPuffs.instanceMatrix.copy(bushes.instanceMatrix); bushPuffs.castShadow = false; bushPuffs.frustumCulled = false; G.add(bushPuffs); bushPuffs.userData.noMirror = bushes.userData.noMirror = treePuffs.userData.noMirror = limbPuffs.userData.noMirror = true;   // not visible in the reflection
  // thick snow pads on the spruce
  const pads = []; A.tips.forEach((c, i) => { for (const [f, m] of [[.86, 1], [.6, .8]]) { if (r() < (f > .8 ? .12 : .4)) continue; const R = Math.hypot(c.p.x, c.p.z) * f, a = Math.atan2(c.p.z, c.p.x) + (r() - .5) * .25, q = (.05 + .085 * Math.min(R, 1.7)) * m * (.7 + r() * .6), g = DRIFTS[2][Math.floor(r() * 6)].clone(); g.scale(q * 1.75, q * .5, q * 1.05); g.rotateZ(-.32); g.rotateY(-a); g.translate(Math.cos(a) * R, c.p.y + .05 + (1 - f) * .22, Math.sin(a) * R); pads.push(g); } });
  const padsMesh = new THREE.Mesh(merge(pads), puffM); padsMesh.receiveShadow = true; A.add(padsMesh);
  // snowy bushes in the lower corners of the final shot (they move with the camera)
  const front = new THREE.Group(), frontPuffs = puff(pick(B, 2, .9, 21).slice(0, 150), .03, .08, 22, 2), FRONT = [[-1.02, -2.62, -5, .95], [-.55, -2.78, -4.7, .7], [-1.45, -2.5, -5.4, 1.05]]; G.add(front);
  for (const [, , , m] of FRONT) { const b = new THREE.Group(); b.add(new THREE.Mesh(B.geo, frost), new THREE.Mesh(frontPuffs, puffM)); b.scale.setScalar(m); b.rotation.y = m * 9; b.traverse((x) => x.layers.set(1)); front.add(b); }
  const updateFront = (s, cam, k, b) => { front.visible = b > .003; if (!front.visible) return; cam.updateMatrixWorld(); front.position.setFromMatrixPosition(cam.matrixWorld); front.quaternion.copy(cam.quaternion); FRONT.forEach(([x, y, z], i) => front.children[i].position.set(x * (1 + 1.45 * k) , y + .45 * k - 1.5 * (1 - b) + .006 * s.wave(3, i), z)); };
  // snowy spruces further back
  for (let i = 0; i < 3; i++) { const z = 55 - i * 12, a = spruce({ Q, height: 4.6 + i * .7, tiers: lite ? 9 : 12, snow: 1, seed: 30 + i, density: lite ? .07 : .14, shadow: false }), x = shoreX(z) + 5.2 + i * 1.1; a.position.set(x, ground(x, z) - .1, z); a.userData.noMirror = true; G.add(a); }

  return { group: G, front: { update: updateFront }, update(s, away) { limbMesh.visible = away < .995; limbMesh.position.set(-.3 - away * 5, 7.08 + .03 * s.wave(2), 75.4); limbMesh.rotation.y = .02 * s.wave(3, 1); bulbLights.update(s, 1); topStar.mat.color.setRGB(3.4, 1.7, .5).multiplyScalar(1 + .18 * s.wave(6)); starGlow.material.opacity = .55 + .12 * s.wave(6); halos.forEach((h, i) => { h.material.opacity = .42 + .03 * s.wave(9 + i % 4, i * 2); }); } };
}
