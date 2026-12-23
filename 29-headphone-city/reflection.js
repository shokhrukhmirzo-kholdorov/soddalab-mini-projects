// Faint reflection on the marble slab: only the main objects are drawn upside down into a small target, so the floor shows them softly
import * as THREE from 'three';

const LAYER = 1;   // layer of the objects that show in the reflection
const VERT = `
  varying vec4 vA; varying vec3 vW; uniform mat4 uM;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vA = uM * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `
  varying vec4 vA; varying vec3 vW; uniform sampler2D uT; uniform vec2 uQ; uniform float uK;
  void main(){
    vec2 u = vA.xy / vA.w; vec4 c = vec4(0.); float s = 0.;
    for (int i = 0; i < 16; i++) {
      float r = sqrt((float(i) + .5) / 16.), a = float(i) * 2.39996; float g = 1. - .6 * r;
      c += texture2D(uT, u + vec2(cos(a), sin(a) * 1.6) * r * uQ) * g; s += g;
    }
    c /= s; if (c.a < .004) discard;
    float n = 1. - clamp(normalize(cameraPosition - vW).y, 0., 1.);
    gl_FragColor = vec4(c.rgb / c.a, c.a * uK * (.35 + .65 * n * n));
  }`;

export function buildMirror(scene, platforms, objects, Q) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 });
  const u = { uM: { value: new THREE.Matrix4() }, uT: { value: target.texture }, uQ: { value: new THREE.Vector2() }, uK: { value: .46 } };
  const material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const disc = new THREE.CircleGeometry(3.3, 72).rotateX(-Math.PI / 2);
  const floor = platforms.map(([x, , z]) => { const o = new THREE.Mesh(disc, material); o.position.set(x, .010, z); scene.add(o); return o; });
  for (const b of objects) b.traverse((o) => o.layers.enable(LAYER));
  scene.traverse((o) => { if (o.isLight) o.layers.enable(LAYER); });   // the number of lights must not change, otherwise the shaders are compiled again

  const cam = new THREE.PerspectiveCamera(), side = new THREE.Vector3(), color = new THREE.Color(), size = new THREE.Vector2(); cam.layers.set(LAYER);
  const half = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  return (renderer, camera) => {
    const p = camera.position, near = platforms.some(([x, , z]) => Math.hypot(p.x - x, p.z - z) < 13) && p.y > .2; floor.forEach((o) => { o.visible = near; }); if (!near) return;
    renderer.getDrawingBufferSize(size); const w = Math.max(4, Math.round(size.x * Q.mirror)), h = Math.max(4, Math.round(size.y * Q.mirror));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    // a camera mirrored at the plane y = 0; the shifted frame (room for the panel) is mirrored as well
    camera.getWorldDirection(side); cam.position.set(p.x, -p.y, p.z); cam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); cam.up.y *= -1; cam.lookAt(p.x + side.x, -p.y - side.y, p.z + side.z);
    cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrix.elements[8] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    u.uM.value.copy(half).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); u.uQ.value.set(.0065 * h / w, .0065);
    const shadow = renderer.shadowMap.needsUpdate, old = renderer.getRenderTarget(), a = renderer.getClearAlpha(); renderer.getClearColor(color);
    renderer.shadowMap.needsUpdate = false; floor.forEach((o) => { o.visible = false; });
    renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(old); renderer.setClearColor(color, a); renderer.shadowMap.needsUpdate = shadow; floor.forEach((o) => { o.visible = true; });
  };
}
