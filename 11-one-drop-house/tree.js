// Olive trees and shrubs: one skeleton gives both the ink lines and the real trunk and leaves
import * as THREE from 'three';
import { mulberry32, swap } from '../shared/utils.js';
import { U, HEAD } from './glsl.js';
import { TREE, SHRUB } from './plan.js';

const V = THREE.Vector3;
function skeleton({ x, y, z, h, seed }) {
  const r = mulberry32(seed), branch = [], detail = [], u = () => r() * 2 - 1;
  const growBranch = (p, d, L, r0, story) => {
    const n = story === 0 ? 7 : 5, pts = [p.clone()], q = p.clone(), dd = d.clone().normalize();
    for (let i = 0; i < n; i++) { dd.add(new V(u() * .42, story ? .10 : .16, u() * .42)).normalize(); q.addScaledVector(dd, L / n); pts.push(q.clone()); }
    branch.push({ pts, r0, r1: r0 * (story === 0 ? .62 : .42) });
    if (story >= 3) { detail.push(q.clone()); return; }
    const k = story === 0 ? 4 : 3, head = r() * 7;
    for (let i = 0; i < k; i++) {
      const a = head + i / k * Math.PI * 2 + u() * .5, e = story === 0 ? .95 : .8, nd = dd.clone().multiplyScalar(.55).add(new V(Math.cos(a) * e, .28 + r() * .3, Math.sin(a) * e));
      growBranch(q, nd, L * (story === 0 ? .62 : .68) * (.85 + r() * .3), r0 * .58, story + 1);
    }
    if (story >= 1) detail.push(q.clone().addScaledVector(dd, L * .25));
  };
  const p = new V(x, y - .1, z); growBranch(p, new V(.35, 1, .1), h * .42, h * .062, 0); growBranch(p.clone().add(new V(.12, 0, .06)), new V(-.5, 1, .2), h * .36, h * .045, 1);
  return { branch, detail, h };
}
export function buildTree(Assembly, Q) {
  const lines = [], leaf = [], Y = Assembly; let ur = .11; const chz = (a, b, w, head) => { ur = (ur * 7.31 + .137) % 1; lines.push([[a.x, a.y, a.z], [b.x, b.y, b.z], w, head, 0, ur]); };
  TREE.forEach((d, di) => {
    const s = skeleton(d), r = mulberry32(d.seed + 90), o = [d.x, d.y, d.z], head = d.y > 4 ? d.y : 0;
    for (const b of s.branch) {
      const c = new THREE.CatmullRomCurve3(b.pts), n = b.pts.length * 2, g = new THREE.TubeGeometry(c, n, 1, 8), P = g.attributes.position;
      for (let i = 0; i <= n; i++) { const m = c.getPointAt(i / n), rr = (b.r0 + (b.r1 - b.r0) * i / n) * (1 + .16 * Math.sin(i * 2.3)); for (let j = 0; j <= 8; j++) { const k = i * 9 + j, turn = 1 + .2 * Math.sin(j / 8 * Math.PI * 6 + i * .8); P.setXYZ(k, m.x + (P.getX(k) - m.x) * rr * turn, m.y + (P.getY(k) - m.y) * rr * turn, m.z + (P.getZ(k) - m.z) * rr * turn); } }
      g.computeVertexNormals(); Y.add(g, { o, t: .6, kind: 5 });
      for (let i = 0; i < b.pts.length - 1; i++) chz(b.pts[i], b.pts[i + 1], b.r0 > .09 ? .05 : .03, head);
    }
    for (const p of s.detail) {   // a tuft of leaves at the tip of a branch
      const R = s.h * .145, count = Q.low ? 30 : 64;
      for (let i = 0; i < count; i++) { const a = r() * 6.283, c = r() * 2 - 1, q = Math.cbrt(r()) * R, e = Math.sqrt(1 - c * c); leaf.push([p.x + Math.cos(a) * e * q * 1.25, p.y + c * q * .8 + R * .15, p.z + Math.sin(a) * e * q * 1.25, .17 + r() * .1, r(), 0, r(), r(), r()]); }
      for (let k = 0; k < (di === 2 ? 1 : 3); k++) {   // a leaf scribble on the drawing
        const m = new V(p.x + (r() - .5) * R * 1.8, p.y + (r() - .3) * R * 1.2, p.z + (r() - .5) * R * 1.8), a0 = r() * 6, q = .12 + r() * .13; let old = null;
        for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * 5.4, z = new V(m.x + Math.cos(a) * q, m.y + Math.sin(a) * q * .9, m.z + Math.sin(a * 1.3) * q * .8); if (old) chz(old, z, .022, head); old = z; }
      }
    }
  });
  for (const [x0, x1, y, z0, z1, count, tall] of SHRUB) {
    const r = mulberry32(Math.round(x0 * 31 + z0 * 7 + 900));
    for (let i = 0; i < count; i++) {
      const x = x0 + (i + .2 + r() * .6) / count * (x1 - x0), z = z0 + r() * (z1 - z0), n = 13 + Math.floor(r() * 6), h = tall * (.7 + r() * .5);
      for (let j = 0; j < n; j++) leaf.push([x, y, z, h * (.65 + r() * .5), r(), 1, j / n + r() * .05, .16 + .62 * r(), r()]);
      if (i % 2 === 0) for (let j = 0; j < 4; j++) { const a = j / 4 * 6.283 + r(); chz(new V(x, y, z), new V(x + Math.cos(a) * h * .4, y + h * .75, z + Math.sin(a) * h * .4), .022, y > 4 ? y : 0); }
    }
  }
  return { lines, leaf: buildLeaf(leaf) };
}
// leaf: a rhombus folded in two; shrub leaves are longer and bent
function buildLeaf(L) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = [], n = 4;
  for (let i = 0; i <= n; i++) P.push(-1, i / n, 0, 0, i / n, 1, 1, i / n, 0);
  for (let i = 0; i < n; i++) for (const j of [0, 1]) { const a = i * 3 + j, b = a + 3; I.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => +(i % 3 === 2)), 3));
  const A = new Float32Array(L.length * 4), B = new Float32Array(L.length * 4); L.forEach((b, i) => { A.set([b[0], b[1], b[2], b[3]], i * 4); B.set([b[4], b[5], b[6], b[7]], i * 4); });
  g.setAttribute('bA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('bB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L.length;
  const VB = 'attribute vec4 bA,bB; uniform float uLeaf,uClock; varying float vU,vX;';
  const VN = `vec3 objectNormal; vec3 bP; { float g=smoothstep(bB.x*.55,bB.x*.55+.45,uLeaf), t=position.y, s=position.x, S=bA.w*g; vU=bB.x; vX=t;
    if(bB.y<.5){ float a=bB.z*6.283, e=(bB.w-.35)*2.4, r=bB.x*40.; vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e)), k=normalize(cross(d,vec3(sin(r),cos(r),.3))), n=cross(k,d);
      float w=sin(3.1416*pow(t,.8))*.21; bP=bA.xyz+S*(d*t+k*s*w+n*(abs(s)*w*.5-t*t*.12)); bP+=.012*sin(uClock*1.3+bA.x*2.+r)*vec3(1.,.4,.7)*t; objectNormal=normalize(n-k*s*.45+vec3(0.,.35,0.)); }
    else { float a=bB.z*6.283, e=bB.w; vec3 h=vec3(cos(a),0.,sin(a)), k=vec3(-h.z,0.,h.x); float w=.075*(1.-pow(t,2.2))*(.55+.45*smoothstep(0.,.3,t))*S*1.25; float rr=S*(e*t+.25*t*t), y=S*(t*(1.05-e*.5)-.32*e*t*t);
      bP=bA.xyz+h*rr+vec3(0.,y,0.)+k*s*w; objectNormal=normalize(vec3(0.,e+.35,0.)-h*(.8-e*.5)*-1.+k*s*.6); } }`;
  const build = (m, shadow) => { m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\n' + VB);
    if (shadow) sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', `${VN.replace('vec3 objectNormal;', 'vec3 objectNormal=vec3(0.);')} vec3 transformed=bP;`);
    else {
      sh.vertexShader = swap(sh.vertexShader, '#include <beginnormal_vertex>', VN); sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', 'vec3 transformed=bP;');
      sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vU,vX;');
      sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(.045,.075,.022),vec3(.20,.25,.09),fract(vU*7.3))*(.55+.75*vX);');
    }
  }; m.customProgramCacheKey = () => 'leaf11' + shadow; return m; };
  const m = new THREE.Mesh(g, build(new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide }), false)); m.customDepthMaterial = build(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), true);
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
