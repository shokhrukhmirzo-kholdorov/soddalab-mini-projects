// The label on the box: parcel code and barcode (drawn on a canvas)
import * as THREE from 'three';
import { barcode } from './barcode.js';

const W = 640, h = 320, BREADTH = 1.3;

export function buildTag({ M, flapSet, tiny }) {
  const k = document.createElement('canvas'); k.width = W; k.height = h;
  const c = k.getContext('2d'), tex = new THREE.CanvasTexture(k); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .72 }), g = new THREE.PlaneGeometry(BREADTH, BREADTH * h / W);
  const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.position.set(1.12, .47, .004); o.rotation.z = -.03;
  flapSet.T[0].joint[2].add(o);

  // its copy on the tiny box: at its place in the closed state
  flapSet.closed(); flapSet.group.updateMatrixWorld(true); o.updateWorldMatrix(true, false);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
  m.applyMatrix4(new THREE.Matrix4().copy(flapSet.group.matrixWorld).invert().multiply(o.matrixWorld)); tiny.add(m);

  return {
    write(code) {
      c.fillStyle = '#f3ead6'; c.fillRect(0, 0, W, h);
      c.fillStyle = '#c9570c'; c.fillRect(0, 0, W, 34); c.fillStyle = '#0a7476'; c.fillRect(0, 34, W, 8);
      c.fillStyle = '#24170d'; c.textBaseline = 'alphabetic';
      c.font = '600 34px "Segoe UI", system-ui, sans-serif'; c.fillText(M.code, 34, 96);
      c.font = '700 96px Bahnschrift, "DIN Alternate", "Roboto Condensed", "Segoe UI", sans-serif'; c.fillText(code, 30, 186);
      const { r, breadth } = barcode(code), q = (W - 68) / breadth;
      for (const [x, w] of r) c.fillRect(34 + x * q, 210, w * q, 80);
      c.strokeStyle = '#24170d'; c.lineWidth = 3; c.strokeRect(6, 6, W - 12, h - 12); tex.needsUpdate = true;
    },
  };
}
