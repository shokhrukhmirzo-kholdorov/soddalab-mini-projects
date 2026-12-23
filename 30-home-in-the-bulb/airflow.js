// Air flow: glowing threads and sparks that circle the armchair; the sparks of the ring and the bulb live here too
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { V3 } from './geometry.js';
import { LAMP } from './bulb.js';

export const WHITE = { uPower: { value: 0 }, uHot: { value: 0 }, uV: { value: 0 }, uHead: { value: 0 }, uPx: { value: 800 }, uRing: { value: 0 }, uGilt: { value: 0 } };
const path = (u, k, o) => { const a = k * Math.PI + 1.9 + u * Math.PI * 2 * 1.02, s = 1 + .07 * Math.sin(u * 9 + k * 2); return o.set(-.09 + Math.cos(a) * .67 * s, .1 + k * .34 + u * .5 + .2 * Math.sin(a - 2.2), .03 + Math.sin(a) * .66 * s); };
const COLOR = `vec3 tint(float k,float u,float heat){ vec3 blue=vec3(.05,.34,1.7), lang=vec3(1.8,.44,.05); float s=k<.5?smoothstep(.5,.62,u):1.-smoothstep(.3,.42,u)+smoothstep(.84,.94,u); float m=mix(s,1.-.8*smoothstep(.7,.9,u),heat); return mix(blue,lang,clamp(m,0.,1.)); }`;
export function buildAirflow(low) {
  const g = new THREE.Group(), p = [], a = [], ix = [], n = low ? 90 : 170, Q = 4, r = mulberry32(21), o = V3(), t = V3(), e1 = V3(), e2 = V3(), Y = V3(0, 1, 0);
  for (let k = 0; k < 2; k++) for (let j = 0; j < (low ? 7 : 11); j++) {
    const b = p.length / 3, f = r() * 6.28, kg = .006 + r() * .042, w = (j < 2 ? .0046 : .0012 + r() * .0018), fz = r(), ay = 1 + r() * 2; for (let i = 0; i <= n; i++) {
      const u = i / n; path(u, k, o); path(Math.min(1, u + .004), k, t).sub(o); if (u > .99) path(u - .004, k, t).sub(o).negate(); t.normalize(); e1.crossVectors(Y, t).normalize(); e2.crossVectors(t, e1); const h = f + u * 6.28 * ay, en = kg * (.35 + .9 * Math.sin(u * Math.PI)); o.addScaledVector(e1, Math.cos(h) * en).addScaledVector(e2, Math.sin(h) * en * 1.3);
      for (let q = 0; q <= Q; q++) { const c = q / Q * 6.2832; p.push(o.x + (e1.x * Math.cos(c) + e2.x * Math.sin(c)) * w, o.y + (e1.y * Math.cos(c) + e2.y * Math.sin(c)) * w, o.z + (e1.z * Math.cos(c) + e2.z * Math.sin(c)) * w); a.push(u, k, fz, j < 2 ? 1 : .5); }
    } for (let i = 0; i < n; i++) for (let q = 0; q < Q; q++) { const c = b + i * (Q + 1) + q; ix.push(c, c + Q + 1, c + 1, c + 1, c + Q + 1, c + Q + 2); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('aU', new THREE.Float32BufferAttribute(a, 4)); G.setIndex(ix);
  const thread = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: WHITE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute vec4 aU; varying vec4 vU; void main(){ vU=aU; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `
    uniform float uPower,uHot,uV,uHead; varying vec4 vU; ${COLOR} void main(){ float u=vU.x, b=uHead*1.5; float k=smoothstep(b,b-.16,u)*smoothstep(0.,.07,u)*smoothstep(1.,.86,u); float y=.35+.65*pow(.5+.5*sin(u*21.-uV*5.+vU.z*6.28),2.); float head=exp(-pow((u-b+.03)*20.,2.));
    gl_FragColor=vec4(tint(vU.y,u,uHot)*(k*y*vU.w*.95+head*.8*vU.w)*uPower,1.); }` })); thread.renderOrder = 7; thread.frustumCulled = false; g.add(thread);
  // sparks: kind 0 along the flow, kind 1 along the ring
  const N = low ? 260 : 620, P = [], S = []; for (let i = 0; i < N; i++) { P.push(r(), r(), r()); S.push(i % 3 === 0 ? 1 : 0, r(), r(), r()); }
  const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); B.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4));
  const U = { ...WHITE, uHM: { value: new THREE.Matrix4() } }, detail = new THREE.Points(B, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `
    attribute vec4 aS; uniform float uPower,uHot,uV,uHead,uPx,uRing; uniform mat4 uHM; varying vec3 vR; ${COLOR}
    void main(){ vec3 w; float o; float day=floor(1.+aS.y*3.); if(aS.x<.5){ float k=step(.5,aS.z), u=fract(position.x+uV*day/38.*2.), a=k*3.14159+1.9+u*6.409, s=1.+.07*sin(u*9.+k*2.); w=vec3(-.09+cos(a)*.67*s,.1+k*.34+u*.5+.2*sin(a-2.2),.03+sin(a)*.66*s)+(vec3(aS.y,aS.w,position.y)-.5)*vec3(.17,.2,.17); vR=tint(k,u,uHot)*1.1; o=uPower*smoothstep(uHead*1.5,uHead*1.5-.12,u)*smoothstep(0.,.1,u)*smoothstep(1.,.85,u); }
      else { float a=6.28318*fract(position.x+uV*day/38.), r=.262+(aS.y*aS.y)*.06*(aS.z>.4?1.:-.5); w=(uHM*vec4(sin(a)*r,(aS.w-.5)*.05,cos(a)*r,1.)).xyz; vR=vec3(2.2,1.05,.3); o=uRing*smoothstep(-.4,.4,sin(a*2.+aS.z*4.)); }
      vec4 v=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*v; float m=aS.x<.5?.0062:.0021; gl_PointSize=min(24.,max(1.4,m*(.4+aS.w)*uPx*projectionMatrix[1][1]/max(-v.z,.05))); vR*=o*(.35+.65*sin(uV*3.3*day+aS.z*40.)*.5+.35); if(o<.003) gl_Position=vec4(9.,9.,9.,1.); }`,
    fragmentShader: 'varying vec3 vR; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*4.)*smoothstep(1.,.7,d); gl_FragColor=vec4(vR*a,1.); }' })); detail.frustumCulled = false; detail.renderOrder = 8; g.add(detail);
  return { group: g, uHM: U.uHM.value, thread, update() { thread.visible = WHITE.uPower.value > .003; detail.visible = WHITE.uPower.value > .003 || WHITE.uRing.value > .003; } };
}
export { LAMP };
