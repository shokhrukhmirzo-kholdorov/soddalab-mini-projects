// Space backdrop: the emerald nebula and the texture of Saturn are drawn once; Saturn and its rings are ray traced in the sky shader
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { NOISE, uNz } from './noise.js';
import { U, PORTAL } from './materials.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const SIDE = `vec3 side(vec2 u){ float a=(u.x-.5)*6.2831853, b=(u.y-.5)*3.1415927; return vec3(cos(b)*sin(a),sin(b),-cos(b)*cos(a)); }`;

// Saturn's rings: real radii (planet radius = 1). RGB color, A density
export const RING = { inside: 1.11, drop: 2.36 };
function ringTex() {
  const N = 2048, d = new Uint8Array(N * 4), sh = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }, wipe = (x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return sh(i) * (1 - k) + sh(i + 1) * k; };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < N; i++) {
    const r = RING.inside + (RING.drop - RING.inside) * i / (N - 1), g = .55 * wipe(r * 46) + .3 * wipe(r * 140) + .15 * wipe(r * 420); let a = 0, c = [0, 0, 0];
    const D = ss(1.11, 1.2, r) * (1 - ss(1.235, 1.24, r)), C = ss(1.238, 1.25, r) * (1 - ss(1.52, 1.527, r)), Bh = ss(1.522, 1.535, r) * (1 - ss(1.945, 1.952, r)), K = ss(1.95, 1.955, r) * (1 - ss(2.02, 2.028, r)), A = ss(2.022, 2.03, r) * (1 - ss(2.264, 2.27, r)), F = Math.exp(-(((r - 2.33) / .0035) ** 2));
    a = D * .05 + C * (.10 + .26 * g * ss(1.24, 1.52, r)) + Bh * (.74 + .26 * Math.min(1, g * 1.5)) + K * (.05 + .06 * g) + A * (.52 + .26 * g) + F * .32;
    a *= 1 - .92 * Math.exp(-(((r - 2.214) / .0042) ** 2));                          // Encke gap
    a *= 1 - .8 * Math.exp(-(((r - 2.2645) / .0016) ** 2));                          // Keeler gap
    const tags = Bh * (.34 + .78 * g) + A * (.26 + .62 * g) + C * (.30 + .3 * g) + K * .3 + D * .2 + F * .6;
    c = [1.0, .69 - .02 * A, .36 + .08 * A - .05 * C].map((x) => x * tags); d.set([...c.map((x) => Math.min(255, x * 255)), Math.min(255, a * 255)], i * 4);
  }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

function draw(renderer, w, h, code) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const m = new THREE.ShaderMaterial({ uniforms: { uNz }, vertexShader: VS, fragmentShader: `varying vec2 vUv;\n${NOISE}\n${SIDE}\nfloat fb6(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.07+vec3(7.1,3.3,5.7); a*=.5; } return s; }\n${code}`, depthTest: false, depthWrite: false, toneMapped: false }), q = new FullScreenQuad(m);
  const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(old); m.dispose(); q.dispose(); return rt.texture;
}
const NEBULA = `void main(){ vec3 d=side(vUv); float dog=exp(-3.2*dot(d-normalize(vec3(-.42,.36,-.85)),d-normalize(vec3(-.42,.36,-.85)))*2.); vec3 w=vec3(fb6(d*2.1+3.),fb6(d*2.1+17.),fb6(d*2.1+31.))-.5;
  float a=fb6(d*2.5+w*2.4), b=fb6(d*6.+w*4.+9.), c=fb6(d*15.+w*6.+a*3.), black=fb6(d*3.4-w*2.+50.);
  float coarse=min(1.,smoothstep(.40,.72,fb6(d*1.25+w*.6+70.))+dog*.75), t=smoothstep(.40,.80,a*.62+b*.44)*coarse; float thread=1.-abs(2.*b-1.); thread=pow(clamp(thread,0.,1.),5.);
  vec3 r=vec3(.0012,.0075,.0068)+vec3(.003,.05,.036)*smoothstep(.3,.75,a)*(.25+.75*coarse);
  r+=vec3(.012,.24,.135)*t*(.35+1.1*c)*1.25; r+=vec3(.10,.62,.36)*t*t*thread*c*1.5; r+=vec3(.5,.8,.52)*pow(t*c*1.35,4.)*1.7;
  r*=1.-(.72-.4*dog)*smoothstep(.48,.72,black); r*=1.+1.1*dog; r*=.42+.9*smoothstep(.42,.62,c); gl_FragColor=vec4(r*.62,1.); }`;
const SATURN = `void main(){ vec3 d=side(vUv); float y=d.y; vec3 q=vec3(d.x,d.y*3.4,d.z);
  float w1=fb6(q*2.6+vec3(1.,4.,2.))-.5, w2=fb6(vec3(d.x*3.,d.y*8.,d.z*3.)+w1*2.6+11.)-.5; float power=.35+.65*(1.-smoothstep(.0,.75,abs(y+.05)));
  float yy=y+(w1*.050+w2*.050)*power; float o=.5+.5*sin(yy*34.+sin(yy*11.)*2.2), m=.5+.5*sin(yy*88.+1.7+w2*3.), n=fb6(vec3(d.x*5.+w2*3.6,yy*24.,d.z*5.+w1*3.2));
  float turn=fb6(vec3(d.x*6.+w2*5.,yy*16.+w1*4.,d.z*6.+w2*4.)); float silkThread=pow(1.-abs(2.*turn-1.),4.);
  vec3 r=mix(vec3(.60,.31,.10),vec3(1.0,.74,.38),o*.62+n*.42); r=mix(r,vec3(1.,.86,.58),m*.24+smoothstep(.55,.8,n)*.35); r*=.74+.55*n;
  r=mix(r,vec3(1.,.80,.46),silkThread*.55*power); r=mix(r,vec3(.40,.17,.05),smoothstep(.50,.74,turn)*.72*power); r=mix(r,vec3(.62,.50,.26),smoothstep(.72,1.,abs(y))*.6); r*=mix(.74,1.14,smoothstep(.34,.64,turn)); gl_FragColor=vec4(r*r*.98+r*.03,1.); }`;

// sky color for a direction: nebula + stars + Saturn + haze at the horizon. The water and the glass fragments reflect it too.
export const SKY = /* glsl */`
uniform sampler2D uSky,uSaturnT,uRing; uniform vec4 uS; uniform vec3 uN,uL; uniform float uPx,uStarN;
vec2 osUv(vec3 d){ return vec2(atan(d.x,-d.z)/6.2831853+.5, asin(clamp(d.y,-1.,1.))/3.1415927+.5); }
vec4 ringR(float r){ float k=(r-${RING.inside})/${(RING.drop - RING.inside).toFixed(4)}; if(k<0.||k>1.) return vec4(0.); return textureLod(uRing,vec2(k,.5),max(0.,log2(uPx*length(uS.xyz)/uS.w*${(2048 / (RING.drop - RING.inside) * 1.6).toFixed(1)}))); }
vec4 saturn(vec3 d){                                        // premultiplied color and coverage
  float R=uS.w; vec3 C=uS.xyz/R; const float YA=.085; vec3 dq=d+uN*dot(d,uN)*YA, Cq=C+uN*dot(C,uN)*YA; float A=dot(dq,dq), b=dot(dq,Cq)/A; vec3 approach=dq*b-Cq; float m=length(approach), px=uPx*length(C)*1.2;
  vec3 col=vec3(0.); float al=0., ts=1e9;
  if(b>0.&&m<1.+px){ float h=sqrt(max(0.,1.-m*m)/A); ts=b-h; vec3 n=normalize(dq*ts-Cq), nh=normalize(n+uN*dot(n,uN)*YA); vec3 e1=normalize(cross(vec3(0.,0.,1.),uN)), e2=cross(uN,e1); vec3 l=vec3(dot(n,e1),dot(n,uN),dot(n,e2));
    vec3 tx=textureLod(uSaturnT,osUv(l),0.).rgb; float nl=dot(nh,uL), lamp=smoothstep(-.10,.95,nl)*1.16; 
    vec3 p=n; float tr=-dot(p,uN)/dot(uL,uN); float shade=0.; if(tr>0.){ float r=length(p+uL*tr); shade=ringR(r).a; } lamp*=1.-.80*shade;
    float mu=max(0.,-dot(nh,normalize(d))); col=tx*lamp*(.42+.68*pow(mu,.55))*1.42+vec3(.9,.5,.18)*pow(1.-mu,4.)*max(0.,nl+.15)*.55; al=1.-smoothstep(1.-px,1.+px*.3,m); col*=al; }
  float dn=dot(d,uN), tr=dot(C,uN)/dn; if(tr>0.){ vec3 p=d*tr-C; float r=length(p); vec4 h=ringR(r); if(h.a>0.){
      float sb=dot(p,uL); vec3 pp=p-uL*sb; float so=sb<0.?1.-smoothstep(.93,1.0,length(pp)):0.; float speck=.93+.07*sin(r*900.);
      vec3 hc=h.rgb*.86*speck*(1.-.93*so)*mix(.75,1.12,smoothstep(-2.,2.,-p.x)); hc=min(hc,vec3(2.));
      if(tr<ts){ col=mix(col,hc,h.a); al=al+(1.-al)*h.a; } else { float k=h.a*(1.-al); col+=hc*k; al+=k; } } }
  return vec4(col,al); }
float starQ(vec3 d,float N,float dense,float measure){ vec3 p=d*N,i=floor(p),f=fract(p); float h=h13(i+3.7); if(h>dense) return 0.; vec3 o=.25+.5*vec3(h13(i+11.),h13(i+23.),h13(i+37.)); vec3 s=normalize(i+o); float a=acos(clamp(dot(s,d),-1.,1.)); float k=pow(h/dense,6.)*3.+.35, q=max(uPx*.8,measure*k*.4); return k*exp(-a*a/(q*q))*min(1.,measure*measure*k*k*.3/(uPx*uPx)+.22); }
vec3 skyTint(vec3 d,float haze){
  vec3 c=textureLod(uSky,osUv(d),0.).rgb; float y=(starQ(d,46.,.13,.0011)+starQ(d.zxy,95.,.16,.0007)*.8+starQ(d.yzx,17.,.10,.0019)*1.8)*uStarN;
  c+=y*mix(vec3(.75,.88,1.),vec3(1.,.82,.6),fract(d.x*37.+d.y*51.)); vec4 s=saturn(d); c=c*(1.-s.a)+s.rgb;
  float h=exp(-max(d.y+.01,0.)*13.); c=mix(c,mistColor(d),haze*clamp(h*.94,0.,1.)); c+=vec3(.022,.026,.012)*haze*exp(-max(d.y,0.)*3.); return c; }`;

export function buildSky(renderer, Q) {
  const w = Q.low ? 2048 : 4096;
  U.uSky.value = draw(renderer, w, w / 2, NEBULA); U.uSaturnT.value = draw(renderer, 2048, 1024, SATURN); U.uRing.value = ringTex();
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD;\n${NOISE}\n${PORTAL}\n${SKY}\nvoid main(){ vec3 d=normalize(vD); float a=uHaze>0.&&inPortal(cameraPosition+d*900.)?uHaze:0.; gl_FragColor=vec4(skyTint(d,a),1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; o.castShadow = o.receiveShadow = false; return o;
}
