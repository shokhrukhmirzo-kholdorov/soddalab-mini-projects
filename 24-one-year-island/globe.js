// Glass globe: a shell that closes from below, a marble stand, glittering particles inside
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { om, std, gold, G } from './materials.js';

export const SR = 3.3, STAND_H = 1.32, CUT_Y = -2.62;   // radius of the globe, height of the stand, top of the stand (from the center of the globe)
export const MARBLE = `vec3 q=vP*MK; float w=fb3(q*.9+2.)*2.2; float a=abs(n3(q*vec3(1.3,1.1,1.3)+w)-.5),b=abs(n3(q*2.9+w*1.5+7.)-.5); float en=.5+.9*n3(q*.8+4.); float t=smoothstep(.05*en,.0,a)*.62*en+smoothstep(.03,.0,b)*.24+smoothstep(.22*en,.0,a)*.22; float o=fb3(q*2.); vec3 r=mix(vec3(.70,.66,.60),vec3(.86,.83,.78),o); r=mix(r,vec3(.30,.27,.25),clamp(t,0.,.85)); r=mix(r,vec3(.62,.44,.24),smoothstep(.025,.0,a)*.30); diffuseColor.rgb=r; slR=.8+.7*t+.3*o;`;
export function buildGlobe(Q) {
  const g = new THREE.Group(), th = Math.acos(CUT_Y / SR), geo = new THREE.SphereGeometry(SR, Q.low ? 72 : 128, Q.low ? 48 : 80, 0, 6.28319, 0, th);
  const u = { ...G, uY: { value: 0 }, touchU: { value: 0 }, uRoom: { value: 0 } }, VS = 'varying vec3 vN,vW,vL; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }';
  const FS = (inside) => `varying vec3 vN,vW,vL; uniform float uY,touchU,uRoom,uF; float eg(float ro,float an,float r,float w,float a,float k){ float d=abs(mod(an-a+3.14159265,6.2831853)-3.14159265)/k, t=sqrt(max(0.,1.-d*d)); return smoothstep(w*t+.004,w*t*.4,abs(ro-r))*step(d,1.)*(.4+.6*t); }
    void main(){ vec3 L=normalize(vL); float ch=uY*2.3-1.15; if(L.y>ch) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vN)*${inside ? '-1.' : '1.'}; float nv=clamp(dot(N,V),0.,1.); vec3 n=(viewMatrix*vec4(N,0.)).xyz; float ro=sqrt(max(0.,1.-nv*nv)),an=atan(n.y,n.x);
    ${inside ? 'vec3 c=vec3(.10,.30,.31)*smoothstep(.80,1.,ro)*.5; float al=smoothstep(.75,1.,ro)*.28;' : `vec3 iq=mix(vec3(.75,.98,.98),vec3(1.,.93,.80),uRoom); float f=pow(1.-nv,3.6); vec3 c=vec3(.50,.80,.80)*f*.75; float al=f*.50;
      float w=eg(ro,an,.80,.055,2.35,.42)*.62+eg(ro,an,.90,.016,2.2,.62)*.6+eg(ro,an,.885,.028,-.35,.34)*.42+eg(ro,an,.60,.03,.80,.20)*.32+eg(ro,an,.945,.010,.9,.5)*.5; float frame=1.-smoothstep(.016,.0,abs(an-2.36))*.9; c+=iq*w*frame*1.05; al+=w*.30; float ch2=smoothstep(.955,.99,ro)*smoothstep(1.002,.99,ro); c+=vec3(.55,.85,.86)*ch2*.35; al+=ch2*.30;`}
      float la=exp(-(ch-L.y)*22.)*step(uY,.995); c+=vec3(1.,.86,.55)*la*1.6; al+=la*.3; float d=acos(clamp(dot(L,normalize(vec3(.1,.2,1.))),-1.,1.)); c+=vec3(1.,.82,.45)*exp(-pow((d-touchU*3.4)*9.,2.))*(1.-touchU)*step(.001,touchU)*.8; gl_FragColor=vec4(c,clamp(al,0.,1.)); }`;
  for (const inside of [true, false]) { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS(inside), uniforms: u, side: inside ? THREE.BackSide : THREE.FrontSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.renderOrder = inside ? 1 : 22; g.add(m); }
  // particles
  const n = Q.amount(320), r = mulberry32(8), p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { const v = new THREE.Vector3(); do v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (v.length() > .9); v.multiplyScalar(SR); p.set([v.x, Math.max(-2.2, v.y), v.z], i * 3); k[i] = r(); }
  const zg = new THREE.BufferGeometry(); zg.setAttribute('position', new THREE.BufferAttribute(p, 3)); zg.setAttribute('aK', new THREE.BufferAttribute(k, 1));
  const zu = { ...G, uA: { value: 0 }, uPx: { value: 900 } }, z = new THREE.Points(zg, new THREE.ShaderMaterial({ uniforms: zu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aK; uniform float uF,uPx; varying float vA; void main(){ float w=uF*6.2831853; vec3 p=position+vec3(sin(w*2.+aK*40.),sin(w*3.+aK*70.),cos(w*2.+aK*20.))*.12; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=max(1.5,uPx*(.018+.03*aK*aK)/-m.z); vA=.35+.65*pow(.5+.5*sin(w*(4.+floor(aK*5.))+aK*90.),2.); }', fragmentShader: 'varying float vA; uniform float uA; void main(){ float l=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.95,.78)*exp(-l*l*3.)*(1.-l)*vA*uA*1.5,1.); }' })); z.frustumCulled = false; z.renderOrder = 8; g.add(z);
  return { g, u, zu };
}
export function buildStand() {
  const g = new THREE.Group(), y0 = -STAND_H, L = (a, m) => { const o = new THREE.Mesh(new THREE.LatheGeometry(a.map(([x, y]) => new THREE.Vector2(x, y)), 128), m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const crownCenter = om(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .2, clearcoat: .7, clearcoatRoughness: .1 }), 'marble-t', { f: `const float MK=.62; ${MARBLE}` }), goldMat = gold();
  const ringProfile = (r, y, h, q) => { const o = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; o.push([r + Math.cos(a) * q, y + Math.sin(a) * h]); } return o; }, s2 = Math.sqrt(SR * SR - CUT_Y * CUT_Y);
  L([[2.55, y0 + .1], [2.63, y0 + .22], [2.66, y0 + .5], [2.6, y0 + .82], [2.42, y0 + 1.02], [2.26, y0 + 1.08]], crownCenter); L([[0, y0], [2.62, y0], [2.72, y0 + .02], [2.74, y0 + .07], [2.72, y0 + .12], [2.58, y0 + .14]], goldMat); L(ringProfile(2.24, y0 + 1.13, .07, .08), goldMat); L(ringProfile(s2 + .02, y0 + 1.27, .06, .07), goldMat); L([[2.24, y0 + 1.16], [s2 + .03, y0 + 1.24]], crownCenter); L([[s2, y0 + 1.2], [0, y0 + 1.2]], om(std({ color: 0x9fb8b2, roughness: .9, side: THREE.DoubleSide }), 'tag-inside', { f: 'diffuseColor.rgb*=.4+.5*fb3(vP*3.);' }));
  return g;
}
