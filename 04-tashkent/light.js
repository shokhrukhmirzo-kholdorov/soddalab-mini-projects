// Light: glowing ribbons and sparks, the ribbons from the tower to the form, and the spiral New Year tree
import * as THREE from 'three';
import { NOISE, mulberry32, lerp } from './utils.js';
import { glowSprite } from './trees.js';
import { star } from './shore.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ADDITIVE = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
export const TEAL = [.14, 1.45, 1.9], GOLD = [2.3, .92, .16];

// glowing ribbon that faces the camera: uB is its visible head, uD its fading tail
export function ribbon(n, tint, { strands = 3, density = 40, flow = 3 } = {}) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 6), T = new Float32Array(n * 6), A = new Float32Array(n * 6), ix = [];
  for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.BufferAttribute(T, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 3));
  const u = { uB: { value: 0 }, uD: { value: -1 }, uK: { value: 1 }, uF: { value: 0 }, uC: { value: new THREE.Vector3(...tint) } };
  const m = new THREE.ShaderMaterial({ ...ADDITIVE, side: 2, uniforms: u,
    vertexShader: 'attribute vec3 aT,aA; varying vec2 vA; void main(){ vec4 w=modelMatrix*vec4(position,1.); vec3 tt=mat3(modelMatrix)*aT; vec3 o=normalize(cross(tt,cameraPosition-w.xyz)); w.xyz+=o*aA.y*aA.z; vA=aA.xy; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${NOISE} varying vec2 vA; uniform float uB,uD,uK,uF; uniform vec3 uC;
      void main(){ float u=vA.x, v=vA.y, a=6.2831853*uF; if(u>uB||u<uD-.12) discard; float k=smoothstep(uD-.12,uD,u)*smoothstep(0.,.012,uB-u);
        float s=0.; for(int i=0;i<${strands};i++){ float f=float(i); float d=v-.52*sin(u*${density.toFixed(1)}*(.35+f*.23)+f*2.2-a*${flow.toFixed(1)}*(1.+f)); s+=exp(-d*d*(130.-f*20.))*(.95-f*.18); }
        float body=exp(-v*v*4.5)*.34*(1.-v*v), pulse=.75+.45*sin(u*${(density * .5).toFixed(1)}-a*${(flow * 4).toFixed(1)}), head=exp(-(uB-u)*34.)*step(uB,.999);
        float glitter=step(.972,h12(floor(vec2(u*${(density * 9).toFixed(1)},v*7.))))*(1.-v*v); vec3 c=uC*(s*pulse*1.15+body+glitter*1.3)+mix(uC,vec3(2.2),.16)*(s*s*.22+head*exp(-v*v*7.)*2.4);
        gl_FragColor=vec4(c*k*uK*(1.-v*v*v*v),1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.u = u;
  o.path = (f, width) => {
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = f(t), q = f(Math.min(t + .002, 1)).sub(f(Math.max(t - .002, 0))).normalize(), w = width(t); for (let j = 0; j < 2; j++) { const k = i * 6 + j * 3; P.set([p.x, p.y, p.z], k); T.set([q.x, q.y, q.z], k); A.set([t, j * 2 - 1, w], k); } }
    for (const k of ['position', 'aT', 'aA']) g.attributes[k].needsUpdate = true; return o;
  };
  return o;
}

// sparks scattered along a path: aU = [u, random, size, drift]
export function sparks(n, rA, rB) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), A = new Float32Array(n * 4); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.BufferAttribute(A, 4));
  const u = { uB: { value: 0 }, uD: { value: -1 }, uK: { value: 1 }, uF: { value: 0 }, uPx: { value: 1000 }, uT: { value: 0 }, uA: { value: new THREE.Vector3(...rA) }, uR: { value: new THREE.Vector3(...rB) } };
  const m = new THREE.ShaderMaterial({ ...ADDITIVE, uniforms: u,
    vertexShader: `attribute vec4 aU; uniform float uB,uD,uK,uF,uPx,uT; uniform vec3 uA,uR; varying vec3 vC;
      void main(){ float a=6.2831853*uF, r=aU.y, qT=max(uT-aU.x*.7,0.); vec3 p=position+vec3(sin(a*3.+r*40.),cos(a*2.+r*70.),sin(a*2.+r*90.))*aU.w; p+=vec3((fract(r*57.)-.35)*2.4+sin(qT*2.+r*40.)*.25,(fract(r*31.)-.55)*1.5,(fract(r*83.)-.5)*2.)*qT-vec3(0.,qT*qT*(.05+fract(r*19.)*.5),0.);
        vec4 mv=modelViewMatrix*vec4(p,1.); float age=uB-aU.x, k=step(0.,age)*smoothstep(uD-.12,uD,aU.x)*(1.+2.2*exp(-age*30.)*step(uB,.999)), blink=.55+.45*sin(a*floor(4.+r*9.)+r*300.); blink=mix(blink,blink*blink*1.6,step(.6,fract(r*13.))); blink*=1.-smoothstep(fract(r*61.)*.75,fract(r*61.)*.75+.25,qT);   // they go out one after another, from left to right
        float px=aU.z*(1.+min(qT*1.5,1.)*(fract(r*47.)*fract(r*23.)*4.-.7))*uPx*2.2/max(-mv.z,.3), e=max(1.8,uPx*.0022); gl_PointSize=clamp(px,e,90.); vC=mix(uA,uR,fract(r*7.))*k*blink*uK*min(1.,px*px/(e*e)); gl_Position=k<.001?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`,
    fragmentShader: 'varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float l=length(q)*2.; if(l>1.) discard; float x=exp(-abs(q.x)*34.)*exp(-abs(q.y)*6.)+exp(-abs(q.y)*34.)*exp(-abs(q.x)*6.); gl_FragColor=vec4(vC*(exp(-l*l*20.)*1.7+x*.5*(1.-l)+exp(-l*l*5.)*.16*(1.-l)),1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.u = u;
  o.fill = (f) => { for (let i = 0; i < n; i++) { const [p, a] = f(i, i / n); P.set([p.x, p.y, p.z], i * 3); A.set(a, i * 4); } g.attributes.position.needsUpdate = g.attributes.aU.needsUpdate = true; return o; };
  return o;
}
export const setState = (o, s, b, d, k, fall = 0) => { o.visible = k > .003 && b > .001; const u = o.u; u.uB.value = b; u.uD.value = d; u.uK.value = k; u.uF.value = s.f; if (u.uPx) { u.uPx.value = s.px; u.uT.value = fall; } };

// ---------- from the tower to the form ----------
export function ribbons({ scene, Q }) {
  const L = [ribbon(150, TEAL, { strands: 4, density: 16, flow: 2 }), ribbon(150, GOLD, { strands: 4, density: 16, flow: 2 })];
  const U = [sparks(Q.amount(900), TEAL, [1.6, 2.3, 2.6]), sparks(Q.amount(900), GOLD, [2.8, 1.9, .9])], C = sparks(Q.amount(1100), [1.3, 2, 2.6], [2.6, 1.6, .7]); scene.add(...L, ...U, C);
  return {
    build(form, k) {   // form: center of the form, k: 0 for tall, 1 for wide screens
      const r = mulberry32(17);
      L.forEach((l, n) => {
        const a = n ? V(.95, 9.8, 1.12) : V(1.05, 11.2, 1.3), d = V(form.x - 1.32, form.y + (n ? 0 : 1.2), form.z - .02);
        const c = new THREE.CubicBezierCurve3(a, a.clone().add(V(lerp(-1.5, 1.2, k) - n * lerp(1.6, 0, k), lerp(-.2, .5, k), 4.5)), d.clone().add(V(-lerp(1.1, 2.3, k) - n * .1, lerp(.9, .25, k), -2.4)), d);
        const width = (t) => lerp(.07, .46, t * t) * (1 + .4 * Math.sin(Math.PI * t)); l.path((t) => c.getPoint(t), width);
        U[n].fill(() => { const t = Math.pow(r(), .75), p = c.getPoint(t), w = width(t) * 1.8 + .05; p.x += (r() - .5) * w; p.y += (r() - .5) * w * 1.6; p.z += (r() - .5) * w; return [p, [t, r(), .012 + r() ** 3 * .034, .03]]; });
      });
      // swirl of crystal dust around the form
      C.fill(() => { const t = r(), a = lerp(2.1, -3.0, t), q = (r() + r() + r() - 1.5) * .34, kx = lerp(1.62, 2.15, k); return [V(form.x + Math.cos(a) * (kx + q), form.y + .1 + Math.sin(a) * (lerp(2.35, 1.95, k) + q), form.z - .35 + (r() - .5) * .8), [t, r(), .010 + r() ** 4 * .038, .05]]; });
    },
    update(s, { head, power, swirl, fade }) { L.forEach((l, i) => setState(l, s, head - i * .06, -1, power)); U.forEach((l, i) => setState(l, s, head - i * .06, -1, power * 1.1)); setState(C, s, swirl, -1, fade); },
  };
}

// ---------- golden bokeh circles behind the form ----------
export function bokeh({ scene }) {
  const n = 64, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), A = new Float32Array(n * 3), r = mulberry32(23), u = { uF: { value: 0 }, uK: { value: 0 }, uPx: { value: 1000 } };
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.BufferAttribute(A, 3));
  const m = new THREE.ShaderMaterial({ ...ADDITIVE, uniforms: u,
    vertexShader: 'attribute vec3 aU; uniform float uF,uK,uPx; varying vec3 vC; void main(){ float a=6.2831853*uF; vec4 mv=modelViewMatrix*vec4(position+vec3(sin(a+aU.y*40.),cos(a*2.+aU.y*70.),0.)*.12,1.); gl_PointSize=min(aU.x*uPx*2.4/max(-mv.z,1.),160.); vC=mix(vec3(1.,.50,.14),vec3(1.,.74,.36),aU.z)*uK*(.6+.4*sin(a*floor(2.+aU.z*4.)+aU.y*90.)); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vC; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; gl_FragColor=vec4(vC*(.55+.45*smoothstep(.5,.92,l))*smoothstep(1.,.9,l),1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 0; o.layers.set(1); scene.add(o);
  return {
    build(f, k) { for (let i = 0; i < n; i++) { const q = r(); P.set([f.x + (r() - .5) * lerp(8.5, 22, k), f.y - 3.6 + r() ** 1.5 * 5.2, f.z - 4 - r() * 4], i * 3); A.set([.08 + q * q * .17, r(), r()], i * 3); } g.attributes.position.needsUpdate = g.attributes.aU.needsUpdate = true; },
    update(s, k) { o.visible = k > .004; u.uK.value = k * .75; u.uF.value = s.f; u.uPx.value = s.px; },
  };
}

// ---------- spiral tree and the star on top ----------
export function spiral({ scene, Q }) {
  const G = new THREE.Group(), TURNS = 3.6; scene.add(G);
  const coil = (f0) => (h) => { const y = lerp(.9, 37.3, Math.pow(h, .92)), R = lerp(10.2, .22, Math.pow(h, .72)), a = f0 + h * TURNS * Math.PI * 2; return V(Math.cos(a) * R, y, Math.sin(a) * R); };
  const width = (u) => lerp(.58, .12, Math.pow(u, .8)) * Math.min(1, .25 + u * 9), Y = [coil(2.5), coil(2.5 + Math.PI)], r = mulberry32(5);
  const L = Y.map((y, i) => ribbon(520, i ? GOLD : TEAL, { strands: 4, density: 90, flow: 3 }).path(y, width));
  const U = Y.map((y, i) => sparks(Q.amount(2600), i ? GOLD : TEAL, i ? [2.9, 2.1, 1.1] : [1.5, 2.3, 2.6]).fill(() => { const u = Math.pow(r(), 1.15), p = y(u), w = width(u) * (1.2 + 2.6 * r() ** 2); p.x += (r() - .5) * w * 1.3; p.y -= (r() - .25) * w * 1.5; p.z += (r() - .5) * w * 1.3; return [p, [u, r(), .05 + r() ** 4 * .19, .12]]; }));
  const S = star(1.55, .10, [3.6, 1.9, .55]), h1 = glowSprite(0xffb24a, 11, .8), h2 = glowSprite(0xffe2a0, 4.5, .8); S.position.y = h1.position.y = h2.position.y = 38.7; G.add(...L, ...U, S, h1, h2);
  return { group: G, update(s, head, tail, k, y) {
    L.forEach((l) => setState(l, s, head, tail, k * .62)); U.forEach((l) => setState(l, s, head, tail, k * 1.15));
    const b = y * (1 + .05 * s.wave(8)); S.visible = h1.visible = h2.visible = y > .01; S.scale.setScalar(Math.max(b, .001) * (1 + .5 * Math.sin(Math.PI * Math.min(y, 1)))); S.rotation.y = .28 * s.wave(1); h1.material.opacity = .62 * b; h2.material.opacity = .55 * b;
  } };
}
