// Patterns for the one shared material. w: the size of a pixel on the surface (far away a pattern turns into its average color)
export const KIND = {
  stone: 0, mosaic: 1, dome: 2, corrugation: 3, kraft: 4, innermost: 5, asphalt: 6, leaf: 7, wood: 8, paint: 9, metal: 10,
  water: 11, striped: 12, rope: 13, ray: 14, layDown: 15, glass: 16, satin: 17, walnut: 18, cardboard: 19, ceramic: 20, plaster: 21, trail: 22,
};

export const PATTERN = /* glsl */`
float cut(float e, float x, float w){ return 1.-smoothstep(e-w,e+w,x); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float fb2(vec2 p){ return n2(p)*.5+n2(p*2.1+3.7)*.27+n2(p*4.3+9.1)*.15+n2(p*8.7+1.3)*.08; }

// tiles with a plant ornament: 1 unit = 1 flower
vec4 mosaic(vec2 p, float w, float sh){
  vec2 g=fract(p)-.5, q=fract(p+.5)-.5; float r=length(g), a=atan(g.y,g.x), rq=length(q), aq=atan(q.y,q.x);
  vec3 blue=vec3(.012,.055,.24), open=vec3(.02,.27,.36), cream=vec3(.78,.68,.48), white=vec3(.85,.82,.72), yellow=vec3(.72,.26,.04);
  vec3 c=mix(blue,vec3(.015,.1,.36),sh);
  float v=abs(rq-.4-.035*sin(aq*4.)); c=mix(c,cream,cut(.018,v,w));
  float v2=abs(r-.43+.05*cos(a*4.)); c=mix(c,open,cut(.024,v2,w));
  vec2 b=abs(q)-vec2(.27); float lb=length(b*mat2(.707,-.707,.707,.707)*vec2(1.,2.3)); c=mix(c,open*1.7,cut(.1,lb,w));
  float pt=.25+.075*cos(a*8.); c=mix(c,white,cut(pt,r,w)); c=mix(c,vec3(.03,.2,.5),cut(pt*.68,r,w)); c=mix(c,yellow,cut(.105,r,w)); c=mix(c,white,cut(.045,r,w));
  float pq=.13+.05*cos(aq*6.); c=mix(c,cream,cut(pq,rq,w)); c=mix(c,yellow,cut(pq*.55,rq,w));
  float h=cut(pt,r,.05)*.5+cut(.02,v,.03)*.3;
  vec2 k=abs(fract(p*2.)-.5); float d=cut(.02,.5-max(k.x,k.y),w); c*=1.-.4*d;
  return vec4(mix(c,vec3(.12,.17,.27),smoothstep(.16,.5,w)),h*(1.-smoothstep(.1,.3,w)));
}
// edge of corrugated cardboard: x length, y layer (1 unit = 1 layer)
vec4 corrugation(vec2 p, vec2 w){
  float f=fract(p.y), q=abs(f-.5-.3*sin(p.x*105.)), a=max(cut(.1,q,w.y+.05),max(cut(.13,f,w.y),cut(.13,1.-f,w.y)));
  a=mix(a,.62,smoothstep(.01,.04,w.x)); return vec4(mix(vec3(.075,.036,.014),vec3(.66,.43,.22),a),a);
}`;


// every kind sets diffuseColor.rgb, slH (height), slR (roughness), slM (metal), slE (its own light).
// The noise is shared by all kinds: a kind only picks the coordinate, so the shader stays short and compiles fast.
export const CODE = /* glsl */`
int T=int(vT.x+.5); vec2 u=vQ, W=fwidth(vQ); float w=max(W.x,W.y); vec3 c=diffuseColor.rgb; float shadowP=1.;
vec2 b=vec2(0.), kp=T==5?u*1.1+7.:u, pf=u*3., pa=u*40., pb=u*90., pc=u, pd=u, ph=b;
if(T==0){ b=u*vec2(17.,34.); b.x+=.5*mod(floor(b.y),2.); ph=floor(b)+3.; pf=u*7.; pa=u*160.; }
else if(T==15){ b=u*21.; b.x+=.5*mod(floor(b.y),2.); ph=floor(b)+8.; pa=u*120.; }
else if(T==2){ b=vec2(u.x*56.,u.y*30.); ph=floor(b); }
else if(T==4||T==5){ pf=kp*1.7; pa=kp*vec2(9.,60.); pb=kp*vec2(38.,150.); pc=kp*2.3+4.; pd=kp*5.1+11.; ph=floor(kp*90.); }
else if(T==6){ pa=u*70.; ph=floor(u*260.); }
else if(T==1||T==20||T==7) pa=u*3.;
else if(T==8){ pa=u*vec2(46.,5.); pb=u*vec2(150.,9.); }
else if(T==11){ vec2 q=vP.xz*vec2(16.,11.); pa=q+uSpin.xy*.9; pb=q*2.1-uSpin.zw*.8+5.; pc=q*5.-uSpin.xy*1.3; }
else if(T==13) pa=vec2(fract(u.x*2.+u.y*vT.z)*9.,u.y*vT.z*7.+u.x*3.);
else if(T==17){ pa=vec2(u.y*26.,floor(u.x*3.)); pb=vec2(u.y*60.,u.x*3.); pc=u*130.; }
else if(T==18){ pa=vP.xy*6.+vP.z*vec2(5.,-4.); pb=vP.zy*13.+vP.x*vec2(9.,7.); }
else if(T==19) pa=u*9.;
else if(T==21){ pf=u*9.; pa=u*85.; pb=u*6.; }
float F=fb2(pf), A=n2(pa), Bn=n2(pb), Cn=n2(pc), Dn=n2(pd), Hh=h12(ph);
if(T==0||T==15){                                       // a cardboard wall in the color of sandstone; ground with printed stones
  vec2 f=abs(fract(b)-.5); float dv=T==0?1.:0., yo=1.-smoothstep(.01,.033,w);
  float ch=T==0?max(cut(.06,.5-f.x,.05+w*17.),cut(.09,.5-f.y,.05+w*34.))*(1.-smoothstep(.006,.02,w)):cut(.09,.5-max(f.x,f.y),.06+w*21.)*yo;
  c*=mix(.68,.74,dv)+mix(.4,.34,dv)*F+mix(.2,.16,dv)*Hh*yo; c*=1.-mix(.4,.3,dv)*ch; slH=-ch*mix(.003,.0016,dv)+F*.004*dv+A*.001; slR=.9;
  shadowP=mix(1.,mix(.5,1.,smoothstep(-.02,.13,vP.y)),dv); }
else if(T==1||T==20){ float ko=T==20?1.:0.; vec4 k=mosaic(u,w*mix(1.1,1.,ko),A); c*=mix(k.rgb*1.5,mix(k.rgb,vec3(.012,.05,.2),.12)*1.2,ko); slH=k.a*mix(.0016,.012,ko); slR=mix(.34,.2,ko); }
else if(T==2){
  float n=(1.-smoothstep(.4,1.1,w*56.)); vec2 f=abs(fract(b)-.5); float ch=max(cut(.07,.5-f.x,.05+W.x*56.),cut(.07,.5-f.y,.05+W.y*30.))*n;
  float d=abs(fract(u.x*14.+u.y*3.5)-.5), e=abs(fract(u.x*14.-u.y*3.5)-.5), r=min(.5-d,.5-e);
  c*=.6+.75*mix(.5,Hh,n); c=mix(c,vec3(.55,.4,.1),cut(.05,r,.03+w*7.)*.75*smoothstep(.95,.7,u.y)); c=mix(c,vec3(.02,.1,.35),cut(.05,abs(u.y-.16),.02)+cut(.02,abs(u.y-.27),.01)*.8); c*=1.-.35*ch; slH=-ch*.002; slR=.26; }
else if(T==3){ vec4 k=corrugation(u,W); c*=k.rgb*1.35; slR=1.; slH=k.a*.004*(1.-smoothstep(.01,.03,W.x)); }
else if(T==4||T==5){                                   // kraft paper: fibers, light creases, a trace of the corrugation below
  float t=A*.5+Bn*.5, g=abs(Cn-.5)*2., g2=abs(Dn-.5)*2., trail=smoothstep(.12,0.,g)*.5+smoothstep(.09,0.,g2)*.3, ic=T==5?1.:0.;
  vec3 k=vec3(.42,.235,.105)*(.78+.3*F+.17*t)*(1.-.05*trail); k=mix(k,vec3(.17,.08,.03),step(.975,Hh)*.35*(1.-smoothstep(.004,.02,w)));
  c*=k*(1.+.16*ic); slH=((g*.2+g2*.1)*.05+t*.0025+sin(kp.x*34.)*.0009)*(1.-.2*ic); slR=.8+.06*ic; }
else if(T==6){                                         // asphalt: x across, y along
  c=vec3(.052,.049,.047)*(.75+.5*A)*(.8+.5*Hh*(1.-smoothstep(.002,.008,w))); float cx=abs(u.x);
  float ch=max(cut(.0075,cx,W.x)*step(.45,fract(u.y*6.)),cut(.004,abs(cx-.152),W.x)); c=mix(c,vec3(.62,.58,.5),ch*.85); slH=A*.0012+Hh*.0006; slR=.75; }
else if(T==7){ c*=.75+.5*A; slR=.62; slE=c*.2; }
else if(T==8){ float t=A*.6+Bn*.4, d=cut(.035,.5-abs(fract(u.x*vT.z)-.5),.03+w*vT.z)*step(.5,vT.z); c*=.62+.6*t; c*=1.-.65*d; slH=t*.0012-d*.004; slR=.66; }
else if(T==9){ slR=.36; c*=.97+.06*A; }
else if(T==10){ slR=.42; slM=1.; c*=.8+.35*A; }
else if(T==11){ float a=A+Bn*.5+Cn*.22; c=mix(vec3(.008,.085,.1),vec3(.018,.15,.165),smoothstep(.4,1.4,a)); slH=a*.008; slR=.09; }
else if(T==12){ c=mix(vec3(.62,.06,.035),vec3(.78,.7,.56),step(.5,fract(u.x*vT.z))); c*=.85+.3*A; slH=Bn*.001; slR=.95; }
else if(T==13){ float d=sin(fract(u.x*2.+u.y*vT.z)*3.14159); c*=(.22+.95*d)*(.7+.6*A); slH=(d*.02+A*.004)*uIpH; slR=.85; }
else if(T==14){ slE=c*vT.z; c*=.2; slR=.5; }
else if(T==16){ slR=.09; }
else if(T==17){                                        // satin cloth
  vec2 q=vec2(u.x*1.4+.09*(A-.5),u.y); float z=abs(fract(q.x)-.5)*2., y=abs(fract(q.y*.75+.5*step(1.,mod(floor(q.x),2.)))-.5)*2., d=z*.8+y+.12*(Bn-.5);
  vec3 white=vec3(.75,.66,.5), k=mix(vec3(.01,.15,.19),white,cut(.98,d,.05)); k=mix(k,vec3(.5,.1,.025),cut(.74,d,.05)); k=mix(k,white,cut(.42,d,.05)); k=mix(k,vec3(.01,.12,.2),cut(.27,d,.05));
  c*=k; slH=(sin(u.y*260.)*.5+Cn)*.0022; slR=.72; }
else if(T==18){ float g=sqrt(abs(A-.5)*2.), h=abs(Bn-.5)*2.; c*=.45+.6*g+.25*h; slH=g*.06+h*.02; slR=.75; }
else if(T==19){ float t=cut(.07,abs(u.x-.5),.02+W.x), e=min(min(u.x,1.-u.x),min(u.y,1.-u.y)); c*=vec3(.46,.27,.13)*(.8+.35*A); c=mix(c,vec3(.6,.42,.24),t*.8); c*=mix(.72,1.,smoothstep(0.,.07,e)); slR=.8; shadowP=mix(.6,1.,smoothstep(-.02,.08,vP.y)); }
else if(T==21){ float y=abs(Bn-.5)*2.; c*=.72+.42*F; c*=1.-.25*smoothstep(.05,0.,y); slH=F*.006+A*.0016; slR=.95; shadowP=mix(.6,1.,smoothstep(-.02,.13,vP.y)); }
else if(T==22){ slE=vec3(.0,.62,.66)*uIz; c=vec3(.0,.3,.32); slR=.5; }
diffuseColor.rgb=c*shadowP;`;
