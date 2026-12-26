// Gift boxes: eight-sided walls, a cream lining, stitched bands and a bow
import * as THREE from 'three';
import { pattern } from './pattern.js';

const V3 = THREE.Vector3;
// turns every triangle to the side of its stored normal
function fixWinding(g) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, a = new V3(), b = new V3(), c = new V3(), n = new V3();
  for (let i = 0; i < I.length; i += 3) {
    a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); b.cross(c); n.set(0, 0, 0);
    for (let k = 0; k < 3; k++) { a.fromBufferAttribute(N, I[i + k]); n.add(a); } if (b.dot(n) < 0) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; }
  }
  return g;
}
// rounds the corners of a broken line: [[a,b],...]
export function roundPath(p, r, n = 4) {
  const c = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [ax, ay] = p[i - 1], [x, y] = p[i], [bx, by] = p[i + 1], la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y), q = Math.min(p[i][2] ?? r, la * .48, lb * .48);
    const A = [x + (ax - x) / la * q, y + (ay - y) / la * q], B = [x + (bx - x) / lb * q, y + (by - y) / lb * q];
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; c.push([A[0] * u * u + 2 * x * u * t + B[0] * t * t, A[1] * u * u + 2 * y * u * t + B[1] * t * t]); }
  }
  c.push(p[p.length - 1]); return c;
}
export function merge(gs) {   // joins geometries that have the same attributes
  let v = 0, k = 0; const name = Object.keys(gs[0].attributes); for (const g of gs) { v += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; }
  const r = new THREE.BufferGeometry(), ix = new Uint32Array(k);
  for (const n of name) { const s = gs[0].attributes[n].itemSize, a = new Float32Array(v * s); let o = 0; for (const g of gs) { a.set(g.attributes[n].array, o); o += g.attributes[n].array.length; } r.setAttribute(n, new THREE.BufferAttribute(a, s)); }
  let o = 0, b = 0; for (const g of gs) { const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) ix[o++] = g.index.array[i] + b; else for (let i = 0; i < c; i++) ix[o++] = i + b; b += c; }
  r.setIndex(new THREE.BufferAttribute(ix, 1)); return r;
}
// eight-sided outline, o: how far inside; every corner is slightly rounded
function outline(w, d, c, o, r) {
  const a = w / 2 - o, b = d / 2 - o, k = Math.max(c - .586 * o, .02), q = [[a, b - k], [a - k, b], [-a + k, b], [-a, b - k], [-a, -b + k], [-a + k, -b], [a - k, -b], [a, -b + k]], c2 = [];
  for (let i = 0; i < 8; i++) {
    const A = q[(i + 7) % 8], P = q[i], B = q[(i + 1) % 8], la = Math.hypot(A[0] - P[0], A[1] - P[1]), lb = Math.hypot(B[0] - P[0], B[1] - P[1]), e = Math.min(r, la * .45, lb * .45);
    const n1 = [(P[1] - A[1]) / la, -(P[0] - A[0]) / la], n2 = [(B[1] - P[1]) / lb, -(B[0] - P[0]) / lb];
    for (let j = 0; j <= 4; j++) { const t = j / 4, u = 1 - t; const x = (P[0] + (A[0] - P[0]) / la * e) * u * u + 2 * P[0] * u * t + (P[0] + (B[0] - P[0]) / lb * e) * t * t, y = (P[1] + (A[1] - P[1]) / la * e) * u * u + 2 * P[1] * u * t + (P[1] + (B[1] - P[1]) / lb * e) * t * t; let nx = n1[0] * u + n2[0] * t, ny = n1[1] * u + n2[1] * t; const l = Math.hypot(nx, ny); c2.push([x, y, nx / l, ny / l]); }
  }
  c2.push(c2[0]); return c2;
}
// profile: [[inside, height],...] is swept along the outline; cap: the last ring is closed
export function loft(w, d, c, profile, { r = .05, cap = false } = {}) {
  const n = profile.length, P = [], N = [], U = [], ix = []; let M = 0, s = 0;
  profile.forEach(([o, y], i) => {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, no = ty / l, ny = tx / l;   // outward normal
    if (i) s += Math.hypot(o - profile[i - 1][0], y - profile[i - 1][1]);
    const K = outline(w, d, c, o, r); M = K.length; let u = 0;
    K.forEach(([x, z, nx, nz], j) => { if (j) u += Math.hypot(x - K[j - 1][0], z - K[j - 1][1]); P.push(x, y, z); N.push(nx * no, ny, nz * no); U.push(u, s); });
  });
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  if (cap) { const y = profile[n - 1][1], K = outline(w, d, c, profile[n - 1][0], r), b = P.length / 3; P.push(0, y, 0); N.push(0, cap, 0); U.push(0, 0); K.forEach(([x, z]) => { P.push(x, y, z); N.push(0, cap, 0); U.push(x, z); }); for (let j = 0; j < M - 1; j++) ix.push(b, b + 1 + j, b + 2 + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); return fixWinding(g);
}
// body of a box: the outside and the lining. h: height, t: wall
export function bodyGeometry({ w, d, h, c, t = .09, r = .06 }) {
  const a = roundPath([[.3, 0], [0, 0, .07], [0, h, t * .55], [t * .62, h]], .07, 5), i = roundPath([[t * .62, h], [t, h, t * .38], [t, t, .1], [t + .3, t]], .05, 5);
  const bottom = roundPath([[.3, 0], [.31, 0]], .01, 1); const T = loft(w, d, c, a, { r }), P = loft(w, d, c, bottom, { r, cap: -1 });
  return { outer: merge([T, P]), inner: loft(w, d, c, i, { r, cap: 1 }) };
}
// flat band: along a path in the yz plane, its width goes along x
export function bandGeometry(path, width, thick, x0 = 0, turn = false) {
  const m = 9, P = [], N = [], U = [], ix = []; let s = 0; const section = []; for (let j = 0; j < m; j++) { const a = j / (m - 1) * 2 - 1, q = Math.sign(a) * Math.pow(Math.abs(a), .55); section.push([q * width / 2, thick * (1 - Math.pow(Math.abs(q), 9))]); }
  path.forEach(([y, z], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) s += Math.hypot(y - path[i - 1][0], z - path[i - 1][1]);
    section.forEach(([x, q], j) => { const k = Math.pow(Math.abs(x / width * 2), 14) * Math.sign(x) * .8, v = [x0 + x, y + ny * q, z + nz * q], n = [k, ny * (1 - Math.abs(k)), nz * (1 - Math.abs(k))]; if (turn) { P.push(v[2], v[1], -v[0]); N.push(n[2], n[1], -n[0]); } else { P.push(...v); N.push(...n); } U.push(x / width + .5, s); }); });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); return fixWinding(g);
}

// ---------- materials ----------
export function paperMaterial(tint, { r = .46 } = {}) {   // soft satin paper: fine fibres and a wide, gentle sheen
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: r, sheen: .55, sheenRoughness: .42, sheenColor: new THREE.Color(tint).lerp(new THREE.Color(0xffe4d8), .6), side: THREE.DoubleSide });
  return pattern(m, 'paper', `float a=fb3(vP*1.7), b=n3(vP*vec3(34.,210.,34.)), c=n3(vP*150.);
    diffuseColor.rgb*=(.84+.34*a)*(.955+.05*b+.04*c); slH=b*.00028+c*.00022+a*.004; slR=.82+.30*a+.10*b;`);
}
export function velvetMaterial(tint = 0xeedcc0) {   // cream velvet lining
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: .92, sheen: .7, sheenRoughness: .5, sheenColor: new THREE.Color(0xfff0dc), side: THREE.DoubleSide });
  return pattern(m, 'velvet', 'float a=fb3(vP*5.), c=n3(vP*190.); diffuseColor.rgb*=(.84+.28*a)*(.91+.14*c); slH=c*.0010+a*.004; slE=vec3(.3+2.4*smoothstep(1.,.02,vP.y));');
}
const STITCH = 'float across=abs(vQ.x-.5)*2.; float dash=fract(vQ.y*uStitch); float thread=smoothstep(.055,.02,abs(across-.84))*smoothstep(.06,.16,dash)*smoothstep(.82,.72,dash); float groove=smoothstep(.10,.03,abs(across-.84));';
// Metallic gold: a fine grain and bright lines on the edges. stitches > 0: stitches along the sides
function goldSurface(m, stitches, edge) {
  return pattern(m, 'gold', `${STITCH} float t=step(.1,uStitch), a=fb3(vP*3.1), b=n3(vP*150.), c=n3(vP*330.); float g=smoothstep(.15,.80,b*.55+c*.45); vec3 on=normalize(vNormal), ov=normalize(vViewPosition); float fr=pow(1.-abs(dot(on,ov)),3.); vec3 rf=reflect(-ov,on); float sw=smoothstep(-.95,.75,rf.y*.75-rf.x*.45+.18*(a-.5)); float swell=.5+.5*sin(vP.x*1.5+vP.y*1.9+rf.x*2.6+rf.y*1.7+(a-.5)*.7); sw=clamp(sw*.62+.55*swell*swell,0.,1.2); float gloss=pow(max(0.,1.-abs(rf.y*.8-rf.x*.6-.42+.10*(a-.5))*2.4),3.);
    float q=atan(vNo.z,vNo.x); float e=clamp(abs(vNo.y)*length(vNo.xz)*2.,0.,1.); e=max(e*e,pow(.5-.5*cos(q*8.),3.)*(1.-abs(vNo.y)))*uEdge;
    diffuseColor.rgb*=mix(vec3(.86,.83,.76),vec3(1.06),g)*mix(vec3(.60,.47,.33),vec3(1.42,1.36,1.22),sw)*(.86+.28*n3(vP*vec3(.9,1.5,.9)+3.3)); float glint=smoothstep(.74,.92,n3(vP*210.+9.))*smoothstep(.45,.75,a+.12); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.90,.55),e*.8);
    groove*=t; thread*=t; diffuseColor.rgb*=1.-.55*groove*(1.-thread); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.80,.45),thread*.8);
    slH=g*.00013+a*.0016-groove*.006+thread*.011; slR=mix(1.06,.94,g)*(1.-.45*e)+groove*.5; slE=vec3(1.05,.95,.85)*(.55+1.5*sw)*(.8+.4*a)+vec3(.2*g+2.6*e+3.*glint*sw)+vec3(3.2,2.9,2.2)*(gloss*.9+fr*.8+.55*pow(swell,6.));`, { uniforms: { uStitch: { value: stitches }, uEdge: { value: edge } }, head: 'uniform float uStitch,uEdge;' });
}
const GOLD = { metalness: .94, roughness: .30, emissive: 0x7c6414, emissiveIntensity: .2, side: THREE.DoubleSide };
export const goldBoxMaterial = (tint = 0xeccf7c) => goldSurface(new THREE.MeshStandardMaterial({ ...GOLD, color: tint }), 0, 1);
export const goldBandMaterial = (tint = 0xf8d890, stitches = 13) => goldSurface(new THREE.MeshStandardMaterial({ ...GOLD, color: tint, roughness: .3 }), stitches, 0);
// Red satin: creases, a soft weave and a sheen stretched along the axis
export function satinMaterial(tint = 0xb0141f, { stitched = true, name = 'satin', stitches = 15 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: .47, anisotropy: .75, anisotropyRotation: Math.PI / 2, specularIntensity: .8, sheen: 1, sheenRoughness: .38, sheenColor: new THREE.Color(tint).lerp(new THREE.Color(0xff7a6a), .22), side: THREE.DoubleSide });
  return pattern(m, name, `${STITCH} float t=step(.1,uStitch); vec2 w=vQ+vec2(0.,.05*n3(vec3(vQ*5.,4.))); float a=n3(vec3(w.x*3.2,w.y*5.,1.)), k=n3(vec3(w.x*2.2+w.y*2.,w.y*11.,6.)), b=n3(vec3(vQ.x*30.,vQ.y*190.,2.));
    k=1.-abs(k*2.-1.); k*=k; diffuseColor.rgb*=(.66+.50*a)*(.94+.10*b)*(.84+.26*k)*(1.-.30*smoothstep(.95,1.,across)); slH=b*.00035+a*.010+k*.0042; slR=.84+.30*a;
    groove*=t; thread*=t; diffuseColor.rgb*=1.-.35*groove*(1.-thread); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+vec3(.08,.02,.015),thread); slH+=thread*.005-groove*.004;`, { uniforms: { uStitch: { value: stitched ? stitches : 0 } }, head: 'uniform float uStitch;' });
}
export const goldRibbonMaterial = (tint = 0xf6da7c) => goldSurface(new THREE.MeshStandardMaterial({ ...GOLD, color: tint, roughness: .27 }), 0, 0);

// ---------- bow: four puffy loops and a knot ----------
export function bowGeometry({ L = .78, H = .56, W = .5, fineness = 1, floorY = -.06 } = {}) {
  const gs = [], nu = Math.round(40 * fineness), nv = Math.round(14 * fineness);
  const loop = (angle, yaw, k, phase, k0) => {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, U = g.attributes.uv, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(k0, yaw, angle, 'ZYX')), v = new V3();
    for (let i = 0; i < P.count; i++) {
      const u = U.getX(i), w = U.getY(i) * 2 - 1, s = Math.sin(Math.PI * u), a = Math.pow(s, .72); let x = L * a, y = H * .62 * Math.sin(2 * Math.PI * u) * Math.pow(s, .12);
      const width = W * (.24 + .80 * Math.pow(s, .62)), pf = .17 * w * w; x += (L * .52 - x) * pf; y += -y * pf;
      const j = Math.exp(-x / (L * .3)), crease = Math.sin(w * 8.5 + phase) * .075 * j + Math.sin(w * 4 + phase * 2 + u * 7) * .022 * a, sg = u < .5 ? 1 : -1; y += crease * sg;
      v.set(x * k, (y + .03 * a) * k, w * width / 2 * k * (1 + .06 * Math.sin(u * 9 + phase))).applyQuaternion(q); v.y = floorY + Math.log(1 + Math.exp((v.y - floorY) * 14)) / 14; P.setXYZ(i, v.x, v.y, v.z); U.setXY(i, U.getY(i), u * 2.6 * L);
    }
    g.computeVertexNormals(); return g; };
  gs.push(loop(.56, .22, 1, .3, .7), loop(Math.PI - .56, -.22, 1, 1.7, -.7), loop(.2, -.5, .86, 2.6, .55), loop(Math.PI - .2, .5, .86, 4.1, -.55));
  const t = new THREE.SphereGeometry(1, 26, 18), P = t.attributes.position, U = t.attributes.uv; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const e = 1 + .07 * Math.sin(x * 9) * Math.abs(y); P.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), .8) * .15 * L / .78, Math.max(floorY, Math.sign(y) * Math.pow(Math.abs(y), .7) * .17 * e * L / .78), Math.sign(z) * Math.pow(Math.abs(z), .7) * .19 * e * L / .78); U.setXY(i, U.getX(i), U.getY(i) * .5); }
  t.computeVertexNormals(); gs.push(t); return merge(gs);
}

// A box that opens. The body starts at y=0, the lid turns on a hinge at the back
export function buildBox({ w = 2, d = 2, h = 1.4, c = .3, outside, lining, lidLining = lining, band, bandX = [], bandWidth = .17, lidH = .42, overhang = .06, t = .1 }) {
  const group = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group(), lidInner = new THREE.Group(), g1 = bodyGeometry({ w, d, h, c, t });
  const M = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  M(g1.outer, outside, body); M(g1.inner, lining, body);
  const W = w + overhang * 2, D = d + overhang * 2, g2 = bodyGeometry({ w: W, d: D, h: lidH, c: c + overhang * .586, t: .08 }); for (const g of [g2.outer, g2.inner]) { g.rotateX(Math.PI); g.translate(0, lidH, 0); }
  M(g2.outer, outside, lidInner); M(g2.inner, lidLining, lidInner);
  const bands = new THREE.Group(); body.add(bands);
  if (band) for (const x of bandX) {
    const e = .012, y = roundPath([[.10, -d / 2 - e], [-e, -d / 2 - e], [-e, d / 2 + e], [h + e, d / 2 + e], [h + e, d / 2 - t * 1.05], [h - .35, d / 2 - t * 1.05]], .07, 5); M(bandGeometry(y, bandWidth, .02, x), band, bands);
    const q = roundPath([[0, D / 2 + e], [lidH + e, D / 2 + e], [lidH + e, -D / 2 - e], [0, -D / 2 - e]], .08, 5); M(bandGeometry(q, bandWidth, .02, x), band, lidInner);
  }
  // the lid opens from the back edge
  lid.position.set(0, h - lidH * .55, -d / 2 - overhang * .5); lidInner.position.set(0, 0, d / 2 + overhang * .5); lid.add(lidInner); group.add(body, lid);
  return { group, body, lid, lidInner, bands, w, d, h, lidH, W, D, hingeY: h - lidH * .55 };
}
const evenPath = (y, d) => { const c = [y[0]]; for (let i = 1; i < y.length; i++) { const [a, b] = y[i - 1], [e, f] = y[i], n = Math.max(1, Math.round(Math.hypot(e - a, f - b) / d)); for (let k = 1; k <= n; k++) c.push([a + (e - a) * k / n, b + (f - b) * k / n]); } return c; };
// a cross of ribbon over the lid and the body
export function crossRibbon(q, width, mat) {
  const e = .016, make = (g, parent) => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; parent.add(o); }, T = new THREE.Group(), Q = new THREE.Group();
  for (const [D, d, b] of [[q.D, q.d, false], [q.W, q.w, true]]) {
    make(bandGeometry(roundPath([[0, -D / 2 - e], [q.lidH + e, -D / 2 - e], [q.lidH + e, D / 2 + e], [0, D / 2 + e]], .08, 5).reverse(), width, .022, 0, b), Q);
    make(bandGeometry(evenPath(roundPath([[q.h - .1, d / 2 + e], [-e, d / 2 + e], [-e, -d / 2 - e], [q.h - .1, -d / 2 - e]], .08, 5).reverse(), .04), width, .022, 0, b), T);
  }
  q.body.add(T); q.lidInner.add(Q);
  // both ends of the ribbon are pulled under the box (k: 0..1)
  const pull = (k) => { for (const o of T.children) { const n = o.geometry.index.count / 48, a = Math.min(Math.floor(n / 2), Math.round(n / 2 * k)); o.geometry.setDrawRange(a * 48, (n - 2 * a) * 48); o.visible = n - 2 * a > 0; } };
  return { T, Q, pull };
}
