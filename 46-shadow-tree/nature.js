// A soft glow sprite, and small specks that drift down (the dust in the light)
import * as THREE from 'three';
import { mulberry32 } from './utils.js';

// ---------- soft glow ----------
let glowTex;
export function glowSprite(tint = 0xffc27a, size = 1, power = 1) {
  if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const r = Math.hypot(i % 256 - 127.5, (i >> 8) - 127.5) / 127.5, v = r >= 1 ? 0 : Math.exp(-r * r * 5.5) * (1 - r * r) ** 2; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = v * 255; } x.putImageData(d, 0, 0); glowTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(tint).multiplyScalar(power), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(size); s.renderOrder = 4; return s;
}

// ---------- falling snow: fits the loop exactly, depends only on s.f ----------
// box [width, height, depth] around the center; speed: how many times it falls per loop (a whole number)
export function snowfall(count, { box = [8, 9, 8], size = .035, speed = 2, sway = .25, tint = 0xffffff, power = 1, seed = 5, shadow = false } = {}) {
  const r = mulberry32(seed), p = new Float32Array(count * 3), q = new Float32Array(count * 4), tz = Math.max(1, Math.round(speed));
  for (let i = 0; i < count; i++) { p.set([r() - .5, r(), r() - .5], i * 3); q.set([tz + (r() < .35 ? 1 : 0), .45 + r() * r() * 1.3, r(), 1 + Math.floor(r() * 3)], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(q, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: shadow ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { uF: { value: 0 }, uPx: { value: 1000 }, uB: { value: new THREE.Vector3(...box) }, uS: { value: size }, uT: { value: sway }, uC: { value: new THREE.Color(tint).multiplyScalar(power) } },
    vertexShader: `attribute vec4 aQ; uniform float uF,uPx,uS,uT; uniform vec3 uB,uC; varying vec4 vR;
      void main(){ float y=fract(position.y-uF*aQ.x), a=6.2831853*(uF*aQ.w*3.+aQ.z); vec3 p=vec3(position.x*uB.x+sin(a)*uT,(y-.5)*uB.y,position.z*uB.z+cos(a*1.+aQ.z*9.)*uT);
       vec4 mv=modelViewMatrix*vec4(p,1.); float d=-mv.z, px=uS*aQ.y*uPx/max(d,.4); float e=max(1.6,uPx*.0022); gl_PointSize=clamp(px,e,160.); float ch=min(y,1.-y);
       vR=vec4(uC,min(1.,px*px/(e*e))*smoothstep(0.,.06,ch)*smoothstep(.5,1.6,d)*mix(1.,.35,smoothstep(20.,120.,px))); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vR; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; float a=exp(-l*l*3.2)*(1.-l*l); gl_FragColor=vec4(vR.rgb,vR.a*a); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.update = (s) => { m.uniforms.uF.value = s.f; m.uniforms.uPx.value = s.px; }; return o;
}
