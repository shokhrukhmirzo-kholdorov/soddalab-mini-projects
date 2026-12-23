// The tiny landscape inside the key: a ray walks over a height map, and the view turns together with the key
export const SCENERY = /* glsl */`
float mb(vec2 p){ p=mat2(.83,-.55,.55,.83)*p; float d=1.-abs(2.*n2(p*vec2(.32,.42)+3.)-1.); float e=1.-abs(2.*n2(p*vec2(.8,.95)+vec2(p.y*.3,7.))-1.); return d*d*1.05+e*.2; }
float mq(vec2 p){ vec2 a=(p-vec2(-3.1,9.5))/vec2(2.1,1.5), b=(p-vec2(4.4,11.))/vec2(2.5,1.7), c=(p-vec2(-8.,17.))/vec2(4.,2.); float n=n2(p*1.15)*.62+n2(p*2.6)*.16; float s=max(max(1.-dot(a,a),(1.-dot(b,b))*.72),(1.-dot(c,c))*.9); s=s+n*.7-.35; return s>0.?(.62*smoothstep(0.,.30,s)+.38*smoothstep(.34,.62,s))*(1.75+n*1.1):0.; }
float mh(vec2 p, vec4 z){ return mb(p)*(1.-.35*z.y)+mq(p)*(1.-z.w); }
vec3 scenery(vec3 o, vec3 d, vec4 z){
  vec3 s=normalize(vec3(.07,.15,1.)); vec3 p=vec3(o.x*3.2+uT*.05,1.95+o.y*2.6,0.); d=normalize(vec3(d.x*.8+o.x*1.45,(d.y-.50)*.75+o.y*1.35+.015,1.));
  float t=.05, h=0.; bool ur=false; for(int i=0;i<84;i++){ vec3 q=p+d*t; h=q.y-mh(q.xz,z); if(h<.004*t){ ur=true; break; } t+=max(h*.27,.006*t); if(t>42.) break; }
  float y=d.y; vec3 os=mix(vec3(.95,.33,.06),vec3(.26,.10,.15),smoothstep(.0,.42,y)); os=mix(os,vec3(.12,.09,.22),smoothstep(.3,.8,y));
  float bl=smoothstep(.5,.72,n2(vec2(d.x*5.+uT*.02,y*17.))*.6+n2(vec2(d.x*12.,y*38.))*.4)*smoothstep(.05,.18,y); os=mix(os,vec3(1.1,.42,.14),bl*.75);
  vec3 white=mix(vec3(.70,.78,.9),vec3(.22,.38,.66),smoothstep(0.,.5,y)); vec3 ot=mix(vec3(.02,.04,.12),vec3(.004,.008,.03),y); ot+=step(.9965,h21(floor(d.xy*150.)))*smoothstep(.05,.3,y)*1.2;
  vec3 od=mix(vec3(.01,.22,.27),vec3(.10,.75,.78),smoothstep(0.,.6,y)); od+=vec3(.1,.5,.48)*smoothstep(.4,.8,n2(vec2(d.x*14.+y*3.+uT*.2,2.)))*smoothstep(0.,.5,y);
  float cs=max(dot(d,s),0.); os+=vec3(1.4,.6,.16)*(pow(cs,24.)*.5)+vec3(4.,2.4,.7)*smoothstep(.9965,.9972,cs); white+=vec3(3.,2.8,2.2)*smoothstep(.9972,.9980,cs)+pow(cs,30.)*.3;
  vec3 sky=os*z.x+od*z.y+white*z.z+ot*z.w; if(!ur) return sky;
  vec3 q=p+d*t; vec2 e=vec2(.02+t*.004,0.); float a=mh(q.xz,z); vec3 N=normalize(vec3(a-mh(q.xz+e.xy,z),e.x,a-mh(q.xz+e.yx,z))); float stone=step(.02,mq(q.xz))*(1.-z.w);
  float j=sin((q.z*1.1+q.x*.5+n2(q.xz*.9)*2.)*22.)*exp(-t*.16)*(1.-stone); N=normalize(N+vec3(.05,0.,.16)*j);
  float l=max(dot(N,normalize(vec3(.62,.40,.42))),0.), sh=.35+.65*N.y;
  vec3 cs1=mix(vec3(.80,.42,.12),mix(vec3(.30,.11,.045),vec3(.62,.27,.10),n2(vec2(q.y*9.+n2(q.xz*1.5)*1.5,q.x*.35))),stone), cq=mix(vec3(.72,.82,.96),vec3(.3,.34,.42),stone*step(N.y,.6)), ct=vec3(.03,.05,.12), cd=mix(vec3(.34,.42,.36),mix(vec3(.5,.13,.3),vec3(.12,.3,.22),n2(q.xz*3.)),stone);
  vec3 r=cs1*(l*2.3+sh*vec3(.42,.20,.14))*z.x+cq*(l*.8+sh*.35)*z.z+ct*(l+.4)*z.w+cd*(sh*.45+caustics(q.xz*.35)*.8)*vec3(.35,1.,1.)*z.y;
  return mix(r,sky*vec3(.95,.9,.9),1.-exp(-t*t*mix(.0022,.012,z.y))); }
`;
