// Thread of light: it leaves the headphones in waves and straightens along the axis of the sculpture. Its brightness follows the level of the recording
import * as THREE from 'three';
import { pieces } from './signal.js';
import { SPAN, CRYSTALS } from './sculpture.js';
import { H, D } from './state.js';
import { ease, lerp } from '../shared/utils.js';

const VERT = /* glsl */`
uniform float uX0,uX1,uAy,uY0,uPhase,uPlanes; varying vec2 vU; varying float vX;
vec3 path(float u){
  float x=mix(uX0,uX1,u), s=x-uX0, k=smoothstep(uPlanes,uPlanes-7.5,x), b=smoothstep(0.,1.6,s);
  float y=mix(uAy,uY0,smoothstep(uPlanes-1.,uPlanes-9.,x))+k*b*(.62*sin(s*1.45-uPhase-.4)+.20*sin(s*2.6+uPhase));
  float z=k*b*.55*sin(s*.8+uPhase)+(.55+.75*sin(min(s,2.4)*1.31))*(1.-smoothstep(1.2,3.6,s)); return vec3(x,y,z); }
void main(){
  float u=uv.x, v=uv.y-.5; vec3 p=path(u), q=path(u+.0015); vec3 t=normalize(q-p); vX=p.x;
  float k=smoothstep(uPlanes,uPlanes-7.,p.x), a=sin((p.x-uX0)*.85+uPhase)*1.0*k+.25; vec3 n=normalize(cross(t,vec3(0.,0.,1.))), b=cross(t,n);
  vec3 side=cos(a)*n+sin(a)*b; float en=mix(.050,.34,k)*smoothstep(-.02,.05,u);
  vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(p+side*v*en,1.); }`;
const FRAG = /* glsl */`
uniform float uHeader,uTail,uPlanes,uPhase,uPower,uB0,uB1,cutU,uPos; uniform sampler2D tPower; varying vec2 vU; varying float vX;
void main(){
  float v=abs(vU.y-.5)*2., k=smoothstep(uPlanes,uPlanes-7.,vX);
  float header=1.-smoothstep(uHeader-.5,uHeader,vX), tail=smoothstep(uTail-.8,uTail+.8,vX); float al=header*tail; if(al<.003) discard;
  float w=(vX+${(SPAN / 2).toFixed(2)})/${SPAN.toFixed(2)}, power=texture2D(tPower,vec2(clamp(mix(w,fract(w*1.2-uPhase*.32),k),0.,1.),.5)).r;
  float grain=0.; for(int i=0;i<4;i++){ float c=-.78+float(i)*.52+.10*sin(vX*2.3+float(i)*2.+uPhase); grain+=exp(-pow((vU.y*2.-1.-c)*9.,2.)); }
  float rim=smoothstep(.80,.97,v)*(1.-smoothstep(.97,1.,v));
  vec3 bin=vec3(.72,.34,1.15), time=vec3(1.5,.50,.42); vec3 c=mix(bin,time,smoothstep(.25,.85,vU.y+.2*sin(vX*1.4)));
  float yo=(.34+grain*.55+rim*1.25)*(.55+.8*power);
  float narrow=1.-k; yo=mix(yo,(.35+1.6*power)*(1.-v*v),narrow);
  yo+=1.8*exp(-pow((vX-uHeader+.25)*3.,2.));
  float inside=smoothstep(uB0-.03,uB0+.03,vX)*(1.-smoothstep(uB1-.03,uB1+.03,vX)); al*=mix(1.,inside,cutU*step(uPlanes-1.,vX));
  gl_FragColor=vec4(c*yo*al*uPower,al*.12*k); }`;

export function buildIp(X0) {
  const n = 420, g = new THREE.PlaneGeometry(1, 1, n, 8), tex = new THREE.DataTexture(new Uint8Array(CRYSTALS * 4), CRYSTALS, 1); tex.magFilter = tex.minFilter = THREE.LinearFilter;
  { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) P.setXYZ(i, U.getX(i), U.getY(i), 0); }
  const u = { uX0: { value: X0 }, uX1: { value: SPAN / 2 + .1 }, uAy: { value: 2 }, uY0: { value: 1.3 }, uPhase: { value: 0 }, uPlanes: { value: -SPAN / 2 }, uHeader: { value: 0 }, uTail: { value: -99 }, uPower: { value: 1 }, uB0: { value: 0 }, uB1: { value: 0 }, cutU: { value: 0 }, tPower: { value: tex } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3;
  return {
    o,
    recording(z) { const b = pieces(z, CRYSTALS); for (let i = 0; i < CRYSTALS; i++) tex.image.data.set([b[i] * 255, 0, 0, 255], i * 4); tex.needsUpdate = true; },
    update(v, s, st) {
      const bx = v < 4.4 ? lerp(X0 - .3, -SPAN / 2 - .3, ease(.35, 4.7, v) * .5 + Math.min(1, Math.max(0, (v - .35) / 4.05)) * .5) : lerp(-SPAN / 2 - .3, SPAN / 2 + .3, Math.min(1, (v - 4.4) / 3.7));
      u.uHeader.value = bx + (v > 4.4 ? 0 : 0); u.uPhase.value = Math.PI * 2 * 9 * s.f; u.uAy.value = st.y;
      u.uTail.value = v < 8.2 ? -99 : lerp(X0, -SPAN / 2 + .3, ease(8.2, 9.6, v)); u.cutU.value = ease(D.cut, D.cut + .4, v); u.uB0.value = (H.A / H.z.D - .5) * SPAN; u.uB1.value = (H.B / H.z.D - .5) * SPAN;
      u.uPower.value = (1 - ease(D.cut + .3, D.cut + 1.4, v)) * (1 - ease(D.innermost, D.innermost + .8, v)); m.depthWrite = v < 5.5; o.visible = v < D.cut + 1.5;
    },
  };
}
