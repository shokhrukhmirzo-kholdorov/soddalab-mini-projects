// Forest: real 3D trees are photographed once (in day and evening light), then each tree in the scene is one rectangle
import * as THREE from 'three';
import { spruce } from './nature.js';
import { SUN } from './sky.js';

const COLS = 3, ROWS = 2, HEIGHTS = [4.2, 3.4, 4.8];
export function buildForest({ Q, renderer }) {
  const px = Q.lite ? 256 : 512, rt = [0, 1].map(() => new THREE.WebGLRenderTarget(px * COLS, px * 2 * ROWS, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }));
  rt.forEach((x) => { x.texture.anisotropy = 4; });
  const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight(0xc4dcff, 0x9dbbe0, 1), sunLight = new THREE.DirectionalLight(0xfff0d8, 3.2); sunLight.position.copy(SUN).multiplyScalar(40); scene.add(hemi, sunLight);
  const samples = HEIGHTS.map((b, i) => { const a = spruce({ Q: null, height: b, width: b * .30, tiers: 14, density: .16, snow: .85, seed: 5 + i * 9, shadow: false }); scene.add(a); return a; });
  const ready = renderer.compileAsync(scene, new THREE.PerspectiveCamera());
  const U = { tDay: { value: rt[0].texture }, tDusk: { value: rt[1].texture }, uEvening: { value: 0 } }, cellH = HEIGHTS.map((b) => b * 1.08);   // height of a cell, it is half as wide
  function takePictures() {
    const c = new THREE.OrthographicCamera(), f = renderer.getClearColor(new THREE.Color()), fa = renderer.getClearAlpha(); renderer.setClearColor(0x9fb8d8, 0);
    rt.forEach((x, k) => { hemi.intensity = k ? 2.2 : 2.4; sunLight.intensity = k ? 1.5 : 3.2; renderer.setRenderTarget(x); renderer.clear(); x.scissorTest = true;
      for (let i = 0; i < COLS * ROWS; i++) { const n = i % 3, H = cellH[n]; samples.forEach((a, j) => { a.visible = j === n; }); samples[n].rotation.y = i * 1.9;
        c.left = -H / 4; c.right = H / 4; c.top = H * .985; c.bottom = -H * .015; c.near = -20; c.far = 20; c.position.set(0, 0, 0); c.updateProjectionMatrix();
        x.viewport.set(i % COLS * px, (i / COLS | 0) * px * 2, px, px * 2); x.scissor.copy(x.viewport); renderer.setRenderTarget(x); renderer.render(scene, c); }
      x.scissorTest = false; x.viewport.set(0, 0, x.width, x.height); });
    renderer.setRenderTarget(null); renderer.setClearColor(f, fa);
    samples.forEach((a) => a.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }));
  }
  // places: [x, y, z, width scale, height scale, cell]
  function mesh(places) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); q.translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    places.sort((a, b) => b[2] - a[2]); g.instanceCount = places.length;
    g.setAttribute('aPlace', new THREE.InstancedBufferAttribute(new Float32Array(places.flatMap(([x, y, z, k]) => [x, y, z, k])), 4));
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(places.flatMap((j) => [j[4], j[5], cellH[j[5] % 3]])), 3));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, alphaToCoverage: true,
      vertexShader: `attribute vec4 aPlace; attribute vec3 aCell; varying vec2 u; void main(){ vec2 d=normalize(cameraPosition.xz-aPlace.xz); vec3 p=aPlace.xyz+vec3(d.y,0.,-d.x)*position.x*aCell.z*.5*aPlace.w+vec3(0.,position.y*aCell.z*aCell.x,0.);
        u=(uv*vec2(.99,.995)+vec2(.005,.0025)+vec2(mod(aCell.y,${COLS}.),floor(aCell.y/${COLS}.)))/vec2(${COLS}.,${ROWS}.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D tDay,tDusk; uniform float uEvening; varying vec2 u; void main(){ vec4 a=texture2D(tDay,u), b=texture2D(tDusk,u); float w=fwidth(a.a); float k=clamp((a.a-.38)/max(w,.02)+.5,0.,1.); if(k<.04) discard; vec4 c=mix(a,b,uEvening); gl_FragColor=vec4(c.rgb/max(c.a,.05),k); }` }));
    m.frustumCulled = false; return m;
  }
  return { ready, takePictures, mesh, U };
}
