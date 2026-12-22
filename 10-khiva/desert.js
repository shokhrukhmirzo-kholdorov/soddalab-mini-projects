// Desert: the sand (trail, plan lines, ripples), the sky and the haze
import * as THREE from 'three';
import { NOISE } from './utils.js';
import { trail, ground, KALTA, PLAN_W, PLAN_C } from './plan.js';

export const TOUCHES = 5;
// uniforms shared by every material of the scene
export const sharedUniforms = (plan) => ({
  uT: { value: 0 }, uDusk: { value: 0 }, uTrail: { value: 1 }, uHead: { value: 50 }, uPlan: { value: plan }, uPile: { value: 0 }, uBuilt: { value: 0 }, uLines: { value: 0 },
  uSun: { value: new THREE.Vector3(-.14, .064, -1).normalize() }, uTouch: { value: Array.from({ length: TOUCHES }, () => new THREE.Vector4(0, 0, 99, 0)) }, uTip: { value: new THREE.Vector4(0, 0, 0, 0) },
});

export const AIR = /* glsl */`
uniform float uT,uDusk; uniform vec3 uSun;
vec3 air(vec3 d){
  float h=clamp(d.y,0.,1.), s=max(dot(normalize(vec3(d.x,max(d.y,0.),d.z)),uSun),0.);
  vec3 g=mix(vec3(.60,.105,.010),vec3(.62,.095,.011),uDusk), o=mix(vec3(.30,.062,.026),vec3(.27,.056,.034),uDusk), z=mix(vec3(.105,.052,.052),vec3(.060,.034,.062),uDusk);
  g=mix(g*vec3(.42,.42,.62),g,smoothstep(.2,1.,s));
  vec3 c=mix(g,o,smoothstep(0.,.17,h)); c=mix(c,z,smoothstep(.08,.5,h));
  return c+vec3(1.,.47,.13)*(pow(s,12.)*.03+pow(s,90.)*.07+pow(s,420.)*.10)*mix(1.,.85,uDusk);
}
vec3 haze(vec3 c,vec3 w){ vec3 v=w-cameraPosition; float d=length(v); v/=d; v.y=max(v.y,0.)*.6;
  float f=1.-exp(-pow(d*mix(.0056,.0050,uDusk),1.75)*exp(-max(w.y,0.)*.045)); v=normalize(v); float s=max(dot(v,uSun),0.); return mix(c,mix(vec3(.155,.066,.036),air(v),.16+.40*pow(s,18.)),clamp(f,0.,.97)); }`;

export const RELIEF = /* glsl */`
#define sq(x) ((x)*(x))
uniform float uTrail,uHead,uPile,uBuilt,uLines; uniform sampler2D uPlan; uniform vec4 uTouch[${TOUCHES}]; uniform vec4 uTip;
float trailX(float z){ return -2.5*sin((z-12.)*.21)*smoothstep(12.,20.,z); }
float trailD(vec2 p){ float e=.05,k=(trailX(p.y+e)-trailX(p.y-e))/(2.*e); return (p.x-trailX(p.y))/sqrt(1.+k*k); }
float trailA(vec2 p){ return smoothstep(uHead-.25,uHead+.7,p.y)*smoothstep(10.6,11.8,p.y)*uTrail; }
float trailH(vec2 p){ float d=trailD(p)*4.,w=1.+.14*sin(p.y*2.3)+.08*sin(p.y*5.1); return trailA(p)*(-.085*exp(-d*d*d*d/(.030*w))+.052*exp(-sq((abs(d)-.62*w)/.17))); }
float pileH(vec2 p){ float r=length(p-vec2(${KALTA.x.toFixed(2)},${KALTA.z.toFixed(2)})),a=atan(p.y-(${KALTA.z.toFixed(2)}),p.x-(${KALTA.x.toFixed(2)})); return uPile*(.62+.2*sin(a*3.+1.)+.12*sin(a*7.))*exp(-pow(max(r-${(KALTA.r - .1).toFixed(2)},0.)/.8,1.6)); }
vec4 plan(vec2 p){ vec2 q=(p-vec2(${PLAN_C[0].toFixed(1)},${PLAN_C[1].toFixed(1)}))/${PLAN_W.toFixed(1)}+.5; vec4 t=texture2D(uPlan,q); float i=step(max(abs(q.x-.5),abs(q.y-.5)),.495); return mix(vec4(1.,0.,0.,1.),t,i); }
float planTime(vec2 p){ return 4.5+length(p-vec2(0.,11.))/34.*2.5; }`;

const GROUND_F = /* glsl */`
varying vec3 vW; varying vec3 vNo; float gLine,gTrail,gRing; vec4 gR;
float segment(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,r=b-a; return length(q-r*clamp(dot(q,r)/max(dot(r,r),1e-4),0.,1.)); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float fine(vec2 p,float far){
  float d=trailD(p), b=trailA(p)*exp(-d*d*1.4), sh=1.-gR.b*.8;
  float w=n2(p*.42)*2.6+n2(p*1.3)*1.; float f=(p.y*.93+p.x*.36)*8.6+w*2.6; float r=sin(f); r=r*.5+.5; r=r*r*(1.4-.4*r);
  float h=r*.058*(1.-b*.92)*far*mix(.35,1.,smoothstep(10.,16.,p.y)+smoothstep(14.5,17.,abs(p.x))+smoothstep(-20.5,-23.,p.y))*sh;
  h+=(n2(p*7.)*.012+n2(p*19.)*.006*far)*(1.+b*2.5);
  float A=smoothstep(0.,.35,uT-planTime(p))*uLines, dd=texture2D(uPlan,(p-vec2(${PLAN_C[0].toFixed(1)},${PLAN_C[1].toFixed(1)}))/${PLAN_W.toFixed(1)}+.5).r*.8;
  h+=A*(.105*exp(-dd*dd/.0085)-.035*exp(-sq((dd-.24)/.08)))*(.85+.3*n2(p*5.));
  for(int i=0;i<${TOUCHES};i++){ vec4 q=uTouch[i]; if(q.w>0.){ float l=length(p-q.xy),R=q.z*3.2; h+=q.w*(.06*exp(-sq((l-R)/.22))-.10*exp(-l*l/.10)); } }
  return h; }`;

export function buildSand(U, { cols, rows }) {
  const n = (cols + 1) * (rows + 1), P = new Float32Array(n * 3), M = new Float32Array(n * 3), I = new Uint32Array(cols * rows * 6); let k = 0, o = 0;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows, z = 60 - (22 * v + 214 * v ** 3), px = trail(z);
    for (let i = 0; i <= cols; i++, k += 3) {
      const u = i / cols * 2 - 1, x = px + Math.sign(u) * (3.2 * Math.abs(u) + 96 * Math.abs(u) ** 3.1) * (1 + Math.max(0, 20 - z) * .006);
      P[k] = x; P[k + 1] = ground(x, z); P[k + 2] = z;
      if (i < cols && j < rows) { const s = j * (cols + 1) + i, q = s + cols + 1; I[o++] = s; I[o++] = s + 1; I[o++] = q; I[o++] = q; I[o++] = s + 1; I[o++] = q + 1; }
    }
  }
  // normals come from the difference of neighbours, so every height is computed only once
  const stride = (cols + 1) * 3;
  for (let j = 0, k = 0; j <= rows; j++) for (let i = 0; i <= cols; i++, k += 3) {
    const a = i ? k - 3 : k, b = i < cols ? k + 3 : k, c = j ? k - stride : k, d = j < rows ? k + stride : k, ux = P[b] - P[a], house = P[b + 1] - P[a + 1], far = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2];
    const nx = vy * far - vz * house, ny = vz * ux - vx * far, nz = vx * house - vy * ux, l = Math.sign(ny) * Math.hypot(nx, ny, nz) || 1; M[k] = nx / l; M[k + 1] = ny / l; M[k + 2] = nz / l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .96 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vNo;${RELIEF}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; vNo=normal; transformed.y+=trailH(position.xz)+pileH(position.xz); vW=transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}${AIR}${RELIEF}${GROUND_F}`)
      .replace('#include <color_fragment>', /* glsl */`
        vec2 p=vW.xz; float dist=length(vW-cameraPosition); gR=plan(p);
        float ko=clamp(1.-fwidth(p.y*8.6)/2.2,0.,1.); float id=trailD(p)*4., ia=trailA(p), dd=gR.r*.8;
        float T0=uT-planTime(p), A=smoothstep(0.,.3,T0)*uLines*(1.-smoothstep(.93,1.,gR.r))*(1.-.8*smoothstep(.12,.55,pileH(p)));
        float grain=h12(floor(p*70.)), grain2=h12(floor(p*31.)+7.), kq=smoothstep(26.,7.,dist);
        float n1=n2(p*.35),nn=n2(p*2.3);
        vec3 c=mix(vec3(.30,.140,.066),vec3(.56,.285,.130),n1*.6+nn*.3); c*=mix(1.,.80+.4*grain,kq*.8);
        c=mix(c,vec3(.48,.265,.125),gR.b*uBuilt*.35); c*=(1.-.55*ia*exp(-id*id/.12))*mix(1.,.66,uLines*smoothstep(4.,6.,uT));
        float coarse=mix(1.,smoothstep(.30,.75,mix(grain,grain2,.35)),kq);           // the line is made of grains of golden sand
        float sg=.055+fwidth(id)*.55, tb=n2(vec2(p.y*26.,p.x*26.)); float lip=(exp(-sq((abs(id)-.50-.05*tb)/sg))*mix(1.,.72,step(0.,id))*(.35+1.5*smoothstep(.35,.8,tb))*.055/sg*1.5+.34*exp(-sq((abs(id)-.70)/.20))*smoothstep(.72,.95,grain2)+.05*exp(-sq(id/1.3)));
        float heat=exp(-max(p.y-uHead,0.)*.30);
        gTrail=ia*lip*(.42+2.4*heat)*coarse*1.05*mix(.5,1.,smoothstep(42.,14.,dist))*(1.-.62*smoothstep(5.8,8.5,uT)*(1.-smoothstep(19.8,21.6,uT)));
        float fresh=exp(-max(T0,0.)*2.2);
        float fw=fwidth(dd), s2=.0007+fw*fw*.22; float mj=n2(p*13.)*.6+n2(p*31.)*.4;
        gLine=A*(exp(-dd*dd/s2)*(.45+3.2*smoothstep(.42,.72,mj))*sqrt(.0007/s2)*1.25+.30*exp(-dd*dd/.05)*step(.90,grain2)+.10*exp(-dd/.16))*(.62+1.7*fresh);
        gRing=0.; for(int i=0;i<${TOUCHES};i++){ vec4 q=uTouch[i]; if(q.w>0.){ float l=length(p-q.xy),R=q.z*3.2; gRing+=q.w*(exp(-sq((l-R)/.14))*.8+exp(-l*l/.20)*exp(-q.z*.7)*1.3)*coarse;
          if(i>0&&uTouch[i-1].w>0.){ float s=abs(segment(p,uTouch[i-1].xy,q.xy)-.16); gRing+=min(q.w,uTouch[i-1].w)*exp(-s*s/.006)*1.1*coarse; } } }
        gRing+=uTip.w*exp(-dot(p-uTip.xy,p-uTip.xy)/.35)*.30*coarse;
        diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { float e=max(.012,dist*.0016); vec2 q=vW.xz; float h0=fine(q,ko)+trailH(q)+pileH(q), hx=fine(q+vec2(e,0.),ko)+trailH(q+vec2(e,0.))+pileH(q+vec2(e,0.)), hz=fine(q+vec2(0.,e),ko)+trailH(q+vec2(0.,e))+pileH(q+vec2(0.,e));
          vec3 N=normalize(vNo); vec2 gr=vec2(hx-h0,hz-h0)/e; N=normalize(N-vec3(gr.x,0.,gr.y)*N.y*1.45); normal=normalize((viewMatrix*vec4(N,0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        { vec3 ol=vec3(1.,.34,.04); float g=gTrail+gLine+gRing; totalEmissiveRadiance+=ol*g*3.1+vec3(1.,.55,.16)*max(g-1.2,0.)*.35;
          float dusk=smoothstep(12.2,15.6,uT)*uBuilt; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.50,.17)*gR.g*dusk*2.6;
          vec3 V=normalize(cameraPosition-vW); totalEmissiveRadiance+=vec3(1.,.62,.28)*step(.9965,h12(floor(vW.xz*46.)))*kq*.55*step(.35,ko);
          vec2 yc=vW.xz*7.; float yh=h12(floor(yc)+3.); totalEmissiveRadiance+=vec3(1.,.55,.18)*step(.972,yh)*smoothstep(.30,.10,length(fract(yc)-.5))*smoothstep(9.,20.,dist)*smoothstep(75.,40.,dist)*(.35+1.5*pow(.5+.5*sin(6.2831853*(uT*floor(6.+yh*400.-388.)/24.+h12(floor(yc)))),4.))*(1.-gR.b*uBuilt);
          float sheen=pow(1.-max(V.y,0.),4.)*max(dot(-V,uSun),0.); totalEmissiveRadiance+=vec3(1.,.45,.15)*sheen*.10*(1.-uDusk*.6); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n float ao=1.-gR.b*uBuilt*.62; reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(1.,ao,.35);`)
      .replace('#include <opaque_fragment>', `outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>`);
  };
  const b = new THREE.Mesh(g, m); b.receiveShadow = true; b.frustumCulled = false; return b;
}

export function buildSky(U) {
  const m = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=q.xyww; }',
    fragmentShader: /* glsl */`varying vec3 vD; ${NOISE}${AIR}
      float clouds(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(vec3(p,3.7)); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
      float ridge(float a,float f){ float q=a*(2.6+f*1.5)+f*7.3; return .036-f*.022+(.046-f*.010)*(n3(vec3(q,f*3.,1.))*1.5-.75); }
      void main(){ vec3 d=normalize(vD); vec3 c=air(d); float s=max(dot(d,uSun),0.);
        float t=uT*6.2831853/24.; vec2 q=vec2(atan(d.x,-d.z)*2.1,1.05/(max(d.y,0.)+.16)); q+=vec2(sin(t),cos(t))*.07;
        float w=clouds(q*vec2(1.1,.9)), b=clouds(q*vec2(1.5,1.9)+w*1.5), y=smoothstep(.02,.09,d.y);
        float k=smoothstep(.43,.70,b)*y, edge=smoothstep(.40,.55,b)*(1.-smoothstep(.55,.74,b))*y;
        vec3 shadow=mix(vec3(.17,.075,.065),vec3(.105,.040,.042),uDusk), sunlit=mix(vec3(.92,.215,.045),vec3(.92,.195,.040),uDusk);
        c=mix(c,mix(shadow,sunlit*.62,pow(s,3.)*.55+.12),k*.72); c+=sunlit*edge*(.10+.42*pow(s,4.))*mix(1.,.9,uDusk);
        float r=length(vec2(d.x/-d.z-uSun.x/-uSun.z,(d.y-uSun.y))); c+=step(d.z,0.)*(vec3(3.4,2.1,.72)*smoothstep(.0305,.0275,r)*(1.-.35*r/.03)+vec3(1.,.24,.028)*(exp(-max(r-.028,0.)/.018)*.42+exp(-r/.10)*.14));
        float az=atan(d.x,-d.z); for(int i=0;i<2;i++){ float f=float(i),yk=ridge(az,f), e=smoothstep(-.0016,.0016,yk-d.y), ch=max(yk-d.y,0.);
          float slant=(ridge(az+.02,f)-ridge(az-.02,f))/.04*clamp((az-atan(uSun.x,-uSun.z))*5.,-1.,1.), lit=smoothstep(.10,-.14,slant+ch*1.6-.05+.12*(n3(vec3(az*9.,d.y*30.,f))-.5));
          vec3 hv=air(vec3(d.x,0.,d.z)), t=mix(mix(vec3(.085,.040,.028),vec3(.36,.150,.055),lit),hv,(.34-f*.20)*exp(-ch*16.)+.10-f*.06); t+=vec3(1.,.5,.16)*exp(-ch*210.)*pow(s,8.)*.05; c=mix(c,t,e); }
        vec2 yl=floor(d.xy*220.); c+=vec3(.8,.85,1.)*step(.9985,h12(yl))*smoothstep(.25,.6,d.y)*uDusk*.35*(1.-k);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(100, 40, 24), m); o.frustumCulled = false; o.renderOrder = -5; return o;
}
