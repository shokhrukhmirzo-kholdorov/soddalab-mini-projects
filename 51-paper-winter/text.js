// 3D letters
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

const fontCache = {}, glyphs = (s) => String(s).replace(/[ʻʼ`]/g, (c) => c === 'ʼ' ? '’' : '‘');
// font: gentilis | helvetiker | optimer, then _bold or _regular
export function loadFont(name = 'gentilis_bold') {
  return fontCache[name] ??= (async () => {
    const j = await fetch(new URL(`../fonts/${name}.typeface.json`, import.meta.resolve('three/addons/')));
    if (!j.ok) throw new Error('Font not found: ' + name); return new FontLoader().parse(await j.json());
  })();
}
// 3D letters: centered on (0,0), back side at z=0
export async function text3d(text, { size = 1, depth = size * .18, bevel = size * .025, name = 'gentilis_bold', mat, width = 0, smooth = 8 } = {}) {
  const g = new TextGeometry(glyphs(text), { font: await loadFont(name), size, depth, curveSegments: smooth, bevelEnabled: bevel > 0, bevelSize: bevel * .8, bevelThickness: bevel, bevelSegments: 3 });
  g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  const w = b.max.x - b.min.x; if (width && w > width) g.scale(width / w, width / w, 1);
  const m = new THREE.Mesh(g, mat || new THREE.MeshStandardMaterial({ color: 0xe8c07a, metalness: 1, roughness: .28 })); m.castShadow = m.receiveShadow = true; return m;
}
