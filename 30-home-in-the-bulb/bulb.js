// The bulb on the table and the room inside it. There is no copy inside: this very room
// is drawn again with a shrunken camera, so every setting shows in both rooms at the same time.
import * as THREE from 'three';
import { KIND, V3, place, lathe, wipe } from './geometry.js';
import { TABLE } from './furniture.js';
import { OU } from './sky.js';

export const LAMP = { m: V3(TABLE.x, TABLE.y + .27, TABLE.z), R: .142, turning: .72, insideM: V3(.02, 1.33, 0), insideR: 1.22 };
export function buildBase(T, low) {                             // threaded brass base
  const p = [[0, 0], [.026, 0], [.03, .003]]; T.add(lathe([...p, [.034, .01], [.0, .012]], 40), { kind: KIND.black, color: 0x120e0c, m: place(TABLE.x, TABLE.y, TABLE.z) });
  const q = [[.03, .004], [.04, .009], [.0455, .013]]; for (let i = 0; i <= 44; i++) { const u = i / 44; q.push([.0478 + .0034 * Math.sin(u * 4 * 6.2832 - 1.2) + .0025 * u, .015 + u * .056]); } q.push([.0535, .0735], [.056, .076], [.0565, .083], [.0545, .087], [.052, .087]);
  T.add(lathe(q, low ? 44 : 72), { kind: KIND.metal, color: 0xa8763c, m: place(TABLE.x, TABLE.y, TABLE.z) });
}
const GU = { uTex: { value: null }, cutU: { value: new THREE.Vector4(0, 0, 1, 1) }, uUV: { value: new THREE.Vector2(1, 1) }, uPresent: { value: 0 }, uHaze: { value: 0 }, uMirror: { value: 1 }, uL: { value: 0 }, uBlue: { value: new THREE.Color(0x24407a) }, uShine: { value: -1 }, uV: { value: 0 }, measureU: { value: 1 }, uFlat: { value: new THREE.Vector2(0, 1) }, uPz: { value: new THREE.Vector2() } };
export { GU };
const GLASS_V = 'varying vec3 vN,vW; varying vec4 vC; varying vec3 vL; void main(){ vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vC=projectionMatrix*viewMatrix*w; gl_Position=vC; }';
const GLASS_F = /* glsl */`
  varying vec3 vN,vW,vL; varying vec4 vC; uniform sampler2D uTex; uniform vec4 cutU; uniform vec2 uUV; uniform float uPresent,uHaze,uMirror,uL,uShine,uV,measureU; uniform vec3 uBlue; uniform vec2 uFlat,uPz;
  float h(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float kv(vec2 p,vec2 c,vec2 r,float y){ vec2 d=abs(p-c)-r; return smoothstep(y,-y,max(d.x,d.y)); }
  // reflections on the glass: window, chandelier, candle; by direction
  vec3 room(vec3 r){ float az=atan(r.x,-r.z), el=asin(clamp(r.y,-1.,1.)); vec3 c=uBlue*.10*smoothstep(-.4,.9,r.y);
    c+=uBlue*2.6*(kv(vec2(az,el),vec2(-1.15,.3),vec2(.46,.42),.05)+kv(vec2(az,el),vec2(-.2,.3),vec2(.38,.42),.05)*.8)+uBlue*1.5*kv(vec2(az,el),vec2(2.35,.55),vec2(.16,.5),.06);
    c+=vec3(1.,.62,.3)*(.35+3.2*uL)*kv(vec2(az,el),vec2(1.45,.62),vec2(.1,.44),.06); c+=vec3(1.,.5,.16)*(.9*exp(-pow((az-.35)*7.,2.)-pow((el+.12)*9.,2.))+uL*2.2*exp(-pow((az+1.9)*5.,2.)-pow((el-.75)*4.,2.))); return c; }
  void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), f=pow(1.-nv,3.2);
    vec2 s=vC.xy/vC.w; vec3 nk=mat3(viewMatrix)*N; float edge=smoothstep(.55,.05,nv); s-=nk.xy*measureU*(.02+.2*edge*edge)*uMirror; vec2 uv=clamp((s-cutU.xy)/cutU.zw,.002,.998)*uUV;
    vec3 inside=uPresent>.5?texture2D(uTex,uv).rgb:mix(uBlue*.05,vec3(.62,.27,.08),clamp(uL*1.4,0.,1.));
    float t=n(vL*46.+vec3(cos(uV),sin(uV),0.)*.7)*.6+n(vL*110.-vec3(sin(uV),0.,cos(uV)))*.4; float tm=clamp(uHaze*(1.15-.35*t),0.,1.); inside=mix(inside,(uBlue*(.16+.3*t)+vec3(1.,.5,.2)*uL*.16*t)*(.6+.5*nv),tm*.6);
    inside*=1.-uMirror*.62*smoothstep(.42,.0,nv); vec3 c=inside;
    vec3 a=room(reflect(-V,N))*(.05+.95*f)*1.5+room(reflect(-V,normalize(-N+V*.2)))*(.03+.4*f)*.8; float thread=smoothstep(.2,.05,nv)*(1.-smoothstep(.06,.0,nv)); a+=(uBlue*.55+vec3(1.,.55,.22)*(.05+uL*.55))*thread*.7;
    float y=exp(-pow((vL.x*.8+vL.y-uShine)*22.,2.)); a+=vec3(.55,.7,1.)*y*(.05+.5*f);
    gl_FragColor=vec4(c+a*uMirror,1.);
    // very close to the glass the depth is flattened, so focus blur does not cover the inner room
    gl_FragDepth=gl_FragCoord.z; if(uFlat.x>.001){ float z=mix(vC.w,uFlat.y,uFlat.x); gl_FragDepth=clamp((-uPz.x+uPz.y/z)*.5+.5,0.,1.); } }`;
export function buildGlass(low) {
  const R = LAMP.R, y0 = .27, p = wipe([[.0535, .08], [.0555, .092], [.062, .11], [.0755, .134], [.0935, .16]], 5).slice(0, -1), a0 = -.668; for (let i = 0; i <= 40; i++) { const a = a0 + (Math.PI / 2 - a0) * i / 40; p.push([Math.cos(a) * R, y0 + Math.sin(a) * R]); }
  const g = lathe(p.map(([r, y]) => [r, y - y0]), low ? 64 : 110); g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position, seg = low ? 64 : 110, q = p.length; for (let j = 0; j < q; j++) { const a = j, b = seg * q + j, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) N.setXYZ(k, x / l, y / l, z / l); }
  for (let k = 0; k < P.count; k++) if (P.getY(k) > R - 1e-5) N.setXYZ(k, 0, 1, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: GU, vertexShader: GLASS_V, fragmentShader: GLASS_F })); m.position.copy(LAMP.m); m.renderOrder = 5; m.frustumCulled = false; return m;
}

const _q = new THREE.Quaternion(), _p = V3(), _Y = V3(0, 1, 0), _s = new THREE.Matrix4(), _pv = new THREE.Matrix4();
// point of the inner room -> its place in the outer room (rg: radius of the glass in inner metres)
export const toOuter = (p, rg, o = V3()) => o.copy(p).sub(LAMP.insideM).applyAxisAngle(_Y, LAMP.turning).multiplyScalar(LAMP.R / rg).add(LAMP.m);

export class Indoor {
  constructor(scene, low, ms) {
    const rt = (n, s) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, samples: s }); this.rt = [rt(4, ms), rt(low ? 160 : 256, 0)]; this.innerCamera = [0, 1].map(() => new THREE.PerspectiveCamera()); for (const k of this.innerCamera) { k.layers.enable(1); k.matrixAutoUpdate = true; }
    this.rg = LAMP.insideR; this.primaryIndoors = false; this.busy = false; this.px = [0, 0]; this.quality = 1; this.soft = 0; this.planar = 0;
    scene.onBeforeRender = (r, sc, cam) => { if (this.busy) return; this.busy = true; const e = r.getRenderTarget(); this.draw(r, sc, cam, 0, this.primaryIndoors ? LAMP.insideR : this.rg); r.setRenderTarget(e); this.busy = false; };
  }
  resize(w, h) { this.w = Math.max(4, w); this.h = Math.max(4, h); this.rt[0].setSize(this.w, this.h); }
  // rectangle of the bulb on the screen (ndc)
  cut(cam, o) {
    cam.updateMatrixWorld(); _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let x0 = 9, y0 = 9, x1 = -9, y1 = -9; const { m, R } = LAMP;
    if (cam.position.distanceTo(m) < R * 2.2) return o.set(-1, -1, 2, 2);
    for (let i = 0; i < 8; i++) { _p.set(m.x + (i & 1 ? R : -R), m.y + (i & 2 ? R : -.195), m.z + (i & 4 ? R : -R)); const w = _pv.elements[3] * _p.x + _pv.elements[7] * _p.y + _pv.elements[11] * _p.z + _pv.elements[15]; if (w < .01) return o.set(-1, -1, 2, 2); _p.applyMatrix4(_pv); x0 = Math.min(x0, _p.x); x1 = Math.max(x1, _p.x); y0 = Math.min(y0, _p.y); y1 = Math.max(y1, _p.y); }
    x0 = Math.max(-1, x0 - .01); y0 = Math.max(-1, y0 - .01); x1 = Math.min(1, x1 + .01); y1 = Math.min(1, y1 + .01); return x1 - x0 < .002 || y1 - y0 < .002 ? null : o.set(x0, y0, x1 - x0, y1 - y0);
  }
  draw(r, sc, cam, n, rg) {
    const K = new THREE.Vector4(), setClass = this.cut(cam, K), W = n ? this.innerCamera[0].pxW : this.w, H = n ? this.innerCamera[0].pxH : this.h, pw = setClass ? K.z * .5 * W : 0, ph = setClass ? K.w * .5 * H : 0; this.px[n] = pw;
    const take = n < 2 && setClass && pw > (n ? 26 : 3), rt = this.rt[n]; let uw = 1, uh = 1;
    if (take) {
      const c = this.innerCamera[n], k = rg / LAMP.R; let w = pw * this.quality, h = ph * this.quality; const q = Math.min(1, rt.width / w, rt.height / h); w = Math.max(2, Math.floor(w * q)); h = Math.max(2, Math.floor(h * q)); c.pxW = w; c.pxH = h; uw = w / rt.width; uh = h / rt.height;
      c.position.copy(cam.position).sub(LAMP.m).applyAxisAngle(_Y, -LAMP.turning).multiplyScalar(k).add(LAMP.insideM); c.quaternion.copy(cam.quaternion).premultiply(_q.setFromAxisAngle(_Y, -LAMP.turning));
      const d = c.position.distanceTo(LAMP.insideM), near = Math.max(.02, Math.min(Math.max(d - 4.8, 1.6), (d - rg) * .85)), far = d + 14; const e = c.projectionMatrix.copy(cam.projectionMatrix).elements; e[10] = -(far + near) / (far - near); e[14] = -2 * far * near / (far - near);
      const cx = K.x + K.z / 2, cy = K.y + K.w / 2; _s.set(2 / K.z, 0, 0, -cx * 2 / K.z, 0, 2 / K.w, 0, -cy * 2 / K.w, 0, 0, 1, 0, 0, 0, 0, 1); c.projectionMatrix.premultiply(_s); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
      this.draw(r, sc, c, n + 1, LAMP.insideR); OU.uSoft.value = 0; rt.viewport.set(0, 0, w, h); rt.scissor.set(0, 0, w, h); rt.scissorTest = true; r.setRenderTarget(rt); r.clear(); r.render(sc, c);
    }
    if (n === 0) OU.uSoft.value = this.soft; GU.uFlat.value.x = n === 0 ? this.planar : 0; GU.uPz.value.set(cam.projectionMatrix.elements[10], cam.projectionMatrix.elements[14]); GU.uTex.value = take ? rt.texture : null; GU.cutU.value.copy(K); GU.uUV.value.set(uw, uh); GU.uPresent.value = take ? 1 : 0; GU.measureU.value = setClass ? Math.min(1, K.w * .5) * .55 : .1;
  }
}
