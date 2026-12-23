// Universe: the nebula backdrop (drawn once), stars and gold dust, a galaxy, the sun, planets
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { SH, shU } from './noise.js';
import { decoration, stoneMat, stoneU, ONE, WHOLE } from './materials.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

// ---------- backdrop: drawn once into a texture ----------
export function buildBackground(renderer, Q) {
  const EN = 76, TALL = 50, w = Q.low ? 1536 : 3072, rt = new THREE.WebGLRenderTarget(w, Math.round(w * TALL / EN), { type: THREE.HalfFloatType, depthBuffer: false });
  const sh = new THREE.ShaderMaterial({ uniforms: shU, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', depthTest: false, fragmentShader: `varying vec2 vUv;${SH}
    float f6(vec3 p){ return fb3(p)+.034*n3(p*17.+3.)+.018*n3(p*34.7+9.)+.01*n3(p*70.+5.); }
    void main(){ vec2 q=(vUv-.5)*vec2(${(EN / TALL).toFixed(4)},1.)*2.; vec3 p=vec3(q*2.2,1.7);
      vec3 w=vec3(f6(p*1.2),f6(p*1.2+11.),f6(p*1.2+23.)); float a=f6(p*1.6+w*1.9), b=f6(p*3.1+w*2.4+5.);
      vec3 c=vec3(.0009,.0018,.0052)+vec3(.0016,.0062,.0190)*smoothstep(.34,.72,a);
      float ya=smoothstep(.47,.66,f6(p*.62+w*.9+40.))*smoothstep(.36,.66,b); c+=vec3(.0035,.040,.030)*ya*1.5;
      // milky way: from lower left to upper right
      float d=(q.y-.62*q.x+.10+.16*sin(q.x*1.7))*.85+(w.x-.5)*.42, t=exp(-d*d*20.), t2=exp(-d*d*95.);
      float dust=pow(smoothstep(.40,.72,b),1.9), black=smoothstep(.46,.66,f6(p*2.3+w*2.+70.));
      c+=(vec3(.150,.058,.018)*t*dust*.6+vec3(.80,.40,.15)*t2*pow(dust,1.5)*.7)*(1.-.8*black); c+=vec3(.0040,.0060,.020)*t*a;
      for(int k=0;k<3;k++){ float s=(k==0?150.:k==1?260.:420.); vec2 g=q*s; vec2 id=floor(g); float h=h12(id+float(k)*37.); vec2 o=vec2(h12(id+5.),h12(id+9.))*.6+.2; float n=length(fract(g)-o);
        float many=.9965-.030*t-.02*t2; float y=step(many,h)*exp(-n*n*22.); c+=y*mix(vec3(.55,.70,1.),vec3(1.,.72,.42),clamp(t*1.6+h12(id+2.)*.5,0.,1.))*(.35+1.2*h12(id+3.)); }
      gl_FragColor=vec4(c,1.); }` });
  const s = new THREE.Scene(), k = new THREE.Camera(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sh)); const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(s, k); renderer.setRenderTarget(old); sh.dispose();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(EN, TALL), new THREE.MeshBasicMaterial({ map: rt.texture, depthWrite: false, fog: false })); m.position.z = -34; m.renderOrder = -10; return m;
}

// ---------- points: stars and gold dust ----------
function points(n, place, spin = 0) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), A = new Float32Array(n * 2), r = mulberry32(n), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const o = place(r, i, c); P.set(o.p, i * 3); C.set(c.toArray(), i * 3); A.set([o.r, r()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 2));
  const u = { uPx: { value: 800 }, uT: { value: 0 }, uK: { value: 1 }, uX: { value: 0 }, uAy: { value: spin } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 color; attribute vec2 a; varying vec3 vC; uniform float uPx,uT,uK,uX,uAy;
    void main(){ vec3 p=position; float hand=.65+.35*sin(uT*(1.+a.y*2.)*2.+a.y*40.); p.xy*=1.+uX*2.2; p.z+=uX*(a.y-.5)*1.6; float al=uT*uAy; p.xz=mat2(cos(al),-sin(al),sin(al),cos(al))*p.xz; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float s=a.x*uPx/-v.z; gl_PointSize=clamp(s,1.3,40.); vC=color*hand*uK*min(1.,s*s/1.7); }`,
  fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=exp(-d*d*4.5)*(1.-smoothstep(.8,1.,d)); gl_FragColor=vec4(vC*k,1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.u = u; return o;
}
export const buildStar = (n) => points(n, (r, i, c) => { const z = -30 + r() * 20, k = 44 - z * .2; c.setHSL(r() < .6 ? .6 : .08, .7, .72).multiplyScalar(.5 + 2.4 * r() ** 5); return { p: [(r() - .5) * k, (r() - .5) * k * .72, z], r: .012 + .036 * r() ** 7 }; });
// a ring of gold dust around the watch
export const buildDust = (n) => points(n, (r, i, c) => {
  const a = r() * Math.PI * 2, g = () => (r() + r() + r() - 1.5) / 1.5, q = 3.05 + .45 * Math.sin(a * 2 + .6) + g() * (.16 + .2 * r()); c.setHSL(.075 + r() * .035, .9, .56).multiplyScalar(.35 + 2.6 * r() ** 4);
  return { p: [Math.cos(a) * q, .55 * Math.sin(a * 1. + .5) + g() * .16, Math.sin(a) * q], r: .006 + .019 * r() ** 5 };
}, .09);

// ---------- galaxy: inside the case, radius 1 ----------
export function buildGalaxy(n) {
  const G = new THREE.Group(), pt = points(n, (r, i, c) => {
    const y = r() < .22, R = y ? .03 + .16 * r() ** 1.5 : .08 + .9 * r() ** .75, manual = Math.floor(r() * 4), scatter = (r() + r() + r() - 1.5) * (.42 + .25 * R), a = manual * Math.PI / 2 + Math.log(R / .06) * 1.55 + scatter;
    if (R < .26) c.setRGB(1, .72, .38); else if (r() < .5) c.setRGB(.42, .46, 1); else c.setRGB(1, .60, .30); c.multiplyScalar((.30 + 1.9 * r() ** 4) * (1.15 - .6 * R));
    return { p: [Math.cos(a) * R, Math.sin(a) * R, (r() - .5) * .07 * (1.2 - R)], r: .0058 + .013 * r() ** 5 };
  });
  const u = { uK: { value: 1 }, uX: { value: 0 }, ...shU }, fog = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform float uK,uX;${SH}
    void main(){ vec2 p=(vUv-.5)*2.; float r=length(p), a=atan(p.y,p.x); float s=cos((a-log(max(r,.02)/.06)*1.55)*4.); vec2 q=mat2(cos(r*4.),-sin(r*4.),sin(r*4.),cos(r*4.))*p; float f=fb3(vec3(q*5.,2.)), dust=smoothstep(.30,.72,f);
      float manual=smoothstep(-.25,1.,s)*smoothstep(1.,.35,r)*smoothstep(.03,.2,r); vec3 c=mix(vec3(.95,.42,.15),vec3(.16,.15,.50),smoothstep(.18,.62,r+f*.2-.1))*manual*dust*.62;
      c+=vec3(1.,.55,.22)*exp(-r*r*70.)*2.6+vec3(1.,.42,.14)*exp(-r*7.5)*.42; gl_FragColor=vec4(c*uK*smoothstep(1.,.82,r),1.); }` }));
  fog.renderOrder = 1; pt.renderOrder = 2; G.add(fog, pt);
  return { group: G, put(power, spread, angle, px, t) { G.visible = power > .003; pt.u.uK.value = power; pt.u.uX.value = spread; pt.u.uPx.value = px; pt.u.uT.value = t; u.uK.value = power * (1 - spread); G.rotation.z = -angle; } };
}

// ---------- sun ----------
export function buildSun(r) {
  const G = new THREE.Group(), u = { uT: { value: 0 }, uK: { value: 1 }, ...shU }, ball = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vP,vN,vV; void main(){ vP=normalize(position); vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=-normalize(m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vP,vN,vV; uniform float uT,uK;${SH} void main(){ vec3 p=vP*4.+vec3(0.,uT*.12,0.); vec3 w=vec3(fb3(p),fb3(p+5.),fb3(p+9.)); float a=fb3(p*1.3+w*2.2), b=fb3(p*3.4+w*1.6); float m=max(dot(vN,vV),0.), t=smoothstep(.25,.75,a*.6+b*.45);
      vec3 c=mix(vec3(.95,.16,.015),vec3(1.7,.72,.12),t); c=mix(c,vec3(3.4,2.3,1.0),smoothstep(.62,.9,t)); c*=.55+.65*m; c+=vec3(1.6,.55,.1)*pow(1.-m,3.); gl_FragColor=vec4(c*uK,1.); }` }));
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(r * 9, r * 9), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform float uT,uK;${SH}
    void main(){ vec2 p=(vUv-.5)*9.; float r=length(p), a=atan(p.y,p.x); float n=.75+.7*fb3(vec3(cos(a)*3.,sin(a)*3.,uT*.15)); float k=exp(-max(r-.95,0.)*1.7)*n*.36+exp(-max(r-1.,0.)*5.)*.42; gl_FragColor=vec4(vec3(1.,.46,.12)*k*uK*smoothstep(4.4,2.4,r),1.); }` }));
  G.add(ball, crown); crown.renderOrder = 3; return { group: G, crown, u };
}

// ---------- planets ----------
const CODE = {   // all in one shader, uTur chooses
  ash: `float a=fb3(vP*k*2.6), b=crack(vP*k*2.2); diffuseColor.rgb=mix(vec3(.16,.16,.17),vec3(.52,.50,.47),a); diffuseColor.rgb*=.6+.5*smoothstep(0.,.35,b); slH=smoothstep(0.,.3,b)*.05/k;`,
  moon: `float a=fb3(vP*k*1.5+3.), c1=0.; for(int i=0;i<3;i++){ float s=2.4+float(i)*2.6; vec3 g=vP*k*s+float(i)*5.; vec3 id=floor(g); vec3 o=vec3(h13(id),h13(id+7.),h13(id+13.))*.5+.25; float d=length(fract(g)-o)*3.2; c1+=(smoothstep(.55,.9,d)*smoothstep(1.25,.9,d)*.9-smoothstep(.8,.3,d)*.5)/(1.+float(i)); }
    diffuseColor.rgb=mix(vec3(.15,.145,.14),vec3(.50,.47,.42),smoothstep(.32,.58,a)); diffuseColor.rgb*=1.+c1*.5; slH=c1*.05/k; gRay=diffuseColor.rgb*uRay;`,
  sand: `float a=fb3(vP*k*vec3(2.,5.,2.)); diffuseColor.rgb=mix(vec3(.42,.22,.09),vec3(.85,.62,.36),a); slH=a*.02/k;`,
  mars: `float a=fb3(vP*k*2.1+4.), b=fb3(vP*k*6.); diffuseColor.rgb=mix(vec3(.22,.045,.018),vec3(.72,.22,.085),smoothstep(.25,.7,a*.7+b*.3)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.8,.7),smoothstep(.93,.98,abs(vP.z*k))); slH=b*.03/k;`,
  ground: `float a=fb3(vP*k*1.7+2.), q=smoothstep(.50,.56,a), b=smoothstep(.50,.68,fb3(vP*k*vec3(3.,3.,5.)+20.)); vec3 yr=mix(vec3(.04,.16,.05),vec3(.32,.22,.10),smoothstep(.55,.7,a)); diffuseColor.rgb=mix(vec3(.006,.035,.17),yr,q); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9),b*.85); slR=mix(.45,1.3,max(q,b)); slH=b*.02/k;
    gRay=vec3(.10,.28,.75)*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.)*.5;`,
  gas: `float w=fb3(vP*k*vec3(2.5,2.5,2.)+7.), y=vP.z*k+(w-.5)*.13; float t=fb3(vec3(y*7.,2.,1.))*.7+.3*fb3(vec3(atan(vP.y,vP.x)*2.,y*18.,3.)); vec3 c=mix(vec3(.30,.10,.035),vec3(.90,.72,.50),smoothstep(.28,.64,t)); c=mix(c,vec3(.62,.22,.07),smoothstep(.10,.03,abs(y-.18))*.8); float dog=length((vec2(atan(vP.y,vP.x)-.6,y+.36))*vec2(1.,1.9)); c=mix(vec3(.62,.10,.03),c,smoothstep(.10,.24,dog)); diffuseColor.rgb=c;`,
  ringed: `float w=fb3(vP*k*2.+3.), y=vP.z*k+(w-.5)*.05; float t=fb3(vec3(y*6.,5.,1.)); diffuseColor.rgb=mix(vec3(.44,.27,.11),vec3(.93,.76,.48),smoothstep(.25,.65,t));`,
  ice: `float y=vP.z*k; float t=fb3(vec3(y*3.,1.,2.)+fb3(vP*k*2.)*.3); diffuseColor.rgb=mix(vec3(.16,.34,.46),vec3(.66,.82,.88),smoothstep(.2,.7,t));`,
};
export const moonGlow = { value: .12 };
const KIND = Object.keys(CODE), RING = KIND.length;
const PLANET = `float k=uKr;
  ${KIND.map((n, i) => `${i ? 'else ' : ''}if(uKind<${i}.5){ ${CODE[n]} }`).join('\n  ')}
  else { float t=fb3(vec3(length(vP.xy)*k*(uKind>${RING}.5?9.:14.),1.,1.)); diffuseColor.rgb=mix(vec3(.38,.24,.12),vec3(.95,.78,.54),t); diffuseColor.a=smoothstep(.22,.5,t)*.95; }`;
const sayMat = (kind, r, props) => decoration(new THREE.MeshStandardMaterial({ roughness: .8, ...props }), 'planet', PLANET,
  { uniforms: { uKind: { value: kind }, uKr: { value: 1 / r }, uRay: moonGlow }, head: 'uniform float uKind,uKr,uRay;' });

export function buildPlanet(kind, r, Q) {
  const g = new THREE.SphereGeometry(r, Math.round(48 * (r > .15 ? 1 : .66)), Math.round(32 * (r > .15 ? 1 : .66)));
  if (kind === 'emerald') { const u = stoneU(); u.uAir.value = .8; const o = new THREE.Mesh(g, stoneMat(u)); o.u = u; o.castShadow = true; return o; }
  const o = new THREE.Mesh(g, sayMat(KIND.indexOf(kind), r, WHOLE)); o.castShadow = true;
  if (kind === 'ringed' || kind === 'ice') {
    const b = kind === 'ice', x = new THREE.Mesh(new THREE.RingGeometry(r * 1.32, r * (b ? 1.7 : 2.15), 96, 6), sayMat(RING + (b ? 1 : 0), r, { ...ONE, transparent: true, shadowSide: THREE.DoubleSide }));
    x.castShadow = true; x.rotation.set(.42, .22, 0); o.add(x);
  }
  return o;
}
