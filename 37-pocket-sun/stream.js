// Energy path: panel columns -> inverter -> lights of the house. The gold wire and the particles use one table of curves
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { V3, INVERTER, onRoof, HOUSE } from './size.js';
import { columnX } from './house.js';

const WIRE = 16, N = 8 + 5 + WIRE, COL = `uniform vec3 uP[${N * 4}]; uniform vec4 uK[${N}]; uniform float uV,uPointPx;
  vec3 curve(int i,float t){ int k=i*4; float s=1.-t; return uP[k]*s*s*s+uP[k+1]*3.*s*s*t+uP[k+2]*3.*s*t*t+uP[k+3]*t*t*t; }`;

export function buildStream({ bulbs, lite }) {
  const G = new THREE.Group(), uP = { value: Array.from({ length: N * 4 }, () => V3()) }, uK = { value: Array.from({ length: N }, () => new THREE.Vector4(0, 1, .004, 0)) }, uV = { value: 0 }, uPointPx = { value: 800 };
  const setText = (i, ...n) => n.forEach((p, k) => uP.value[i * 4 + k].copy(p)), I = INVERTER, top = I.y + .43;
  for (let k = 0; k < 8; k++) { const x = columnX(k), a = onRoof(x, 1.0, .02), f = (k - 3.5) * .017; setText(k, a, V3(x, .78, .82), V3(I.x + f - .16, .98, .5), V3(I.x + f, top, I.z + Math.abs(f) * .3)); }
  const house = [bulbs[0], bulbs[2], bulbs[4], bulbs[1], bulbs[3]], low = V3(I.x - .12, I.y + .03, I.z + .13);
  house.forEach((l, j) => { const upstairs = l.y > .62, left = l.x < I.x, b = V3(left ? lerp(I.x, l.x, .75) : I.x + .34, HOUSE.floor + .01, .6), c = V3(l.x + (left ? (j - 1) * .04 : .1), upstairs ? .2 : HOUSE.floor, .56); setText(8 + j, l.x > I.x ? V3(I.x + .13, I.y + .03, I.z + .1) : low, b, c, V3(l.x, l.y - .02, l.z)); });

  const common = { uP, uK, uV, uPointPx }, add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  // wire: a tube with light running along it
  const n = 44, q = 6, g = new THREE.InstancedBufferGeometry(), P = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= q; j++) P.push(i / n, j / q * 6.2832, 0);
  for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, b = a + q + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => i)), 1)); g.instanceCount = N;
  const tube = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, uniforms: common, vertexShader: `attribute float aI; varying float vT; varying vec4 vK; ${COL}
    void main(){ int i=int(aI+.5); float t=position.x; vK=uK[i]; vT=t; vec3 p=curve(i,t), d=normalize(curve(i,min(t+.02,1.))-curve(i,max(t-.02,0.))+1e-5), a=normalize(cross(d,vec3(.13,.2,.97))), b=cross(d,a);
      p+=(a*cos(position.y)+b*sin(position.y))*vK.z*step(.002,vK.x); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: `varying float vT; varying vec4 vK; uniform float uV; void main(){ if(vT>vK.y||vK.x<.002) discard; float y=pow(.5+.5*cos((vT*3.-uV*vK.w)*6.2832),6.); gl_FragColor=vec4(mix(vec3(1.,.36,.03),vec3(1.,.58,.12),y)*(.6+1.3*y)*vK.x,1.); }` }));
  tube.frustumCulled = false; tube.renderOrder = 5;
  // particles
  const Z = lite ? 34 : 64, S = [], r = mulberry32(8); for (let i = 0; i < N; i++) for (let k = 0; k < (i < 13 ? Z : 8); k++) S.push(i, r(), r(), r());
  const z = new THREE.BufferGeometry(); z.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(S.length / 4 * 3), 3)); z.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4));
  const gilt = new THREE.Points(z, new THREE.ShaderMaterial({ ...add, uniforms: common, vertexShader: `attribute vec4 aS; varying float vA; ${COL}
    void main(){ int i=int(aS.x+.5); vec4 k=uK[i]; float t=fract(aS.y+uV*k.w*.34); vec3 p=curve(i,t); float a=aS.z*6.28+uV*6.2832, o=(.006+.026*aS.w)*sin(t*3.14); p+=vec3(cos(a),sin(a*1.3),sin(a))*o;
      vA=k.x*step(t,k.y)*smoothstep(0.,.05,t)*smoothstep(1.,.93,t); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPointPx*(.007+.011*aS.w)/-m.z; }`,
  fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.5,.07)*vA*1.9*smoothstep(1.,.1,d),1.); }' }));
  gilt.frustumCulled = false; gilt.renderOrder = 6; G.add(tube, gilt);

  const o = V3();
  return {
    group: G, uPointPx,
    // opening: 0..1; wattage: share of the full power at this moment; T: time of the particles (a whole number of turns per period)
    update({ p, opening, wattage, T, state }) {
      uV.value = T;
      for (let k = 0; k < 8; k++) { const i = (7 - k) * 2, present = Math.max(p[i], p[i + 1]) > .97 ? 1 : 0, head = Math.min(1, Math.max(0, opening * 2.1 - .15)); uK.value[k].set(present * Math.min(1, opening * 1.6) * wattage, head, .0052, 1); }
      for (let j = 0; j < 5; j++) uK.value[8 + j].set(Math.min(1, Math.max(0, opening * 3 - 1.7)) * wattage, Math.min(1, Math.max(0, opening * 3 - 1.9)), .0036, 1);
      for (let i = 0; i < WIRE; i++) { const h = state[i], a = 13 + i; uK.value[a].set(h.wire, 1, .0075, 2); if (h.wire > 0) { const d = h.detail.distanceTo(h.rels); setText(a, h.detail, o.copy(h.detail).add(V3(.02, -d * .45, .05)), V3(h.rels.x + .12 * (i % 2 ? 1 : -1), h.rels.y + d * .3, h.rels.z + .12), h.rels); } }
    },
  };
}
