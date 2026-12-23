// One material for every object in the room: only the "kind" number at the vertex differs. So there is one shader and the page opens fast.
import * as THREE from 'three';
import { swap, NOISE } from '../shared/utils.js';

// shared state: the inner and the outer room are drawn from exactly these values
export const U = { uL: { value: 0 }, uLed: { value: 0 }, uCandle: { value: 1 }, uBreath: { value: 0 }, uEar: { value: 0 }, uRoom: { value: new THREE.Vector3(1, 0, 0) }, uGilt: { value: 0 }, uCold: { value: 0 } };
export const SHELVING = { x: 1.42, z: -1.9, angle: -.66, breadth: 1.95, y: [.88, 1.32, 1.76, 2.22], depth: .3 };   // wall of the shelves

export function uberMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uJ: { value: new THREE.Vector4(SHELVING.x, SHELVING.z, Math.cos(SHELVING.angle), Math.sin(SHELVING.angle)) } });
    let v = sh.vertexShader;
    v = swap(v, '#include <common>', '#include <common>\nattribute vec3 aQ; attribute vec2 aT; varying vec3 vQ; varying vec3 vWp; flat varying float vT; uniform float uBreath,uEar;');
    v = swap(v, '#include <begin_vertex>', `#include <begin_vertex>
      vQ=aQ; vT=aT.x; if(aT.x>4.5&&aT.x<5.5){ transformed+=normal*max(aT.y,0.)*uBreath; transformed.xy+=vec2(.5,-1.)*max(-aT.y,0.)*uEar; }`);
    v = swap(v, '#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.vertexShader = v;
    let f = sh.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>
      varying vec3 vQ; varying vec3 vWp; flat varying float vT; uniform float uL,uLed,uCandle,uGilt,uCold; uniform vec3 uRoom; uniform vec4 uJ;
      ${NOISE}
      float nub(vec3 q){ return smoothstep(.18,.82,n3(q*52.))*.66+n3(q*101.+5.)*.34; }
      vec3 bump(vec3 N, vec3 vp, vec2 e){ vec3 dx=dFdx(vp), dy=dFdy(vp), r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(e.x*r1+e.y*r2); return normalize(abs(d)*N-g); }
      float dog(vec2 p, vec2 c, vec2 r){ p=(p-c)/r; return exp(-dot(p,p)*1.6); }
      // knit: a column of V-shaped loops; x is the height, y the gap between loops
      vec2 ring(vec2 q){ float u=fract(q.x), s=abs(u-.5)*2., d=fract(q.y+s*.62); float a=sin(3.14159*d), b=1.-pow(abs(s*1.04-.5)*2.,2.4); return vec2(sqrt(max(a*b,0.)), a*b); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      float slH=0., sHx=1e9, sHy=1e9, slR=.6, slM=0.; vec3 slE=vec3(0.); int T=int(vT+.5); vec3 q=vQ; float uz=length(vViewPosition), approach=1.-smoothstep(1.6,5.5,uz), px=length(fwidth(q));
      #define FD(f) (1.-smoothstep(.16,.6,px*(f)))
      // noise is computed in one place for all kinds: the shader stays compact and the graphics card prepares it quickly
      vec3 ka=vec3(0.), kb=ka, kc=ka, kd=ka, tp=ka; float aC=0., stack=0., tau=0.; vec2 describe=vec2(0.);
      if(T==0){ tp=q*1.15; ka=q*2.3; }
      else if(T==9||T==14){ float en=T==9?.135:.118, k=floor(q.x/en), yy=q.y+h12(vec2(k,3.7))*7., bo=T==9?1.35:9.; tau=fract(q.x/en); float v=fract(yy/bo); stack=h12(vec2(k,floor(yy/bo)*3.1+1.7)); tp=vec3(q.x+stack*5.,yy,stack*13.)*.9; describe=vec2(min(tau,1.-tau)*en,min(v,1.-v)*bo); }
      else if(T==1){ ka=q*7.; kd=q*vec3(23.,19.,23.); kb=q*190.; kc=q*vec3(15.,19.,17.); aC=4.; }
      else if(T==2) kb=vec3(q.xy*vec2(26.,9.),1.);
      else if(T==3){ ka=q*5.; kb=q*52.; kc=q*101.+5.; }
      else if(T==4){ ka=q*14.; kb=q*150.; }
      else if(T==5){ kb=q*vec3(120.,42.,120.); kc=q*vec3(60.,170.,300.)+3.; }
      else if(T==6) ka=q*24.;
      else if(T==8) kb=vec3(q.x*3.,q.y*900.,q.z*3.);
      else if(T==10){ kb=q*vec3(420.,60.,420.); kc=q*vec3(60.,420.,60.)+2.; }
      else if(T==15) ka=q*40.;
      bool oil=T==0||T==9||T==14; if(oil){ kd=tp*vec3(1.6,.35,1.6); kb=tp*vec3(70.,2.2,70.); kc=tp*vec3(160.,5.,160.); }
      float sA=fb3(ka), sB=n3(kb), sC=n3(kc+sA*aC), sD=(oil||T==1)?fb3(kd):0.; vec2 w=vec2(sin((length(tp.xz+vec2(.35,.2))*1.6+sD*1.5)*24.)*.5+.5,sB*.6+sC*.4);
      if(T==0){ float k=w.x*.5+w.y*.5; diffuseColor.rgb*=mix(.5,1.22,k)*(.78+.44*sA); slH=w.y*.0012*approach; slR=.5-.14*k; }
      else if(T==9||T==14){ float sd=stack, n=w.x*.45+w.y*.55; diffuseColor.rgb*=mix(.55,1.2,n)*mix(.72,1.18,sd);
        float ch=min(describe.x,describe.y), y=smoothstep(.0008-px*.5,.0042+px*.6,ch); diffuseColor.rgb*=mix(1.-.78*min(1.,.0052/(px+.001)),1.,y); slH=y*.0025*(1.-smoothstep(.0016,.005,px))+w.y*.0007*approach; slR=T==9?.42-.12*n:.62-.1*n; }
      else if(T==1){ float a=sA, b=sD, c=sB*FD(190.); float j=1.-abs(2.*sC-1.); j=pow(j,8.);
        diffuseColor.rgb*=mix(.62,1.28,a)*(.86+.28*b)*(1.-.12*j); slH=c*.0009+b*.0032*FD(60.)-j*.0006; slR=.36+.22*b+.08*c; }
      else if(T==2){ float f=1.-smoothstep(.2,.75,px); vec3 gx=dFdx(q), gy=dFdy(q); vec2 h=ring(q.xy); sHx=(ring(q.xy+gx.xy).x-h.x)*.0075*f; sHy=(ring(q.xy+gy.xy).x-h.x)*.0075*f; h.x=mix(.6,h.x,f*.8+.2); float willow=sB; diffuseColor.rgb*=mix(.3,1.12,h.x)*(.86+.28*willow); slH=h.x*.0085+willow*.0008; slR=.93; }
      else if(T==3){ float f=FD(60.), h0=smoothstep(.18,.82,sB)*.66+sC*.34, h=mix(.5,h0,f*.7+.3); sHx=(nub(q+dFdx(q))-h0)*.0078*f; sHy=(nub(q+dFdy(q))-h0)*.0078*f; diffuseColor.rgb*=mix(.56,1.2,h)*(.86+.28*sA); slH=h*.0085*f; slR=.95; }
      else if(T==4){ float a=sB, b=sA; diffuseColor.rgb*=.84+.3*b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.06,.04),smoothstep(.86,.93,a)*.55); slH=b*.0016; slR=.46+.2*b; }
      else if(T==5){ float a=sB, b=sC; diffuseColor.rgb*=.66+.42*a+.3*b; slH=(a+b)*.0016*FD(120.); slR=.88; }
      else if(T==6){ float a=sA; slM=1.; slR=.2+.26*a; diffuseColor.rgb*=.72+.5*a; slH=a*.0006; }
      else if(T==7){ float c=abs(q.x-.5)*2., t=abs(sin((q.y*1.1-c*.45)*17.)); diffuseColor.rgb*=.74+.3*smoothstep(.0,.35,t)+.5*(1.-smoothstep(.0,.05,c)); slR=.4; slH=-(1.-smoothstep(.0,.07,c))*.002; }
      else if(T==8){ float a=sB; diffuseColor.rgb*=.82+.26*a; slR=.75; }
      else if(T==10){ float a=sB, b=sC; diffuseColor.rgb*=.8+.2*a+.16*b; slH=(a+b)*.0007*approach; slR=.9; }
      else if(T==11){ slE=diffuseColor.rgb*uLed*2.6; slR=.5; }
      else if(T==12){ vec2 g=vec2(q.x*9.,q.y*70.); float k=floor(g.y); g.x+=mod(k,2.)*.5; vec2 e=fract(g)-.5; float d=1.-smoothstep(.1,.62,length(e)); slH=d*.004; slR=.16; slE=diffuseColor.rgb*(.25+1.5*pow(d,1.6))*uCandle*exp(-pow((q.y-.035)*17.,2.)); diffuseColor.rgb*=.16; }
      else if(T==15){ float a=sA; slM=1.; slR=.24+.2*a; slE=diffuseColor.rgb*uGilt*(.35+.3*a); }
      else { slR=.52; }
      if(T==9||T==3){ // soft shadow under the objects
        vec2 g=vWp.xz; float o=uRoom.x*.72*dog(g,vec2(0.,-.02),vec2(.55,.52))+uRoom.y*.8*dog(g,vec2(-.27,-.4),vec2(.82,1.15))+uRoom.z*.6*dog(g,vec2(-.12,-.2),vec2(.7,.5));
        o+=.62*dog(g,vec2(.86,-.2),vec2(.3,.3))+.6*dog(g,vec2(-1.1,1.05),vec2(.42,.42)); if(vWp.y<.12) diffuseColor.rgb*=1.-clamp(o,0.,.86); }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(slR,.05,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=slM;');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bump(normal,-vViewPosition,vec2(sHx>1e8?dFdx(slH):sHx,sHy>1e8?dFdy(slH):sHy));');
    f = swap(f, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=slE; vec3 wn=inverseTransformDirection(normal,viewMatrix);
      { // light strips inside the shelves: one linear light per shelf
        vec2 d=vWp.xz-uJ.xy; vec3 L=vec3(d.x*uJ.z-d.y*uJ.w, vWp.y, d.x*uJ.w+d.y*uJ.z), n=vec3(wn.x*uJ.z-wn.z*uJ.w, wn.y, wn.x*uJ.w+wn.z*uJ.z);
        if(L.x>-.5&&L.x<2.4&&L.z<1.3&&L.y>.85){ float y=L.y<1.32?1.30:L.y<1.76?1.74:2.20; if(L.y<2.2){ vec2 r=vec2(y-L.y,.045-L.z); float k=length(r)+.03; float s=max(dot(n.yz,r/k)*.75+.25,0.)/k; s*=smoothstep(-.1,.12,L.x)*(1.-smoothstep(1.85,2.05,L.x))*exp(-max(L.z-.25,0.)*4.); totalEmissiveRadiance+=diffuseColor.rgb*(1.-slM)*vec3(1.,.58,.25)*s*uLed*.62; } } }
      if(T==5){ float r=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5); totalEmissiveRadiance+=diffuseColor.rgb*r*(uL*vec3(.55,.3,.14)+vec3(.02,.03,.06))+diffuseColor.rgb*vec3(.045,.06,.1)*(1.-min(uL*3.,1.)); }
      if(T==7) totalEmissiveRadiance+=diffuseColor.rgb*(uLed*vec3(.22,.13,.04)+vec3(.02,.03,.05));`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'room-30';
  return m;
}
