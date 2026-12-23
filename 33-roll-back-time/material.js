// One material for both rooms: they differ only by the kind number in the vertices, so the page opens fast.
// Mask: the old room is drawn to the left of the roll and inside the porthole, the new room everywhere else.
import * as THREE from 'three';
import { swap } from '../shared/utils.js';
import { NOISE, UN } from './noise.js';
import { EU, CURVE_GLSL } from './roll.js';
import { ROOM, WINDOW, PLACE } from './size.js';

const f = (x) => Number(x).toFixed(4), v4 = (...a) => `vec4(${a.map(f).join(',')})`;
export const U = {
  uG: { value: new Float32Array(10) },             // groups: 0 lying .. 1 standing
  uSun: { value: new THREE.Vector3(0, .4, -1) }, uQK: { value: new THREE.Color() }, uSky: { value: new THREE.Color() },
  uLamp: { value: new THREE.Vector4(0, 0, 0, 1) }, // left, right, chandelier, hidden light
  uGarden: { value: null },
};

const POP_START = `attribute vec4 aT; attribute vec2 aU; varying vec3 vWp; varying vec3 vP; varying vec2 vU; flat varying vec4 vT; uniform float uG[10]; uniform float uWind;`;
// pop-up book: an object rises from lying on the floor to standing while its base stays in place
const POP = `int gi=int(aT.z+.5); float pk=aT.z<-.5?1.:uG[gi]; vP=position; vU=aU; vT=aT;
  if(aT.x>10.5&&aT.x<11.5){ float w=aT.w; transformed+=vec3(sin(uWind*1.7+w*40.),sin(uWind*2.3+w*23.)*.6,cos(uWind*1.3+w*31.))*.011; }
  float ps=1., pc=0.; if(gi==9){ transformed.y=4.40+(transformed.y-4.40)*mix(.03,1.,pk); } else if(aT.z>.5){ ps=max(sin(pk*1.5708),.012); pc=cos(pk*1.5708)*smoothstep(0.,.45,pk); transformed.z+=transformed.y*pc*.9; transformed.y*=ps; }`;

export function depthMat() {   // for the shadows: they rise together with the objects
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U, { uWind: EU.uWind }); sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\n' + POP_START), '#include <begin_vertex>', '#include <begin_vertex>\n' + POP); };
  m.customProgramCacheKey = () => 'shadow-33'; return m;
}

const PATTERN = `
  int T=int(vT.x+.5); vec3 q=vP; float uz=length(vViewPosition), px=length(fwidth(vP)); float h=0., rg=.85, mt=0., sheen=0.; vec3 em=vec3(0.);
  #define FD(k) (1.-smoothstep(.15,.6,px*(k)))
  vec3 ka=vec3(0.), kb=ka, kc=ka; vec2 tx=vec2(0.); float tb=0.;
  if(T==0){ ka=q*.95; kb=q*3.7+9.; kc=q*30.; }
  else if(T==1){ ka=q*.8+3.; kb=q*4.3; kc=q*46.; }
  else if(T==2){ ka=q*1.2+5.; kb=q*vec3(1.3,8.,8.); kc=q*vec3(9.,60.,60.); }
  else if(T==3){ ka=q*.7; kb=q*11.; kc=q*60.; }
  else if(T==4){ float e=.145, k=floor(q.z/e), x=q.x+h12(vec2(k,3.7))*9.; tx=vec2(fract(q.z/e),fract(x/1.9)); tb=h12(vec2(k,floor(x/1.9)*3.1+1.7)); ka=vec3(x*.55+tb*7.,q.z*3.+tb*19.,1.); kb=vec3(x*1.3,q.z*26.,tb*9.); kc=vec3(x*6.,q.z*170.,tb*5.); }
  else if(T==5){ vec3 a=vT.w<.5?q.xyz:vT.w<1.5?q.yxz:q.zyx; ka=a*vec3(.6,3.,3.); kb=a*vec3(1.6,22.,22.); kc=a*vec3(7.,120.,120.); }
  else if(T==7){ ka=q*1.1; kb=q*22.; kc=q*vec3(150.,40.,150.); }
  else if(T==9){ ka=q*6.; kb=q*26.; kc=q*140.; }
  else if(T==12){ ka=q*5.; kb=vec3(vU*vec2(40.,40.),1.); kc=vec3(vU*vec2(30.,200.),2.); }
  else if(T==13){ ka=q*vec3(20.,5.,20.); kb=q*vec3(60.,14.,60.); kc=q*90.; }
  else { ka=q*2.6; kb=q*17.; kc=q*190.; }
  float A=fb3(ka), Bn=fb3(kb), Cn=n3(kc); vec3 al=diffuseColor.rgb;
  float Dn=0., En=0.; if(T<3){ Dn=fb3(T==2?q*vec3(5.,17.,17.)+3.:q*15.+Bn); En=n3(T==0?vec3(q.xz*4.4,q.y*.7):q*1.7+17.); }
  if(T==0){ // old plaster: peeled areas, edges of layers, stains
    float low=1.-smoothstep(.1,2.2,q.y), m=A+.24*(Bn-.5)+.13*(Dn-.5)+.06*low, e=.004+px*.35, d=smoothstep(.523-e,.523+e,m), d2=smoothstep(.588-e,.588+e,m), dh=smoothstep(.505-e,.54+e,m);
    al=vec3(.80,.745,.665)*(.72+.34*Bn+.24*Dn); vec3 tag=vec3(.55,.505,.445)*(.55+.55*Bn+.45*Dn); al=mix(al,tag,d); al=mix(al,vec3(.42,.39,.35)*(.6+.9*Dn),d2*.75);
    al*=1.-.34*smoothstep(.500,.520,m)*(1.-d)*smoothstep(.35,.6,Dn); al+=.09*d*(1.-smoothstep(.527,.538,m));
    al*=mix(1.,.80,smoothstep(.55,.95,En)*.8); h=-dh*.012-smoothstep(.57-e,.605+e,m)*.008+Bn*.010+Dn*.011; rg=.95; }
  else if(T==1){ // concrete floor: thin cracks, stains, dusty areas
    vec2 u=q.xz*.62+vec2(Bn,Dn)*.20+vec2(A,-A)*.7, y1=crack2(u); float qa=smoothstep(.3,.7,En), k=(1.-smoothstep(.0,.010+px*.75,y1.x))*mix(.25,1.,qa)*min(1.,.012/(px+.002)), k2=(1.-smoothstep(0.,.006+px*1.3,abs(Bn-.47)))*smoothstep(.50,.66,A)*min(1.,.010/(px+.002));
    al=vec3(.50,.472,.432)*(.42+.50*Bn+.50*Dn+.34*(A-.4)); al*=1.-.55*k-.38*k2; al*=1.-.30*smoothstep(.56,.72,A); al+=.045*smoothstep(.62,.75,Bn); h=-k*.003*FD(40.)+Bn*.012+Dn*.010; rg=.66+.3*Bn; sheen=.22*(1.-k); }
  else if(T==2){ // concrete with the marks of the formwork
    float e=.42, w=abs(vU.y)/e, j=abs(fract(w)-.5)*2.; j=smoothstep(.965-px*1.4,.99,j)*(vT.w>.5?0.:1.)*(.35+.65*smoothstep(.35,.6,Dn)); float s=h12(vec2(floor(w),2.)); al=vec3(.64,.595,.53)*(.50+.45*Bn+.42*Dn)*(.92+.14*s); float md=A+.2*(Bn-.5)+.08*(Dn-.5), d=smoothstep(.533-px*.3,.545+px*.3,md); al=mix(al,vec3(.47,.435,.385)*(.55+.9*Dn),d*.85); al*=1.-.40*j; h=-j*.005*FD(20.)+Bn*.010+Dn*.010-smoothstep(.52-px*.3,.56+px*.3,md)*.006; rg=.95; }
  else if(T==3){ al*=.95+.10*A; h=Bn*.0016+Cn*.0003*FD(60.); rg=.9; }
  else if(T==4){ float g=sin((A*5.+q.z*7.)*9.)*.5+.5; vec2 c=vec2(min(tx.x,1.-tx.x)*.145,min(tx.y,1.-tx.y)*1.9); float ch=min(c.x,c.y), y=smoothstep(0.,.0035+px*.9,ch);
    al=mix(vec3(.29,.155,.068),vec3(.62,.375,.185),.30*g+.42*Bn+.28*Cn*FD(60.)+.05); al*=mix(.74,1.2,tb); al*=mix(1.-.65*min(1.,.005/(px+.001)),1.,y); h=y*.002+Bn*.0012; rg=.36+.14*Bn; sheen=y; }
  else if(T==5){ float g=sin(A*46.)*.5+.5; al*=.52+.36*Bn+.36*g*.6+.25*Cn*FD(90.); h=Bn*.003+Cn*.0006*FD(90.); rg=.55; }
  else if(T==6){ float w=(sin(q.x*520.)*sin((q.y+q.z)*520.))*.5+.5; al*=.84+.18*A+.12*Bn+.1*(w-.5)*FD(170.); h=w*.0012*FD(170.)+Bn*.003; rg=.96; }
  else if(T==7){ float z=q.z*26., r=floor(z), u=fract(z)-.5, x=fract(q.x*17.+mod(r,2.)*.5)-.5; float f1=FD(26.), b=sqrt(max(1.-u*u*3.4,0.))*(1.-.9*x*x); b=mix(.72,b,f1); al*=(.42+.68*b)*(.82+.3*Cn)*(.86+.3*A); h=b*.012*f1; rg=.98; }
  else if(T==8){ float r=abs(sin(vU.x*3.14159)), tk=vT.w>.5?mix(.92,.50,smoothstep(.1,1.,abs(q.y-2.94)/.32)):1.; al*=.86+.22*Bn; float L=vT.w>.5?uLamp.z:q.x<0.?uLamp.x:uLamp.y; em=al*L*tk*(.40+.60*smoothstep(.0,.55,r))*(.85+.3*Bn); rg=.8; h=smoothstep(0.,.3,r)*.002; }
  else if(T==9){ float s=smoothstep(.62,.8,Cn); al*=.72+.5*Bn; al*=1.-.35*s*vT.w; h=Bn*.004-s*.0015*vT.w; rg=.78-.25*(1.-vT.w); }
  else if(T==10){ al*=.8+.4*Bn; mt=.55; rg=.42; }
  else if(T==11){ float e=1.-smoothstep(.0,.13,abs(vU.x)); al*=.72+.55*vT.w; al*=1.+.35*e; rg=.48; }
  else if(T==12){ float k=vU.y*21., r=floor(k), v=abs(fract(k)-.5)*2., u=vU.x*92.+mod(r,2.)*.5, a=abs(fract(u)-.5)*2.; float b=sqrt(max(1.-v*v,0.))*(.45+.55*sqrt(max(1.-a*a,0.))); b=mix(.55,b,FD(15.)); al*=(.16+1.05*b)*(.72+.5*Cn)*(.85+.3*A); h=b*.016*FD(15.); rg=.72; }
  else if(T==13){ al*=.55+.9*Bn; h=Bn*.006; rg=.9; }
  diffuseColor.rgb=al;`;

const BRIGHT_START = `
  varying vec3 vWp; varying vec3 vP; varying vec2 vU; flat varying vec4 vT; uniform vec3 uSun,uQK,uSky; uniform vec4 uLamp; uniform float uG[10]; uniform float uWind,uEvening; uniform sampler2D uGarden;
  ${NOISE} ${CURVE_GLSL}
  vec2 crack2(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++){ vec2 g=vec2(x,y), o=vec2(h12(i+g),h12(i+g+19.7)); float d=length(g+o-f); if(d<a){ b=a; a=d; id=o.x; } else if(d<b) b=d; } return vec2(b-a,id); }
  vec3 bump(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp), r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }
  const vec4 DR=${v4(-WINDOW.x, WINDOW.y0, WINDOW.x, WINDOW.y1)};
  float rhombus(vec2 w, float s){ vec2 a=smoothstep(DR.xy-s,DR.xy+s,w)*(1.-smoothstep(DR.zw-s,DR.zw+s,w)); vec2 g=(w-DR.xy)/(DR.zw-DR.xy)*vec2(${f(WINDOW.column)},${f(WINDOW.row)}), e=abs(fract(g+.5)-.5)*(DR.zw-DR.xy)/vec2(${f(WINDOW.column)},${f(WINDOW.row)}); vec2 m=mix(vec2(1.),smoothstep(vec2(.028-s),vec2(.028+s),e),min(1.,.05/(s+.02))); return a.x*a.y*m.x*m.y; }
  // sun from the window: shadows of the frame and the leaves, softer with distance
  float sun(vec3 P){ vec3 s=uSun; float t=(${f(ROOM.ZB)}-P.z)/s.z; vec2 w=P.xy+s.xy*t; float y=.012+t*.012; float m=rhombus(w,y); if(m<.002) return 0.; vec3 k=vec3(w*2.1+vec2(sin(uWind*.34),cos(uWind*.51))*.07,uWind*.05); float b=n3(k)*.62+n3(k*2.7+4.)*.38; return m*mix(.16,1.,smoothstep(.36,.58,b)); }
  float sky(vec3 P, vec3 N){ float s=0.; for(int i=0;i<3;i++){ vec3 d=vec3((float(i)-1.)*1.35,1.75,${f(ROOM.ZB)})-P; float r=dot(d,d); vec3 l=d/sqrt(r); s+=max(dot(N,l),0.)*max(-l.z,0.)*3./(r+.35); } return s; }
  float lamp(vec3 P, vec3 N, vec3 L, float soft){ vec3 d=L-P; float r=dot(d,d); return max(dot(N,d/sqrt(r))*(1.-soft)+soft,0.)/(r+.12); }
  float boxS(vec2 p, vec2 c, vec2 b, float r){ vec2 e=abs(p-c)-b+r; float d=length(max(e,0.))+min(max(e.x,e.y),0.)-r; return exp(-max(d,0.)*5.5); }`;
const J = PLACE, disc = (j) => `vec2(${f(j.x)},${f(j.z)}),vec2(${f(j.r)}),${f(j.r)}`;
const BASE_OF = `if((T==4||T==7)&&!worn){ vec2 g=vWp.xz; float o=0.; float zc=${f((J.sofa.z0 + J.sofa.z1) / 2)}, zb=${f((J.sofa.z1 - J.sofa.z0) / 2)};
  o=max(o,uG[1]*boxS(g,vec2(1.43,zc),vec2(.72,zb),.1)); o=max(o,uG[2]*boxS(g,vec2(0.,zc),vec2(.72,zb),.1)); o=max(o,uG[3]*boxS(g,vec2(-1.43,zc),vec2(.72,zb),.1));
  o=max(o,.9*uG[4]*boxS(g,${disc(J.table)})); o=max(o,.85*uG[5]*boxS(g,${disc(J.lampRight)})); o=max(o,.85*uG[6]*boxS(g,${disc(J.lampLeft)})); o=max(o,.85*uG[7]*boxS(g,${disc(J.tree)})); o=max(o,.9*uG[8]*boxS(g,${disc(J.pouf)}));
  if(T==4){ vec2 gl=vec2(${f(J.carpet.x)},${f(J.carpet.z)}), gb=vec2(${f(J.carpet.w / 2)},${f(J.carpet.d / 2)}); vec2 e=abs(g-gl)-gb; o=max(o,.5*exp(-max(max(e.x,e.y),0.)*26.)); }
  ao*=1.-.72*o; }`;

export function roomMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, EU, U, { uN: UN });
    let v = sh.vertexShader;
    v = swap(v, '#include <common>', '#include <common>\n' + POP_START);
    v = swap(v, '#include <begin_vertex>', '#include <begin_vertex>\n' + POP);
    v = swap(v, '#include <defaultnormal_vertex>', `float psN=1., pcN=0.; if(aT.z>.5&&aT.z<8.5){ float a=uG[int(aT.z+.5)]*1.5708; psN=max(sin(a),.012); pcN=cos(a)*.9*smoothstep(0.,.707,a); } objectNormal=normalize(vec3(objectNormal.x,(objectNormal.y-pcN*objectNormal.z)/psN,objectNormal.z)+vec3(0.,1e-5,0.));\n#include <defaultnormal_vertex>`);
    v = swap(v, '#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.vertexShader = v;
    let k = sh.fragmentShader;
    k = swap(k, '#include <common>', '#include <common>\n' + BRIGHT_START);
    k = swap(k, '#include <color_fragment>', `
      vec2 eq=gl_FragCoord.xy*uQ.xy+uQ.zw; vec4 eg=curve(eq.y); float td=distance(eq,uPorthole.xy)-uPorthole.z; bool insideT=td<0.&&uPorthole.z>.002, worn=eq.x<edgeX(eg)||insideT;
      if((vT.y<.5&&worn)||(vT.y>.5&&vT.y<1.5&&!worn)) discard;
      #include <color_fragment>
      ${PATTERN}`);
    k = swap(k, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rg,.05,1.);');
    k = swap(k, '#include <metalnessmap_fragment>', 'float metalnessFactor=mt;');
    k = swap(k, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bump(normal,-vViewPosition,h);');
    // sunlight passes through the window; shadows of the new objects do not fall on the old room
    let L = THREE.ShaderChunk.lights_fragment_begin;
    L = swap(L, 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
      `float qs=sun(vWp); directLight.color*=qs*(worn?vec3(.60,.60,.58):vec3(1.)); if(!worn&&qs>.002) directLight.color*=getShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[i]);`);
    k = swap(k, '#include <lights_fragment_begin>', L);
    k = swap(k, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      vec3 wn=inverseTransformDirection(normal,viewMatrix), gn=inverseTransformDirection(nonPerturbedNormal,viewMatrix); float ao=1.;
      { // concave corners are darker
        float dz=vWp.z-(${f(ROOM.ZB)}), dw=${f(ROOM.W)}-abs(vWp.x), dy=vWp.y, dt=(${f(ROOM.APEX)}-abs(vWp.x)*${f((ROOM.APEX - ROOM.EAVE) / ROOM.W)}-vWp.y)*.83;
        ao*=1.-.42*exp(-max(dz,0.)*2.6)*(1.-abs(gn.z)); ao*=1.-.38*exp(-max(dw,0.)*2.6)*(1.-abs(gn.x)); ao*=1.-.42*exp(-max(dy,0.)*2.8)*(1.-abs(gn.y)); ao*=1.-.36*exp(-max(dt,0.)*2.4)*(1.-abs(dot(gn,vec3(-sign(vWp.x)*.55,-.834,0.)))); }
      ${BASE_OF}
      vec3 iE; float os=sky(vWp,wn); float top=wn.y*.5+.5;
      if(worn){ iE=uSky*(os*1.06+.27+.11*top); }
      else { vec3 il=vec3(1.,.66,.36); iE=uSky*(os*.62+.07)+mix(vec3(.33,.245,.165),vec3(.19,.115,.062),uEvening)*(.9+.35*(1.-top));
        iE+=il*(uLamp.x*.72*lamp(vWp,wn,vec3(${f(J.lampLeft.x)},.92,${f(J.lampLeft.z)}),.18)+uLamp.y*.72*lamp(vWp,wn,vec3(${f(J.lampRight.x)},.92,${f(J.lampRight.z)}),.18)+uLamp.z*2.5*lamp(vWp,wn,vec3(0.,${f(J.chandelier.y)},${f(J.chandelier.z)}),.12));
      }
      if(T==3){ float g=vU.x; iE+=vec3(1.,.60,.27)*uLamp.w*(1.9*exp(-g*9.)+.52*exp(-g*2.1)); }
      if(T==11) iE+=uSky*vec3(.30,.34,.16)+vec3(.35,.34,.12)*os;
      // the soft shadow of the roll and of the porthole ring
      float kq=1./sqrt(1.+eg.w*eg.w), rd=(eq.x-eg.x)*kq, so=1.;
      if(vT.y<1.5||true){ if(!worn) so*=1.-.78*exp(-max(rd-eg.y*.75,0.)/(uM*(.05+.10*smoothstep(0.,.1,eg.y))))*step(.004,eg.y); else if(!insideT) so*=1.-.66*exp(-max(-rd-eg.y*.7,0.)/(uM*.065))*step(.004,eg.y)*smoothstep(2.2,4.6,eg.z);
        if(uPorthole.z>.002){ if(insideT) so*=1.-.6*exp(td/(uPorthole.w*.10)); else { float d2=distance(eq,uPorthole.xy+vec2(.01,-.03)*uPorthole.w)-uPorthole.z*1.2; so*=1.-.62*exp(-max(d2,0.)/(uPorthole.w*.13))*smoothstep(0.,.25,uPorthole.z/uPorthole.w); } } }
      if(vT.y>1.5) so=mix(1.,so,.55);
      irradiance+=iE*3.14159;`);
    k = swap(k, '#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao*so; reflectedLight.directDiffuse*=so; reflectedLight.directSpecular*=so*(sheen>0.?.55:1.); reflectedLight.indirectSpecular*=ao*so*(T==4||T==1?.2:.6);
      if(sheen>0.){ // reflections of the window and the wall on the floor
        vec3 V=normalize(vWp-cameraPosition), n=normalize(vec3(wn.x*.28,wn.y,wn.z*.28)), R=reflect(V,n); float t=(${f(ROOM.ZB)}-vWp.z)/min(R.z,-.02); vec3 H=vWp+R*t; float s=.035+t*.045, F=.045+.75*pow(1.-max(dot(-V,n),0.),4.);
        vec3 dv=textureLod(uGarden,vec2((H.x+2.6)/5.2,(H.y-.2)/3.),2.5+t*.35).rgb*uSky*1.5; vec3 yo=worn?uSky*.30:mix(vec3(.40,.27,.15),vec3(.30,.16,.07),uEvening); vec3 ref=mix(yo*(H.y>3.2?.6:1.),dv,rhombus(H.xy,s));
        if(!worn){ float td2=(.1-vWp.z)/min(R.z,-.02); vec3 K=vWp+R*td2; float dk=(1.-smoothstep(2.05,2.3,abs(K.x)))*(1.-smoothstep(.62,.95,K.y))*step(0.,td2); int sg=K.x>.72?1:K.x<-.72?3:2; ref=mix(ref,vec3(.20,.125,.07),dk*uG[sg]); }
        reflectedLight.indirectSpecular+=ref*F*sheen*so*(1.-rg*.5); }`);
    k = swap(k, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em;');
    sh.fragmentShader = k;
  };
  m.customProgramCacheKey = () => 'room-33'; return m;
}
