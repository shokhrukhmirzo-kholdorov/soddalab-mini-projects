// The look of the tree: growing (uO), lying down into the sheet (uF), a breeze. Leaves and flowers share one material
import * as THREE from 'three';
import { paint, shadowMat } from './materials.js';
import { makeTree } from './tree-shape.js';
import { V } from './tubes.js';
import { R, SURFACE } from './sizes.js';

// lying down: loses its thickness, falls back and fits the circle of the pattern
const FLATTEN = `
uniform float uO,uF,uClock,uFit;
vec3 flatten(vec3 p){ float h=max(p.y-${SURFACE.toFixed(3)},0.);
  p.x+=(sin(uClock*1.6982+h*1.1)*.016+sin(uClock*2.8869+p.z*2.)*.006)*h*(1.-uF); p.z+=sin(uClock*1.3586+h+p.x)*.012*h*(1.-uF);
  float a=smoothstep(0.,1.,smoothstep(.12,.82,uF))*1.5708, k=smoothstep(0.,.8,uF), squash=smoothstep(.05,.62,uF); float m=mix(1.,uFit,k);
  float x=p.x*mix(1.,uFit*.98,k), y=h*m, z=p.z*m*mix(1.,.02,squash); float ground=.012+.05*(1.-smoothstep(.78,1.,uF));
  return vec3(x, ${SURFACE.toFixed(3)}+y*cos(a)-z*sin(a)*.2+ground*sin(a)-smoothstep(.9,1.,uF)*.04, z*cos(a)-y*sin(a)+${(R * .93).toFixed(3)}*k); }
vec3 flattenN(vec3 n){ float a=smoothstep(0.,1.,smoothstep(.12,.82,uF))*1.5708,c=cos(a),s=sin(a); return vec3(n.x,n.y*c+n.z*s,n.z*c-n.y*s); }`;
const TUBE_V = `attribute vec3 aC; attribute float aS; ${FLATTEN}`;
const TUBE = '{ float k=smoothstep(0.,.20,uO*1.22-aS); transformed=flatten(aC+(position-aC)*k*(.55+.45*smoothstep(0.,.75,uO*1.22-aS))); }';
const LEAF_V = `attribute vec3 iP; attribute vec4 iQ; attribute vec4 iS; varying vec2 vT; ${FLATTEN}
vec3 turnT(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`;
const LEAF = `{ float k=smoothstep(0.,.13,uO*1.22-iS.y); vT=iS.zw; vec3 q=position; float yo=1.-k; q.x*=mix(.25,1.,k); q.z+=yo*q.y*q.y*1.2;
  q.z+=sin(uClock*3.3964+iS.z)*.05*q.y*(1.-uF); transformed=flatten(iP+turnT(iQ,q)*iS.x*k*(1.+.25*uF)); }`;
export const DU = { uClock: { value: 0 } };   // breeze: a whole number of waves per loop

function leafGeo() {   // long oval leaf: folded along the middle vein, tip curled
  const p = [], n = [], u = [], ix = [], H = 10, W = 6;
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const v = j / H, s = i / W * 2 - 1, w = .245 * Math.sin(Math.PI * v ** .78) ** .85 + .004, x = s * w; p.push(x, v, .30 * Math.abs(x) + .10 * Math.sin(v * 5.4) * (s * s * .5 + .2) - .16 * v * v); u.push(s, v); n.push(0, 0, 1); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i, b = a + W + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function flowerGeo(n = 6, opened = .62) {   // cup flower: two rows of petals and stamens. uv.x > 1.5: stamens
  const P = [], U = [], X = [], turn = (a, e, x, y, z) => { const c = Math.cos(e), s = Math.sin(e), y2 = y * c - z * s, z2 = y * s + z * c; return [x * Math.cos(a) - y2 * Math.sin(a), x * Math.sin(a) + y2 * Math.cos(a), z2]; };
  for (let q = 0; q < 2; q++) for (let k = 0; k < n; k++) {
    const a = (k + q * .5) / n * Math.PI * 2, e = opened + q * .38, b = P.length / 3, H = 5, W = 4, L = q ? .72 : 1;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const v = j / H, s = i / W * 2 - 1, w = .33 * Math.sin(Math.PI * Math.min(.97, v * .86 + .07)) ** .8 * L; P.push(...turn(a, e, s * w, v * L, .22 * v * v * (1 - s * s) * L + .14 * s * s * w)); U.push(s * .99, v); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = b + j * (W + 1) + i, d = c + W + 1; X.push(c, c + 1, d, d, c + 1, d + 1); }
  }
  const s = new THREE.SphereGeometry(.15, 8, 6), b = P.length / 3; for (let i = 0; i < s.attributes.position.count; i++) { P.push(s.attributes.position.getX(i), s.attributes.position.getY(i), s.attributes.position.getZ(i) + .16); U.push(2, .5); } for (const i of s.index.array) X.push(b + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals(); return g;
}
const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), xx = V();
export function copyFrom(g, L) {   // every copy: position, rotation, [size, birth, phase, tint]
  const n = L.length, P = new Float32Array(n * 3), Q = new Float32Array(n * 4), S = new Float32Array(n * 4), o = new THREE.InstancedBufferGeometry(); o.index = g.index; for (const k in g.attributes) o.setAttribute(k, g.attributes[k]);
  L.forEach((b, i) => { b.p.toArray(P, i * 3); xx.crossVectors(b.d, b.n).normalize(); const z = V().crossVectors(xx, b.d); qt.setFromRotationMatrix(mt.makeBasis(xx, b.d, z)).toArray(Q, i * 4); S.set([b.k, b.s, b.phaseShift, b.tint || 0], i * 4); });
  o.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 3)); o.setAttribute('iQ', new THREE.InstancedBufferAttribute(Q, 4)); o.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); o.instanceCount = n; return o;
}
export const flowerDuplicate = (g, L) => copyFrom(g, L.map((b) => { const x = Math.abs(b.d.y) > .95 ? V(1, 0, 0) : V(0, 1, 0); return { ...b, n: b.d, d: x.addScaledVector(b.d, -x.dot(b.d)).normalize() }; }));

// one shader for leaves and petals; kind: 0 teal leaf, 1 glowing flower, 2 white flower, 3 plain green leaf
export function leafMat(U, kind) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .46, metalness: 0, envMapIntensity: .7, side: THREE.DoubleSide });
  return paint(m, 'leaf', {
    uniforms: { ...U, uKind: { value: kind } }, vertHead: LEAF_V, vert: LEAF, vertN: 'objectNormal=flattenN(turnT(iQ,objectNormal));', metal: true, relief: 1, head: 'uniform float uKind,uF,uClock; varying vec2 vT;',
    code: `
      float s=vQ.x, v=vQ.y, as=abs(s); float yq=(v*1.35-as*.42)*5.5, yw=fwidth(yq), side=abs(fract(yq)-.5), vein=max(1.-smoothstep(.03,.10,as),(1.-smoothstep(.04,.07+yw*1.2,side))*smoothstep(.98,.7,as)*.24*smoothstep(.5,.2,yw)), edge=smoothstep(.86,.95,as)+smoothstep(.965,.99,v);
      if(uKind<.5){ float t=vT.y; vec3 a=mix(vec3(.002,.075,.066),vec3(.018,.33,.235),smoothstep(0.,1.,v)); a=mix(a,mix(a.brg*vec3(.5,.9,.7),a*vec3(.55,.75,1.5),step(0.,t)),min(1.,abs(t)*2.4)); a*=.75+.5*n3(vec3(s*5.,v*9.,vT.x));
        float take=clamp(max(vein,edge),0.,1.); diffuseColor.rgb=mix(a,vec3(1.,.62,.20),take); slM=take*.85; slR=mix(1.,.8,take); slH=take*.006;
        slE=a*(.75+1.5*smoothstep(.9,.0,as)*v)*(1.-take)*(1.-.6*uF)+vec3(.9,.55,.16)*take*.10; }
      else if(uKind<1.5){ float c=step(1.5,s); vec3 a=mix(vec3(1.,.42,.07),vec3(1.,.80,.46),smoothstep(0.,.8,v))*(1.-.22*vein); diffuseColor.rgb=a*.7; slM=0.; slE=mix(a*(.38+1.7*smoothstep(.85,0.,v)),vec3(4.6,2.9,1.0),c)*(.9+.12*sin(uClock*5.0946+vT.x))*(1.-uF); }
      else if(uKind<2.5){ float c=step(1.5,s); diffuseColor.rgb=mix(mix(vec3(.72,.74,.62),vec3(.93,.91,.86),smoothstep(0.,.5,v))*(1.-.10*vein),vec3(.85,.56,.10),c); slM=0.; slR=1.4; }
      else { diffuseColor.rgb=mix(vec3(.025,.085,.03),vec3(.10,.20,.06),n3(vec3(s*2.,v*4.,vT.x*7.)))*(1.+.5*vein); slM=0.; slR=1.1; slH=vein*.004; }`,
  });
}
const tubeMat = (U, core) => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .30, metalness: 1, envMapIntensity: core ? 1 : 2.2 });
  return paint(m, 'branch', { uniforms: { ...U, uCore: { value: core } }, vertHead: TUBE_V, vert: TUBE, vertN: 'objectNormal=flattenN(objectNormal);', metal: true, head: 'uniform float uCore,uClock,uF;', relief: 1,
    code: `float t=n3(vec3(vQ.x*14.,vQ.y*5.,1.)), y=fb3(vP*4.);
      if(uCore<.5){ diffuseColor.rgb=mix(vec3(.42,.22,.07),vec3(1.,.70,.30),smoothstep(.2,.65,y*.6+t*.45)); slR=mix(1.6,.85,t); slH=t*.004; slE=diffuseColor.rgb*vec3(1.,.72,.42)*.11*(1.-uF); }
      else { float o=.5+.5*sin(vQ.y*7.-uClock*6.7928+vQ.x*12.566); vec3 a=mix(vec3(.005,.20,.15),vec3(.07,.90,.62),o*.6+.4*t); diffuseColor.rgb=a*.25; slM=0.; slE=a*(.75+1.5*exp(-max(vP.y-.1,0.)*1.5))*(1.-.7*uF); }` });
};
export function buildTree(data) {
  const D = makeTree(data), G = new THREE.Group(), U = { uO: { value: 0 }, uF: { value: 0 }, uFit: { value: .72 }, uClock: DU.uClock };
  let over = 0, side = 0; for (const b of D.leaves) { over = Math.max(over, b.p.y + b.d.y * b.k); side = Math.max(side, Math.abs(b.p.x) + b.k * 1.1); } U.uFit.value = Math.min(R * 1.80 / (over - SURFACE), R * 1.12 / side);   // stays inside the sheet when it lies down
  const ns = shadowMat('tube', { vert: TUBE, vertHead: TUBE_V, uniforms: U }), bs = shadowMat('leaf', { vert: LEAF, vertHead: LEAF_V, uniforms: U });
  const q = (g, m, d) => { const o = new THREE.Mesh(g, m); o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); return o; };
  q(D.gold, tubeMat(U, 0), ns); q(D.core, tubeMat(U, 1), ns); q(copyFrom(leafGeo(), D.leaves), leafMat(U, 0), bs); q(flowerDuplicate(flowerGeo(), D.flowers), leafMat(U, 1), bs);
  G.userData = { u: U, fit: U.uFit.value, over, D, lay(o, f) { U.uO.value = o; U.uF.value = f; G.visible = o > .001 && f < .9995; } }; return G;
}
