// Paper: a builder of folded faces and a fibrous paper material (uv.x = distance to the nearest crease, uv.y = tone of the face)
import * as THREE from 'three';
import { pattern, mulberry32, swap } from '../shared/utils.js';
import { SUN } from './track.js';

// fog of the abyss: columns and cliffs that go down melt into the clouds
const C = THREE.ShaderChunk; export const BOTTOM_OF = { value: new THREE.Vector2(-4.5, -11) };
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying float vFogY;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z; vec4 fogW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfogW=instanceMatrix*fogW;\n#endif\nvFogY=(modelMatrix*fogW).y;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying float vFogDepth; varying float vFogY; uniform float fogNear; uniform float fogFar;\n#endif';
C.fog_fragment = `#ifdef USE_FOG
 float fogF=smoothstep(fogNear,fogFar,vFogDepth)*.75; fogF=max(fogF,smoothstep(${BOTTOM_OF.value.x.toFixed(1)},${BOTTOM_OF.value.y.toFixed(1)},vFogY)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogF);
#endif`;

// whichever side of the thin sheet is seen, the shadow offset is taken towards the sun
C.shadowmap_vertex = swap(C.shadowmap_vertex, 'vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );', `vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix ); if(dot(shadowWorldNormal,vec3(${SUN.toArray().map((x) => x.toFixed(4)).join()}))<0.) shadowWorldNormal=-shadowWorldNormal;`);

export class Paper {
  constructor(seed = 1) { this.p = []; this.n = []; this.u = []; this.seed = seed; this.begin(); this.m = null; }
  begin() { this.i = 0; this.r = mulberry32(this.seed); }
  tip(a, b, c, da, db, dc, t) {
    const { p, n, u } = this, i = this.i * 3, j = this.i * 2, ux = b[0] - a[0], home = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let x = home * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - home * wx;
    const l = Math.hypot(x, y, z);
    if (l > 1e-12) { x /= l;
      y /= l;
      z /= l;
      } else { x = z = 0;
      y = 1; }
    p[i] = a[0];
    p[i + 1] = a[1];
    p[i + 2] = a[2];
    p[i + 3] = b[0];
    p[i + 4] = b[1];
    p[i + 5] = b[2];
    p[i + 6] = c[0];
    p[i + 7] = c[1];
    p[i + 8] = c[2];
    for (let k = 0; k < 9; k += 3) { n[i + k] = x; n[i + k + 1] = y; n[i + k + 2] = z; }
    u[j] = da; u[j + 1] = t; u[j + 2] = db; u[j + 3] = t; u[j + 4] = dc; u[j + 5] = t; this.i += 3;
  }
  // a convex polygon; the last argument is a point inside the object (the normal faces away from it)
  face(q, inside = null, tone = this.r()) {
    if (this.m) q = q.map((a) => moveOver(this.m, a));
    const k = q.length;
    let x = 0, y = 0, z = 0;
    for (const a of q) { x += a[0];
      y += a[1];
      z += a[2];
      } const c = [x / k, y / k, z / k];
    let flipped = false;
    if (inside) { const o = this.m ? moveOver(this.m, inside) : inside, a = q[0], b = q[1], ux = a[0] - c[0], home = a[1] - c[1], uz = a[2] - c[2], wx = b[0] - c[0], wy = b[1] - c[1], wz = b[2] - c[2];
      flipped = (home * wz - uz * wy) * (c[0] - o[0]) + (uz * wx - ux * wz) * (c[1] - o[1]) + (ux * wy - home * wx) * (c[2] - o[2]) < 0; }
    for (let i = 0; i < k; i++) {
      const a = q[i], b = q[(i + 1) % k], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], l = Math.hypot(ex, ey, ez) || 1e-6, vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], h = (vx * ex + vy * ey + vz * ez) / l, d = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - h * h));
      if (flipped) this.tip(c, b, a, d, 0, 0, tone); else this.tip(c, a, b, d, 0, 0, tone);
    }
  }
  box(x0, x1, y0, y1, z0, z1, tone) {
    const o = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], f = (q) => this.face(q, o, tone);
    f([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]);
    f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    f([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]);
    f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    f([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]]);
    f([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]);
  }
  // closes the space between several cross sections (rings) with triangles or quads
  between(a, b, inside, { closed = true, trianglesOnly = false } = {}) {
    const k = a.length;
    for (let i = 0; i < (closed ? k : k - 1); i++) { const j = (i + 1) % k;
      if (!trianglesOnly) this.face([a[i], a[j], b[j], b[i]], inside);
      else if ((i + trianglesOnly) % 2) { this.face([a[i], a[j], b[i]], inside);
        this.face([a[j], b[j], b[i]], inside);
        } else { this.face([a[i], a[j], b[j]], inside);
        this.face([a[i], b[j], b[i]], inside); } }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}
export const moveOver = (m, a) => { const e = m.elements, [x, y, z] = a;
  return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };

// a folding shape: the builder (q, state) draws the same number of faces every time
export function liveShape(builder, topBar, seed = 3) {
  const q = new Paper(seed);
  builder(q, topBar);
  const num = q.i, g = q.geo(), A = g.attributes;
  let old = JSON.stringify(topBar);
  q.p = A.position.array;
  q.n = A.normal.array;
  q.u = A.uv.array;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  return { geo: g, update(h) { const k = JSON.stringify(h);
      if (k === old) return;
      old = k;
      q.begin();
      builder(q, h);
      if (q.i !== num) throw new Error('The number of faces has changed');
      A.position.needsUpdate = A.normal.needsUpdate = A.uv.needsUpdate = true; } };
}

// thick fibrous paper: the width of the crease and the difference between faces are options
export function paperMat(color, { fold = .03, tone = .1, dense = 1, seam = .7, r = .94, title = 'q', creaseGlow = 1.12, add = '', fine = 1, side = THREE.DoubleSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0, side, shadowSide: THREE.DoubleSide });
  return pattern(m, `paper-${title}-${fold}-${tone}-${dense}-${seam}-${creaseGlow}-${fine}`, `
    vec3 p=vP*${dense.toFixed(2)}+vQ.y*7.; float yq=clamp(1.15-length(fwidth(p))*52.,0.,1.);
    float a=n3(p*3.1)*.6+n3(p*8.3)*.4, t=0., m1=0.;
    if(yq>0.){ m1=n3(p*30.); vec3 w=p+n3(p*6.)*.12; t=pow(1.-abs(n3(vec3(w.x*42.+w.y*14.,w.y*6.-w.x*3.,w.z*24.))*2.-1.),5.)+pow(1.-abs(n3(vec3(w.x*7.,w.y*38.+w.x*13.,w.z*30.)+9.)*2.-1.),6.); }
    diffuseColor.rgb*=.93+.11*a+(vQ.y-.5)*${tone.toFixed(3)}; diffuseColor.rgb*=1.+yq*((m1-.5)*.03+t*.055);
    float e=smoothstep(0.,${fold.toFixed(4)},vQ.x), c=smoothstep(0.,${(fold * .22).toFixed(4)},vQ.x); diffuseColor.rgb*=mix(${creaseGlow.toFixed(3)},1.,e)*mix(${seam.toFixed(3)},1.,c);
    slH=yq*(m1*.0016+t*.0030)*${fine.toFixed(2)}+a*.012+e*${(fold * .22).toFixed(4)}; ${add}`);
}
export const Mesh = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = shadow; return m; };
