// Glowing roots under the glass. 5 main tips match the 5 records of the sample registry: the search lights them one by one
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { Tube, V, curve } from './tubes.js';
import { TABLE } from './sizes.js';

const VS = `attribute vec3 aC; attribute float aS; uniform float uO; varying float vS; varying float vF; varying vec2 vU;
void main(){ float k=smoothstep(0.,.10,uO*1.12-aS); vS=aS; vU=uv; vec4 q=modelViewMatrix*vec4(aC+(position-aC)*k,1.); vF=abs(dot(normalize(normalMatrix*normal),normalize(q.xyz)))*k; gl_Position=projectionMatrix*q; }`;
const FS = `uniform float uO,uK,uClock,uMatched,uMissing; uniform vec3 uPath; varying float vS; varying float vF; varying vec2 vU;
void main(){ float u=uO*1.12, bd=(u-vS)*14., start=exp(-bd*bd)*step(uO,.999), stream=pow(.5+.5*sin(vS*26.-uClock*6.7928),6.); vec3 a=mix(vec3(.05,.62,.52),vec3(.55,1.,.82),exp(-vS*4.)*.9);
  a=mix(a,vec3(1.,.72,.30),uMatched*.5*exp(-vS*2.)); a=mix(a,vec3(.30,.30,.27),uMissing*.85); gl_FragColor=vec4(a*(pow(max(vF,0.),1.6))*(.8+stream*1.0*(1.-uMissing)+start*2.6)*uK*(1.+2.2*exp(-vS*5.)),1.); }`;
const PV = `attribute float aS,aO,aI; uniform float uO,uPx,uQ,uMatched,uMissing,uClock; uniform float uJ; varying vec3 vC; varying float vA;
void main(){ float k=smoothstep(0.,.05,uO*1.12-aS); vec4 q=modelViewMatrix*vec4(position,1.); float seen=0., matched=0., passed=0.;
  if(aI>-.5){ float d=uQ*5.-aI; seen=smoothstep(0.,.25,d)*(1.-smoothstep(.9,1.35,d)); passed=smoothstep(.9,1.2,d); matched=(1.-step(.5,abs(aI-uJ)))*uMatched; }
  vC=mix(vec3(.10,.95,.78),vec3(.35,1.,.80),seen); vC=mix(vC,vec3(1.,.46,.06),matched); vC=mix(vC,vec3(.42,.40,.34),max(uMissing,passed*(1.-matched)*.55)); vA=k*(1.+seen*1.0+matched*1.5)*(.9+.1*sin(uClock*5.0946+aS*40.));
  gl_PointSize=aO*uPx*k*(1.+seen*.7+matched*1.1)/-q.z; gl_Position=projectionMatrix*q; }`;
const PF = `uniform float uK; varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float h=smoothstep(.10,.05,abs(r-.36))*.55+smoothstep(.17,.10,r)*1.8+pow(1.-r,2.6)*.55; gl_FragColor=vec4(vC*h*vA*uK,1.); }`;
export function buildRoots(Q) {
  const r = mulberry32(19), N = new Tube(), P = [], G = new THREE.Group(), FRONT_TIPS = [];
  const dangle = (p, d, uz, rad, s0, depth, e) => {
    const n = 9, L = [p.clone()], q = d.clone(), side = V(-d.z, 0, d.x);
    for (let i = 0; i < n; i++) { q.addScaledVector(side, e * .10).addScaledVector(V(r() - .5, 0, r() - .5), .22); q.y = lerp(q.y, depth ? -.16 : -.05, .25); q.normalize(); const c = L[i].clone().addScaledVector(q, uz / n), l = Math.hypot(c.x, c.z), m = TABLE - .75; if (l > m) { c.x *= m / l; c.z *= m / l; } L.push(c); }
    const E = curve(L, depth > 1 ? 16 : 26), s1 = Math.min(.97, s0 + uz * .165); N.add(E, (u) => lerp(rad, rad * .35, u), (u) => lerp(s0, s1, u), depth > 1 ? 5 : 6);
    if (depth < 2) { const m = depth ? 2 : 4; for (let i = 0; i < m; i++) { const u = lerp(.32, .82, m > 1 ? i / (m - 1) : .55), k = Math.round(u * (E.length - 1)), t = V().subVectors(E[k], E[k - 1]).normalize(), z = i % 2 ? 1 : -1; dangle(E[k], t.clone().addScaledVector(V(-t.z, 0, t.x), z * (.62 + r() * .3)).normalize(), uz * (depth ? .45 : .42) * (.75 + r() * .5), rad * .58, lerp(s0, s1, u), depth + 1, -z); } }
    const end = E[E.length - 1]; P.push({ p: end, s: s1, o: depth ? .20 + r() * .16 : .42, i: -1 }); return end;
  };
  const M = 11; for (let i = 0; i < M; i++) {   // most go forward, toward the viewer, the rest to the sides and back
    const front = i < 8, a = front ? lerp(-1.62, 1.62, i / 7) : lerp(2.2, 4.1, (i - 8) / 2), uz = front ? 4.2 + .5 * Math.cos(a * 2) : 3.6; dangle(V(0, -.10, .05), V(Math.sin(a) * .9, -.10, Math.cos(a)).normalize(), uz, .036, .02, 0, (i % 2 ? .75 : -.75)); if (front) FRONT_TIPS.push(P[P.length - 1]);
  }
  [0, 2, 3, 5, 7].forEach((k, i) => { FRONT_TIPS[k].i = i; FRONT_TIPS[k].o = .66; });
  const U = { uO: { value: 0 }, uK: { value: 1 }, uClock: { value: 0 }, uMatched: { value: 0 }, uMissing: { value: 0 }, uQ: { value: 0 }, uJ: { value: 1 }, uPx: { value: 600 }, uPath: { value: V() } };
  const props = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const n = new THREE.Mesh(N.geo(), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, ...props }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((q) => [q.p.x, q.p.y, q.p.z]), 3)); for (const [k, f] of [['aS', (q) => q.s], ['aO', (q) => q.o], ['aI', (q) => q.i]]) g.setAttribute(k, new THREE.Float32BufferAttribute(P.map(f), 1));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: PV, fragmentShader: PF, ...props })); for (const o of [n, p]) { o.frustumCulled = false; o.renderOrder = 1; G.add(o); } G.userData.u = U; return G;
}
// light in the air: upright threads of light behind the tree and floating specks
export function buildRays(Q) {
  const G = new THREE.Group(), U = { uK: { value: 0 }, uClock: { value: 0 }, uPx: { value: 600 }, uZ: { value: 0 } }, props = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U };
  const c = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.35, 4.6, 72, 1, true), new THREE.ShaderMaterial({ ...props, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uK,uClock; varying vec2 vU; float h(float n){ return fract(sin(n*91.7)*4375.5); } void main(){ float x=vU.x*120., i=floor(x), a=h(i), f=abs(fract(x)-.5), t=fract(vU.y*.8+uClock*.027027*floor(1.+a*4.)+a); float l=smoothstep(.10,.0,f)*step(.45,a)*(.15+.85*pow(t,6.)); l*=smoothstep(0.,.12,vU.y)*smoothstep(1.,.55,vU.y); gl_FragColor=vec4(vec3(.08,.72,.60)*l*uK*.42,1.); }` })); c.position.y = 2.35; c.renderOrder = 3; G.add(c);
  const r = mulberry32(4), n = Q.amount(170), P = [], F = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, d = .4 + r() * 4.6; P.push(Math.cos(a) * d, .2 + r() * 4.2, Math.sin(a) * d); F.push(r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 1));
  const z = new THREE.Points(g, new THREE.ShaderMaterial({ ...props, vertexShader: `attribute float aF; uniform float uPx,uClock,uK; varying float vA; varying float vM; void main(){ vec3 p=position; float w=uClock*.16982; p.x+=sin(w*floor(1.+aF*3.)+aF*20.)*.4; p.y+=sin(w*floor(2.+aF*3.)+aF*50.)*.35; vec4 q=modelViewMatrix*vec4(p,1.); vM=step(.5,aF)*uK; vA=.35+.65*pow(.5+.5*sin(w*floor(6.+aF*9.)+aF*90.),2.); gl_PointSize=(.022+.03*aF)*uPx/-q.z; gl_Position=projectionMatrix*q; }`,
    fragmentShader: 'varying float vA; varying float vM; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(1.,.72,.42)*.35,vec3(.2,1.,.82),vM)*pow(max(0.,1.-r),2.)*vA,1.); }' })); z.frustumCulled = false; z.renderOrder = 4; G.add(z); G.userData.u = U; return G;
}
