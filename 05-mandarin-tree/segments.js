// Mandarin segments: in the fruit, in flight, on the tree and on the table
import * as THREE from 'three';
import { swap, pattern, ease, lerp, mulberry32 } from './utils.js';
import { treePoint, TAIL } from './peel.js';

const COUNT = 10, ADD = 2, WIDTH = Math.PI / COUNT, R = .955;
function geo() {
  const N = 40, K = 26, p = [], uv = [], ix = [], e = [], ax = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j < K; j++) { const u = i / N, th = Math.PI * u, X = R * Math.pow(Math.sin(th), .82), q = j / K, side = q < .5 ? 1 : -1, xi = 1 - Math.abs(2 * q - 1);
    const xr = 1 - Math.pow(1 - xi, 1.9), w = Math.min(1, Math.pow((1 - xr) * 5.5, .5)), z = side * X * xr * Math.tan(WIDTH) * .97 * w * Math.min(1, .25 + 1 * Math.sin(th));
    p.push(X * xr - .5, .88 * R * Math.cos(th), z); uv.push(xr, u);
    // a single segment: a crescent from the side, a wedge in section (thin at the inner edge)
    const f = 1.53 * (1 - 2 * u), co = Math.cos(f), si = Math.sin(f), x2 = 1 - Math.pow(1 - xi, 1.35), bq = 1 + .022 * Math.sin(u * 23) * x2;
    const pr = (.05 + .95 * Math.pow(x2, .85)) * (x2 > .7 ? Math.sqrt(Math.max(0, 1 - ((x2 - .7) / .3) ** 2)) : 1) * Math.min(1, x2 * 14);
    e.push(-.52 + lerp(.40 * Math.pow(co, 1.5), .95 * Math.pow(co, .72), x2) * bq, si * lerp(.80, .92, x2) * bq, side * .44 * Math.pow(co, .5) * pr); ax.push(x2); }
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K, c = a + K, d = b + K; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const e3 = new THREE.Float32BufferAttribute(e, 3), h = g.clone(); h.setAttribute('position', e3); h.computeVertexNormals(); g.setAttribute('aE', e3); g.setAttribute('aX', new THREE.Float32BufferAttribute(ax, 1)); g.setAttribute('aEN', h.attributes.normal); g.computeVertexNormals(); return g;
}
const EG = { value: 0 };
function mat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .42, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .45, specularIntensity: .6 });
  pattern(m, 'mandarin-segments', `
    float f=max(fb3(vP*vec3(6.,2.2,6.)),0.), x=vQ.x, u=vQ.y, eg=n3(vP*6.)-.5;
    // in the fruit: white threads and seams; on its own: juice sacs that spread from the center, and a thin skin
    vec3 pw=vP+.05*vec3(n3(vP*9.),n3(vP*9.+4.),n3(vP*9.+8.)); float t=1.-smoothstep(.0,.055,abs(n3(vec3(pw.z*8.+3.,pw.y*2.2,pw.x*2.+uId))-.5)), t2=1.-smoothstep(.0,.07,abs(n3(vec3(pw.z*12.,pw.y*5.+4.,pw.x*5.+uId))-.5));
    float seam=1.-smoothstep(.79,.86,x+eg*.09), tip=smoothstep(.82,1.02,abs(vP.y)/.84+eg*.2), mp=clamp((t*.72+t2*.4)*(.45+.9*n3(vP*5.+uId))+seam*.9+tip*.75,0.,1.);
    vec2 yq=vec2(vA.x+.52,vA.y); float bu=atan(yq.y,yq.x+.12), rr=length(yq), wz=(n3(vec3(yq*5.,uId))-.5);
    vec2 xc=vec2(bu*11.+wz*1.2,rr*4.2+wz); xc.x+=.5*floor(xc.y); vec2 xf=fract(xc)-.5; float xh=h12(floor(xc)+uId);
    float tl=clamp(1.-dot(xf*vec2(1.7,1.),xf*vec2(1.7,1.))*2.6,0.,1.)*.55+.35*xh+.25*(n3(vA.xyz*22.)-.5);
    float i1=abs(n3(vec3(bu*4.2+wz*1.6,rr*1.5,2.+uId))-.5), i2=abs(n3(vec3(bu*9.+wz*3.,rr*3.2,7.+uId))-.5), ip=(1.-smoothstep(.008,.040,i1))*.95+(1.-smoothstep(.006,.045,i2))*.45;
    float ep=clamp((1.-smoothstep(.02,.20,vA.w+eg*.10))*.95+ip*(1.-smoothstep(.45,1.,vA.w)*.75)+.10,0.,1.);
    float pd=mix(mp,ep,vE), q=mix(f,tl,vE);
    vec3 c=mix(vec3(.80,.105,.0005),vec3(.97,.235,.004),smoothstep(.2,.8,q)); c=mix(c,mix(vec3(1.,.66,.34),vec3(.95,.56,.22),vE),pd*mix(.72,.66,vE)); c*=mix(mix(.25,1.,smoothstep(-.9,-.35,vP.y)),1.,vE); diffuseColor.rgb=c;
    slH=mp*(1.-vE)*.016+vE*(tl*.012+ep*.010); slR=mix(.80,1.7,pd);
    float nv=abs(dot(normalize(vNormal),normalize(vViewPosition))), yq2=vE*(.22+.95*pow(1.-nv,1.6)+.40*(1.-smoothstep(.0,.5,vA.w))+.25*smoothstep(.75,1.,vA.w));   // light from behind
    totalEmissiveRadiance+=mix(vec3(.10,.012,0.),vec3(.05,.02,.005),pd)+mix(vec3(.62,.115,.003),vec3(.42,.17,.045),pd)*yq2*(.45+.75*tl);`, { head: 'varying float vE,uId; varying vec4 vA;' });
  // once it comes off, the segment bends into a bean shape
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, R) => { base(s, R); s.uniforms.uEg = EG; s.vertexShader = swap(swap(swap(s.vertexShader, '#include <common>', '#include <common>\nuniform float uEg; attribute vec3 aE,aEN; attribute float aX; varying float vE,uId; varying vec4 vA;'), '#include <beginnormal_vertex>', 'float bu=max(uEg,step(9.5,float(gl_InstanceID))); vE=bu; uId=float(gl_InstanceID)*3.7; vec3 objectNormal=normalize(mix(normal,aEN,bu));'), '#include <begin_vertex>', `#include <begin_vertex>
    transformed=mix(position,aE,bu); vA=vec4(aE,aX);`); };
  return m;
}
export function buildSegments() {
  const M = new THREE.InstancedMesh(geo(), mat(), COUNT + ADD); M.castShadow = M.receiveShadow = true; M.frustumCulled = false;
  const P = new THREE.Vector3(), P2 = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), E = new THREE.Euler(), X = new THREE.Matrix4(), S = new THREE.Vector3(1, 1, 1);
  const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), A = new THREE.Vector3(), r = mulberry32(31);
  const tas = Array.from({ length: 12 }, () => [r(), r(), r(), r()]);
  // places on the tree (along the strip, right and left in turn) and on the table
  const SPOTS = [.965, .80, .729, .565, .490].map((g) => Math.asin((g - .05) / .95 * Math.sin(1.47)) / 1.47 * TAIL), TABLE_SPOTS = [[-1.75, .55, .3], [1.72, .75, 2.2], [-1.15, 1.55, .9], [1.28, 1.62, 3.6], [.12, 1.98, 1.7]];
  // lays a segment along its side (z) and its length (y), back down
  const lie = (zx, zy, zz, ux, home, uz, q) => { bz.set(zx, zy, zz).normalize(); by.set(ux, home, uz); by.addScaledVector(bz, -by.dot(bz)).normalize(); bx.crossVectors(by, bz); if (bx.y > 0) { bx.negate(); by.negate(); } q.setFromRotationMatrix(X.makeBasis(bx, by, bz)); };
  M.update = (t, G, isNew) => { EG.value = ease(5.05, 6.0, t);
    for (let i = 0; i < COUNT + ADD; i++) {
      const w = tas[i]; let mas = 1;
      if (i >= COUNT) {   // two segments that fly out early
        const yo = i === COUNT ? 1 : -1, a = ease(2.1, 3.0, t), v = t - 2.1, g = ease(5.6, 6.5, t); mas = .62 * ease(2.1, 2.45, t) * (1 - g);
        P.set(yo * lerp(.1, 1.38, a) + .05 * Math.sin(v * 1.7), lerp(1.5, yo > 0 ? 2.25 : 1.75, a) + .10 * Math.sin(v * 2.1 + yo) + g * .8, lerp(.3, 1.0, a)); E.set(.22 * yo + .28 * Math.sin(v * 1.3), yo * .30 + .42 * Math.sin(v * 1.1 + yo), (yo > 0 ? .35 : 2.75) + .35 * Math.sin(v * .9)); q0.setFromEuler(E);
      } else {
        const a0 = i * 2 * WIDTH + .2, k1 = ease(5.05 + w[0] * .25, 6.0, t), arc = i < 5, tk = arc ? 6.86 + i * .135 : 6.7 + (i - 5) * .16, nv = arc ? i + 5 : i - 5, k2 = ease(tk, tk + .85, t);
        const az = a0 + nv * .22 * k1 + 1.15 * Math.max(0, t - 5.1) * ease(5.1, 5.7, t); let rr = lerp(.5, 1.78 - .035 * nv, k1), y = lerp(.88, .60 + .245 * nv + .05 * Math.sin(t * 2.2 - nv * .7), k1) + .5 * Math.sin(k1 * 3.14159);
        E.set(0, -a0, 0); q0.setFromEuler(E); lie(Math.cos(az) * .75, .15, Math.sin(az) * .75 + .55, -Math.sin(az), .30 + .10 * Math.sin(t * 2.2 - nv * .7), Math.cos(az), q1); q0.slerp(q1, k1);
        let ta, tr, ty; mas = lerp(1, arc ? .43 : .50, k1);
        if (arc) { const s = SPOTS[i]; treePoint(s, A); ta = A.az; tr = A.r * .93; ty = A.y + .43;
          const yo = Math.cos(ta) > 0 ? 1 : -1; mas = lerp(1, .40 + .12 * A.g, k1); lie(Math.cos(ta) * .45, .12, .9, 1, yo * .30, 0, q2); }
        else { const s = TABLE_SPOTS[i - 5]; ta = Math.atan2(s[1], s[0]); tr = Math.hypot(s[0], s[1]); ty = .19; bz.set(.05, 1, .07).normalize(); by.set(Math.cos(s[2]), 0, Math.sin(s[2])); bx.crossVectors(by, bz).normalize(); by.crossVectors(bz, bx); q2.setFromRotationMatrix(X.makeBasis(bx, by, bz)); }
        const d = ta - az, da = arc ? d - Math.floor((d + .7) / 6.28318) * 6.28318 : d - Math.round(d / 6.28318) * 6.28318; rr = lerp(rr, tr, k2) + .25 * Math.sin(k2 * 3.14159); y = lerp(y, ty, ease(0, 1, k2) ** (arc ? 1 : 1.6)); q0.slerp(q2, arc ? k2 : ease(0, .5, k2)); const z = az + da * k2;
        P.set(Math.cos(z) * rr, y, Math.sin(z) * rr); if (!arc && isNew) mas = 0.0001;
      }
      X.compose(P, q0, S.setScalar(Math.max(mas, .0001))); if (i < 5 && t > 8.9) X.premultiply(G); M.setMatrixAt(i, X);
    }
    M.instanceMatrix.needsUpdate = true;
  };
  return M;
}
