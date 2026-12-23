// Effects: chimney smoke, lightning, the ring of light, the headlight of the train
import * as THREE from 'three';
import { mulberry32, lerp, ease } from '../shared/utils.js';
import { point, trackPoint } from './track.js';

export function glowMat() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(.18, 'rgba(255,255,255,.5)');
  g.addColorStop(.45, 'rgba(255,255,255,.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
}
export function buildSmoke(scene, sky) {
  const N = 70, g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.instanceCount = N;
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), iK = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  g.setAttribute('iP', iP);
  g.setAttribute('iK', iK);
  const v = new THREE.Vector3();
  const u = { uA: { value: sky.satin }, uY: { value: new THREE.Color(1.15, 1.06, .98) }, uS: { value: new THREE.Color(.5, .52, .6) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 iP; attribute vec3 iK; varying vec2 vU; varying float vA; void main(){ vec4 c=viewMatrix*vec4(iP.xyz,1.); float s=sin(iK.y), k=cos(iK.y); c.xy+=mat2(k,-s,s,k)*position.xy*iP.w; vA=iK.z; vU=(vec2(mod(iK.x,3.),floor(iK.x/3.))+position.xy*.5+.5)/vec2(3.,2.); gl_Position=projectionMatrix*c; }',
    fragmentShader: 'uniform sampler2D uA; uniform vec3 uY,uS; varying vec2 vU; varying float vA; void main(){ vec4 a=texture2D(uA,vU); gl_FragColor=vec4(uY*a.r+uS*a.g*.6,a.a)*vA; }' }));
    m.frustumCulled = false;
    m.renderOrder = 3;
    scene.add(m);
  return { u, update(H, s, period) {   // every puff falls behind at the speed of the train; the total number of puffs is a whole number per loop
    const speedNow = 304 / period, lifetime = N / speedNow, q = s.clock * speedNow;
    for (let i = 0; i < N; i++) { const n = Math.floor(q) - i, y = (q - n) / speedNow, a = y / lifetime, h = ((n * 7919) % 97 + 97) % 97 / 97, or = H.vx * y * .62 + .5 * a;
      point(H.x - .6 - or, v);
      trackPoint(H.x - .6 - or, 0, .4 * Math.sin(n * 1.7) * a - 1.1 * a * Math.min(1, H.vx / 3), v);
      iP.setXYZW(i, v.x, v.y + 1.82 + a * (2.1 + h * .7) + .12 * Math.sin(n), v.z, lerp(.15, 1.05, Math.sqrt(a)) * (.75 + .5 * h));
      iK.setXYZ(i, ((n % 6) + 6) % 6, n * 1.3 + a * .8, H.smoke * ease(0, .06, a) * (1 - ease(.12, .95, a)) * .62);
      } iP.needsUpdate = iK.needsUpdate = true;
      m.visible = H.smoke > .01; } };
}
// lightning: a broken line with branches, a new shape at every strike
export function buildLightning(scene) {
  const mat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uO: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 aQ; varying vec2 vQ; void main(){ vQ=aQ; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uK,uO; varying vec2 vQ; void main(){ if(vQ.y>uO) discard; float d=abs(vQ.x), k=exp(-d*d*520.)*14.+exp(-d*d*60.)*1.3+exp(-d*d*6.)*.20; k*=1.-smoothstep(.8,1.,d); gl_FragColor=vec4(vec3(.62,.74,1.)*k*uK,1.); }' });
  const shape = (seed) => { const r = mulberry32(seed), p = [], a = [], ix = [];
    const draw = (x, y, dx, dy, n, w, b0, degree) => { let sx = 0;
      let i0 = p.length / 3;
      for (let i = 0; i <= n; i++) { const k = i / n, ww = w * lerp(1, .5, k);
        p.push(x - ww, y, 0, x + ww, y, 0);
        a.push(-1, b0 + k * (1 - b0), 1, b0 + k * (1 - b0));
        if (i < n) { const j = i0 + i * 2;
          ix.push(j, j + 1, j + 3, j, j + 3, j + 2);
          } if (degree < 2 && i > 1 && i < n - 1 && r() < (degree ? .22 : .42)) draw(x, y, (r() < .5 ? -1 : 1) * (.2 + r() * .22), dy * .8, Math.round(n * (.3 + r() * .3)), ww * .5, b0 + k * (1 - b0), degree + 1);
        sx = sx * .35 + (r() - .5) * .8;
        x += dx + sx;
        y += dy * (.6 + r() * .8);
        } };
    draw(0, 0, (r() - .5) * .14, -.5, 24, 1.1, 0, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aQ', new THREE.Float32BufferAttribute(a, 2));
    g.setIndex(ix);
    return g; };
  const G = [3, 8, 14, 21].map(shape), m = new THREE.Mesh(G[0], mat), m2 = new THREE.Mesh(G[1], mat);
  m.frustumCulled = m2.frustumCulled = false;
  m.renderOrder = m2.renderOrder = 1;
  scene.add(m, m2);
  const v = new THREE.Vector3();
  return { update(H, cam) {   // seconds since the last strike
    const c = H.flash, k = c < 0 || c > .75 ? 0 : (c < .09 ? 1 : c < .15 ? .25 : c < .3 ? .9 : .9 * (1 - ease(.3, .75, c)));
    m.visible = m2.visible = k > .01;
    mat.uniforms.uK.value = k;
    mat.uniforms.uO.value = ease(-.02, .1, c);
    if (!m.visible) return k;
    const i = H.flashN % 4;
    m.geometry = G[i];
    m2.geometry = G[(i + 1) % 4];
    const q = Math.min(OX, H.cutX);
    trackPoint(q + 12 + i, 10.5, [-4, -8, -1, -6][i], v);
    m.position.copy(v);
    m.scale.setScalar(1.0);
    trackPoint(q + 21, 11, [2, -14, -10, 4][i], v);
    m2.position.copy(v);
    m2.scale.setScalar(.7);
    for (const o of [m, m2]) o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z);
    return k; } };
}
const OX = 46;
export function buildRays(scene) {   // the rays behind the large envelope
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uV: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uK,uV; varying vec2 vU; float h(float x){ return fract(sin(x*127.1)*43758.5453); } float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h(mod(i,24.)),h(mod(i+1.,24.)),f); } void main(){ float r=length(vU), a=atan(vU.y,vU.x)/6.2831853+.5; float n=n1(a*24.+uV*24.)*.6+n1(a*48.-uV*24.)*.4; float k=smoothstep(1.,.18,r); gl_FragColor=vec4(vec3(1.,.93,.74)*uK*k*(.10*k+.62*pow(n,3.)),1.); }' }));
    m.renderOrder = 1;
    scene.add(m);
    return m;
}
