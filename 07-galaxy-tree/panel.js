// Clear fields with neon rims, and a golden glass button with sparks inside
import * as THREE from 'three';
import { U } from './morph.js';

const VS = 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// capsule: distance, and the place along its outline (0..1)
const CAPSULE = /* glsl */`varying vec2 p; uniform vec2 uO; uniform float uShow,uY,uF; uniform sampler2D uN;
float sdf(vec2 q){ return length(vec2(max(abs(q.x)-(uO.x-uO.y),0.),q.y))-uO.y; }
float arc(vec2 q){ float L=uO.x-uO.y, r=uO.y, P=4.*L+6.28318*r, s;
  if(q.x>L) s=r*(atan(q.y,q.x-L)+1.5708); else if(q.x<-L){ float a=atan(q.y,q.x+L); if(a<0.) a+=6.28318; s=r*3.14159+2.*L+r*(a-1.5708); }
  else s=q.y>0.? r*3.14159+L-q.x : r*6.28318+2.*L+q.x+L; return s/P; }
float core(float x,float k){ x=fract(x); return pow(x,k)*smoothstep(1.,.95,x); }
float hs(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
float glint(vec2 q,float o,float n){ vec2 k=q*o, i=floor(k), f=fract(k)-.5; float h=hs(i); vec2 c=vec2(hs(i+7.3),hs(i+3.1))*.6-.3; float r=length(f-c); return step(1.-n,h)*exp(-r*r*70.)*smoothstep(.2,.1,r)*pow(.5+.5*sin(6.28318*(uF*floor(6.+h*50.)+h*91.)),3.); }`;
const mat = (w, h, fs) => { const u = { uO: { value: new THREE.Vector2(w / 2, h / 2) }, uShow: { value: 0 }, uY: { value: 0 }, uF: U.uF, uN: U.uN };
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: CAPSULE + fs, transparent: true, depthWrite: false, premultipliedAlpha: true }); };

export const fieldMaterial = (w, h) => mat(w, h, /* glsl */`void main(){ float d=sdf(p), s=arc(p), inner=smoothstep(.006,-.006,d);
  vec4 n=texture2D(uN,p*.35+vec2(uF,0.));
  float a=inner*(.62+.14*smoothstep(-.02,-uO.y,d)); vec3 r=vec3(.002,.022,.026)*a + vec3(.01,.12,.12)*inner*exp(d*9.)*.55 + vec3(.01,.05,.05)*n.r*n.r*inner*.5;
  float run=core(s*2.-uF*6.,9.), run2=core(-s*3.-uF*4.+.4,16.);
  float draw=exp(-d*d*16000.), glow=exp(-abs(d)*26.)*.2+exp(-abs(d)*9.)*.045;
  r+=vec3(.12,.95,.92)*(draw*(.95+.5*uY)+glow*(1.+1.4*uY))*(.75+.5*n.g);
  r+=vec3(1.,.64,.2)*(run+run2)*(draw*2.6+exp(-abs(d)*40.)*.7);
  r+=vec3(1.,.72,.3)*glint(vec2(s*(uO.x+uO.y)*4.,d*1.+.31),17.,.3)*exp(-abs(d)*30.)*3.2;
  gl_FragColor=vec4(r,a)*uShow; }`);

export const buttonMaterial = (w, h) => mat(w, h, /* glsl */`void main(){ float d=sdf(p), s=arc(p), inner=smoothstep(.007,-.007,d), y=p.y/uO.y;
  vec4 n=texture2D(uN,p*vec2(.3,.5)+vec2(uF*2.,.2)), m=texture2D(uN,p*vec2(.9,1.4)+n.xy*.25-vec2(uF*3.,0.));
  vec3 c=mix(vec3(.42,.15,.012),vec3(1.05,.56,.1),smoothstep(-1.,.75,y+(n.r-.5)*.5)); c+=vec3(.95,.55,.16)*pow(m.r,3.)*1.1;
  c+=vec3(1.,.5,.1)*exp(d*14.)*.45; c+=vec3(1.,.88,.6)*.55*smoothstep(.5,.74,y)*smoothstep(.93,.8,y)*smoothstep(uO.x,uO.x*.5,abs(p.x));
  float yo=(p.x-p.y*.5)-(fract(uF*5.)*6.-3.); c+=vec3(1.,.85,.5)*exp(-yo*yo*26.)*.55;
  c+=vec3(1.,.9,.6)*(glint(p,15.,.4)*2.2+glint(p+3.7,27.,.45)*1.5);
  float a=inner*.94; vec3 r=c*inner*(.95+.35*uY);
  r+=vec3(1.,.8,.42)*exp(-d*d*9000.)*(1.5+core(s*2.-uF*8.,8.)*2.5); r+=vec3(1.,.5,.13)*(exp(-max(d,0.)*17.)*.42+exp(-max(d,0.)*6.)*.1)*(1.-inner)*(1.+uY);
  gl_FragColor=vec4(r,a)*uShow; }`);

export const plate = (w, h, edge = .5) => new THREE.PlaneGeometry(w + edge * 2, h + edge * 2);
