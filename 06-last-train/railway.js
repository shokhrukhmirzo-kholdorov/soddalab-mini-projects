// Railway: rails, sleepers, a stone bridge and its lamps.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, box, cylinder, prepare, zS, sZ, cx, corner, EDGE, PORTAL } from './kit.js';
import { A } from './materials.js';
import { pattern, mulberry32 } from './utils.js';

function bend(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), s = p.getZ(i), z = zS(s), a = corner(s); p.setXYZ(i, cx(z) + x * Math.cos(a), p.getY(i), z - x * Math.sin(a)); } g.computeVertexNormals(); return g; }
const strip = (a, b, x, y, s0, s1, stepAt = 1) => { const n = Math.ceil((s1 - s0) / stepAt), g = new THREE.BoxGeometry(a, b, s1 - s0, 1, 1, n); g.translate(x, y, (s0 + s1) / 2); return prepare(g); };
const post = (g, s, x, y) => { g.translate(x, y, s); return prepare(g); };

export function railway({ Q }) {
  const G = new THREE.Group(), S0 = -186, SC = sZ(EDGE - 1), S1 = sZ(PORTAL + 54), add = (l, m, shadow = true) => { const h = new THREE.Mesh(bend(mergeGeometries(l)), m); h.castShadow = shadow; h.receiveShadow = true; h.frustumCulled = false; G.add(h); return h; };
  const railMat = pattern(new THREE.MeshStandardMaterial({ color: 0xc4ccd8, metalness: .95, roughness: .3 }), 'p-rail', 'float a=fb3(vP*vec3(9.,9.,2.)), u=smoothstep(.6,.95,vNo.y)*smoothstep(-.02,-.004,vP.y); diffuseColor.rgb=mix(vec3(.055,.045,.045)*(.5+a),diffuseColor.rgb*(.7+.4*a),u); slR=mix(2.4,.7+.5*a,u);');
  const rl = []; for (const b of [-1, 1]) rl.push(strip(.075, .05, b * .54, -.025, S0, S1), strip(.03, .1, b * .54, -.09, S0, S1), strip(.15, .025, b * .54, -.145, S0, S1)); add(rl, railMat);
  const ease = pattern(new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: .9 }), 'p-sleeper', 'float a=fb3(vP*vec3(2.,9.,14.)), q=fb3(vP*3.+5.); diffuseColor.rgb*=.5+a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.83,.97),smoothstep(.42,.6,q)*smoothstep(.4,.8,vNo.y)*.9); slH=a*.02;');
  const n = Math.floor((S1 - S0) / .62), r = mulberry32(8), I = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, .12, .24), ease, n), M = new THREE.Matrix4(), E = new THREE.Euler(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const s = S0 + i * .62, z = zS(s); M.compose(new THREE.Vector3(cx(z), -.2 + r() * .015, z), q.setFromEuler(E.set(0, corner(s) + (r() - .5) * .04, 0)), new THREE.Vector3(1, 1, 1)); I.setMatrixAt(i, M); } I.receiveShadow = true; I.frustumCulled = false; G.add(I);
  // bridge: arches, cornice, parapet
  const L = 7, sh = new THREE.Shape(); sh.moveTo(0, -.32); sh.lineTo(L, -.32); sh.lineTo(L, -34); sh.lineTo(L - .85, -34); sh.lineTo(L - .95, -5.2); sh.absarc(L / 2, -5.2, L / 2 - .95, 0, Math.PI, false); sh.lineTo(.85, -34); sh.lineTo(0, -34); sh.lineTo(0, -.32);
  const halo = new THREE.Shape(); halo.absarc(L / 2, -5.2, L / 2 - .6, 0, Math.PI, false); halo.absarc(L / 2, -5.2, L / 2 - .98, Math.PI, 0, true);
  const kl = [], has = [], N = Math.ceil((SC - S0) / L), lampAt = [];
  for (let i = 0; i < N; i++) {
    const s = SC - (i + 1) * L; for (const [f, w] of [[sh, 2.5], [halo, 2.72]]) { const g = new THREE.ExtrudeGeometry(f, { depth: w, bevelEnabled: false, curveSegments: 12 }); g.rotateY(-Math.PI / 2); g.translate(w / 2, 0, s); (f === sh ? kl : has).push(prepare(g)); }
    for (const b of [-1, 1]) { has.push(post(box(.35, 4.4, 1.15), s, b * 1.3, -7.4), post(box(.5, .35, 1.4), s, b * 1.3, -5.15)); for (const d of [0, L / 2]) { has.push(post(box(.34, .72, .34), s + d, b * 1.5, .12)); lampAt.push([b * 1.5, s + d]); } }
  }
  for (const b of [-1, 1]) { has.push(strip(.4, .2, b * 1.45, -.42, S0, SC), strip(.2, .34, b * 1.5, -.12, S0, SC)); }
  kl.push(strip(2.9, .2, 0, -.34, S0, SC + 2)); add(kl, A.stone); add(has, A.stone);
  const qr = []; for (const b of [-1, 1]) qr.push(strip(.27, .1, b * 1.5, .09, S0, SC, .5)); add(qr, A.snow, false);
  // lamps: post, lantern, halo
  const Y = new Kit(); Y.q(A.iron, cylinder(.03, .8, 6), [0, .4, 0]); Y.q(A.iron, cylinder(.12, .06, 6, .02), [0, 1.03, 0]); const um = [[Y.geo(A.iron), A.iron], [new THREE.SphereGeometry(.12, 10, 8).translate(0, .9, 0), A.lamp]];
  for (const [g, m] of um) { const h = new THREE.InstancedMesh(g, m, lampAt.length); lampAt.forEach(([x, s], i) => { const z = zS(s), a = corner(s); h.setMatrixAt(i, M.makeTranslation(cx(z) + x * Math.cos(a), .46, z - x * Math.sin(a))); }); h.frustumCulled = false; G.add(h); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(lampAt.flatMap(([x, s]) => { const z = zS(s), a = corner(s); return [cx(z) + x * Math.cos(a), 1.36, z - x * Math.sin(a)]; }), 3));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1000 } }, vertexShader: 'uniform float uPx; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=max(uPx*1.15*projectionMatrix[1][1]/-m.z,3.); }', fragmentShader: 'void main(){ float r=length(gl_PointCoord-.5)*2.; float a=pow(max(1.-r,0.),2.6); gl_FragColor=vec4(vec3(1.,.56,.2)*a*.8,1.); }' });
  const glow = new THREE.Points(pg, pm); glow.frustumCulled = false; G.add(glow);
  // band of golden light above the bridge
  const lg = bend(strip(3, .001, 0, -.13, S0, SC)), lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 v; varying vec2 u; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); v=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 v; varying vec2 u; void main(){ float d=distance(v,cameraPosition); gl_FragColor=vec4(vec3(1.,.52,.16)*.26*smoothstep(12.,45.,d),1.); }' });
  const lh = new THREE.Mesh(lg, lm); lh.frustumCulled = false; G.add(lh);
  G.userData.px = pm.uniforms.uPx; return G;
}
