// Snowy mountains: a height map -> one wide ray-marched picture -> the sky dome
import * as THREE from 'three';
import { NOISE } from './utils.js';

// light version of NOISE: loops are not unrolled (LOOP holds the bound)
export const NOISE_LITE = `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  float r=0.; for(int j=0;j<LOOP(8);j++){ vec3 o=vec3(j&1,(j>>1)&1,j>>2),w=mix(1.-f,f,o); r+=h13(i+o)*w.x*w.y*w.z; } return r; }
float fb3(vec3 p){ float a=.5,s=0.; for(int i=0;i<LOOP(4);i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
float crack(vec3 p){
  vec3 i=floor(p),f=fract(p); float a=9.,b=9.;
  for(int j=0;j<LOOP(27);j++){ vec3 g=vec3(j/9-1,(j/3)%3-1,j%3-1); vec3 o=vec3(h13(i+g),h13(i+g+17.3),h13(i+g+41.7)); float d=length(g+o-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d; }
  return b-a;
}`;
export const SUN = new THREE.Vector3(.72, .5, -.36).normalize();
const VERT = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const WINDOW = 'const vec4 WIN=vec4(-.72,-.05,1.44,.66);';   // the front window: azimuth start, height start, width, height (radians)

const HEIGHTS = `varying vec2 u; ${NOISE}
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float ridge(vec2 p){ float a=.5,s=0.,w=1.; mat2 m=mat2(.8,.6,-.6,.8); for(int i=0;i<10;i++){ float n=1.-abs(n2(p)*2.-1.); n*=n; s+=a*n*w; w=clamp(n*1.7,0.,1.); p=m*p*2.07+3.1; a*=.5; } return s; }
void main(){ vec2 p=(u-.5)*800.; float r=length(p); vec2 q=p+18.*vec2(n2(p*.012)-.5,n2(p*.012+9.)-.5);
  float az=atan(p.x,-p.y), sides=smoothstep(.02,.26,abs(az+.03)), k=smoothstep(70.,260.,r);
  float h=k*(6.+ridge(q*.0088+vec2(3.7,1.9))*mix(74.,128.,sides)); h*=mix(.62,1.,smoothstep(150.,330.,r)*.6+sides*.4);
  gl_FragColor=vec4(h,0.,0.,1.); }`;

const PICTURE = `precision highp float; varying vec2 u; uniform sampler2D tH; uniform vec4 uO; uniform vec3 uSun;
#define LOOP(n) (uSun.x<-9.?0:(n))
${NOISE_LITE}
float H(vec2 p){ return textureLod(tH,p/800.+.5,0.).r; }
vec3 sky(vec3 d){ float y=max(d.y,0.); vec3 c=mix(vec3(.40,.66,.98),vec3(.030,.135,.50),pow(smoothstep(0.,.70,y),.62));
  float s=max(dot(d,uSun),0.); c+=vec3(1.,.86,.62)*(pow(s,7.)*.22+pow(s,40.)*.6);
  vec2 q=d.xz/(d.y+.22); float b=0., bb=0.; for(int j=0;j<LOOP(4);j++){ bool k=(j&1)==0; vec2 r=j<2?vec2(0.):uSun.xz*(k?.16:.1); float v=fb3(k?vec3(q*1.15+vec2(4.,1.)+r,3.):vec3((q+r)*3.4,8.))*(k?.65:.35); if(j<2) b+=v; else bb+=v; }
  float m=smoothstep(.50,.72,b)*smoothstep(-.02,.12,d.y); c=mix(c,mix(vec3(.62,.75,.95),vec3(1.25,1.2,1.12),clamp(.55+(b-bb)*5.,0.,1.)),m*.72); return c; }
float shade(vec3 p){ float s=1.,t=2.; for(int i=0;i<LOOP(36);i++){ vec3 q=p+normalize(vec3(.80,.50,.30))*t; float h=q.y-H(q.xz); s=min(s,h*9./t); if(s<.01) return 0.; t+=clamp(h*.7,1.2,14.); } return clamp(s,0.,1.); }
// distant forest: tree outlines, one per cell in every layer
vec2 treeLine(float az,float el,float d,float density,float seed,float share){ float x=az*d*density, best=0., snow=0.;
  for(int k=0;k<LOOP(3);k++){ float c=floor(x)+float(k-1), h1=h12(vec2(c,seed)), h2=h12(vec2(c,seed+5.)); if(h2>share) continue;
    float h=(.55+h1*.75)*2.9/density, w=.42+.18*h2, X=(x-c-.5-(h2-.5)*.7), Y=(el*d-(-.2))/h; if(Y>1.||Y<-.6) continue;
    float q=Y*(8.+6.*h1)+h2*7.+n3(vec3(X*7.,c,2.))*1.1+X*(h1-.5)*3., f=fract(q), sh=(1.-Y)*w*(.62+.5*(1.-f))+.012; float e=abs(X)+(n3(vec3(X*30.,Y*40.,c))-.5)*.10*(1.-Y)*1.2;
    if(e<sh){ best=1.; float s=smoothstep(.55,.0,f)*.75+.3*n3(vec3(X*22.,Y*30.,c+3.)); s*=smoothstep(-.6,.35,X*2.4+.35)*.55+.5; snow=clamp(s,0.,1.); } }
  return vec2(best,snow); }
void main(){ float az=uO.x+u.x*uO.z, el=uO.y+u.y*uO.w; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)), o=vec3(0.,1.6,0.);
  vec3 L=normalize(vec3(.80,.50,.30)); vec3 haze=vec3(.36,.60,.93)+vec3(.34,.24,.10)*pow(max(dot(d,uSun),0.),3.); vec3 c=sky(d); float t=40.; bool hit=false;
  for(int i=0;i<LOOP(230);i++){ vec3 p=o+d*t; float h=p.y-H(p.xz); if(h<.0015*t){ hit=true; break; } t+=clamp(h*.42,.12+t*.0012,12.); if(t>395.) break; }
  if(hit&&el>-.04){ vec3 p=o+d*t; float e=.55+t*.0016; vec3 n=vec3(0.,2.*e,0.),g=vec3(0.); for(int j=0;j<LOOP(4);j++){ int k=j<2?0:2; float b=(j&1)==0?1.:-1.; vec3 y=vec3(0.); y[k]=1.; n[k]+=b*H(p.xz-y.xz*e*b); g[k]+=b*fb3(p*1.1+float(k)*4.5+(b<0.?y*.3:vec3(0.))); } n=normalize(n); vec3 nn=normalize(n+g*1.5);
    float slope=n.y+(fb3(p*vec3(.28,.7,.28))-.5)*.55, snow=smoothstep(.46,.60,slope);
    float s=shade(p+n*.6), nl=max(dot(nn,L),0.)*s; vec3 al=mix(vec3(.085,.115,.17)*(.6+.9*fb3(p*vec3(.9,2.2,.9))),vec3(.90,.93,.97),snow);
    c=al*(vec3(1.75,1.55,1.28)*nl+vec3(.12,.25,.56)*(.55+.45*nn.y)+vec3(.10,.10,.12)*max(dot(nn,-uSun*vec3(1.,-1.,1.)),0.));
    float or=smoothstep(26.,9.,p.y+14.*(fb3(p*.09)-.5)), trees=smoothstep(.40,.62,n3(p*vec3(1.3,.45,1.3))*.6+n3(p*vec3(2.9,.8,2.9))*.4+.12); c=mix(c,mix(vec3(.035,.07,.085),vec3(.42,.55,.72),smoothstep(.55,.8,n3(p*2.4)))*(.55+.8*nl),or*trees*.86);
    float tm=1.-exp(-t*.00115-smoothstep(26.,0.,p.y)*t*.0034); c=mix(c,haze,clamp(tm,0.,.86)); }
  // forests on the shore, from far to near
  for(int i=0;i<LOOP(4);i++){ float f=float(i); vec2 a=treeLine(az+f*.7,el+.004-.006*f+.012*sin(az*(5.+f*3.)+f),mix(150.,62.,f/3.),mix(.62,.42,f/3.),f*13.+3.,mix(.98,.72,f/3.));
    vec3 ac=mix(vec3(.028,.062,.075),vec3(.72,.84,1.),a.y*.85); ac=mix(ac,haze,mix(.55,.14,f/3.)); c=mix(c,ac,a.x); }
  c=mix(c,haze*.96,smoothstep(.030,-.012,el)*.55); gl_FragColor=vec4(c,1.); }`;

// Sky color by direction
const SKY_GLSL = `${WINDOW} uniform sampler2D tFront,tAround;
vec3 skyColor(vec3 d){ float az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.)); vec2 a=vec2((az-WIN.x)/WIN.z,(el-WIN.y)/WIN.w);
  vec3 c=texture2D(tAround,vec2(az/6.2831853+.5,clamp((el+.05)/1.62,0.,1.))).rgb; vec2 b=smoothstep(vec2(0.),vec2(.03),a)*smoothstep(vec2(0.),vec2(.03),1.-a);
  float k=b.x*(a.y<.5?step(0.,a.y):b.y); return mix(c,texture2D(tFront,a).rgb,k); }`;

export async function buildSky({ renderer, Q }) {
  const small = Q.lite || Q.detail < 1, K = small ? .5 : 1, cam = new THREE.Camera(), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const rt = (w, h, type, wrap) => { const r = new THREE.WebGLRenderTarget(w, h, { type: type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.texture.wrapS = wrap || THREE.ClampToEdgeWrapping; r.texture.anisotropy = 4; return r; };
  const hRT = rt(2048 * K, 2048 * K, THREE.HalfFloatType), heightMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEIGHTS, depthTest: false });
  quad.material = heightMat;
  const front = rt(3456 * K, 1584 * K, THREE.HalfFloatType), around = rt(1536 * K, 512 * K, THREE.HalfFloatType, THREE.RepeatWrapping);
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: PICTURE, depthTest: false, uniforms: { tH: { value: hRT.texture }, uO: { value: new THREE.Vector4() }, uSun: { value: SUN } } }), quad2 = new THREE.Mesh(quad.geometry, m);
  scene.add(quad2);
  renderer.setRenderTarget(hRT); await renderer.compileAsync(scene, cam); scene.remove(quad2); renderer.setRenderTarget(hRT); renderer.render(scene, cam); quad.material = m;
  const oldAuto = renderer.autoClear; renderer.autoClear = false;
  // drawn in tiles, so a weak graphics card does not freeze
  const draw = (r, o, bx, by) => { m.uniforms.uO.value.set(...o); const w = r.width, h = r.height; r.scissorTest = true;
    for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) { r.scissor.set(Math.floor(w * i / bx), Math.floor(h * j / by), Math.ceil(w / bx) + 1, Math.ceil(h / by) + 1); renderer.setRenderTarget(r); renderer.render(scene, cam); renderer.getContext().flush(); }
    r.scissorTest = false; };
  draw(front, [-.72, -.05, 1.44, .66], 6, 3); draw(around, [-Math.PI, -.05, Math.PI * 2, 1.62], 4, 2);
  renderer.setRenderTarget(null); renderer.autoClear = oldAuto; heightMat.dispose(); m.dispose(); hRT.dispose();
  const uTint = { value: new THREE.Color(1, 1, 1) }, tO = { tFront: { value: front.texture }, tAround: { value: around.texture } };
  const g = new THREE.Mesh(new THREE.SphereGeometry(160, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { ...tO, uTint },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 uTint; ${SKY_GLSL} void main(){ gl_FragColor=vec4(skyColor(normalize(d))*uTint,1.); }` }));
  g.frustumCulled = false; g.renderOrder = -10; return { dome: g, uTint };
}
