// Projector beam: a bright cone and the stars shot along it; speed lines; the gold trail of the armchairs
import * as THREE from 'three';
import { seed, U } from './materials.js';

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const RAY = { uLength: { value: 0 }, uPower: { value: 0 }, uTan: { value: .4 }, uTanY: { value: .4 }, uTime: { value: 0 }, uPxN: { value: 900 }, uKi: { value: 1 }, uFrom: { value: -9 } };   // uHead uniform: the beam is visible from this distance on (in the hall the projector is out of frame)
// group: along +x, its tip at 0
export function buildRay(scene, Q) {
  const G = new THREE.Group(), g = new THREE.CylinderGeometry(1, 0, 1, 48, 24, true); g.rotateZ(-Math.PI / 2).translate(.5, 0, 0);
  const cone = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: RAY, ...ADD, side: THREE.DoubleSide,
    vertexShader: 'uniform float uLength,uTan,uTanY; varying float vU; varying vec3 vN2,vV; void main(){ vU=position.x; float x=position.x*uLength; vec3 p=vec3(x,position.y/max(position.x,.0001)*(.2+x*uTanY),position.z/max(position.x,.0001)*(.2+x*uTan)); vec3 n=normalize(vec3(-.3,position.y,position.z)); vec4 m=modelViewMatrix*vec4(p,1.); vN2=normalMatrix*n; vV=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uLength,uPower,uFrom; varying float vU; varying vec3 vN2,vV; void main(){ float f=abs(dot(normalize(vN2),normalize(vV))); float x=vU*uLength; float a=pow(f,2.6)*uPower*(1.-smoothstep(.72,1.,vU))*smoothstep(uFrom,uFrom+9.,x); vec3 c=mix(vec3(1.,.72,.42),vec3(.42,.55,1.),smoothstep(0.,7.,x)); gl_FragColor=vec4(c*a*(.50*exp(-x*.75)+.030*exp(-x*.05)),1.); }` }));
  const N = Q.amount(15000), r = seed(5), a = new Float32Array(N * 4), b = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const u = r(), milky = i % 3 === 0; const R = milky ? (r() - .5) * .34 : 0, w = r() * 6.283, k = Math.sqrt(r()); a.set([u, milky ? (r() * 2 - 1) * .96 : Math.cos(w) * k, milky ? R + (r() - .5) * .3 : Math.sin(w) * k, r()], i * 4); b.set([r() ** 11 * 3.2 + .24 + r() * .36, r(), r(), .75 + .5 * r()], i * 4); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('aA', new THREE.BufferAttribute(a, 4)); pg.setAttribute('aB', new THREE.BufferAttribute(b, 4));
  const yul = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: RAY, ...ADD,
    vertexShader: `attribute vec4 aA,aB; uniform float uLength,uTan,uTanY,uTime,uPxN,uPower,uKi,uFrom; varying vec3 vC; varying float vK; void main(){ float u=fract(aA.x+uTime*.055*aB.w); u=pow(u,1.35); float x=.1+u*uLength; float c=cos(.55),s=sin(.55); vec2 q=mat2(c,s,-s,c)*aA.yz; q*=min(1.,1./max(length(q),.001)); vec3 p=vec3(x,q.x*(.16+x*uTanY),q.y*(.16+x*uTan));
      vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float o=aB.x*uKi; float px=o*.034*uPxN/max(.3,-m.z); vK=aB.x; float cam=min(1.,px/1.6); gl_PointSize=clamp(px,1.6,uPxN*.045); float side=.6+.4*sin(uTime*(2.+aB.y*5.)+aB.z*40.);
      vC=mix(mix(vec3(.45,.62,1.),vec3(.95,.97,1.),aB.y),vec3(1.,.66,.36),step(.66,aB.z))*uPower*(cam*cam+.12)*side*(1.-smoothstep(.86,1.,u))*smoothstep(0.,.03,u)*smoothstep(uFrom,uFrom+9.,x)*(aB.x>1.6?2.6:1.25); }`,
    fragmentShader: 'varying vec3 vC; varying float vK; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p), a=exp(-d*d*7.)*(1.-smoothstep(.8,1.,d)); if(vK>1.6){ float k=max(0.,1.-d); a=exp(-d*d*42.)*1.6+k*k*(exp(-abs(p.x)*26.)+exp(-abs(p.y)*26.))*.9; } gl_FragColor=vec4(vC*a,1.); }' }));
  const streakGeometry = new THREE.PlaneGeometry(1, 1), streaks = new THREE.Mesh(streakGeometry, new THREE.ShaderMaterial({ uniforms: RAY, ...ADD, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; vec4 m=modelViewMatrix*vec4(.12,0.,0.,1.); m.xy+=position.xy*2.7; m.z+=.3; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 v; uniform float uPower,uFrom; void main(){ float d=length(v); float a=pow(max(0.,1.-d),3.)*.55+exp(-d*d*60.)*2.2+pow(max(0.,1.-abs(v.x)),5.)*exp(-abs(v.y)*70.)*.6; gl_FragColor=vec4(vec3(1.,.70,.38)*a*uPower*(1.-smoothstep(-9.,0.,uFrom)),1.); }' }));
  for (const o of [cone, yul, streaks]) { o.frustumCulled = false; o.castShadow = false; G.add(o); } scene.add(G);
  return { G, U: RAY };
}
// speed lines in space (while the armchairs fly)
export function buildStripe(scene, Q) {
  const N = Q.amount(420), r = seed(9), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const w = r() * 6.283, R = 3.2 + r() ** .7 * 15; a.set([Math.cos(w) * R, Math.sin(w) * R + 3, r(), r()], i * 4); } g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
  const u = { uK: { value: 0 }, uV: { value: 0 }, uZ: { value: 0 } }, o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, ...ADD, side: THREE.DoubleSide, vertexShader: `attribute vec4 aA; uniform float uK,uV,uZ; varying vec3 vC; varying vec2 vU; void main(){ vU=position.xy; float L=46.; float z=uZ-L*.78+mod(aA.z*L+uV*(14.+8.*aA.w),L); vec4 A=viewMatrix*vec4(aA.xy,z,1.), B=viewMatrix*vec4(aA.xy,z+(.5+3.6*aA.w)*uK,1.); vec4 p=mix(A,B,position.x); vec2 t=normalize(B.xy/min(B.z,-.1)-A.xy/min(A.z,-.1)+1e-5); p.xy+=vec2(-t.y,t.x)*position.y*(.006+.012*aA.w)*(-p.z*.06+.5); if(max(A.z,B.z)>-.5) p=vec4(0.,0.,5.,1.);
    vC=mix(vec3(1.,.70,.36),vec3(.55,1.,.85),step(.72,fract(aA.w*7.)))*uK*(.35+.9*aA.w); gl_Position=projectionMatrix*p; }`, fragmentShader: 'varying vec3 vC; varying vec2 vU; void main(){ gl_FragColor=vec4(vC*(1.-vU.y*vU.y)*smoothstep(0.,.25,vU.x)*(1.-smoothstep(.3,1.,vU.x)),1.); }' }));
  o.frustumCulled = false; scene.add(o); return { o, u };
}
// gold trail: a bundle of fibers for each armchair, the shared path points are in a uniform
export const IZ_N = 20;
export function buildIz(scene, Q, count) {
  const T = Q.low ? 26 : 44, S = 24, r = seed(31), P = [], A = [], I = [];
  for (let k = 0; k < T; k++) { const w = r() * 6.283, R = Math.sqrt(r()), o = [Math.cos(w) * R, Math.sin(w) * R, r(), r()]; for (let i = 0; i <= S; i++) for (const y of [-1, 1]) { P.push(i / S, y, 0); A.push(...o); } for (let i = 0; i < S; i++) { const a = (k * (S + 1) + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
  const vs = `attribute vec4 aA; uniform vec3 uPath[${IZ_N}]; uniform float uK,uClock; varying float vU,vY,vR,vQ; varying vec2 vS; vec3 path(float u){ float f=clamp(u,0.,.9999)*${IZ_N - 1}.; int i=int(f); return mix(uPath[i],uPath[i+1],fract(f)); }
    vec3 pt(float u){ vec3 p=path(u); float k=.05+.95*smoothstep(0.,.7,u); return p+vec3(aA.x*.15*(1.+1.0*k),aA.y*(.05+.20*k)-.02,0.)+.018*k*vec3(sin(u*13.+aA.z*40.+uClock*2.),cos(u*11.+aA.w*40.+uClock*2.4),0.); }
    void main(){ float u=position.x*(.55+.45*aA.w); vU=u; vY=position.y; vS=aA.zw; vec4 a=viewMatrix*vec4(pt(u),1.), b=viewMatrix*vec4(pt(u+.03),1.); vec2 t=b.xy-a.xy*(b.z/a.z); t=t/max(length(t),1e-5); vQ=step(.86,aA.z); float yo=mix(aA.z>.62?.018:.007,.085,vQ); a.xy+=vec2(-t.y,t.x)*position.y*yo*(1.+u*1.6); vR=smoothstep(.8,3.4,-a.z); gl_Position=projectionMatrix*a; }`;
  const fs = `varying float vU,vY,vR,vQ; varying vec2 vS; uniform float uK,uClock; void main(){ float w=.5+.5*sin(vU*(26.+30.*vS.x)-uClock*(9.+7.*vS.y)+vS.x*40.), o=mix(.50+.35*w+1.9*pow(w,14.),.20,vQ); float a=(1.-vY*vY)*exp(-vU*1.7)*(1.-smoothstep(.8,1.,vU/(.55+.45*vS.y)))*o; gl_FragColor=vec4(mix(vec3(1.,.36,.05),vec3(1.,.55,.16),exp(-vU*5.))*a*uK*vR*.36,1.); }`;
  return Array.from({ length: count }, () => { const u = { uPath: { value: Array.from({ length: IZ_N }, () => new THREE.Vector3()) }, uK: { value: 0 }, uClock: U.uClock }, o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, ...ADD, side: THREE.DoubleSide })); o.frustumCulled = false; scene.add(o); return { o, u }; });
}
