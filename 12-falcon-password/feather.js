// One mechanical feather: a leaf-shaped plate that bends, with an engraved pattern and a bright rim. All of them are one InstancedMesh.
import * as THREE from 'three';
import { swap, ease, NOISE } from '../shared/utils.js';

// aShape: x bend (radians), y tip (0 leaf, 1 blade), z light, w phase of the pattern
const BEND = `
attribute vec4 aShape;
void buildFeather(in vec3 p, in vec4 a, out vec3 P, out vec3 N){
  float y=p.y, X=p.x, leaf=pow(max(sin(3.14159*pow(y,.70)),0.),.82), ridge=pow(clamp(y/.16,0.,1.),.55)*pow(max(1.-pow(y,4.2),0.),.62);
  float w=max(mix(leaf,ridge,a.y),.0), ratio=length(instanceMatrix[0].xyz)/length(instanceMatrix[1].xyz);
  P=vec3(X*w,y,p.z-.24*ratio*X*X*w-.5*a.x*y*y);
  N=vec3(X*.48*ratio,a.x*y,1.);
}`;

export function featherGeo(nx, ny) {
  const P = [],
    N = [],
    U = [],
    I = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx) * 2 - 1,
        y = j / ny;
      P.push(x, y, 0);
      N.push(0, 0, 1);
      U.push(x * 0.5 + 0.5, y);
      if (i < nx && j < ny) {
        const a = j * (nx + 1) + i,
          b = a + nx + 1;
        I.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// ---------- engraved pattern: normal (RG), polish (B) and rim (A) from a height map; 4 kinds ----------
const you = (d, w) => 1 - ease(w * 0.45, w, Math.abs(d)); // wire line
function height(X, y, kind) {
  const a = Math.abs(X),
    hem = ease(0.8, 0.845, a) * (1 - 0.55 * you(a - 0.915, 0.03)),
    white = you(a, 0.075 * (1 - 0.6 * y) + 0.012);
  let s = 0;
  const inside = 1 - ease(0.74, 0.8, a),
    fr = (v) => v - Math.floor(v) - 0.5;
  if (kind === 0)
    s = you(fr(y * 9 - a * 2.6 - a * a * 1.2), 0.16); // veins
  else if (kind === 1) {
    const c = Math.hypot(a * 0.95, (y - 0.16) * 1.25);
    s = Math.max(you(fr(c * 6.2), 0.15) * ease(0.14, 0.2, a), you(fr(y * 5 - a * 1.6), 0.13) * (1 - ease(0.18, 0.3, a)));
  } // nested arcs
  else if (kind === 2) {
    // curls
    const k = 4.2,
      v = y * k - a * 0.5,
      i = Math.floor(v),
      fx = a - 0.44,
      fy = ((v - i - 0.5) / k) * 3.1,
      r = Math.hypot(fx, fy),
      b = Math.atan2(fy, fx) + i;
    s = r < 0.36 ? you(fr(r * 6.4 - b / (2 * Math.PI)), 0.17) : you(fr(y * k - a * 0.5), 0.055);
  } else {
    const v = y * 6 - a * 2.4;
    s = Math.max(you(fr(v), 0.1), you(fr(v * 3 + 0.5), 0.2) * (ease(0.42, 0.5, a) - ease(0.62, 0.7, a)), you(fr(v) - 0.28, 0.07) * (1 - ease(0.4, 0.55, a)));
  } // sparse veins and small teeth
  s *= inside * ease(0.02, 0.07, y) * (1 - ease(0.86, 0.93, y) * 0.6);
  return [Math.max(hem, white, s * 0.8), Math.max(hem, white * 0.9)];
}
export function patternTex(W = 128, H = 384) {
  const D = new Uint8Array(W * H * 4 * 4),
    B = new Float32Array(W * H);
  for (let t = 0, k = 0; t < 4; t++) {
    const A = [];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const q = height(((i + 0.5) / W) * 2 - 1, (j + 0.5) / H, t);
        B[j * W + i] = q[0];
        A.push(q[1]);
      }
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const o = j * W + i,
          dx = B[j * W + Math.min(W - 1, i + 1)] - B[j * W + Math.max(0, i - 1)],
          dy = B[Math.min(H - 1, j + 1) * W + i] - B[Math.max(0, j - 1) * W + i];
        D[k++] = 127.5 - 118 * Math.max(-1, Math.min(1, dx * 0.9));
        D[k++] = 127.5 - 118 * Math.max(-1, Math.min(1, dy * 0.9));
        D[k++] = B[o] * 255;
        D[k++] = A[o] * 255;
      }
  }
  const x = new THREE.DataArrayTexture(D, W, H, 4);
  x.format = THREE.RGBAFormat;
  x.generateMipmaps = true;
  x.minFilter = THREE.LinearMipmapLinearFilter;
  x.magFilter = THREE.LinearFilter;
  x.anisotropy = 8;
  x.needsUpdate = true;
  return x;
}

export function featherMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.34, side: THREE.DoubleSide, fog: false }),
    u = { uPattern: { value: patternTex() } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    let v = sh.vertexShader,
      f = sh.fragmentShader;
    v = swap(v, '#include <common>', '#include <common>\nvarying vec4 vSh; varying vec2 vQ; varying vec3 vTx,vTy;' + BEND);
    v = swap(
      v,
      '#include <beginnormal_vertex>',
      'vec3 featherP,featherN; buildFeather(position,aShape,featherP,featherN); vSh=aShape; vQ=uv; vec3 objectNormal=featherN; mat3 nMat=normalMatrix*mat3(instanceMatrix); vTx=normalize(nMat[0]); vTy=normalize(nMat[1]);',
    );
    v = swap(v, '#include <begin_vertex>', 'vec3 transformed=featherP;');
    sh.vertexShader = v;
    f = swap(
      f,
      '#include <common>',
      `#include <common>\nvarying vec4 vSh; varying vec2 vQ; varying vec3 vTx,vTy; uniform highp sampler2DArray uPattern; vec4 pn; ${NOISE}`,
    );
    f = swap(
      f,
      '#include <color_fragment>',
      `#include <color_fragment>
      pn=texture(uPattern,vec3(vQ,floor(vSh.w*3.999))); float old=fb3(vec3((vQ.x-.5)*4.,vQ.y*6.,vSh.w*40.));
      vec3 weave=mix(vec3(.066,.040,.020),vec3(.29,.190,.098),smoothstep(.25,.72,old)), open=vec3(1.,.735,.42);
      diffuseColor.rgb*=mix(weave,open,pn.z*(.62+.38*pn.w));`,
    );
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.40+.16*old,.25,pn.z);');
    f = swap(
      f,
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n{ vec2 q=(pn.xy*2.-1.)*faceDirection; normal=normalize(normal+vTx*q.x*1.1+vTy*q.y*.8); }',
    );
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.46,.11)*vSh.z*(.14+.9*pn.z+.7*pn.w);');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'feather12';
  return m;
}
export function featherShadow() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = swap(
      swap(sh.vertexShader, '#include <common>', '#include <common>\n' + BEND),
      '#include <begin_vertex>',
      'vec3 featherP,featherN; buildFeather(position,aShape,featherP,featherN); vec3 transformed=featherP;',
    );
  };
  m.customProgramCacheKey = () => 'featherShadow12';
  return m;
}

export function featherSet(n, Q) {
  const g = featherGeo(Q.low ? 4 : 6, Q.low ? 8 : 12),
    sh = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  sh.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aShape', sh);
  const m = new THREE.InstancedMesh(g, featherMat(), n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.customDepthMaterial = featherShadow();
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  m.shapeAttr = sh;
  return m;
}
