// Sky and sea inside a frame (every view has its own colors)
import * as THREE from 'three';
import { NOISE_FAST as NOISE } from './materials.js';

const C = (h) => new THREE.Color(h);
const SKY = /* glsl */ `
uniform vec3 uTop,uHorizon,uCloudQ,uCloudY,uSunR; uniform vec3 uSun; uniform vec4 uOs; uniform float uF;   // uOs: amount of cloud, size of the sun, stars, glow
float cloud(vec2 u){ float a=6.2831853*uF; vec3 p=vec3(u+vec2(cos(a),sin(a))*.35,1.7+sin(a)*.12); return fb3(p)*.62+fb3(p*2.7+3.1)*.3+n3(p*13.)*.08; }
vec3 sky(vec3 d, float whole){
  float h=max(d.y,0.); vec3 c=mix(uHorizon,uTop,pow(smoothstep(0.,.42,h),.62)); float s=max(dot(d,uSun),0.);
  c+=uSunR*(pow(s,9.)*.22+pow(s,70.)*.5);
  if(whole>.5){
    vec2 u=vec2(d.x*(2.9-h*1.6),h*7.4+d.x*.5); float b=cloud(u), b2=cloud(u+normalize(uSun.xz+1e-3)*.22+vec2(0.,.1)), m=smoothstep(1.-uOs.x,1.-uOs.x+.24,b)*smoothstep(.0,.05,h);
    float y=clamp((b-b2)*4.6+.30,0.,1.); vec3 bc=mix(uCloudQ,uCloudY,y*(.35+.65*pow(s,3.)+.15)); bc+=uSunR*pow(s,18.)*.35*y;
    if(uOs.z>0.){ vec3 g=floor(d*190.); float r=h13(g); c+=vec3(.8,.9,1.)*step(.9975,r)*smoothstep(.05,.3,h)*uOs.z*(.6+.4*sin(6.2831853*(uF*22.+r*40.))); }
    if(uOs.w>0.){ float x=d.x*5.+fb3(vec3(d.x*4.,uF*0.+1.,cos(6.2831853*uF)*.6))*3.2, q=pow(.5+.5*sin(x*2.1),4.); c+=mix(vec3(.05,.9,.55),vec3(.25,.35,.95),smoothstep(.12,.4,h))*q*smoothstep(.06,.14,h)*(1.-smoothstep(.16,.42,h))*(.55+.45*n3(vec3(d.x*42.,2.,uF*0.)))*uOs.w; }
    c=mix(c,bc,m*.94);
    c+=uSunR*6.*step(uOs.y,1.)*smoothstep(uOs.y,mix(uOs.y,1.,.3),s)*(1.-m*.75);   // disc of the sun or the moon
  }
  return c; }`;

export function skyItsForm(o) {
  return {
    uTop: { value: C(o.top) },
    uHorizon: { value: C(o.horizon) },
    uCloudQ: { value: C(o.cloudQ) },
    uCloudY: { value: C(o.cloudY).multiplyScalar(o.by ?? 1) },
    uSunR: { value: C(o.sunR).multiplyScalar(o.sunK ?? 1) },
    uSun: { value: new THREE.Vector3(...o.sun).normalize() },
    uOs: { value: new THREE.Vector4(o.cloud, o.sunSize, o.star ?? 0, o.glow ?? 0) },
    uF: { value: 0 },
  };
}
export function buildSky(U) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(60, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: U,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vD; ${NOISE}\n${SKY}\nvoid main(){ gl_FragColor=vec4(sky(normalize(vD),1.),1.); }`,
    }),
  );
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

// sea: Gerstner waves; uE strength of the sloshing, uOg tilt of the water level
export function buildSea(U, { water, foam = 0xffffff, cliff = [0, 0, 1, 1], high = 1, clear = 0, mirror = 0.5, low }) {
  const nx = low ? 90 : 130,
    nz = low ? 80 : 120,
    g = new THREE.PlaneGeometry(1, 1, nx, nz),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const v = 0.5 - P.getY(i),
      z = 7.6 - 52 * v ** 2.6;
    P.setXYZ(i, P.getX(i) * (9 + (7.6 - z) * 1.15), 0, z);
  }
  const S = {
    uWater: { value: C(water) },
    uFoam: { value: C(foam) },
    uCliff: { value: new THREE.Vector4(...cliff) },
    uE: { value: 0 },
    uOg: { value: 0 },
    uBump: { value: high },
    uSharp: { value: clear },
    uMirror: { value: mirror },
    uLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: Object.assign(S, U),
      vertexShader: `
    uniform float uF,uE,uOg,uBump; varying vec3 vW; varying vec3 vN; varying float vT;
    void swell(inout vec3 p, inout vec3 n, inout float t, vec2 q, vec2 d, float l, float a, float c){ float k=6.2831853/l, f=k*dot(d,q)-6.2831853*c*uF, s=sin(f), o=cos(f);
      p+=vec3(d.x*a*.8*o, a*s, d.y*a*.8*o); n-=vec3(d.x*k*a*o, k*a*s*.75, d.y*k*a*o); t+=s*a; }
    void main(){ vec2 q=position.xz; vec3 p=position, n=vec3(0.,1.,0.); float t=0., u=uBump*(1.+uE*.45)*mix(1.,.25,smoothstep(8.,34.,-q.y));
      swell(p,n,t,q,normalize(vec2(.5,1.)),4.6,.17*u,9.); swell(p,n,t,q,normalize(vec2(-.62,.8)),3.1,.105*u,13.); swell(p,n,t,q,normalize(vec2(.95,.35)),2.2,.07*u,16.);
      swell(p,n,t,q,normalize(vec2(-.2,1.)),1.35,.038*u,21.); swell(p,n,t,q,normalize(vec2(.75,-.6)),.82,.024*u,27.); swell(p,n,t,q,normalize(vec2(-.8,-.5)),1.05,.03*u,24.);
      float w=uE*.42*smoothstep(-6.,5.,q.y); float f=q.x*1.15-6.2831853*uF*19.; p.y+=w*sin(f); n.x-=w*1.15*cos(f); t+=w*sin(f)*.5;
      float k=uOg*smoothstep(-26.,2.,q.y); p.y+=p.x*tan(k); n.x-=k;
      vW=p; vN=normalize(n); vT=t; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vW; varying vec3 vN; varying float vT; uniform vec3 uWater,uFoam; uniform vec4 uCliff,uLamp; uniform float uE,uBump,uSharp,uMirror; ${NOISE}\n${SKY}
    float white(vec2 p, vec2 v, float s){ float a=fract(uF*12.+s), b=fract(a+.5), w=abs(a*2.-1.); return mix(fb3(vec3(p-v*a,s)),fb3(vec3(p-v*b+5.3,s+3.)),w); }
    void main(){ vec2 q=vW.xz; float D=length(vW-cameraPosition), e=.06; vec2 v=vec2(.5,1.1); float y=1./(1.+D*.11);
      float a=white(q*2.6,v,1.), bx=white((q+vec2(e,0.))*2.6,v,1.), bz=white((q+vec2(0.,e))*2.6,v,1.), m=n3(vec3(q*17.,1.+sin(uF*6.2831853*8.)*.7))-.5;
      vec3 N=normalize(vN+vec3(a-bx,0.,a-bz)*(7.5*y+.8)+vec3(m,0.,-m)*.22*y), V=normalize(cameraPosition-vW), R=reflect(-V,N); R.y=abs(R.y)*.75+.20; R=normalize(R);
      float fr=.03+.97*pow(1.-max(dot(N,V),0.),4.2); vec3 ak=sky(R,0.)*.72; float s=max(dot(R,uSun),0.); ak+=uSunR*(pow(s,60.)*2.2+pow(s,420.)*9.)*(uOs.y<1.?1.:0.);
      vec3 inside=uWater*(.35+1.1*smoothstep(-.25,.4,vT))+uWater*uSunR*.4*pow(max(dot(-V,uSun),0.),2.)*smoothstep(0.,.3,vT);
      vec2 qd=(q-uCliff.xy)/uCliff.zw; float r=length(qd)+(a-.5)*.42, shallow=smoothstep(2.1,.9,r)*uSharp; inside=mix(inside,vec3(.12,.55,.5),shallow);
      vec3 c=mix(inside,ak,clamp(fr,0.,1.)*uMirror);
      float wave=fb3(vec3(q*5.2+v*.0,2.)+vec3(0.,0.,sin(uF*6.2831853*5.)*.5)), hint=1.-abs(2.*white(q*vec2(1.5,2.3),v*.8,4.)-1.);
      float bk=uBump*(1.+uE*1.1), qi=smoothstep(.09*bk+.02,.30*bk+.05,vT+(a-.5)*.3)*smoothstep(.36,.54,wave)*1.35 + smoothstep(.9,.99,hint)*.32*smoothstep(.4,.65,wave)*y;
      float qo=smoothstep(1.55,1.0,r)*smoothstep(.36,.56,wave+.18*sin(6.2831853*(r*2.2+uF*18.)))+smoothstep(1.2,1.02,r)*.7;
      float k=clamp(qi+qo+uE*.34*smoothstep(.5,.72,wave)*smoothstep(-2.,5.,q.y),0.,1.);
      vec3 yz=uHorizon*.6+uCloudY*.42+uTop*.9; yz=mix(dot(yz,vec3(.3,.6,.1))*vec3(1.02,1.12,1.22),yz,.35)*1.3; vec3 kr=uFoam*(yz+uSunR*.12*max(dot(N,uSun),0.)+.05); c=mix(c,kr,k*.93);
      float cd=length(q-uLamp.xy); c+=vec3(1.,.55,.2)*uLamp.w*exp(-cd*.55)*(.12+fr*1.1)*(.4+a);
      c=mix(c,uHorizon*.95+uSunR*.05,smoothstep(9.,44.,D)*.86);
      gl_FragColor=vec4(c,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.S = S;
  return m;
}

// for the frame on the screen: layers of cloud around the foot of the cliff
export function cloudLayer(U, n = 6) {
  const G = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 4.4, 1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uS: { value: i * 3.7 }, uB: { value: i / (n - 1) }, ...U },
        vertexShader:
          'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
        fragmentShader: `varying vec2 vU; varying vec3 vW; uniform float uS,uB; ${NOISE}\n${SKY}
      float hold(vec2 u){ float a=fract(uF*3.+uS*.13), b=fract(a+.5), w=abs(a*2.-1.); vec2 v=vec2(2.4,.35); vec3 p=vec3(u,uS); return mix(fb3(p-vec3(v*a,0.))*.7+fb3((p-vec3(v*a,0.))*2.9)*.3, fb3(p-vec3(v*b-9.,0.))*.7+fb3((p-vec3(v*b-9.,0.))*2.9)*.3, w); }
      void main(){ vec2 u=vec2(vW.x*.52+uS,vW.y*.8); float a=hold(u), b=hold(u+vec2(.16,.24)), h=vU.y+(a-.5)*1.15; float al=smoothstep(.80,.40,h)*smoothstep(.15,.42,a+.35*(1.-vU.y));
        vec3 d=normalize(vW-cameraPosition); float s=pow(max(dot(d,uSun),0.),4.), y=clamp((a-b)*4.2+.45,0.,1.);
        vec3 white=mix(uCloudY,vec3(max(uCloudY.r,uCloudY.b))*vec3(1.,.92,.88),.5); vec3 c=mix(uTop*.62+uHorizon*.10,white*.95+uHorizon*.25,y*(.55+.45*s)*.95+.05)+uSunR*.22*s*y; c*=mix(.8,1.08,uB)*(.72+.5*vU.y); gl_FragColor=vec4(c,al*.93); }`,
      }),
    );
    m.position.set(0, 0.75 - i * 0.3, -3.2 + i * 1.45);
    m.renderOrder = 5 + i;
    G.add(m);
  }
  return G;
}
