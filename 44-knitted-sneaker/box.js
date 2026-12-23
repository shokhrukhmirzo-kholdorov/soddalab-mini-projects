// Shoe box: thin walls, the lid opens at its back edge
import * as THREE from 'three';
import { softBox } from './hall.js';

export const BOX = { w: 3.3, d: 2.46, h: .92, q: .045 }, LID = .30;
export function buildBox(cream) {
  const { w, d, h, q } = BOX, G = new THREE.Group(), R = [.80, .69, .575], inside = [.86, .75, .62],
    add = (parent, g, x, y, z) => { const o = new THREE.Mesh(g, cream); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o);
      return o; };
  add(G, softBox(w, q, d, .012, inside), 0, q / 2 + .003, 0);
  for (const s of [-1, 1]) { add(G, softBox(w, h, q, .012, R), 0, h / 2, s * (d - q) / 2);
    add(G, softBox(q, h, d - 2 * q, .012, R), s * (w - q) / 2, h / 2, 0); }
  const lid = new THREE.Group(), W = w + .035, D = d + .035; lid.position.set(0, h + .006, -d / 2 - .01); G.add(lid);
  add(lid, softBox(W + 2 * q, q, D + 2 * q, .012, R), 0, q / 2, d / 2 + .01);
  for (const s of [-1, 1]) { add(lid, softBox(q, LID, D + 2 * q, .012, R), s * (W + q) / 2, -LID / 2, d / 2 + .01); }
  add(lid, softBox(W, LID, q, .012, R), 0, -LID / 2, d / 2 + .01 + (D + q) / 2);
  add(lid, softBox(W, LID * .16, q, .012, R), 0, -LID * .08, d / 2 + .01 - (D + q) / 2);
  // the thin paper inside
  const g = new THREE.PlaneGeometry(w - 2 * q - .02, d - 2 * q - .02, 60, 36);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i),
    y = .035 * Math.sin(x * 9 + Math.sin(z * 7) * 1.5) + .03 * Math.sin(z * 13 + x * 3) + .16; p.setY(i, y); const s = .8 + (y - .16) * 2.4;
    c[i * 3] = .97 * s; c[i * 3 + 1] = .93 * s; c[i * 3 + 2] = .85 * s; } g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  add(G, g, 0, 0, 0);
  G.openUp = (k) => { lid.rotation.x = -k * 1.95; };
  return G;
}
export const BOX_BOTTOM = .215;
