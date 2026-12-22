// The world in the globe: mountain, viaduct, village, church, spruces. The distant view from the street uses the same geometry.
import * as THREE from 'three';
import { mulberry32, ease } from './utils.js';
import { noise2 } from './nature.js';
import { Kit, relief2, houseMaterial, uLamps, T } from './kit.js';
import { house, church, smallTree } from './house.js';

export const M = .036, RAIL = -.40, FLOOR = -.98; // 1 m, height of the rails, the ground
const RX = 1.4, RZ = .98, CZ = -.12;
const ridge = (x, y) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(noise2(x * f + 31.7 * i + 60, y * f + 17.1 * i + 60) * 2 - 1); s += n * n * a; a *= .5; f *= 2.07; } return s; };
// peak: ridges that spread from the top, with gullies between them
const peak = (x, z, cx, cz, r, H, n, f) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) / r; if (d >= 1) return 0;
  const a = Math.atan2(dx, dz) / 6.283185 * n + f + (noise2(x * 2.6 + 40 + f, z * 2.6 + 40) - .5) * 1.5 * d, tri = Math.abs((a - Math.floor(a)) * 2 - 1), b = a * 2.6 + noise2(x * 6 + 70, z * 6 + 70) * .9, tri2 = Math.abs((b - Math.floor(b)) * 2 - 1);
  const v = 1 - d; return H * (Math.pow(v, 1.12) - (1 - tri) * .62 * d * v - (1 - tri2) * .17 * Math.sqrt(d) * v); };
// railway: a closed ellipse, by arc length
const J = 720, table = [0]; const el = (a, o) => o.set(Math.sin(a) * RX, RAIL, CZ + Math.cos(a) * RZ);
{ const p = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 1; i <= J; i++) table.push(table[i - 1] + el(i / J * 6.283185, p).distanceTo(el((i - 1) / J * 6.283185, q))); }
export const LENGTH = table[J];
export function rail(l, o) { l = ((l % LENGTH) + LENGTH) % LENGTH; let a = 0, b = J; while (b - a > 1) { const c = (a + b) >> 1; table[c] <= l ? a = c : b = c; } return el((a + (l - table[a]) / (table[b] - table[a])) / J * 6.283185, o); }
const elD = (x, z) => (Math.hypot(x / RX, (z - CZ) / RZ) - 1) * 1.1;

// terraces at the foot of the mountain [x, z, height]: houses stand on flat snowy shelves, not on the edge of a cliff
const TERRACES = [];
export function ground(x, z) {
  const r = Math.hypot(x, z), back = ease(.42, -.25, z + .12 * Math.sin(x * 4));
  let h = (noise2(x * 2.2 + 20, z * 2.2 + 20) - .4) * .22 + (noise2(x * 6 + 20, z * 6 + 40) - .5) * .05;
  const q = ridge(x * 1.5 + 3, z * 1.5 + 8);
  const mountain = Math.max(peak(x, z, -.40, -.78, 1.95, 2.95, 5, .2), peak(x, z, .66, -.88, 1.6, 2.4, 5, .6), peak(x, z, -1.22, -.62, 1.2, 1.75, 5, .1), peak(x, z, 1.32, -.55, 1.0, 1.5, 5, .4));
  h += mountain * (.92 + .22 * (q - .35)) * (.30 + .70 * back);
  h += (ease(-.35, -1.2, x) * .5 + ease(.55, 1.35, x) * .34) * ease(.8, .1, z); // side slopes: the village
  const c = Math.hypot(x - 1.0, (z - .08) * 1.1), cliff = ease(.44, .27, c + (noise2(x * 9 + 5, z * 9 + 5) - .5) * .1); h = h * (1 - cliff) + cliff * .66; // the cliff of the church
  { const k = ease(.86, .52, Math.abs(x + .04)) * ease(.52, .36, z) * ease(-.52, -.28, z + .05 * Math.sin(x * 7)); if (k > 0) { const e = .32 + 1.62 * (.36 - z) + (noise2(x * 3.1 + 11, z * 3.1 + 51) - .5) * .30 + (noise2(x * 8 + 11, z * 8 + 51) - .5) * .09; h += (e - h) * k; } } // foothills: slopes instead of a steep wall
  for (const [a, b, l] of TERRACES) { const m = Math.hypot(x - a, (z - b) * .95); if (m < .20) h += (l - h) * ease(.20, .125, m); }
  // a ravine under the bridge, a track bed before the tunnel
  const e = Math.abs(elD(x, z)), old = ease(.1, .5, z); h -= ease(.34, .05, e) * old * .16; const low = RAIL - FLOOR - .02; if (e < .16 && z < .5 && h > low) { const k = ease(.16, .09, e) * ease(-.28, -.05, z); h = h + (low - h) * k; }
  h = Math.max(h, .02 + .04 * noise2(x * 5 + 9, z * 5 + 9)); let y = FLOOR + h;
  const fringe = Math.sqrt(Math.max(0, 1.93 * 1.93 - r * r)); if (y > fringe) y = fringe; return y;
}
{ const T0 = [];
  for (const [q, X] of [[-.31, [-.42, -.14, .13, .40]], [-.07, [-.56, -.29, -.01, .27, .52]], [.19, [-.44, -.15, .14, .40]], [.42, [-.30, .02]]]) X.forEach((x, i) => {
    const l = q + ((i * 7 + 3) % 5 - 2) * .022; let z = .32; while (z > -.5 && ground(x, z) < l) z -= .01; if (T0.every((p) => Math.hypot(p[0] - x, p[1] - z) > .19)) T0.push([x, z, l - FLOOR]); });
  TERRACES.push(...T0); }
function groundGeo(Q) {
  const nr = Q.lite ? 90 : 150, na = Q.lite ? 200 : 340, P = [], U = [], I = [], Rm = 1.725;
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const r = i === nr ? Rm - .06 : Rm * Math.pow(i / (nr - 1), .85), a = j / na * 6.283185, x = Math.sin(a) * r, z = Math.cos(a) * r; P.push(x, i === nr ? -1.12 : ground(x, z), z); U.push(x, z); }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function groundMaterial() {
  return relief2(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9, envMapIntensity: .12 }), 'mountain', `
    float n=fb3(vP*vec3(5.,7.,5.)), m=fb3(vP*vec3(15.,20.,15.)+4.), g=n3(vP*120.); float steep=1.-vNo.y, elev=smoothstep(-.75,.2,vP.y);
    float layer=n3(vec3(vP.x*3.,vP.y*26.+n*7.,vP.z*3.));
    vec3 stone=mix(vec3(.020,.030,.050),vec3(.085,.115,.165),m*.7+.3*layer);
    float qr=1.-smoothstep(.54,.68,steep+(n-.5)*.30+(m-.5)*.34); qr=mix(1.,qr,elev);
    qr=max(qr,smoothstep(1.5,1.62,length(vP.xz))*step(vP.y,-.6)); vec3 snow=mix(vec3(.15,.27,.46),vec3(.36,.50,.74),n*.6+.4*m);
    diffuseColor.rgb=mix(stone,snow,qr); diffuseColor.rgb*=mix(1.,.30,smoothstep(-.98,-1.22,vP.y)); slH=mix(m*.022+layer*.006,n*.02+g*.0010,qr); slR=mix(.85,.62+.4*g,qr);
    // the last pink light on the peaks, and the warm glow of the windows on the snow
    float face=dot(vNo,normalize(vec3(-.80,.30,.50))); float al=smoothstep(.60,1.15,vP.y-.10+.30*(n-.5))*smoothstep(.12,.66,face+(m-.5)*.22);
    float dip=smoothstep(.9,-.9,vP.y)*smoothstep(.1,-1.1,vP.z);
    slE=diffuseColor.rgb*(vec3(6.6,1.95,.72)*al+vec3(.035,.075,.15)+vec3(1.,.33,.06)*(vQ.x/(1.+1.6*vQ.x))*(.6+.8*n)*uLamps*2.6)+vec3(.006,.026,.040)*dip;`, { head: "uniform float uLamps;", uniforms: { uLamps } });
}
// one piece of the viaduct: a pillar and an arch
function archGeo(L) {
  const Y = new Kit(), H = (RAIL - FLOOR) / M + 5, w = L / M, r = w * .37, sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-r, 0); sh.lineTo(-r, H - r - 1.3);
  for (let i = 1; i <= 12; i++) { const a = Math.PI - i / 12 * Math.PI; sh.lineTo(Math.cos(a) * r, H - r - 1.3 + Math.sin(a) * r); }
  sh.lineTo(r, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, H - .4); sh.lineTo(-w / 2, H - .4); sh.closePath();
  const y0 = -H; Y.add(new THREE.ExtrudeGeometry(sh, { depth: 5.2, bevelEnabled: false }), T.PLASTER, '#76808f', [0, y0, -2.6], undefined, 1, .3);
  for (const s of [-1, 1]) { Y.box(w * 1.02, .35, .5, T.PLASTER, '#8a93a2', [0, -.5, s * 2.75], undefined, .4, .1); Y.box(w * 1.02, .9, .22, T.PLASTER, '#7c8595', [0, .1, s * 2.85], undefined, .6, .08); Y.box(1.0, H * .92, .5, T.PLASTER, '#6a7382', [w / 2, y0 + H * .46, s * 2.7], undefined, .2, .1); Y.box(1.4, .35, .8, T.PLASTER, '#8a93a2', [w / 2, y0 + H - r - 1.4, s * 2.7], undefined, .4, .1);
    Y.box(w * 1.04, .16, .1, T.LACQUER, '#554a44', [0, -.12, s * 1.1], undefined, .5, 0); }
  for (let i = 0; i < 6; i++) Y.box(.32, .14, 3.4, T.WOOD, '#4a3426', [w * ((i + .5) / 6 - .5), -.24, 0], undefined, i / 6, 0);
  Y.box(w * 1.02, .2, 5.3, T.SNOW, '#dfe6f2', [0, -.38, 0], undefined, .5, 0); return Y.geo();
}
export function archMaterial() {
  const rMat = houseMaterial(); { const raw = rMat.onBeforeCompile; rMat.onBeforeCompile = (s, r) => { raw(s, r); s.fragmentShader = s.fragmentShader.replace('totalEmissiveRadiance+=slE;', `totalEmissiveRadiance+=slE; { float qt=vP.y/1.15, q1=floor(qt), hz=abs(vNo.z)>.5?vP.x:vP.z, qx=hz/1.9+mod(q1,2.)*.5; vec2 fq=vec2(fract(qx),fract(qt)); float ch=smoothstep(.0,.07,fq.x)*smoothstep(.0,.07,1.-fq.x)*smoothstep(.0,.12,fq.y); if(vNo.y<.5) diffuseColor.rgb*=mix(.62,.88+.24*h12(vec2(floor(qx),q1)),ch);
 float ic=smoothstep(2.75,1.6,abs(vP.z))*smoothstep(-.4,-2.5,vP.y); totalEmissiveRadiance+=vec3(1.,.27,.035)*ic*uLamps*1.7*diffuseColor.rgb; float yq=smoothstep(2.4,3.0,abs(vP.z))*smoothstep(-15.,-5.,vP.y); totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.15,.22)*yq; }`); }; rMat.customProgramCacheKey = () => 'ss-arch'; }
  return rMat;
}
let common = null;
function build(Q) {
  const mat = houseMaterial(), R = mulberry32(77), o = new THREE.Object3D(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), part = [];
  part.push({ g: groundGeo(Q), m: groundMaterial() });
  // viaduct: only the front half
  const n = 30, L = LENGTH / n, rm = []; const rMat = archMaterial();
  for (let i = 0; i < n; i++) { rail((i + .5) * L, v); if (v.z < -.42) continue; rail(i * L, v); rail((i + 1) * L, v2); o.position.copy(v).add(v2).multiplyScalar(.5); o.rotation.set(0, Math.atan2(-(v2.z - v.z), v2.x - v.x), 0); o.scale.setScalar(M); o.updateMatrix(); rm.push(o.matrix.clone()); }
  part.push({ g: archGeo(L), m: rMat, x: rm });
  // houses
  const types = [{ w: 5.5, d: 6, h: 4.2, roof: 3.6, wall: '#c9a583', seed: 1 }, { w: 6.5, d: 6.5, h: 5, roof: 4, wall: '#b88a6a', seed: 2, shutters: '#2f5a4a' }, { w: 5, d: 7, h: 4, roof: 3.8, wall: '#8a5a3c', kind: T.WOOD, timbered: false, seed: 3 }, { w: 6, d: 6, h: 4.4, roof: 3.4, wall: '#b0a59a', kind: T.STONE, timbered: false, seed: 4 }].map((t) => { const Y = new Kit(); house(Y, { ...t, k: true, snow: .5 }); return { g: Y.geo(), x: [] }; });
  const far = types.map((_, i) => { const Y = new Kit(); house(Y, { w: 5.6, d: 6, h: 4.2, roof: 3.6, wall: ['#c9a583', '#b88a6a', '#9a6a4c', '#b0a59a'][i], seed: 11 + i, timbered: false, side: false, door: false, k: true, snow: .5 }); Y.box(5.9, 1.2, 6.2, T.STONE, '#8a8790', [0, -.5, -3]); return { g: Y.geo(), x: [] }; });
  const joy = [], chimney = []; let k = 0;
  const fits = (x, z, d) => joy.every((p) => Math.hypot(p[0] - x, p[1] - z) > d);
  const HOUSES = [[-.62, .28], [-.86, .3], [-1.1, .22], [-.74, .06], [-1.0, .02], [-1.24, .06], [-.52, .46], [-.2, .36], [.05, .42], [.3, .34], [.52, .46], [-.05, .2], [.24, .14], [-.38, .14], [-.95, -.18], [.5, .2], [-.3, 1.12], [.42, 1.2], [.02, 1.3], [-.72, 1.05], [.82, 1.0], [-1.15, .78], [1.2, .62], [1.3, .34], [1.38, .1], [-1.32, .34], [-1.3, -.2], [-1.05, -.3]];
  const R2 = mulberry32(91), EX = []; for (let zz = -1.2; zz < 1.5; zz += .11) for (let xx = -1.5; xx < 1.51; xx += .11) EX.push([xx + (R2() - .5) * .1, zz + (R2() - .5) * .1, 1]); for (let i = EX.length - 1; i > 0; i--) { const j = Math.floor(R2() * (i + 1)); [EX[i], EX[j]] = [EX[j], EX[i]]; }
  let qo = 0, old = 0; const QM = Q.lite ? 10 : 30; // more houses on the hill
  for (const [x, z] of TERRACES) { joy.push([x, z]); o.position.set(x, ground(x, z) - .003, z + .066); o.rotation.set(0, -x * .5 + (R2() - .5) * 1.1, 0); o.scale.setScalar(M * (.66 + .12 * R2())); o.updateMatrix(); far[k++ % 4].x.push(o.matrix.clone()); }
  for (const [x, z, ex] of [...HOUSES, ...EX]) { if (ex && (qo >= QM || ground(x, z) > -.62 || Math.hypot(x, z) > 1.45)) continue; if (Math.abs(elD(x, z)) < .13 || !fits(x, z, .17)) continue; joy.push([x, z]); const t = (ex ? far : types)[k++ % 4]; const ys = [[0, 0], [.09, 0], [-.09, 0], [0, .09], [0, -.12], [.09, .09], [-.09, .09], [.09, -.12], [-.09, -.12]].map(([a, b]) => ground(x + a * (ex ? .75 : 1), z + b * (ex ? .75 : 1))), y = Math.min(...ys); o.position.set(x, ex ? Math.max(...ys) - .012 : y - .004, z); o.rotation.set(0, -x * .35 + (R() - .5) * 1.1, 0); o.scale.setScalar(M * (ex ? .72 : 1) * (1.0 + .25 * R())); o.updateMatrix(); if (y > (ex ? .45 : .1) || Math.max(...ys) - y > (ex ? .3 : .5) || (ex && y < -.85 && ++old > (Q.lite ? 1 : 6))) { if (ex) joy.pop(); continue; } if (ex) { qo++; } t.x.push(o.matrix.clone()); if (!ex && k % 3 === 1 && chimney.length < 10) chimney.push(new THREE.Vector3(x, y + .31, z - .1)); }
  [...types, ...far].forEach((t) => part.push({ g: t.g, m: mat, x: t.x }));
  { const Y = new Kit(); church(Y); o.position.set(1.0, ground(1.0, .1) - .01, .14); o.rotation.set(0, -.5, 0); o.scale.setScalar(M * .92); o.updateMatrix(); part.push({ g: Y.geo(), m: mat, x: [o.matrix.clone()] }); joy.push([1.0, .1]); }
  { const g = part[0].g, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { let w = 0; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (const [a, b] of joy) { const d = (x - a) ** 2 + (z - b - .05) ** 2; if (d < .12) w += Math.exp(-d * 34) * .95; } uv.setXY(i, Math.min(1.3, w) * (1 - .72 * ease(-.25, .45, y)), 0); } }
  // spruces
  for (let s = 0; s < 2; s++) { const x = []; let u = 0; while (x.length < (Q.lite ? 52 : 130) && u++ < 4000) { const a = R() * 6.283, r = Math.sqrt(R()) * 1.6, X = Math.sin(a) * r, Z = Math.cos(a) * r, y = ground(X, Z); if (Z < -.5 || y > .1 || Math.abs(elD(X, Z)) < .12 || (Z > .9 && Math.abs(X) < .95 && y > -.9) || !fits(X, Z, .13) || Math.abs(ground(X + .04, Z) - y) + Math.abs(ground(X, Z + .04) - y) > .09) continue; o.position.set(X, y - .01, Z); o.rotation.set((R() - .5) * .08, R() * 6, (R() - .5) * .08); const q = M * (.55 + .75 * R() * R() + (Z > .9 ? .3 : 0)); o.scale.set(q, q * (1 + .25 * R()), q); if (Math.hypot(X, y + 7 * q, Z) > 1.9) continue; o.updateMatrix(); x.push(o.matrix.clone()); }
    // forest on the slope: between the terraces and above them
    for (let n = 0, w = 0; n < (Q.lite ? 40 : 95) && w < 6000; w++) { const X = (R() - .5) * 2.7, Z = .34 - R() * .85 * (.5 + .5 * R()), y = ground(X, Z); if (y < -.45 || y > .72 || Math.abs(ground(X + .04, Z) - y) + Math.abs(ground(X, Z + .04) - y) > .125 || !fits(X, Z, .105) || (Math.abs(elD(X, Z)) < .12 && Z > -.3) || Math.hypot(X - 1, Z - .1) < .3) continue; const q = M * (.40 + .36 * R()); o.position.set(X, y - .035, Z); o.rotation.set(0, R() * 6, 0); o.scale.set(q, q * (1.05 + .3 * R()), q); o.updateMatrix(); x.push(o.matrix.clone()); n++; }
    part.push({ g: smallTree(s + 1, Q.lite ? 6 : 7, Q.lite ? 8 : 11), m: mat, x }); }
  return { part, chimney };
}
export function world(Q, { shadow = true } = {}) {
  common = common || build(Q); const group = new THREE.Group();
  for (const { g, m, x } of common.part) { const k = x ? new THREE.InstancedMesh(g, m, x.length) : new THREE.Mesh(g, m); if (x) { x.forEach((q, i) => k.setMatrixAt(i, q)); k.computeBoundingSphere(); } k.castShadow = k.receiveShadow = shadow; group.add(k); }
  return { group, chimney: common.chimney, uLamps };
}
