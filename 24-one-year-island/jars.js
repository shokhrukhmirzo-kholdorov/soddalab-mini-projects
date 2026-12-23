// Two glass jars for the count and the guides that lead out of the extra coins
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gold, G } from './materials.js';
import { TQ } from './coins.js';

export const JAR_H = TQ * 12 + .3, BASE_H = .075;   // 12 coins and a little room above; the thickness of the bottom
export function buildJar() {
  const r = .55, g = new THREE.Group();
  const h = (y, q) => { const t = new THREE.TorusGeometry(r, q, 10, 72); t.rotateX(Math.PI / 2); t.translate(0, y, 0); return t; }, tg = new THREE.CylinderGeometry(r + .02, r + .035, BASE_H - .01, 64); tg.translate(0, (BASE_H - .01) / 2, 0);
  const m = new THREE.Mesh(mergeGeometries([h(JAR_H, .017), h(BASE_H + .01, .013), tg]), gold()); m.castShadow = m.receiveShadow = true; g.add(m);
  // glass: thick at the edge, almost invisible at the front; a cut line at the height of every coin
  const u = { ...G, uMarks: { value: 0 } }, glassMat = (side) => new THREE.ShaderMaterial({ side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: 'varying vec3 vN,vV,vL; void main(){ vL=position; vec4 m=modelViewMatrix*vec4(position,1.); vV=-m.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vN,vV,vL; uniform float uMarks; void main(){ vec3 N=normalize(vN),V=normalize(vV); float nv=abs(dot(N,V)), f=pow(1.-nv,3.); float x=N.x*(N.z<0.?-1.:1.); vec3 c=vec3(.30,.56,.58)*f*.62+vec3(.008,.018,.018); float al=f*.78+.035;
      float o=smoothstep(.035,.0,abs(x+.62))+.55*smoothstep(.016,.0,abs(x+.50))+.45*smoothstep(.05,.0,abs(x-.74)); c+=vec3(1.,.98,.92)*o*.46; al+=o*.12;
      float y=(vL.y-${BASE_H.toFixed(3)})/${TQ.toFixed(4)}, e=fwidth(y), k=abs(fract(y+.5)-.5), uz=mod(floor(y+.5),6.)<.5?.62:.34; float an=atan(vL.x,vL.z)/3.14159; float emblem=smoothstep(e*1.3,e*.3,k)*step(.6,y)*step(y,12.4)*step(abs(an-.12),uz*.16); c+=vec3(1.,.97,.86)*emblem*.75*uMarks; al+=emblem*.6*uMarks;
      gl_FragColor=vec4(c,clamp(al,0.,1.)); }` });
  const cg = new THREE.CylinderGeometry(r, r, JAR_H - BASE_H, 80, 1, true); cg.translate(0, (JAR_H + BASE_H) / 2, 0);
  const a = new THREE.Mesh(cg, glassMat(THREE.BackSide)), b = new THREE.Mesh(cg, glassMat(THREE.FrontSide)); a.renderOrder = 2; b.renderOrder = 9; g.add(a, b); g.userData.u = u; return g;
}
// a bent glowing guide with an arrow at its tip
export function guideArrow(P) {
  const c = new THREE.CatmullRomCurve3(P), t = new THREE.TubeGeometry(c, 50, .013, 8), k = new THREE.ConeGeometry(.055, .15, 16), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.getTangent(1)); k.applyQuaternion(q); const e = P[P.length - 1]; k.translate(e.x, e.y, e.z);
  const u = { uK: { value: 0 } }, vs = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', g = new THREE.Group();
  const mk = (fs) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: vs, fragmentShader: fs });
  g.add(new THREE.Mesh(t, mk('varying vec2 vU; uniform float uK; void main(){ if(vU.x>uK) discard; gl_FragColor=vec4(1.5,1.28,.82,smoothstep(0.,.1,vU.x)); }')), new THREE.Mesh(k, mk('uniform float uK; void main(){ gl_FragColor=vec4(1.5,1.28,.82,smoothstep(.9,1.,uK)); }'))); g.userData.u = u; return g;
}
