// Hyperspace: long, thin star trails stretched towards the camera
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { U } from './morph.js';

export function buildWarp({ Q }) {
  const n = Q.lite ? 900 : 1900, r = mulberry32(44), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4), C = new Float32Array(n * 3), hue = [[.15, .95, .9], [.3, .85, 1], [.95, 1, 1], [1, .68, .26], [.1, .8, .72]];
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = n;
  for (let i = 0; i < n; i++) { A.set([r() * 6.2832, .9 + 7.5 * Math.pow(r(), .8), r(), r()], i * 4); C.set(hue[(r() * 5) | 0], i * 3); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3));
  const u = { uT: { value: 0 }, uK: { value: 0 }, uPx: U.uPx };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aA; attribute vec3 aC; uniform float uT,uK,uPx; varying vec3 c; varying vec2 q;
    void main(){ q=position.xy; float D=60., x=aA.w, z=-D+mod(aA.z*D+uT*(.7+.6*x),D+2.), L=uK*(4.+17.*x*x), zz=min(z-L*(1.-q.y),-.35), w=max(.003+.006*pow(x,6.),-zz*.62/uPx); vec2 d=vec2(cos(aA.x),sin(aA.x)); vec3 p=vec3(d*aA.y+vec2(-d.y,d.x)*q.x*w,zz);
      c=aC*(.16+2.2*pow(x,5.))*smoothstep(-D,-D*.6,z)*min(1.,uK*1.4)*smoothstep(-.4,-2.5,z); gl_Position=projectionMatrix*vec4(p,1.); }`,
    fragmentShader: 'varying vec3 c; varying vec2 q; void main(){ gl_FragColor=vec4(c*max(0.,1.-q.x*q.x)*pow(clamp(q.y,0.,1.),1.4)*smoothstep(1.,.92,q.y),1.); }' }));
  m.frustumCulled = false; m.renderOrder = 7;
  return { m, u };
}
