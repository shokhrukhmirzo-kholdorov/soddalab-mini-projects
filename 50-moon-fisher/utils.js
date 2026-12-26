// Shared helpers: random, easing, GLSL noise, patterned materials, cords and soft glows
import * as THREE from 'three';

export function mulberry32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const ease = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, f) => a + (b - a) * f;
// keyframes: [[time, value], ...] with eased transitions
export function keys(t, q) {
  if (t <= q[0][0]) return q[0][1];
  for (let i = 1; i < q.length; i++) if (t < q[i][0]) return lerp(q[i - 1][1], q[i][1], ease(q[i - 1][0], q[i][0], t));
  return q[q.length - 1][1];
}
export function swap(s, a, b) { if (!s.includes(a)) throw new Error('Shader chunk not found: ' + a); return s.replace(a, () => b); }

export const NOISE = /* glsl */`
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb3(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
// wood: grain along y. x: rings, y: fine fibres
vec2 grain(vec3 p){
  float e=fb3(p*vec3(1.6,.35,1.6));
  float r=sin((length(p.xz+vec2(.35,.2))*1.6+e*1.5)*24.);
  float m=n3(p*vec3(70.,2.2,70.))*.6+n3(p*vec3(160.,5.,160.))*.4;
  return vec2(r*.5+.5,m);
}
// cracks: Voronoi edges
float crack(vec3 p){
  vec3 i=floor(p),f=fract(p); float a=9.,b=9.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(x,y,z); vec3 o=vec3(h13(i+g),h13(i+g+17.3),h13(i+g+41.7)); float d=length(g+o-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d; }
  return b-a;
}`;

// Adds a procedural pattern to a standard material. code: edits diffuseColor.rgb, hgt (height), rgh (roughness)
export function pattern(mat, name, code, { relief = 1, uniforms = {}, head = '' } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vNo=normal; vQ=uv;');
    let f = sh.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vQ;\n${NOISE}\n${head}
      vec3 bumpN(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
        vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0., slR=1.;\n{ ${code} }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*slR,.05,1.);');
    f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=bumpN(normal,-vViewPosition,slH*${relief.toFixed(5)});`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => name;
  return mat;
}

const AXIS = { x: 'vP.yxz', y: 'vP.xyz', z: 'vP.xzy' };
// lacquered wood; axis: direction of the grain
export function woodMaterial(tint, axis = 'y', { density = 1, gap = .45, r = .42, lacquer = .5 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: r, clearcoat: lacquer, clearcoatRoughness: .28 });
  return pattern(m, `wood-${axis}-${density}-${gap}`, `
    vec3 p=${AXIS[axis]}*${density.toFixed(3)}; vec2 w=grain(p);
    float q=w.x*.55+w.y*.45; diffuseColor.rgb*=mix(${gap.toFixed(3)},1.25,q);
    diffuseColor.rgb*=.75+.5*fb3(p*1.3); slH=w.y*.006+w.x*.003; slR=1.25-.4*q;`);
}

export function ropeMaterial(tint = 0xd49a35) {
  const m = new THREE.MeshStandardMaterial({ color: tint, metalness: .55, roughness: .45 });
  return pattern(m, 'rope', `float s=fract(vQ.x*2.+vQ.y*5.); float b=sin(s*3.14159); diffuseColor.rgb*=.25+.95*b; slH=b*.02; slR=1.3-.4*b;
    diffuseColor.rgb*=.8+.4*n3(vec3(vQ.x*30.,vQ.y*90.,s*8.));`);
}

// A cord: a thin tube that is bent along its points again in every frame
export class Cord extends THREE.Mesh {
  constructor(mat, r, n = 14, q = 6) {
    const g = new THREE.BufferGeometry(), V = (n + 1) * (q + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V * 2), 2));
    const ix = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, b = a + q + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(ix); super(g, mat);
    Object.assign(this, { r, n, q, frustumCulled: false, castShadow: true });
    this._p = Array.from({ length: n + 1 }, () => new THREE.Vector3());
  }
  // f(i/n, out): a point; s0: shift of the pattern
  update(f, s0 = 0) {
    const { n, q, r, _p } = this, P = this.geometry.attributes.position, N = this.geometry.attributes.normal, UV = this.geometry.attributes.uv;
    for (let i = 0; i <= n; i++) f(i / n, _p[i]);
    let s = s0;
    for (let i = 0; i <= n; i++) {
      T1.subVectors(_p[Math.min(i + 1, n)], _p[Math.max(i - 1, 0)]).normalize();
      A1.set(0, 0, 1).cross(T1).normalize(); if (A1.lengthSq() < .5) A1.set(1, 0, 0);
      B1.crossVectors(T1, A1);
      if (i) s += _p[i].distanceTo(_p[i - 1]);
      for (let j = 0; j <= q; j++) {
        const a = j / q * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k = i * (q + 1) + j;
        const nx = A1.x * c + B1.x * d, ny = A1.y * c + B1.y * d, nz = A1.z * c + B1.z * d;
        N.setXYZ(k, nx, ny, nz); P.setXYZ(k, _p[i].x + nx * r, _p[i].y + ny * r, _p[i].z + nz * r); UV.setXY(k, j / q, s);
      }
    }
    P.needsUpdate = N.needsUpdate = UV.needsUpdate = true;
  }
}
const T1 = new THREE.Vector3(), A1 = new THREE.Vector3(), B1 = new THREE.Vector3();

// a soft round spot of light
let spot;
export function glow(tint = 0xffc27a, size = 1, power = 1) {
  if (!spot) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const r = Math.hypot(i % 256 - 127.5, (i >> 8) - 127.5) / 127.5, v = r >= 1 ? 0 : Math.exp(-r * r * 5.5) * (1 - r * r) ** 2; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = v * 255; } x.putImageData(d, 0, 0); spot = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spot, color: new THREE.Color(tint).multiplyScalar(power), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(size); s.renderOrder = 4; return s;
}
