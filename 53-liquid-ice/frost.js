// Frost: icy branches that grow from an edge. Red channel: when a branch appears, alpha: coverage
import * as THREE from 'three';
import { mulberry32 } from './utils.js';

export function frostTexture(seed = 4, N = 1024, kind = 'edge') {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = mulberry32(seed); x.lineCap = 'round';
  const line = (x0, y0, x1, y1, w, t) => { const v = Math.min(255, Math.max(1, t * 255)) | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  // a branch bends as it grows, with feathers at 55-60 degrees on both sides
  const isCorner = kind !== 'edge';
  function branch(px, py, an, L, w, t0, depth, speed) { const n = Math.max(5, Math.round(L / (N * (isCorner ? (depth ? .021 : .027) : (depth ? .010 : .014))))), q = L / n; let a = an; const bend = (r() - .5) * (depth === 0 ? .055 : .02);
    for (let i = 0; i < n; i++) { const f = i / n, nx = px + Math.cos(a) * q, ny = py + Math.sin(a) * q, t = t0 + f * L * speed; line(px, py, nx, ny, w * (1 - f * .75), t); px = nx; py = ny; a += bend;
      if (depth < 2 && i > 0) for (const s of [-1, 1]) { const l = L * (depth === 0 ? .36 : isCorner ? .24 : .34) * (1 - f * .85) * (.7 + r() * .5); if (l > N * .006) branch(px, py, a + s * (.92 + r() * .16), l, w * .56, t, depth + 1, speed); } } }
  const pace = 1.05 / N;
  if (kind === 'edge') { for (let i = 0; i < 15; i++) { const y = N * (.02 + .96 * (i + r() * .6) / 15); branch(-4, y, (r() - .5) * .8, N * (.28 + .62 * r() * (i % 3 === 1 ? 1 : .6)), N * .0062, 0, 0, pace); } }
  else for (let i = 0; i < 9; i++) { const b = i < 5; branch(b ? N * (r() * .55) : -4, b ? N + 4 : N * (1 - r() * .55), b ? -Math.PI / 2 + r() * .9 - .1 : -r() * .9 + .1, N * (.3 + .55 * r()), N * .0048, 0, 0, pace); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
// veil of frost in a corner of the picture
export function frostVeil(map) {
  const U = { t: { value: map }, uGrow: { value: 0 }, uPower: { value: 1 }, uDist: { value: 10 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: U, depthFunc: THREE.AlwaysDepth, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float uGrow,uPower,uDist; uniform mat4 projectionMatrix; void main(){ vec4 f=texture2D(t,u); float dx=texture2D(t,u+vec2(.002,-.002)).a-f.a; float k=f.a*smoothstep(f.r-.10,f.r,uGrow*1.22-.10); float fade=smoothstep(1.05,.35,length(u)); gl_FragColor=vec4(vec3(1.05,1.25,1.5)*(1.+dx*.9),k*.72*uPower*fade); if(k*fade<.02) discard; vec4 cp=projectionMatrix*vec4(0.,0.,-uDist,1.); gl_FragDepth=cp.z/cp.w*.5+.5; }` }));
  m.renderOrder = 6; return { m, U };
}
