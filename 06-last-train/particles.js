// Smoke, steam and golden sparks: pure functions of time.
import * as THREE from 'three';
import { mulberry32, NOISE } from './utils.js';

// spawn(i, age, out) -> true if visible; out = { x, y, z, size, blur, warm }
export function smoke(n, { name = 1 } = {}) {
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2); g.index = p.index; g.setAttribute('position', p.attributes.position);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.usage = b.usage = THREE.DynamicDrawUsage; g.setAttribute('aP', a); g.setAttribute('aQ', b); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 aP,aQ; varying vec2 u; varying vec4 q; varying float d; void main(){ u=position.xy; q=aQ; vec4 m=viewMatrix*vec4(aP.xyz,1.); d=-m.z; m.xy+=position.xy*aP.w; gl_Position=projectionMatrix*m; if(aQ.x<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec2 u; varying vec4 q; varying float d; ${NOISE} void main(){ float r=length(u); if(r>1.) discard; float c=cos(q.z),s=sin(q.z); vec2 w=mat2(c,-s,s,c)*u; float f=fb3(vec3(w*1.15,q.w)), f2=fb3(vec3(w*2.9,q.w+4.)); float a=smoothstep(1.,.25,r+(f-.5)*1.1)*smoothstep(.2,.62,f*.7+f2*.4+.12)*q.x*smoothstep(.6,3.5,d);
      float bright=clamp(.5+u.y*.42-u.x*.22+(f2-.5)*1.1,0.,1.); vec3 k=mix(vec3(.085,.12,.26),vec3(.6,.7,.98),bright*bright); k=mix(k,vec3(1.45,.72,.28)*(.35+.9*bright),q.y); gl_FragColor=vec4(k,a); }` });
  const h = new THREE.Mesh(g, m); h.frustumCulled = false; h.renderOrder = 12; const o = {}, r = mulberry32(name * 71), F = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  h.update = (fn) => { for (let i = 0; i < n; i++) { o.blur = 0; o.warm = 0; fn(i, F[i], o); a.setXYZW(i, o.x || 0, o.y || 0, o.z || 0, o.size || .001); b.setXYZW(i, o.blur, o.warm, F[i][0] * 6.28 + (o.yaw || 0), F[i][1] * 50); } a.needsUpdate = b.needsUpdate = true; };
  return h;
}

export function sparks(n) {
  const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(new Float32Array(n * 3), 3), q = new THREE.BufferAttribute(new Float32Array(n * 2), 2); p.usage = q.usage = THREE.DynamicDrawUsage; g.setAttribute('position', p); g.setAttribute('aQ', q);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1000 } }, vertexShader: 'attribute vec2 aQ; varying float k; uniform float uPx; void main(){ k=aQ.x; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPx*aQ.y*projectionMatrix[1][1]/-m.z,1.,60.); if(k<.01) gl_Position=vec4(2.,2.,2.,1.); }',
    fragmentShader: 'varying float k; void main(){ vec2 c=(gl_PointCoord-.5)*2.; float r=length(c), a=exp(-r*r*9.)*2.4+pow(max(1.-r,0.),2.)*.5+max(0.,1.-abs(c.x)*14.)*max(0.,1.-abs(c.y))*.5+max(0.,1.-abs(c.y)*14.)*max(0.,1.-abs(c.x))*.5; gl_FragColor=vec4(mix(vec3(1.,.42,.08),vec3(1.,.8,.42),clamp(k,0.,1.))*a*k,1.); }' });
  const h = new THREE.Points(g, m); h.frustumCulled = false; h.renderOrder = 14; const o = {}, r = mulberry32(911), F = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]);
  h.update = (fn, px) => { m.uniforms.uPx.value = px; for (let i = 0; i < n; i++) { o.k = 0; fn(i, F[i], o); p.setXYZ(i, o.x || 0, o.y || 0, o.z || 0); q.setXY(i, o.k, o.o || .05); } p.needsUpdate = q.needsUpdate = true; };
  return h;
}

// ribbons of golden light along the path behind the carriages
export function ribbons(n, seg = 36) {
  const N = n * (seg + 1) * 2, g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(new Float32Array(N * 3), 3), q = new THREE.BufferAttribute(new Float32Array(N * 2), 2), ix = []; p.usage = q.usage = THREE.DynamicDrawUsage;
  for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const a = (j * (seg + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(ix); g.setAttribute('position', p); g.setAttribute('aQ', q);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 aQ; varying vec2 v; void main(){ v=aQ; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float a=v.y*(exp(-v.x*v.x*26.)*1.9+exp(-v.x*v.x*4.)*.32*(1.-v.x*v.x)); gl_FragColor=vec4(mix(vec3(1.,.42,.09),vec3(1.,.6,.2),exp(-v.x*v.x*20.))*a,1.); }' });
  const h = new THREE.Mesh(g, m); h.frustumCulled = false; h.renderOrder = 13; const o = {};
  h.update = (fn) => { let has = false; for (let j = 0; j < n; j++) for (let i = 0; i <= seg; i++) { o.k = 0; o.x = o.y = o.z = 0; fn(j, i / seg, o); const a = (j * (seg + 1) + i) * 2, w = .16; if (o.k > 0) has = true; p.setXYZ(a, o.x - w * .5, o.y - w, o.z); p.setXYZ(a + 1, o.x + w * .5, o.y + w, o.z); q.setXY(a, -1, o.k); q.setXY(a + 1, 1, o.k); } p.needsUpdate = q.needsUpdate = true; h.visible = has; };
  return h;
}
