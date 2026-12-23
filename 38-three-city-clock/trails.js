// Bright arc and sparks: the curve is built in the shader from uniforms
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';

const CURVE = 'uniform vec3 uA,uM,uZ; vec3 curve(float t){ return mix(mix(uA,uM,t),mix(uM,uZ,t),t); }';
export function buildArc(n = 90) {
  const g = new THREE.BufferGeometry(), p = [], ix = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < 7; j++) p.push(i / n, j / 6 * Math.PI * 2, 0);
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; ix.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const u = { uA: { value: new THREE.Vector3() }, uM: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uB: { value: 0 }, uO: { value: 0 }, uK: { value: 0 }, uR: { value: .02 }, uF: { value: 0 }, uC: { value: new THREE.Color(.03, .95, .26) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `${CURVE} uniform float uR; varying float vT; varying float vK; void main(){ float t=position.x; vec3 c=curve(t), d=normalize(curve(t+.01)-curve(t-.01)), a=normalize(cross(d,vec3(.03,.1,1.))), b=cross(d,a); vec3 n=a*cos(position.y)+b*sin(position.y); vT=t; vec4 q=viewMatrix*vec4(c+n*uR,1.); vK=abs(dot(normalize(mat3(viewMatrix)*n),normalize(-q.xyz))); gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform vec3 uC; uniform float uB,uO,uK,uF; varying float vT; varying float vK; void main(){ float k=smoothstep(uB,uB-.03,vT)*smoothstep(uO-.03,uO,vT)*uK; float q=max(vK,0.), y=pow(q,1.6); float p=.75+.6*pow(.5+.5*sin(vT*18.-uF),8.); gl_FragColor=vec4((uC*y*1.25+vec3(.55,1.,.62)*pow(q,12.)*.9)*k*p,k*smoothstep(.0,.5,q)*.92); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.userData.u = u;
  return o;
}
// sparks floating around the arc
export function buildSpark(n, arc) {
  const r = mulberry32(12), g = new THREE.BufferGeometry(), p = [], a = [];
  for (let i = 0; i < n; i++) {
    const e = Math.pow(r(), 1.7) * .16, q = r() * 6.283;
    p.push(Math.cos(q) * e, Math.sin(q) * e, (r() - .5) * .16);
    a.push(r(), 1 + Math.floor(r() * 3), r());
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(a, 3));
  const u = { ...arc.userData.u, uP: { value: 500 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aS; ${CURVE} uniform float uB,uO,uK,uF,uP; varying float vA; varying float vR; void main(){ float t=fract(aS.x+uF*.15915*aS.y); vec4 q=viewMatrix*vec4(curve(t)+position*(.4+t*1.3),1.); vA=uK*smoothstep(uB,uB-.06,t)*smoothstep(uO-.02,uO+.02,t)*sin(t*3.1416)*(.4+.6*aS.z); vR=aS.z; gl_Position=projectionMatrix*q; gl_PointSize=uP*(.012+.030*pow(aS.z,5.))/-q.z*2.; }`,
    fragmentShader: `varying float vA; varying float vR; void main(){ float l=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(.25,1.,.40),vec3(1.,.86,.45),step(.62,vR))*exp(-l*l*4.)*vA*2.4,1.); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; o.userData.u = u;
  return o;
}
// soft spot of light: one kind of material, each with its own color
export function buildDog(color, degree = 3) {
  const u = { uC: { value: new THREE.Color(color) }, uK: { value: 0 }, uD: { value: degree } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.); q.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'varying vec2 vU; uniform vec3 uC; uniform float uK,uD; void main(){ float l=length(vU), k=smoothstep(1.,.0,l); gl_FragColor=vec4(uC*uK*(pow(k,uD)+pow(k,uD*5.)*1.5),1.); }' });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = 5; o.userData.u = u;
  return o;
}
