// Screen: glowing frame, projected picture, cracks, and glass that opens along its seams
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { NOISE } from './noise.js';
import { U, PORTAL, radiant, seed } from './materials.js';
import { SKY } from './sky.js';
import { merged } from './armchair.js';

export const EK = { w: 5.2, h: 2.5, y: 4.6, z: -20 };
export function buildScreen(scene, Q) {
  const frame = radiant(2, 1.4, .8), r = .055, R = new THREE.Mesh(merged([[EK.w * 2 + r * 2, r * 2, 0, EK.h], [EK.w * 2 + r * 2, r * 2, 0, -EK.h], [r * 2, EK.h * 2, EK.w, 0], [r * 2, EK.h * 2, -EK.w, 0]].map(([w, h, x, y]) => new THREE.BoxGeometry(w, h, .1).translate(x, y, 0))), frame); R.position.set(0, EK.y, EK.z); scene.add(R);
  const u = { ...U, uPicture: { value: 0 }, uCrack: { value: 0 }, uLeave: { value: 0 }, uV: { value: 0 } };
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(EK.w * 2, EK.h * 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vQ; varying vec3 vW; void main(){ vQ=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vQ; varying vec3 vW; uniform float uPicture,uCrack,uLeave,uV,uClock;\n${NOISE}\n
      vec2 crow(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y); vec2 o=vec2(h12(i+g),h12(i+g+19.7)); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return vec2(a,b-a); }
      void main(){ float c=cos(.42),s=sin(.42); vec2 q=mat2(c,-s,s,c)*vQ; float milky=exp(-pow(q.y+.25*sin(q.x*.6),2.)*1.1); vec3 p3=vec3(q*1.1+uV*.12,3.); float t=fb3(p3*1.4+fb3(p3*2.)*1.6);
      vec3 col=vec3(.05,.08,.17)+vec3(.20,.26,.44)*milky*t*1.5+vec3(1.1,.62,.34)*milky*milky*smoothstep(.42,.75,t)*.9; vec3 yl=vec3(0.);
      for(int i=0;i<3;i++){ float N=7.+float(i)*8.; vec2 g=vQ*N*.5+uV*(.25+.2*float(i)); vec2 id=floor(g),f=fract(g); float h=h12(id+float(i)*31.); vec2 o=.2+.6*vec2(h12(id+7.),h12(id+13.)); float d=length(f-o); yl+=mix(vec3(.7,.85,1.),vec3(1.,.7,.42),step(.6,h12(id+3.)))*smoothstep(.13,0.,d)*step(.35-milky*.3,h)*(.5+1.8*h*h); }
      col+=yl*(.5+1.1*milky); vec2 e=1.-abs(vQ)/vec2(${EK.w.toFixed(1)},${EK.h.toFixed(1)}); float a=uPicture*.96; col*=1.05;
      vec3 tint=col*a; float al=a; float sheen=smoothstep(.0,.6,sin(vQ.x*.55+vQ.y*.8+uV*.35))*.018*(1.-uPicture); tint+=vec3(.7,.95,.85)*sheen+vec3(1.,.72,.4)*.05*exp(-min(e.x*2.,e.y)*9.);
      if(uCrack>0.){ float rd=length(vQ-vec2(.4,-.1)); vec2 v=crow(vQ*.95+.15*fb3(vec3(vQ*2.,1.))), v2=crow(vQ*2.6+9.); float reach=smoothstep(rd,rd+.6,uCrack*7.); float ch=(1.-smoothstep(.0,.014,v.y))+.55*(1.-smoothstep(.0,.028,v2.y))*smoothstep(4.,0.,rd); tint+=vec3(1.,.93,.8)*ch*reach*1.7; tint+=vec3(.10,.13,.11)*(h12(floor(v.xx*40.))-.3)*reach*.3; al=max(al,ch*reach*.6); }
      float unfold=smoothstep(uLeave*8.-.8,uLeave*8.,length(vQ-vec2(.4,-.1))+.6*n3(vec3(vQ*2.5,4.))); if(uLeave<=0.) unfold=1.; gl_FragColor=vec4(tint*unfold,al*unfold); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  picture.position.copy(R.position); picture.renderOrder = 2; scene.add(picture);
  // fragments: long faceted crystals
  const N = Q.low ? 130 : 230, t = seed(77), g0 = new THREE.OctahedronGeometry(1, 0), g = new THREE.InstancedBufferGeometry(), pz = g0.attributes.position, bary = new Float32Array(pz.count * 3); for (let i = 0; i < pz.count; i++) bary[i * 3 + i % 3] = 1;
  g.setAttribute('position', pz); g.setAttribute('aBary', new THREE.BufferAttribute(bary, 3)); const a = new Float32Array(N * 4), b = new Float32Array(N * 4), c = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const edge = t() < .62, w = t() * 6.283; let x = (t() * 2 - 1) * EK.w, y = (t() * 2 - 1) * EK.h; if (edge) { if (t() < .5) x = Math.sign(Math.cos(w)) * EK.w * (.72 + .28 * t()); else y = Math.sign(Math.sin(w)) * EK.h * (.7 + .3 * t()); } const grid = t() ** 3; a.set([x, y, t(), .05 + grid * .36 + .05 * t()], i * 4); b.set([.30 + .34 * t(), 1.0 + 1.1 * t(), .18 + .22 * t(), t()], i * 4); c.set([t(), t(), t(), t()], i * 4); }
  for (const [n, d] of [['aA', a], ['aB', b], ['aC', c]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = N;
  const us = { ...U, uT: { value: 0 } }, flight = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: us, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aA,aB,aC; attribute vec3 aBary; uniform float uT; varying vec3 vW,vBary; varying float vK; mat3 turn(vec3 k,float a){ k=normalize(k); float c=cos(a),s=sin(a); mat3 K=mat3(0.,k.z,-k.y,-k.z,0.,k.x,k.y,-k.x,0.); return mat3(1.)*c+(1.-c)*outerProduct(k,k)+s*K; }
      void main(){ vBary=aBary; float R=length(aA.xy); float t=max(0.,uT-R*.10-aA.z*.12); float e=1.-exp(-t*1.5); vec2 d=normalize(aA.xy+vec2(.001)); vec3 p=vec3(aA.xy,0.)+vec3(d*(1.4+2.2*aC.x)*e*(.5+R*.22),(1.+6.4*aC.y)*(t*.75+e*.5)); p.y-=.10*t*t; float s=aA.w*1.25*smoothstep(0.,.16,t)*(1.-smoothstep(2.6,3.4,t)); vK=aC.w;
      float an=atan(d.y,d.x)-1.5708+(aC.z-.5)*1.2; mat3 M=turn(vec3(0.,0.,1.),an)*turn(vec3(aC.x-.5,1.,aC.y-.5),t*(.5+2.*aC.z)+aC.w*6.)*turn(vec3(1.,.2,aC.z-.5),(aC.y-.5)*t*1.8); vec3 q=M*(position*aB.xyz*s*2.); vec4 w=modelMatrix*vec4(p,1.); q*=smoothstep(1.2,4.2,length(w.xyz-cameraPosition)); w.xyz+=q; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW,vBary; varying float vK;\n${NOISE}\n${PORTAL}\n${SKY}\n void main(){ vec3 V=normalize(vW-cameraPosition), n=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(n,V)>0.) n=-n; float f=pow(1.-abs(dot(n,V)),3.); vec3 a=skyTint(reflect(V,n),.0)*2.2, b=skyTint(normalize(V-n*.55),.25)*vec3(.86,1.,.95)*1.3; vec3 q=fwidth(vBary), k=smoothstep(vec3(0.),q*1.0,vBary); float trims=1.-min(min(k.x,k.y),k.z); vec3 rr=reflect(V,n); float glint=pow(max(0.,dot(rr,normalize(vec3(-.55,.45,-.5)))),5.)*.8+pow(max(0.,dot(rr,normalize(vec3(.7,.1,.6)))),9.)*.55+pow(max(0.,dot(n,normalize(vec3(-.5,.75,.3)))),3.)*.22;
      vec3 c=mix(b,a,.22+.6*f)*.75+mix(vec3(.72,.95,.90),vec3(1.,.88,.68),vK)*glint*1.25+vec3(.9,1.,.96)*trims*.30; float al=min(1.,.34+.4*f+glint*.6+trims*.25); gl_FragColor=vec4(c*al,al); }` }));
  flight.position.copy(R.position); flight.frustumCulled = false; flight.renderOrder = 5; scene.add(flight);
  return { update(v, clock, confirmBtn) {
    u.uPicture.value = confirmBtn * (1 - ease(16.4, 18.4, v)); u.uV.value = clock; u.uCrack.value = ease(21.9, 23.1, v) * .95; u.uLeave.value = ease(22.9, 24, v); picture.visible = v > 4 && v < 24.4;
    const T = Math.max(0, v - 22.9); us.uT.value = T; flight.visible = T > 0 && T < 4.2; const k = ease(4.1, 5.4, v) * (1 - ease(34, 35, v)); R.visible = v > 4 && v < 36; R.scale.set(k || .001, .35 + .65 * k, 1); if (v < 20) picture.scale.copy(R.scale); else picture.scale.setScalar(1); frame.color.setRGB(1.9, 1.25, .62).multiplyScalar(.15 + .85 * k + .9 * ease(22.6, 23, v) * (1 - ease(23.2, 24.2, v))); } };
}
