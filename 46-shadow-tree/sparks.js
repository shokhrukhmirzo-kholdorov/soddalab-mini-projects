// Golden light: sparks left behind by a moving point, the rims of the form, the trail on the floor, and glints on the ornaments
import * as THREE from 'three';
import { mulberry32 } from './utils.js';

const PI2 = Math.PI * 2;
const glowing = (tint) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: { value: 900 }, uR: { value: new THREE.Color(tint) } },
  vertexShader: 'attribute vec2 aS; varying float vA; uniform float uP; void main(){ vA=aS.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=aS.y<=0.?0.:max(1.4,aS.x*uP/-p.z); }',
  fragmentShader: 'varying float vA; uniform vec3 uR; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c)*2.; float g=exp(-d*d*9.)*1.6+exp(-d*d*2.8)*.22+.35*exp(-abs(c.x*c.y)*900.)*max(0.,1.-d); gl_FragColor=vec4(mix(uR,vec3(1.,.93,.75),exp(-d*d*20.))*g*vA*max(0.,1.-d*d),1.); }' });

export function buildSparks({ scene, Q, total }) {
  const N = Q.lite ? 700 : 1300, life = total / 12, r = mulberry32(8), g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), a = new Float32Array(N * 2);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 2));
  const m = glowing(0xffa030), points = new THREE.Points(g, m); points.frustumCulled = false; scene.add(points);
  const Z = Array.from({ length: N }, (_, i) => { const u = r() * PI2, v = r() * 2 - 1, k = Math.sqrt(1 - v * v); return { f: i / N, d: [Math.cos(u) * k, v, Math.sin(u) * k], s: .012 + .035 * Math.pow(r(), 3), u: .45 + r() * .55, t: r() }; });
  const B = new THREE.Vector3();
  // path(t, out) puts the head into `out` and returns its power, 0..1
  function update(t, path, px) {
    m.uniforms.uP.value = px;
    for (let i = 0; i < N; i++) {
      const z = Z[i], age = (((t / life - z.f) % 1) + 1) % 1, x = age / z.u, born = t - age * life; let k = x < 1 && born > 0 ? path(born, B) : 0;
      if (k > 0) { const y = age * life, q = .22 * Math.pow(age, .6) * (.4 + z.t); p[i * 3] = B.x + z.d[0] * q; p[i * 3 + 1] = Math.max(.02, B.y + z.d[1] * q - .16 * y * y); p[i * 3 + 2] = B.z + z.d[2] * q; k *= (1 - x) * (.55 + .45 * Math.sin(t * 23 + z.t * 40)); }
      a[i * 2] = z.s * (k > 0 ? 1.6 - x : 0); a[i * 2 + 1] = Math.max(0, k) * 1.5;
    }
    g.attributes.position.needsUpdate = g.attributes.aS.needsUpdate = true;
  }
  return { points, update };
}

// outline of a capsule: u 0..1, starting at the bottom edge
export function capsulePoint(u, w, h, o) {
  const r = h / 2, l = w - h, q = Math.PI * r, L = 2 * l + 2 * q; let s = (((u + l * .5 / L) % 1 + 1) % 1) * L;
  if (s < l) return o.set(-l / 2 + s, -r, 0); s -= l;
  if (s < q) { const a = -Math.PI / 2 + s / r; return o.set(l / 2 + Math.cos(a) * r, Math.sin(a) * r, 0); } s -= q;
  if (s < l) return o.set(l / 2 - s, r, 0); s -= l; const a = Math.PI / 2 + s / r; return o.set(-l / 2 + Math.cos(a) * r, Math.sin(a) * r, 0);
}
// thin golden rim that draws itself
export function goldenRim(w, h, q, mat) {
  class Outline extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { return capsulePoint(u, w, h, o); } getPointAt(u, o) { return this.getPoint(u, o); } getTangentAt(u, o = new THREE.Vector3()) { const a = this.getPoint(u - .002), b = this.getPoint(u + .002); return o.copy(b).sub(a).normalize(); } }
  const n = 200, k = 10, g = new THREE.TubeGeometry(new Outline(), n, q, k, false), m = new THREE.Mesh(g, mat); m.castShadow = true;
  return { m, w, h, draw: (p) => { m.visible = p > 0; g.setDrawRange(0, Math.floor(p * n) * k * 6); } };
}
// S-shaped golden trail on the floor
const GRAIN = 'float grain(vec2 p,float s){ vec2 i=floor(p), f=fract(p)-.5; float h=fract(sin(dot(i,vec2(12.98,78.23))+s)*43758.5), j=fract(h*91.7); f-=vec2(h-.5,j-.5)*.55; return smoothstep(.24*(.35+h),0.,length(f))*step(.3,j); }\n';
export function floorTrail(points, width) {
  const c = new THREE.CatmullRomCurve3(points), n = 140, p = [], u = [], ix = [], a = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, a); c.getTangentAt(i / n, t); const l = Math.hypot(t.x, t.z) || 1; for (const s of [-1, 1]) { p.push(a.x - t.z / l * s * width, a.y, a.z + t.x / l * s * width); u.push(i / n, s); } if (i < n) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uHead: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: GRAIN + 'varying vec2 v; uniform float uHead,uK; void main(){ float d=uHead-v.x, y=abs(v.y); float k=step(0.,d)*(.3+.9*exp(-d*3.2))*smoothstep(0.,.08,v.x); float q=grain(vec2(v.x*150.,v.y*5.),1.2)+grain(vec2(v.x*90.+7.,v.y*3.),2.4)*1.4, o=exp(-y*y*26.); float g=o*(.55+.45*sin(v.x*61.)*sin(v.x*23.))*.75+exp(-y*y*5.)*.22+q*(.35+o)*2.2; vec3 c=mix(vec3(1.05,.47,.09),vec3(3.4,1.75,.5),min(1.,q*o+exp(-d*38.))); gl_FragColor=vec4(c,min(1.,g*k*uK*(1.-y))); }' })); m.frustumCulled = false; m.renderOrder = 1;
  return { m, c, update(head, k) { m.visible = k > 0 && head > 0; m.material.uniforms.uHead.value = head; m.material.uniforms.uK.value = k; } };
}
// strand of light that winds around the tree: head 0..1 (past 1 its tail fades out)
export function lightStrand(path, q) {
  class Strand extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { return path(u, o); } getPointAt(u, o) { return this.getPoint(u, o); } getTangentAt(u, o = new THREE.Vector3()) { const a = path(Math.max(0, u - .001), new THREE.Vector3()), b = path(Math.min(1, u + .001), new THREE.Vector3()); return o.copy(b).sub(a).normalize(); } }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new Strand(), 260, q, 5, false), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uHead: { value: 0 }, uK: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: GRAIN + 'varying vec2 v; uniform float uHead,uK; void main(){ float d=uHead-v.x; if(d<0.) discard; float k=exp(-d*7.), q=grain(vec2(v.x*170.,v.y*3.),3.7); gl_FragColor=vec4(mix(vec3(.9,.42,.07),vec3(2.6,1.3,.34),q*k),min(1.,q*1.7*k)*uK); }' })); m.frustumCulled = false;
  return { m, update(head, k) { m.visible = k > 0 && head > 0; m.material.uniforms.uHead.value = head; m.material.uniforms.uK.value = k; } };
}
// short glints on the edges of the ornaments
export function buildGlints({ scene, items, topStar, total }) {
  const N = 34, r = mulberry32(3), g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), a = new Float32Array(N * 2); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 2));
  const points = new THREE.Points(g, glowing(0xffc678)); points.frustumCulled = false; scene.add(points);
  const shiny = items.filter((e) => e.kind !== 'box'), Z = Array.from({ length: N }, (_, i) => ({ e: shiny[(i * 5) % shiny.length], f: r(), n: 3 + Math.floor(r() * 4), x: r() - .5, y: r() - .3 }));
  return { points, update(t, px) {
    points.material.uniforms.uP.value = px;
    Z.forEach((z, i) => { const P = i ? z.e.P : topStar.position, o = i ? z.e.size * .32 : 0, k = Math.pow(Math.max(0, Math.sin(PI2 * (t / total * z.n + z.f))), 26); p[i * 3] = P.x + z.x * o; p[i * 3 + 1] = P.y + z.y * o; p[i * 3 + 2] = P.z + .16; a[i * 2] = .34 * (.5 + .5 * k); a[i * 2 + 1] = k * 1.5; });
    g.attributes.position.needsUpdate = g.attributes.aS.needsUpdate = true;
  } };
}
