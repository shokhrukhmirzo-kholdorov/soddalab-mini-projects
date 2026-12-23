// Materials: every surface uses one shader and differs only by uKind (so the page opens fast)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern } from '../shared/utils.js';

export const TIME = { value: new THREE.Vector2() };   // water waves: they go round once per loop
export const KIND = { plain: 0, marble: 1, leather: 2, mint: 3, paper: 4, water: 5, stone: 6 };

const CODE = `
  float fw=clamp(length(fwidth(vP))*uOl,0.,1.);
  if(uKind==1||uKind==6){
    vec3 p=vP*uOl; float w=fb3(p*.55+3.); float a=abs(sin(dot(p,vec3(.9,.65,.55))+w*8.));
    float vein=pow(1.-a,9.); float b=abs(sin(dot(p,vec3(-1.7,1.9,1.1))+w*13.)); float fineVein=pow(1.-b,16.)*(1.-smoothstep(.02,.2,fw));
    diffuseColor.rgb*=mix(vec3(.92,.905,.91),vec3(1.04,1.02,1.),smoothstep(.25,.7,w));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.45,.47),clamp(vein*.72+fineVein*.45,0.,.85)); slR=1.+vein*.4;
    if(uKind==6){ vec2 g=abs(vNo.y)>.6?vP.xz:vec2(abs(vNo.x)>.6?vP.z:vP.x,vP.y); vec2 k=abs(vNo.y)>.6?vec2(1.5,1.5):vec2(1.1,.55);
      vec2 c=g/k; if(abs(vNo.y)<=.6) c.x+=.5*floor(mod(c.y,2.)); vec2 f=abs(fract(c)-.5); vec2 q=smoothstep(vec2(.5)-max(vec2(.014)/k,fwidth(c)*.8),vec2(.5),f);
      float ch=max(q.x,q.y)*(1.-smoothstep(.1,.6,fw)); diffuseColor.rgb*=1.-.26*ch; slH=0.; }
  } else if(uKind==2){
    vec2 q=vQ*vec2(uZi,uZi); vec2 i=floor(q); q.x+=.5*mod(i.y,2.); vec2 f=fract(q)-.5; float d=1.-smoothstep(.12,.5,length(f*vec2(1.,1.15)));
    float so=1.-smoothstep(.25,.9,max(fwidth(q.x),fwidth(q.y)));
    diffuseColor.rgb*=mix(1.,.74+.38*d,so); diffuseColor.rgb*=.92+.16*n3(vP*9.); slH=d*.0065*so; slR=1.12-.2*d*so;
  } else if(uKind==3){
    float ya=smoothstep(-.02,.12,diffuseColor.g-diffuseColor.r); float layer=abs(fract(vQ.y/.92)-.5)*2.; float ch=smoothstep(.93,.965,layer)*ya; float side=smoothstep(.70,.80,abs(vQ.x))*(1.-smoothstep(.93,.99,abs(vQ.x)));
    float m=fb3(vP*2.3); diffuseColor.rgb*=.75+.5*m; diffuseColor.rgb*=1.-.5*ch; slH=-ch*.012;
    totalEmissiveRadiance+=ya*(vec3(.36,.95,.80)*side*.95*uRay+vec3(.04,.26,.21)*(.3+.5*m)*uRay);
  } else if(uKind==4){
    float t=fb3(vP*34.)*(1.-smoothstep(.02,.12,fw)); float wave=n3(vP*7.); float k=smoothstep(-.02,.02,cutU+.04*sin(vP.x*3.+vP.z*2.6)-vP.y);
    vec3 view=vec3(.79,.215,.125); diffuseColor.rgb=mix(diffuseColor.rgb,view,k); diffuseColor.rgb*=.9+.1*wave+.14*t; slH=t*.0022;
  } else if(uKind==5){
    vec2 p=vP.xz; float a=n3(vec3(p*1.5,0.)+vec3(uTime.x,uTime.y,uTime.x)*.6), b=n3(vec3(p*3.7+9.,uTime.y*.7)+vec3(uTime.y,uTime.x,0.)*.8);
    slH=(a*.07+b*.028)*(1.-smoothstep(.1,.7,fw)); diffuseColor.rgb*=.75+.5*a; 
  }`;

// a material for each kind; all of them share one program
export function mat(kind, { color = 0xffffff, r = .5, m = 0, take = 1, zi = 40, env = 1, ...q } = {}) {
  const x = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, vertexColors: true, envMapIntensity: env, side: THREE.DoubleSide, ...q });
  x.shadowSide = THREE.DoubleSide;
  const u = { uKind: { value: KIND[kind] }, uOl: { value: take }, uZi: { value: zi }, cutU: { value: -9 }, uRay: { value: 1 }, uTime: TIME };
  pattern(x, 'city29', CODE, { uniforms: u, head: 'uniform int uKind; uniform float uOl,uZi,cutU,uRay; uniform vec2 uTime;' });
  x.userData.u = u; return x;
}
export const rayMat = () => new THREE.MeshBasicMaterial({ vertexColors: true });

// ---------- building geometry: piece + color (for lights the strength may be above 1) ----------
const _c = new THREE.Color();
// triangle direction must match the normal, otherwise a two-sided material gets its light from the wrong side
function faceOutward(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, al = (a, i, j, k) => { for (let q = 0; q < k; q++) { const t = a[i * k + q]; a[i * k + q] = a[j * k + q]; a[j * k + q] = t; } };
  for (let i = 0; i < P.length / 3; i += 3) {
    const a = i * 3, ux = P[a + 3] - P[a], house = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], wx = P[a + 6] - P[a], wy = P[a + 7] - P[a + 1], wz = P[a + 8] - P[a + 2];
    const k = (house * wz - uz * wy) * (N[a] + N[a + 3] + N[a + 6]) + (uz * wx - ux * wz) * (N[a + 1] + N[a + 4] + N[a + 7]) + (ux * wy - house * wx) * (N[a + 2] + N[a + 5] + N[a + 8]);
    if (k < 0) { al(P, i + 1, i + 2, 3); al(N, i + 1, i + 2, 3); al(U, i + 1, i + 2, 2); }
  }
}
export function part(geo, color = 0xffffff, { p, r, s, m, k = 1 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
  const n = g.attributes.position.count; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (s) typeof s === 'number' ? g.scale(s, s, s) : g.scale(...s);
  if (r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)));
  if (p) g.translate(...p); if (m) g.applyMatrix4(m);
  faceOutward(g); _c.set(color); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.clearGroups(); return g;
}
export const unite = (l) => { const g = mergeGeometries(l); l.forEach((x) => x.dispose()); return g; };
export const box = (w, h, d, r = .04, n = 2) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w * .49, h * .49, d * .49));
export function mesh(geo, material, shadow = true) { const o = new THREE.Mesh(geo, material); o.castShadow = o.receiveShadow = shadow; return o; }

// sweeps a profile (points [x,y]) along a curve; size(u) scales the profile
export function crossSectionPath(point, n, crossSection, size = () => 1, side = new THREE.Vector3(0, 0, 1)) {
  const P = [], N = [], U = [], ix = [], k = crossSection.length, T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let uz = 0;
  for (let i = 0; i <= n; i++) {
    point(i / n, c); point(Math.max(0, (i - .5) / n), a); point(Math.min(1, (i + .5) / n), b); T.subVectors(b, a).normalize(); A.copy(side).addScaledVector(T, -side.dot(T)).normalize(); B.crossVectors(T, A);
    if (i) uz += T.dot(a.copy(c).sub(P.old ?? c)); P.old = c.clone(); const o = size(i / n);
    for (let j = 0; j <= k; j++) { const [x, y] = crossSection[j % k], [x0, y0] = crossSection[(j + k - 1) % k], [x1, y1] = crossSection[(j + 1) % k], nx = y1 - y0, ny = x0 - x1, l = Math.hypot(nx, ny) || 1;
      P.push(c.x + A.x * x * o + B.x * y * o, c.y + A.y * x * o + B.y * y * o, c.z + A.z * x * o + B.z * y * o); N.push((A.x * nx + B.x * ny) / l, (A.y * nx + B.y * ny) / l, (A.z * nx + B.z * ny) / l); U.push(j / k, uz); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = i * (k + 1) + j, q = p + k + 1; ix.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); return g;
}
// rounded rectangle profile
export function crossSectionSoft(w, h, r, q = 5) { const p = []; for (const [sx, sy, b] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= q; i++) { const a = (b + i / q) * Math.PI / 2; p.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } return p; }
