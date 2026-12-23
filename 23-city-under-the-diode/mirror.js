// A flat mirror for the wet board: the scene is mirrored about y = 0 and drawn at a small size
import * as THREE from 'three';
import { U } from './materials.js';

export function buildMirror(Q) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }), cam = new THREE.PerspectiveCamera();
  const S = new THREE.Matrix4().makeScale(1, -1, 1), F = new THREE.Matrix4().makeScale(-1, 1, 1), B = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  cam.matrixAutoUpdate = false;
  U.tMirror.value = rt.texture;
  return {
    resize(w, h) {
      const k = Q.low ? .34 : .42;
      rt.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
      U.uMirrorR.value.set(1 / rt.width, 1 / rt.height);
    },
    draw(renderer, camera, scene, hide) {
      cam.matrixWorld.copy(S).multiply(camera.matrixWorld).multiply(F);
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.projectionMatrix.copy(camera.projectionMatrix);
      cam.projectionMatrix.elements[8] *= -1;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      cam.matrixWorldAutoUpdate = false;
      U.uMirrorM.value.copy(B).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const old = hide.map((o) => o.visible);
      hide.forEach((o) => { o.visible = false; });
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      hide.forEach((o, i) => { o.visible = old[i]; });
    },
  };
}
