// The garden behind the window: sunlit leaves drawn in code, distant layers blurred
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { EU } from './roll.js';
import { U } from './material.js';

const W = 1024, H = 592;
function layer(k, f) { const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d'); x.scale(k, k); x.lineCap = 'round'; f(x); return c; }
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function leaf(x, px, py, u, a, color) { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = color; x.beginPath(); x.moveTo(-u, 0); x.quadraticCurveTo(0, -u * .52, u, 0); x.quadraticCurveTo(0, u * .52, -u, 0); x.fill(); x.restore(); }

export function gardenTexture() {
  const r = mulberry32(3179), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  const draw = (k, f) => x.drawImage(layer(k, f), 0, 0, W, H);
  draw(1 / 14, (g) => {                                         // sky and distant trees: large soft spots
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#eef3dc'); s.addColorStop(.5, '#dbe4b6'); s.addColorStop(1, '#8fa35c'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 150; i++) { g.fillStyle = hsl(68 + r() * 30, 34 + r() * 22, 46 + r() * 36, .5); g.beginPath(); g.arc(r() * W, r() * H, 26 + r() * 62, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,253,236,.75)'; g.beginPath(); g.ellipse(W * .60, H * .24, 150, 105, 0, 0, 7); g.fill(); });
  const body = (g, x0, w, l, a) => { g.strokeStyle = hsl(40, 18, l, a); const move = (px, py, b, u, q, d) => { if (d > 4) return; const ex = px + Math.cos(b) * u, ey = py + Math.sin(b) * u; g.lineWidth = q; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(b + .2) * u * .5, py + Math.sin(b + .2) * u * .5, ex, ey); g.stroke(); move(ex, ey, b - .25 - r() * .4, u * .74, q * .62, d + 1); move(ex, ey, b + .22 + r() * .4, u * .7, q * .58, d + 1); }; move(x0, H + 10, -Math.PI / 2 + (r() - .5) * .25, 170, w, 0); };
  const leaves = (g, n, u0, u1, l0, l1, dense) => { for (let i = 0; i < n; i++) { const cx = r() * W, cy = r() ** dense * H; const m = 4 + r() * 7; for (let j = 0; j < m; j++) { const e = r() * 60 - 30, h = r() * 46 - 23, lit = l0 + r() * (l1 - l0) - cy / H * 9; leaf(g, cx + e, cy + h, u0 + r() * (u1 - u0), r() * 6.3, hsl(66 + r() * 30, 40 + r() * 26, lit, .9)); } } };
  draw(1 / 5, (g) => { body(g, W * .24, 17, 34, .75); body(g, W * .82, 14, 38, .7); leaves(g, 170, 9, 19, 36, 70, 1.1); });
  draw(1 / 2, (g) => { body(g, W * .42, 11, 24, .85); body(g, W * .97, 13, 24, .85); leaves(g, 210, 7, 14, 30, 68, 1.05); });
  draw(1, (g) => { body(g, W * .12, 9, 18, .9); body(g, W * .68, 8, 20, .85); leaves(g, 170, 6, 12, 24, 62, 1.25); });
  x.globalCompositeOperation = 'screen'; const n = x.createRadialGradient(W * .6, H * .2, 10, W * .6, H * .2, 420); n.addColorStop(0, 'rgba(255,246,205,.75)'); n.addColorStop(1, 'rgba(255,246,205,0)'); x.fillStyle = n; x.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; return t;
}

export function buildGarden() {
  const t = gardenTexture(); U.uGarden.value = t;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.7), new THREE.ShaderMaterial({ uniforms: { uGarden: U.uGarden, uWind: EU.uWind, uEvening: EU.uEvening },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D uGarden; uniform float uWind,uEvening;
      void main(){ vec2 u=vUv; float s=u.y*.9+.1; u+=vec2(sin(uWind*.9+u.y*9.+u.x*5.),sin(uWind*1.2+u.x*13.)*.6)*.0022*s+vec2(sin(uWind*2.1+u.x*40.+u.y*23.),cos(uWind*1.7+u.y*37.))*.0007;
      vec3 c=texture2D(uGarden,u).rgb; float y=dot(c,vec3(.3,.6,.1)); vec3 k=c*c*.95+c*.60; k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,.70)*vec3(1.02,.985,.80); vec3 white=mix(vec3(.10,.12,.20),vec3(1.5,.62,.26),smoothstep(.15,.95,y))*(.22+y*.75); gl_FragColor=vec4(mix(k*.98,white,uEvening),1.); }` }));
  m.position.set(0, 1.78, -3.95); return m;
}
