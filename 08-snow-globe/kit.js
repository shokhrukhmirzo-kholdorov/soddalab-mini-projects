// Building kit: many small pieces go into one mesh, uv.x holds the kind of material and uv.y a random seed
import * as THREE from 'three';
import { pattern, swap } from './utils.js';
import { noise2 } from './nature.js';

export const T = { PAINT: 0, STONE: 1, WOOD: 2, WOODX: 3, ROOF: 4, SNOW: 5, GLASS: 6, LACQUER: 7, COPPER: 8, PLASTER: 9, GLOW: 10, CLOTH: 11, LEAF: 12, NEEDLE: 13 };
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color();
const box = new Map();

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.base = new THREE.Matrix4(); }
  // geometry, kind, tint, place [x,y,z], rotation [x,y,z], size
  add(geo, kind, tint, joy = [0, 0, 0], turn = [0, 0, 0], measure = 1, rndSeed = .5) {
    _m.compose(_p.set(...joy), _q.setFromEuler(_e.set(...turn)), Array.isArray(measure) ? _s.set(...measure) : _s.setScalar(measure)).premultiply(this.base); _n.getNormalMatrix(_m); _c.set(tint);
    const P = geo.attributes.position, N = geo.attributes.normal, b = this.p.length / 3, flip = _m.determinant() < 0;
    for (let k = 0; k < P.count; k++) { _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(_c.r, _c.g, _c.b); this.u.push(kind, rndSeed); }
    const I = geo.index, m = I ? I.count : P.count; for (let k = 0; k < m; k += 3) { const a = I ? I.getX(k) : k, d = I ? I.getX(k + 1) : k + 1, e = I ? I.getX(k + 2) : k + 2; this.i.push(b + a, b + (flip ? e : d), b + (flip ? d : e)); }
    return this;
  }
  // box with beveled edges
  box(w, h, d, kind, tint, joy, turn, rndSeed = .5, f = .12) {
    const k = f <= 0 ? 'o' : [w, h, d, f].map((x) => x.toFixed(3)).join(); let g = box.get(k); if (!g) { g = f <= 0 ? new THREE.BoxGeometry(1, 1, 1) : bevel(w, h, d, Math.min(w, h, d) * f); box.set(k, g); }
    return this.add(g, kind, tint, joy, turn, f <= 0 ? [w, h, d] : 1, rndSeed);
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); this.p = this.n = this.c = this.u = this.i = null; return g;
  }
}
// beveled box: 6 faces + 12 edges + 8 corners (44 triangles). Normals turn smoothly from face to face along the edges
function bevel(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], no = (a, s) => a * 8 + (s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0), B = [];
  for (let a = 0; a < 3; a++) for (let k = 0; k < 8; k++) { const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]; for (let j = 0; j < 3; j++) { P.push(s[j] * (j === a ? H[j] : H[j] - r)); N.push(j === a ? s[j] : 0); } if (!a) B.push(s); }
  const tip = (a, b, c) => { const g = (i, j) => P[i * 3 + j], u = [0, 1, 2].map((j) => g(b, j) - g(a, j)), v = [0, 1, 2].map((j) => g(c, j) - g(a, j)), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], t = n[0] * (N[a * 3] + N[b * 3] + N[c * 3]) + n[1] * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + n[2] * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]); t < 0 ? I.push(a, c, b) : I.push(a, b, c); };
  for (let c = 0; c < 3; c++) { const a = (c + 1) % 3, b = (c + 2) % 3; for (const p of [-1, 1]) { const S = (x, y, z) => { const s = []; s[c] = x; s[a] = y; s[b] = z; return s; };
    { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => no(c, S(p, y, z))); tip(q[0], q[1], q[2]); tip(q[0], q[2], q[3]); }
    for (const y of [-1, 1]) { const q = [no(a, S(-1, y, p)), no(a, S(1, y, p)), no(b, S(1, y, p)), no(b, S(-1, y, p))]; tip(q[0], q[1], q[2]); tip(q[0], q[2], q[3]); } } }
  for (const s of B) tip(no(0, s), no(1, s), no(2, s));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// fluffy cushion of snow: a rounded box with an uneven top
export function cushion(w, h, d, { a = 10, b = 3, c = 6, r = .5, waves = .25, seed = 1 } = {}) {
  const g = new THREE.BoxGeometry(w, h, d, a, b, c), p = g.attributes.position, R = Math.min(h, d, w) * r;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const X = Math.max(-w / 2 + R, Math.min(w / 2 - R, x)), Y = Math.max(-h / 2 + R, Math.min(h / 2 - R, y)), Z = Math.max(-d / 2 + R, Math.min(d / 2 - R, z));
    let dx = x - X, dy = y - Y, dz = z - Z; const l = Math.hypot(dx, dy, dz) || 1, k = l > R ? R / l : 1; x = X + dx * k; y = Y + dy * k; z = Z + dz * k;
    const s = noise2(x / h * .55 + seed * 7.3 + 50, z / h * .55 + seed * 3.1 + 50) - .5; if (y > 0) y += s * h * waves * 2; else y += (noise2(x / h * .9 + seed + 90, z / h + 60) - .5) * h * waves * 1.6; z += (noise2(x / h * .8 + 30, seed * 5 + 70) - .5) * h * waves * Math.sign(z); p.setXYZ(i, x, y, z); }
  // smooth seams: points at the same place get an averaged normal
  g.computeVertexNormals(); const n = g.attributes.normal, M = new Map(), key = (i) => ((Math.round(p.getX(i) / h * 200) + 65536) * 131072 + Math.round(p.getY(i) / h * 200) + 65536) * 131072 + Math.round(p.getZ(i) / h * 200) + 65536;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = M.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); M.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = M.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}

// pattern with its own light (slE) and metalness (slM); the relief looks the same at any scale
export function relief2(mat, name, code, { head = '', ...o } = {}) {
  pattern(mat, 'ss-' + name, code + '\n{ vec3 a1=dFdx(vViewPosition),a2=dFdy(vViewPosition),b1=dFdx(vP),b2=dFdy(vP); slH*=sqrt((dot(a1,a1)+dot(a2,a2))/max(dot(b1,b1)+dot(b2,b2),1e-14)); }', { head: 'vec3 slE=vec3(0.); float slM=0.;\n' + head, ...o });
  const raw = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, R) => { raw(s, R); s.fragmentShader = swap(s.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=slE;'); s.fragmentShader = swap(s.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,slM);'); };
  return mat;
}
// the house, the train and the shop all use this material; unit: meter
export const uLamps = { value: 1 };
export function houseMaterial() {
  return relief2(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .22 }), 'house', `
    float k=floor(vQ.x+.5), us=vQ.y; vec3 c=diffuseColor.rgb; float a=fbv(vP*1.7+us*31.), qk=0.;
    // the noise points are picked first, so each noise appears in the shader only once (fast to compile)
    vec3 qt=(k<2.5?vP:vP.yxz)+us*9., p1=vP*1.1, p2=vP, p3=vP*14., pf=vP*4.3+9.;
    if(k>1.5&&k<3.5){ p1=qt*vec3(26.,1.3,26.); p2=qt*vec3(70.,3.,70.); p3=qt*vec3(4.,.5,4.); }
    else if(k>4.5&&k<5.5){ p1=vP*42.; pf=vP*5.+3.; }
    else if(k>5.5&&k<6.5){ p1=vP*1.1+us*17.; p2=p1*2.7; }
    else if(k>6.5&&k<7.5){ p1=vP*9.; p2=vP*3.; }
    else if(k>7.5&&k<8.5) p1=vP*vec3(6.,40.,6.);
    else if(k>8.5&&k<9.5){ p1=vP*9.; pf=vP*vec3(2.6,.9,2.6)+us*5.; }
    vec3 pb=vP*23.; vec4 nn=nv(vec4(pb.x,p1.x,p2.x,p3.x),vec4(pb.y,p1.y,p2.y,p3.y),vec4(pb.z,p1.z,p2.z,p3.z)); float b=nn.x, n1=nn.y, n2=nn.z, n4=nn.w, ff=fbv(pf);
    if(k<.5){ c*=.8+.35*a; slR=.8; slH=b*.002; qk=1.; }
    else if(k<1.5){ vec3 q=vP*vec3(2.9,5.,2.9); q.xz+=(n1-.5)*.5; vec2 yt=stoneY(q); float y=yt.x, t=yt.y; float ch=smoothstep(.02,.16,y);
      c*=mix(.55,.68+.55*ff+.25*(t-.5),ch); c=mix(c,c*vec3(1.12,1.,.86),t*.6); slH=smoothstep(0.,.3,y)*.035+n4*.012; qk=.75; }
    else if(k<3.5){ float t=n1*.55+n2*.45, r=n4; c*=.42+.75*t*(.6+.7*r); slH=t*.009; slR=.8+.3*t; qk=.8; }
    else if(k<4.5){ vec2 q=vec2(abs(vNo.x)>abs(vNo.z)?vP.z:vP.x,vP.y*1.35)*3.2; float rw=floor(q.y); q.x+=mod(rw,2.)*.5+h12(vec2(rw,3.))*.2; vec2 fq=fract(q); float t=h12(floor(q)+7.);
      float cz=smoothstep(0.,.07,fq.x)*smoothstep(0.,.07,1.-fq.x); c*=(.5+.7*t)*(.45+.55*cz)*(.55+.45*smoothstep(0.,.25,fq.y)); slH=(1.-fq.y)*.05*cz; qk=.9; }
    else if(k<5.5){ float m=ff; c*=vec3(.70,.80,.98)*(.9+.14*m); c=mix(c,c*vec3(.78,.88,1.08),smoothstep(.55,.2,m)*.6); slH=m*.05+n1*.004; slR=.75+.25*b; }
    else if(k<6.5){ float g=n1*.6+n2*.4, on=step(.16,us); vec3 heat=mix(vec3(1.,.25,.032),vec3(1.,.44,.095),g);
      float par=smoothstep(.62,.7,sin(vP.x*31.+vP.z*31.+us*9.)*.5+.5)*.25; slE=heat*(.55+1.5*g*g)*(1.-par)*mix(.05,1.55,on)*uLamps; c*=.15; slR=.25; }
    else if(k<7.5){ c*=.86+.2*a; slR=.30+.25*n1; slM=.25; slH=n2*.004; qk=.7; }
    else if(k<8.5){ c*=.75+.5*n1; slR=.33; slM=1.; qk=.25; }
    else if(k<9.5){ float d=ff; c*=.66+.5*d; c=mix(c,c*vec3(.72,.68,.66),smoothstep(.55,.25,d)); slH=n1*.02; qk=.7; }
    else if(k<10.5){ slE=c*7.*(.86+.14*uLamps); c*=.2; }
    else if(k<11.5){ float w=sin(vP.x*90.)*sin((vP.y+vP.z)*90.); c*=.75+.3*a+.1*w; slH=w*.002; slR=1.1; qk=.55; }
    else if(k>12.5){ c*=.7+1.3*b; slH=b*.012; slR=.8; qk=.62; }   // needles of the wreath and the potted tree
    else { c*=.45+1.1*b; slH=b*.02; slR=.7; float e=length(vP.xz)/(1.75*pow(max(1.-us,.02),.85)+.22); c=mix(c*(.45+.75*e),vec3(.50,.63,.86),smoothstep(.5,1.0,e+(b-.5)*.5+(a-.5)*.6)*.92); }
    // snow settles on faces that look up
    float q=smoothstep(.62,.9,vNo.y+(a-.5)*.5)*qk; c=mix(c,vec3(.58,.70,.92),q); slH+=q*.02; slR=mix(slR,.95,q); slM*=1.-q;
    diffuseColor.rgb=c;`, { head: `uniform float uLamps;
// the same as n3 and fb3, but four at a time: equal result, and the shader compiles faster
vec4 hv(vec4 x,vec4 y,vec4 z){ x=fract(x*.1031); y=fract(y*.1031); z=fract(z*.1031); vec4 d=x*(z+31.32)+y*(y+31.32)+z*(x+31.32); return fract((x+y+2.*d)*(z+d)); }
vec4 nv(vec4 x,vec4 y,vec4 z){ vec4 i=floor(x),j=floor(y),k=floor(z),a=x-i,b=y-j,c=z-k; a=a*a*(3.-2.*a); b=b*b*(3.-2.*b); c=c*c*(3.-2.*c); return mix(mix(mix(hv(i,j,k),hv(i+1.,j,k),a),mix(hv(i,j+1.,k),hv(i+1.,j+1.,k),a),b),mix(mix(hv(i,j,k+1.),hv(i+1.,j,k+1.),a),mix(hv(i,j+1.,k+1.),hv(i+1.,j+1.,k+1.),a),b),c); }
float fbv(vec3 p){ const vec4 s=vec4(1.,2.03,4.1209,8.365427), o=vec4(0.,7.1,21.513,50.77139); return dot(nv(p.x*s+o,p.y*s+o,p.z*s+o),vec4(.5,.25,.125,.0625)); }
vec2 stoneY(vec3 p){ vec3 i=floor(p); float y=9., t=0., m=9.; for(int k=0;k<8;k++){ vec3 g=vec3(k&1,(k>>1)&1,(k>>2)&1)+floor(p-i-.5), c=i+g; float h=h13(c); vec3 d=c+.5+(vec3(h,fract(h*57.3),fract(h*131.7))-.5)*.62-p; float l=dot(d,d); if(l<m){ y=m; m=l; t=h; } else y=min(y,l); } return vec2(sqrt(y)-sqrt(m),t); }`, uniforms: { uLamps } });
}

// a plain mesh is drawn as one instance with an identity matrix, so a second variant of the shader is not needed
const ONE = new THREE.InstancedBufferAttribute(new THREE.Matrix4().toArray(new Float32Array(16)), 16);
export function single(m) { if (!m.isInstancedMesh) Object.assign(m, { isInstancedMesh: true, count: 1, instanceMatrix: ONE, instanceColor: null, morphTexture: null }); return m; }

// smooth (C1) path: keys [t, x, y, z ...], Hermite
export function path(K) {
  const n = K[0].length - 1, m = K.map((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)], o = []; for (let j = 1; j <= n; j++) { let s = (b[j] - a[j]) / (b[0] - a[0]); const l = i ? (k[j] - a[j]) / (k[0] - a[0]) : s, r = i < K.length - 1 ? (b[j] - k[j]) / (b[0] - k[0]) : s; if (l * r <= 0) s = 0; else { const q = 3 * Math.min(Math.abs(l), Math.abs(r)); s = Math.sign(s) * Math.min(Math.abs(s), q); } o.push(s); } return o; }), out = new Array(n);
  return (t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const A = K[i], B = K[i + 1], h = B[0] - A[0], x = Math.min(1, Math.max(0, (t - A[0]) / h)), x2 = x * x, x3 = x2 * x;
    for (let j = 0; j < n; j++) out[j] = (2 * x3 - 3 * x2 + 1) * A[j + 1] + (x3 - 2 * x2 + x) * h * m[i][j] + (3 * x2 - 2 * x3) * B[j + 1] + (x3 - x2) * h * m[i + 1][j]; return out; };
}
