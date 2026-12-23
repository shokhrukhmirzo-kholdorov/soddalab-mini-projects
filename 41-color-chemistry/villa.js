// Sample photo: a courtyard with a pool. A small 3D model is photographed once and the palette is computed from its pixels.
import * as THREE from 'three';
import { stone, add, archGeo, rotary, leaves } from './stone.js';

const LOW = -400;                    // stands far away from the main scene
export const VILLA_SIZE = [1024, 640];

export function buildVilla(scene, Q) {
  const G = new THREE.Group(); G.position.y = LOW; G.rotation.y = Math.PI; scene.add(G);
  const plaster = stone(0xcf6450, { dog: .30, dense: 1.1, bump: .006 }), innermost = stone(0x70503f, { dog: .3, dense: 1, bump: .003 }), white = stone(0xf0dcc4, { dog: .2, dense: 2 });
  const roofTile = stone(0xb4532f, { dog: .5, dense: 3 }), turquoise = stone(0x0c6b62, { r: .5, dog: .2, dense: 4 }), platform = stone(0xeacdb4, { dog: .22, dense: 1.4 }), yellow = stone(0xdf8d10, { r: .7, dog: .12, dense: 2 }), wood = stone(0x7a4a28, { dog: .4, dense: 5 });

  // the building: runs inwards on the left
  const B = new THREE.Group(); B.position.set(-6.3, 0, 1.2); B.rotation.y = .82; G.add(B);
  add(B, archGeo(0, 12.6, 6.1, [[2.1, 1.05, 2.1], [5.2, 1.05, 2.1], [8.3, 1.05, 2.1], [11.2, .9, 2.0]], .55), plaster);
  add(B, new THREE.BoxGeometry(12.6, 6.0, .2), innermost, 6.3, 3.0, -2.2);
  add(B, new THREE.BoxGeometry(.4, 6.1, 5), plaster, 12.5, 3.05, -2.4); add(B, new THREE.BoxGeometry(.4, 6.1, 5), plaster, .1, 3.05, -2.4);
  for (const [c, w, h] of [[2.1, 1.05, 2.1], [5.2, 1.05, 2.1], [8.3, 1.05, 2.1], [11.2, .9, 2.0]]) {
    const t = new THREE.TorusGeometry(w + .09, .085, 6, 24, Math.PI); add(B, t, white, c, h, .31);
    add(B, new THREE.BoxGeometry(1.25, 2.5, .12), turquoise, c, 1.25, -2.05); add(B, new THREE.BoxGeometry(.06, 2.5, .16), white, c, 1.25, -2.02);
    for (const q of [-1, 1]) { add(B, new THREE.BoxGeometry(.24, .13, .72), white, c + q * (w + .10), h - .02, 0); }
    for (const q of [-1, 1]) add(B, new THREE.BoxGeometry(.36, 1.35, .09), turquoise, c + q * .52, 4.75, .36);
    add(B, new THREE.BoxGeometry(.72, 1.3, .06), innermost, c, 4.75, .30); add(B, new THREE.BoxGeometry(1.7, .10, .24), white, c, 4.02, .38);
  }
  const roof = new THREE.Group(); roof.position.set(6.3, 6.15, -1.2); roof.rotation.x = .36; B.add(roof);
  const chute = new THREE.CylinderGeometry(.15, .15, 5.2, 8, 1, true, 0, Math.PI);
  for (let i = 0; i < 46; i++) { const o = add(roof, chute, roofTile, -6.75 + i * .3, .3, 0); o.rotation.set(Math.PI / 2, -Math.PI / 2, 0, 'XYZ'); }
  add(roof, new THREE.BoxGeometry(13.6, .16, 5.2), roofTile, 0, .25, 0); add(B, new THREE.BoxGeometry(13.2, .2, .5), white, 6.3, 5.98, .3);

  // terrace and pool
  add(G, new THREE.BoxGeometry(9, .4, 16), platform, -7.2, -.2, 0); add(G, new THREE.BoxGeometry(20, .4, 5), platform, 3, -.2, -8.2); add(G, new THREE.BoxGeometry(.45, .4, 11.2), platform, 6.4, -.2, -.6);
  // the water has no bottom: the reflection of the model shows from below
  const water = stone(0x006a66, { r: .10, dog: .35, dense: 1.9, bump: .03, ray: .12, props: { transparent: true, opacity: .93 } }); const S = add(G, new THREE.PlaneGeometry(9.3, 12, 1, 1), water, 1.75, -.17, -.2); S.rotation.x = -Math.PI / 2; S.castShadow = false;

  // sunbeds and parasol: yellow cloth
  for (const [x, z] of [[-3.6, .2], [-3.35, -2.0]]) {
    add(G, new THREE.BoxGeometry(.8, .1, 1.9), white, x, .34, z); add(G, new THREE.BoxGeometry(.72, .13, 1.45), yellow, x, .45, z + .2);
    const b = add(G, new THREE.BoxGeometry(.72, .12, .85), yellow, x, .74, z - .78); b.rotation.x = .85;
    for (const [a, c] of [[-.34, -.8], [.34, -.8], [-.34, .8], [.34, .8]]) add(G, new THREE.CylinderGeometry(.03, .03, .32, 6), wood, x + a, .16, z + c);
  }
  for (const [x, z, k] of [[-.2, -6.4, 1.1], [2.5, -7.0, .95]]) {
    add(G, new THREE.CylinderGeometry(.045, .045, 2.8 * k, 8), wood, x, 1.4 * k, z);
    add(G, new THREE.ConeGeometry(1.7 * k, .75 * k, 8, 1, true), yellow, x, 2.75 * k, z);
  }
  const pot = rotary([[0, 0], [.26, 0], [.42, .3], [.44, .55], [.5, .6], [.5, .68], [.42, .68], [.4, .5], [0, .5]], 20);
  for (const [x, z, k] of [[-5.0, 2.7, 1.25], [-2.9, -4.1, .8], [-1.4, -6.5, .75]]) add(G, pot, innermost, x, 0, z).scale.setScalar(k);

  // plants
  // the number of leaves does not depend on the device, so the sample palette is the same everywhere
  const T = leaves(31), n = (k) => k, green = [0x5d7a3a, 0x7c9450, 0x3e5e2c, 0x93a566], flower = [0xe85ab4, 0xf07cc6, 0xdc48a6, 0xf894d0];
  T.clump(-5.0, 2.55, 2.7, 1.35, 1.2, 1.25, n(2600), .30, green); T.clump(-2.9, 1.25, -4.1, .7, .7, .7, n(700), .22, green); T.clump(-1.4, 1.1, -6.5, .6, .65, .6, n(600), .22, green);
  const C = Math.cos(.82), Sn = Math.sin(.82), place = (s, y, d, rx, ry, k, uz) => T.clump(-6.3 + s * C + d * Sn, y, 1.2 - s * Sn + d * C, rx, ry, rx * .7, n(k), uz, r5());
  let nq = 0; const r5 = () => (nq++ % 4 === 3 ? green : flower);
  for (const [s, y, rx, ry, k] of [[.4, 5.5, 1.0, .8, 1300], [1.4, 5.9, 1.1, .55, 1100], [3.6, 4.2, .55, 1.2, 1200], [3.6, 2.9, .45, .8, 500], [3.7, 5.7, .8, .6, 800], [6.7, 5.5, .7, .7, 800], [6.8, 3.6, .45, 1.1, 700], [9.8, 4.9, .7, 1.0, 900], [9.8, 3.2, .4, .8, 400]]) place(s, y, .55, rx, ry, k, .22);
  for (const [x, z, b, e] of [[4.0, -11.2, 6.6, .62], [5.5, -12.4, 5.6, .56], [6.6, -10.8, 4.4, .5]]) { T.cypress(x, 0, z, b, e, n(1900), .42); }
  T.clump(7.3, .5, -8.4, 1.3, .9, 1.1, n(1200), .24, green); T.clump(6.4, .1, 3.4, 1.3, 1.0, 1.2, n(1500), .28, [...green, 0xf0a020]); T.clump(8.6, .2, -5.2, 1.2, .8, 1.2, n(900), .24, flower); T.clump(5.6, .25, 1.9, .95, .85, .9, n(1300), .24, flower);
  const bg = T.ready(G);

  // the reflection in the water: a flipped copy of the model seen through the surface
  const A = new THREE.Group(); A.position.set(0, LOW - .34, 0); A.rotation.y = Math.PI; A.scale.y = -1;
  const Bq = B.clone(); A.add(Bq); const bq = new THREE.InstancedMesh(bg.geometry, bg.material, bg.count); bq.instanceMatrix = bg.instanceMatrix; bq.instanceColor = bg.instanceColor; bq.frustumCulled = false; A.add(bq); scene.add(A);
  A.traverse((o) => { o.castShadow = o.receiveShadow = false; });

  // taking the photo: [w, h] bytes (sRGB), from top to bottom
  function take(renderer, dome, sun) {
    const [w, h] = VILLA_SIZE, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    const cam = new THREE.PerspectiveCamera(46, w / h, .1, 200); cam.position.set(1.5, LOW + 2.05, -8.9); cam.lookAt(.35, LOW + 1.75, 4); G.updateMatrixWorld(true); A.updateMatrixWorld(true); cam.updateMatrixWorld();
    const old = { p: sun.position.clone(), t: sun.target.position.clone(), g: dome.position.clone(), r: dome.rotation.y, background: scene.background }, sc = sun.shadow.camera, es = [sc.left, sc.right, sc.top, sc.bottom];
    sun.position.sub(sun.target.position).add(new THREE.Vector3(0, LOW, 0)); sun.target.position.set(0, LOW, 0); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    Object.assign(sc, { left: -13, right: 13, top: 13, bottom: -13 }); sc.updateProjectionMatrix(); // the shadow map has the same size on every device, so the palette does not change
    const so = sun.shadow.mapSize.x; sun.shadow.mapSize.setScalar(2048); sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.shadowMap.needsUpdate = true;
    dome.position.copy(cam.position); dome.rotation.y = Math.PI; dome.material.uniforms.uMountain.value = .20; dome.material.uniforms.uSharp.value = 1; dome.updateMatrixWorld();
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    const f = new Uint16Array(w * h * 4), out = new ImageData(w, h); renderer.readRenderTargetPixels(rt, 0, 0, w, h, f); renderer.setRenderTarget(null);
    const J = new Uint8ClampedArray(65536), D = THREE.DataUtils;
    for (let i = 0; i < 0x7c00; i++) { let x = D.fromHalfFloat(i) * 1.12; x = x > .7 ? .7 + .3 * (1 - Math.exp(-(x - .7) / .42)) : x; J[i] = 255 * (x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((h - 1 - y) * w + x) * 4, b = (y * w + x) * 4; for (let c = 0; c < 3; c++) out.data[b + c] = J[f[a + c]]; out.data[b + 3] = 255; }
    sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.mapSize.setScalar(so);
    // the scene returns to its own state and the model is freed from memory
    rt.dispose(); sun.position.copy(old.p); sun.target.position.copy(old.t); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); [sc.left, sc.right, sc.top, sc.bottom] = es; sc.updateProjectionMatrix();
    dome.position.copy(old.g); dome.rotation.y = old.r; dome.material.uniforms.uMountain.value = .35; dome.material.uniforms.uSharp.value = 0;
    scene.remove(G, A); G.traverse((o) => o.geometry?.dispose());
    const k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').putImageData(out, 0, 0);
    return k;
  }
  return { take };
}
