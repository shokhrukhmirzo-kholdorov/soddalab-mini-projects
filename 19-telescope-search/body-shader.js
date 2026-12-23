// GLSL for the bodies: planet surface (by kind), rings, star, galaxy, nebula
import { NOISE, octaves } from './noise.js';
import { RING } from './space.js';

const RING_GLSL = `
uniform sampler2D uRingT;
vec4 ring(float r){ float x=(r-${RING.inside.toFixed(3)})/${(RING.outer - RING.inside).toFixed(3)}; return (x<=0.||x>=1.)?vec4(0.):texture2D(uRingT,vec2(x,.5)); }`;

const POINT = `
varying vec3 vL,vPL,vN,vV; varying float vZ;
void main(){ vL=normalize(position); vPL=position/10.; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
  vZ=-mv.z; gl_Position=projectionMatrix*mv; }`;

export const PLANET_VS = POINT;
// uQ: the sun in the axes of the body, normalized; uQd: the same in world axes
export const PLANET_FS = `
uniform vec3 uQ,uQd; uniform float uTurn,uSoft,uNear,uRingK; varying vec3 vL,vPL,vN,vV; varying float vZ;
${NOISE}${RING_GLSL}
vec3 turn(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); }
vec3 vortex(vec3 p,vec3 c,float s,float k){ vec3 d=p-c; d.y*=1.7; float a=k*exp(-dot(d,d)/(s*s)); float q=cos(a); return p*q+cross(c,p)*sin(a)+c*dot(c,p)*(1.-q); }
#if KIND==4||KIND==6||KIND==7
vec2 crater(vec3 p){ vec3 i=floor(p),f=fract(p); float h=0.,y=0.; for(int x=-1;x<=1;x++)for(int j=-1;j<=1;j++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,j,z); vec3 o=vec3(h13(i+g),h13(i+g+17.3),h13(i+g+41.7));
  float R=.18+.3*h13(i+g+5.), d=length(g+o-f)/R; if(d<1.6){ h+=(d<1.?(d*d-1.)*.8+.35*smoothstep(.8,1.,d):.35*smoothstep(1.6,1.,d))*R; y+=smoothstep(1.6,1.,d)*.4*h13(i+g+3.); } } return vec2(h,y); }
vec3 satellite(vec3 p,out float b){ vec2 a=crater(p*3.2),k=crater(p*7.7+3.),e=crater(p*19.+9.); b=a.x*.9+k.x*.42+e.x*.18+fb3(p*40.)*.03; return vec3(a.y+k.y*.7+e.y*.5); }
#endif
#if KIND==0||KIND==1||KIND==3
vec3 gases(vec3 p,vec3 a,vec3 b,vec3 c,vec3 polaris,float dense,float power,float swirl){
  p=vortex(p,normalize(vec3(.62,.34,.70)),.20,swirl); p=vortex(p,normalize(vec3(-.45,-.42,.79)),.15,-swirl*.8); p=vortex(p,normalize(vec3(.10,-.55,.83)),.12,swirl*.8);
  float w=fb3(p*vec3(2.6,7.,2.6)+3.)-.47, w2=fb3(p*vec3(6.,22.,6.)+w*3.)-.47; float lat=p.y+w*.055*power+w2*.02*power;
  float s1=n3(vec3(1.3,lat*dense,2.)), s2=n3(vec3(7.3,lat*dense*2.7,4.)), s3=n3(vec3(3.3,lat*dense*7.5,8.)), thread=fb3(vec3(p.x*5.,lat*dense*5.,p.z*5.)+w*2.);
  vec3 q=mix(a,b,smoothstep(.3,.7,s1*.75+s2*.25+w*.5)); q=mix(q,c,smoothstep(.52,.86,s2*.6+s3*.4)*.65); float my=fb3(vec3(p.x*13.,lat*dense*17.,p.z*13.)+w*9.); q*=.80+.26*s3*thread+.16*thread+.13*my; return mix(q,polaris,smoothstep(.72,1.,abs(p.y))*.6); }
#endif
vec3 slB(vec3 N,vec3 vp,float h){ vec3 dx=dFdx(vp),dy=dFdy(vp),r1=cross(dy,N),r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }
void main(){
  vec3 p=turn(normalize(vL),uTurn),N=normalize(vN),V=normalize(vV),S=normalize(uQd),c=vec3(.5),rimLight=vec3(0.); float score=0.,hk=0.,soft=.12;
#if KIND==0
  { c=gases(p,vec3(.96,.66,.35),vec3(.72,.38,.14),vec3(1.,.84,.58),vec3(.60,.42,.24),7.5,.8,2.1); rimLight=vec3(1.,.62,.26); hk=.55; }
#elif KIND==1
  { vec3 d=p-normalize(vec3(.30,-.37,.88)); d.y*=1.9; float e=length(d); vec3 g=vortex(p,normalize(vec3(.30,-.37,.88)),.17,4.2);
    c=gases(g,vec3(.93,.84,.72),vec3(.60,.36,.21),vec3(.98,.95,.88),vec3(.50,.45,.42),6.,1.,1.); c=mix(c,vec3(.80,.27,.13)*(.8+.4*fb3(g*22.)),smoothstep(.25,.15,e)); c=mix(c,vec3(.97,.9,.8),smoothstep(.05,0.,abs(e-.265))*.6); rimLight=vec3(1.,.8,.6); hk=.4; }
#elif KIND==2
  { float w=fb3(p*vec3(2.,9.,2.)); c=mix(vec3(.50,.80,.86),vec3(.66,.90,.92),smoothstep(.1,.95,p.y+w*.12)); c*=.95+.08*n3(vec3(1.,p.y*16.,2.)); rimLight=vec3(.6,.95,1.); hk=.6; }
#elif KIND==3
  { c=gases(p,vec3(.18,.40,.82),vec3(.13,.30,.70),vec3(.30,.55,.92),vec3(.14,.28,.6),5.,.7,1.5); vec3 d=p-normalize(vec3(.35,-.34,.87)); d.y*=2.; c*=1.-.55*smoothstep(.24,.08,length(d));
    float o=smoothstep(.56,.80,fb3(vec3(p.x*3.,p.y*34.,p.z*3.)+4.))*smoothstep(.75,.25,abs(p.y)); c=mix(c,vec3(.9,.95,1.),o*.75); rimLight=vec3(.35,.6,1.); hk=.7; }
#elif KIND==4
  { float a=fb3(p*2.1+1.7),k=fb3(p*6.+a*2.),m=fb3(p*21.); c=mix(vec3(.78,.40,.19),vec3(.92,.58,.32),k); c=mix(c,vec3(.27,.16,.12),smoothstep(.50,.62,a+.12*(k-.5))*.8); c*=.82+.35*m;
    float cy=abs(p.y+.12+.05*(fb3(p*9.)-.5)); float canyon=smoothstep(.035,.0,cy)*smoothstep(-.1,.3,p.x)*smoothstep(.95,.6,p.x)*step(0.,p.z); c*=1.-.6*canyon; vec2 kr=crater(p*9.); score=(m*.05+k*.05+kr.x*.14-canyon*.08);
    c=mix(c,vec3(.95,.96,1.),smoothstep(.0,.035,abs(p.y)-.915+.05*(k-.5)+(p.y<0.?.03:0.))); rimLight=vec3(1.,.62,.4); hk=.22; soft=.03; }
#elif KIND==5
  { vec3 q=turn(p,.9*p.y*p.y); float w=fb3(q*vec3(1.8,5.,1.8)),e=fb3(vec3(q.x*3.,q.y*11.+abs(q.x)*2.,q.z*3.)+w*3.); c=mix(vec3(.82,.62,.34),vec3(.99,.92,.74),smoothstep(.25,.72,e)); rimLight=vec3(1.,.9,.6); hk=.6; soft=.2; }
#elif KIND==6
  { vec3 y=satellite(p*1.3+4.,score); c=vec3(.42,.38,.35)*(.7+.6*fb3(p*4.))+y*.34*vec3(1.,.93,.86); soft=.0; }
#elif KIND==7
  { vec3 y=satellite(p,score); float m=smoothstep(.47,.60,fb3(p*1.75+vec3(2.2,.7,3.1)))*smoothstep(-.5,.4,p.z); c=mix(vec3(.62,.61,.58),vec3(.25,.255,.27),m*.85)*(.8+.4*fb3(p*13.))+y*.22*(1.-m*.6); score*=1.-m*.65; soft=.0; }
#else
  { float w=fb3(p*vec3(2.,4.,2.)); c=mix(vec3(.90,.54,.16),vec3(.98,.68,.28),w); c=mix(c,vec3(.70,.40,.12),smoothstep(.35,.9,p.y)*.5); rimLight=vec3(1.,.66,.25); hk=1.; soft=.25; }
#endif
  float nl=dot(N,S); if(score!=0.){ vec3 L=normalize(vL); nl=dot(slB(L,L,score*.05),normalize(uQ)); nl=mix(dot(L,normalize(uQ)),nl,.85); }
  float y=smoothstep(-soft,.22+soft,nl)*pow(max(nl,0.)+.02,.72);
  if(uRingK>.0&&uQ.y*vPL.y<0.){ float t=-vPL.y/uQ.y; vec3 h=vPL+uQ*t; y*=1.-.86*ring(length(h.xz)).a*uRingK; }   // shadow of the rings on the planet
  float f=1.-max(dot(normalize(vN),V),0.), lim=pow(f,2.6)*smoothstep(-.35,.55,dot(normalize(vN),S));
  c=c*c*(1.+c*.35);
  vec3 o=c*y*1.45*mix(1.,.55,pow(f,3.)) + rimLight*lim*hk*.75 + c*vec3(.010,.016,.034)*(1.+2.*f);
  gl_FragColor=vec4(o*uSoft,1.); }`;

// Rings: radial section, dense and sparse lanes (radius only), single grains of ice up close
export const RING_FS = `
uniform vec3 uQ; uniform float uSoft,uNear,uTurn,uR0; varying vec3 vL,vPL,vN,vV; varying float vZ; ${NOISE}${RING_GLSL}
float hints(float r,float k,float s){ return n3(vec3(r*k,s,1.5)); }
// one layer of cells: N is the number of cells per radius unit. x: coverage, y: brightness
vec2 items(float r,float a,float N,float s,float w,float wa,float dense){
  float x=r*N, i=floor(x), R=(i+.5)/N, L=floor(6.2831853*R*N), y=fract(a/6.2831853+.5-uTurn/6.2831853*floor(9./pow(R,1.5))+h13(vec3(i,s,2.)))*L, j=floor(y);
  vec3 h=vec3(h13(vec3(i,j,s)),h13(vec3(i,j,s+7.)),h13(vec3(i,j,s+19.))); float goTo=step(h.z,dense), q=.14+.30*h.x*h.x; vec2 o=(h.yz/vec2(1.,max(dense,.01))-.5)*(.9-2.*q), f=vec2(fract(x),fract(y))-.5-o;
  float b=atan(f.y,f.x)+h.x*6.; q*=.86+.14*cos(b*3.)*sin(b*2.+h.y*9.); float d=length(f), aa=max(w,wa)*N*.75, m=smoothstep(q+aa,q-aa,d)*goTo;
  vec2 n=f/q; float yo=.42+.75*clamp(dot(floor(n*1.6+h.xy+.5)*.6,normalize(uQ.xz)*vec2(-1.,1.)),-.5,1.)+.35*h.y; return vec2(m,yo)*vec2(smoothstep(.62,.22,aa),1.); }
void main(){ float r=length(vPL.xz)*uR0; vec4 h=ring(r); if(h.a<.004) discard;
  float a=atan(vPL.z,vPL.x), w=fwidth(r)+1e-6, wa=min(length(vec2(dFdx(vPL.x),dFdy(vPL.x))),length(vec2(dFdx(vPL.z),dFdy(vPL.z))))*uR0+1e-6; vec3 c=h.rgb;
  float f1=smoothstep(.0050,.0012,w), f2=smoothstep(.0017,.0004,w), f3=smoothstep(.0006,.00012,w);
  float wideLane=smoothstep(.30,.72,hints(r,70.,4.)), thinLane=hints(r,430.,1.), fine=hints(r,1500.,7.), most=hints(r,4600.,11.);   // wide zone, thin lane, fibers
  float side=uNear*smoothstep(11.,1.6,vZ), dense=mix(.5,wideLane*.62+thinLane*.38,f1);   // near: the part next to the viewer, where the smooth surface breaks into grains
  float m=(dense-.5)*mix(.55,1.5,uNear)*f1+(fine-.5)*mix(.35,.55,uNear)*(1.-.6*side)*f2+(most-.5)*.25*f3*uNear*(1.-side);
  c*=max(.12,1.+m); c=mix(c,c*mix(vec3(.74,.80,.98),vec3(1.12,.98,.82),dense),uNear*.8); float al=h.a*clamp(1.+m*.75,.10,1.4);
  vec3 q=vPL*uR0; float b=dot(q,uQ), e=dot(q,q)-b*b; float shade=(b<0.)?smoothstep(.93,1.015,sqrt(max(e,0.))):1.;
  c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.10,.96,.86),side*.6); vec3 o=c*c*1.12*mix(1.,.62,uNear)*mix(1.,.40,side); float close=mix(1.,smoothstep(.8,9.,vZ)*.34+.62,uNear); al=clamp(al,0.,.97)*close;
  if(uNear>.01){ float z=clamp(dense*1.45-.12+m*.3,.04,1.)*smoothstep(.02,.4,h.a); vec2 d1=items(r,a,230.,3.,w,wa,z*.5), d2=items(r,a,470.,5.,w,wa,z*.9), d3=items(r,a,980.,9.,w,wa,z); vec3 ice=mix(vec3(.60,.70,.86),vec3(.98,.86,.68),h13(vec3(floor(r*210.),floor(a*90.),1.)));
    for(int i=0;i<3;i++){ vec2 d=i==0?d3:i==1?d2:d1; float k=d.x*uNear*(i==2?.92:.80); o=mix(o,ice*d.y*d.y*(i==0?.42:i==1?.62:.80),k); al=mix(al,.97,k); } }
  gl_FragColor=vec4(o*(.03+.97*shade)*uSoft,al); }`;

export const STAR_FS = `
uniform vec3 uColor; uniform float uSoft,uPhase,uTurn; varying vec3 vL,vPL,vN,vV; varying float vZ; ${NOISE}
void main(){ float c=cos(uTurn),s=sin(uTurn); vec3 p=normalize(vL); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
  float m=max(dot(normalize(vN),normalize(vV)),0.), w=fb3(p*5.+.15*sin(uPhase)); float g=crack(p*24.+w*2.2+.25*vec3(sin(uPhase),cos(uPhase),0.)), y=crack(p*55.+3.);
  float dog=smoothstep(.62,.72,fb3(p*3.1+8.)); float k=(.80+.20*smoothstep(0.,.5,g)+.10*smoothstep(0.,.5,y)+.16*(w-.47))*(1.-.62*dog); vec3 q=mix(uColor*uColor*uColor*vec3(.9,.62,.45),uColor*uColor,k);
  gl_FragColor=vec4(q*(.22+.78*pow(m,.6))*1.25*k*k*uSoft+uColor*uColor*pow(1.-m,3.)*.5*uSoft,1.); }`;

// Light that faces the camera: corona and diamond rays of a star, or a soft core
export const RAY_VS = `uniform float uO; varying vec2 vU; void main(){ vU=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float k=length(modelMatrix[0].xyz); c.xy+=position.xy*uO*k; gl_Position=projectionMatrix*c; }`;
export const RAY_FS = `
uniform vec3 uColor; uniform float uSoft,uRay,uInside,uPhase,uNear; varying vec2 vU;
void main(){ float r=length(vU); if(r>1.) discard; float t=max(r-uInside,0.), k=exp(-t*(uInside>.0?9.:14.))*.5+exp(-t*3.4)*.12; vec2 a=abs(vU);
  float q1=exp(-a.y*95.)*exp(-a.x*4.6)+exp(-a.x*95.)*exp(-a.y*4.6); vec2 d=abs(vec2(vU.x+vU.y,vU.x-vU.y))*.7071; q1+=.38*(exp(-d.y*130.)*exp(-d.x*8.)+exp(-d.x*130.)*exp(-d.y*8.));
  float core=uInside>.0?0.:exp(-r*r*900.)*5.; vec3 cool=mix(uColor,vec3(.35,.62,1.),.6);
  vec3 c=uColor*k+(mix(uColor,vec3(1.),.4)*.5+cool*.9)*q1*uRay*(.93+.07*sin(uPhase))+vec3(1.)*core; gl_FragColor=vec4(c*smoothstep(1.,.55,r)*uSoft*(1.-.72*uNear),1.); }`;

export const GALAXY_FS = `
uniform float uSoft,uNear; varying vec3 vL,vPL,vN,vV; varying float vZ; ${NOISE}
void main(){ vec2 p=vPL.xz/2.2; float r=length(p); if(r>1.) discard; float a=atan(p.y,p.x), l=log(r+.03)*3.4;
  float w=fb3(vec3(p*5.,1.))-.47, qo=.5+.5*cos(2.*(a-l)+w*3.), q2=.5+.5*cos(2.*(a-l)+.9+w*4.);
  float gas=fb3(vec3(p*13.,2.)), speck=n3(vec3(p*85.,5.)), dust=smoothstep(.45,.85,q2)*smoothstep(.35,.62,gas)*smoothstep(.06,.2,r);
  float dense=exp(-r*3.1)*(.35+.95*pow(qo,1.6))*(.6+.7*gas)*(.8+.5*speck), core=exp(-r*13.)*2.6+exp(-r*5.5)*.6;
  vec3 c=mix(vec3(.42,.56,1.),vec3(1.,.80,.55),exp(-r*4.))*dense*1.5; c+=vec3(1.,.30,.42)*smoothstep(.70,.86,n3(vec3(p*34.,9.))*qo)*exp(-r*2.)*.9; c*=1.-dust*.78; c+=vec3(1.,.80,.52)*core;
  float o=smoothstep(1.,.72,r); gl_FragColor=vec4(c*uSoft*o*(1.-.78*uNear),1.); }`;

export const FOG_FS = `
uniform float uSoft,uLayer,uNear; uniform vec3 uA,uB; varying vec2 vU; ${NOISE}
float f5(vec3 p){ ${octaves(5)} float a=.5,s=0.; for(int i=0;i<octaves;i++){ s+=a*n3(p); p=p*2.1+vec3(1.7,9.2,3.3); a*=.53; } return s; }
void main(){ float r=length(vU); if(r>1.) discard; vec2 p=vU; vec3 q=vec3(p*2.1,uLayer*1.7); float w=f5(q+2.), v=f5(q*1.7+w*2.4+uLayer);
  float wing=length((p-vec2(.05,.12))*vec2(.85,1.25)), d=smoothstep(.40,.80,v+.20*(1.-wing*1.5))*smoothstep(.95,.18,r+.35*(w-.5)); float thread=pow(1.-abs(2.*f5(q*3.4+v*2.)-1.),4.);
  float black=smoothstep(.5,.72,f5(q*1.5+7.+uLayer))*smoothstep(.12,.45,wing); vec3 c=mix(uA,uB,smoothstep(.10,.62,wing+.35*(w-.5)))*d*(.55+1.3*thread); c+=mix(uB,vec3(1.,.9,.8),.55)*exp(-wing*wing*26.)*.5*(.5+v); c*=(1.-.8*black)*(1.-.62*uNear);
  gl_FragColor=vec4(c*uSoft,1.); }`;

export const POINT_VS = `attribute vec4 aX; attribute vec3 aC; uniform float uPx,uPhase; varying vec3 vC; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float k=length(modelMatrix[0].xyz), s=aX.x*k*uPx/max(-mv.z,.05); vC=aC*aX.y*min(1.,s*s/2.2)*(.85+.15*sin(uPhase*aX.w+aX.z)); gl_PointSize=clamp(s,1.5,60.); gl_Position=projectionMatrix*mv; }`;
export const POINT_FS = `uniform float uSoft; varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.; if(r>1.) discard; gl_FragColor=vec4(vC*(exp(-r*5.)+.6*exp(-r*40.))*(1.-r)*uSoft,1.); }`;
