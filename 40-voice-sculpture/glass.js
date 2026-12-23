// Glass: one shader for the crystals and the cassette. The surroundings (violet studio, soft lamps) come from a formula
import * as THREE from 'three';

export const STUDIO = /* glsl */`
float box(float x,float a,float b,float s){ return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x)); }
vec3 studio(vec3 d){
  float u=d.y, az=atan(d.x,d.z);
  vec3 c=mix(vec3(.030,.016,.055),vec3(.17,.085,.30),smoothstep(-.35,.75,u));
  c+=vec3(1.0,.78,1.45)*1.9*box(az,-1.45,-.95,.10)*box(u,-.55,.80,.12);
  c+=vec3(1.7,.62,.42)*1.7*box(az,.95,1.35,.10)*box(u,-.60,.62,.12);
  c+=vec3(.95,.80,1.5)*2.2*box(u,.80,.97,.05);
  c+=vec3(.55,.36,1.1)*1.1*box(abs(az),2.2,2.6,.12)*box(u,-.4,.6,.15);
  c+=vec3(1.3,.42,.30)*.7*box(u,-.98,-.75,.10);
  return c; }`;

const VERT = /* glsl */`
attribute float aE;
varying vec3 vN,vW,vL; varying float vE; varying vec4 vC;
#ifdef CRYSTAL
attribute float aS; attribute vec4 iC; attribute vec3 iO;
#endif
void main(){
  vE=aE; vec3 p=position,n=normal; vC=vec4(0.);
#ifdef CRYSTAL
  float hh=iO.x*.5, w=iO.y, z=iO.z, cap=min(1.,hh/(w*.62));
  vL=vec3(p.x*2.,aS,p.z*2.); p=vec3(p.x*w,aS*hh+p.y*w*cap,p.z*z); vL.y=p.y/max(.02,hh); vC=iC;
  vec4 q=instanceMatrix*vec4(p,1.); n=mat3(instanceMatrix)*n;
#else
  vL=p; vec4 q=vec4(p,1.);
#endif
  q=modelMatrix*q; vW=q.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*q; }`;

const FRAG = /* glsl */`
varying vec3 vN,vW,vL; varying float vE; varying vec4 vC; uniform float uPower,uSoft;
${STUDIO}
void main(){
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(!gl_FrontFacing) N=-N;
  float nv=clamp(dot(N,V),0.,1.), fr=.04+.96*pow(1.-nv,5.);
  vec3 R=studio(reflect(-V,N)), T=refract(-V,N,.67);
#ifdef CRYSTAL
  // vC: x is selected, y is the light of the playback, z is random, w is the level of the sound
  float y=vL.y, x=vL.x;
  vec3 T2=normalize(vec3(T.x*1.7+sign(x)*.22+vC.z*.5-.25,T.y,T.z)); vec3 inside=studio(vec3(T2.x,T2.y*.6,-T2.z*.7));
  vec3 board=mix(vec3(.34,.20,.80),vec3(.60,.44,1.0),.5+.5*sin(x*5.2+vC.z*7.+y*.7));
  float view=exp(-pow(abs(y*vL.y)*3.0,1.2))+.10;
  vec3 time=mix(vec3(1.0,.27,.24),vec3(1.0,.50,.36),.5+.5*sin(x*4.+vC.z*9.));
  float bow=.55+.45*smoothstep(.15,.5,abs(fract(x*.62+vC.z*.3+.2)-.5));
  vec3 c=board*board*bow*.20+inside*.09+time*time*view*(.30+.16*vC.w);
  c+=R*(fr*.7+.02);
  c+=vE*(mix(vec3(.80,.62,1.35),vec3(1.5,.66,.46),smoothstep(.75,.1,abs(y)))*.20+min(R,vec3(1.1))*.17);
  c+=vC.y*(vec3(1.5,.75,.55)*(.35+.6*vE)+vec3(.35,.2,.5));
  float s=vC.x; c*=mix(.42,1.,s); float a=mix(.55,.86,s); if(!gl_FrontFacing){ c*=.55; a*=.75; }
  gl_FragColor=vec4(c*uPower*a,a*uSoft);
#else
  vec3 inside=studio(vec3(T.x*1.2,T.y,-T.z));
  float layer=.5+.5*sin(vW.x*2.1+vW.y*3.3+N.x*4.);
  vec3 c=min(R,vec3(.5))*(min(fr,.45)*.75+.022)+inside*.02+vec3(.10,.06,.17)*(.08+.10*layer);
  c+=vE*(mix(vec3(.62,.46,1.0),vec3(1.15,.55,.46),layer)*.045+R*.26);
  float a=.05+.16*vE+.55*fr; if(!gl_FrontFacing){ c*=.6; }
  gl_FragColor=vec4(c*uPower,a*uSoft);
#endif
}`;

export function glassMat({ crystal = false, back = false, power = 1 } = {}) {
  return new THREE.ShaderMaterial({
    defines: crystal ? { CRYSTAL: 1 } : {}, uniforms: { uPower: { value: power }, uSoft: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: !back, side: back ? THREE.BackSide : THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}

// collects polygon faces: every face has its own normal (cut glass), aE marks a bevel
export class Faces {
  constructor() { this.p = []; this.n = []; this.e = []; this.s = []; }
  quad(a, b, c, d, e = 0, s = [0, 0, 0, 0]) { this.triangle(a, b, c, e, [s[0], s[1], s[2]]); this.triangle(a, c, d, e, [s[0], s[2], s[3]]); }
  triangle(a, b, c, e = 0, s = [0, 0, 0], N = null) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = N || [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1;
    for (const [i, q] of [a, b, c].entries()) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.e.push(e); this.s.push(s[i]); }
  }
  geo() { const g = new THREE.BufferGeometry(), q = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); q('position', this.p, 3); q('normal', this.n, 3); q('aE', this.e, 1); q('aS', this.s, 1); return g; }
}
