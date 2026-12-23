// Two golden planes: the edges of the selection. They rise from the podium and sink again after the cut
import * as THREE from 'three';
import { timeToX } from './sculpture.js';
import { H, D } from './state.js';
import { ease } from '../shared/utils.js';

const VERT = `varying vec3 vP,vN,vW; void main(){ vP=uv.x>-9.?position:position; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */`
uniform vec3 uO; uniform float uOver; varying vec3 vP,vN,vW;
void main(){
  if(vW.y<0.) discard; vec2 q=vec2(abs(vP.z)/uO.z,abs(vP.y)/uO.y); vec2 m=max(vec2((1.-q.x)*uO.z,(1.-q.y)*uO.y),0.); float d=min(m.x,m.y);
  float side=step(.5,abs(vN.x)), draw=exp(-d*38.), halo=exp(-d*5.);
  vec3 V=normalize(cameraPosition-vW); float f=pow(clamp(1.-abs(dot(normalize(vN),V)),0.,1.),2.);
  float filler=.5+.5*sin(vW.y*3.1+vW.z*4.+sin(vW.y*1.3)*2.);
  vec3 c=vec3(1.,.27,.035)*(.12+.09*filler+.26*halo+.18*f)+vec3(1.,.46,.11)*draw*1.35; float a=.30+.10*filler+.5*draw;
  vec3 e=vec3(1.,.46,.12)*2.1; c=mix(e,c,side); a=mix(1.,a,side);
  float handles=smoothstep(.30,.24,abs(vW.y-uO.x))*(1.-side)*step(0.,vP.z); c+=vec3(1.,.85,.55)*handles*1.3;
  c*=1.+uOver*.4; gl_FragColor=vec4(c,a); }`;

export const HALF_Z = .95;
export function buildPlane() {
  const G = new THREE.Group(), q = ['a', 'b'].map((title) => {
    const m = new THREE.ShaderMaterial({ uniforms: { uO: { value: new THREE.Vector3(2, 2, HALF_Z) }, uOver: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const o = new THREE.Mesh(new THREE.BoxGeometry(.026, 2, HALF_Z * 2), m); o.frustumCulled = false; o.renderOrder = title === 'a' ? 6 : 7; G.add(o); return { title, o, m, over: 0 };
  });
  return {
    G, q, showing: false,
    update(v, st, over, dt) {
      const present = ease(D.plane, D.plane + 1, v) * (1 - ease(D.cut + .25, D.cut + 1.35, v)), h = st.y * 2 - .18; this.showing = present > .9 && v < D.cut; G.visible = present > 0;
      for (const p of q) { p.o.scale.set(1, h / 2, st.yz / HALF_Z); p.o.position.set(timeToX(p.title === 'a' ? H.A : H.B, H.z.D) + (p.title === 'a' ? -.013 : .013), h / 2 - (1 - present) * (h + .1), 0); p.over += ((over === p.title || H.drag === p.title ? 1 : 0) - p.over) * Math.min(1, dt * 10); p.m.uniforms.uOver.value = p.over; p.m.uniforms.uO.value.set(st.ky, 1, HALF_Z); }
    },
  };
}
