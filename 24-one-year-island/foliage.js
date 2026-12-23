// Leaves: tree crown, cypress, shrub, hanging plant. The volume normal gives the crown its soft light
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { om, std, tube, mergeParts } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const KINDS = { green: 0, fire: 1, shrub: 2, hanging: 3, cypress: 4, ground: 5 };
// a cluster of leaves folded along the middle vein
function leafCluster(num, seed, l, w, scatter = .13, upright = 0) {
  const p = [], n = [], u = [], r = mulberry32(seed);
  for (let i = 0; i < num; i++) {
    const no = V(r() - .5, .3 + r() * .7, r() - .5).normalize(), uz = upright ? V((r() - .5) * .5, 1, (r() - .5) * .5).normalize() : V(r() - .5, r() * .4 - .3, r() - .5).cross(no).normalize(), side = no.clone().cross(uz).normalize(), o = V(r() - .5, r() - .5, r() - .5).multiplyScalar(scatter), L = l * (.75 + r() * .5), k = r();
    const q = (a, b, h, t) => { const e = o.clone().addScaledVector(uz, a * L).addScaledVector(side, b * w).addScaledVector(no, h * L); p.push(e.x, e.y, e.z); n.push(no.x, no.y, no.z); u.push(t, k); };
    q(0, 0, 0, 0); q(.45, .5, .1, .8); q(1, 0, -.16, 1); q(0, 0, 0, 0); q(1, 0, -.16, 1); q(.45, -.5, .1, .8);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
const GEO = { broad: leafCluster(6, 3, .125, .085), small: leafCluster(6, 8, .085, .06, .1), needle: leafCluster(7, 5, .13, .03, .07, 1) };

const LEAF_V = `float w=uF*6.2831853; sway=vec3(sin(w*7.+vP.x*2.+aS.x*3.),.4*sin(w*9.+vP.z*3.),sin(w*8.+vP.y*3.+aS.x*5.))*.011*(1.+aS.y);
  float clip=uSeason.w*(aS.z<1.5?.3:.12); transformed*=1.-clip*step(.35,aS.x);`;
const LEAF_F = `
  float x=vS.x*.55+vS.w*.45, t=vS.z; vec3 r;
  if(t<.5) r=mix(vec3(.045,.145,.016),vec3(.25,.37,.040),x); else if(t<1.5) r=mix(vec3(.55,.085,.006),vec3(1.,.33,.03),x); else if(t<2.5) r=mix(vec3(.035,.115,.014),vec3(.17,.30,.042),x);
  else if(t<3.5) r=mix(vec3(.040,.13,.014),vec3(.19,.34,.045),x); else if(t<4.5) r=mix(vec3(.022,.085,.02),vec3(.095,.20,.045),x); else r=mix(vec3(.08,.17,.02),vec3(.28,.38,.06),x);
  float marks=step(t,1.5), yellow=step(3.5,t)*step(t,4.5);
  vec3 ba=mix(mix(vec3(.10,.28,.03),vec3(.38,.55,.08),x),mix(vec3(.85,.32,.42),vec3(1.,.74,.79),x),max(marks,step(.80,vS.x)*(1.-yellow)));
  vec3 yo=mix(vec3(.035,.17,.015),vec3(.19,.42,.035),x), ku=mix(vec3(.55,.09,.01),vec3(1.,.5,.05),x), qi=mix(vec3(.42,.52,.58),vec3(.92,.96,1.),x);
  if(yellow>.5){ ba=r*1.2; yo=r; ku=r*vec3(1.2,1.,.9); qi=mix(r,qi,smoothstep(.2,.7,x+WN.y*.4)); }
  float fk=F.x+F.y+F.z+F.w; r=mix(r,(ba*F.x+yo*F.y+ku*F.z+qi*F.w)/max(fk,1e-3),min(fk,1.));
  r*=.8+.32*vQ.x; float ao=mix(.10,.98,vS.y*vS.y*.5+vS.y*.5); diffuseColor.rgb=r*ao;
  vec3 k=normalize(vW-cameraPosition); slE+=r*ao*uSunC*(pow(max(dot(k,uSunD),0.),3.)*.35+.06*vS.y)*(1.-F.w*.6);`;

// foliage builder: spots are added, and at the end they become a few InstancedMesh objects
export class Foliage {
  constructor(Q, seed) { this.Q = Q; this.r = mulberry32(seed); this.L = { broad: [], small: [], needle: [] }; this.o = new THREE.Object3D(); }
  addLeaf(geo, p, n, k, ao, kind, color, upright = false) {
    const { o, r } = this; o.position.copy(p); upright ? o.rotation.set((r() - .5) * .5, r() * 6.3, (r() - .5) * .5) : o.rotation.set(r() * 6.3, r() * 6.3, r() * 6.3); o.scale.setScalar(k); o.updateMatrix(); this.L[geo].push({ m: o.matrix.clone(), s: [r(), Math.min(1, Math.max(0, ao)), kind, color], n: [n.x, n.y, n.z] });
  }
  // a round ball: leaves over the shell, the bottom in shadow
  cluster(c, R, kind, { flattened = .8, dense = 1, geo = 'broad', k = 1, color = this.r(), center = null } = {}) {
    const { r } = this, n = this.Q.amount(330 * dense * R * R / (.16 * k * k)), d = V(0, 0, 0), p = V(0, 0, 0), q = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (d.lengthSq() > 1 || d.lengthSq() < .01) { i--; continue; } d.normalize(); if (d.y < -.55 && r() < .7) continue;
      const u = .62 + .4 * Math.sqrt(r()), bo = 1 + .16 * Math.sin(d.x * 6 + color * 9) * Math.cos(d.z * 6 + d.y * 4); p.copy(d).multiplyScalar(R * u * bo); p.y *= flattened; p.add(c);
      if (center) q.subVectors(p, center).normalize().multiplyScalar(.6).add(d).normalize(); else q.copy(d);
      this.addLeaf(geo, p, q, k * (.75 + r() * .5), (u - .6) * 1.1 + .42 + d.y * .42, kind, Math.min(1, Math.max(0, color * .6 + r() * .4)));
    }
  }
  cypress(x, y, z, h, R) {
    const { r } = this, n = this.Q.amount(1300 * h * R / .4), p = V(0, 0, 0), d = V(0, 0, 0);
    for (let i = 0; i < n; i++) { const u = Math.pow(r(), .85), a = r() * 6.283, rr = R * Math.pow(Math.sin(Math.min(1, u * 1.02 + .06) * Math.PI), .62) * (1 - u * .28) * (.72 + .3 * Math.sqrt(r())) * (1 + .13 * Math.sin(a * 5 + u * 17)); d.set(Math.cos(a), .35, Math.sin(a)).normalize(); p.set(x + Math.cos(a) * rr, y + u * h, z + Math.sin(a) * rr); this.addLeaf('needle', p, d, .7 + r() * .45, .3 + .6 * r() + u * .15, KINDS.cypress, r(), true); }
  }
  hanging(x, y, z, nx, nz, l) {   // a twig that hangs from the edge of the island
    const { r } = this, m = this.Q.amount(l * 46), f = r() * 6, rn = r(), p = V(0, 0, 0), n = V(nx, .25, nz).normalize();
    for (let j = 0; j < m; j++) { const u = j / m, e = .05 + .07 * Math.sin(u * 3) + .02 * Math.sin(u * 9 + f); p.set(x + nx * e + Math.sin(u * 6 + f) * .04 + (r() - .5) * .1, y - u * l, z + nz * e + (r() - .5) * .1); this.addLeaf('small', p, n, (1.05 - u * .45) * (.8 + r() * .4), .95 - u * .35 - r() * .25, KINDS.hanging, rn * .7 + r() * .3); }
  }
  finish(U) {
    const g = new THREE.Group(), mat = om(std({ side: THREE.DoubleSide, roughness: .58, envMapIntensity: .75 }), 'leaf', { seed: true, nor: true, v: LEAF_V, f: LEAF_F, bumpScale: 0 }, U);
    for (const t in this.L) { const L = this.L[t]; if (!L.length) continue; for (let i = L.length - 1; i > 0; i--) { const j = this.r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; }
      const inShadow = Math.ceil(L.length * (this.Q.low ? .42 : .6)); const geo = GEO[t].clone(), m = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach((e, i) => m.setMatrixAt(i, e.m)); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((e) => e.s)), 4)); geo.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((e) => e.n)), 3)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.onBeforeShadow = () => { m.count = inShadow; }; m.onAfterShadow = () => { m.count = L.length; }; g.add(m); }
    return g;
  }
}
const BARK = `float a=fb3(vP*vec3(9.,3.,9.)),b=n3(vP*vec3(60.,12.,60.)); diffuseColor.rgb=mix(vec3(.06,.036,.022),vec3(.27,.17,.10),a*.6+b*.4); slH=b*.012; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.92,1.),F.w*smoothstep(.2,.7,WN.y));`;
export const barkMat = (U) => om(std({ roughness: .9 }), 'bark', { f: BARK }, U);
// a tree with a broad crown: bent trunk, spread branches, a ball of leaves at every tip
export function buildTree(F, { x, y, z, h = 1.5, R = .62, kind, seed = 1, topR = .3 }) {
  const r = mulberry32(seed), G = [], foot = V(x, y - .08, z), eg = V((r() - .5) * .28, 0, (r() - .5) * .16), apex = V(x, y + h * .42, z).add(eg), crownCenter = V(apex.x, y + h * .66, apex.z);
  const draw = (a, b, r0, r1, turn, n = 7) => { const P = [], K = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push(a.clone().lerp(b, u).add(V(Math.sin(u * 3.1) * turn, Math.sin(u * 3.14) * Math.abs(turn) * .4, Math.sin(u * 5 + turn * 9) * turn * .4))); K.push(r0 + (r1 - r0) * Math.pow(u, .7)); } G.push(tube(P, K, 7, .13, seed + G.length)); return P; };
  draw(foot, apex, .085, .055, .07);
  const N = 9; for (let i = 0; i < N; i++) {
    const a = i * 2.4 + seed, q = i === 0 ? .1 : .55 + .5 * r(), b = V(crownCenter.x + Math.cos(a) * R * q, y + h * (i === 0 ? .95 : .56 + .3 * r()), crownCenter.z + Math.sin(a) * R * q * .9), P = draw(apex, b, .042, .014, (r() - .5) * .18);
    for (let j = 0; j < 2; j++) draw(P[4 + j], b.clone().add(V((r() - .5) * .5, r() * .2, (r() - .5) * .5)), .018, .007, .04, 4);
    F.cluster(b, topR * (.85 + r() * .4), kind, { flattened: .74, center: crownCenter, color: r() });
  }
  return mergeParts(G);
}
