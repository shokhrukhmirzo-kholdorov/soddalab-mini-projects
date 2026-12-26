// Golden stars, trails of sparks and smoke
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { NOISE, uNoise } from './pattern.js';

export function starGeometry(R = 1, r = .45, q = .28) {   // a faceted five-pointed star
  const P = [], v = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r : R; v.push([Math.cos(a) * k, Math.sin(a) * k]); }
  for (let i = 0; i < 10; i++) { const [a, b] = v[i], [c, d] = v[(i + 1) % 10]; P.push(0, 0, q, a, b, .05, c, d, .05, 0, 0, -q, c, d, -.05, a, b, -.05, a, b, .05, a, b, -.05, c, d, .05, c, d, .05, a, b, -.05, c, d, -.05); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Batch extends THREE.InstancedMesh {
  constructor(g, m, n) { super(g, m, n); this.frustumCulled = false; this.castShadow = true; this.receiveShadow = false; }
  put(i, x, y, z, s, a = 0, b = 0, c = 0) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(a, b, c)), _s.setScalar(Math.max(s, 1e-5))); this.setMatrixAt(i, _m); }
  commit() { this.instanceMatrix.needsUpdate = true; }
}

// A trail of sparks along a curve of 24 points, all computed on the graphics card
export const POINTS = 24;
export class Trail extends THREE.Points {
  constructor(count, { size = .05, spread = .2, seed = 1, tint = 0xffc56a, power = 3 } = {}) {
    const r = mulberry32(seed), g = new THREE.BufferGeometry(), A = new Float32Array(count * 4), B = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { A.set([r(), r(), r(), r()], i * 4); let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1); const k = Math.pow(x * x + y * y + z * z, .35); B.set([x * k, y * k, z * k], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(B, 3)); g.setAttribute('aR', new THREE.BufferAttribute(A, 4));
    const u = { K: { value: Array.from({ length: POINTS }, () => new THREE.Vector3()) }, uB: { value: 0 }, uL: { value: 1 }, uF: { value: 0 }, uO: { value: size }, uY: { value: spread }, uPx: { value: 1000 }, uA: { value: 1 }, uC: { value: new THREE.Color(tint).multiplyScalar(power) } };
    super(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: `attribute vec4 aR; uniform vec3 K[${POINTS}]; uniform float uB,uL,uF,uO,uY,uPx; varying float vK; varying float vR;
        vec3 cr(float u){ float x=clamp(u,0.,.9999)*${POINTS - 1}.; int i=int(x); float t=x-float(i); vec3 a=K[max(i-1,0)],b=K[i],c=K[min(i+1,${POINTS - 1})],d=K[min(i+2,${POINTS - 1})]; return .5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t); }
        void main(){ float o=fract(aR.x+uF*floor(1.+aR.y*3.)); float u=uB-o*uL; float on=step(0.,u)*step(u,1.);
          vec3 p=cr(u)+position*uY*(.12+1.*o)*(.4+aR.z); p.y-=o*o*uY*.5;
          float blink=.35+.65*pow(abs(sin(6.28318*(uF*floor(8.+aR.w*22.)+aR.y))),5.); vK=on*blink*(1.-o*.8)*smoothstep(0.,.03,o+.012); vR=aR.z;
          vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=on*clamp(uO*(.35+aR.z*aR.z*1.7)*uPx/-q.z,1.,90.); }`,
      fragmentShader: `uniform vec3 uC; uniform float uA; varying float vK,vR; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(r>1.) discard; float k=exp(-r*r*9.)*1.6+exp(-r*r*2.6)*.14*(1.-r);
        k+=smoothstep(.82,1.,vR)*(exp(-abs(p.x)*22.)*exp(-abs(p.y)*4.)+exp(-abs(p.y)*22.)*exp(-abs(p.x)*4.))*(1.-r); gl_FragColor=vec4(mix(uC,vec3(4.,3.6,3.),k*.12)*k*vK*uA,1.); }` }));
    this.frustumCulled = false; this.u = u; this.renderOrder = 4;
  }
  // f(u, out): the path; head: the front end (0..), len: length of the tail
  update(s, f, head = 1, len = 1, alpha = 1) { const u = this.u; this.visible = alpha > .003 && head > 0 && head - len < 1; if (!this.visible) return; for (let i = 0; i < POINTS; i++) f(i / (POINTS - 1), u.K.value[i]); u.uB.value = head; u.uL.value = len; u.uF.value = s.f; u.uPx.value = s.px; u.uA.value = alpha; }
}

// Soft puffs of smoke: squares that face the camera
export class Smoke extends THREE.Mesh {
  constructor(n, { light = 0xfff0e2, shadow = 0xb98f95, power = 1 } = {}) {
    const g = new THREE.InstancedBufferGeometry(), a = new THREE.PlaneGeometry(1, 1); g.index = a.index; g.attributes.position = a.attributes.position; g.attributes.uv = a.attributes.uv; g.instanceCount = n;
    const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aP', A); g.setAttribute('aB', B);
    super(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise, a: { value: new THREE.Color(light).multiplyScalar(power) }, b: { value: new THREE.Color(shadow).multiplyScalar(power) } },
      vertexShader: 'attribute vec4 aP; attribute vec2 aB; varying vec2 vU; varying vec2 vB; void main(){ vU=uv; vB=aB; vec4 q=modelViewMatrix*vec4(aP.xyz,1.); float k=length(modelMatrix[0].xyz); q.xy+=position.xy*aP.w*k; gl_Position=projectionMatrix*q; }',
      fragmentShader: `varying vec2 vU,vB; uniform vec3 a,b; ${NOISE} void main(){ vec2 p=vU*2.-1.; float n=fb3(vec3(p*1.7+vB.y*7.,vB.y*31.)); float r=length(p)+(n-.5)*.62; float al=smoothstep(.92,.42,r)*vB.x; float n2=fb3(vec3(p*1.7+vec2(.16,-.20)+vB.y*7.,vB.y*31.)); vec3 k=mix(b,a,smoothstep(.0,1.,.52-p.x*.30+p.y*.52+(n-n2)*2.4+(n-.5)*.5)); gl_FragColor=vec4(k,al); }` }));
    this.A = A; this.B = B; this.frustumCulled = false; this.renderOrder = 3;
  }
  put(i, x, y, z, w, alpha, tone) { this.A.setXYZW(i, x, y, z, w); this.B.setXY(i, alpha, tone); }
  commit() { this.A.needsUpdate = this.B.needsUpdate = true; }
}
