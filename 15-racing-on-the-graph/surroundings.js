// Surroundings for reflections: a foggy winter sky, white ground, a low sun and side light
import * as THREE from 'three';
export function environment(stage, card) {
  const g = new THREE.SphereGeometry(20, 32, 24), c = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20, u = Math.max(0, y), d = Math.max(0, -y); const k = y > 0 ? .95 - .45 * Math.pow(u, .5) : .55 - .25 * Math.pow(d, .5); c.set([k * .88, k * .95, k * 1.08], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  card(7, 4, 0xfff0dc, 9, 5, 9, 13); card(26, 1.4, 0xffffff, 2.6, 0, 3.2, 16); card(10, 5, 0xe8f0ff, 3.2, -3, 15, -3); card(26, 5, 0x39424f, .8, 0, 2.6, -17); card(5, 5, 0x39424f, .8, 17, 2.2, 0); card(5, 5, 0x39424f, .8, -17, 2.2, 0);
}
