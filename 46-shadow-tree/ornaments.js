// The ornaments: 49 large pieces on threads. A: a loose cloud, B: a few of them around the form, C: a tree made of the ornaments themselves
import * as THREE from 'three';
import { mulberry32, ease, lerp } from './utils.js';
import { shardGeometry, starGeometry, boxGeometry, ribbonGeometry, capGeometry } from './shapes.js';

const PI2 = Math.PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// AB: opening upwards, BC: gathering into the tree, CA: spreading out (it ends before the loop does, so the loop starts calmly)
export const MOVES = { AB: [1.75, 3.6], BC: [8.7, 11.5], CA: [15.3, 17.9] };
// golden branches of the tree, in tiers with the wall showing between them: [height, side, front or back, length, droop, direction]
const BRANCHES = [[.03, -.56, .42, 1.12, .34, -1], [.05, .58, .4, 1.08, .4, 1], [.0, .1, .8, .95, .22, -1], [.12, -.5, -.5, .9, .3, -1], [.13, .52, -.5, .9, .3, 1],
  [.25, -.55, .4, 1.12, .42, -1], [.24, .56, .42, 1.14, .38, 1], [.27, -.08, .82, .9, .26, 1], [.45, -.54, .4, 1.14, .46, -1], [.47, .56, .4, 1.12, .5, 1], [.46, .1, .8, .85, .3, -1],
  [.35, .5, -.5, .9, .35, 1], [.64, -.52, .4, 1.15, .55, -1], [.66, .54, .4, 1.15, .52, 1], [.82, -.5, .35, 1.2, .7, -1], [.84, .5, .35, 1.2, .75, 1], [.36, -.5, -.5, .9, .35, -1], [-.09, .06, .3, .42, 2.6, 1]];
const radiusAt = (h, E) => E * (1 - .86 * h);

export function buildOrnaments({ scene, Q, total }) {
  const G = new THREE.Group(); scene.add(G);
  const mt = (o) => new THREE.MeshPhysicalMaterial(o), ds = THREE.DoubleSide;
  const gold = mt({ color: 0xf0c46c, metalness: 1, roughness: .13, flatShading: true, envMapIntensity: 1.5, side: ds }), gold2 = mt({ color: 0xf6d080, metalness: 1, roughness: .17, flatShading: true, envMapIntensity: 1.5, side: ds }), goldBall = mt({ color: 0xf0c46c, metalness: 1, roughness: .06, envMapIntensity: 1.5 });
  // flat facets are made slightly convex: every face gets a reflection that runs from light to dark
  for (const m of [gold, gold2, goldBall]) { m.customProgramCacheKey = () => 'convex-gold'; m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 e4=vec4(position,0.);\n#ifdef USE_INSTANCING\ne4=instanceMatrix*e4;\n#endif\nvE=(modelViewMatrix*e4).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+vE*(1.9/(.3+length(vE))));').replace('#include <opaque_fragment>', 'vec3 rA=reflect(-normalize(vViewPosition),normal);\noutgoingLight*=mix(vec3(.62,.55,.42),vec3(2.5,2.45,2.1),smoothstep(-.75,1.,sin(rA.y*3.1+rA.x*2.3+.5)));\n#include <opaque_fragment>');
  }; }
  // emerald glass: see-through in the middle, dense at the edge, glossy on top
  const emerald = mt({ color: 0x02361c, metalness: 0, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.5, emissive: 0x03391d, emissiveIntensity: .5, transparent: true, opacity: .86, specularIntensity: 1 });
  emerald.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float nv=max(dot(normalize(vViewPosition),normal),0.); float mid=pow(nv,1.6); outgoingLight+=vec3(.002,.075,.034)*mid*(.35+.65*smoothstep(-.2,-1.,normal.y-normal.x*.5)); diffuseColor.a=mix(1.,.965,mid); }\n#include <opaque_fragment>`); };
  const paper = mt({ color: 0xe2c08e, roughness: .55, envMapIntensity: .95 }), ribbon = mt({ color: 0xd99c3c, metalness: 1, roughness: .18, envMapIntensity: 1.6 });
  const ballG = new THREE.SphereGeometry(1, Q.lite ? 28 : 48, Q.lite ? 20 : 32), capG = capGeometry();
  const KINDS = {   // parts: [geometry, material] pairs; r: smallest and largest size
    shard: { count: 10, parts: [[shardGeometry(5), gold]], r: [.5, .72] }, shard2: { count: 8, parts: [[shardGeometry(12, .15), gold2]], r: [.44, .62] },
    star: { count: 6, parts: [[starGeometry(), gold]], r: [.2, .31] }, golden: { count: 10, parts: [[ballG, goldBall], [capG, ribbon]], r: [.1, .185] },
    green: { count: 10, parts: [[ballG, emerald], [capG, ribbon]], r: [.13, .205] }, box: { count: 5, parts: [[boxGeometry(), paper], [ribbonGeometry(), ribbon]], r: [.3, .43] },
  };
  const R = mulberry32(2027), items = [], kinds = Object.entries(KINDS);
  for (const [kind, T] of kinds) {
    T.meshes = T.parts.map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, T.count); im.castShadow = true; im.receiveShadow = m !== emerald; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(im); return im; });
    for (let i = 0; i < T.count; i++) items.push({ kind, shard: kind.startsWith('shard'), T, i, size: lerp(T.r[0], T.r[1], (i * .618 + .3) % 1), A: V3(), B: V3(), C: V3(), P: V3(), qA: new THREE.Quaternion(), qB: new THREE.Quaternion(), qC: new THREE.Quaternion(), r: [R(), R(), R(), R(), R(), R()] });
  }
  const N = items.length, eul = new THREE.Euler(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), P = V3(), S = V3(), Y = V3(0, 1, 0), O0 = V3();
  const extent = (e) => (e.shard ? e.size * .36 : e.kind === 'box' ? e.size * .72 : e.size);   // visible radius
  // threads and the small beads on them
  const threadG = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); threadG.translate(0, .5, 0);
  const threads = new THREE.InstancedMesh(threadG, new THREE.MeshStandardMaterial({ color: 0xe6cda0, metalness: .5, roughness: .4, envMapIntensity: 1.3 }), N); threads.frustumCulled = false; G.add(threads);
  const beadG = new THREE.SphereGeometry(1, 14, 10), beads = [mt({ color: 0xd99a42, metalness: 1, roughness: .15, envMapIntensity: 1.5 }), mt({ color: 0x07502b, roughness: .08, clearcoat: 1, emissive: 0x05331b, envMapIntensity: 1.4 })].map((m) => { const a = new THREE.InstancedMesh(beadG, m, N); a.castShadow = true; a.frustumCulled = false; G.add(a); return a; });
  const tree = { x: 0, z: 1.75, height: 4.1, radius: 1.42, starSize: .36 };
  const topStar = new THREE.Mesh(starGeometry(.46, .26), mt({ color: 0xe8b256, metalness: 1, roughness: .15, flatShading: true, envMapIntensity: 1.8 })); topStar.castShadow = true; G.add(topStar);
  const starThread = new THREE.Mesh(threadG, threads.material); G.add(starThread);
  const starA = V3(), starB = V3(), starC = V3(), bT = V3(), bR = V3(), bU = V3(), AXIS_Z = V3(0, 0, 1);

  // takes the candidate farthest from everything already placed, so the pieces keep apart
  const spread = (r, radius, make, placed, tries) => { let best = null, score = -1e9; for (let i = 0; i < tries; i++) { const c = make(r); let d = 1e9; for (const b of placed) d = Math.min(d, Math.hypot(c.u - b.u, c.v - b.v) - radius - b.r); if (d - (c.penalty || 0) > score) { score = d - (c.penalty || 0); best = c; } } best.r = radius; placed.push(best); return best; };

  function arrange(o) {   // o: the layout made in main.js for this screen shape
    Object.assign(tree, { x: o.treeX, height: o.height, radius: o.radius, starSize: o.starForm[3] }); const r = mulberry32(12);
    // A: a cloud with free space in the picture plane, the largest pieces first
    const sorted = [...items].sort((a, b) => extent(b) - extent(a)), placed = [{ u: o.starCloud[0], v: o.starCloud[1], r: .32 }], [x0, x1, y0, y1] = o.cloud;
    for (const [n, e] of sorted.entries()) {
      const c = spread(r, extent(e), (g) => { const a = g(), b = g(), v = lerp(y0, y1, b), u = lerp(x0, x1, a); return { u, v, penalty: o.penalty(u, v) }; }, placed, 160), z = n % 6 === 1 ? lerp(3.6, 4.6, r()) : lerp(2.8, .8, Math.min(1, n / N + r() * .3)), k = (o.eye.z - z) / (o.eye.z - 2.2);
      e.A.set(c.u * k, o.eye.y + (c.v - o.eye.y) * k, z);
      eul.set((e.r[0] - .5) * .8, (e.r[1] - .5) * 1.3, e.kind === 'box' ? (e.r[2] - .5) * .25 : e.shard ? 1.1 + (e.r[2] - .5) * 1.5 : (e.r[2] - .5) * .7); e.qA.setFromEuler(eul);
    }
    if (o.wide < .5) items.forEach((e, i) => { if (i % 4 === 2) e.A.y += 9; });   // fewer pieces on tall screens
    // B: a few pieces around the form, the others go up on their threads and out of the frame
    items.forEach((e) => { const y = o.form.y + 5.2 + e.r[2] * 3.4; e.kB = 1; e.B.set(e.A.x * (1.1 + .3 * e.r[1]), y, lerp(.9, 2.6, e.r[4])); e.qB.copy(e.qA); e.stays = false; });
    for (const [kind, i, x, y, z, k, turn] of o.slots) { const e = items.find((a) => a.kind === kind && a.i === i); e.B.set(o.form.x + x, o.form.y + y, z); e.stays = true; e.kB = k; e.qB.setFromEuler(eul.set(kind === 'box' ? .32 : -.1, kind === 'box' ? .5 : .28, turn)); }
    // C: the tree. Shards are hanging branches in tiers, everything else goes between them
    items.filter((e) => e.shard).forEach((e, i) => {
      const [h, u, front, long, droop, dir] = BRANCHES[i % BRANCHES.length], Rk = radiusAt(h, o.radius), l = Rk * long;
      e.h = Math.max(0, h); e.kC = l / e.size; e.C.set(u * Rk, o.height * (.14 + .8 * h), front * Rk); bT.set(dir, -droop * 1.35, .12 * dir * (i % 2 ? 1 : -1)).normalize();
      bR.set((e.r[0] - .5) * .5 + dir * .12, .42 + (e.r[2] - .5) * .5, 1).normalize(); bU.crossVectors(bR, bT).normalize(); bR.crossVectors(bT, bU); e.qC.setFromRotationMatrix(M.makeBasis(bT, bU, bR));
    });
    const rest = items.filter((e) => !e.shard).sort((a, b) => extent(b) - extent(a)), between = [];
    for (const e of rest) {
      const box = e.kind === 'box', k = box ? .82 : e.kind === 'star' ? .9 : .92;
      const c = spread(r, extent(e) * k, (g) => { const h = Math.pow(g(), 1.35) * (box ? .62 : .84), f = g() * 2 - 1, Rk = radiusAt(h, o.radius) * .97; return { u: f * Rk, v: o.height * (.1 + .82 * h), h, f, Rk, penalty: box ? h * .25 : 0 }; }, between, 200);
      e.h = c.h; e.kC = k * lerp(1, .8, c.h); const cz = Math.sqrt(Math.max(0, 1 - c.f * c.f)) * c.Rk; e.C.set(c.u, c.v, cz * .85 + .12);
      e.qC.setFromEuler(box ? eul.set(.12, c.f * .7 + .35, 0) : eul.set(-.12, c.f * .6, (e.r[2] - .5) * .5));
    }
    for (const e of items) { e.cr = Math.hypot(e.C.x, e.C.z); e.ca = Math.atan2(e.C.x, e.C.z); }
    starA.set(o.starCloud[0], o.starCloud[1], 2.2); starB.set(o.form.x + o.starForm[0], o.form.y + o.starForm[1], o.starForm[2]);
  }

  // a pure function of time
  function update(s, turn) {
    const t = s.t, { AB, BC, CA } = MOVES, tk = t < 5 ? t + total : t;
    for (let i = 0; i < N; i++) {
      const e = items[i], [r0, r1, r2, r3] = e.r;
      const ab = ease(0, 1, (t - AB[0] - (e.stays ? .1 : r0 * .55)) / 1.3), bc = ease(0, 1, (t - BC[0] - e.h * 1.35 - r1 * .22) / 1.3), ca = ease(0, 1, (tk - CA[0] - (1 - e.h) * .35 - r2 * .25) / 2);
      const sway = 1 - .25 * bc * (1 - ca), x1 = s.wave(2 + i % 3, r0 * 6.3), x2 = s.wave(3 + i % 2, r1 * 6.3), x3 = s.wave(1 + i % 2, r3 * 6.3);
      let k = 1;
      if (t < 5 || t < BC[0] + .01) {   // cloud -> form
        P.lerpVectors(e.A, e.B, ab); const g = Math.sin(Math.PI * ab); P.z += g * (e.stays ? .9 : .2); q.slerpQuaternions(e.qA, e.qB, ab); k = lerp(1, e.kB, ab);
        if (t < 5 && ca < 1) k = backToCloud(e, turn, ca, r3);
      } else if (tk < CA[0] + .001) {   // -> tree: down a spiral, each piece to its own tier
        const an = lerp(Math.atan2(e.B.x - tree.x, e.B.z - tree.z) - PI2 * 1.0, e.ca, bc) + turn * bc, g = Math.sin(Math.PI * bc), rr = lerp(Math.hypot(e.B.x - tree.x, e.B.z - tree.z), e.cr, bc) + g * (.55 - e.h * .2);
        P.set(tree.x + Math.sin(an) * rr, lerp(e.B.y, e.C.y, ease(0, .92, bc)), tree.z + Math.cos(an) * rr); q.copy(e.qB).slerp(e.qC, ease(.25, 1, bc)); q.premultiply(qy.setFromAxisAngle(Y, turn * bc - PI2 * (1 - bc) * (bc > 0 ? 1 : 0))); k = lerp(e.kB, e.kC, bc);
      } else k = backToCloud(e, turn, ca, r3);
      P.x += x1 * .045 * sway; e.P.copy(P); P.y += x2 * .022 * sway; q.premultiply(qy.setFromAxisAngle(Y, (x1 * .28 + x3 * .3) * sway)); q.multiply(qy.setFromAxisAngle(AXIS_Z, x2 * .06 * sway));
      M.compose(P, q, S.setScalar(e.size * k)); for (const m of e.T.meshes) m.setMatrixAt(e.i, M);
      const top = (e.shard ? .04 : e.kind === 'box' ? .52 : e.kind === 'star' ? .9 : 1.2) * e.size * k, y0 = P.y + top, thin = lerp(.0045, 0, t > 5 ? bc * (1 - ease(.75, 1, ca)) : 0);
      M.makeScale(thin, Math.max(.001, 14 - y0), thin); M.setPosition(P.x, y0, P.z); threads.setMatrixAt(i, M);
      // beads on the thread
      for (let j = 0; j < 2; j++) { const mr = .022 + .02 * ((r2 * 7 + j * .4) % 1), my = y0 + (.16 + j * .2 + r3 * .5 * (j ? 1 : .4)); M.makeScale(mr, mr, mr); M.setPosition(P.x, my, P.z); beads[(i + j) & 1].setMatrixAt(i, M); }
    }
    for (const [, T] of kinds) for (const m of T.meshes) m.instanceMatrix.needsUpdate = true; threads.instanceMatrix.needsUpdate = true; beads.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    // the star on top
    const ab = ease(AB[0], AB[1] - .3, t), bc = ease(BC[0] + 1.1, BC[1], t), ca = ease(CA[0], CA[1], tk); starC.set(tree.x, tree.height * .985, tree.z);
    if (t < 5) { P.lerpVectors(starC, starA, ca).lerp(starB, ab); P.z += Math.sin(Math.PI * ca) * .7; } else { P.lerpVectors(starB, starC, bc); const rr = Math.sin(Math.PI * bc) * 1.1, an = bc * PI2; P.x += Math.sin(an) * rr; P.z += Math.abs(Math.cos(an)) * rr * .6; P.lerp(starA, ca); P.z += Math.sin(Math.PI * ca) * .7; }
    P.x += s.wave(2, 1) * .02 * (1 - bc); topStar.position.copy(P); const upright = t < 5 ? 1 : bc;
    topStar.rotation.set(0, s.wave(3, .5) * .28 + (t < 5 ? 0 : bc * PI2) + ca * PI2, -.12 * (1 - upright)); const kc = t < 5 ? lerp(lerp(.34, .32, ca), tree.starSize, ab) : lerp(lerp(tree.starSize, .34, bc), .32, ca);
    topStar.scale.setScalar(kc * (1 + .4 * Math.exp(-(((t - BC[1]) / .16) ** 2)))); starThread.position.copy(P); starThread.position.y += kc * .9; { const w = .0055 * (t < 5 ? 1 : 1 - ease(.0, .3, bc) * (1 - ease(17, 18, t))); starThread.scale.set(w, 12, w); }
  }
  // tree -> cloud: opening outwards, turning slowly
  function backToCloud(e, turn, ca, r3) {
    const an = e.ca + turn, g = Math.sin(Math.PI * ca); O0.set(tree.x + Math.sin(an) * e.cr, e.C.y, tree.z + Math.cos(an) * e.cr); P.lerpVectors(O0, e.A, ca);
    P.x += (e.C.x * .75 + (e.r[0] - .5)) * g; P.z += (.35 + r3 * .7) * g; P.y += (e.r[1] - .35) * .9 * g;
    q.copy(e.qC).premultiply(qy.setFromAxisAngle(Y, turn)).slerp(e.qA, ca); q.premultiply(qy.setFromAxisAngle(Y, (1 - ca) * ca * 2.2)); return lerp(e.kC, 1, ca);
  }
  return { tree, items, update, arrange, topStar, threads, starThread };
}
