// Handmade paper: fibres, wrinkles and golden veins are baked once on the graphics card; Folded collects the pieces of folded paper
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mulberry32, swap } from './utils.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const BAKE = /* glsl */`
varying vec2 vUv;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p,float L,float s){ p*=L; vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  #define A(a,b) h1(mod(i+vec2(a,b),L)+s)
  return mix(mix(A(0.,0.),A(1.,0.),f.x),mix(A(0.,1.),A(1.,1.),f.x),f.y); }
float fb(vec2 p,float L,float s){ float a=.5,r=0.; for(int k=0;k<5;k++){ r+=a*vn(p,L,s); L*=2.; a*=.5; s+=13.; } return r; }
// linear heights on a triangle grid: the flat facets of crumpled paper. y: distance to the fold line
vec2 creases(vec2 p,float L,float s,float dir){ p*=L; vec2 i=floor(p),f=fract(p); if(dir<0.) f.x=1.-f.x;
  #define B(a,b) h1(mod(i+vec2(dir<0.?1.-a:a,b),L)+s)
  float a=B(0.,0.),b=B(1.,1.),c,d; if(f.x>f.y){ c=B(1.,0.); d=a+(c-a)*f.x+(b-c)*f.y; } else { c=B(0.,1.); d=a+(c-a)*f.y+(b-c)*f.x; }
  float e=min(min(min(f.x,1.-f.x),min(f.y,1.-f.y)),abs(f.x-f.y)*.7); return vec2(d,e); }
float fibres(vec2 p,float L,float s,float len,float q){ p*=L; vec2 i=floor(p),f=fract(p); float r=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) for(int k=0;k<3;k++){ vec2 g=vec2(x,y), c=mod(i+g,L)+s+float(k)*7.3;
    float angle=h1(c)*6.283, bow=(h1(c+3.1)-.5)*2.6; vec2 o=g+vec2(h1(c+1.7),h1(c+5.9))-f, d=vec2(cos(angle),sin(angle)); float u=clamp(-dot(o,d),-len,len); vec2 e=o+d*u+vec2(-d.y,d.x)*bow*u*u;
    r=max(r,smoothstep(q,q*.25,length(e))*(.4+.6*h1(c+9.))*smoothstep(len,len*.6,abs(u))); } return r; }
void main(){ vec2 p=vUv, w=vec2(fb(p,4.,3.),fb(p,4.,47.))-.5;
  vec2 q=p+w*.16; vec2 a=creases(q,5.,11.,1.), b=creases(q+w.yx*.05,9.,71.,-1.), c=creases(q,17.,131.,1.);
  float t1=fibres(p,15.,5.,.75,.022), t2=fibres(p,34.,91.,.8,.05), grain=vn(p,420.,7.)*.5+vn(p,190.,29.)*.5;
  float bk=smoothstep(.035,0.,a.y/5.*3.)*.6+smoothstep(.03,0.,b.y/9.*4.)*.5;
  float H=a.x*.030+b.x*.017+c.x*.006+t1*.0011+t2*.0006+grain*.0009-bk*.0012;
  float tone=.5+.30*(t1-.12)+.18*(t2-.2)+.30*(grain-.5)+.55*(fb(p,7.,211.)-.5);
  // golden vein: a winding zero line, broken at the edges of the wrinkles
  vec2 g=p+w*.10+(vec2(creases(p,13.,301.,1.).x,creases(p,13.,331.,-1.).x)-.5)*.07; float n=fb(g,3.,401.)-.47;
  float knot=.0032+.020*pow(vn(p,9.,511.),3.); float vein=smoothstep(knot*2.,0.,abs(n)*(.8+.5*vn(p,60.,17.)))*smoothstep(.42,.6,vn(p,5.,611.));
  gl_FragColor=vec4(H,tone,vein,bk); }`;
const NORM = `varying vec2 vUv; uniform sampler2D tH; uniform float uN; void main(){ vec2 e=vec2(1./uN,0.); float a=texture2D(tH,vUv-e).x,b=texture2D(tH,vUv+e).x,c=texture2D(tH,vUv-e.yx).x,d=texture2D(tH,vUv+e.yx).x;
  vec3 n=normalize(vec3((a-b)*uN*.5,(c-d)*uN*.5,1.)); gl_FragColor=vec4(n*.5+.5,1.); }`;
const MASKS = `varying vec2 vUv; uniform sampler2D tH; void main(){ vec4 h=texture2D(tH,vUv); gl_FragColor=vec4(clamp(h.y,0.,1.),h.z,h.w,1.); }`;

let normalsTex, masksTex;
export function bakePaper(renderer, Q) {
  const n = Q.lite ? 1024 : 2048, W = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false };
  const h = new THREE.WebGLRenderTarget(n, n, { ...W, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const target = () => { const r = new THREE.WebGLRenderTarget(n, n, { ...W, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); r.texture.anisotropy = Q.lite ? 4 : 8; return r; };
  const draw = (fs, rt, u = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, toneMapped: false, depthTest: false }), q = new FullScreenQuad(m); renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(null); m.dispose(); q.dispose(); };
  const a = target(), b = target(); draw(BAKE, h); draw(NORM, a, { tH: { value: h.texture }, uN: { value: n } }); draw(MASKS, b, { tH: { value: h.texture } }); h.dispose(); normalsTex = a.texture; masksTex = b.texture;
}

// The land unfolds like an accordion: the wave line (oa) runs from the middle to both sides, and the rows ahead of it stand packed together
const OPEN_HEAD = 'attribute float aD; uniform float uOpen;';
const OPEN_VERTEX = 'float oa=mix(-2.,12.4,uOpen),os=transformed.z+4.,od=abs(os),ot=max(od-oa,0.),oe=1.-exp(-ot/1.3); if(ot>0.) od=max(oa+1.3*oe,0.); float oz=-4.+sign(os)*od,ob=.3+2.95*(1.-smoothstep(-3.,1.,oz)); transformed=vec3(transformed.x*smoothstep(-2.,1.5,oa)*(1.-.12*oe),mix(transformed.y,ob+.4+aD*.55*clamp((oa+2.)*.5,0.,1.),oe),oz);';

// back: color of the reverse side; gold: amount of veins (0..1); folded: geometry made by Folded (corner colors, fold marks)
export function paperMaterial({ tint = 0xffffff, back = null, gold = 0, folded = true, flat = true, relief = 1, open = null, r = .9, edge = .3, fibre = 1, side = THREE.DoubleSide, scale = 1, lit = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tint, roughness: r, metalness: 0, vertexColors: folded, flatShading: flat, side, normalMap: normalsTex, normalScale: new THREE.Vector2(relief, relief) });
  const u = { tM: { value: masksTex }, uBack: { value: new THREE.Color(back ?? 0xffffff) }, uGold: { value: gold }, uEdge: { value: edge }, uFibre: { value: fibre }, uScale: { value: scale }, uLit: typeof lit === 'object' ? lit : { value: lit } }; if (open) u.uOpen = open; m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); let v = s.vertexShader, f = s.fragmentShader;
    v = swap(v, '#include <common>', `#include <common>\nvarying vec2 vQ; ${folded ? 'attribute vec3 aE; attribute float aG; varying vec3 vE; varying float vG;' : ''}\n${open ? OPEN_HEAD : ''}`);
    v = swap(v, '#include <begin_vertex>', `#include <begin_vertex>\nvQ=uv; ${folded ? 'vE=aE; vG=aG;' : ''} ${open ? OPEN_VERTEX : ''}`);
    f = swap(f, '#include <common>', `#include <common>\nvarying vec2 vQ; uniform sampler2D tM; uniform vec3 uBack; uniform float uGold,uEdge,uFibre,uScale,uLit; ${folded ? 'varying vec3 vE; varying float vG;' : ''} float goldK;`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      { ${back === null ? '' : 'if(!gl_FrontFacing) diffuseColor.rgb=uBack;'} vec3 q=texture2D(tM,vQ).rgb; diffuseColor.rgb*=1.+uFibre*(q.r-.5)*.62; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.12+.012,q.b*.8);
        ${folded ? 'float d=min(vE.x,min(vE.y,vE.z)); float e=smoothstep(.030,.004,d+(q.r-.5)*.03); diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*1.25+.10,vec3(.93)),e*uEdge); float share=vG;' : 'float share=1.;'}
        share*=uGold; float veins=texture2D(tM,vQ*uScale+.37).g; goldK=share<.01?0.:smoothstep(1.-share,1.12-share,veins); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.21)*(.75+.5*q.r),goldK); }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.30,goldK);');
    f = swap(f, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.55,goldK);');
    f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(gl_FrontFacing?uLit:max(uLit,.3));');   // light that shines through thin paper
    s.vertexShader = v; s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `paper-${folded}-${!!open}-${back !== null}`; return m;
}
export function shadowMaterial(open) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uOpen = open; s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\n' + OPEN_HEAD), '#include <begin_vertex>', '#include <begin_vertex>\n' + OPEN_VERTEX); };
  m.customProgramCacheKey = () => 'paper-shadow'; return m;
}

const C = new THREE.Color(), rgb = (c) => { C.set(c); return [C.r, C.g, C.b]; };
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const normal = (a, b, c) => unit(cross(minus(b, a), minus(c, a)));

// pieces of folded paper: flat triangles with uv in world units and the distance to the fold line
export class Folded {
  constructor(seed = 1, density = .42) { this.r = mulberry32(seed); this.z = density; this.P = []; this.N = []; this.K = []; this.U = []; this.E = []; this.G = []; this.o = [this.r() * 9, this.r() * 9]; }
  shift() { this.o = [this.r() * 9, this.r() * 9]; return this; }
  // bk: are the edges [ab, bc, ca] folds?
  tri(a, b, c, tint, { g = 0, bk = [1, 1, 1], uv } = {}) {
    const n = normal(a, b, c), t = Math.abs(n[1]) > .98 ? [1, 0, 0] : unit(cross([0, 1, 0], n)), d = cross(n, t), S = len(cross(minus(b, a), minus(c, a))), h = [S / len(minus(c, b)), S / len(minus(a, c)), S / len(minus(b, a))], q = Array.isArray(tint) ? tint : rgb(tint);
    const X = [bk[1] ? 0 : 9, bk[2] ? 0 : 9, bk[0] ? 0 : 9];
    [a, b, c].forEach((p, i) => { this.P.push(p[0], p[1], p[2]); this.N.push(...n); this.K.push(...q); this.G.push(g); this.U.push(...(uv ? uv[i] : [(p[0] * t[0] + p[1] * t[1] + p[2] * t[2]) * this.z + this.o[0], (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) * this.z + this.o[1]])); for (let k = 0; k < 3; k++) this.E.push(X[k] + (k === i ? h[i] : 0)); });
    return this;
  }
  quad(a, b, c, d, tint, o = {}) { this.tri(a, b, c, tint, { ...o, bk: [1, 1, 0] }); this.tri(a, c, d, tint, { ...o, bk: [0, 1, 1] }); return this; }
  // a thick cut board: a convex polygon (counterclockwise), q thick along its normal
  board(p, q, tint, { g = 0, rim, reverse } = {}) {
    const n = normal(p[0], p[1], p[2]), z = p.map((a) => [a[0] - n[0] * q, a[1] - n[1] * q, a[2] - n[2] * q]), m = p.length, rimTint = rim ?? new THREE.Color(tint).lerp(new THREE.Color(0xffffff), .35).getHex();
    for (let i = 1; i < m - 1; i++) { const bk = [i === 1, 1, i === m - 2]; this.tri(p[0], p[i], p[i + 1], tint, { g, bk }); this.tri(z[0], z[i + 1], z[i], reverse ?? tint, { bk: [bk[2], 1, bk[0]] }); }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; this.quad(z[i], z[j], p[j], p[i], rimTint); } return this;
  }
  geo() { const g = new THREE.BufferGeometry(), q = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); q('position', this.P, 3); q('normal', this.N, 3); q('color', this.K, 3); q('uv', this.U, 2); q('aE', this.E, 3); q('aG', this.G, 1); return g; }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
