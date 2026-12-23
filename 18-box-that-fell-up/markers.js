// The yellow box and the marks around it: rims, the red wave, cardboard dust, the falling trail, the arc between addresses
import * as THREE from 'three';
import { ease, lerp, mulberry32, Rope } from '../shared/utils.js';
import { boxGeo, cardboardMat, WALL } from './geo.js';
import { faceM, cellFront, cellPlace, assembling } from './warehouse.js';

const V = THREE.Vector3, X = new V(1, 0, 0), Y = new V(0, 1, 0);
const _m = new THREE.Matrix4(), _p = new V(), _n = new V(), _q = new THREE.Quaternion(), _a = new V(), _b = new V();

export function buildBox(scene) {
  const o = new THREE.Mesh(boxGeo(2, 3), cardboardMat(false)); o.material.emissive.setRGB(.07, .03, 0); o.material.color.setRGB(.98, .50, .012); o.castShadow = o.receiveShadow = true; scene.add(o); return o;
}
// the glowing rim at the mouth of a cell
function rim(scene, color, power, dashed, innermost = 1) {
  const a = .5 - WALL + .012, s = new THREE.Shape(), b = a - .034; s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath(); const h = new THREE.Path(); h.moveTo(-b, -b); h.lineTo(-b, b); h.lineTo(b, b); h.lineTo(b, -b); h.closePath(); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); g.translate(0, 0, -.006);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uR: { value: new THREE.Color(color).multiplyScalar(power) }, uK: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uR; uniform float uK,uT; varying vec3 vP; void main(){ float k=uK; ${dashed ? 'float yo=abs(vP.x)>abs(vP.y)?vP.y:vP.x; k*=smoothstep(.30,.40,abs(fract(yo*7.+.25)-.5)*2.);' : ''} gl_FragColor=vec4(uR*(.86+.14*uT),k); }` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 4; m.visible = false; scene.add(m);
  const inside = new THREE.Mesh(new THREE.BoxGeometry(a * 2 - .04, a * 2 - .04, .76), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: mat.uniforms, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform vec3 uR; uniform float uK; varying vec3 vP; void main(){ float d=smoothstep(-.42,.40,vP.z); gl_FragColor=vec4(uR*(.03+.16*d*d)*${innermost.toFixed(2)},uK); }` }));
  inside.position.z = -.395; if (!dashed) m.add(inside);
  m.lay = (i, k, th, f, cube, t = 1) => { m.visible = i >= 0 && k > .004; if (!m.visible) return; faceM(i >> 4, th, f, cube, _m); const [u, v] = cellPlace(i); m.matrixAutoUpdate = false; m.matrix.copy(_m).multiply(new THREE.Matrix4().makeTranslation(u, v, .012)); m.matrixWorldNeedsUpdate = true; mat.uniforms.uK.value = Math.min(1, k); mat.uniforms.uT.value = t; };
  return m;
}
export function buildMarks(scene) {
  const red = rim(scene, 0xff2a06, 1.9), green = rim(scene, 0x10e868, 1.55, false, 1.7), yellow = rim(scene, 0xffa516, 1.9), old = rim(scene, 0xffc21a, 1.5, true), fresh = rim(scene, 0x18f07c, 1.7);
  const nq = new THREE.PointLight(0xff2c08, 0, 4.2, 1.6), ny = new THREE.PointLight(0x22ff6a, 0, 3.0, 1.6); scene.add(nq, ny);
  // red waves that push back
  const yg = new THREE.TorusGeometry(1, .012, 6, 40, 1.5); yg.rotateZ(-.75);
  const arcs = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(yg, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, .36, .06), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
  // cardboard dust
  const r = mulberry32(8), N = 90, cg = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }), N), grain = Array.from({ length: N }, (_, i) => { cg.setColorAt(i, new THREE.Color().setHSL(.10 + r() * .03, .35 + r() * .4, .35 + r() * .4)); return { d: new V(r() - .5, r() - .5, r() - .5).normalize(), v: .35 + r() * 1.5, o: .004 + r() * .011, a: r() * 6, u: 1.1 + r() * 1.5, j: new V((r() - .5) * .7, (r() - .5) * .5, (r() - .5) * .6) }; }); cg.frustumCulled = false; scene.add(cg);
  // falling trail
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uK,uT; varying vec2 vUv; float h(float x){ return fract(sin(x*91.7)*4375.5); } void main(){ float s=vUv.x*46., i=floor(s), f=fract(s); float k=h(i)*smoothstep(.5,.1,abs(f-.5)); float y=vUv.y; k*=smoothstep(h(i+9.)*.75,1.,y)*smoothstep(0.,.10,vUv.x)*smoothstep(1.,.90,vUv.x); vec3 c=mix(vec3(1.,.84,.55),vec3(1.,.96,.88),h(i+3.)); gl_FragColor=vec4(c*1.15,k*uK*.85); }' })); trail.renderOrder = 6; scene.add(trail); trail.visible = false;
  // the arc that links the old and the new address
  const yo = new Rope(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uB: { value: 0 }, uK: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uT,uB,uK; varying vec2 vUv; void main(){ if(vUv.y>uB) discard; float d=smoothstep(.30,.36,abs(fract(vUv.y*5.-uT)-.5)); gl_FragColor=vec4(mix(vec3(1.5,.85,.06),vec3(2.2,1.6,.4),d),(.55+.45*d)*uK); }' }), .022, 30, 8); yo.castShadow = false; yo.renderOrder = 6; scene.add(yo);
  const M = new THREE.Matrix4(), S = new V(), P = new V(), e = new THREE.Euler();
  return {
    red, green, old,
    // H: frame state (from film.js or live.js)
    update(H, clock) {
      const { th, f, cube } = H, n = 1 + .5 * Math.sin(clock * 7);
      old.lay(H.old.i, H.old.k, th, f, cube); red.lay(H.red.i, H.red.k, th, f, cube, n); green.lay(H.green.i, H.green.k, th, f, cube, n); yellow.lay(H.yellow.i, H.yellow.k, th, f, cube, n); fresh.lay(H.fresh.i, H.fresh.k, th, f, cube, n);
      nq.intensity = red.visible ? H.red.k * 3.4 : 0; if (red.visible) cellFront(H.red.i, .32, th, f, cube, nq.position); ny.intensity = green.visible ? H.green.k * 1.3 : 0; if (green.visible) cellFront(H.green.i, .30, th, f, cube, ny.position);
      const w = H.waves; arcs.forEach((m, j) => { const u = w ? (w.age - j * .13) / 1.15 : -1; m.visible = u > 0 && u < 1; if (!m.visible) return; cellFront(w.i, 0, th, f, cube, _p, _n); const l = .34 + u * 1.35; _b.crossVectors(_n, Y); if (_b.lengthSq() < .01) _b.copy(X); _b.normalize(); _a.crossVectors(_b, _n).normalize(); M.makeBasis(_n, _a, _b); m.quaternion.setFromRotationMatrix(M); m.position.copy(_p).addScaledVector(_n, -.25); m.scale.setScalar(l * .92); m.material.opacity = ease(0, .12, u) * (1 - ease(.35, 1, u)); });
      const c = H.dust; cg.visible = !!c && c.age < 2.6; if (cg.visible) { grain.forEach((d, i) => { const t = c.age, k = t < d.u ? ease(0, .08, t) * (1 - ease(d.u * .6, d.u, t)) : 0, s = 1 - Math.exp(-t * 1.9); P.copy(c.p).add(d.j).addScaledVector(d.d, d.v * s * .75).addScaledVector(c.n, s * .5 * d.v); P.y += c.g * t * t * .10; M.compose(P, _q.setFromEuler(e.set(d.a + t * 3, d.a * 2 + t * 2, 0)), S.setScalar(Math.max(1e-5, d.o * k))); cg.setMatrixAt(i, M); }); cg.instanceMatrix.needsUpdate = true; }
      const z = H.trail; trail.visible = !!z && z.k > .01; if (trail.visible) { trail.material.uniforms.uK.value = z.k; _n.copy(z.flank).normalize(); _a.copy(H.cam).sub(H.p); _b.crossVectors(_n, _a).normalize(); _a.crossVectors(_b, _n); M.makeBasis(_b, _n, _a); trail.quaternion.setFromRotationMatrix(M); const L = 1.2 + z.k * 1.1; trail.scale.set(.74, L, 1); trail.position.copy(H.p).addScaledVector(_n, -L / 2 + .05); }
      yo.visible = H.arc.k > .01; if (yo.visible) { const y = assembling(f), a = cellFront(H.arc.cameFrom, .05, th, f, cube, new V(), P).clone(), n1 = P.clone(), b = cellFront(H.arc.goesTo, .05, th, f, cube, new V(), P), n2 = P.clone(), L = lerp(1.6, 1.15, y), p1 = a.clone().addScaledVector(n1, L), p2 = b.clone().addScaledVector(n2, L); const cb = new THREE.CubicBezierCurve3(a, p1, p2, b); yo.update((u, o) => cb.getPoint(u, o)); const uz = yo.geometry.attributes.uv.getY(yo.geometry.attributes.uv.count - 1); const U = yo.material.uniforms; U.uB.value = uz * H.arc.u + .001; U.uK.value = H.arc.k; U.uT.value = clock * .75; }
    },
  };
}
