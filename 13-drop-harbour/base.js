// Geometry collector, the mirror pass and shared GLSL (the sky, the studio reflection)
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(),
  A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(),
  tintColor = new THREE.Color();
const caches = new Map();

// a box with beveled edges (3 parts along each axis)
export function crate(w, h, d, f = .12) {
  const itemName = [w, h, d, f].join(); if (caches.has(itemName)) return caches.get(itemName);
  f = Math.min(f, w * .45, h * .45, d * .45);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], inside = v.map((x, a) => Math.sign(x) * (H[a] - f)),
      edge = v.map((x) => (Math.abs(x) > .4 ? Math.sign(x) : 0));
    const l = Math.hypot(...edge) || 1, r = edge.map((c) => c / l);
    p.setXYZ(i, inside[0] + r[0] * f, inside[1] + r[1] * f, inside[2] + r[2] * f); n.setXYZ(i, r[0], r[1], r[2]);
  }
  caches.set(itemName, g); return g;
}

// collects many parts with their colors into one geometry
export class Assembly {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  geo(g, color, m = null) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv,
      c = g.attributes.color, s = this.P.length / 3, nm = m && new THREE.Matrix3().getNormalMatrix(m);
    if (color !== null) tintColor.set(color);
    for (let i = 0; i < p.count; i++) {
      A.fromBufferAttribute(p, i); B.fromBufferAttribute(n, i); if (m) { A.applyMatrix4(m); B.applyMatrix3(nm).normalize(); }
      this.P.push(A.x, A.y, A.z); this.N.push(B.x, B.y, B.z); this.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      if (color === null && c) this.C.push(c.getX(i), c.getY(i), c.getZ(i)); else this.C.push(tintColor.r, tintColor.g, tintColor.b);
    }
    const ag = m && m.determinant() < 0, ix = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) ag ? this.I.push(s + ix[i], s + ix[i + 2], s + ix[i + 1]) : this.I.push(s + ix[i], s + ix[i + 1], s + ix[i + 2]);
    return this;
  }
  place(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1) {
    return this.geo(g, color, M.compose(C.set(x, y, z), Q.setFromEuler(Eu.set(rx, ry, rz)), new THREE.Vector3(k, k, k)));
  }
  crate(w, h, d, color, x, y, z, f = .12, rx = 0, ry = 0, rz = 0) { return this.place(crate(w, h, d, f), color, x, y, z, rx, ry, rz); }
  plain(w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) { return this.place(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cylinder(r1, r2, h, color, x, y, z, rx = 0, ry = 0, rz = 0, n = 14) {
    return this.place(new THREE.CylinderGeometry(r1, r2, h, n), color, x, y, z, rx, ry, rz);
  }
  // a beam between two points: q is its height (vertical), e its width
  crossbeam(a, b, q, e, color, f = .1, disc = false) {
    const p = new THREE.Vector3(...a), r = new THREE.Vector3(...b), d = r.clone().sub(p), l = d.length(); d.normalize();
    const yu = Math.abs(d.y) > .98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0),
      side = new THREE.Vector3().crossVectors(yu, d).normalize(), upright = new THREE.Vector3().crossVectors(d, side);
    const g = disc ? new THREE.CylinderGeometry(q, q, l, 7, 1, true) : f > 0 ? crate(e, q, l, f) : new THREE.BoxGeometry(e, q, l),
      m = new THREE.Matrix4();
    if (disc) m.makeBasis(side, d, new THREE.Vector3().crossVectors(side, d)); else m.makeBasis(side, upright, d);
    m.setPosition(p.add(r).multiplyScalar(.5)); return this.geo(g, color, m);
  }
  fiber(point, r, color, n = 24, q = 6) {
    return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(point.map((v) => new THREE.Vector3(...v))), n, r, q), color);
  }
  // railing: posts at the points and two handrails
  lattice(a, b, h, color, stepNames = 1.6, r = .055) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / stepNames));
    for (let i = 0; i <= n; i++) {
      const p = a.map((v, k) => v + (b[k] - v) * i / n);
      this.crossbeam(p, [p[0], p[1] + h, p[2]], r * 1.7, r * 1.7, color, 0);
    }
    for (const y of [h, h * .55]) this.crossbeam([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], r * 1.7, r * 1.7, color, 0); return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I);
    return g;
  }
  mesh(mat, shadow = true) { const o = new THREE.Mesh(this.geometry(), mat); o.castShadow = o.receiveShadow = shadow; return o; }
}

// the fb3 loop has a uniform limit: it is not unrolled, so a heavy shader compiles several times faster (the result is the same)
export const OCTAVES = { value: 4 };
export const NOISE_T = 'uniform int uOctaves;\n' + NOISE.replace('i<4;i++){ s+=a*n3', 'i<uOctaves;i++){ s+=a*n3');
export function fast(mat) {
  const old = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    old.call(mat, sh, r);
    sh.uniforms.uOctaves = OCTAVES;
    sh.fragmentShader = sh.fragmentShader.replace(NOISE, () => NOISE_T);
  };
  return mat;
}

// mirror pass for a horizontal plane
export class Mirror {
  constructor(y = 0, mip = false) {
    this.y = y;
    this.rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
    this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false; this.m = new THREE.Matrix4();
  }
  resize(w, h) { this.rt.setSize(Math.max(32, Math.round(w)), Math.max(32, Math.round(h))); }
  draw(renderer, camera, scene, hide) {
    const c = this.cam;
    c.matrixWorld.makeScale(1, -1, 1).setPosition(0, 2 * this.y, 0).multiply(camera.matrixWorld).multiply(M.makeScale(-1, 1, 1));
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.copy(camera.projectionMatrix);
    c.projectionMatrix.elements[8] *= -1;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.layers.mask = camera.layers.mask;
    this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const e = hide.map((o) => o.visible); for (const o of hide) o.visible = false;
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(null);
    hide.forEach((o, i) => { o.visible = e[i]; });
  }
}

// The room around the desk: the drop, the water road, the droplets and the desk all reflect these lights
export const ROOM = /* glsl */`
float cardX(vec3 d, vec3 o, vec2 y, float soft){ float k=dot(d,o); if(k<=0.) return 0.; vec3 u=normalize(cross(vec3(0.,1.,.001),o)), v=cross(o,u); vec2 q=abs(vec2(dot(d,u),dot(d,v))/k)-y; return smoothstep(soft,-soft,max(q.x,q.y)); }
vec3 room(vec3 d){
  vec3 c=mix(vec3(.004,.012,.014),vec3(.012,.048,.052),smoothstep(-.5,.7,d.y));
  c+=vec3(.02,.09,.09)*pow(max(0.,sin(atan(d.x,d.z)*13.)*.5+.5),3.)*smoothstep(.75,.1,abs(d.y))*smoothstep(.3,-.6,d.z);
  c+=vec3(.75,.95,1.)*5.*cardX(d,normalize(vec3(-.75,.62,.45)),vec2(.18,.42),.03);
  c+=vec3(.55,.92,.92)*2.6*cardX(d,normalize(vec3(.9,.35,.12)),vec2(.10,.55),.05);
  c+=vec3(1.,.62,.28)*3.2*cardX(d,normalize(vec3(-.95,.08,-.42)),vec2(.05,.55),.04);
  c+=vec3(.8,.95,1.)*2.4*cardX(d,normalize(vec3(.15,.95,-.25)),vec2(.5,.10),.05);
  c+=vec3(.35,.75,.78)*1.3*cardX(d,normalize(vec3(.35,-.15,-.95)),vec2(.5,.07),.08);
  return c; }`;

// Sky of the port: drawn into a texture once (equirect), then read from it everywhere
const SKY_CODE = /* glsl */`
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n31(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
uniform int uCount;   // the limit is a uniform: the loop is not unrolled and the shader compiles fast
float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<uCount;i++){ s+=a*n31(p); p=p*2.07+vec3(3.1,1.7,5.3); a*=.5; } return s; }
float cloud(vec3 d){ float e=d.y; vec3 p=vec3(d.x,d.y*2.1,d.z)*3.6; float large=n31(p*.62+vec3(4.3,0.,1.1)), b=fb(p+vec3(1.7,.0,9.2)); b+=.32*(1.-abs(2.*fb(p*2.6)-1.))-.16;
  float ch=mix(.70,.46,smoothstep(.36,.70,large)); ch+=.20*smoothstep(.42,.8,e)+.25*smoothstep(.10,.02,e); return smoothstep(ch,ch+.20,b); }
void main(){ float az=(vUv.x-.5)*6.2831853, el=(vUv.y-.5)*3.14159265; vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el)); d.y=max(d.y,0.004);
  vec3 q=normalize(vec3(-.62,.34,.70)); float s=max(dot(d,q),0.);
  vec3 c=mix(vec3(.40,.53,.60),vec3(.105,.27,.46),smoothstep(.0,.26,d.y)); c=mix(c,vec3(.022,.085,.21),smoothstep(.2,.85,d.y));
  c+=vec3(.55,.33,.15)*pow(s,5.)*.55*smoothstep(.7,.0,d.y); c+=vec3(.30,.20,.12)*exp(-d.y*13.)*(.5+.6*s);
  float b=cloud(d); if(b>.001){ float inside=0.; for(int i=1;i<uCount-2;i++) inside+=cloud(normalize(d+q*.028*float(i)+vec3(0.,.012,0.)*float(i))); inside*=.25; float yo=exp(-inside*2.1);
    vec3 shade=vec3(.20,.29,.40), ray=vec3(1.18,.98,.78)*1.12; vec3 k=mix(shade,ray,yo*(.55+.45*b)); k=mix(k,c*1.25,smoothstep(.16,.02,d.y)*.7); c=mix(c,k,b*.96); }
  gl_FragColor=vec4(c,1.); }`;
export function buildSky(renderer, low) {
  const rt = new THREE.WebGLRenderTarget(low ? 2048 : 4096, low ? 1024 : 2048, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  rt.texture.anisotropy = 4;
  const s = new THREE.Scene(), k = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uCount: { value: 7 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv;\n' + SKY_CODE, depthTest: false, depthWrite: false, toneMapped: false }));
  k.frustumCulled = false;
  s.add(k);
  const cam = new THREE.Camera(), assembling = () => { renderer.setRenderTarget(rt); renderer.compile(s, cam); renderer.setRenderTarget(null); };
  assembling();   // the shader compiles in the background while the geometry of the port is being built
  return { tex: rt.texture, draw() {
    renderer.setRenderTarget(rt);
    renderer.render(s, cam);
    renderer.setRenderTarget(null);
    k.geometry.dispose();
    k.material.dispose();
  } };
}
export const SKY = /* glsl */`
uniform sampler2D uSky;
vec3 sky(vec3 d, float l){ vec2 u=vec2(atan(d.x,d.z)*.15915494+.5, asin(clamp(d.y,-.999,.999))*.31830989+.5); return textureLod(uSky,u,l).rgb; }`;
