// Trails of light, the golden ring, snowflakes and snow dust: all of it depends on time alone
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SPECK = 'float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; vec2 q=abs(gl_PointCoord-.5)*2.; float a=exp(-l*l*7.)+.55*exp(-min(q.x,q.y)*26.)*pow(1.-l,2.);';
const makePoints = (geo, m, order = 6) => { const o = new THREE.Points(geo, m); o.frustumCulled = false; o.renderOrder = order; return o; };

// a six-pointed snowflake with real thickness
let flakeG; export function flakeGeometry() {
  if (flakeG) return flakeG; const L = [], bar = (l, w, x, y, a) => { const g = new THREE.CylinderGeometry(w * .35, w, l, 4, 1); g.translate(0, l / 2, 0); g.rotateZ(a); g.translate(x, y, 0); return g; };
  for (let i = 0; i < 6; i++) { const M = new THREE.Matrix4().makeRotationZ(i * Math.PI / 3), t = [bar(.5, .030, 0, 0, 0)]; for (const [y, l] of [[.16, .13], [.27, .17], [.38, .10]]) t.push(bar(l, .020, 0, y, 1.0), bar(l, .020, 0, y, -1.0)); t.forEach((g) => L.push(g.applyMatrix4(M))); }
  const h = new THREE.CylinderGeometry(.075, .075, .03, 6); h.rotateX(Math.PI / 2); L.push(h); return flakeG = mergeGeometries(L);
}
const flakeMaterial = (tint, power) => new THREE.MeshStandardMaterial({ color: tint, roughness: .15, metalness: .35, emissive: tint, emissiveIntensity: power, flatShading: true });
export const snowflake = (tint, power = .4) => new THREE.Mesh(flakeGeometry(), flakeMaterial(tint, power));

// snowflakes that float between the two worlds
export function flakes(count) {
  const r = mulberry32(77), o = new THREE.InstancedMesh(flakeGeometry(), flakeMaterial(0xd8d0ff, .32), count), L = [], d = new THREE.Object3D(); o.frustumCulled = false;
  for (let i = 0; i < count; i++) { const front = i % 5 === 0; L.push({ x: (r() - .5) * 5.4, y: (r() - .5) * 5.2, z: front ? 1.6 + r() * 2 : -3.5 + r() * 3.4, o: (front ? .10 : .13) + r() * .17, a: r() * 6.28, n: 1 + Math.floor(r() * 2), m: r() < .5 ? -1 : 1 }); if (front) L[i].x = Math.sign(L[i].x) * (1.95 + r() * .5); }
  o.update = (s, k) => { L.forEach((q, i) => { d.position.set((q.x + .22 * Math.sin(s.wave(q.n, q.a))) * (1 + k * .5), q.y * (1 + k * .5) + .35 * Math.sin(s.wave(1, q.a * 2)), q.z); d.rotation.set(.5 * Math.sin(s.wave(q.n, q.a)), s.wave(q.n * q.m, q.a), q.a + s.wave(q.m)); d.scale.setScalar(q.o); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.instanceMatrix.needsUpdate = true; };
  return o;
}

// trail: a spiral, then the outline of a field. point(u) -> Vector3, u 0..1
export function trail(count, point, tint, seed) {
  const r = mulberry32(seed), p = new Float32Array(count * 3), n = new Float32Array(count * 3), q = new Float32Array(count * 4), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) { const u = i / count; point(u, v); p.set(v.toArray(), i * 3); const a = r() * 6.28, b = Math.acos(2 * r() - 1), k = Math.pow(r(), 2.2); n.set([Math.sin(b) * Math.cos(a) * k, Math.cos(b) * k, Math.sin(b) * Math.sin(a) * k], i * 3); q.set([u, r(), r(), r()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(n, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(q, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 0 }, uF: { value: 0 }, uPx: { value: 1000 }, uB: { value: new THREE.Vector3() }, uC: { value: new THREE.Color(...tint) } },
    vertexShader: `attribute vec3 aN; attribute vec4 aQ; uniform float uH,uF,uPx; uniform vec3 uB,uC; varying vec4 vC;
      void main(){ float y=uH-aQ.x, age=max(y,0.); float o=1.-smoothstep(0.,.45,aQ.x); vec3 p=position+uB*o*o+aN*(.075+min(age,1.)*.42)+vec3(0.,-age*age*.12*aQ.y,0.);
        vec4 mv=modelViewMatrix*vec4(p,1.); float b=step(0.,y)*(exp(-age*3.)*.95+.40*exp(-age*.8))*(1.-smoothstep(1.5,2.5,age))*(1.-smoothstep(1.7,2.6,uH)); float twinkle=.45+.55*sin(6.2832*(uF*(40.+floor(aQ.z*30.))+aQ.w)); float tip=exp(-age*60.);
        float px=(.034+.085*pow(aQ.y,5.)+.05*tip)*uPx/-mv.z; gl_PointSize=clamp(px,2.,60.); vC=vec4(mix(uC,vec3(1.,.95,.85)*2.2,tip*.7),b*twinkle*(1.+tip)); if(b<.004) gl_Position=vec4(2.,2.,2.,1.); else gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vC; void main(){ ${SPECK} gl_FragColor=vec4(vC.rgb,vC.a*a); }` });
  const o = makePoints(g, m); o.u = m.uniforms; o.update = (s, h) => { m.uniforms.uH.value = h; m.uniforms.uF.value = s.f; m.uniforms.uPx.value = s.px; o.visible = h > 0 && h < 2.6; }; return o;
}

// sparks of the form -> a tilted ring
export function ring(count, source, RR) {
  const r = mulberry32(5), g = new THREE.Group(), p = new Float32Array(count * 3), q = new Float32Array(count * 4), w = new Float32Array(count * 4), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) { source(r(), i, v); p.set(v.toArray(), i * 3); const e = r(); q.set([i / count + r() * .002, (r() + r() + r() - 1.5) * (e < .5 ? .05 : e < .85 ? .20 : .62), (r() + r() - 1) * (e < .5 ? .03 : e < .85 ? .14 : .46), r()], i * 4); w.set([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 1 + Math.floor(r() * 2)], i * 4); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('aQ', new THREE.BufferAttribute(q, 4)); geo.setAttribute('aW', new THREE.BufferAttribute(w, 4));
  const U = { uM: { value: 0 }, uA: { value: 0 }, uF: { value: 0 }, uPx: { value: 1000 }, uR: { value: RR }, uT: { value: new THREE.Matrix4() }, uI: { value: 0 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: `attribute vec4 aQ,aW; uniform float uM,uA,uF,uPx,uR,uI; uniform mat4 uT; varying vec4 vC;
      void main(){ float k=smoothstep(0.,1.,clamp(uM*1.6-aQ.w*.6,0.,1.)); float an=6.2831853*(aQ.x+uF*aW.w)-(1.-k)*2.6; float rr=(uR+aQ.y)*(1.+uI*.35);
        vec3 h=(uT*vec4(cos(an)*rr,aQ.z+uI*aW.y*.5,sin(an)*rr,1.)).xyz; vec3 b=position+aW.xyz*vec3(.8,.7,.6)*(.09+smoothstep(0.,.35,uM)*1.2); vec3 c=mix(b,h,k)+vec3(0.,sin(k*3.1416)*.5,sin(k*3.1416)*.9);
        vec4 mv=viewMatrix*vec4(c,1.); float twinkle=.35+.65*pow(.5+.5*sin(6.2832*(uF*(30.+floor(aQ.w*40.))+aW.x)),2.); float s=(.017+.110*pow(aQ.w,12.))*uPx/-mv.z*(1.+k*.35);
        float icy=step(-.18,position.y)*step(position.y,.95)*(1.-k); vC=vec4(mix(mix(vec3(1.7,.66,.12),vec3(2.0,1.15,.42),pow(aQ.w,6.)),vec3(.95,.55,2.6),icy),uA*twinkle*mix(.8,.30+.75*smoothstep(.04,.32,length(aQ.yz))+.9*pow(aQ.w,10.),k)); gl_PointSize=clamp(s,1.8,50.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vC; void main(){ ${SPECK} gl_FragColor=vec4(vC.rgb,vC.a*a); }` });
  g.add(makePoints(geo, m, 7));
  // glowing threads at the core of the ring
  const tU = { uF: U.uF, uA: { value: 0 }, uCh: { value: 0 } }, tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: tU,
    vertexShader: 'varying vec2 vU; varying float vN; void main(){ vU=uv; vec4 p=modelViewMatrix*vec4(position,1.); vN=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec2 vU; varying float vN; uniform float uF,uA,uCh,uY; void main(){ float o=smoothstep(uCh,uCh-.06,vU.x)+step(.999,uCh); float a=fract(uF*4.-vU.x), b=fract(uF*4.-vU.x+.5), k=exp(-a*7.)+.6*exp(-b*9.), y=.42+.50*k; vec3 c=mix(vec3(1.3,.48,.09),vec3(1.9,1.0,.34),min(1.,k))*y; gl_FragColor=vec4(c,uA*clamp(o,0.,1.)*mix(1.,.20*pow(clamp(vN,0.,1.),3.5)*(.35+k),uY)); }' });
  const band = new THREE.Group(), tm2 = tm.clone(); tU.uY = { value: 0 }; tm.uniforms = tU; tm2.uniforms = { ...tU, uY: { value: 1 } }; tm2.side = THREE.FrontSide;
  [[RR, .0075, tm], [RR, .085, tm2]].forEach(([a, b, mt]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(a, b, 12, 260), mt); t.rotation.x = Math.PI / 2; t.renderOrder = 6; band.add(t); });
  const stars = Array.from({ length: 15 }, (_, i) => { const u = snowflake(i % 3 ? 0xffd894 : 0xe6e0ff, .55); u.userData = { a: i / 15 * 6.283 + r() * .2, o: .24 + r() * .22, y: (r() - .5) * .25 }; band.add(u); return u; });
  band.matrixAutoUpdate = false; g.add(band);
  g.update = (s, { morph, glow, spread, center, tilt, size }) => {
    g.visible = glow > .003;
    if (!g.visible) return; const e = new THREE.Euler(...tilt); U.uT.value.compose(center, new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(...size)); U.uM.value = morph; U.uA.value = glow; U.uF.value = s.f; U.uPx.value = s.px; U.uI.value = spread;
    const T = THREE.MathUtils.smoothstep(morph, .55, 1); tU.uCh.value = T; tU.uA.value = glow * (1 - spread) * T; band.matrix.copy(U.uT.value); band.matrixWorldNeedsUpdate = true; band.visible = T > .01;
    stars.forEach((u) => { const a = u.userData.a + s.wave(1), k = T * (1 - spread); u.position.set(Math.cos(a) * RR, u.userData.y, Math.sin(a) * RR); u.rotation.set(0, s.wave(2, a), a); u.scale.setScalar(Math.max(.001, u.userData.o * k)); });
  }; return g;
}

// snow dust that rises when the islands meet
export function snowDust(count) {
  const r = mulberry32(9), p = new Float32Array(count * 3), v = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { const a = r() * 6.283, d = .7 + r() * .5; p.set([Math.cos(a) * 2.1 * d, (r() - .5) * .3, Math.sin(a) * 1.5 * d], i * 3); v.set([Math.cos(a) * (1 + r() * 1.6), .5 + r() * 2.2, Math.sin(a) * (1 + r() * 1.4), r()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aV', new THREE.BufferAttribute(v, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uPx: { value: 1000 } },
    vertexShader: `attribute vec4 aV; uniform float uT,uPx; varying vec4 vC; void main(){ float d=(1.-exp(-uT*2.2))*.62; vec3 p=position+aV.xyz*d+vec3(0.,-uT*uT*.22*(.4+aV.w),0.); vec4 mv=modelViewMatrix*vec4(p,1.); float big=step(.72,aV.w);
      gl_PointSize=clamp((big>0.5?.035:.35+uT*.45)*uPx/-mv.z,1.5,150.); float a=smoothstep(0.,.10,uT)*(1.-smoothstep(.6+aV.w*.6,2.1,uT)); vC=vec4(mix(vec3(.62,.50,.95),vec3(1.15,.95,1.),aV.w),a*(big>0.5?.9:.085)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying vec4 vC; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; gl_FragColor=vec4(vC.rgb,vC.a*exp(-l*l*2.6)*(1.-l*l)); }' });
  const o = makePoints(g, m, 4); o.update = (s, t) => { o.visible = t > 0 && t < 2.1; m.uniforms.uT.value = Math.max(0, t); m.uniforms.uPx.value = s.px; }; return o;
}
