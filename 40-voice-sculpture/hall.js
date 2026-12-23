// Hall: violet haze, two marble podiums, dust in the air and a real reflection on the podium
import * as THREE from 'three';
import { mat, part, unite, lathe, MIRROR } from './materials.js';
import { mulberry32 } from '../shared/utils.js';

export const XA = -11.3;                 // center of the podium with the headphones
export const RB = 4.9, RA = 3.3;

function podium(x, r) {
  const g = lathe([[r - .30, -2.6], [r - .02, -2.5], [r, -2.44], [r, -.10], [r - .015, -.045], [r - .055, -.008], [r - .10, 0]], 160), t = new THREE.RingGeometry(.001, r - .10, 160, 3).rotateX(-Math.PI / 2);
  return unite([g, t].map((q) => part(q, 0x0b080f, { p: [x, 0, 0] })));
}

const SKY = `varying vec3 vD; uniform float uX,uF;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec3 d=normalize(vD); float az=atan(d.x,-d.z), u=d.y;
    vec3 c=mix(vec3(.005,.003,.008),vec3(.022,.012,.036),smoothstep(-.42,-.02,u));
    float t=.55+.45*n(vec2(az*2.2+uX*.05+uF,u*3.+.4))+.25*n(vec2(az*5.-uF,u*6.));
    c+=vec3(.058,.032,.088)*exp(-pow(abs(az-.12)*1.15,2.)-pow(abs(u-.16)*2.1,2.))*t;
    c+=vec3(.105,.064,.158)*exp(-pow(abs(az-.10)*(3.4-2.2*smoothstep(0.,.9,u)),2.))*smoothstep(-.05,.65,u)*.55*t;
    c*=1.-.55*smoothstep(.7,1.9,abs(az));
    c+=(h(gl_FragCoord.xy)-.5)*.0035; gl_FragColor=vec4(max(c,0.),1.); }`;
const DUST_V = `attribute float aF; uniform float uF,uPx; varying float vK;
  void main(){ vec3 p=position; float a=uF*(1.+floor(aF*3.))+aF*40.; p+=vec3(sin(a),cos(a)*.6,sin(a+1.))*.35;
    vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPx*(.012+.014*aF)/-m.z,1.,9.);
    float s=sin(a*2.+aF*9.); vK=(.35+.65*s*s)*smoothstep(1.,3.,-m.z); }`;
const DUST_F = 'varying float vK; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.62,.46,.95)*vK*.42*exp(-d*d*3.5),1.); }';

export function buildHall({ Q }) {
  const G = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uX: { value: 0 }, uF: { value: 0 } }, fragmentShader: SKY,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }' }));
  sky.renderOrder = -5; sky.frustumCulled = false; G.add(sky);
  const podiumGeo = new THREE.Mesh(unite([podium(0, RB).scale(1, 1, .60), podium(XA, RA).scale(1, 1, .72)]), mat('marble', { r: .62, env: .22 })); podiumGeo.receiveShadow = true; podiumGeo.frustumCulled = false; G.add(podiumGeo);

  const r = mulberry32(5), n = Q.amount(260), P = new Float32Array(n * 3), F = new Float32Array(n);
  for (let i = 0; i < n; i++) { P.set([XA - 7 + r() * 31, r() * 7.5 - .5, -6 + r() * 11], i * 3); F[i] = r(); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setAttribute('aF', new THREE.BufferAttribute(F, 1));
  const dust = new THREE.Points(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0 }, uPx: { value: 500 } }, vertexShader: DUST_V, fragmentShader: DUST_F }));
  dust.frustumCulled = false; dust.renderOrder = 12; G.add(dust);

  // reflection: the camera is mirrored in the plane of the podium; the podium itself is not drawn in this pass
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const kz = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), f = new THREE.Vector3(), up = new THREE.Vector3(), hit = new THREE.Vector3();
  kz.layers.enable(1); MIRROR.tMirror.value = rt.texture;
  return {
    G, podiumGeo,
    resize(w, h) { rt.setSize(Math.max(8, Math.round(w * Q.mirror)), Math.max(8, Math.round(h * Q.mirror))); },
    update(s) {
      const o = sky.material.uniforms, c = dust.material.uniforms, x = s.camera.position;
      sky.position.set(x.x, 1.5, x.z); o.uX.value = x.x; o.uF.value = .25 * s.wave(1); c.uF.value = Math.PI * 2 * s.f; c.uPx.value = s.px;
    },
    drawMirror(renderer, camera, scene) {
      camera.updateMatrixWorld(); MIRROR.uCam.value.copy(camera.position); if (camera.position.y < .02) return;
      kz.position.copy(camera.position); kz.position.y *= -1; f.set(0, 0, -1).applyQuaternion(camera.quaternion); up.set(0, 1, 0).applyQuaternion(camera.quaternion); f.y *= -1; up.y *= -1;
      kz.up.copy(up); kz.lookAt(hit.copy(kz.position).add(f)); kz.updateMatrixWorld();
      kz.projectionMatrix.copy(camera.projectionMatrix); kz.projectionMatrixInverse.copy(camera.projectionMatrixInverse); MIRROR.uMirrorM.value.copy(bias).multiply(kz.projectionMatrix).multiply(kz.matrixWorldInverse);
      const r0 = renderer.getRenderTarget(), tm = MIRROR.tMirror.value, sh = renderer.shadowMap.needsUpdate; podiumGeo.visible = dust.visible = false; MIRROR.tMirror.value = null; renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, kz); renderer.setRenderTarget(r0);
      podiumGeo.visible = dust.visible = true; MIRROR.tMirror.value = tm; renderer.shadowMap.needsUpdate = sh;
    },
  };
}
