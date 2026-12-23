// Ink lines: each one is a ribbon that faces the camera; its height is min(y, uH), so the plan and the frame are one and the same set
import * as THREE from 'three';
import { U, NOISE_CODE, DECL, FRONT } from './glsl.js';

const VS = (shadow) => `
#include <common>
attribute vec3 iA,iB; attribute vec4 iP; ${shadow ? '' : ''}
${DECL} ${NOISE_CODE} ${FRONT}
varying vec3 vJ; varying vec2 vC; varying float vB,vS,vD;
void main(){
  float t=position.x, sd=position.y, H=max(0.,uH*(1.+.035*sin(iP.w*40.))-.25*iP.w*step(.01,uH)*(1.-smoothstep(6.,9.,uH)));
  vec3 a=iA,b=iB; a.y=min(a.y,H); b.y=min(b.y,H); vec3 p=mix(a,b,t); vJ=p;
  float L=length(b-a), yz=mix(iA.y,iB.y,t); vB=1.; if(iP.y>.01) vB=smoothstep(0.,1.,(H-iP.y+.45)/1.6)*1.02-t; vC=vec2(t*L,sd); vS=iP.w; vD=L;
  vec4 va=modelViewMatrix*vec4(a,1.), vb=modelViewMatrix*vec4(b,1.), vp=modelViewMatrix*vec4(p,1.);
  vec3 d=vb.xyz-va.xyz; d=length(d)<1e-4?vec3(1.,0.,0.):normalize(d);
  bool per=isPerspectiveMatrix(projectionMatrix); vec3 s=per?cross(d,normalize(vp.xyz)):cross(d,vec3(0.,0.,-1.)); s=length(s)<1e-3?vec3(1.,0.,0.):normalize(s);
  float w=iP.x*.5*uThick*(1.-smoothstep(0.,1.4,matFront(p,uMat))); w*=1.+.35*exp(-max(0.,arrived(p.xz))*.9)*step(uH,.5);
  ${shadow ? 'w*=1.15;' : 'if(per) w=max(w,min(1.,w*40.)*.92*-vp.z/uPx);'}
  float jitter=(sin(t*L*2.1+iP.w*30.)+sin(t*L*5.3+iP.w*70.)*.5)*.012; vp.xyz+=s*(sd*w+jitter);
  if(per) vp.xyz*=1.-clamp((w*2.+.03)/max(1.,-vp.z),0.,.2);
  gl_Position=projectionMatrix*vp;
  if(L<.004&&uH>.01||w<.0008) gl_Position=vec4(2.,2.,2.,1.);
}`;
const CUTTING = `if(vB<0.||arrived(vJ.xz)<0.) discard;`;
const buildMat = (shadow) => new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide, vertexShader: VS(shadow),
  fragmentShader: `
  #include <common>
  #include <packing>
  ${DECL} ${NOISE_CODE} ${FRONT}
  varying vec3 vJ; varying vec2 vC; varying float vB,vS,vD;
  void main(){ ${CUTTING}
    ${shadow ? 'gl_FragColor=packDepthToRGBA(gl_FragCoord.z);' : `
    float n=n3(vec3(vC.x*3.,vC.y*1.5,vS*90.)), h=smoothstep(1.6,0.,arrived(vJ.xz))*step(uH,.5);
    vec3 k=mix(vec3(.010,.022,.30),vec3(.03,.065,.56),n*.8+.15*vC.y); k=mix(k,vec3(.02,.10,.95),h*.6); gl_FragColor=vec4(k*(.85+.3*vS),1.);`} }` });

export function buildStripe(list) {
  const n = 6, g = new THREE.InstancedBufferGeometry(), P = [], I = [];
  for (let i = 0; i <= n; i++) P.push(i / n, -1, 0, i / n, 1, 0);
  for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const A = [], B = [], S = []; for (const [a, b, w, head, , ur] of list) { A.push(...a); B.push(...b); S.push(w, head, 0, ur); }
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 3)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(B), 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(S), 4));
  g.instanceCount = list.length;
  const m = new THREE.Mesh(g, buildMat(false)); m.customDepthMaterial = buildMat(true); m.frustumCulled = false; m.castShadow = true; m.renderOrder = 1;
  return m;
}
