// Frozen lake: mirror, ring waves, a web of light, cracks in the ice. Also the shared GLSL for what water and ice see around them
import * as THREE from 'three';
import { SUN, NOISE_LITE } from './sky.js';

export const LAKE_Y = -2.6;

// LOOP: hides the loop bound from the compiler, so it does not unroll the loop and the shader builds fast
export const CAUSTICS = `uniform float uPhase;
#define LOOP(n) (uPhase<-9.?0:(n))
float caustic(vec2 p){ vec2 q=mod(p,6.2831853)-250.,i=q; float c=1.; float k[5]=float[5](-3.,-2.,1.,2.,-1.);
  for(int n=0;n<LOOP(5);n++){ float t=uPhase*k[n]+float(n); i=q+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(q.x/(sin(i.x+t)/.005),q.y/(cos(i.y+t)/.005))); }
  c/=5.; c=1.17-pow(c,1.4); return pow(abs(c),8.); }
vec3 causticColor(vec2 p,float s){ vec3 r=vec3(0.); for(int j=0;j<LOOP(3);j++) r[j]=caustic(p+vec2(s,-s)*float(1-j)); return r; }`;
// sharp web of light: moving cell borders (needs NOISE_LITE). x: distance to a border, y: to a corner
const WEB = `vec2 web(vec2 p,float k){ vec2 i=floor(p),f=p-i; float a=9.,b=9.,c=9.; for(int j=0;j<LOOP(9);j++){ vec2 g=vec2(j%3-1,j/3-1),q=i+g; float h1=h12(q),h2=h12(q+17.3); vec2 o=.5+.42*vec2(sin(uPhase*k+6.283*h1),cos(uPhase*k+6.283*h2)); float d=length(g+o-f); if(d<a){c=b;b=a;a=d;} else if(d<b){c=b;b=d;} else if(d<c) c=d; } return vec2(b-a,c-a); }
float strand(vec2 p,float k,float w){ vec2 t=web(p,k); float e=.012+fwidth(p.x)*.8+fwidth(p.y)*.35, n=smoothstep(.42,.0,t.y); w*=.55+1.6*n; return smoothstep(w+e,w*.25,t.x)*(.55+.9*n)+smoothstep(w*5.,0.,t.x)*.10; }`;

// surroundings(o,d,l): what is seen from point o in direction d (the mountain cube or the lake)
export const SURROUNDINGS = `uniform samplerCube tDay,tWarm; uniform float uWarm; uniform vec3 uSun;
vec3 cubeColor(vec3 d,float l){ vec3 a=textureLod(tDay,d,l).rgb; return uWarm>.001?mix(a,textureLod(tWarm,d,l).rgb,uWarm):a; }
vec3 surroundings(vec3 o,vec3 d,float l){ vec3 nt; if(d.y>-.012) nt=cubeColor(vec3(d.x,max(d.y,.004),d.z),l)+vec3(1.,.93,.8)*pow(max(dot(d,uSun),0.),700.)*16.*(1.-uWarm*.8);
  else { float t=min((${LAKE_Y.toFixed(2)}-o.y)/d.y,60.); vec2 p=o.xz+d.xz*t; float F=.08+.92*pow(1.+d.y,4.); vec3 r=cubeColor(vec3(d.x,max(-d.y,.01),d.z),l+1.);
  float R=length(p); vec3 c=mix(mix(vec3(.03,.16,.42),vec3(.16,.46,.84),.5+.5*sin(p.x*.9+sin(p.y*.7)*1.3)),r,clamp(F+.12,0.,1.)); c*=1.-.35*uWarm;
  nt=c+causticColor(p*.72,.04)*vec3(1.45,1.3,1.05)*exp(-R*R*.045)*(1.-.6*uWarm); } return nt; }`;

export function buildLake(cubeU) {
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: false });
  const U = { ...cubeU, tMirror: { value: rt.texture }, uMirror: { value: new THREE.Matrix4() }, uWaves: { value: 1 }, uFrost: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uLight: { value: 1 }, uBelow: { value: new THREE.Vector4(0, 0, 1.6, 1) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D tMirror; uniform mat4 uMirror; uniform float uWaves,uFrost,uLight; uniform vec3 uTint; uniform vec4 uBelow; ${CAUSTICS} ${NOISE_LITE} ${WEB} ${SURROUNDINGS}
    void main(){ vec3 V=normalize(w-cameraPosition); float D=length(w-cameraPosition); vec2 p=w.xz; float R=length(p-uBelow.xy);
      // ring waves and fine ripples
      float az=atan(p.y,p.x), kr=R*7.2-uPhase*11., am=uWaves*exp(-R*.30)*smoothstep(.1,1.,R); vec2 rd=(p-uBelow.xy)/max(R,.01);
      vec2 g=rd*(cos(kr+.35*sin(az*3.+uPhase))*.15+cos(R*3.1-uPhase*6.)*.06)*am;
      float so=1./(1.+D*.05); vec2 mk=vec2(n3(vec3(p*3.1,2.))-.5,n3(vec3(p*3.1,9.))-.5)*.045+vec2(n3(vec3(p*11.,4.))-.5,n3(vec3(p*11.,7.))-.5)*.028; g+=mk*so;
      vec3 N=normalize(vec3(-g.x,1.,-g.y)); float nv=max(dot(-V,N),0.), F=.06+.94*pow(1.-nv,4.2);
      // inside the ice: cracks at two depths, bubbles
      vec3 T=refract(V,N,1./1.31); vec2 a=p+T.xz/max(-T.y,.2)*.10, b=p+T.xz/max(-T.y,.2)*.75; float s1=fb3(vec3(p*.23,1.)), s2=fb3(vec3(b*.55,5.));
      vec3 c=mix(vec3(.006,.060,.24),vec3(.035,.24,.62),smoothstep(.25,.7,s2)); c=mix(c,vec3(.30,.60,.92),smoothstep(.55,.82,s1)*.16);
      float y1=crack(vec3(a*.42+vec2(n3(vec3(a*1.6,1.)),n3(vec3(a*1.6,6.)))*.35,1.5)), y2=crack(vec3(b*.9+3.,4.5));
      float Y1=smoothstep(.030+D*.0008,.0,y1), Y2=smoothstep(.10,.0,y2); c+=vec3(.55,.75,.95)*(Y1*.60+Y2*.10)*(.4+.6*n3(vec3(p*2.,3.)));
      // mirror image
      vec4 q=uMirror*vec4(w,1.); vec2 uv=q.xy/q.w+g*vec2(.55,1.1)*(.35+1.4/(1.+D*.12)); vec3 r=texture2D(tMirror,uv).rgb; r=mix(r,texture2D(tMirror,uv+vec2(.0,.006)).rgb,.5); r*=mix(vec3(.40,.62,.96),vec3(1.),smoothstep(.75,1.6,max(r.r,r.b*.6))*.6+.12+.35*uWarm);
      float qv=smoothstep(.52,.72,fb3(vec3(p*vec2(.32,.5)+7.,2.))+.10*n3(vec3(p*5.,1.)))*smoothstep(2.6,6.,R)*.8;
      c=mix(c,r,clamp(F*(1.-qv*.75)+.10,0.,1.));
      // caustics: strong under the ball, fading outwards
      vec2 kp=p+g*1.6; float ek=exp(-R*R*.030)*1.15+exp(-R*R*.28)*1.7; vec2 bq=kp+vec2(n3(vec3(kp*1.3,1.)),n3(vec3(kp*1.3,5.)))*.55; float k1=strand(bq*1.15,3.,.055), k2=strand(bq*2.3+4.,-4.,.05); c*=.80; c+=(vec3(1.05,1.12,1.12)*k1*1.15+vec3(.55,.85,1.1)*k2*.38)*min(ek,1.7)*uLight*mix(.45,1.,uBelow.w);
      float hq=pow(.5+.5*sin(kr+.35*sin(az*3.+uPhase)),9.)*am; c+=vec3(.55,.80,1.05)*hq*.75*uLight;
      c+=vec3(.55,.62,.62)*exp(-R*R*.55)*uLight*uBelow.w*.16; c*=1.-.30*exp(-pow((R-uBelow.z*1.05)*1.25,2.))*uBelow.w;
      // powder snow and the ring of freezing
      vec3 qc=vec3(.80,.89,1.)*(.62+.35*n3(vec3(p*7.,3.)))+vec3(.25,.2,.12); c=mix(c,qc,qv*.12);
      float qr=uFrost*9.5, qn=n3(vec3(az*7.,R*2.4,1.))*.9+n3(vec3(az*23.,R*5.,3.))*.5+.6*crack(vec3(p*1.7,8.)); float qz=smoothstep(qr,qr-1.8,R+qn)*step(.001,uFrost); float qt=smoothstep(.10,.0,crack(vec3(p*2.6+qn*.3,8.)))+.5*smoothstep(.10,0.,crack(vec3(p*6.,3.))); c=mix(c,vec3(.72,.90,1.10),clamp(qt,0.,1.)*qz*.55*smoothstep(1.,.75,uFrost)); c+=vec3(.7,.95,1.3)*exp(-pow((R+qn-qr)*2.2,2.))*step(.001,uFrost)*smoothstep(1.,.6,uFrost)*1.1;
      // path of sunlight and glints
      vec3 H=normalize(uSun-V); float sp=pow(max(dot(N,H),0.),420.)*3.; vec2 cell=floor(p*26.); float uc=step(.988,h12(cell))*pow(.5+.5*sin(uPhase*floor(4.+h12(cell+3.)*9.)+h12(cell+7.)*6.28+D),10.);
      c+=vec3(1.,.93,.8)*(sp+uc*1.5*smoothstep(26.,4.,D))*(1.-uWarm*.7);
      c*=mix(vec3(1.),uTint,.55+.40*uWarm); float h=smoothstep(14.,60.,-w.z); c=mix(c,vec3(.34,.57,.90)*uTint,h*.5); gl_FragColor=vec4(c,1.); }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 90).rotateX(-Math.PI / 2), mat); m.position.set(0, LAKE_Y, -33); m.frustumCulled = false; m.renderOrder = -5;

  const ak = new THREE.PerspectiveCamera(), d = new THREE.Vector3(), pl = new THREE.Plane(), v4 = new THREE.Vector4(), qv = new THREE.Vector4();
  // oblique clipping plane: ground below the lake stays out of the mirror
  function drawMirror(renderer, camera, scene, hidden) {
    camera.updateMatrixWorld(); ak.position.copy(camera.position); ak.position.y = 2 * LAKE_Y - ak.position.y; camera.getWorldDirection(d); d.y *= -1; ak.up.set(0, 1, 0); ak.lookAt(d.add(ak.position)); ak.updateMatrixWorld();
    ak.projectionMatrix.copy(camera.projectionMatrix); U.uMirror.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(ak.projectionMatrix).multiply(ak.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(d.set(0, 1, 0), new THREE.Vector3(0, LAKE_Y, 0)).applyMatrix4(ak.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = ak.projectionMatrix.elements;
    qv.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(qv)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w;
    ak.projectionMatrixInverse.copy(ak.projectionMatrix).invert();
    m.visible = false; const old = hidden.map((o) => o.visible); hidden.forEach((o) => { o.visible = false; });
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, ak); renderer.setRenderTarget(null); m.visible = true; hidden.forEach((o, i) => { o.visible = old[i]; });
  }
  return { lake: m, U, drawMirror, resize: (w, h) => rt.setSize(Math.max(64, w | 0), Math.max(64, h | 0)) };
}
export const cubeUniforms = (tDay, tWarm) => ({ tDay: { value: tDay }, tWarm: { value: tWarm }, uWarm: { value: 0 }, uPhase: { value: 0 }, uSun: { value: SUN } });
