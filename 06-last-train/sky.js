// Sky, full moon, distant peaks and a sea of clouds, each with its own shader.
import * as THREE from 'three';
import { NOISE, ease } from './utils.js';
import { hills } from './nature.js';
import { cx } from './kit.js';

export const MOON = new THREE.Vector3(-.005, .186, -1).normalize();
const V = 'varying vec3 vW; varying vec3 vN;', U = { uPhase: { value: 0 }, uMoon: { value: MOON }, uDawn: { value: 0 } };
const vert = `${V} void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const COLORS = `vec3 skyColor(vec3 d){ float h=clamp(d.y,-.15,1.), m=max(dot(d,uMoon),0.); vec3 c=mix(vec3(.012,.027,.105),vec3(.0015,.004,.022),smoothstep(-.02,.62,h)); c+=vec3(.07,.115,.29)*pow(m,9.)*.42+vec3(.34,.44,.74)*pow(m,90.)*.12; return c; }`;

export function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: vert, fragmentShader: `${V} uniform float uPhase; uniform vec3 uMoon; ${NOISE} ${COLORS}
    float starId(vec3 d,float k,float b){ vec3 p=d*k, i=floor(p), f=fract(p)-.5; float h=h13(i); vec3 o=(vec3(h13(i+7.),h13(i+13.),h13(i+29.))-.5)*.6; float r=length(f-o); return step(b,h)*smoothstep(.13,.0,r)*(.45+.55*sin(uPhase*floor(3.+h*9.)+h*90.))*(.4+fract(h*91.)); }
    float crater(vec2 q){ vec2 i=floor(q); float s=0.; for(int a=-1;a<2;a++) for(int b=-1;b<2;b++){ vec2 g=i+vec2(a,b); float h=h13(vec3(g,3.)), R=.12+.3*h*h; float r=length(q-g-vec2(h13(vec3(g,7.)),h13(vec3(g,11.))))/R; s+=exp(-(r-1.)*(r-1.)*20.25)*.7-smoothstep(1.,.5,r)*.55; } return s; }
    void main(){ vec3 d=normalize(vW-cameraPosition), c=skyColor(d); float milky=pow(fb3(d*vec3(2.2,3.4,2.2)+3.),2.)*smoothstep(.0,.4,d.y); c+=vec3(.05,.07,.17)*milky*1.6;
      c+=vec3(.9,.95,1.2)*(starId(d,70.,.9)*2.6+starId(d,130.,.93)*1.5)*smoothstep(.02,.22,d.y);
      vec3 u=normalize(cross(vec3(0,1,0),uMoon)), v=cross(uMoon,u); vec2 q=vec2(dot(d,u),dot(d,v))/.038; float r=length(q);
      if(dot(d,uMoon)>0.){ float disk=smoothstep(1.,.965,r); vec3 s=vec3(q,sqrt(max(0.,1.-r*r))); float sea=smoothstep(.42,.62,fb3(s*1.7+vec3(4.,1.,2.))), krat=fb3(s*7.)+crater(q*2.3)*.5+crater(q*4.7+9.)*.35; vec3 moon=mix(vec3(1.55,1.5,1.36),vec3(.6,.65,.78),sea*.9)*(.6+.62*krat)*(.6+.4*s.z); c=mix(c,moon,disk); c+=vec3(.5,.62,.95)*(exp(-max(r-1.,0.)*2.2)*.24+exp(-max(r-1.,0.)*.4)*.07)*(1.-disk); }
      float bl=smoothstep(.52,.86,fb3(vec3(d.xz/(d.y+.16)*1.1+vec2(cos(uPhase),sin(uPhase))*.12,2.)))*smoothstep(.01,.12,d.y)*smoothstep(.75,.2,d.y); c=mix(c,vec3(.11,.16,.33)+vec3(.5,.6,.85)*pow(max(dot(d,uMoon),0.),16.),bl*.55);
      gl_FragColor=vec4(c,1.); }` });
  const h = new THREE.Mesh(new THREE.SphereGeometry(330, 48, 32), m); h.frustumCulled = false; h.renderOrder = -10; return h;
}

const ridge = (x, z, n = 6) => { let a = .5, s = 0, w = 1; for (let i = 0; i < n; i++) { let v = 1 - Math.abs(hills(x, z, 1) * 4 - 1); v = Math.max(0, v); v *= v; s += a * v * w; w = Math.min(1, v * 1.6 + .15); a *= .52; x = x * 2.07 + 11.3; z = z * 2.07 + 5.1; } return s; };
const PEAKS = [[-62, -128, 62, 40], [-44, -196, 64, 52], [58, -168, 70, 52], [92, -108, 66, 42], [-112, -78, 70, 42], [-150, 10, 66, 55], [-120, 110, 60, 50], [140, 0, 80, 60], [26, -250, 34, 60], [-38, -62, 24, 15], [36, -66, 26, 15], [60, 170, 70, 60], [-20, 210, 60, 70], [-78, -30, 26, 20]];
function height(x, z) {
  let h = -60; const wx = x + (hills(x * .03, z * .03, 3) - .45) * 26, wz = z + (hills(x * .03 + 9, z * .03 + 4, 3) - .45) * 26;
  for (const [a, b, y, r] of PEAKS) { const d = Math.hypot(wx - a, wz - b) / r; if (d < 1.6) h = Math.max(h, -26 + (y + 26) * Math.max(0, 1.02 - d * .8) ** 1.35); }
  const layerOf = ease(-30, 12, h); h += (ridge(x * .021 + 3, z * .021 + 8) - .42) * 44 * (.35 + .65 * layerOf) + (ridge(x * .085 + 1, z * .085) - .4) * 9;
  const dy = Math.abs(x - cx(Math.max(-200, Math.min(z, 120)))); return h - 60 * (1 - ease(9, 24, dy)) * (z < 130 ? 1 : 0);
}
export function mountains(share = 1) {
  const n = Math.round(290 * share), W = 440, g = new THREE.PlaneGeometry(W, W, n, n); g.rotateX(-Math.PI / 2); g.translate(0, 0, -30); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const ix = [], a = g.index.array; for (let i = 0; i < a.length; i += 3) if (Math.max(p.getY(a[i]), p.getY(a[i + 1]), p.getY(a[i + 2])) > -16) ix.push(a[i], a[i + 1], a[i + 2]); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, fragmentShader: `${V} uniform vec3 uMoon; ${NOISE} ${COLORS}
    void main(){ vec3 n=normalize(vN), p=vW; float e=.35; float a=fb3(p*.42), b=fb3(p*.42+vec3(e*.42,0.,0.)), c1=fb3(p*.42+vec3(0.,0.,e*.42)), y=fb3(p*vec3(.12,.5,.12)); n=normalize(n+vec3(a-b,0.,a-c1)*6.);
      float snow=smoothstep(.36,.46,n.y+(y-.5)*.75); vec3 L=normalize(uMoon+vec3(-.55,.32,.35)); float d=max(dot(n,L),0.), side=max(dot(n,normalize(vec3(.6,.35,.7))),0.);
      vec3 al=mix(vec3(.045,.048,.07)*(.4+1.3*y),vec3(.62,.7,.86),snow); vec3 c=al*(vec3(.8,1.,1.5)*d*1.25+vec3(.035,.062,.17)*(.5+.5*n.y)+vec3(.05,.08,.18)*side);
      vec3 q=p-cameraPosition; float r=length(q); vec3 v=q/r; float hz=1.-exp(-r*.0019-max(0.,-p.y-2.)*.05); c=mix(c,skyColor(vec3(v.x,max(v.y*.35,.0),v.z))*1.15,clamp(hz,0.,.94)); gl_FragColor=vec4(c,1.); }` });
  const h = new THREE.Mesh(g, m); h.frustumCulled = false; return h;
}

export function clouds(stepLen = 22) {   // sea of clouds: the ray marches through a bumpy surface, so it has volume
  const g = new THREE.PlaneGeometry(620, 620, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: vert, fragmentShader: `${V} uniform float uPhase; uniform vec3 uMoon; ${NOISE} ${COLORS}
    float bo(vec3 p){ float a=abs(2.*n3(p)-1.); return sqrt(a*a+.004); }
    float bl(vec2 p){ vec2 s=vec2(cos(uPhase),sin(uPhase))*2.2; float a=n3(vec3(p*.026+s*.03,1.)), b=bo(vec3(p*.055-s*.04,sin(uPhase)*.12+4.)), c=bo(vec3(p*.13+s*.05,cos(uPhase)*.15+7.)); return clamp(smoothstep(.22,.72,a)*.5+b*.52*(.35+a)+c*.24*(.4+a),0.,1.); }
    float fine(vec2 p){ return bl(p)+(bo(vec3(p*.33,uPhase*0.+2.))*.11+bo(vec3(p*.8,5.))*.05); }
    void main(){ vec3 v=normalize(vW-cameraPosition), p=vW; float r0=length(vW-cameraPosition), uz=min(11./max(-v.y,.02),34.+r0*.45), dt=uz/${stepLen.toFixed(1)}, e0=0., e1=0.; bool top=false;
      for(int i=0;i<${stepLen};i++){ e1=p.y-(-19.+12.*bl(p.xz)); if(e1<0.){ top=true; break; } e0=e1; p+=v*dt; }
      if(top&&e0>0.) p-=v*dt*(-e1/(e0-e1)); float e=.55+r0*.006, h=fine(p.xz), hx=fine(p.xz+vec2(e,0.)), hz=fine(p.xz+vec2(0.,e)); vec3 n=normalize(vec3((h-hx)*12./e,.8,(h-hz)*12./e));
      vec3 L=normalize(vec3(uMoon.x-.35,.42,uMoon.z)); float d=clamp(dot(n,L)*.75+.25,0.,1.), crest=smoothstep(.12,.85,h), shadow=smoothstep(-.16,.12,h-bl(p.xz+L.xz*7.)+.05); float moon=pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(uMoon.x,0.,uMoon.z))),0.),4.);
      vec3 c=mix(vec3(.010,.018,.062),vec3(.3,.41,.76),clamp((.25+.75*d)*crest*(.4+.6*shadow)*1.35,0.,1.))*(.7+.7*moon); c+=vec3(.5,.6,.85)*pow(crest,3.)*d*shadow*moon*.45; c=mix(c,skyColor(vec3(v.x,.0,v.z))*1.1,1.-exp(-max(0.,length(p-cameraPosition)-40.)*.0055)); gl_FragColor=vec4(c,1.); }` });
  const h = new THREE.Mesh(g, m); h.position.y = -7; h.frustumCulled = false; return h;
}
export const skyPhase = (f) => { U.uPhase.value = f * Math.PI * 2; };
