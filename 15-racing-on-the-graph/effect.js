// The finish ring, the golden measuring line, the threads between equal distances, brake smoke, distance marks and the veil of cloud
import * as THREE from 'three';
import { pattern, NOISE, mulberry32, ease } from '../shared/utils.js';
import { glow } from '../shared/props.js';
import { X } from './road.js';
import { Clouds, FOG } from './scenery.js';

const V = THREE.Vector3;
export function buildRing() {
  const R0 = 13.2, R1 = 15.6, D = 1.7, p = [[R0, -D], [R0 + .15, -D - .08], [R1 - .12, -D - .08], [R1, -D + .1], [R1, D - .1], [R1 - .12, D + .08], [R0 + .15, D + .08], [R0, D], [R0, -D]].map(([r, z]) => new THREE.Vector2(r, z));
  const g = new THREE.LatheGeometry(p, 160).toNonIndexed(); g.computeVertexNormals(); g.rotateZ(Math.PI / 2);
  const u = { uK: { value: 1 } }, m = pattern(new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: .82, metalness: .05 }), 'gp-ring', `
    float a=atan(vP.y,vP.z)/6.2831853*36.; float r=length(vP.yz); float ch=abs(fract(a)-.5); float w=fwidth(a)+.004; float cz=1.-smoothstep(.485-w,.492,ch); cz=1.-cz;
    float yn=abs(vNo.x); float kr=yn>.5?smoothstep(.02,.05,abs(r-14.5)):smoothstep(.02,.05,abs(abs(vP.x)-.75)); cz=max(cz,(1.-kr)*.8);
    float f=fb3(vP*1.1), f2=n3(vP*9.); vec3 c=mix(vec3(.30,.32,.35),vec3(.56,.58,.61),f)*(.88+.2*f2)*(.9+.2*h13(vec3(floor(a),2.,3.))); c*=1.-.62*cz; float white=smoothstep(.35,.6,fb3(vP*.6+3.))*.25*step(.2,vP.y/15.); c=mix(c,vec3(.8,.84,.9),white); diffuseColor.rgb=c; slH=f2*.002-cz*.02;
    float inside=step(length(vNo.yz),2.)*(1.-smoothstep(13.25,13.3,r)); float lip=(1.-smoothstep(13.72,13.80,r))*step(13.25,r); float bo=.86+.14*smoothstep(.0,.05,.5-ch);
    haloE=vec3(1.,.66,.30)*(inside*1.5*bo+lip*3.6*bo)+vec3(1.,.55,.2)*exp(-max(r-13.8,0.)*2.4)*.35;`, { uniforms: u, head: 'uniform float uK; vec3 haloE=vec3(0.);' });
  const b = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => { b(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=haloE*uK;'); };
  const G = new THREE.Group(), o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; G.add(o);
  const beam = new THREE.Mesh(new THREE.RingGeometry(10.4, 17.6, 120, 1).rotateY(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying float r; void main(){ r=length(position.yz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uK; varying float r; void main(){ float d=abs(r-13.6); gl_FragColor=vec4(vec3(1.,.62,.28)*(exp(-d*1.5)*.38)*smoothstep(3.2,1.6,d)*uK,1.); }' }));
  beam.position.x = -1.85; G.add(beam); const ch = new THREE.PointLight(0xffb060, 7, 40, 1.7);
  // the ring stands on the ice on a concrete base
  const k = 26, tk = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-9, -k], [9, -k], [6.4, -12.6], [3.4, -14.6], [-3.4, -14.6], [-6.4, -12.6]].map((p) => new THREE.Vector2(...p))), { depth: 4.6, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 2 }).translate(0, 0, -2.3).rotateY(Math.PI / 2), pattern(new THREE.MeshStandardMaterial({ color: 0x7c828a, roughness: .85 }), 'gp-tag', 'float f=fb3(vP*1.1); diffuseColor.rgb*=.7+.5*f; slH=n3(vP*9.)*.01;'));
  tk.receiveShadow = true; G.add(tk);
  G.scale.setScalar(.70); G.position.set(1200 * X, 15.4, 0); G.u = u; ch.position.set(1200 * X - 2.8, 15.4, -1.75);
  G.lampK = ch; return G;          // the light is added to the scene on its own: the number of lights stays the same when the ring is hidden, so shaders are not compiled again
}

// a beam between two points: a thin strip that faces the camera
export class Beam extends THREE.Mesh {
  constructor(color = [1, .68, .22], open = [1, .90, .62], breadth = 2.4) {
    super(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uR: { value: new V(...color) }, uO: { value: new V(...open) }, uK: { value: 0 }, uS: { value: 0 }, uTip: { value: 1 } },
      vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uR,uO; uniform float uK,uS,uTip; varying vec2 q; void main(){ float d=abs(q.x-.5)*2.; float e=smoothstep(0.,.02,q.y)*smoothstep(0.,.02,1.-q.y); float u=mix(1.,smoothstep(0.,1.,q.y),uTip); vec3 c=uO*exp(-pow(d/.055,2.))*4.0+uR*exp(-d*8.)*1.9+uR*exp(-d*2.6)*.30*(1.-d); gl_FragColor=vec4(c*e*u*uK*(.92+.08*sin(q.y*40.-uS*9.)),1.); }' }));
    this.breadth = breadth; this.frustumCulled = false; this.renderOrder = 4; this.matrixAutoUpdate = false;
  }
  place(a, b, camPos, power, clock = 0, apex = 0) {
    const u = this.material.uniforms; u.uK.value = power; u.uS.value = clock; u.uTip.value = apex; this.visible = power > .003; if (!this.visible) return;
    const y = new V().subVectors(b, a), c = new V().addVectors(a, b).multiplyScalar(.5), z = new V().subVectors(camPos, c).normalize(), x = new V().crossVectors(y, z).normalize();
    z.crossVectors(x, y).normalize(); this.matrix.makeBasis(x.multiplyScalar(this.breadth), y, z).setPosition(c);
    this.matrixWorldNeedsUpdate = true;
  }
}
export const glowSpot = (color, o, k) => { const s = glow(color, o, k); s.material.depthWrite = false; s.renderOrder = 5; return s; };

// threads that join points at the same distance
export class Threads extends THREE.InstancedMesh {
  constructor(n = 60) { super(new THREE.CylinderGeometry(.022, .022, 1, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.75), transparent: true, opacity: .8, depthWrite: false }), n); this.n = n; this.frustumCulled = false; this.renderOrder = 2; }
  place(TA, TB, s0, power) {
    this.visible = power > .01; if (!this.visible) return;
    const a = new V(), b = new V(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), y = new V(0, 1, 0), d = new V(), k0 = Math.round(s0 / 10);
    for (let i = 0; i < this.n; i++) { const s = (k0 + i - this.n / 2) * 10; TA.pointAt(s, a); TB.pointAt(s, b); const k = ease(0, 1, power * 2.4 - Math.abs(s - s0) / 120); d.subVectors(b, a); const l = d.length() || 1e-3; q.setFromUnitVectors(y, d.divideScalar(l)); const w = s % 50 === 0 ? 1.7 : .8; a.addScaledVector(d, l * k / 2); M.compose(a, q, new V(w, Math.max(1e-4, l * k), w)); this.setMatrixAt(i, M); }
    this.instanceMatrix.needsUpdate = true;
  }
}

// smoke from under the wheels: it spreads backward along the road
export class Smoke extends Clouds {
  constructor(n) { super(n, { fog: .5, ground: false }); const r = mulberry32(9); this.J = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); this.p = new V(); this.t = new V(); this.upDir = new V(); this.b = new V(); }
  update(T, s, time, power, color) {
    this.visible = power > .01; if (!this.visible) return; const { p, t, upDir, b, n } = this; this.u.uColor.value.set(color.r, color.g, color.b, .10);
    this.J.forEach((j, i) => {
      const y = ((time * .42 + j[0]) % 1 + 1) % 1, side = i % 3 ? 1 : -1, behind = i % 5 < 3 ? 4.4 : -4.4;
      const q = s + behind - .6 - y * (13 + 11 * j[1]); T.pointAt(q, p); T.frame(q, t, upDir, b);
      const kt = side * (.86 + (j[2] - .5) * .5 + y * 1.0 * (j[3] - .15)); p.addScaledVector(b, kt).addScaledVector(upDir, .10 + y * (.5 + 1.5 * j[4]) + y * y * .8);
      this.place(i, p.x, p.y, p.z, .35 + y * 2.9, power * .85 * ease(0, .06, y) * Math.pow(1 - y, 1.1), j[2] * 6.28 + y * 1.4, i % 4);
    }); this.dispatch();
  }
}

// distance marks on the ice: every point of the line is a distance on the track
export function markers(sides) {
  const G = new THREE.Group(); G.marks = [];
  for (let m = 20; m <= 120; m += 10) {
    const k = document.createElement('canvas'); k.width = 512; k.height = 128; const c = k.getContext('2d'); c.fillStyle = '#fff';
    c.font = '600 84px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(m + ' m', 14, 68);
    const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: 0x232a36, fog: true }), tickMat = new THREE.MeshBasicMaterial({ color: 0x232a36, transparent: true, depthWrite: false });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2.0, .5).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), mat), ch = new THREE.Mesh(new THREE.PlaneGeometry(.05, .8).rotateX(-Math.PI / 2), tickMat);
    o.position.set(m * X, .02, -1.95); ch.position.set(m * X, .02, -.5); o.renderOrder = ch.renderOrder = 1;
    const g = new THREE.Group(); g.add(o, ch); g.m = m; g.mat = [mat, tickMat]; G.add(g); G.marks.push(g);
  }
  G.update = (z, end, power) => { G.position.z = z; G.visible = power > .01; for (const g of G.marks) { const k = power * ease(g.m, g.m + 14, end); g.mat[0].opacity = g.mat[1].opacity = k * .85; g.visible = k > .01; } };
  return G;
}

// the seam of the loop: the camera passes through a cloud
export function veil() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 }, uT: { value: FOG }, uS: { value: 0 }, uA: { value: 1 } }, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform float uK,uS,uA; uniform vec3 uT; varying vec2 q; ${NOISE} void main(){ vec2 p=q*vec2(uA,1.)*(1.7-.7*uK); float f=fb3(vec3(p*1.5+vec2(uS*.35,0.),uS*.3)); float a=clamp((uK*1.75-1.+f*1.0)*1.6,0.,1.); a=max(a,smoothstep(.75,1.,uK)); gl_FragColor=vec4(mix(uT*1.12,uT*1.32,f*(1.-smoothstep(.8,1.,uK))+.5*smoothstep(.8,1.,uK)),a); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.renderOrder = 50; o.frustumCulled = false; o.u = m.uniforms; return o;
}
