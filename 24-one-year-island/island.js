// Body of the island: lawn, path, rocks, hanging plants, waterfall. Unit of size: radius 2.2
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { noise2 } from '../shared/props.js';
import { om, std, islandUniforms } from './materials.js';
import { Foliage, buildTree, barkMat, KINDS } from './foliage.js';
import { buildHouse } from './houses.js';
import { waterfall } from './waterfall.js';

export const R = 2.2, DEPTH = 2.55;
export const JARS = [{ x: -1.44, z: -1.0 }, { x: 1.44, z: -1.0 }], JAR_R = .54;   // stone stands of the jars
export const COINS_SPOT = { x: 1.1, z: 1.0 };   // coins that stay on the island
export const edgeAt = (a, s) => R * (1 + .045 * Math.sin(a * 3 + s) + .03 * Math.sin(a * 5 + s * 2.1) + .018 * Math.sin(a * 11 + s));
const isFree = (x, z, k = .1) => JARS.every((e) => Math.hypot(x - e.x, z - e.z) > JAR_R + k);
export function groundHeight(x, z, s = 0) { const r = Math.hypot(x, z) / R; return .05 * noise2(x * 2.2 + 5 + s, z * 2.2 + 9) * ease(.35, .8, r) - .16 * ease(.86, 1.02, r); }

const GROUND = `
  float a=fb3(vP*3.1),b=n3(vP*24.),c=n3(vP*70.); vec3 r=mix(vec3(.05,.115,.014),vec3(.21,.29,.045),a*.7+b*.35);
  vec2 q=vP.xz; float yo=min(length((q-vec2(.12,.25))/vec2(1.28,1.02))-1., max(abs(q.x-.2-.1*sin(q.y*2.))-.42,-q.y)); yo+=(n3(vP*5.)-.5)*.22;
  float rock=smoothstep(.06,-.05,yo); float y=crack(vec3(q*3.4,.5)); vec3 t=mix(vec3(.33,.31,.27),vec3(.56,.53,.47),h13(floor(vP*2.7)+3.)*.5+a*.5)*(.8+.3*b); t=mix(vec3(.09,.10,.035),t,smoothstep(.03,.13,y));
  float yn=1.-smoothstep(.35,.75,WN.y); r=mix(r,vec3(.10,.085,.06),yn); r=mix(r,t,rock); slH=b*.006*(1.-rock)+c*.002+rock*smoothstep(.02,.12,y)*.012; slR=mix(1.,.8,rock);
  float mv=F.x+F.y+F.z+F.w; r=mix(r,mix(vec3(.13,.26,.03),vec3(.32,.42,.07),a)*F.x+mix(vec3(.04,.15,.012),vec3(.16,.33,.03),a)*F.y+mix(vec3(.3,.15,.02),vec3(.6,.33,.05),a+b*.3)*F.z+vec3(.8,.87,.95)*F.w,mv*(1.-rock*(1.-F.w*.8))*.9);
  diffuseColor.rgb=r; slE+=vec3(1.,.55,.2)*uCh*.16*smoothstep(1.5,.2,length(q-vec2(.35,.95)));`;
const ROCK = `
  float a=fb3(vP*2.3+vS.x*9.),b=n3(vP*17.),c=n3(vP*49.),y=smoothstep(.10,.0,abs(n3(vP*vec3(5.,3.,5.)+vS.x*20.)-.5)*.9);
  vec3 r=mix(vec3(.20,.155,.115),vec3(.66,.56,.45),a*.62+b*.24+vS.x*.22); r=mix(r,r*vec3(1.12,.92,.72),vS.w*.6); r*=1.-y*.42; r*=mix(.5,1.,vS.y);
  float mx=smoothstep(.25,.75,WN.y+(a-.5)*.7)*smoothstep(-1.5,-.1,vP.y); r=mix(r,mix(vec3(.05,.10,.012),vec3(.17,.25,.03),b),mx*.8*(1.-F.w)); r=mix(r,vec3(.84,.9,.97),F.w*smoothstep(.15,.6,WN.y+(b-.5)*.4));
  diffuseColor.rgb=r; slH=a*.045+b*.014+c*.004-y*.02; slR=.9+.25*b;`;

// a rock cut by planes, with soft facets
function rockGeo(seed, detail) {
  const r = mulberry32(seed), T = Array.from({ length: 15 }, () => ({ n: new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), d: .66 + r() * .3 })), g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  const rad = (d) => { let s = 0; for (const t of T) { const c = d.dot(t.n); if (c > .05) s += Math.pow(c / t.d, 14); } return Math.min(1.25, Math.pow(s + 1e-4, -1 / 14)); };
  const N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), w = new THREE.Vector3(), f = (d, o) => o.copy(d).normalize().multiplyScalar(rad(o));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); Math.abs(v.y) < .8 ? a.set(0, 1, 0) : a.set(1, 0, 0); a.cross(v).normalize(); b.crossVectors(v, a); const o = f(v, new THREE.Vector3()); q.copy(v).addScaledVector(a, .02); f(q.clone(), q).sub(o); w.copy(v).addScaledVector(b, .02); f(w.clone(), w).sub(o); q.cross(w).normalize(); if (q.dot(v) < 0) q.negate();
    p.setXYZ(i, o.x, o.y, o.z); N.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}
const TG = {}; const rockSet = (detail) => TG[detail] ||= [11, 23, 37, 58].map((s) => rockGeo(s, detail));

export function buildIsland(Q, kind, seed) {
  const U = islandUniforms(), g = new THREE.Group(), r = mulberry32(seed * 77 + 5), s = seed, primary = kind === 1;
  // ground surface
  const nr = 26, na = 110, P = [], ix = [], uv = []; for (let i = 0; i <= nr; i++) for (let j = 0; j < na; j++) { const a = j / na * 6.28319, k = i / nr, q = edgeAt(a, s) * k * 1.0, x = Math.cos(a) * q, z = Math.sin(a) * q; P.push(x, groundHeight(x, z, s) - (i === nr ? .12 : 0), z); uv.push(x, z); if (i) { const b = (j + 1) % na, c = (i - 1) * na; ix.push(c + j, c + b, i * na + j, c + b, i * na + b, i * na + j); } }
  const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); yg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); yg.setIndex(ix); yg.computeVertexNormals();
  const ground = new THREE.Mesh(yg, om(std({ roughness: .92 }), 'ground', { f: GROUND }, U)); ground.receiveShadow = true; g.add(ground);
  // inner core and rocks
  const profile = (u) => Math.pow(Math.max(0, 1 - Math.pow(u, 1.12)), .86), mirrorMatrix = om(std({ roughness: .93, envMapIntensity: .8 }), 'rock', { f: ROCK, seed: true, bumpScale: 1 }, U);
  const core = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 18 }, (_, i) => new THREE.Vector2(Math.max(.001, profile(i / 17) * R * .925), -.1 - i / 17 * DEPTH * .96)), 40), om(std({ roughness: 1, side: THREE.DoubleSide }), 'core', { f: `vec4 vS=vec4(.55,.78,0.,.5); ${ROCK} slE+=r*.10;` }, U)); core.castShadow = true; g.add(core);
  const O = new THREE.Object3D(), TL = [[], [], [], []], layers = primary ? 12 : 10; let n = 0;
  for (let i = 0; i < layers; i++) {
    const u = (i + .25) / layers, rr = profile(u) * R * .93, measure = lerp(.4, .2, u), m = Math.max(3, Math.round(6.283 * rr / (measure * 1.02)));
    for (let j = 0; j < m; j++) { const a = (j + (i % 2) * .5 + (r() - .5) * .5) / m * 6.283, k = measure * (.75 + r() * .6), c = edgeAt(a, s) / R; O.position.set(Math.cos(a) * rr * c * (.9 + r() * .1), (i ? -.3 : -.46) - u * DEPTH + (r() - .5) * .12, Math.sin(a) * rr * c * (.9 + r() * .12)); O.rotation.set((r() - .5) * .8, r() * 6.3, (r() - .5) * .8); O.scale.set(k * (.85 + r() * .3), k * (1.05 + r() * .55), k * .8); 
      if (Math.hypot(O.position.x - COINS_SPOT.x, O.position.z - COINS_SPOT.z) < k + .42) O.position.y = Math.min(O.position.y, -.1 - k * 1.25);   // the place of the extra coins stays open
      if (O.position.z > 0 && Math.abs(O.position.x - .2) < .34 + k) O.position.z = Math.min(O.position.z, 2.1 - k * 1.2);   // the way of the waterfall stays open
      O.updateMatrix(); TL[n++ % 4].push([O.matrix.clone(), [r(), lerp(.55, 1, r()) * lerp(1, .85, u), 0, r()]]); }
  }
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = R * (.72 + r() * .24), x = Math.cos(a) * q, z = Math.sin(a) * q; if (!isFree(x, z, .12) || Math.hypot(x - COINS_SPOT.x, z - COINS_SPOT.z) < .52 || (z > 1 && Math.abs(x - .2) < .6)) continue; const k = .05 + r() * .1; O.position.set(x, groundHeight(x, z, s) + k * .3, z); O.rotation.set(r() * 6, r() * 6, r() * 6); O.scale.set(k, k * .8, k); O.updateMatrix(); TL[i % 4].push([O.matrix.clone(), [r(), 1, 0, r()]]); }
  rockSet(Q.low ? 2 : primary ? 5 : 4).forEach((geo, i) => { const L = TL[i], q = geo.clone(), m = new THREE.InstancedMesh(q, mirrorMatrix, L.length); L.forEach((e, j) => m.setMatrixAt(j, e[0])); q.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((e) => e[1])), 4)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); });
  // stands of the jars
  const sg = new THREE.CylinderGeometry(JAR_R + .06, JAR_R + .1, .09, 40), sm1 = om(std({ roughness: .75 }), 'platform', { f: 'float a=fb3(vP*7.),b=n3(vP*50.); diffuseColor.rgb=mix(vec3(.38,.36,.32),vec3(.60,.57,.51),a)*(.85+.25*b); slH=b*.004; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.9,.97),F.w*smoothstep(.5,.9,WN.y));' }, U);
  for (const e of JARS) { const m = new THREE.Mesh(sg, sm1); m.position.set(e.x, .02, e.z); m.receiveShadow = m.castShadow = true; g.add(m); }

  // plants
  const F = new Foliage(Q, seed * 31 + 3), body = [], v = new THREE.Vector3();
  const LAYOUT = {
    0: { cypress: [[-1.18, -.42, 1.55, .17], [1.02, -.5, 1.75, .18], [-.92, -.62, 1.2, .14]], trees: [{ x: -1.5, z: .1, h: .95, R: .32, kind: KINDS.green, topR: .2 }, { x: 1.55, z: .15, h: .95, R: .34, kind: KINDS.green, topR: .2 }] },
    1: { cypress: [[-.66, -1.42, 2.1, .2]], trees: [{ x: -1.46, z: .1, h: 1.22, R: .42, kind: KINDS.green, topR: .24 }, { x: 1.5, z: .06, h: 1.36, R: .5, kind: KINDS.fire, topR: .27 }, { x: .5, z: -1.72, h: 1.15, R: .34, kind: KINDS.green, topR: .2 }] },
    2: { cypress: [[-1.0, -1.5, 1.75, .17], [-.72, -1.7, 2.15, .19]], trees: [{ x: -1.68, z: -.1, h: 1.15, R: .4, kind: KINDS.green, topR: .24 }, { x: 1.74, z: .0, h: 1.2, R: .4, kind: KINDS.fire, topR: .25 }] },
  }[kind];
  for (const [x, z, h, q] of LAYOUT.cypress) F.cypress(x, groundHeight(x, z, s), z, h, q);
  LAYOUT.trees.forEach((d, i) => body.push(buildTree(F, { ...d, y: groundHeight(d.x, d.z, s), seed: seed * 9 + i * 5 + 2 })));
  for (const t of body) { const m = new THREE.Mesh(t, barkMat(U)); m.castShadow = m.receiveShadow = true; g.add(m); }
  for (let i = 0; i < 64; i++) {   // shrubs: dense at the edge, open along the path and in front of the house
    const a = i * 2.39996 + r() * .3, q = R * (.68 + .3 * Math.sqrt(r())), x = Math.cos(a) * q, z = Math.sin(a) * q; if (!isFree(x, z, .16) || (z > .5 && Math.abs(x - .2) < .52) || Math.hypot(x - 1.16, z - 1.3) < .72) continue; const k = .11 + r() * .13; v.set(x, groundHeight(x, z, s) + k * .45, z); F.cluster(v, k, KINDS.shrub, { geo: 'small', k: .85, dense: 1.25, color: r() });
  }
  for (let i = 0; i < 150; i++) { const a = i / 150 * 6.283 + r() * .05, c = edgeAt(a, s) * (.985 + r() * .03), x = Math.cos(a) * c, z = Math.sin(a) * c; if (z > 0 && Math.abs(x - .2) < .4) continue; const l = .16 + Math.pow(r(), 2.4) * 1.0 + .22 * noise2(a * 3 + 9, s); F.hanging(x, -.07, z, Math.cos(a), Math.sin(a), l); if (i % 2) { v.set(x * .97, -.06, z * .97); F.cluster(v, (.1 + r() * .09) * (Math.hypot(x - 1.2, z - 1.6) < .7 ? .7 : 1), KINDS.hanging, { geo: 'small', k: .9, dense: 1.1, color: r() }); } }
  for (let i = 0, k = Q.amount(520); i < k; i++) { const a = r() * 6.283, q = R * Math.sqrt(.3 + .68 * r()), x = Math.cos(a) * q, z = Math.sin(a) * q; if (!isFree(x, z, .1) || Math.hypot((x - .12) / 1.35, (z - .25) / 1.1) < 1 || (z > .4 && Math.abs(x - .2) < .5)) continue; F.addLeaf('small', v.set(x, groundHeight(x, z, s) + .02, z), new THREE.Vector3(0, 1, 0), .6 + r() * .5, .6 + r() * .3, KINDS.ground, r()); }
  g.add(F.finish(U));
  const house = buildHouse(kind, U); g.add(house);
  const water = waterfall(U); water.position.set(.2, 0, 0); g.add(water);
  g.userData.U = U; return g;
}
