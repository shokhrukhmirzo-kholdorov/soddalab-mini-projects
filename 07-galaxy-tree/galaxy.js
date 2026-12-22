// Disk of the galaxy, clouds of gas and dust, golden beads and the S-shaped ribbon. Branches and stardust are in stardust.js
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { U, MORPH } from './morph.js';
import { buildDust } from './stardust.js';

const glowing = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const section = (n, k) => new THREE.BufferAttribute(new Float32Array(n * k), k);
const collect = (geo, mat, kind, order) => { const o = new THREE[kind](geo, mat); o.frustumCulled = false; o.renderOrder = order; return o; };

// lanes of gas and dust on the disk; on the tree they become the dark green mist inside, with soft edges
function mist({ Q }) {
  const nu = Q.lite ? 96 : 180, nv = Q.lite ? 48 : 90, P = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(i / nu, Math.pow(j / nv, 1.15) * 1.06 + .002, 0);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: MORPH + `varying vec2 q; varying float m,face; varying vec3 vP;
    void main(){ q=position.xy; m=gM(q.y); vec3 l=morph(q.y,q.x*6.28318,-1.*m,0.); l.xz*=1.-.2*m; vP=l; vec4 p=modelViewMatrix*vec4(l,1.); vec3 n=normalize(mat3(modelViewMatrix)*vec3(l.x+1e-4,0.,l.z)); face=abs(dot(n,normalize(p.xyz))); gl_Position=projectionMatrix*p; }`,
    fragmentShader: /* glsl */`varying vec2 q; varying float m,face; varying vec3 vP; uniform sampler2D uN; uniform float uF,uH,uZ;
    void main(){ float u=q.x, v=q.y;
      vec4 a=texture2D(uN,vec2(u*2.,v*.8+uF)), b=texture2D(uN,vec2(u*9.+a.r*.35,v*1.7-uF*2.+a.g*.2)), t=texture2D(uN,vec2(u*36.+b.b*.5,v*1.3-uF*2.));
      float fa=2.*u*6.28318+(a.b-.5)*2.2, arm=.5+.5*cos(fa), ing=pow(arm,2.6), ip=pow(max(t.a,0.),4.);
      // disk: thin fibres with black gaps
      float d=(ing*(.10+1.*b.r*b.r)+ip*(.12+1.1*ing))*smoothstep(1.05,.45,v)*(.35+1.1*exp(-v*3.));
      vec3 c=mix(vec3(1.,.52,.18),vec3(.015,.42,.36),smoothstep(.08,.33,v+(a.g-.5)*.22)); vec4 pt=texture2D(uN,vec2(cos(u*6.28318),sin(u*6.28318))*v*.42+.31);
      vec3 spot=mix(vec3(.01,.4,.2),vec3(.01,.36,.44),smoothstep(.35,.6,pt.r)); spot=mix(spot,vec3(.2,.13,.62),smoothstep(.5,.68,pt.g)); c=mix(c,spot,smoothstep(.12,.36,v)); d*=.25+2.2*pt.b*pt.b; d*=mix(1.,.6+ip*1.6,uH);
      vec3 yD=c*d*.45+(vec3(1.,.62,.24)*exp(-v*v*130.)*1.05+vec3(1.,.42,.12)*exp(-v*9.)*.3)*(1.-uH);
      float aD=clamp(smoothstep(.3,.8,.5+.5*cos(fa+1.2))*smoothstep(.3,.65,b.g)*.8*smoothstep(1.,.6,v)*smoothstep(.04,.18,v)+d*.3,0.,.85);
      // inside of the tree: soft mist that hangs in space
      vec4 n=texture2D(uN,vec2(vP.x*.10+uF,vP.y*.085)), n2=texture2D(uN,vec2(vP.x*.27-uF,vP.y*.21)+n.xy*.25);
      float ch=smoothstep(0.,.75,face)*smoothstep(.02,.2,v)*smoothstep(1.04,.75,v), cloud=pow(n.r*.55+n2.g*.55,2.);
      vec3 yA=(mix(vec3(.0005,.005,.003),mix(vec3(.004,.17,.075),vec3(.004,.12,.13),n.b),cloud*cloud*2.)+vec3(.006,.14,.09)*pow(max(n2.a,0.),6.)*n.g*n.g)*ch*ch*.8; float aA=ch*(.25+.35*(1.-cloud));
      float te=mix(1.,smoothstep(.02,.24,v),smoothstep(0.,.35,uH)); yD*=te; aD*=te; float mo=m*(1.-m)*4.; vec3 y=mix(yD*(1.-mo*.6),yA,smoothstep(0.,.8,m));
      gl_FragColor=vec4(max(y,vec3(0.)),clamp(mix(aD,aA,m),0.,.9)); }` });
  return collect(g, m, 'Mesh', 1);
}

// sparse threads of gas on the disk: gone on the tree
function threads({ Q }) {
  const n = Q.lite ? 70 : 150, k = Q.lite ? 56 : 90, r = mulberry32(63), g3 = () => (r() + r() + r() - 1.5) / 1.5, N = n * (k + 1), gA = section(N, 4), gB = section(N, 2), I = [];
  for (let i = 0; i < n; i++) {
    const a0 = (r() < .5 ? 0 : Math.PI) + g3() * 1.1, b = .06 + r() * .5, L = .15 + r() * .45, bright = .1 + .6 * r() ** 3, f1 = r() * 6, f2 = r() * 6, dr = g3() * .9;
    for (let j = 0; j <= k; j++) { const u = j / k, v = Math.min(1.05, b + L * u), o = i * (k + 1) + j; gA.array.set([v, a0 + .12 * Math.sin(v * 13 + f1) + .05 * Math.sin(v * 41 + f2), dr + .5 * Math.sin(v * 17 + f2), .5 * Math.sin(v * 23 + f1)], o * 4); gB.array.set([bright * Math.sin(Math.PI * u), f1 / 6], o * 2); if (j < k) I.push(o, o + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', section(N, 3)); g.setAttribute('aA', gA); g.setAttribute('aB', gB); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U }, ...glowing,
    vertexShader: MORPH + `attribute vec4 aA; attribute vec2 aB; varying vec3 c; void main(){ float v=aA.x; vec3 p=morph(v,aA.y,aA.z,aA.w); p*=1.+uZ*(aB.y-.3)*.5;
      vec3 d=mix(vec3(1.,.55,.2),aB.y>.6?vec3(.22,.2,.8):vec3(.02,.6,.42),smoothstep(.08,.3,v)); c=d*aB.x*.2*smoothstep(.75,.4,v)*(1.-uH)*(1.-smoothstep(0.,.5,gM(v)))*smoothstep(.02,.16,v+uH); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(max(c,vec3(0.)),1.); }' });
  return collect(g, m, 'LineSegments', 3);
}

// two unbroken golden garlands: they wind down from the star, and turn into outer orbits on the disk
function beads({ Q }) {
  const n = Q.lite ? 6000 : 15000, r = mulberry32(9), g3 = () => (r() + r() + r() - 1.5) / 1.5, gA = section(n * 2, 4);
  for (let i = 0; i < n * 2; i++) { const grain = i % 40 < 2, wide = grain ? .06 : r() < .22 ? 1.2 : .16, s = Math.pow((((i / 2) | 0) + (grain ? 0 : r())) / n, .7); gA.array.set([i % 2 + .9995 * s, g3() * wide, g3() * wide, grain ? .99 : r() * .97], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', section(n * 2, 3)); g.setAttribute('aA', gA);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uJ: { value: Q.lite ? 1.15 : .62 } }, ...glowing,
    vertexShader: MORPH + /* glsl */`uniform float uJ; attribute vec4 aA; varying vec3 c; varying float y;
    vec3 path(float k,float s){ float th=k*3.14159-s*10.6+6.28318*uF+.6, r=cone(s)*1.07+.1+.2*sin(3.1416*s); vec3 b=vec3(r*cos(th),2.98-6.5*s,r*sin(th));
      float R=uK*(.84+.24*k)*(1.+uZ*.4), t2=k*2.6+s*6.1-6.28318*uF; vec3 a=vec3(R*cos(t2),.16*sin(t2+k*2.),R*sin(t2)); return mix(a,b,smoothstep(.15,.95,uM)); }
    void main(){ float k=floor(aA.x), s=fract(aA.x), w=aA.w; vec3 p=path(k,s)+vec3(aA.y,aA.z,aA.y*aA.z*2.)*(.05+.07*s*uM); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q;
      vec3 nn=normalize(mat3(modelViewMatrix)*vec3(p.x+1e-4,0.,p.z)); float old=mix(1.,smoothstep(-.3,.2,dot(nn,normalize(-q.xyz))),uM);
      float blink=.5+.5*sin(6.28318*(uF*floor(4.+fract(s*917.)*8.)+s*371.)); y=step(.98,w);
      c=mix(vec3(1.,.5,.1),vec3(1.,.72,.28),w)*uJ*(.5+.9*w*w*w+y*(1.2+2.2*blink))*(.1+.9*old)*smoothstep(0.,.04,s)*mix(smoothstep(1.,.5,s)*.4,1.,uM)*(1.-uH*.85)*mix(.04,1.,veil(q))*mix(.12,1.,veilK(q));
      float z=(.009+.007*w*w+.05*y)*uPx/-q.z, kk=min(1.,z/1.4); c*=kk*kk; gl_PointSize=max(z,1.4); }`,
    fragmentShader: 'varying vec3 c; varying float y; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; float a=1.-r; a*=a; if(y>.5) a=pow(a,4.)*1.6+a*.14; gl_FragColor=vec4(c*a*1.5,1.); }' });
  return collect(g, m, 'Points', 5);
}

// ribbon: rises from the core to the star in a smooth S, and fades as the tree forms
function ribbon({ Q }) {
  const nv = 140, nw = 6, P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nw; i++) P.push(j / nv, i / nw * 2 - 1, 0);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nw; i++) { const a = j * (nw + 1) + i, b = a + nw + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const u = { ...U, uStar: { value: new THREE.Vector3() }, uKo: { value: 1 } };
  const PATH = `uniform vec3 uStar; uniform float uKo; vec3 path(float s){ float w=6.28318*uF; return uStar*s+vec3((.5+.05*sin(w))*sin(6.0*s)*(1.-.35*s),0.,.18*sin(3.1416*s+.4*sin(w))); } float en(float s){ return .035+.17*pow(max(0.,1.-s),1.4)+.05*sin(3.1416*s); }`;
  const mesh = collect(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, ...glowing,
    vertexShader: MORPH + PATH + `varying vec2 q; void main(){ float s=position.x; q=position.xy; vec4 a=modelViewMatrix*vec4(path(s),1.), b=modelViewMatrix*vec4(path(s+.01),1.); vec2 T=normalize(b.xy-a.xy+vec2(0.,1e-5)); a.xy+=vec2(-T.y,T.x)*q.y*en(s); gl_Position=projectionMatrix*a; }`,
    fragmentShader: `varying vec2 q; uniform sampler2D uN; uniform float uF,uKo; void main(){ float s=q.x; vec4 a=texture2D(uN,vec2(s*.8-uF*3.,.3)), b=texture2D(uN,vec2(s*.9-uF*4.,q.y*.55+a.r*.5));
      float d=pow(max(b.a,0.),5.)*1.5+.09*a.g; d*=pow(max(0.,1.-q.y*q.y),1.5)*smoothstep(0.,.08,s)*smoothstep(1.,.86,s); gl_FragColor=vec4(mix(vec3(.04,.72,.6),vec3(1.,.78,.4),smoothstep(.72,1.,s)+smoothstep(.22,.0,s)*.8)*d*uKo,1.); }` }), 'Mesh', 5);
  const N = Q.lite ? 3000 : 9000, r = mulberry32(31), gA = section(N, 4); for (let i = 0; i < N; i++) gA.array.set([r(), (r() + r() + r() - 1.5) * .9, (r() + r() + r() - 1.5) * .9, r()], i * 4);
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', section(N, 3)); g2.setAttribute('aA', gA);
  const pt = collect(g2, new THREE.ShaderMaterial({ uniforms: { ...u, uJ: { value: Q.lite ? 1.5 : .9 } }, ...glowing,
    vertexShader: MORPH + PATH + `uniform float uJ; attribute vec4 aA; varying vec3 c; void main(){ float w=aA.w, s=fract(aA.x+uF*floor(1.+w*3.)); vec3 p=path(s)+vec3(aA.y,aA.z*.5,aA.z)*en(s)*1.25; vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float tw=.5+.5*sin(uF*6.28318*floor(6.+w*9.)+aA.x*50.);
      c=mix(vec3(.05,.85,.68),vec3(1.,.74,.34),step(.78,w))*uJ*(.1+.6*w*w+2.*pow(w,24.)*tw)*.75*uKo*smoothstep(0.,.06,s)*smoothstep(1.,.93,s); float z=(.007+.008*w*w+.022*pow(w,24.))*uPx/-q.z, k=min(1.,z/1.35); c*=k*k; gl_PointSize=max(1.35,z); }`,
    fragmentShader: 'varying vec3 c; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=1.-dot(p,p); if(r<0.) discard; gl_FragColor=vec4(c*r*r*1.5,1.); }' }), 'Points', 5);
  return { mesh, pt, u };
}

export function buildGalaxy(ctx) {
  const g = new THREE.Group(), L = ribbon(ctx); g.add(mist(ctx), threads(ctx), buildDust(ctx), beads(ctx), L.mesh, L.pt); return { g, ribbon: L };
}
