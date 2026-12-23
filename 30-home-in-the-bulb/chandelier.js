// Glowing filament: a thin bud when off, when lit it opens and becomes the chandelier of the room
import * as THREE from 'three';
import { KIND, V3, place, lathe } from './geometry.js';

export const CHANDELIER = { x: 0, y: 2.24, z: -.02 };
export const QU = { uSide: { value: 0 }, uUnfold: { value: 0 }, uFront: { value: 0 }, uV: { value: 0 } };
export function chandelierCasing(T) {
  const { x, y, z } = CHANDELIER, m = place(x, y, z);
  T.add(lathe([[0, .1], [.012, .1], [.014, .075], [.05, .068], [.058, .06], [.06, .0], [.064, -.004], [.064, -.016], [.05, -.02], [0, -.02]], 36), { kind: KIND.metal, color: 0x9a6b36, m });
  T.add(new THREE.CylinderGeometry(.0045, .0045, .32, 8), { kind: KIND.black, color: 0x120d0a, m: place(x, y + .24, z) }); T.add(lathe([[0, 0], [.05, 0], [.052, -.012], [.04, -.024], [0, -.026]], 28), { kind: KIND.metal, color: 0x8a6134, m: place(x, 2.618, z) });
}
export function chandelierFilament(low) {
  const n = 22, p = [], s = [], nr = [], o = [], ix = [], N = low ? 34 : 52, Q = low ? 4 : 6;
  for (let k = 0; k < n; k++) {
    const narrow = k % 2 ? .8 : 1, a = k / n * Math.PI * 2, c = new THREE.CatmullRomCurve3([[.03, -.015], [.045, -.07], [.085, -.14], [.165 * narrow, -.205], [.275 * narrow, -.265], [.335 * narrow, -.318], [.3 * narrow, -.352], [.19 * narrow, -.36], [.075, -.35], [.022, -.31], [.013, -.2], [.011, -.05]].map(([r, y]) => V3(r, y, 0))), f = c.computeFrenetFrames(N, false), b = p.length / 3;
    for (let i = 0; i <= N; i++) { const u = i / N, q = c.getPointAt(u); for (let j = 0; j <= Q; j++) { const h = j / Q * 6.2832, x = f.normals[i], y = f.binormals[i], v = x.clone().multiplyScalar(Math.cos(h)).addScaledVector(y, Math.sin(h)), P = q.clone().addScaledVector(v, .0042), ca = Math.cos(a), sa = Math.sin(a); p.push(P.x * ca - P.z * sa, P.y, P.x * sa + P.z * ca); nr.push(v.x * ca - v.z * sa, v.y, v.x * sa + v.z * ca); s.push(u, k / n); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < Q; j++) { const e = b + i * (Q + 1) + j; ix.push(e, e + Q + 1, e + 1, e + 1, e + Q + 1, e + Q + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s, 2)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ uniforms: QU, side: THREE.DoubleSide, vertexShader: `
    uniform float uUnfold,uV; varying vec2 vU; varying vec3 vN,vW; void main(){ vU=uv; vec3 p=position; float k=1.-uUnfold, r=length(p.xz)+1e-5, a=atan(p.z,p.x)+k*(1.9*smoothstep(0.,-.36,p.y)); float r2=mix(r,.016+r*.3,k); p=vec3(cos(a)*r2,p.y*(1.+.12*k)+.0015*sin(uV*10.+uv.y*40.)*uUnfold,sin(a)*r2);
      vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `
    uniform float uSide,uFront; varying vec2 vU; varying vec3 vN,vW; void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float f=abs(dot(N,V));
      vec3 cool=vec3(.05,.028,.014)*(.3+.7*f)+vec3(.10,.13,.2)*pow(max(dot(reflect(-V,N),normalize(vec3(-.6,.3,-.7))),0.),4.)*.5;
      float yo=smoothstep(uFront+.05,uFront-.08,vU.x)*step(.001,uFront), head=exp(-pow((vU.x-uFront)*16.,2.))*step(.001,uFront)*step(uFront,1.04); float g=uSide*yo*(.75+.35*smoothstep(.25,.7,vU.x));
      vec3 heat=mix(vec3(1.4,.36,.05),vec3(2.7,.9,.15),clamp(g*.8,0.,1.))*g*(.55+.6*f*f); heat*=vec3(2.1,1.75,1.5); heat+=vec3(6.,2.6,.6)*g*smoothstep(.74,.95,vU.x); gl_FragColor=vec4(cool+heat+vec3(5.,2.6,1.)*head,1.); }` });
  const o1 = new THREE.Mesh(g, m); o1.position.set(CHANDELIER.x, CHANDELIER.y, CHANDELIER.z); return o1;
}
