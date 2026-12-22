// One material for all buildings: growing out of the sand (vertex) and clay, brick and tile patterns (fragment)
import * as THREE from 'three';
import { NOISE } from './utils.js';
import { AIR } from './desert.js';
import { KALTA } from './plan.js';

const KX = KALTA.x.toFixed(3), KZ = KALTA.z.toFixed(3);

// kinds of surface
export const T = { clay: 0, roof: 1, wood: 2, window: 3, kalta: 4, khoja: 5, dome: 6, portal: 7, leaf: 8, shard: 9, gold: 10, brick: 11, arch: 12, sash: 13 };

const GROW_HEAD = /* glsl */`
attribute vec3 aQ,aC; attribute float aK,aS;
float growFront(vec3 p){
  float k=clamp((uT-aQ.x)/aQ.y,0.,1.); k=k*k*(3.-2.*k)*.55+k*.45;
  float d=clamp((uT-19.6-(p.x+18.)/36.*1.35)/2.85,0.,1.); d=d*d*(3.-2.*d); d*=mix(d,1.,d*d);
  float r=sin(p.x*5.3+p.z*3.1+aS*20.)*.10+sin(p.x*11.7-p.z*9.3)*.07+sin(p.z*17.+p.x*2.)*.05;
  float f=mix(-.35,aQ.z+2.4,k)+r*step(k,.999)*step(.001,k); return mix(f,-.45,d)+r*2.2*d*(1.-d)*4.; }`;
const GROW = /* glsl */`
vec3 transformed=position; float fr=growFront(position); float cut=0.;
if(aK>7.5&&aK<8.5){ float g=clamp(fr/(aQ.z+.5),0.,1.); transformed=aC+(position-aC)*g; float sh=sin(uT*1.5707963+aC.x*3.+position.y*2.)*.018*g; transformed.x+=sh*(position.y-aC.y); }
else if(aK>8.5&&aK<9.5){ float g=clamp((uT-aQ.x)/aQ.y,0.,1.), q=1.-g; vec2 o=aC.xz-vec2(${KX},${KZ}); float a=q*q*(2.6+aS*1.6); o=mat2(cos(a),-sin(a),sin(a),cos(a))*o*(1.+q*(.9+aS*1.3));
  vec3 c=vec3(o.x+(${KX}),mix(aC.y,.4+aS*2.4,q*q)+sin(q*3.14)*(.6+aS),o.y+(${KZ})), l=position-aC; float w=q*(7.+aS*9.); l.xy=mat2(cos(w),-sin(w),sin(w),cos(w))*l.xy; l.yz=mat2(cos(w*.7),-sin(w*.7),sin(w*.7),cos(w*.7))*l.yz;
  transformed=c+l*step(.001,g)*step(g,.999)*(1.+q*.8); }
else { float y1=min(position.y,fr); cut=position.y-y1; transformed.y=y1; }`;

const PATTERN = /* glsl */`
varying vec3 vW,vNo,vC; varying vec2 vU; varying float vK,vS,vFr,vTt;
const vec3 LAPIS=vec3(.018,.15,.42),TURQ=vec3(.022,.36,.39),IV=vec3(.68,.60,.46),GO=vec3(.80,.44,.11),YA=vec3(.022,.33,.33),BR=vec3(.52,.325,.155);
float ch(float d,float w){ float a=fwidth(d)+1e-5; return clamp((w-d)/a+.5,0.,1.); }
float archD(vec2 p,float a,float s,float c){ p.x=abs(p.x); return p.y<s?p.x-a:length(p-vec2(-c,s))-(a+c); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
// islimi: a wavy stem with flowers, repeats every 1 unit
float islimi(vec2 p,float w){ p.x=fract(p.x)-.5; float v=abs(p.y-.5-.20*sin(p.x*6.2832)); float a=ch(v,.045*w);
  for(int i=0;i<2;i++){ float s=i==0?1.:-1.; vec2 q=p-vec2(s*.25,.5-s*.13); float r=length(q),t=atan(q.y,q.x); a=max(a,ch(r,.13*w*(.72+.28*cos(t*6.)))-ch(r,.035)); vec2 e=p-vec2(s*.25+.17*s,.5+s*.27); a=max(a,ch(length(e*vec2(1.,1.9)),.085*w)); vec2 b=p-vec2(s*.07,.5+s*.33); a=max(a,ch(length(b),.045*w)); } return a; }
// rows of glazed bricks: Kalta Minor
vec3 kalta(vec2 u,out float glaze,out float joint){
  float N=150.,y=u.y/${KALTA.h.toFixed(2)}*86.; vec2 g=vec2(u.x*N,y),c=floor(g),f=fract(g); float r=c.y; vec3 k=BR; glaze=1.;
  vec2 w=fwidth(g); float aa=clamp(1.-max(w.x,w.y)*.9,0.,1.);
  joint=(1.-smoothstep(.04,.16,min(min(f.x,1.-f.x),min(f.y,1.-f.y))))*aa;
  if(r<7.){ glaze=0.; k=BR*(.8+.3*h12(floor(vec2(g.x*.5+mod(r,2.)*.5,r)))); }
  else if(r<13.) k=mod(floor(c.x/2.)+floor((r-7.)/2.),2.)<.5?IV:LAPIS*1.5;
  else if(r<17.) k=r<14.?IV:r<15.?LAPIS:TURQ;
  else if(r<31.) k=mod(r,7.)<1.?LAPIS*1.2:mix(TURQ,YA,h12(vec2(r,3.))*.8);
  else if(r<34.) k=r<32.||r>32.5?IV:LAPIS;
  else if(r<44.){ vec2 q=mod(vec2(c.x,r-34.),vec2(4.,4.)); k=(q.x<2.)==(q.y<2.)?IV:LAPIS*1.1; }
  else if(r<49.) k=r<45.?IV:mix(TURQ,YA,.4);
  else if(r<52.) k=r<50.||r>50.5?IV:LAPIS;
  else if(r<66.) k=mod(r,7.)<1.?YA*.6:mix(TURQ*1.05,YA,h12(vec2(r,8.))*.8);
  else if(r<69.) k=r<67.||r>67.5?IV:TURQ;
  else if(r<80.){ vec2 q=vec2(u.x*22.,(y-69.)/11.); float a=islimi(q,1.05); k=mix(LAPIS*1.05,IV*1.08,a); k=mix(k,TURQ*1.3,islimi(q+vec2(.5,0.),.6)*(1.-a)*.9); joint*=.35; }
  else if(r<83.) k=r<81.||r>81.5?IV:LAPIS;
  else k=mod(c.x+r,4.)<1.?IV:TURQ;
  k*=mix(1.,.70+.6*h12(c+3.),glaze*mix(.5,1.,aa)); k*=1.-joint*.34; k=mix(vec3(dot(k,vec3(.3,.55,.15))),k,.92)*mix(vec3(1.),vec3(.74,.76,.98),glaze); return k; }
// Islam Khoja: brown brick alternates with bands of tile
vec3 khoja(vec2 u,out float glaze,out float joint){
  float p=u.y/15.5,L=1.42,s=u.y/L,i=floor(s),f=fract(s),b=mix(.86,.80,p); float N=72.; vec2 g=vec2(u.x*N,u.y*13.),c=floor(g),q=fract(g),w=fwidth(g);
  joint=(1.-smoothstep(.05,.2,min(min(q.x,1.-q.x),min(q.y,1.-q.y))))*clamp(1.-max(w.x,w.y),0.,1.);
  vec3 k=BR*vec3(1.30,.98,.72)*(.74+.42*h12(c)); glaze=0.; float z=(f-b)/(1.-b);
  if(u.y>13.05){ glaze=1.; k=mod(c.x+c.y,2.)<.5?TURQ:IV*.9; }
  else if(z>0.){ glaze=1.; if(z<.12||z>.88) k=IV*.8; else { k=mix(TURQ,LAPIS*1.5,step(1.5,mod(c.x+mod(i,2.)*2.,4.))*.75); joint*=.5; } k*=.75+.5*h12(c+9.); }
  k*=1.-joint*.4; return k; }
vec3 portal(vec2 p,vec3 o,out float glaze){ // o: half width, height, half width of the arch
  float m=o.x/1.6; glaze=1.; float e=min(o.x-abs(p.x),o.y-p.y), a=archD(p,o.z,o.y*.46,o.z*.75); vec3 k;
  if(e<.42*m){ float t=e/m; vec2 q=(o.y-p.y<o.x-abs(p.x))?vec2(p.x,t):vec2(p.y,t);
    k=LAPIS; if(t<.05||t>.375) k=TURQ*1.1; else if(t<.085||t>.34) k=IV; else k=mix(LAPIS*1.1,mix(IV,TURQ*1.5,step(.5,fract(q.x*1.6/m))*.55),islimi(vec2(q.x*3.2/m,(t-.085)/.255),1.25)); }
  else if(a<.17*m){ k=a<.045*m?TURQ*1.2:a<.08*m?IV:a<.14*m?LAPIS:GO*.7; }
  else { vec2 q=vec2(abs(p.x),p.y)*2.1/m; float s=islimi(q+vec2(.13,.2),1.); k=mix(LAPIS*.95,IV,s); k=mix(k,TURQ*1.5,islimi(q.yx*1.1+.37,.9)*(1.-s)); k=mix(k,GO,ch(length(fract(q+.5)-.5),.06)); }
  k*=.86+.28*h12(floor(p*9./m)); return k; }`;

const COLOR = /* glsl */`
 vec3 c=BR; float glaze=0.,joint=0.,hB=0.; vec3 emi=vec3(0.); float lampOn=smoothstep(11.8,15.4,uT)*(1.-smoothstep(20.4,22.6,uT)), k=floor(vK+.5), far=length(vW-cameraPosition), kq=smoothstep(34.,9.,far); vec3 aN=abs(vNo);
 vec2 dv=vec2(aN.x>aN.z?vW.z:vW.x,vW.y);
 if(k<1.5||k==11.||k==12.){ float q1=n2(vW.xz*.9+vW.y*1.7+vS*9.),q2=n2(dv*vec2(9.,3.)+vS*30.),q3=n2(dv*31.);
   c=mix(vec3(.50,.265,.115),vec3(.70,.405,.195),q1*.65+vS*.35); float q4=n2(dv*vec2(74.,58.)); c*=.80+.26*q2+(.30*(q3-.5)+.34*(q4-.5)*smoothstep(26.,8.,far))*kq; c*=1.-.30*kq*smoothstep(.74,.86,n2(dv*vec2(46.,11.)+5.));
   if(k<.5){ float l=abs(fract(dv.y*2.1+q1*.25)-.5); c*=1.-.16*(1.-smoothstep(.0,.05,l))*kq; c*=mix(.72,1.,smoothstep(0.,.45,vW.y)); float cell=n2(vec2(dv.x*6.5,dv.y*.6)); c*=1.-.09*smoothstep(.55,.9,cell); hB=q2*.012+q3*.011+q4*.005-.012*(1.-smoothstep(.0,.06,l)); }
   if(k==1.) c*=1.04;
   if(k>10.){ vec2 g=vec2(dv.x*7.,dv.y*15.); g.x+=mod(floor(g.y),2.)*.5; vec2 f=fract(g); float a=clamp(1.-max(fwidth(g.x),fwidth(g.y)),0.,1.); joint=(1.-smoothstep(.04,.14,min(f.y,min(f.x,1.-f.x)*.5)))*a; c=BR*(.8+.4*h12(floor(g)))*(1.-.4*joint); hB=-.012*joint; }
   if(k==12.){ emi=vec3(1.,.47,.15)*c*(1.1+3.6*lampOn)*exp(-max(vU.y,0.)*.55)*vC.x; } }
 else if(k==2.){ float t=n2(vec2(dv.x*34.,dv.y*2.5)); c=mix(vec3(.105,.052,.024),vec3(.24,.125,.056),t); hB=t*.006; }
 else if(k==3.){ vec2 q=vU*vec2(4.,5.),f=abs(fract(q)-.5); float p=max(ch(.40,f.x),ch(.40,f.y)); p=max(p,step(.44,max(abs(vU.x-.5),abs(vU.y-.5)))); float lampLit=smoothstep(vS*.62,vS*.62+.2,lampOn); c=mix(vec3(.06,.035,.02),vec3(.13,.07,.032),p); emi=vec3(1.,.50,.15)*(1.-p*.88)*lampLit*(4.2+2.4*vS)*(.72+.28*vU.y); }
 else if(k==4.) c=kalta(vU,glaze,joint);
 else if(k==5.) c=khoja(vU,glaze,joint);
 else if(k==6.){ float r=vU.x*36.; float q=abs(fract(r)-.5); vec2 g=vec2(vU.x*144.,vU.y*15.),f=fract(g); float a=clamp(1.-max(fwidth(g.x),fwidth(g.y)),0.,1.); joint=(1.-smoothstep(.05,.18,min(min(f.x,1.-f.x),min(f.y,1.-f.y))))*a; glaze=1.; c=mix(TURQ,vec3(.02,.40,.36),n2(vec2(r*.3,vU.y*2.)))*(.72+.5*h12(floor(g)))*(1.-.35*joint); c*=mix(.62,1.05,smoothstep(.5,.2,q)); hB=.03*sqrt(max(0.,1.-q*q*4.)); }
 else if(k==7.) c=portal(vU,vC,glaze);
 else if(k==8.){ c=mix(vec3(.055,.125,.022),vec3(.17,.29,.055),h12(floor(vC.xz*91.)+floor(vS*40.))); emi=c*vec3(1.,.72,.25)*lampOn*(.28+.5*exp(-vW.y*.9)); }
 else if(k==9.){ glaze=1.; c=vS<.35?TURQ*1.3:vS<.6?LAPIS*2.2:vS<.85?IV:YA*1.4; emi=c*.12; }
 else if(k==10.){ c=vec3(.95,.62,.22); }
 else if(k==13.){ vec2 q=vec2(vU.x,vU.y); float s=islimi(vec2(q.x,q.y),1.1); glaze=1.; c=mix(LAPIS*1.1,IV,s); float e=min(q.y,1.-q.y); c=e<.09?TURQ*1.1:e<.15?IV:c; }
 // the tiles stick on after the brick, with an uneven border
 vec2 cell=vec2(vU.x*(k==4.?75.:k==7.||k==13.?6.:36.),vU.y*(k==4.?9.:7.)); float o=vFr-1.-.5*h12(floor(cell)+2.)-1.7*n2(cell*vec2(.11,.16)+3.)-.5*n2(cell*.45), tiled=glaze*smoothstep(-.02,.22,o);
 if(glaze>.5){ vec2 g=vec2(vU.x*(k==7.||k==13.?7.:58.),vW.y*14.); g.x+=mod(floor(g.y),2.)*.5; vec2 f=fract(g); float m=(1.-smoothstep(.05,.17,min(f.y,min(f.x,1.-f.x)*.6)))*clamp(1.-fwidth(g.y),0.,1.); vec3 br=BR*(.75+.5*h12(floor(g)))*(1.-.45*m); c=mix(br,c,tiled); emi+=vec3(1.,.62,.25)*exp(-o*o*9.)*.40*step(.72,h12(floor(vW.xy*17.)+floor(vW.z*17.)))*step(vFr,vTt+1.6); glaze=tiled; }
 // the part that has just risen is covered with sand
 float yq=1.-smoothstep(.0,.95,vFr+(n2(dv*4.)-.5)*.5), dn=h13(floor(vW*34.)); vec3 sand=vec3(.50,.31,.135)*(.75+.5*dn); if(k==8.||k==9.) yq=0.;
 c=mix(c,sand,yq*.93); glaze*=1.-yq; emi*=1.-yq; emi+=vec3(1.,.40,.075)*(exp(-max(vFr,0.)*8.)*(.45+1.1*step(.62,dn))+exp(-max(vFr,0.)*2.2)*.16)*step(.5,1.-step(7.5,k)*step(k,9.5))*mix(1.,.10,step(.7,aN.y));
 // warm light of the street lamps on the walls
 float ch1=n2(vW.xz*.55+4.); emi+=c*vec3(1.,.47,.15)*lampOn*exp(-max(vW.y,0.)*1.05)*(.35+1.6*ch1*ch1)*(1.-aN.y)*1.7; if(k<1.5) emi+=c*vec3(.66,.29,.10)*lampOn*(1.-aN.y*.6)*smoothstep(10.6,8.6,vW.z);
 if(glaze>.01&&k!=9.) emi+=c*glaze*(k==4.?.09:.22);
 if(k>=4.&&k<=7.) emi+=c*vec3(1.,.55,.24)*uDusk*(.55*exp(-vW.y*.28)+.05);
 diffuseColor.rgb=c;`;

const addUniforms = (s, U) => {
  Object.assign(s.uniforms, U);
};
export function cityMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    addUniforms(s, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT; ${GROW_HEAD} varying vec3 vW,vNo,vC; varying vec2 vU; varying float vK,vS,vFr,vTt;`)
      .replace('#include <begin_vertex>', `${GROW} vW=transformed; vNo=normal; vC=aC; vU=vec2(uv.x,uv.y-cut); vK=aK; vS=aS; vFr=fr-transformed.y; vTt=aQ.z;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}${AIR}${PATTERN}`)
      .replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,k==4.?.62+.15*joint:.30+.2*joint,glaze); if(k==10.) roughnessFactor=.3;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=k==10.?.9:0.;')
      .replace('#include <normal_fragment_maps>', /* glsl */`{ float hh=hB-joint*glaze*.008; vec3 P=-vViewPosition,sx=dFdx(P),sy=dFdy(P),R1=cross(sy,normal),R2=cross(normal,sx); float D=dot(sx,R1); vec3 G=sign(D)*(dFdx(hh)*R1+dFdy(hh)*R2); normal=normalize(abs(D)*normal-G*kq*1.6+1e-7*normal); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi;')
      .replace('#include <opaque_fragment>', `outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>`);
  };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = (s) => { addUniforms(s, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT; ${GROW_HEAD}`).replace('#include <begin_vertex>', GROW); };
  return { m, d };
}
