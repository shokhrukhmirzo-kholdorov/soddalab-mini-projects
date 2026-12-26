// Satin ribbons that float in the air: rebuilt from their center line on every frame
import * as THREE from 'three';
const P0 = new THREE.Vector3(), B0 = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), A = new THREE.Vector3();
export class Ribbon extends THREE.Mesh {
  constructor(mat, width = .3, n = 80, m = 6) {
    const g = new THREE.PlaneGeometry(1, 1, m, n); super(g, mat); Object.assign(this, { width, n, m, frustumCulled: false, castShadow: true, receiveShadow: true });
    this.C = Array.from({ length: n + 1 }, () => new THREE.Vector3()); this.B = Array.from({ length: n + 1 }, () => new THREE.Vector3()); this.K = new Float32Array(n + 1);
  }
  // f(u, center, crosswise) -> width factor (1 when nothing is returned)
  update(f, s0 = 0) {
    const { n, m, C, B, K, width } = this, g = this.geometry, P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv; let s = s0;
    for (let i = 0; i <= n; i++) { K[i] = f(i / n, C[i], B[i]) ?? 1; }
    for (let i = 0; i <= n; i++) {
      T.subVectors(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)]); if (T.lengthSq() < 1e-10) T.set(0, 1, 0); T.normalize();
      B0.copy(B[i]).addScaledVector(T, -B[i].dot(T)).normalize(); N.crossVectors(T, B0); if (i) s += C[i].distanceTo(C[i - 1]);
      for (let j = 0; j <= m; j++) { const a = j / m * 2 - 1, k = i * (m + 1) + j, e = width * K[i];
        P0.copy(C[i]).addScaledVector(B0, a * e / 2).addScaledVector(N, (1 - a * a) * e * .09); P.setXYZ(k, P0.x, P0.y, P0.z);
        A.copy(N).addScaledVector(B0, a * .36).normalize(); Q.setXYZ(k, A.x, A.y, A.z); U.setXY(k, a * .5 + .5, s); }
    }
    P.needsUpdate = Q.needsUpdate = U.needsUpdate = true;
  }
}
