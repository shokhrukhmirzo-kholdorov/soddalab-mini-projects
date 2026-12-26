// Moves an object that passes in front of the form or the banner behind it, along the line of sight: its place and size on the screen stay the same, and it does not cover the text
import * as THREE from 'three';
const a = new THREE.Vector3(), c = new THREE.Vector3(), smooth = THREE.MathUtils.smoothstep;
// l: { x, y, d }: center of the form or the banner in camera space, { hx, hy }: half size, k: strength (0..1). Returns a factor for the scale
export function behindBanner(p, camera, l) {
  if (!l || l.k <= 0) return 1;
  a.copy(p).applyMatrix4(camera.matrixWorldInverse); const d = -a.z, D = l.d + .5; if (d <= .05 || d >= D) return 1;
  const q = Math.max(Math.abs(a.x / d * l.d - l.x) - l.hx, Math.abs(a.y / d * l.d - l.y) - l.hy), w = l.k * (1 - smooth(q, 0, .5)); if (w <= 0) return 1;
  const f = 1 + (D / d - 1) * w; c.setFromMatrixPosition(camera.matrixWorld); p.sub(c).multiplyScalar(f).add(c); return f;
}
