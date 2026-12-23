// Glow of the golden route: light on the cloth under the thread and a warm spot around the pin of a stop
import * as THREE from 'three';
import { BU, GLSL } from './fold.js';
import { THREAD_N } from './needle.js';

const STRIDE = 2, N = Math.floor((THREAD_N - 1) / STRIDE) + 1;
const mat = (vertex, fragment, uniforms) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...BU, ...uniforms }, vertexShader: GLSL + vertex, fragmentShader: fragment,
});

export class RouteGlow extends THREE.Mesh {
  constructor(width = .62) {
    const g = new THREE.BufferGeometry(), ix = [], u = new Float32Array(N * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    for (let i = 0; i < N; i++) { u.set([i / (N - 1), -1, i / (N - 1), 1], i * 4); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix);
    super(g, mat('varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(fold(position),1.); }', `
      uniform vec4 uGlow; varying vec2 vU;
      void main(){ float d=abs(vU.y), t=(vU.x-uGlow.y), c=smoothstep(0.,.02,vU.x)*smoothstep(1.,.98,vU.x); float k=.16*exp(-d*d*5.)+.42*exp(-d*d*60.);
        gl_FragColor=vec4(vec3(1.,.34,.035)*k*c*(1.-d*d*d)*(uGlow.w*1.1+1.3*exp(-t*t*90.)*uGlow.z),1.); }`, { uGlow: { value: new THREE.Vector4() } }));
    Object.assign(this, { width, frustumCulled: false, renderOrder: 2 });
  }
  update(pt, visible, power, flow, pulse) {
    this.visible = visible && power > .01; if (!this.visible) return;
    this.material.uniforms.uGlow.value.set(0, flow, pulse, power);
    const P = this.geometry.attributes.position, w = this.width / 2;
    for (let i = 0; i < N; i++) {
      const k = Math.min(THREAD_N - 1, i * STRIDE), a = Math.max(0, k - 2) * 3, b = Math.min(THREAD_N - 1, k + 2) * 3, dx = pt[b] - pt[a], dz = pt[b + 2] - pt[a + 2], l = Math.hypot(dx, dz) || 1;
      for (const s of [0, 1]) { const q = (s * 2 - 1) * w / l; P.setXYZ(i * 2 + s, pt[k * 3] - dz * q, pt[k * 3 + 1] + .025, pt[k * 3 + 2] + dx * q); }
    }
    P.needsUpdate = true;
  }
}

// light under a pin: a ring, hot in the middle, that fades outwards
const spotGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
export function pinGlow() {
  const o = new THREE.Mesh(spotGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uK; varying vec2 vU; void main(){ float r=length(vU); if(r>1.) discard;
      float k=.42*exp(-r*r*7.)+1.3*exp(-r*r*110.)+.9*exp(-pow((r-.17)*36.,2.)); gl_FragColor=vec4(vec3(1.,.38,.045)*k*uK*(1.-r*r),1.); }`,
  }));
  o.renderOrder = 3; o.position.y = .03; return o;
}
