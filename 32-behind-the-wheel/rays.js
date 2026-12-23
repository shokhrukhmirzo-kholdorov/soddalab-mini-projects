// Lights: a main directional light with shadows, one warm point, a ball of light in the wheel, columns between the layers.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { G_OLD, G_R, silhouette } from './shape.js';

const ORB = `varying vec2 q; uniform float k;
  void main(){ float r=length(q), h=exp(-pow((r-.36)*22.,2.))*.35+exp(-pow((r-.24)*30.,2.))*.25;
    vec3 c=vec3(1.,.80,.45)*exp(-r*r*60.)*3.2+vec3(1.,.40,.06)*(exp(-r*r*9.)*.95+h)+vec3(1.,.35,.04)*.18*exp(-r*r*2.6);
    gl_FragColor=vec4(c*k*smoothstep(1.,.7,r),1.); }`;
// places of the columns: [x, z, lower end, which layer they reach]
const COLUMN = [[-1.43, .60, .42, 'carBody'], [-1.43, -.60, .42, 'carBody'], [-.10, .74, .2, 'tub'], [-.10, -.74, .2, 'tub'], [1.36, .62, .42, 'carBody'], [1.36, -.62, .42, 'carBody']];

export function buildRays(scene, Q) {
  // the number of lights never changes, only their power
  const day = new THREE.DirectionalLight(0xffffff, 1);
  day.position.set(-2.4, 8.5, 4.2); day.castShadow = true; day.shadow.mapSize.setScalar(Q.shadow);
  Object.assign(day.shadow.camera, { left: -3.6, right: 3.6, top: 3.8, bottom: -3.4, near: 1, far: 17 });
  day.shadow.bias = -.0004; day.shadow.normalBias = .03; day.shadow.radius = 3; scene.add(day);
  const warmLight = new THREE.PointLight(0xff8a3c, 0, 4, 1.4); scene.add(warmLight);

  const orb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: ORB,
    vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }' }));
  orb.position.set(G_OLD, G_R, .862); orb.renderOrder = 5; scene.add(orb);

  // silhouette line: a thin light along the highest contour of the body; its head runs forward
  const curve = new THREE.CatmullRomCurve3(silhouette(60).map((p) => new THREE.Vector3(p[0], p[1] + .001, p[2])));
  const stripe = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, .0085, 6), new THREE.ShaderMaterial({
    uniforms: { x: { value: 0 }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vX; void main(){ vX=position.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float vX; uniform float x,k; void main(){ float d=vX-x, trail=smoothstep(.04,-.02,d)*(.55+.45*exp(d*1.1)), b=exp(-d*d*26.); gl_FragColor=vec4(vec3(.90,.95,1.)*(trail*3.2+b*7.)*k*smoothstep(-2.24,-1.9,vX)*smoothstep(2.14,1.9,vX),1.); }' }));
  stripe.frustumCulled = false; scene.add(stripe);

  const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const column = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0065, .0065, 1, 6).translate(0, .5, 0), mat, COLUMN.length), m = new THREE.Matrix4();
  column.frustumCulled = false; scene.add(column);

  return {
    update(v, h, indoors, y, choice) {
      day.intensity = 1.0 * h.lit * (1 - .2 * indoors);
      if (v < 17) { warmLight.position.set(G_OLD, G_R, .80); warmLight.intensity = h.disc * .03; } else { warmLight.position.set(-.05, .62, 0); warmLight.intensity = .30 * indoors; }
      stripe.visible = h.linePower > .002; stripe.material.uniforms.x.value = h.line; stripe.material.uniforms.k.value = h.linePower;
      orb.visible = h.orb > .002; orb.material.uniforms.k.value = h.orb; orb.scale.setScalar(lerp(.18, .46, ease(10.8, 13.8, v)));
      column.visible = h.ring > .002; mat.color.setRGB(1.6, .62, .10).multiplyScalar(h.ring * (1 - .6 * choice));
      COLUMN.forEach(([x, z, y0, q], i) => column.setMatrixAt(i, m.makeScale(1, Math.max(.001, (y[q] + (q === 'carBody' ? .55 : .22) - y0) * h.ring), 1).setPosition(x, y0, z)));
      column.instanceMatrix.needsUpdate = true;
    },
  };
}
