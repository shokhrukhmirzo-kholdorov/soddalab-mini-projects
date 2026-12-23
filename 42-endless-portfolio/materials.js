// One shared material: every vertex carries its own color, roughness, metalness and kind of pattern. That keeps the number of shaders low
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NOISE as BASE, swap, mulberry32 } from '../shared/utils.js';

// noise is read from a small 3D map, so the shader compiles quickly
function noiseMap() {
  const n = 64,
    r = mulberry32(88),
    d = new Uint8Array(n ** 3);
  for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RedFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
export const uSh = { value: noiseMap() };
export const NOISE =
  'uniform highp sampler3D uSh;' +
  BASE.replace(
    /float n3\(vec3 p\)\{[\s\S]*?f\.z\); \}/,
    'float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return textureLod(uSh,(i+f+.5)/64.,0.).r; }',
  );

export const KIND = {
  plain: 0,
  plaster: 1,
  stairs: 2,
  white: 3,
  ceramic: 4,
  slab: 5,
  wood: 6,
  leaf: 7,
  bronze: 8,
  cliff: 9,
  pane: 10,
  brick: 11,
  ground: 12,
};
export const uPhase = { value: 0 }; // share of the loop, 0..1

const CODE = /* glsl */ `
  float tr=floor(vX.z+.01); vec3 p=vP;
  if(tr<.5){ diffuseColor.rgb*=.93+.14*n3(p*30.); }
  else if(tr<3.5){
    float a=fb3(p*vec3(1.3,1.1,1.3)), b=fb3(p*5.2+3.), c=n3(p*34.), d=n3(p*92.);
    float trowel=fb3(vec3(p.x*2.2+b*1.6,p.y*6.+a*2.,p.z*2.2));
    diffuseColor.rgb*=.80+.26*a+.16*trowel;
    if(tr<1.5) diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,1.16,1.10),smoothstep(.45,.75,b)*.7);
    slH=trowel*.016+b*.010+c*.0022+d*.0010; slR=.92+.16*c;
    if(tr<2.5){
      // water line: a wet band, a trace of lime and light thrown back by the water
      float s=p.y+.05*(b-.5); float wet=1.-smoothstep(.05,.20,s), oh=smoothstep(.10,.17,s)*(1.-smoothstep(.17,.30,s));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.60,.62),wet*.75);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.78,.70),oh*.20*b*2.); slR*=1.-.45*wet;
      vec2 q=p.xz*1.1+vec2(p.y*.55,p.y*.4); float k=0.;
      for(int i=0;i<3;i++){ float f=float(i); q+=.34*vec2(sin(q.y*2.1+uF*6.28318*(5.+f*2.)+f),cos(q.x*2.3-uF*6.28318*(4.+f*3.)+f*2.));
        k+=1./(.35+4.*abs(sin(q.x*1.7+q.y*1.3))); }
      ray=diffuseColor.rgb*vec3(.62,.86,.84)*pow(k*.34,3.)*.045*smoothstep(1.9,.05,p.y)*uJ;
      if(tr>1.5){ float carving=smoothstep(.55,.95,fb3(p*vec3(9.,2.,9.)))*.18; diffuseColor.rgb*=1.-carving; }
    }
  }
  else if(tr<4.5){ float a=fb3(p*3.1+vI*9.), b=n3(p*24.), c=n3(p*70.); diffuseColor.rgb*=.66+.52*a+.16*b;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.42,.32),smoothstep(.60,.80,fb3(p*7.+4.))*.35);
    slH=b*.003+c*.0012; }
  else if(tr<5.5){
    vec2 q=p.xz*1.15+.22*vec2(n3(p*2.),n3(p*2.+7.)); vec2 i=floor(q), f=fract(q); float a=9., b=9.; vec2 id=vec2(0.);
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=vec2(h12(i+g),h12(i+g+19.7))*.78+.11;
      float d=length(g+o-f); if(d<a){ b=a; a=d; id=i+g; } else if(d<b) b=d; }
    float ch=smoothstep(.02,.085,b-a), t=h12(id+3.); diffuseColor.rgb*=(.74+.40*t)*(.84+.30*fb3(p*4.));
      diffuseColor.rgb=mix(vec3(.24,.19,.14),diffuseColor.rgb,ch);
    slH=ch*.022+fb3(p*9.)*.012; slR=.9+.2*t; }
  else if(tr<6.5){ vec3 q=abs(vNo.y)>.7?p.yxz:p; float a=n3(q*vec3(46.,2.2,46.)), b=fb3(q*vec3(9.,.7,9.));
    diffuseColor.rgb*=.56+.42*a+.40*b; slH=a*.0035; slR=1.15-.3*b; }
  else if(tr<7.5){ diffuseColor.rgb*=.80+.42*vI; float o=1.-smoothstep(.0,.10,abs(vNo.x)*0.+abs(vU2.x));
    diffuseColor.rgb*=1.-.20*o; if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.25)*1.18;
    ray=diffuseColor.rgb*vX.w; }
  else if(tr<8.5){ float a=n3(vec3(p.x*5.,p.y*420.,p.z*420.)), b=fb3(p*4.);
    diffuseColor.rgb*=.92+.07*a+.08*b; slR=.90+.16*a+.24*b; slH=a*.00010; }
  else if(tr<9.5){ float a=fb3(p*.32), b=fb3(p*vec3(1.1,.5,1.1)+5.); float o=smoothstep(.42,.62,a+.25*(vNo.y-.6));
    diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.6*b),vec3(.16,.21,.09)*(.7+.6*b),o*vX.w);
    slH=b*.12; }
  else if(tr<10.5){ diffuseColor.rgb*=.8+.3*n3(p*3.); ray=vec3(1.,.72,.40)*vX.w; }
  else if(tr<11.5){ float u=abs(vNo.x)>.7?p.z:p.x; vec2 g=vec2(u*4.4,p.y*13.);
    g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float ch=max(smoothstep(.455,.485,f.x),smoothstep(.40,.46,f.y));
    float t=h12(floor(g)); diffuseColor.rgb*=.74+.42*t; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.55,.46),ch*.8);
    slH=-ch*.006+n3(p*40.)*.002; }
  else { float a=fb3(p*.7), b=n3(p*vec3(26.,8.,26.)); diffuseColor.rgb*=.72+.40*a+.22*b;
    slH=vX.w*(sin(p.x*7.+p.z*3.+a*9.)*.010)+b*.004; }
`;

export function uber({ direction = THREE.FrontSide, sheen = 1, wind = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1, side: direction });
  const u = (m.userData.u = { uSh, uF: uPhase, uJ: { value: sheen }, uCandle: { value: wind } });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    let v = sh.vertexShader;
    v = swap(
      v,
      '#include <common>',
      `#include <common>\nattribute vec4 aX; varying vec4 vX; varying vec3 vP,vNo;
        varying vec2 vU2; varying float vI; uniform float uF,uCandle;`,
    );
    v = swap(
      v,
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vX=aX; vP=position; vNo=normal; vI=.5; vU2=position.xy;
      #ifdef USE_INSTANCING
        vec3 iJ=instanceMatrix[3].xyz; vI=fract(dot(iJ,vec3(7.31,13.13,5.17))+31.);
        if(aX.z>6.9&&aX.z<7.6){ float t=6.28318*uF; transformed.z+=uCandle*position.y*(sin(t*14.+iJ.x*1.7+iJ.y)+.6*sin(t*23.+vI*6.));
          transformed.x+=uCandle*.6*position.y*sin(t*17.+iJ.y*2.1+vI*4.); }
      #endif`,
    );
    sh.vertexShader = v;
    let f = sh.fragmentShader;
    f = swap(
      f,
      '#include <common>',
      `#include <common>\nvarying vec4 vX; varying vec3 vP,vNo; varying vec2 vU2; varying float vI; uniform float uF,uJ;\n${NOISE}
      vec3 bumpNormal(vec3 N, vec3 q, float h){ vec3 dx=dFdx(q), dy=dFdy(q), r1=cross(dy,N), r2=cross(N,dx);
        float d=dot(dx,r1); return normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));
        }`,
    );
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0., slR=1.; vec3 ray=vec3(0.);\n{ ${CODE} }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vX.x*slR,.05,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=vX.y;');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpNormal(normal,-vViewPosition,slH);');
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=ray;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'uber42';
  return m;
}

// geometry builder: the pieces go into one buffer, each with its own material in an attribute
const C = new THREE.Color(),
  V = new THREE.Vector3(),
  N = new THREE.Matrix3();
export class Assemble {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.x = [];
    this.i = [];
  }
  add(g, { color = 0xffffff, r = 0.8, m = 0, kind = 0, q = 0 } = {}, M = null) {
    const P = g.attributes.position,
      O = g.attributes.normal,
      b = this.p.length / 3;
    C.set(color);
    if (M) N.getNormalMatrix(M);
    for (let k = 0; k < P.count; k++) {
      V.fromBufferAttribute(P, k);
      if (M) V.applyMatrix4(M);
      this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(O, k);
      if (M) V.applyMatrix3(N).normalize();
      this.n.push(V.x, V.y, V.z);
      this.c.push(C.r, C.g, C.b);
      this.x.push(r, m, kind, q);
    }
    const reversed = M && M.determinant() < 0,
      I = g.index ? g.index.array : null,
      n = I ? I.length : P.count;
    for (let k = 0; k < n; k += 3) {
      const a = I ? I[k] : k,
        c = I ? I[k + 1] : k + 1,
        d = I ? I[k + 2] : k + 2;
      if (reversed) this.i.push(b + a, b + d, b + c);
      else this.i.push(b + a, b + c, b + d);
    }
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('color', F(this.c, 3));
    g.setAttribute('aX', F(this.x, 4));
    g.setIndex(this.i);
    return g;
  }
  mesh(mat, shadow = true) {
    const o = new THREE.Mesh(this.geo(), mat);
    o.castShadow = o.receiveShadow = shadow;
    return o;
  }
}

// ---------- shapes ----------
const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  S = new THREE.Vector3(),
  J = new THREE.Vector3();
export function T(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  if (typeof s === 'number') S.setScalar(s);
  else S.set(...s);
  return new THREE.Matrix4().compose(J.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S);
}
export const box = (w, h, d, r = 0.02, q = 2) => new RoundedBoxGeometry(w, h, d, q, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const rotary = (q, seg = 32) =>
  new THREE.LatheGeometry(
    q.map((a) => new THREE.Vector2(...a)),
    seg,
  );
export const cylinder = (r, h, seg = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, seg);

// wall: the front at z=0, the thickness goes back; arches: [center x, width, base y, shoulder y]
export function wall(x0, x1, y0, y1, thick, arches = [], { chamfer = 0.025, seg = 22, correct = [] } = {}) {
  const s = new THREE.Shape(),
    f = chamfer;
  // arches open at the bottom are part of the outline, the upper ones are holes
  s.moveTo(x0 + f, y0);
  const opened = arches.filter((a) => a[2] <= y0 + 1e-3).sort((a, b) => a[0] - b[0]);
  for (const [cx, w, , yb] of opened) {
    s.lineTo(cx - w / 2 - f, y0);
    s.lineTo(cx - w / 2 - f, yb);
    s.absarc(cx, yb, w / 2 + f, Math.PI, 0, true);
    s.lineTo(cx + w / 2 + f, y0);
  }
  s.lineTo(x1 - f, y0);
  s.lineTo(x1 - f, y1 - f);
  s.lineTo(x0 + f, y1 - f);
  s.closePath();
  for (const [cx, w, ya, yb] of arches.filter((a) => a[2] > y0 + 1e-3)) {
    const h = new THREE.Path(),
      e = w / 2 + f;
    h.moveTo(cx - e, ya - f);
    h.lineTo(cx + e, ya - f);
    h.lineTo(cx + e, yb);
    h.absarc(cx, yb, e, 0, Math.PI, false);
    h.closePath();
    s.holes.push(h);
  }
  for (const [a, b, c, d] of correct) {
    const h = new THREE.Path();
    h.moveTo(a - f, c - f);
    h.lineTo(b + f, c - f);
    h.lineTo(b + f, d + f);
    h.lineTo(a - f, d + f);
    h.closePath();
    s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: thick - 2 * f,
    bevelEnabled: true,
    bevelThickness: f,
    bevelSize: f,
    bevelSegments: 2,
    curveSegments: seg,
  });
  g.translate(0, 0, -thick + f);
  return g;
}
