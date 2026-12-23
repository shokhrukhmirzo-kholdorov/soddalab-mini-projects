// Island materials: season, lamps and haze are driven from one place
import * as THREE from 'three';
import { NOISE, swap, mulberry32 } from '../shared/utils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// uniforms shared by all islands
export const G = { uF: { value: 0 }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, .85, .6) }, uTR: { value: new THREE.Color(.16, .47, .5) } };
// the state of each island: season weights, lamps, haze
export const islandUniforms = () => ({ uSeason: { value: new THREE.Vector4(0, 0, 0, 0) }, uCh: { value: .35 }, uHaze: { value: 0 }, uWater: { value: 4.4 } });
const NO_ISLAND = islandUniforms();
const HEAD = 'varying vec3 vP; varying vec3 vW; varying vec3 vWN; varying vec2 vQ; varying vec4 vS;\nuniform float uF,uCh,uHaze,uWater; uniform vec4 uSeason; uniform vec3 uSunD,uSunC,uTR;';

// c: {f, v, fb, seed (aS vec4), nor (aN vec3 volume normal), bumpScale}. Inside f: diffuseColor, slH, slR, slE, F, WN
export function om(mat, name, c = {}, U = NO_ISLAND) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, G, U, c.uniforms);
    let vs = swap(shader.vertexShader, '#include <common>', `#include <common>\n${HEAD}\n${c.seed ? 'attribute vec4 aS;' : ''}\n${c.nor ? 'attribute vec3 aN;' : ''}\n${c.v ? NOISE : ''}`);
    vs = swap(vs, '#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      #ifdef USE_INSTANCING
       vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
      #else
       vWN=normalize(mat3(modelMatrix)*objectNormal);
      #endif
      ${c.nor ? 'transformedNormal=normalize(mix(normalize(transformedNormal),normalize(normalMatrix*aN),.72)); vWN=normalize(mat3(modelMatrix)*aN);' : ''}`);
    vs = swap(vs, '#include <begin_vertex>', `#include <begin_vertex>\nvP=position; vQ=uv; vS=${c.seed ? 'aS' : 'vec4(0.)'}; vec3 sway=vec3(0.);
      #ifdef USE_INSTANCING
       vP=(instanceMatrix*vec4(position,1.)).xyz;
      #endif
      { ${c.v || ''} }`);
    vs = swap(vs, '#include <project_vertex>', `vec4 yP=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       yP=instanceMatrix*yP;
      #endif
      yP.xyz+=sway; vW=(modelMatrix*yP).xyz; vec4 mvPosition=modelViewMatrix*yP; gl_Position=projectionMatrix*mvPosition;`);
    shader.vertexShader = vs;
    let f = swap(shader.fragmentShader, '#include <common>', `#include <common>\n${HEAD}\n${NOISE}\n${c.fb || ''}
      vec3 bumpNormal(vec3 N,vec3 vp,float h){ vec3 dx=dFdx(vp),dy=dFdy(vp),r1=cross(dy,N),r2=cross(N,dx); float d=dot(dx,r1),ad=abs(d); if(!(ad>1e-12)) return N;
        vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); float l=length(g); if(l>.9*ad) g*=.9*ad/max(l,1e-9); return normalize(ad*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slH=0.,slR=1.; vec3 slE=vec3(0.); vec4 F=uSeason; vec3 WN=normalize(vWN);\n{ ${c.f || ''} }`);
    f = swap(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*slR,.04,1.);');
    f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${c.nor ? 'normal=normalize(vNormal);' : ''}\nnormal=bumpNormal(normal,-vViewPosition,slH*${(c.bumpScale ?? 1).toFixed(4)});\n${c.n || ''}`);
    f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=slE;');
    f = swap(f, '#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,uTR,uHaze);\n#include <opaque_fragment>');
    shader.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'island24-' + name;
  return mat;
}
export const std = (o) => new THREE.MeshStandardMaterial(o);
// one gold for all rims
let goldMat = null;
export const gold = () => goldMat ||= om(std({ color: 0xffc766, metalness: 1, roughness: .22, envMapIntensity: 1.5 }), 'golden', { f: 'float n=fb3(vP*5.); diffuseColor.rgb=mix(vec3(.78,.46,.13),vec3(1.,.74,.32),n); slR=.8+.5*n;' });

// brings the shapes to one format of uv and normal and merges them
export function mergeParts(L) {
  return mergeGeometries(L.map((g) => { g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; }));
}
export function paint(g, c, k = 1) { const n = g.attributes.position.count, a = new Float32Array(n * 3), r = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([r.r * k, r.g * k, r.b * k], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

// a tube along points with a varying thickness (trunk, branch)
export function tube(P, R, sides = 7, bark = .1, seed = 1) {
  const pos = [], uv = [], ix = [], N = P.length, t = new THREE.Vector3(), u = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3(), f1 = mulberry32(seed)() * 6;
  for (let i = 0; i < N; i++) {
    t.subVectors(P[Math.min(N - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); if (Math.abs(t.dot(u)) > .95) u.set(t.y, t.z, t.x);
    u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u);
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2, k = R[i] * (1 + bark * Math.sin(a * 3 + f1 + i * .35)), c = Math.cos(a) * k, s = Math.sin(a) * k;
      pos.push(P[i].x + u.x * c + v.x * s, P[i].y + u.y * c + v.y * s, P[i].z + u.z * c + v.z * s); uv.push(j / sides, i / N);
      if (i && j) { const q = i * (sides + 1) + j; ix.push(q - sides - 2, q - 1, q - sides - 1, q - 1, q, q - sides - 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
