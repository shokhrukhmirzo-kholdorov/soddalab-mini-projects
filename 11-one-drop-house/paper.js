// Drafting paper: a curled edge, sheets that fold up into the sky, pieces that fly to the walls and the roof
import * as THREE from 'three';
import { swap, ease, lerp } from '../shared/utils.js';
import { U, HEAD } from './glsl.js';

export const PAPER_EDGE = { x0: -32, x1: 32, z0: -30, z1: 24 };
const C = PAPER_EDGE;

export function paperMat(primary) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, side: THREE.DoubleSide, sheen: .25, sheenRoughness: .8, sheenColor: 0xffe2b8 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec2 aF; varying vec2 vF; varying vec3 vNw,vW0;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvF=aF; vNw=normalize(mat3(modelMatrix)*normal); vW0=(modelMatrix*vec4(position,1.)).xyz;');
    let f = sh.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying vec2 vF; varying vec3 vNw,vW0;\n${HEAD}
      vec3 bumpNormal(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }
      float sH,sN; vec3 sK;`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      { sN=0.; vec3 k=paper(vF,sH); ${primary ? `
        vec2 c=min(vF-vec2(${C.x0}.,${C.z0}.),vec2(${C.x1}.,${C.z1}.)-vF); float e=min(c.x,c.y), a=fb3(vec3(vF*1.3,4.))*.5+n3(vec3(vF*6.,2.))*.12; if(e<a) discard; k*=1.+.18*smoothstep(.5,.0,e-a);
        k=stain(k,vF,sN);` : ''}
        k*=lattice(vW0); diffuseColor.rgb=k; sK=k; }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.94,.16,sN);');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpNormal(normal,-vViewPosition,sH*(1.-sN*.7)+sN*.05);');
    f = swap(f, '#include <emissivemap_fragment>', `vec3 Nw=normalize(vNw); float ot=dot(Nw,uSun)*(gl_FrontFacing?1.:-1.); totalEmissiveRadiance+=sK*vec3(1.,.86,.64)*.62*max(0.,-ot);`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'paper11' + primary;
  return m;
}

// ---------- main sheet ----------
export function buildSheet(Q) {
  const nx = Q.low ? 90 : 130, nz = Q.low ? 50 : 70, g = new THREE.PlaneGeometry(C.x1 - C.x0, C.z1 - C.z0, nx, nz).rotateX(-Math.PI / 2).translate((C.x0 + C.x1) / 2, 0, (C.z0 + C.z1) / 2);
  const P = g.attributes.position, N = g.attributes.normal, F = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) { F[i * 2] = P.getX(i); F[i * 2 + 1] = P.getZ(i); }
  g.setAttribute('aF', new THREE.BufferAttribute(F, 2));
  const m = new THREE.Mesh(g, paperMat(true)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  // curl: the axis is slanted, the radius shrinks inward. k = 1 fully curled, 0 flat
  const nX = .955, nZ = -.296; let old = -1;
  m.twisted = (k, breath = 0) => {
    const kk = k + breath * .012; if (Math.abs(kk - old) < 4e-4) return; old = kk;
    const head = lerp(38, 17.2, kk);
    for (let i = 0; i < P.count; i++) {
      const x = F[i * 2], z = F[i * 2 + 1], s = x * nX + z * nZ - head, waviness = .10 * Math.sin(x * .16 + 1) * Math.sin(z * .19) * ease(13, 19, Math.hypot(x, z)) + .1 * ease(17, 19, Math.hypot(x, z)) - .04;
      if (s <= 0) { P.setXYZ(i, x, waviness, z); N.setXYZ(i, 0, 1, 0); continue; }
      const R0 = 5.9, a = Math.min(4.6, s / R0 * (1 + s * .006)), R = R0 * (1 - .055 * a), d = R * Math.sin(a) - s, y = R0 - R * Math.cos(a) - (R0 - R) * Math.exp(-a);
      P.setXYZ(i, x + nX * d, Math.max(0, y) + waviness, z + nZ * d); N.setXYZ(i, -Math.sin(a) * nX, Math.cos(a), -Math.sin(a) * nZ);
    }
    P.needsUpdate = N.needsUpdate = true;
  };
  return m;
}

// ---------- sheets that fold up into the sky: [hinge a, b, corners, angle, start] ----------
// Huge triangular sheets on both sides of the house and one more behind each: their tips point to the sky
const SHEET = [
  [[-22, 2], [-13.8, -11], [[-31.4, -8.5]], 79, 0], [[-24, 11], [-15.8, 3.6], [[-29.6, 1]], 74, .2], [[-21, -14.6], [-11.5, -15.6], [[-19, -29.4]], 80, .3],
  [[14.2, -11.4], [26, -3.6], [[31.4, -15]], 79, .08], [[15.9, 4], [24.4, 10], [[29.6, .6]], 74, .26], [[8, -15.6], [16, -14.4], [[15, -29.4]], 80, .36]];
const largeAngle = (i) => SHEET[i][3] * Math.PI / 180;

export function buildCurlSheets() {
  const mat = paperMat(false), G = new THREE.Group(), L = [];
  SHEET.forEach(([a, b, detail, , lag], i) => {
    const sh = new THREE.Shape([a, b, ...detail].map((p) => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -.19, 0);
    const P = g.attributes.position, F = new Float32Array(P.count * 2); for (let j = 0; j < P.count; j++) { F[j * 2] = P.getX(j); F[j * 2 + 1] = P.getZ(j); }
    g.setAttribute('aF', new THREE.BufferAttribute(F, 2)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; G.add(m);
    const o = new THREE.Vector3(a[0], 0, a[1]), d = new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize();
    // the sign that turns it upward: on which side of the hinge the center of the sheet lies
    const c = new THREE.Vector3(detail[0][0], 0, detail[0][1]).sub(o), action = d.clone().cross(c).y > 0 ? 1 : -1;
    L.push({ m, o, d, action, lag, i, az: Math.atan2((a[0] + b[0]) / 2 , (a[1] + b[1]) / 2) });
  });
  const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), layer = new THREE.Vector3();
  // k: 0 lying, 1 fully folded up; the last argument is the azimuth of the camera. A sheet caught between the camera and the house lies down to clear the view
  return { group: G, update(k, breath, turnAngle) {
    for (const x of L) {
      const u = ease(x.lag, x.lag + .62, k); x.m.visible = u > .001; if (!x.m.visible) continue;
      const f = Math.abs(((x.az - turnAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI), a = largeAngle(x.i) * u * lerp(.05, 1, ease(.42, .92, f)) * (1 + .012 * Math.sin(breath + x.i * 1.7)) * x.action;
      x.m.matrix.makeTranslation(x.o).multiply(M1.makeRotationAxis(x.d, a))
        .multiply(M2.makeScale(1, 1, 1).scale(layer.setScalar(lerp(1, 1.36, u)))).multiply(M2.makeTranslation(-x.o.x, .02, -x.o.z)); x.m.matrixWorldNeedsUpdate = true;
    }
  } };
}

// ---------- pieces that become walls and roof: [width, height, place on the paper, place and tilt in the air, target, direction, landing, size in the air] ----------
// The three roof sheets hang in the sky one over another as one huge canopy, the walls wait upright next to their places
const e = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const CANOPY = [-.36, .06, .13];
const PIECE = [
  [7.9, 7.1, [7, -17], [3.4, 15.4, -2.2], CANOPY, [7.05, 8.07, -1.52], [0, 0, 0], .62, 2.05],
  [6.85, 8.6, [-1.5, -17.5], [-4.6, 13.1, -3.6], CANOPY, [-.92, 7.74, -1.4], [0, 0, 0], .46, 1.6],
  [5.5, 7.2, [-9.5, -17], [-10.2, 11.2, -4.6], CANOPY, [-6.87, 4.27, -.05], [0, 0, 0], .32, 1.5],
  [6.6, 3, [-12, 12], [-12.2, 2.6, -.1], [0, 0, 0], [-9.42, 2.25, -.1], [0, Math.PI / 2, 0, 1], .12, 1],
  [5, 6.3, [-4.5, -9.8], [-6.2, 5, -7.4], [0, 0, 0], [-4.13, 3.95, -3.05], [0, Math.PI / 2, 0, 1], .22, 1],
  [7.9, 2.8, [7, -9.8], [7.4, 6.6, -8.6], [0, 0, 0], [7.05, 6.12, -4.97], [0, Math.PI, 0, 1], .5, 1],
];
export function buildPiece() {
  const mat = paperMat(false), G = new THREE.Group(), L = [];
  for (const [w, d, ground, sky, slanted, target, side, land, layer] of PIECE) {
    const g = new THREE.BoxGeometry(w, .05, d), P = g.attributes.position, F = new Float32Array(P.count * 2);
    for (let j = 0; j < P.count; j++) { F[j * 2] = P.getX(j) + ground[0]; F[j * 2 + 1] = P.getZ(j) + ground[1]; }
    g.setAttribute('aF', new THREE.BufferAttribute(F, 2)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m);
    // for a wall: the z axis of the sheet stands upright, its normal points outward
    const q2 = side[3] ? e(0, side[1] === Math.PI ? 0 : -Math.PI / 2, 0).multiply(e(-Math.PI / 2, 0, 0)) : e(...side);
    L.push({ m, a: new THREE.Vector3(ground[0], .01, ground[1]), b: new THREE.Vector3(...sky), c: new THREE.Vector3(...target), qa: e(0, 0, 0), qb: side[3] ? q2.clone().multiply(e(.05, 0, .06)) : e(...slanted), qc: q2, land, layer });
  }
  const v1 = new THREE.Vector3(), n = new THREE.Vector3();
  // rise k1 0..1, landing k2 0..1
  return { group: G, update(k1, k2, breath, upright) {
    L.forEach((x, i) => {
      const u = ease(i * .06, .7 + i * .06, k1), w = ease(x.land, x.land + .36, k2); x.m.visible = u > .001 && k2 < .999; if (!x.m.visible) return;
      x.m.scale.setScalar(lerp(1, x.layer, ease(.1, .9, u) * (1 - ease(0, .8, w)))); const score = x.layer > 1 ? upright * 2.6 : 0;
      if (w <= 0) {
        x.m.position.lerpVectors(x.a, x.b, u); x.m.position.y += Math.sin(u * Math.PI) * 1.5 + score * u + u * .25 * Math.sin(breath + i * 2.1); x.m.quaternion.slerpQuaternions(x.qa, x.qb, ease(.05, 1, u));
      } else {
        v1.copy(x.b); v1.y += score + .25 * Math.sin(breath + i * 2.1);
        n.set(0, 1, 0).applyQuaternion(x.qc).multiplyScalar(3.2 * (1 - w) * ease(0, .35, w)); x.m.position.lerpVectors(v1, x.c, w).add(n); x.m.quaternion.slerpQuaternions(x.qb, x.qc, ease(0, .75, w));
      }
    });
  } };
}
