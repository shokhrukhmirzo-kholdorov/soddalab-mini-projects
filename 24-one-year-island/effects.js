// Season particles (petals, leaves, snow) and the rays of the sun behind the island
import * as THREE from 'three';
import { mulberry32, NOISE } from '../shared/utils.js';
import { G } from './materials.js';

export function particles(Q) {
  const n = Q.amount(520), r = mulberry32(5), p = new Float32Array(n * 3), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([r() - .5, r(), r() - .5], i * 3); k.set([r(), r()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 2));
  const u = { ...G, uFs: { value: new THREE.Vector4(0, 0, 0, 0) }, uPx: { value: 900 }, uB: { value: new THREE.Vector3(18, 9, 8) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec2 aK; uniform float uF,uPx; uniform vec3 uB; uniform vec4 uFs; varying vec2 vK; varying float vA,vR; void main(){ vK=aK; float y=fract(position.y-uF*(7.+floor(aK.x*5.))),w=6.2831853*uF; vec3 q=vec3(position.x*uB.x+sin(w*(6.+floor(aK.y*5.))+aK.x*30.)*.4,(y-.45)*uB.y,position.z*uB.z+1.); vec4 mv=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uPx*mix(.095,.05,uFs.w)*(.7+.6*aK.x)/-mv.z,2.,40.); vA=smoothstep(0.,.1,y)*smoothstep(1.,.85,y); vR=w*(9.+floor(aK.x*7.))+aK.y*20.; }`,
    fragmentShader: `varying vec2 vK; varying float vA,vR; uniform vec4 uFs; void main(){ vec2 p=gl_PointCoord*2.-1.; float c=cos(vR),s=sin(vR); p=mat2(c,-s,s,c)*p; p.y/=.35+.55*abs(sin(vR*1.3)); float yz=length(vec2(p.x,p.y*(1.+.8*p.x))); float qo=length(gl_PointCoord*2.-1.); float a=uFs.w>.5?exp(-qo*qo*4.)*(1.-smoothstep(.8,1.,qo)):smoothstep(.95,.75,yz); float present=uFs.x+uFs.y*.35*step(.7,vK.x)+uFs.z+uFs.w; vec3 r=vec3(1.,.70,.78)*uFs.x+vec3(.30,.55,.08)*uFs.y+mix(vec3(.95,.30,.03),vec3(1.,.62,.08),vK.y)*uFs.z+vec3(1.1,1.2,1.25)*uFs.w; float f=max(uFs.x+uFs.y+uFs.z+uFs.w,.001); a*=vA*present; if(a<.02) discard; gl_FragColor=vec4(r/f,a); }` }));
  m.frustumCulled = false; m.renderOrder = 12; m.userData.u = u; return m;
}
export function rays() {
  const u = { ...G, uA: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 vL; void main(){ vL=position.xy/9.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${NOISE} varying vec2 vL; uniform float uA,uF; void main(){ float r=length(vL),a=atan(vL.y,vL.x),w=6.2831853*uF; vec2 c=vec2(cos(a),sin(a)); float n=n3(vec3(c*5.5,1.+.4*sin(w*2.)))*.6+n3(vec3(c*13.,4.+.4*sin(w*3.)))*.4; float n2=smoothstep(.42,.78,n); float k=n2*exp(-r*3.1)*smoothstep(-.22,.18,vL.y)*1.5+exp(-r*r*20.)*1.1; gl_FragColor=vec4(vec3(1.25,.70,.20)*k*uA*smoothstep(1.,.6,r),1.); }` })); m.renderOrder = -3; return m;
}
