// Felt: the material, loose wool hairs, a knitted pattern, stitches, a soft star and a bendable tube
import * as THREE from 'three';
import { mulberry32, NOISE, swap, lerp } from './utils.js';

const V3 = THREE.Vector3;
// needle-felted wool: fine fibres in two directions; they fade out far away, once a pixel is as wide as a fibre
const WOOL = `float woolK; float wool(vec3 p){ float e=n3(p*5.)*.3; vec3 q=p+vec3(e,-e,e); woolK=clamp(1.35-length(fwidth(p))*62.,0.,1.);
  return mix(.5,n3(q*vec3(88.,88.,24.))*.55+n3(q.yzx*vec3(82.,82.,22.)+4.)*.45,woolK); }
  float needle(vec3 p){ vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*p; q+=.09*vec3(n3(q*9.),n3(q*9.+7.),n3(q*9.+15.)); return smoothstep(.55,.95,n3(q*12.)*.6+n3(q.zxy*23.)*.4); }`;
// knitted cloth: x counts the columns, y the rows
const KNIT = `float knit(vec2 g){ float c=fract(g.x), sx=abs(c-.5)*2.; float r=fract(g.y+sx*.55); float y=sin(3.14159*r); float x=sin(3.14159*fract(c*2.)); return pow(max(y*x,0.),.55); }`;

// Pattern for a light material: code changes diffuseColor.rgb and slH (height). Works with Lambert and Phong
export function addPattern(m, name, code, { relief = 1, uniforms = {}, head = '', tail = '', glowCode = '' } = {}) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;' + (tail ? 'uniform float uQ;' : '')), '#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vNo=normal; vQ=uv;' + tail);
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;\n${NOISE}\n${head}
      vec3 bumpN(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize((abs(d)+1e-9)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0.;\n{ ${code} }`);
    f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=bumpN(normal,-vViewPosition,slH*${relief.toFixed(4)});`);
    if (glowCode) f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glowCode);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'pattern-' + name; return m;
}

// lit: how much the material glows in its own color (dark text and seams stay dark); sheen: a fluffy edge at grazing angles
export function feltMaterial(tint, { name = 'plain', code = '', head = '', uniforms = {}, relief = 1, sheen = 1, sheenTint = null, lit = 0, extra = '' } = {}) {
  const c = new THREE.Color(tint), u = { uLit: { value: lit }, uSheen: { value: new THREE.Color(sheenTint ?? c).lerp(c, .35).multiplyScalar(.34 * sheen) }, ...uniforms };
  const m = addPattern(new THREE.MeshLambertMaterial({ color: c }), 'felt-' + name, `float j=wool(vP), ig=needle(vP); diffuseColor.rgb*=.78+.42*j-.1*ig; slH=j*.014*woolK-ig*.007; ${code}`,
    { relief, uniforms: u, head: WOOL + KNIT + head + 'uniform float uLit; uniform vec3 uSheen;', glowCode: 'float rim=1.-abs(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=diffuseColor.rgb*(uLit+.1)+uSheen*rim*rim*(.35+.65*max(vNo.y*.5+.5,0.));' + extra });
  m.userData.u = u; return m;
}

let plainFuzz = null;
function fuzzMaterial(lit) {   // hairs that do not glow share one material
  if (!lit && plainFuzz) return plainFuzz;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), u = { uLit: { value: lit } }; m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = swap(s.fragmentShader, '#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    s.fragmentShader = swap(s.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=clamp(diffuseColor.rgb,0.,1.3);');   // keeps the color of hairs thinner than a pixel within range
    s.fragmentShader = swap(swap(s.fragmentShader, '#include <common>', '#include <common>\nuniform float uLit;'), '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLit;');
  };
  m.customProgramCacheKey = () => 'fuzz'; if (!lit) plainFuzz = m; return m;
}

// Wool hairs that stick out of a surface. tint: a Color or (p, n, out) => bool (false: no hair here)
export function fuzz(geo, n, { len = .06, width = .0065, tint = new THREE.Color(1, 1, 1), seed = 1, lean = .8, lit = 0, draw = 1 } = {}) {
  len *= .82; width *= .66;
  const rnd = mulberry32(seed), P = geo.attributes.position, N = geo.attributes.normal, ix = geo.index, T = ix ? ix.count / 3 : P.count / 3, id = (k) => ix ? ix.getX(k) : k;
  const a = new V3(), b = new V3(), c = new V3(), na = new V3(), p = new V3(), nn = new V3(), d = new V3(), w = new V3(), q = new V3(), rr = new V3(), S = new Float32Array(T); let s = 0;
  for (let i = 0; i < T; i++) { a.fromBufferAttribute(P, id(i * 3)); b.fromBufferAttribute(P, id(i * 3 + 1)).sub(a); c.fromBufferAttribute(P, id(i * 3 + 2)).sub(a); s += b.cross(c).length(); S[i] = s; }
  const po = new Float32Array(n * 15), no = new Float32Array(n * 15), ra = new Float32Array(n * 15), I = new Uint32Array(n * 9), rg = new THREE.Color(); let k = 0;
  for (let i = 0; i < n; i++) {
    const h = rnd() * s; let lo = 0, hi = T - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < h) lo = m + 1; else hi = m; }
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    p.set(0, 0, 0); nn.set(0, 0, 0);
    for (const [j, f] of [[0, 1 - u - v], [1, u], [2, v]]) { p.addScaledVector(a.fromBufferAttribute(P, id(lo * 3 + j)), f); nn.addScaledVector(na.fromBufferAttribute(N, id(lo * 3 + j)), f); } nn.normalize();
    if (typeof tint === 'function') { if (tint(p, nn, rg) === false) continue; } else rg.copy(tint);
    const L = len * (.35 + rnd() * rnd() * 1.5), t = .84 + rnd() * .34;
    d.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(lean * (.4 + rnd())).add(nn).normalize();
    w.set(rnd() - .5, rnd() - .5, rnd() - .5).cross(d).normalize().multiplyScalar(width * (.6 + rnd() * .7));
    rr.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
    const o = k * 15, put = (j, x, y) => { po[o + j * 3] = x.x + y * w.x; po[o + j * 3 + 1] = x.y + y * w.y; po[o + j * 3 + 2] = x.z + y * w.z;
      const l = j < 2 ? .8 : j < 4 ? 1.02 : 1.2; ra[o + j * 3] = rg.r * t * l; ra[o + j * 3 + 1] = rg.g * t * l; ra[o + j * 3 + 2] = rg.b * t * l;
      no[o + j * 3] = nn.x + rr.x * .35; no[o + j * 3 + 1] = nn.y + rr.y * .35; no[o + j * 3 + 2] = nn.z + rr.z * .35; };
    q.copy(p).addScaledVector(nn, -.006); put(0, q, 1); put(1, q, -1); q.addScaledVector(d, L * .55); put(2, q, .8); put(3, q, -.8); q.addScaledVector(d.addScaledVector(rr, .75 * draw).normalize(), L * .55); put(4, q, 0);
    const e = k * 5; I.set([e, e + 1, e + 2, e + 2, e + 1, e + 3, e + 2, e + 3, e + 4], k * 9); k++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(po.slice(0, k * 15), 3)); g.setAttribute('normal', new THREE.BufferAttribute(no.slice(0, k * 15), 3)); g.setAttribute('color', new THREE.BufferAttribute(ra.slice(0, k * 15), 3)); g.setIndex(new THREE.BufferAttribute(I.slice(0, k * 9), 1));
  const m = new THREE.Mesh(g, fuzzMaterial(lit)); m.receiveShadow = true; return m;
}

// Makes a surface slightly uneven, like wool pressed by hand
export function uneven(g, k = .02, z = 3, seed = 0) {
  const P = g.attributes.position, N = g.attributes.normal, f = (x, y, w) => Math.sin(x * z + seed) * Math.cos(y * z * 1.3 + seed * 2) + Math.sin(w * z * 1.1 + x * z * .7 + seed * 3) * .7;
  for (let i = 0; i < P.count; i++) { const h = f(P.getX(i), P.getY(i), P.getZ(i)) * k; P.setXYZ(i, P.getX(i) + N.getX(i) * h, P.getY(i) + N.getY(i) * h, P.getZ(i) + N.getZ(i) * h); }
  return g;
}

// Stitches: raised bits of thread along [{p, d (direction), n (surface normal)}]
export function stitches(Y, { len = .1, r = .017, tint = 0xfff0d2, lit = .12 } = {}) {
  const g = new THREE.CapsuleGeometry(r, len - r * 2, 4, 8, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / len * 2; P.setZ(i, P.getZ(i) * .8 + (1 - y * y) * r * .9 - r * .15); } g.computeVertexNormals();
  const m = feltMaterial(tint, { name: 'stitch', lit, relief: .4 }), I = new THREE.InstancedMesh(g, m, Y.length), M = new THREE.Matrix4(), x = new V3();
  Y.forEach((c, i) => { const y = c.d.clone().normalize(), z = c.n.clone().normalize(); x.crossVectors(y, z).normalize(); z.crossVectors(x, y); M.makeBasis(x, y, z).setPosition(c.p); I.setMatrixAt(i, M); });
  I.castShadow = false; I.receiveShadow = true; I.frustumCulled = false; return I;
}
// Evenly spaced stitch places along a line of points, open or closed
export function stitchPath(points, normal, gap = .15) {
  const L = [0]; for (let i = 1; i < points.length; i++) L.push(L[i - 1] + points[i].distanceTo(points[i - 1]));
  const n = Math.max(2, Math.round(L.at(-1) / gap)), Y = []; let k = 0;
  for (let i = 0; i < n; i++) { const l = (i + .5) / n * L.at(-1); while (k < L.length - 2 && L[k + 1] < l) k++; const f = (l - L[k]) / (L[k + 1] - L[k]); Y.push({ p: points[k].clone().lerp(points[k + 1], f), d: points[k + 1].clone().sub(points[k]), n: (typeof normal === 'function' ? normal(l / L.at(-1)) : normal[k]).clone() }); }
  return Y;
}

// Star outline with rounded tips: angle -> radius
const RADII = (() => { const n = 720, a = [], inner = .56; for (let i = 0; i < n; i++) { const x = (i / n * 5 + .5) % 1, t = Math.abs(x - .5) * 2 * Math.PI / 5, A = Math.PI / 5; a.push(inner * Math.sin(A) / (inner * Math.sin(A - t) + Math.sin(t)) || 1); }
  return a.map((_, i) => { let s = 0; for (let j = -19; j <= 19; j++) s += a[(i + j + n) % n]; return s / 39; }); })();
export const starRadius = (b) => { const x = ((b - Math.PI / 2) / (Math.PI * 2) % 1 + 1) % 1 * 720, i = Math.floor(x); return lerp(RADII[i % 720], RADII[(i + 1) % 720], x - i); };
export const starDepth = (r) => Math.sqrt(Math.max(0, 1 - r ** 2.6)) * (1 - .12 * r);
export function starGeometry(R = 1, thick = .3, na = 120, nr = 14) {
  const P = [], U = [], I = [];
  for (const y of [1, -1]) for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) { const b = i / na * Math.PI * 2 + Math.PI / 2, r = Math.sin(j / nr * Math.PI / 2), x = Math.cos(b) * starRadius(b) * r * R, w = Math.sin(b) * starRadius(b) * r * R; P.push(x, w, y * thick * starDepth(r)); U.push(x / R * .5 + .5, w / R * .5 + .5); }
  for (let y = 0; y < 2; y++) for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const o = y * (nr + 1) * na, a = o + j * na + i, b = o + j * na + (i + 1) % na, c = a + na, d = b + na; y ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < na; i++) { N.setXYZ(i, 0, 0, 1); N.setXYZ((nr + 1) * na + i, 0, 0, -1); const a = nr * na + i, b = (nr + 1) * na + a, v = new V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), 0).normalize(); N.setXYZ(a, v.x, v.y, 0); N.setXYZ(b, v.x, v.y, 0); }
  return g;
}

// A tube with a changing radius that is bent again in every frame (rod), or a flat band (scarf end)
export class Tube extends THREE.Mesh {
  constructor(mat, n, q, section) {   // section(u, a) -> [across, thickness]
    const g = new THREE.BufferGeometry(), V = (n + 1) * (q + 1), ix = [], uv = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= q; j++) uv.push(j / q, i / n);
    for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, b = a + q + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    for (const s of ['position', 'normal']) g.setAttribute(s, new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    super(g, mat); Object.assign(this, { n, q, section, frustumCulled: false, castShadow: true, receiveShadow: true }); this.p = Array.from({ length: n + 1 }, () => new V3());
  }
  update(f, across) {   // f(u, out): the axis, across(u, out): direction of the section
    const { n, q, p, section } = this, P = this.geometry.attributes.position, T = new V3(), A = new V3(), B = new V3();
    for (let i = 0; i <= n; i++) f(i / n, p[i]);
    for (let i = 0; i <= n; i++) {
      T.subVectors(p[Math.min(i + 1, n)], p[Math.max(i - 1, 0)]).normalize(); across(i / n, A); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
      for (let j = 0; j <= q; j++) { const [x, y] = section(i / n, j / q * Math.PI * 2), k = i * (q + 1) + j; P.setXYZ(k, p[i].x + A.x * x + B.x * y, p[i].y + A.y * x + B.y * y, p[i].z + A.z * x + B.z * y); }
    }
    P.needsUpdate = true; this.geometry.computeVertexNormals();
    const N = this.geometry.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (q + 1), b = a + q, v = T.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  }
}
