// Tail of a capsule (threads of light), dotted trails around the station and the path of the archive capsule
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';

const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };

export function buildTail({ Q, color, seed }) {
  const F = Q.low ? 28 : 46, n = 40, r = mulberry32(seed), P = [], S = [], I = [];
  for (let f = 0; f < F; f++) {
    const s = [r(), r(), r()], b = P.length / 3;
    for (let i = 0; i <= n; i++) for (const k of [-1, 1]) { P.push(i / n, k, r() < 2 ? f / F : 0); S.push(...s); } for (let i = 0; i < n; i++) {
      const a = b + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 3));
  g.setIndex(I);
  const u = {
    uH: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3(-1, 0, 0) }, uL: { value: 4 }, uK: { value: 1 },
    uT: { value: 0 }, uR: { value: new THREE.Color(color) }
  };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, uniforms: u,
    vertexShader: `attribute vec3 aS; uniform vec3 uH,uD; uniform float uL,uT; varying vec2 vU; varying float vS;
      vec3 path(float u){ vec3 d=normalize(uD), a=normalize(cross(d,vec3(.05,1.,.1))), b=cross(d,a); float t=aS.x*6.2832, q=.10+.19*sqrt(aS.y); vec2 o=vec2(cos(t),sin(t))*q*(.35+smoothstep(0.,.12,u)*.65);
        o*=1.+u*2.1*aS.y; float w=u*u*.55+u*.16; o+=vec2(sin(u*(7.+aS.z*5.)+aS.x*30.-uT*2.),cos(u*(6.+aS.y*5.)+aS.z*30.-uT*3.))*w*.42;
        o.y+=sin(u*3.+uT)*u*.25; return uH+d*(u*uL*(.62+.38*aS.z)+.10)+a*o.x+b*o.y;
        }
      void main(){ float u=position.x; vec4 p=viewMatrix*vec4(path(u),1.), q=viewMatrix*vec4(path(u+.012),1.); vec2 t=normalize(q.xy/-q.z-p.xy/-p.z+vec2(1e-6)); p.xy+=vec2(-t.y,t.x)*position.y*(.0038+.0085*u)*(.6+.9*aS.z)*max(1.,-p.z*.11); vU=vec2(u,position.y); vS=aS.z; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec2 vU; varying float vS; uniform vec3 uR; uniform float uK,uT; void main(){ float y=vU.y, a=max(1.-y*y,0.)*pow(max(1.-vU.x,0.),1.55)*smoothstep(0.,.05,vU.x); float o=.62+.38*sin(vU.x*34.-uT*5.+vS*40.); vec3 c=mix(uR,vec3(1.),.30*exp(-vU.x*7.)); gl_FragColor=vec4(c*a*o*uK*(.55+.75*vS),1.); }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.u = u; return m;
}

// dotted trail: path f(k), k 0..1; the part from head to tail is lit
export function buildDotted({ f, n = 150, color = 0x46c4ff }) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), K = new Float32Array(n), o = new THREE.Vector3();
  for (let i = 0; i < n; i++) { f(i / (n - 1), o); P.set([o.x, o.y, o.z], i * 3); K[i] = i / (n - 1); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 1));
  const u = {
    uB: { value: 0 }, uK: { value: 1 }, uP: { value: 1000 }, uT: { value: 0 }, uR: { value: new THREE.Color(color) }
  };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: u,
    vertexShader: 'attribute float aK; uniform float uB,uP,uT; varying float vA; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float d=uB-aK; vA=smoothstep(0.,.012,d)*(.62+.38*sin(aK*60.-uT*6.))+1.5*exp(-abs(d)*40.)*step(0.,d); gl_Position=projectionMatrix*p; gl_PointSize=max(uP*.17/-p.z,3.)*step(0.,d); }',
    fragmentShader: 'varying float vA; uniform vec3 uR; uniform float uK; void main(){ float l=length(gl_PointCoord-.5)*2.; float c=smoothstep(.42,.24,l), h=exp(-l*l*5.)*smoothstep(1.,.7,l); gl_FragColor=vec4((mix(uR,vec3(1.),.22)*c*1.15+uR*h*.6)*vA*uK,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 4; m.u = u; return m;
}

// a continuous thin path of light
export function buildPath({ f, n = 200, color = 0x3fb6ff }) {
  const g = new THREE.BufferGeometry(), P = [], N = [], U = [], I = [], a = new THREE.Vector3(),
    b = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    f(i / n, a);
    f((i + 1) / n, b);
    for (const k of [-1, 1]) {
      P.push(a.x, a.y, a.z); N.push(b.x, b.y, b.z); U.push(i / n, k);
    } if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aN', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const u = { uB: { value: 0 }, uK: { value: 1 }, uR: { value: new THREE.Color(color) } };
  const m = new THREE.Mesh(
    g,
      new THREE.ShaderMaterial(
        {
          ...add, uniforms: u,
            vertexShader: 'attribute vec3 aN; varying vec2 vU; void main(){ vec4 p=modelViewMatrix*vec4(position,1.), q=modelViewMatrix*vec4(aN,1.); vec2 t=normalize(q.xy/-q.z-p.xy/-p.z+vec2(1e-6)); p.xy+=vec2(-t.y,t.x)*uv.y*.085*max(1.,-p.z*.07); vU=uv; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec2 vU; uniform vec3 uR; uniform float uB,uK; void main(){ float d=uB-vU.x; if(d<0.) discard; float y=vU.y; float s=exp(-y*y*60.), h=exp(-y*y*6.)*.22*max(1.-y*y,0.); gl_FragColor=vec4((mix(uR,vec3(1.),.5)*s*1.4+uR*h)*(.35+.9*exp(-d*3.))*uK,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 4; m.u = u; return m;
}
