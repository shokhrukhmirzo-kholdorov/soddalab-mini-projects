// Shared materials: red lacquer, gold, cast iron, snow, lit windows
import * as THREE from 'three';
import { pattern, gold } from './utils.js';
import { snowMaterial } from './nature.js';

const lacquer = (tint, name, k = 1) => pattern(new THREE.MeshPhysicalMaterial({ color: tint, roughness: .34, metalness: .15, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .9 }), name, `
  float a=fb3(vP*2.2), b=n3(vP*60.); diffuseColor.rgb*=.72+.5*a; float ch=smoothstep(.66,.8,fb3(vP*5.+3.))*.35; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.6,.8),ch*${k.toFixed(2)}*smoothstep(.9,.2,vP.y)); slH=b*.0009; slR=.8+.5*a+ch;`);
export const A = {
  plow: pattern(new THREE.MeshPhysicalMaterial({ color: 0x8a0a13, roughness: .5, metalness: .1, clearcoat: .3, clearcoatRoughness: .3, envMapIntensity: .5 }), 'p-plow', 'float a=fb3(vP*3.); diffuseColor.rgb*=.8+.3*a; slR=.85+.3*a;'),
  red: lacquer(0xa30a16, 'p-red'), dark: lacquer(0x52050d, 'p-dark'), cream: pattern(new THREE.MeshPhysicalMaterial({ color: 0xf6e3b8, roughness: .4, clearcoat: .7, clearcoatRoughness: .2, emissive: 0xffc878, emissiveIntensity: .16 }), 'p-cream', 'float a=fb3(vP*3.); diffuseColor.rgb*=.86+.22*a; slH=n3(vP*50.)*.0008;'),
  gold: gold(0xf0b04a, .26),
  iron: pattern(new THREE.MeshStandardMaterial({ color: 0x23262f, metalness: .75, roughness: .46 }), 'p-iron', 'float a=fb3(vP*6.), b=n3(vP*90.); diffuseColor.rgb*=.6+.8*a; slR=.75+.6*a; slH=b*.0016;'),
  steel: pattern(new THREE.MeshStandardMaterial({ color: 0xc3c9d4, metalness: 1, roughness: .26 }), 'p-steel', 'float a=fb3(vP*vec3(8.,8.,30.)); diffuseColor.rgb*=.65+.6*a; slR=.8+.6*a;'),
  snow: snowMaterial({ tint: 0xeaf1ff }),
  stone: pattern(new THREE.MeshStandardMaterial({ color: 0x8b8a96, roughness: .9 }), 'p-stone', 'float a=fb3(vP*1.7), b=fb3(vP*9.); diffuseColor.rgb*=.45+.9*a*.8+.35*b; slH=b*.02+a*.02; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.88,1.),smoothstep(.45,.95,vNo.y+a*.3-.1)); slR=.9+.2*b;'),
  lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc978).multiplyScalar(3.2) }),
};
A.lamp.userData.noShadow = true;

// Behind the window: a warm room, a curtain, a table lamp, a passenger. Four views in one texture.
export function windowMaterial(K = 1) {
  const w = 256, h = 448, c = document.createElement('canvas'); c.width = w * 4 * K; c.height = h * K; const x = c.getContext('2d'); x.scale(K, K);
  for (let i = 0; i < 4; i++) {
    x.save(); x.translate(i * w, 0); x.beginPath(); x.rect(0, 0, w, h); x.clip();
    let g = x.createRadialGradient(128, 190, 10, 128, 210, 280); g.addColorStop(0, '#ffd98c'); g.addColorStop(.4, '#f3a144'); g.addColorStop(1, '#7c2c0c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(90,30,8,.35)'; for (let j = 0; j < 6; j++) x.fillRect(j * 46, 0, 3, h); x.fillRect(0, 250, w, 5); x.fillStyle = 'rgba(80,24,8,.5)'; x.fillRect(0, 255, w, 200);
    x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(128, 40, 24, 0, 7); x.fill();
    if (i !== 1) { const s = i === 2 ? -1 : 1; x.save(); x.translate(128, 0); x.scale(s, 1); x.fillStyle = 'rgba(48,14,10,.93)';   // passenger
      x.beginPath(); x.ellipse(-26, 208, 34, 42, -.08, 0, 7); x.fill(); if (i === 3) { x.fillRect(-72, 172, 92, 12); x.fillRect(-56, 128, 60, 50); } else { x.beginPath(); x.ellipse(-36, 188, 36, 34, 0, 0, 7); x.fill(); }
      x.beginPath(); x.moveTo(-108, 448); x.quadraticCurveTo(-104, 262, -28, 250); x.quadraticCurveTo(42, 262, 50, 448); x.fill(); x.strokeStyle = 'rgba(255,196,110,.75)'; x.lineWidth = 5; x.beginPath(); x.moveTo(9, 200); x.quadraticCurveTo(10, 240, -8, 250); x.quadraticCurveTo(38, 268, 46, 380); x.stroke(); x.restore(); }
    const lx = i === 2 ? 70 : 186; x.fillStyle = '#4a1508'; x.fillRect(0, 392, w, 60); x.fillStyle = '#d79a3e'; x.fillRect(0, 386, w, 9); x.fillStyle = '#b87825'; x.fillRect(lx - 4, 330, 8, 58); x.beginPath(); x.ellipse(lx, 388, 24, 7, 0, 0, 7); x.fill();
    g = x.createRadialGradient(lx, 315, 4, lx, 315, 90); g.addColorStop(0, 'rgba(255,236,170,.95)'); g.addColorStop(1, 'rgba(255,170,70,0)'); x.fillStyle = g; x.fillRect(lx - 95, 220, 190, 190);
    x.fillStyle = '#fff1c4'; x.beginPath(); x.moveTo(lx - 34, 338); x.lineTo(lx - 18, 290); x.lineTo(lx + 18, 290); x.lineTo(lx + 34, 338); x.fill();
    for (const s of [0, 1]) { x.save(); if (s) { x.translate(w, 0); x.scale(-1, 1); } for (let j = 0; j < 6; j++) { x.fillStyle = j % 2 ? '#8e1a16' : '#5f0d0f'; x.beginPath(); x.moveTo(j * 15, 0); x.lineTo(j * 15 + 17, 0); x.quadraticCurveTo(j * 13 + 14, 190, j * 5 + 10, 262); x.quadraticCurveTo(j * 7 + 6, 350, j * 8 + 10, 448); x.lineTo(j * 8, 448); x.quadraticCurveTo(j * 5, 350, j * 5, 262); x.fill(); } x.fillStyle = '#e2a848'; x.fillRect(0, 256, 38, 10); x.restore(); }
    x.fillStyle = '#8e1a16'; x.fillRect(0, 0, w, 30); x.fillStyle = '#e2a848'; for (let j = 0; j < 17; j++) { x.beginPath(); x.arc(j * 16 + 4, 32, 7, 0, 7); x.fill(); } x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t }); m.color.setScalar(1.7); m.userData.noShadow = true; return m;
}
// puts view i on the surface of a shape
export function windowGeometry(shape, w, h, i) {
  const g = new THREE.ShapeGeometry(shape, 14), p = g.attributes.position, u = g.attributes.uv;
  for (let k = 0; k < p.count; k++) u.setXY(k, (i % 4 + .02 + .96 * (p.getX(k) / w + .5)) / 4, p.getY(k) / h + .5); return g;
}

// Lantern light on the snow: while the form is open, the lamps nearby should not turn the snow peach, so only a little warmth is left
export const uCold = { value: 0 };
export function coldSnow(m) {
  const old = m.onBeforeCompile, keys = m.customProgramCacheKey();
  m.customProgramCacheKey = () => keys + 'cold';
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r); s.uniforms.uCold = uCold;
    s.fragmentShader = 'uniform float uCold;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float bright=dot(outgoingLight,vec3(.2126,.7152,.0722)), warm2=(outgoingLight.r-outgoingLight.b*.78)/max(outgoingLight.r,1e-4); outgoingLight=mix(outgoingLight,bright*vec3(.86,.98,1.32),uCold*smoothstep(-.12,.30,warm2));\n#include <opaque_fragment>');
  };
  return m;
}
coldSnow(A.snow);
