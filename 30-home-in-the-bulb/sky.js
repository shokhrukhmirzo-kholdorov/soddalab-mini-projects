// View behind the window: the mountains are computed once into a texture, sky and water are colored by the hour
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';
import { WALL } from './room.js';

const AZ = [-2.25, .95], EL = [-.3, .42];                // range covered by the texture: radians
const BAKE = /* glsl */`
varying vec2 vUv; uniform float uStep;
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 nd(vec2 p){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.); float a=h2(i),b=h2(i+vec2(1,0)),c=h2(i+vec2(0,1)),d=h2(i+vec2(1,1)); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
float ground(vec2 p, int n){ float a=0.,b=1.; vec2 d=vec2(0.),q=p*.42+vec2(3.1,7.7); for(int i=0;i<n;i++){ vec3 k=nd(q); d+=k.yz; a+=b*(1.-abs(k.x*2.-1.))*.75/(1.+dot(d,d)*.55)+b*k.x*.22; b*=.49; q=mat2(1.6,1.2,-1.2,1.6)*q; }
  float r=length(p), az=atan(p.x,-p.y); float t=smoothstep(6.,11.,r); return (a*1.22-.3)*t*(.72+.4*sin(az*2.1+.9)+.18*sin(az*5.3))+ .16*smoothstep(4.6,6.4,r)-.08; }
float spruce(vec2 p, float k, float score, float seed){ float i=floor(p.x/k), m=0.; for(float j=-1.;j<=1.;j++){ float c=i+j, r=h2(vec2(c,seed)), h=score*(.45+.75*r*r), x=(p.x-(c+.5+(r-.5)*.7)*k), y=p.y/h; if(y<1.&&y>-3.){ float s=fract(y*(9.+4.*r)), w=(1.-max(y,0.))*h*.23*(.55+.6*(1.-s))+.0004; m=max(m,smoothstep(w+.0016,w,abs(x))); } } return m; }
void main(){
  float az=mix(${AZ[0].toFixed(3)},${AZ[1].toFixed(3)},vUv.x), el=mix(${EL[0].toFixed(3)},${EL[1].toFixed(3)},vUv.y); vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)), o=vec3(0.,.07,0.);
  float t=4.4, h=0., setClass=0.; if(el>-.004) for(int i=0;i<220;i++){ vec3 p=o+d*t; h=p.y-ground(p.xz,7); if(h<.0012*t){ setClass=1.; break; } t+=max(h*.32,.012*uStep); if(t>24.) break; }
  float brightness=0., shade=0.; if(setClass>.5){ vec2 p=(o+d*t).xz, e=vec2(.006,0.); float a=ground(p,10); vec3 n=normalize(vec3(a-ground(p+e.xy,10),e.x*1.15,a-ground(p+e.yx,10))); vec3 l=normalize(vec3(-.75,.42,.35)); float snow=smoothstep(.3,.52,n.y+.2*(a-.7))*smoothstep(.28,.6,a+.25*n.y-.05); float al=mix(.13,.95,snow); brightness=al*max(dot(n,l),0.)*1.5; shade=al*(.35+.45*n.y+.2*max(-n.x,0.)); float tm=exp(-(t-5.)*.05); brightness*=tm; shade=mix(.3,shade,tm); float om=1.-smoothstep(.16,.3,a); brightness*=1.-.85*om; shade*=1.-.75*om; }
  // spruces on the shore: tall at the edges, lower in the middle
  float c=az+.62, kick=-.115+.075*c*c+.018*sin(az*9.)+.012*sin(az*23.); float gate=max(spruce(vec2(az,el-kick),.017,.055+.05*c*c,3.),spruce(vec2(az+.01,el-kick+.03),.027,.085+.06*c*c,8.)); gate=max(gate,smoothstep(kick+.002,kick-.004,el)); 
  float thing=smoothstep(.0085+.003*sin(az*31.)+.002*sin(az*97.),.004,el)*smoothstep(-.006,-.002,el);
  gl_FragColor=vec4(brightness,shade,max(gate,thing*.92),max(setClass,thing)); }`;

export function bakeScenery(renderer, low) {   // the shader is requested in advance, the drawing happens after the room is assembled
  const [w, h] = low ? [1536, 384] : [3072, 768], rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const m = new THREE.ShaderMaterial({ uniforms: { uStep: { value: low ? 2 : 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: BAKE, depthTest: false, depthWrite: false, toneMapped: false });
  const sc = new THREE.Scene(), lowerLabel = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), wave = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); wave.frustumCulled = false; sc.add(wave); renderer.setRenderTarget(rt); const ready = renderer.compileAsync(sc, lowerLabel); renderer.setRenderTarget(null);
  return async () => { await ready; const e = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, lowerLabel); renderer.setRenderTarget(e); wave.geometry.dispose(); m.dispose(); return rt.texture; };
}

export const OU = { uMan: { value: null }, uKick: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uLit: { value: new THREE.Color() }, uStream: { value: new THREE.Color() }, uYul: { value: 0 }, uMoon: { value: new THREE.Vector3(-.68, .3, 1) }, pourU: { value: new THREE.Vector3(0, -1, 0) }, uDome: { value: 0 }, uInnermost: { value: 0 }, uV: { value: 0 }, uCool: { value: 0 }, uSoft: { value: 0 } };
export function skyMat() {
  return new THREE.ShaderMaterial({ uniforms: OU, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: /* glsl */`
  varying vec3 vW; uniform sampler2D uMan; uniform vec3 uKick,uMid,uHorizon,uLit,uStream,uMoon,pourU; uniform float uYul,uDome,uInnermost,uV,uCool,uSoft;
  float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ return n2(p)*.5+n2(p*2.1+3.)*.27+n2(p*4.3+7.)*.15+n2(p*8.9)*.08; }
  vec3 sky(float az,float el){ float e=max(el,0.); vec3 c=mix(uHorizon,uMid,smoothstep(0.,.17,e)); c=mix(c,uKick,smoothstep(.1,.62,e));
    float b=smoothstep(.46,.8,fb(vec2(az*2.6+1.,el*11.)))*smoothstep(.02,.12,e)*(1.-smoothstep(.3,.7,e)); c=mix(c,mix(uHorizon*.55,uKick*.75,smoothstep(.0,.3,e)),b*.6);
    vec2 g=vec2(az,el)*95.; float r=h2(floor(g)); vec2 f=fract(g)-.5; c+=uYul*step(.972,r)*smoothstep(.16,.0,length(f-(vec2(h2(floor(g)+7.),h2(floor(g)+3.))-.5)*.6))*vec3(.8,.9,1.2)*(1.-b)*smoothstep(.06,.2,e)*(r-.955)*30.*(1.-min(uSoft*.4,1.));
    vec2 m=(vec2(az,el)-uMoon.xy)*vec2(cos(uMoon.y),1.); float R=.03, d=length(m), s=length(m-vec2(.0135,.0085)); float moon=smoothstep(R,R-.0016,d)*smoothstep(R-.004,R+.0005,s); c+=uMoon.z*(moon*vec3(2.6,2.3,1.85)*(.8+.3*n2(m*160.))+vec3(.11,.13,.2)*exp(-d*13.)*.8);
    float q=max(0.,cos(az-pourU.x)*cos(el)*cos(pourU.y)+sin(el)*sin(pourU.y)); c+=uHorizon*(pow(q,24.)*.8+pow(q,900.)*9.)*pourU.z; return c; }
  vec4 manL(float az,float el,float l){ return textureLod(uMan,vec2((az+2.25)/3.2,(el+.3)/.72),l); }
  vec4 man(float az,float el){ vec4 s=manL(az,el,0.); if(uSoft>.01){ s=vec4(0.); float r=.0011*exp2(uSoft); for(int i=0;i<6;i++){ float a=float(i)*1.0472+.3; s+=manL(az+cos(a)*r,el+sin(a)*r,uSoft); } s/=6.; } return s; }
  vec3 mountain(vec3 c,vec4 m,float el){ vec3 t=uLit*m.r+uStream*m.g; t=mix(t,mix(uHorizon,uMid,.35),.34*exp(-max(el,0.)*26.)+.06); return mix(c,t,m.a); }
  void main(){
    vec3 d=normalize(vW-cameraPosition); float az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.)); vec3 c; vec4 m=man(az,el);
    if(el>-.002) c=mountain(sky(az,el),m,el);
    else { float k=1./(-el+.012), rp=(n2(vec2(az*k*1.6+1.5*cos(uV),k*5.+1.5*sin(uV)))-.5)*.012+(n2(vec2(az*k*6.+2.4*sin(uV),k*17.+2.4*cos(uV)))-.5)*.006; float a2=az+rp*.35, e2=-el*1.02+abs(rp)*1.3; vec4 r=man(a2,e2); r.b*=.0; c=mountain(sky(a2,e2),r,e2); c=mix(c*.72,uKick*.35,smoothstep(.02,.28,-el)*.7); c*=.86+.3*n2(vec2(az*k*2.2,k*9.)); }
    c=mix(c,uStream*vec3(.028,.036,.04)+uHorizon*.012,smoothstep(.2,.8,m.b));
    // window: a faint reflection of the room lights, frost at the edges when it is cold
    float edge=min(min(vW.y-${WALL.low},${WALL.top}-vW.y),.6); c=mix(c,vec3(.32,.42,.55)*(uMid*1.2+uInnermost*.12),uCool*.55*smoothstep(.34,.0,edge+(fb(vW.xy*9.+vW.zy*9.)-.5)*.32));
    c+=uInnermost*vec3(1.,.55,.22)*(.012+.05*exp(-pow((vW.y-1.95)*5.,2.)-pow((vW.x+.95)*3.4,2.)));
    // glass of the bulb: a large arc seen from inside, with warm highlights on it
    if(uDome>.001){ vec2 p=vec2(vW.x,vW.y); float r=length((p-vec2(-.55,.62))*vec2(1.,.96)), a=atan(p.y-.62,p.x+.55), g=0.; for(int i=0;i<5;i++){ float q=float(i), R=1.94-q*q*.035-q*.035; g+=smoothstep(.022+.012*q,.0,abs(r-R))*pow(.5+.5*sin(a*(2.3+q*.7)+q*1.9+.4),2.4)*(1.-.15*q); } float ic=smoothstep(1.96,1.9,r);
      c=mix(c*.8,c,ic); c+=uDome*(vec3(1.,.5,.17)*g*(.12+uInnermost*.75)+uMid*.5*g+vec3(.12,.2,.42)*smoothstep(.09,.0,abs(r-1.9))*.5); }
    gl_FragColor=vec4(c,1.); }` });
}

export function buildWindow(mat) {
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.3), mat), b = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.3), mat);
  a.position.set(-.95, 1.5, WALL.z - .13); b.position.set(WALL.left - .03, 1.5, -.1); b.rotation.y = Math.PI / 2; g.add(a, b); return g;
}

// ---------- colors by hour: [hour, top, middle, horizon, mountain light, mountain shade, stars, moon, height of the sun] ----------
const J = [
  [0, 0x050a1c, 0x0b1a3c, 0x14284f, 0x2a3c66, 0x1a2a50, 1, 1, -.6], [4.5, 0x060c22, 0x0f2146, 0x24345f, 0x2e4270, 0x1c2d55, .9, .8, -.3], [6.3, 0x1c3568, 0x5a6da0, 0xe08a6a, 0xc98b78, 0x40558a, .15, .2, -.02], [7.6, 0x3a6cb4, 0x8fb2dc, 0xffc78e, 0xffc89a, 0x6d8cc0, 0, 0, .1], [10, 0x3f7fd0, 0x8fc0ee, 0xd4e6f4, 0xffffff, 0x86a8d6, 0, 0, .5],
  [15, 0x3f7ccb, 0x90bdea, 0xd8e4ee, 0xfff6e6, 0x84a4d0, 0, 0, .5], [17.6, 0x39609f, 0x94a5cc, 0xffb878, 0xffbd86, 0x6780b4, 0, 0, .1], [19, 0x1b346f, 0x54619c, 0xe88878, 0xd08d84, 0x3f5490, .2, .5, -.02], [20, 0x0d1f4c, 0x2b4180, 0xa0688c, 0x565f92, 0x263a70, .7, 1, -.2], [21.2, 0x081434, 0x162c5e, 0x4a4678, 0x465a8e, 0x223663, 1, 1, -.5], [24, 0x050a1c, 0x0b1a3c, 0x14284f, 0x2a3c66, 0x1a2a50, 1, 1, -.6]];
const JR = J.map((j) => [j[0], ...j.slice(1, 6).map((c) => new THREE.Color(c)), ...j.slice(6)]);
export function hourColors(h, exit) {
  h = ((h % 24) + 24) % 24; let i = 1; while (i < JR.length - 1 && h > JR[i][0]) i++; const a = JR[i - 1], b = JR[i], f = ease(0, 1, (h - a[0]) / (b[0] - a[0]));
  ['uKick', 'uMid', 'uHorizon', 'uLit', 'uStream'].forEach((n, k) => OU[n].value.copy(a[k + 1]).lerp(b[k + 1], f)); OU.uYul.value = lerp(a[6], b[6], f); OU.uMoon.value.z = lerp(a[7], b[7], f);
  const day = keys(h, [[0, 0], [5.4, 0], [8, .75], [11, 1], [15, 1], [18, .55], [19.4, .08], [20.4, 0], [24, 0]]); OU.pourU.value.set(h < 12 ? -1.7 : -.95, lerp(a[8], b[8], f), ease(-.12, .1, lerp(a[8], b[8], f)) * (1 - ease(.3, .5, lerp(a[8], b[8], f)))); if (exit) exit.day = day; return day;
}
