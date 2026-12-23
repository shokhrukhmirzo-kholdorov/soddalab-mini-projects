// Volumetric clouds: six kinds are ray-marched once and then float as light flat cards
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { NOISE, mulberry32 } from '../shared/utils.js';
import { G } from './materials.js';

export const BU = { uDeep: { value: 0 } };
export function bakeClouds(renderer, low) {
  const w = low ? 288 : 512, h = low ? 176 : 320, rt = new THREE.WebGLRenderTarget(w * 3, h * 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), balls = Array.from({ length: 14 }, () => new THREE.Vector4());
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uS: { value: balls }, uK: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `${NOISE} varying vec2 vUv; uniform vec4 uS[14]; uniform float uK;
    float fb(vec3 p){ return n3(p)*.5+n3(p*2.1+3.)*.27+n3(p*4.3+7.)*.14+n3(p*8.9+11.)*.09; }
    float dense(vec3 p){ float d=9.; for(int i=0;i<14;i++){ vec3 q=p-uS[i].xyz; q.y*=q.y<0.?1.55:1.; d=min(d,length(q)-uS[i].w); } float n=fb(p*4.6+uK*19.); d+=(n-.42)*.42; d+=smoothstep(-.12,-.42,p.y)*.22*n3(p*3.+uK); return smoothstep(.035,-.11,d); }
    void main(){ vec2 e=(vUv*2.-1.)*vec2(1.6,1.); vec3 S=normalize(vec3(-.55,.75,.5)); float T=1.,L=0.,A=0.; const int N=${low ? 30 : 44}; float ds=1.5/float(N);
      for(int i=0;i<N;i++){ vec3 p=vec3(e,.75-(float(i)+.5+h12(gl_FragCoord.xy)*.6)*ds); float d=dense(p); if(d>.01){ float s=0.; for(int j=1;j<6;j++) s+=dense(p+S*(float(j)*.085))*.085; float li=exp(-s*7.5)*.8+exp(-s*1.7)*.2; float a=1.-exp(-d*ds*15.); L+=T*a*li; A+=T*a*(.45+.55*smoothstep(-.5,.5,p.y)); T*=1.-a; if(T<.01) break; } }
      float al=1.-T; float ch=smoothstep(1.,.86,abs(vUv.x*2.-1.))*smoothstep(1.,.84,abs(vUv.y*2.-1.)); gl_FragColor=vec4(L/max(al,.001),A/max(al,.001),0.,al*ch); }` });
  const q = new FullScreenQuad(mat), old = renderer.getRenderTarget(), r = mulberry32(41);
  for (let k = 0; k < 6; k++) { mat.uniforms.uK.value = k + 1; const broad = .55 + r() * .35;
    balls.forEach((s, i) => { const u = (i / 13 * 2 - 1), ba = Math.pow(1 - u * u, .7); s.set(u * broad * 1.25 + (r() - .5) * .15, -.32 + r() * .42 * ba, (r() - .5) * .35, .13 + .22 * ba * (.5 + r() * .7)); });
    rt.viewport.set((k % 3) * w, (k / 3 | 0) * h, w, h); rt.scissor.set((k % 3) * w, (k / 3 | 0) * h, w, h); rt.scissorTest = true; renderer.setRenderTarget(rt); q.render(renderer); }
  rt.scissorTest = false; rt.viewport.set(0, 0, w * 3, h * 2); renderer.setRenderTarget(old); mat.dispose(); return rt.texture;
}
// L: [{x,y,z,s (width), kind, haze (air), al, drift, lean}], sorted from back to front
export function clouds(tex, L, { order = 2 } = {}) {
  L = [...L].sort((a, b) => a.z - b.z); const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, .625), n = L.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4), r = mulberry32(9);
  g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); L.forEach((e, i) => { a.set([e.x, e.y, e.z, e.s], i * 4); b.set([e.kind ?? i % 6, e.haze ?? 0, e.al ?? 1, (e.drift ?? .3) * (r() < .5 ? -1 : 1)], i * 4); });
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
  const u = { ...G, ...BU, tB: { value: tex }, uMoved: { value: new THREE.Vector3() }, uAl: { value: 1 }, uScatter: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec4 aA,aB; uniform float uF,uScatter; uniform vec3 uMoved; varying vec2 vU; varying vec4 vB; varying float vY;
      void main(){ float f=6.2831853; vec3 c=aA.xyz*vec3(uScatter,1.,1.)+uMoved+vec3(sin(f*uF+aA.x*3.)*aB.w,.12*aB.w*sin(f*uF*2.+aA.z),0.); vec4 mv=modelViewMatrix*vec4(c,1.); float k=length(modelMatrix[0].xyz); float side=aB.w<0.?-1.:1.; mv.xy+=vec2(position.x,position.y)*aA.w*k; gl_Position=projectionMatrix*mv;
        vec2 q=vec2(uv.x*side+(side<0.?1.:0.),uv.y); vU=(q+vec2(mod(aB.x,3.),floor(aB.x/3.+.001)))/vec2(3.,2.); vB=aB; vY=uv.y; }`,
    fragmentShader: `uniform sampler2D tB; uniform float uAl,uDeep; uniform vec3 uTint,uTR; varying vec2 vU; varying vec4 vB; varying float vY; void main(){ vec4 t=texture2D(tB,vU); float al=smoothstep(.015,.75,t.a)*vB.z*uAl; if(al<.004) discard;
      vec3 shadowTint=mix(vec3(.24,.52,.55),vec3(.065,.24,.27),uDeep), ray=mix(vec3(1.62,1.42,1.18),vec3(.40,.62,.62),uDeep); vec3 c=shadowTint*(.62+.55*t.g)+ray*pow(t.r,.85)*.95; c=mix(c,mix(vec3(.38,.68,.67),vec3(.065,.27,.30),uDeep),vB.y); gl_FragColor=vec4(c*uTint,al); }` }));
  m.frustumCulled = false; m.renderOrder = order; m.userData.u = u; return m;
}
export function cloudPlan(Q) {
  const r = mulberry32(17), far = [], sea = [], front = [];
  for (let i = 0; i < 16; i++) { const u = i / 15 * 2 - 1; far.push({ x: u * 46 + (r() - .5) * 5, y: -3.6 + Math.abs(u) ** 1.6 * 7 + r() * 2.4, z: -44 + r() * 12, s: 15 + r() * 11, haze: .28 + r() * .2, drift: .8 }); }
  for (let i = 0; i < (Q.low ? 18 : 26); i++) { const z = -30 + i * 1.18; sea.push({ x: (r() - .5) * (26 - z * 1.1), y: -7.6 - r() * 1.6 + (z < -14 ? .9 : 0), z, s: 11 + r() * 7, haze: Math.max(0, (-z - 4) / 60), al: .95, drift: .6 }); }
  for (let i = 0; i < 9; i++) front.push({ x: (i / 8 * 2 - 1) * 11 + (r() - .5) * 2, y: -8.2 - r() * .8, z: 1.5 + r() * 3, s: 7.5 + r() * 4, drift: .5, al: .92 });
  return { far, sea, front };
}
