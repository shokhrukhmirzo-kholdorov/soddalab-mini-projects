// Paper sheets (instanced), the copper plates under them and the brass studs
import * as THREE from 'three';
import { mulberry32, pattern, swap } from '../shared/utils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RATIO } from './drawing.js';

export const SHEET_H = 1.06, SHEET_W = SHEET_H * RATIO;   // height and width of a sheet
export const PLATE = .031;                      // one copper plate = one citation

export function sheetGeo(a = 8, b = 10, bendK = 1) {   // paper with slightly raised edges
  const g = new THREE.PlaneGeometry(SHEET_W, SHEET_H, a, b), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / SHEET_W * 2, y = p.getY(i) / SHEET_H * 2; p.setZ(i, bendK * (.012 * x * x * (y < 0 ? 1.6 : .5) + .016 * Math.max(0, x * -y - .35) ** 2 * 3)); }
  g.computeVertexNormals(); return g;
}
const FIBER = /* glsl */`
float hq(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float nq(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y); }`;

// aA: x = cell in the atlas, y = glow, z = brightness
export function sheetMat(atlas, columns, rows) {
  const m = new THREE.MeshStandardMaterial({ roughness: .86, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .55 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAt = { value: atlas };
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aA; varying vec3 vA; varying vec2 vU;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvA=aA; vU=uv;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', `#include <common>\nuniform sampler2D uAt; varying vec3 vA; varying vec2 vU;${FIBER}`);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', `
      { float k=floor(vA.x+.5); vec2 c=vec2(mod(k,${columns}.),floor(k/${columns}.)), u=clamp(vU,.004,.996);
        vec3 q=texture2D(uAt,vec2((c.x+u.x)/${columns}.,1.-(c.y+1.-u.y)/${rows}.)).rgb; if(!gl_FrontFacing) q=vec3(.80,.70,.54);
        q*=.93+.12*nq(vU*vec2(150.,190.)); diffuseColor.rgb=q*vA.z*vec3(.80,.77,.72);
        vec2 e=min(vU,1.-vU)*vec2(${RATIO},1.); float ch=min(e.x,e.y);
        totalEmissiveRadiance=vA.y*(q*vec3(1.,.66,.32)*.20+vec3(1.,.50,.14)*(1.7*exp(-ch*95.)+.20*exp(-ch*16.))); }`);
  };
  m.customProgramCacheKey = () => `sheet-${columns}-${rows}`;
  return m;
}
export class Sheets extends THREE.InstancedMesh {
  constructor(capacity, atlas, columns, rows, shadow = true, dense = [8, 10]) {
    super(sheetGeo(...dense), sheetMat(atlas, columns, rows), capacity);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3); this.geometry.setAttribute('aA', this.a);
    this.frustumCulled = false; this.castShadow = shadow; this.receiveShadow = shadow;
  }
  lay(i, M, cell, ray, vivid) { this.setMatrixAt(i, M); this.a.setXYZ(i, cell, ray, vivid); }
  finishAll() { this.instanceMatrix.needsUpdate = this.a.needsUpdate = true; }
}

// the large sheet: its own texture, the map layer and a glowing edge
export function largeMat(tex, map) {
  const u = { uN: { value: 0 }, uX: { value: 0 }, uXt: { value: 0 }, uMap: { value: map }, uTex: { value: tex }, uYo: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ roughness: .86, side: THREE.DoubleSide, envMapIntensity: .55 });
  pattern(m, map ? 'large-x' : 'large', `
    vec3 q=texture2D(uTex,vQ).rgb; if(!gl_FrontFacing) q=vec3(.80,.70,.54);
    float t=n3(vec3(vQ*vec2(190.,245.),1.)), t2=n3(vec3(vQ*vec2(620.,800.),4.)); q*=.90+.10*t+.07*t2; q=mix(q,vec3(.50,.41,.30)*(.88+.12*t+.08*t2),uX*.93); diffuseColor.rgb=q*uYo*mix(vec3(.80,.77,.72),vec3(1.),uX);
    slH=(t*.8+t2*.2)*.0022*(1.+uX)/(1.+900.*fwidth(vQ.y))*1.6;
    vec2 e=min(vQ,1.-vQ)*vec2(${RATIO},1.); float ch=min(e.x,e.y);
    totalEmissiveRadiance=uN*(q*vec3(1.,.70,.36)*.16+vec3(1.,.52,.16)*(2.4*exp(-ch*95.)+.28*exp(-ch*16.)));
    ${map ? `if(uX>.001){ vec4 k=texture2D(uMap,(vQ-.5)*vec2(${RATIO},1.)*1.05+vec2(.5,.62)); float o=k.g/max(k.r,.02), a=k.r*smoothstep(o-.03,o+.03,uXt*1.06);
      totalEmissiveRadiance+=uX*(vec3(1.,.40,.05)*a*1.05+vec3(1.,.42,.07)*k.b*uXt*uXt*.8);
      }` : ''}`, { uniforms: u, relief: 1, head: 'uniform float uN,uX,uXt,uYo; uniform sampler2D uMap,uTex;' });
  m.userData.u = u; return m;
}

// copper plates: column height = number of citations * PLATE
export class Columns extends THREE.InstancedMesh {
  constructor(numbers) {
    const total = numbers.reduce((a, b) => a + b, 0), mat = new THREE.MeshPhysicalMaterial({ color: 0xcf9674, metalness: 1, roughness: .36, envMapIntensity: 1.15 });
    pattern(mat, 'copperPlate', `float a=fb3(vP*vec3(7.,40.,7.)), b=n3(vP*vec3(9.,500.,160.)); diffuseColor.rgb*=mix(vec3(.60,.52,.50),vec3(1.16,1.05,1.),smoothstep(.2,.7,a)); slR=1.5-.8*a+.3*b; slH=b*.0012+a*.003;`);
    super(new RoundedBoxGeometry(SHEET_W * 1.0, PLATE * .84, SHEET_H * 1.0, 1, .009), mat, Math.max(1, total));
    this.numbers = numbers; this.head = []; let k = 0; for (const n of numbers) { this.head.push(k); k += n; }
    const r = mulberry32(77); this.jitter = Array.from({ length: total }, () => [(r() - .5) * .022, (r() - .5) * .022, (r() - .5) * .035]);
    this.frustumCulled = false; this.castShadow = this.receiveShadow = true; this.M = new THREE.Matrix4(); this.E = new THREE.Euler();
    this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s1 = new THREE.Vector3(1, 1, 1);
  }
  // column i at x,z with height H: the plates rise out of a slot in the desk
  lay(i, x, z, H) {
    const n = this.numbers[i], b = this.head[i];
    for (let k = 0; k < n; k++) {
      const [dx, dz, a] = this.jitter[b + k], y = H - (n - k - .5) * PLATE; this.q.setFromEuler(this.E.set(0, a, 0));
      this.setMatrixAt(b + k, this.M.compose(this.p.set(x + dx, H < .004 ? -4 : y, z + dz), this.q, this.s1));
    }
  }
  finishAll() { this.instanceMatrix.needsUpdate = true; }
}

export function studs(capacity, mat) {   // the brass stud at the top of a sheet
  const p = [[0, .026], [.012, .026], [.022, .021], [.027, .012], [.026, .004], [.02, 0], [.02, -.002]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(p, 18); g.rotateX(Math.PI / 2); const m = new THREE.InstancedMesh(g, mat, capacity); m.frustumCulled = false;
  m.castShadow = true; return m;
}
