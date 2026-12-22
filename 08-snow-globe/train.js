// Red and black locomotive, tender, three carriages and steam (unit: meter, front at +x)
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { Kit, houseMaterial, cushion, T } from './kit.js';
import { rail, LENGTH, M as MASSH } from './world.js';

const M = MASSH * 1.42; // has to be readable from far away

const cyl = (r1, r2, h, n = 22) => new THREE.CylinderGeometry(r1, r2, h, n), SIDES = [0, 0, -Math.PI / 2];
function locomotive() {
  const Y = new Kit(), Q = '#c4170e', K = '#17161a', O = '#d8a24a';
  Y.box(8.6, .4, 1.5, T.LACQUER, Q, [.2, 1.25, 0], undefined, .4); Y.box(8.8, .1, 2.5, T.LACQUER, K, [.2, 1.72, 0], undefined, .4);
  for (const s of [-1, 1]) Y.box(8.8, .22, .08, T.LACQUER, Q, [.2, 1.6, s * 1.24], undefined, .4, .1);
  Y.add(cyl(.92, .92, 5.2, 28), T.LACQUER, K, [1.3, 2.75, 0], SIDES); Y.add(cyl(.98, .98, 1.25, 28), T.LACQUER, '#0e0e10', [4.3, 2.75, 0], SIDES); Y.add(cyl(.8, .95, .16, 28), T.LACQUER, Q, [5.0, 2.75, 0], SIDES); Y.add(cyl(.2, .26, .14), T.COPPER, O, [5.12, 2.75, 0], SIDES);
  for (const x of [-.9, .6, 2.1, 3.6]) Y.add(new THREE.TorusGeometry(.95, .045, 8, 30), T.COPPER, O, [x, 2.75, 0], [0, Math.PI / 2, 0]);
  // chimney, domes, whistle
  Y.add(cyl(.26, .32, 1.0), T.LACQUER, K, [4.35, 4.1, 0]); Y.add(cyl(.44, .27, .34), T.LACQUER, K, [4.35, 4.72, 0]); Y.add(cyl(.46, .46, .08), T.COPPER, O, [4.35, 4.9, 0]);
  Y.add(new THREE.SphereGeometry(.44, 18, 10), T.COPPER, O, [2.75, 3.7, 0], undefined, [1, .9, 1]); Y.add(new THREE.SphereGeometry(.42, 18, 10), T.LACQUER, Q, [.9, 3.7, 0], undefined, [1, 1, 1]); Y.add(cyl(.07, .07, .5, 8), T.COPPER, O, [-.4, 3.9, .2]);
  // cab
  Y.box(1.9, 2.0, 2.45, T.LACQUER, Q, [-2.6, 2.7, 0], undefined, .3, .05); Y.box(2.5, .16, 2.9, T.LACQUER, K, [-2.65, 4.28, 0], undefined, .3, .3); Y.box(1.9, .55, 2.45, T.LACQUER, K, [-2.6, 3.95, 0], undefined, .3, .1); Y.add(cushion(2.45, .22, 2.8, { a: 8, c: 8, seed: 3 }), T.SNOW, '#fff', [-2.65, 4.45, 0]);
  for (const s of [-1, 1]) { Y.box(.95, .85, .05, T.GLASS, '#ffd9a0', [-2.6, 3.25, s * 1.23], undefined, .9, 0); for (const y of [2.78, 3.72]) Y.box(1.1, .07, .08, T.COPPER, O, [-2.6, y, s * 1.25], undefined, .5, 0); Y.box(1.5, .05, .04, T.COPPER, O, [-2.6, 2.2, s * 1.24], undefined, .5, 0); Y.add(cyl(.035, .035, 5.4, 6), T.COPPER, O, [1.4, 3.3, s * .98], SIDES);
    Y.box(1.15, .62, .62, T.LACQUER, Q, [3.5, 1.05, s * 1.15], undefined, .6, .2); Y.add(cyl(.25, .25, .06), T.COPPER, O, [4.1, 1.05, s * 1.15], SIDES); }
  // front: buffer, lamps, snow plow
  Y.box(.25, .5, 2.5, T.LACQUER, Q, [4.95, 1.25, 0], undefined, .5); for (const s of [-1, 1]) { Y.add(cyl(.1, .1, .35, 10), T.LACQUER, K, [5.2, 1.3, s * .85], SIDES); Y.add(cyl(.26, .26, .07, 16), T.COPPER, '#bbbbbb', [5.4, 1.3, s * .85], SIDES); Y.add(cyl(.17, .17, .12, 14), T.GLOW, '#ffd28a', [5.1, 1.75, s * .85], SIDES); }
  Y.add(cyl(.3, .3, .4, 18), T.LACQUER, K, [4.95, 3.95, 0], SIDES); Y.add(cyl(.25, .25, .1, 18), T.GLOW, '#fff0c8', [5.18, 3.95, 0], SIDES); Y.add(new THREE.TorusGeometry(.29, .04, 8, 20), T.COPPER, O, [5.18, 3.95, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 9; i++) Y.box(.07, 1.0, .1, T.LACQUER, Q, [5.15, .55, (i / 8 - .5) * 2.1], [0, 0, .5], .5, 0);
  // tender
  Y.box(3.1, 1.5, 2.3, T.LACQUER, K, [-5.6, 2.3, 0], undefined, .4, .06); Y.box(3.3, .3, 2.0, T.LACQUER, Q, [-5.6, 1.3, 0]); Y.box(2.6, .5, 1.8, T.STONE, '#141318', [-5.6, 3.1, 0], undefined, .4, .3); for (const s of [-1, 1]) Y.box(2.8, .06, .04, T.COPPER, O, [-5.6, 2.8, s * 1.16], undefined, .5, 0);
  return Y.geo();
}
function carriage() {
  const Y = new Kit(), Q = '#c01a10', O = '#d8a24a'; Y.box(8.6, 1.5, 2.5, T.LACQUER, Q, [0, 1.95, 0], undefined, .4, .06); Y.box(8.6, .95, 2.4, T.LACQUER, '#e9d3a8', [0, 3.05, 0], undefined, .4, .04); Y.box(8.9, .3, 2.7, T.LACQUER, '#3a2a26', [0, 3.6, 0], undefined, .4, .4); Y.add(cushion(8.7, .34, 2.5, { a: 22, c: 8, seed: 6 }), T.SNOW, '#fff', [0, 3.82, 0]);
  Y.box(8.2, .3, 1.7, T.LACQUER, '#191719', [0, 1.05, 0]);
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.16; Y.box(.8, .72, .04, T.GLASS, '#ffd9a0', [x, 3.0, s * 1.215], undefined, .75 + .03 * i, 0); Y.box(.12, .95, .08, T.LACQUER, Q, [x + .58, 3.0, s * 1.21], undefined, .4, 0); } for (const y of [2.52, 1.4]) Y.box(8.62, .06, .04, T.COPPER, O, [0, y, s * 1.26], undefined, .5, 0); }
  for (const s of [-1, 1]) Y.box(.5, .15, .3, T.LACQUER, '#191719', [s * 4.5, 1.2, 0]); return Y.geo();
}
function wheel() {
  const Y = new Kit(), r = .72; Y.add(new THREE.TorusGeometry(r, .09, 8, 26), T.LACQUER, '#c9c4bd', undefined, undefined, [1, 1, 1.4]); Y.add(new THREE.TorusGeometry(r - .1, .06, 6, 26), T.LACQUER, '#c4170e'); for (let i = 0; i < 10; i++) Y.box(.07, r - .1, .07, T.LACQUER, '#c4170e', [Math.sin(i * .6283) * r * .45, Math.cos(i * .6283) * r * .45, 0], [0, 0, -i * .6283], .5, 0); Y.add(cyl(.16, .16, .2, 12), T.LACQUER, '#c4170e', undefined, [Math.PI / 2, 0, 0]); return Y.geo();
}
// soft puffs of steam: each one is a card that faces the camera
export class Puff {
  constructor(count, { tint = '#ffffff', shadeColor = '#54627c', power = .5, order = 6 } = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2); g.setAttribute('aJ', this.a); g.setAttribute('aA', this.b); g.instanceCount = count; this.count = count;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uR: { value: new THREE.Color(tint) }, uS: { value: new THREE.Color(shadeColor) }, uK: { value: power }, uN: { value: new THREE.Vector3(-.5, .7, .4).normalize() } },
      vertexShader: 'attribute vec4 aJ; attribute vec2 aA; varying vec2 vU; varying vec2 vA; void main(){ vU=position.xy; vA=aA; vec4 m=modelViewMatrix*vec4(aJ.xyz,1.); float s=length(modelMatrix[0].xyz)*aJ.w; m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform vec3 uR,uS,uN; uniform float uK; varying vec2 vU,vA; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){ float r=length(vU); float f=n(vU*1.7+vA.y*37.)*.55+n(vU*4.+vA.y*91.)*.3+n(vU*9.+vA.y*17.)*.15; float a=smoothstep(1.,.15,r+(f-.5)*1.1)*vA.x*uK; if(a<.003) discard; vec3 N=vec3(vU,sqrt(max(0.,1.-r*r))); N.xy+=(f-.5)*.9; float l=clamp(dot(normalize(N),uN)*.6+.45,0.,1.); gl_FragColor=vec4(mix(uS,uR,l),a); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
  }
  place(i, x, y, z, r, a, u) { this.a.setXYZW(i, x, y, z, r); this.b.setXY(i, a, u); }
  send() { this.a.needsUpdate = this.b.needsUpdate = true; }
}
let common = null;
export function train(Q, total, { phase = 0, shadow = true, steam = 46, lamp = true } = {}) {
  common = common || { mat: houseMaterial(), p: locomotive(), v: carriage(), g: wheel() }; const { mat } = common;
  const group = new THREE.Group(), head = new THREE.Mesh(common.p, mat), car = new THREE.InstancedMesh(common.v, mat, 3), W = 34, wheels = new THREE.InstancedMesh(common.g, mat, W); car.frustumCulled = wheels.frustumCulled = false; for (const m of [head, car, wheels]) { m.castShadow = m.receiveShadow = shadow; group.add(m); } head.scale.setScalar(M);
  const b = new Puff(steam, { tint: '#ffe3d6', shadeColor: '#5b6c8a', power: .62 }); group.add(b.mesh);
  const a = new THREE.Vector3(), c = new THREE.Vector3(), o = new THREE.Object3D(), p = new THREE.Object3D(), tip = new THREE.Vector3(), R = mulberry32(9), belt = Array.from({ length: steam }, () => [R(), R(), R()]), LIFE = 5.2;
  const arrange = (ob, l, uz) => { rail(l + uz * M, a); rail(l - uz * M, c); ob.position.copy(a).add(c).multiplyScalar(.5); ob.rotation.set(0, Math.atan2(-(a.z - c.z), a.x - c.x), 0); ob.scale.setScalar(M); ob.updateMatrix(); return ob; };
  const steamAt = (t) => (((t / total + phase) % 1) + 1) % 1 * LENGTH;
  return { group, head, update(t) {
    const l = steamAt(t); arrange(head, l, 2.6); let w = 0; const spin = -l / M / .72;
    const placeWheel = (ob, xs, r) => { for (const x of xs) for (const s of [-1, 1]) { if (w >= W) return; p.position.set(x, r, s * .98).applyMatrix4(ob.matrix); p.quaternion.copy(ob.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), spin * .72 / r)); p.scale.setScalar(M * r / .72); p.updateMatrix(); wheels.setMatrixAt(w++, p.matrix); } };
    placeWheel(head, [-1.6, .15, 1.9], .78); placeWheel(head, [3.7, 4.5, -4.8, -6.4], .46);
    for (let i = 0; i < 3; i++) { arrange(o, l - (12.4 + i * 9.4) * M, 3); car.setMatrixAt(i, o.matrix); placeWheel(o, [-3, 3], .46); } while (w < W) { p.scale.setScalar(1e-5); p.updateMatrix(); wheels.setMatrixAt(w++, p.matrix); }
    car.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = true;
    // steam: puff k rises from where the chimney was when it left
    const stepAt = LIFE / steam, N = Math.round(total / stepAt), q2 = total / N, k0 = Math.floor(t / q2);
    for (let i = 0; i < steam; i++) { const k = k0 - i, y = t - k * q2, u = y / (q2 * steam), T0 = belt[((k % N) + N) % N % steam]; arrange(o, steamAt(k * q2), 2.6); tip.set(4.35, 5.1, 0).applyMatrix4(o.matrix); const s = M * (.5 + 4.6 * Math.pow(u, .75) * (.8 + .5 * T0[0])); b.place(i, tip.x + (T0[1] - .5) * .12 * u - .10 * u + .10 * Math.sin(u * 5.5) * u, tip.y + .62 * Math.pow(u, .8) + .01, tip.z + (T0[2] - .5) * .1 * u, s, Math.min(1, u * 14) * Math.pow(1 - u, 1.4), T0[0]); } b.send();
    tip.set(5.3, 3.95, 0).applyMatrix4(head.matrix); return tip; }, lampSpots: tip };
}
