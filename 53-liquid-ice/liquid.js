// The water: a ball (ball.js) -> two capsules and a drop -> two ice fields and a button. One distance field, two refractions, spread colors
import * as THREE from 'three';
import { NOISE_LITE } from './sky.js';
import { CAUSTICS, SURROUNDINGS } from './lake.js';
import { ballMaterial, RIM } from './ball.js';

export const SPLASHES = 9;   // thin splashes and the drops at their ends
export function buildLiquid({ Q, cubeU, tFrost }) {
  const V3 = () => new THREE.Vector3(), U = { ...cubeU, tFrost: { value: tFrost }, uP: { value: [V3(), V3(), V3()] }, uH: { value: [V3(), V3(), V3()] }, uR: { value: V3() }, uT: { value: Array.from({ length: SPLASHES }, () => new THREE.Vector4(0, -50, 0, .01)) }, uA: { value: Array.from({ length: SPLASHES }, () => new THREE.Vector4(0, -50, 0, 0)) }, uSplash: { value: 0 }, uThin: { value: 0 }, uHeavy: { value: 0 },
    uBlend: { value: 0 }, uFlat: { value: 0 }, uAmp: { value: .03 }, uIce: { value: 0 }, uRime: { value: 0 }, uCobalt: { value: 0 }, uCrack: { value: 0 }, uPress: { value: 0 }, uFocus: { value: 0 }, uBall: { value: 0 }, uRipple: { value: 0 }, uMin: { value: V3() }, uMax: { value: V3() }, uPix: { value: .001 }, uTint: { value: new THREE.Color(1, 1, 1) } };
  const STEPS_OUT = Q.lite ? 44 : 72, STEPS_IN = Q.lite ? 16 : 26;
  // piece: a broken piece. Its ray travels in the resting pose of the piece, so at first it looks the same as whole ice; what it reflects is seen from its real place
  const make = (piece) => new THREE.ShaderMaterial({ side: piece ? THREE.FrontSide : THREE.BackSide, transparent: true, depthWrite: true, uniforms: U,
    vertexShader: piece ? 'attribute float aWall; uniform vec3 uP[3]; varying vec3 w,vNorm,vEye; varying float vWall; void main(){ w=position+vec3(0.,uP[2].y+.85,0.); vNorm=normal; vWall=aWall; vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(w,1.); }'
      : 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D tFrost; uniform vec3 uP[3],uH[3],uR,uMin,uMax,uTint; uniform vec4 uT[${SPLASHES}],uA[${SPLASHES}]; uniform float uBlend,uFlat,uAmp,uIce,uRime,uCobalt,uCrack,uPress,uFocus,uPix,uSplash,uThin,uHeavy; uniform mat4 projectionMatrix;
    ${CAUSTICS} ${NOISE_LITE} ${SURROUNDINGS} ${RIM}
    ${piece ? 'varying vec3 vNorm,vEye; varying float vWall; uniform mat4 modelMatrix; vec3 around(vec3 o,vec3 v,float l){ return surroundings((modelMatrix*vec4(o,1.)).xyz,normalize(mat3(modelMatrix)*v),l); }' : 'vec3 around(vec3 o,vec3 v,float l){ return surroundings(o,v,l); }'}
    float smoothMin(float a,float b,float k){ if(k<.002) return min(a,b); float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*h*k*.1666; }
    float slab(vec3 p,vec3 H,float R){ vec3 q=abs(p)-H; float e=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-R; if(uFlat<.001) return e;
      vec2 a=abs(p.xy)-H.xy; float d2=length(max(a,0.))+min(max(a.x,a.y),0.)-R; float r=.13; vec2 b=vec2(d2+r,abs(p.z)-.25+r); float f=length(max(b,0.))+min(max(b.x,b.y),0.)-r; return mix(e,f,uFlat); }
    vec3 shift(vec3 p){ if(uAmp<.0005) return p; float a=uPhase; return p+uAmp*vec3(sin(p.y*2.3+a*5.)+.5*sin(p.z*3.7+p.y*1.9-a*8.),sin(p.x*2.1-a*6.+p.z*1.3)+.55*sin(p.x*4.3+a*9.),sin(p.x*2.7+p.y*2.9+a*7.)); }
    float field(vec3 p0){ vec3 p=shift(p0); float d=slab(p-uP[0],uH[0],uR.x); d=smoothMin(d,slab(p-uP[1],uH[1],uR.y),uBlend); d=smoothMin(d,slab(p-uP[2],uH[2],uR.z),uBlend);
      for(int i=0,N=uSplash>.5?LOOP(${SPLASHES}):0;i<N;i++){ if(uT[i].w<.012) continue; float e=length(p-uT[i].xyz)-uT[i].w; if(uA[i].w>.004){ vec3 ba=uT[i].xyz-uA[i].xyz,pa=p-uA[i].xyz; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); pa.y-=sin(h*3.14159)*.10*clamp(ba.y*7.,-1.,1.); e=smoothMin(e,length(pa-ba*h)-uA[i].w*(mix(1.5,.34,sqrt(h))+.18*sin(h*13.+float(i))),.09); } d=smoothMin(d,e,.13); } return d; }
    vec3 corner(int i){ return 2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.; }
    void main(){ ${piece ? 'vec3 o=vEye,d=normalize(w-o),sunHere=normalize(uSun*mat3(modelMatrix)); float t=length(w-o),tE=t+1.1; bool wall=vWall>.5&&field(w)<0.;'
      : 'vec3 o=cameraPosition,d=normalize(w-o),sunHere=uSun; vec3 a=(uMin-o)/d,b=(uMax-o)/d,mn=min(a,b),mx=max(a,b); float t=max(max(mn.x,max(mn.y,mn.z)),.01),tE=min(mx.x,min(mx.y,mx.z)); const bool wall=false; if(tE<t) discard;'}
      float nearest=1e3,tY=t; bool hit=false;
      // the ray: f=0 is the outer surface, f=1 is the way out (one loop, so the shader builds faster)
      float ior=mix(1.33,1.12,uThin),s=.04; vec3 p,n,n2,d1,p2;
      for(int f=0;f<LOOP(2);f++){ vec3 x=f==0?o:p,v=f==0?d:d1; float T=f==0?t:s,sg=f==0?1.:-1.;
        for(int i=0,N=f==0?LOOP(${STEPS_OUT}):LOOP(${STEPS_IN});i<N;i++){ float h=sg*field(x+v*T);
          if(f==0){ float k=h/(T*uPix); if(k<nearest){nearest=k;tY=T;} if(h<.0004*T){hit=true;T+=wall?0.:h;break;} T+=max(h*.86,.009); if(T>tE) break; } else { if(h<.003) break; T+=max(h,.012); } }
        if(f==0){ if(!hit&&nearest>1.) discard; t=hit?T:tY; T=t; } else s=T;
        vec3 y=x+v*T,g=vec3(0.); for(int i=0;i<LOOP(4);i++){ vec3 e=corner(i); g+=e*field(y+e*.0025); }
        g=${piece ? 'f==0&&wall?vNorm:' : ''}normalize(g);
        if(f==0){ p=y; n=g; if(dot(n,d)>0.) n=normalize(n-d*dot(n,d)*1.02); vec3 nb=n; if(uIce>.01) nb=normalize(n+uIce*.05*vec3(n3(p*9.)-.5,n3(p*9.+5.)-.5,0.)); d1=refract(d,nb,1./ior); } else { p2=y; n2=-g; } }
      float al=hit?1.:mix(1.,.5,smoothstep(0.,1.,nearest)), nv=max(dot(-d,n),0.);
      // which part: 0/1 is a field, 2 is the button
      float dq=slab(shift(p)-uP[2],uH[2],uR.z), dm=min(slab(shift(p)-uP[0],uH[0],uR.x),slab(shift(p)-uP[1],uH[1],uR.y)); float tg=smoothstep(.06,-.02,dq-dm)*uCobalt;
      int m=abs(p.y-uP[0].y)<abs(p.y-uP[1].y)?0:1; vec3 L=p-uP[m]; vec3 HH=uH[m]; float rr=m==0?uR.x:uR.y; if(dq<dm){ L=p-uP[2]; HH=uH[2]; rr=uR.z; }
      float dd=length(max(abs(L.xy)-HH.xy,0.))+min(max(abs(L.x)-HH.x,abs(L.y)-HH.y),0.)-rr, ddw=dd+.016*sin(L.x*6.3+float(m)*2.+1.)+.05*(n3(vec3(L.xy*4.5,3.))-.5), inside=smoothstep(-.12,-.19,ddw);
      vec3 c=vec3(0.); float rq=min(sqrt(max(1.-nv*nv,0.)),1.); vec3 et=ior+vec3(-1.,0.,1.)*mix(.011,.004+.017*rq*rq*rq,uHeavy); vec3 dr=refract(d1,n2,et.x),dg=refract(d1,n2,et.y),db=refract(d1,n2,et.z);
      if(dot(dg,dg)<.01){ dr=dg=db=reflect(d1,n2); } if(dot(dr,dr)<.01) dr=dg; if(dot(db,db)<.01) db=dg;
      if(uHeavy>.001){ dr=normalize(mix(dr,tilted(dr),uHeavy)); dg=normalize(mix(dg,tilted(dg),uHeavy)); db=normalize(mix(db,tilted(db),uHeavy)); } float lv=max(uIce*2.2*max(inside,tg),max(0.,log2(1100.*t*uPix/uR.x)-mix(.8,1.35-1.5*rq*rq*rq*rq,uHeavy))); lv=max(lv,1.2*uHeavy); vec3 R=reflect(d,n),rf; for(int i=0;i<LOOP(4);i++){ vec3 g=around(i<3?p2:p,i==0?dr:i==1?dg:i==2?db:R,i<3?lv:0.); if(i<3) c[i]=g[i]; else rf=g; }
      vec3 og=c; c*=mix(vec3(1.),vec3(.80,.93,1.0),clamp(s*.28,0.,1.)); c=mix(c,c*vec3(.93,.98,1.05)+vec3(.01,.03,.05),.6);
      // web of light inside, and a rainbow at the edge
      float ck=1.-nv, oq=.5+.5*sin(L.x*5.+uPhase*7.); vec3 Kc=causticColor(p2.xy*1.25+n2.xy*.7,.05); c=mix(c,c*vec3(.22,.42,.80)+vec3(.0,.015,.07),smoothstep(.42,.80,ck)*.80*mix(1.-uThin*.55,.5,uIce)); c+=Kc*vec3(1.1,1.1,1.05)*(.04+.45*smoothstep(.45,.95,ck))*(1.-uIce*.75);
      float F=mix(.022+.978*pow(ck,4.6),.02+.75*pow(ck,4.2),uHeavy), sy=max(uThin,uHeavy);
      // while liquid: thin water with curled bright edges
      // uHeavy: when the ball starts to split it has the rim from ball.js, then it turns into the look of a capsule
      if(sy>.01){ float o1=uHeavy/max(uThin+uHeavy,.001); vec2 h=(n-d*dot(n,d)).xy; float luma=dot(og,vec3(.3,.5,.2)), K=o1>.01?caustic(vec2(h.x*1.5+.25*h.y,h.y*3.4+h.x*h.x*1.3)*1.5+3.):0.; og=max(og+(og-luma)*.10,0.); og=mix(og,og*og*(1.65-.65*og),.40)*vec3(.90,.98,1.04)*mix(vec3(1.),vec3(.30,.52,.86),smoothstep(.70,.97,rq)*.85);
        vec3 v=rim(mix(c*vec3(.90,.98,1.03),og,o1),rq,o1>.35?atan(h.y,h.x):L.x*1.5+(L.y>0.?0.:2.2)+float(m)*1.7,smoothstep(0.,.35,abs(o1-.35))*smoothstep(mix(.55,.60,o1),mix(.72,.74,o1),rq));
        v+=mix(Kc*Kc*vec3(.9,1.,1.1)*(.25+.5*smoothstep(.15,.4,abs(L.y))),vec3(1.,1.08,1.15)*K*K*1.25*smoothstep(.02,.35,h.y)*smoothstep(1.,.75,rq)+Kc*.10*smoothstep(.2,-.6,h.y),o1); c=mix(c,v,min(uThin+uHeavy,1.)); }
      // frozen: milky blue inside, clear at the edges
      float dv=fb3(vec3(L.xy*2.2,float(m)*3.+7.));
      vec3 milk=mix(vec3(.50,.76,.98),vec3(.86,.95,1.02),clamp(.35+dv*.55+L.y*.55,0.,1.))*(1.02+.12*uFocus); c=mix(c,mix(c*c*.95+c*.30+vec3(.0,.02,.05),c*.50+milk*vec3(.38,.46,.52),inside),uIce*(1.-tg));
      // button: dark cobalt with a web of light inside
      if(tg>.001){ vec3 cobalt=mix(vec3(.001,.007,.085),vec3(.005,.045,.50),smoothstep(-.5,.45,L.y+.30*dv)); float wb=caustic(L.xy*vec2(2.3,2.6)+vec2(1.3,.4)); cobalt+=vec3(.10,.42,1.75)*wb*wb*1.25*(.16+.75*smoothstep(.1,.42,abs(L.y)+abs(L.x)*.22)); { vec2 tq=L.xy*vec2(1.5,2.4)+vec2(dv*1.7,3.); float to=abs(n3(vec3(tq*1.6,4.))-.5); cobalt+=vec3(.20,.52,1.6)*(smoothstep(.030,.0,to)*1.1+smoothstep(.16,.0,to)*.16)*smoothstep(.02,.36,abs(L.y)+abs(L.x)*.2); } cobalt*=.72; cobalt+=vec3(.008,.07,.52)*exp(-dot(L.xy,L.xy)*1.3)*(.5+uPress*2.4); cobalt+=c*vec3(.10,.22,.55)*(1.-inside)*1.5; c=mix(c,cobalt,tg*mix(.25,1.,uIce)); }
      // cut edge: pieces of the bevel and bright lines
      if(uIce>.02){ float sg=L.y>0.?1.:-1., f1=L.x*2.6+L.y*1.9, f2=L.x*3.1-L.y*2.7, fb=.5*h12(vec2(floor(f1),sg)+float(m)*7.+tg*31.)+.5*h12(vec2(floor(f2+.5),sg+4.)+float(m)*5.); fb=mix(.5,fb,.75); float ch2=smoothstep(-.125,-.115,dd); c=mix(c,c*(.45+1.1*fb)+vec3(.10,.22,.42)*fb,ch2*uIce*.8); float yq=.55+.6*smoothstep(-.35,.4,L.y)+.5*fb; c=mix(c,mix(vec3(.05,.24,.60),vec3(.002,.01,.10),tg),uIce*.62*smoothstep(.05,.0,abs(ddw+.105))); c+=vec3(.92,1.,1.1)*uIce*(smoothstep(.017,.0,abs(ddw+.155))*.95*yq+smoothstep(.02,.0,abs(dd+.022))*1.05*yq+smoothstep(.007,.0,abs(ddw+.07))*.5*fb); }
      // bubbles
      if(uIce>.02&&tg<.5) for(int k=0;k<LOOP(2);k++){ vec2 g=(L.xy+d1.xy*.25)*(k==0?7.:15.)+float(k)*9.; vec2 ci=floor(g),cf=fract(g)-.5; float hh=h12(ci+float(m)*17.); if(hh>.60){ vec2 of=vec2(h12(ci+3.),h12(ci+8.))*.5-.25; float rb=.07+.15*h12(ci+1.); float q=length(cf-of); float halo=smoothstep(rb,rb-.035,q)*(.10+.90*smoothstep(rb*.55,rb*.95,q)), side=smoothstep(.55,1.15,abs(L.x))*1.0+.12; c=mix(c,c*vec3(.45,.66,.90),smoothstep(rb,rb*.6,q)*side*uIce*.55); c+=vec3(.95,1.,1.05)*(halo*(cf.y>of.y?.85:.35)+1.6*smoothstep(rb*.30,.0,length(cf-of-rb*vec2(-.32,.36))))*side*uIce; } }
      // frost grows from the ends
      if(uRime>.001){ float bk=HH.x+rr; vec2 q=vec2((bk-abs(L.x))/.86,(L.y*(L.x>0.?1.:-1.))/1.02+.5); vec4 fr=texture2D(tFrost,q); float frost=fr.a*smoothstep(fr.r*.95-.10,fr.r*.95,uRime-.02); vec4 f2=texture2D(tFrost,q*vec2(1.7,1.)+vec2(.0,.33)); frost=max(frost,.95*f2.a*smoothstep(f2.r*.7-.08,f2.r*.7,uRime*.7));
        float ln=max(dot(n,sunHere),0.); frost*=mix(1.,.45,tg)*mix(mix(.10,.75,smoothstep(HH.x*.75,HH.x+.12,L.x)),1.,smoothstep(.10,.36,abs(L.y)))*smoothstep(HH.x*.35,HH.x+.1,abs(L.x)); float zn=smoothstep(.14,.40,abs(L.y))*smoothstep(HH.x*.5,HH.x+.12,abs(L.x))*smoothstep(0.,.5,uRime); c=mix(c,c*vec3(.42,.64,.90),zn*.55*(1.-frost)*(1.-tg)); c=mix(c,mix(vec3(.95,1.,1.08),vec3(.30,.55,1.25),tg)*(.80+.5*ln+.5*step(.93,h12(floor(L.xy*150.)))),frost*.86); }
      c=mix(c,rf,F*(1.-.25*uIce)); float cz=pow(ck,5.)*(.65+.55*oq); c+=vec3(.92,.98,1.06)*cz*(1.05+.1*uIce)*(1.-uHeavy)+vec3(.90,1.,1.12)*uHeavy*strand(rq-.990,.011)*(.45+.65*(.5+.5*sin(atan(n.y,n.x)*3.-1.+uPhase*6.)));
      vec3 H=normalize(sunHere-d); vec3 h2=normalize(vec3(-.45,.75,.55)-d); c+=${piece ? 'smoothstep(.75,1.,uCrack)*' : ''}(vec3(1.,.95,.86)*(pow(max(dot(n,H),0.),900.)*22.+pow(max(dot(n,H),0.),60.)*.25)+vec3(.85,.94,1.)*pow(max(dot(n,h2),0.),240.)*2.2*(1.-uHeavy)+vec3(.9,.97,1.)*smoothstep(.9965,.9985,dot(n,normalize(vec3(-.52,.70,.45)-d)))*1.1*uHeavy);
      if(uCrack>.001){ float y=crack(vec3(p.x*2.1,(p.y-uP[2].y-.85)*2.1,1.+p.z)); float q=smoothstep(.055,.0,y)*smoothstep(0.,.25,uCrack*1.35-length(p.xy-uP[2].xy)*.3); c+=vec3(.75,.95,1.3)*q*(wall?.5:2.6); c+=vec3(.25,.45,.8)*uCrack*uCrack*.5; }
      c*=mix(vec3(1.),uTint,.35); vec4 cp=projectionMatrix*viewMatrix*${piece ? 'modelMatrix*' : ''}vec4(p,1.); gl_FragDepth=clamp(cp.z/cp.w*.5+.5,0.,1.); gl_FragColor=vec4(c,al); }` });
  const mat = make(false), ballMat = ballMaterial(U), box = new THREE.BoxGeometry(1, 1, 1), m = new THREE.Mesh(box, mat), twin = new THREE.Mesh(box, ballMat); m.frustumCulled = false; m.renderOrder = 1;
  const a = V3(), b = V3();
  function setBounds() { m.material = U.uBall.value > .5 ? ballMat : mat;   // the box the ray travels through
    U.uMin.value.setScalar(1e3); U.uMax.value.setScalar(-1e3);
    for (let i = 0; i < 3; i++) { const r = U.uR.value.getComponent(i) + .12, h = U.uH.value[i], p = U.uP.value[i]; U.uMin.value.min(a.copy(p).sub(h).subScalar(r)); U.uMax.value.max(b.copy(p).add(h).addScalar(r)); }
    for (const q of U.uT.value) if (q.w > .012) { U.uMin.value.min(a.set(q.x, q.y, q.z).subScalar(q.w + .1)); U.uMax.value.max(b.set(q.x, q.y, q.z).addScalar(q.w + .1)); }
    m.position.addVectors(U.uMin.value, U.uMax.value).multiplyScalar(.5); m.scale.subVectors(U.uMax.value, U.uMin.value);
  }
  return { liquid: m, twin, U, setBounds, pieceMaterial: make(true) };
}
