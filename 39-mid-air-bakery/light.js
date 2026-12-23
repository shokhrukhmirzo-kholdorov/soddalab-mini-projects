// Lights, gold dust and small sparks
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { SEATS } from './data.js';

export const ENVIRONMENT = { sky: 0x80585c, power: .55, soft: .03, cards: [[12, 7, 0xfff1e6, 5.2, -5, 11, 6], [4, 11, 0xffe4dc, 6, -12, 4, 3], [3, 9, 0xffd6c8, 5, 12, 5, 0], [14, 2.4, 0xfff0ea, 3.2, 0, 6, -13], [26, 26, 0xa8626c, .5, 0, -12, 0], [16, 7, 0xffe9e2, .9, 0, 4, 15]] };
export function buildLight(scene, Q) {
  const a = new THREE.DirectionalLight(0xffeee2, 2.25);
  a.position.set(-4.2, 11, 6.2);
  a.target.position.set(0, 2.6, 0);
  a.castShadow = true;
  a.shadow.mapSize.setScalar(Q.shadow);
  a.shadow.bias = -.0005;
  a.shadow.normalBias = .018;
  a.shadow.radius = 5;
  Object.assign(a.shadow.camera, { left: -4.4, right: 4.4, top: 5.2, bottom: -4.4, near: 1, far: 22 });
  const b = new THREE.DirectionalLight(0xffc9c0, 1.5);
  b.position.set(5, 5.5, -7);
  const y = new THREE.PointLight(0xffb27a, 0, 7, 1.7);
  y.position.set(0, 1.6, 1.4);
  scene.add(a, a.target, b, y);
  return { near: y };
}
export function buildDust(Q) {
  const r = mulberry32(77), A = Q.amount(170), B = Q.amount(1500), C = 6 * 26, n = A + B + C, P = new Float32Array(n * 3), S = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (i < A) { P.set([(r() - .5) * 11, r() * 8, -3.4 + r() * 5], i * 3); S.set([0, r(), r(), .4 + r() * r() * 1.5], i * 4); }
    else if (i < A + B) { const h = i % 2; P.set([h, r(), (r() + r() - 1) * .1], i * 3); S.set([1, r(), r(), .3 + r() ** 3 * 1.6], i * 4); }
    else {
      const [x, z] = SEATS[i % 6]; P.set([x + (r() - .5) * .5, r(), z + (r() - .5) * .5], i * 3); S.set([2, r(), r(), .35 + r() * .6], i * 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(S, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0 }, uC: { value: 0 }, uU: { value: 0 }, uPx: { value: 600 }, uT: { value: 1 } }, vertexShader: `
    attribute vec4 aS; uniform float uF,uC,uU,uPx,uT; varying float vK;
    void main(){ vec3 p=position; float k=.0, f=uF*6.28318;
     if(aS.x<.5){ p+=vec3(.25*sin(f*2.+aS.y*6.28),.2*sin(f*3.+aS.z*6.28),.2*cos(f*2.+aS.z*9.)); k=.34+.3*sin(f*floor(6.+aS.y*9.)+aS.z*6.28); }
     else if(aS.x<1.5){ float s=p.x*2.-1., t=fract(p.y+uF*2.), a=t*9.4+(s>0.?1.2:0.); p=vec3(s*(2.35-.25*uT)+cos(a)*.42*(.4+t), .15+t*3.7, sin(a)*.6-.2)+vec3(position.z,(aS.y-.5)*.14,(aS.z-.5)*.2);
      float present=smoothstep(t-.05,t+.15,uC*1.15); k=present*uC*(.3+.7*pow(.5+.5*sin(f*floor(9.+aS.z*12.)+aS.y*6.28),2.))*smoothstep(0.,.1,t)*smoothstep(1.,.8,t); }
     else { float t=fract(p.y+uF*floor(4.+aS.y*4.)); p.y=.45+t*(p.z<0.?1.25:.7); k=uU*sin(t*3.1416)*.75; }
     vec4 v=modelViewMatrix*vec4(p,1.); vK=k; gl_Position=projectionMatrix*v; gl_PointSize=k<=0.?0.:clamp(uPx*.036*aS.w/-v.z,1.,40.); }`,
  fragmentShader: `varying float vK; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*5.)+.8*exp(-d*d*40.); gl_FragColor=vec4(vec3(1.,.72,.42)*a*vK*2.4,a*vK); if(d>1.) discard; }` });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 6;
  o.update = (s, D, narrow) => {
    m.uniforms.uF.value = s.f; m.uniforms.uC.value = D.dust; m.uniforms.uU.value = D.over; m.uniforms.uT.value = narrow ? 1 : 0;
  };
  o.px = (v) => { m.uniforms.uPx.value = v; };
  return o;
}
