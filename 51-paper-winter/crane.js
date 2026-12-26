// Origami crane: its paper layers are folded again in every frame. open 0: folded up, 1: flying
import * as THREE from 'three';
import { mulberry32, lerp, ease, swap } from './utils.js';
import { Folded, paperMaterial, minus, cross, unit } from './paper.js';

const WHITE = 0xf3efe7, SHADE = 0xb4c3cf, RED = 0xc0161f, DARK_RED = 0x8c0d15;
const WING = [[0, .44, -.44], [.4, .46, -.55], [.95, .37, -.62], [1.48, .19, -.64], [1.86, 0, -.62], [2.36, -.52, -.52]];   // [distance, front edge, back edge]
// j: the place of each point on the folded sheet [towards the head, towards the tail]; points without a place sit in the bottom corner (0,0)
function corners(p, flap, bend, head, j) {   // -> list of triangles [a,b,c,color,gold,folds]
  const T = [], turn = (a, x0, y0) => { const c = Math.cos(a), s = Math.sin(a); return ([x, y, z]) => [x0 + (x - x0) * c - (y - y0) * s, y0 + (x - x0) * s + (y - y0) * c, z * lerp(.25, 1, p)]; };
  const neck = turn(-(1 - p) * 2.25 + head, .1, -.1), tail = turn((1 - p) * 1.45 - head * .4, -.1, -.1), t = (...a) => T.push(a), e = lerp(.2, 1, p);
  const H = [0, lerp(.2, .52, p), 0];
  for (const s of [1, -1]) {
    const F = [.44, .12, .1 * s * e], B = [-.44, .12, .1 * s * e], Ms = [.02, .0, .2 * s * e], D = [0, -.62, 0], Df = [.12, -.46, .03 * s * e], Db = [-.12, -.46, .03 * s * e];
    const y = (a, b, c, k, g = 0, bk) => s > 0 ? t(a, b, c, k, g, bk) : t(c, b, a, k, g, bk && [bk[1], bk[0], bk[2]]);
    const Yk = [.40, lerp(.14, .66, p), .05 * s * e], Yo = [.10, lerp(.16, .34, p), .17 * s * e], Kk = [.60, -.20, 0], Ky = [.26, -.20, .19 * s * e];
    y(F, Yk, Ms, WHITE, .3); y(Yk, Yo, Ms, SHADE, .3); y(Kk, F, Ky, WHITE, .2); y(D, Kk, Ky, SHADE, .2);   // folds of the shoulder and the breast
    y(F, H, Ms, WHITE, .5); y(H, B, Ms, SHADE, .7); y(F, Ms, D, SHADE, .6); y(Ms, B, D, WHITE, .4);
    // neck and head
    const Fn = neck(F), Dn = neck(Df), m = neck([.40, -.14, .13 * s]), Kb = neck([1.24, 1.06, .035 * s]), Kf = neck([1.36, .94, .02 * s]), Tj = neck([1.42, 1.15, 0]), Bm = neck([1.6, 1.09, 0]), Bl = neck([1.56, 1.0, .022 * s]), Tu = neck([2.0, .93, 0]);
    y(Fn, m, Kb, WHITE, .3); y(m, Kf, Kb, WHITE, .3); y(m, Dn, Kf, SHADE, .6); y(F, m, D, SHADE); y(Kb, Kf, Tj, SHADE); y(Kf, Bl, Tj, WHITE, 0, [1, 0, 1]); y(Bl, Bm, Tj, WHITE, 0, [1, 1, 0]); y(Bl, Tu, Bm, RED);
    j?.set(Kb, [.7, 0]).set(Kf, [.7, 0]).set(Tj, [.85, 0]).set(Bm, [.85, 0]).set(Bl, [.85, 0]).set(Tu, [1, 0]);
    // tail
    const Bd = tail(B), Dd = tail(Db), md = tail([-.40, -.16, .13 * s]), Td = tail([-2.15, -.2, 0]); y(md, Bd, Td, WHITE, .7); y(Dd, md, Td, SHADE, .4); y(md, B, D, SHADE); j?.set(Td, [0, 1]);
    // wing: bends along its rows, with a crease in the middle
    let py = .12, pz = .1 * e, old = [F, null, Ms, null, B]; old[1] = F.map((v, i) => (v + Ms[i]) / 2); old[3] = B.map((v, i) => (v + Ms[i]) / 2);   // a fan of four strips
    WING.forEach(([r, a, b], i) => { if (!i) return; const dr = r - WING[i - 1][0], f = lerp(1.55, flap + bend * i * .8, p); py += dr * Math.sin(f); pz += dr * Math.cos(f); const q = [0, .085, .065, .045, .03, 0][i] * p, kx = Math.sin(f) * q, ky = Math.cos(f) * q, qz = i > 3;
      const L = [0, 1, 2, 3, 4].map((k) => { const v = k === 0 || k === 4 ? 0 : k % 2 ? 1 : -1.3; return [lerp(a, b, k / 4), py + ky * v, (pz - kx * v) * s]; }); if (j) L.forEach((v, k) => { const h = Math.min(1, r / 1.86), n = i > 4 ? .5 : k / 4; j.set(v, [h * (1 - n), h * n]); });   // the wing covers the whole triangle like a fan
      for (let k = 0; k < 4; k++) { const c = k % 2 ? (qz ? DARK_RED : SHADE) : qz ? RED : WHITE, u = i === 3 ? .8 : i === 4 ? .5 : .35; if (i < 5) { y(old[k], old[k + 1], L[k + 1], c, u, [1, 1, 0]); y(old[k], L[k + 1], L[k], c, u, [0, 1, 1]); } else y(old[k], old[k + 1], L[k], c, .4); }
      old = L; });
  }
  return T;
}
// uM = 0: the material looks like the red back of the sheet (aS: uv of the sheet), uM = 1: the paper of the crane
function craneMaterial(m) {
  const u = { uM: { value: 1 }, uRed: { value: new THREE.Color(0xb3141d) } }, old = m.onBeforeCompile; m.userData.uM = u.uM;
  m.onBeforeCompile = (s) => {
    old(s); Object.assign(s.uniforms, u); let v = s.vertexShader, f = s.fragmentShader;
    v = swap(v, '#include <common>', '#include <common>\nattribute vec2 aS; varying vec2 vS;'); v = swap(v, '#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;');
    f = swap(f, '#include <common>', '#include <common>\nvarying vec2 vS; uniform float uM; uniform vec3 uRed;');
    f = swap(f, '#include <roughnessmap_fragment>', `if(uM<1.){ vec3 q=texture2D(tM,vS).rgb, c=uRed*(1.+(q.r-.5)*.62); c=mix(c,c*1.12+.012,q.b*.8); float g=smoothstep(.38,.50,texture2D(tM,vS*1.05+.37).g);
      c=mix(c,vec3(1.,.66,.21)*(.75+.5*q.r),g); diffuseColor.rgb=mix(c,diffuseColor.rgb,uM); goldK=mix(g,goldK,uM); }\n#include <roughnessmap_fragment>`);
    f = swap(f, '#include <normal_fragment_maps>', `vec3 nFlat=normal;\n#include <normal_fragment_maps>\nif(uM<1.){ vec3 n2=texture2D(normalMap,vS).xyz*2.-1.; n2.xy*=1.15; normal=normalize(mix(normalize(getTangentFrame(-vViewPosition,nFlat,vS)*n2),normal,uM)); }`);
    f = swap(f, 'max(uLit,.3))', 'max(uLit,.3))*uM+diffuseColor.rgb*.3*(1.-uM)');
    s.vertexShader = v; s.fragmentShader = f;
  };
  const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + '-crane'; return m;
}
export function buildCrane() {
  const q = new Folded(12, .5), J = new Map(), T0 = corners(1, .7, -.05, 0, J), flat = []; for (const [a, b, c, k, g, bk] of T0) { q.tri(a, b, c, k, { g, bk: (bk || [1, 1, 1]) }); }
  // the place and the side of every corner on the folded sheet
  const side = T0.length / 2; T0.forEach(([a, b, c], n) => { for (const v of [a, b, c]) flat.push([...(J.get(v) || [0, 0]), n < side ? 1 : 0]); });
  const m = q.mesh(craneMaterial(paperMaterial({ gold: .8, relief: 1, edge: .34, scale: .9, lit: .16 }))), P = m.geometry.attributes.position, N = m.geometry.attributes.normal, S = new THREE.BufferAttribute(new Float32Array(flat.length * 2), 2), M = new THREE.Matrix4(), F = flat.map(() => new THREE.Vector3()); m.frustumCulled = false; m.geometry.setAttribute('aS', S);
  let last = null;
  // back: the crane returns facing left, so head and tail trade places. The layer folded last is in front, the main layer is behind
  const place = (back) => { last = back; flat.forEach(([a, b, k], i) => { const x = back ? b - a : a - b, y = a + b, top = k !== (back ? 1 : 0); F[i].set(x, y, top ? .04 + .0216 * (x + y) * Math.SQRT1_2 : 0); S.setXY(i, ((top ? -y : x) + 1) * .525, ((top ? -x : y) + 1) * .525); }); S.needsUpdate = true; };
  const p = new THREE.Vector3();
  m.update = ({ open, flap, bend, head = 0, form: d }, sheet, back) => {
    const all = d >= 1; m.material.userData.uM.value = d; if (!all) { if (last !== back) place(back); m.updateMatrixWorld(); sheet.updateMatrixWorld(); M.copy(m.matrixWorld).invert().multiply(sheet.matrixWorld); }
    let i = 0; for (const t of corners(open, flap, bend, head)) { const [a, b, c] = all ? t : t.slice(0, 3).map((v, k) => { p.copy(F[i + k]).applyMatrix4(M); return [lerp(p.x, v[0], d), lerp(p.y, v[1], d), lerp(p.z, v[2], d)]; }); const n = unit(cross(minus(b, a), minus(c, a))); for (const v of [a, b, c]) { P.setXYZ(i, ...v); N.setXYZ(i++, ...n); } } P.needsUpdate = N.needsUpdate = true;
  };
  return m;
}

// trail of golden stars: leaves the tail and drifts back along a long S-shaped curve
export function buildStarTrail(count, path, t0, t1) {
  const q = new Folded(5, 1.4), R = (i) => { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .44 : 1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; };
  for (let i = 0; i < 10; i++) { const a = R(i), b = R((i + 1) % 10); q.tri([0, 0, .3], a, b, 0xffffff); q.tri([0, 0, -.3], b, a, 0xffffff); }
  const mat = paperMaterial({ tint: 0xffbf52, edge: .5, r: .3 }); mat.metalness = .7; mat.emissive.set(0xff9a1c); mat.emissiveIntensity = .3;
  const o = new THREE.InstancedMesh(q.geo(), mat, count), r = mulberry32(77), J = [], M = new THREE.Matrix4(), E = new THREE.Euler(), K = new THREE.Quaternion(), S = new THREE.Vector3(), p = new THREE.Vector3(); o.frustumCulled = false; o.castShadow = true;
  for (let i = 0; i < count; i++) { const t = lerp(t0, t1, (i + r()) / count), b = r(), big = i % 4 === 0, w = big ? .10 : i % 4 === 2 ? .5 : .24; J.push({ t, s: big ? .12 + .12 * b : .018 + .045 * b, d: [(r() - .5) * w, (r() - .5) * w, (r() - .5) * .5], a: r() * 6, b: r() * 6, v: 1 + r() * 1.4, u: Math.min(3.0 + r() * .6, 19.6 - t) }); }
  o.update = (t, wide = 1) => { J.forEach((j, i) => { const y = t - j.t, e = y <= 0 || y > j.u ? 0 : ease(0, .3, y) * (1 - ease(j.u * .7, j.u, y)), a = Math.max(y, 0), k = .5 + a * .35; path(j.t, p); p.x += -1.5 + lerp(.8 * a + .9 * (1 - Math.cos(1.5 * a)) - .5 * Math.sin(1.5 * a), -1.3 * a, wide) + j.d[0] * k; p.y += -.18 - lerp(.82, .52, wide) * a + .62 * wide * (Math.sin(a * 2.1 + .5) - .48) + j.d[1] * k; p.z += j.d[2] * k - lerp(.3, .1, wide) * a; E.set(.5 * Math.sin(j.a + a * j.v), .6 * Math.sin(j.b + a * j.v * .8), j.a + a * .5); M.compose(p, K.setFromEuler(E), S.setScalar(j.s * e + 1e-5)); o.setMatrixAt(i, M); }); o.visible = t > t0 && t < t1 + 4; o.instanceMatrix.needsUpdate = true; };
  return o;
}
