// Golden envelope: thick gilded sheet, folded edges, a gear wheel as a seal, a calendar sheet inside
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gearWheel } from './mechanism.js';

const W = 1.5, H = 1.02;
export function buildEnvelope({ gold, open, lang }) {
  const G = new THREE.Group(), rowsNow = (n, thick = .012) => {
    const s = new THREE.Shape(n.map(([a, b]) => new THREE.Vector2(a, b)));
    return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2 });
  };
  const w = W / 2, h = H / 2, L = [rowsNow([[-w, -h], [w, -h], [w, h], [-w, h]])];
  const old = [rowsNow([[-w, -h], [-w, h], [-.04, -.02]]).translate(0, 0, .055), rowsNow([[w, h], [w, -h], [.04, -.02]]).translate(0, 0, .055), rowsNow([[-w, -h], [w, -h], [.05, .10], [-.05, .10]]).translate(0, 0, .072)];
  const mesh = (g, m, o = G) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; o.add(x); return x; };
  mesh(mergeGeometries([...L, ...old]), gold);
  // flap: folds along the upper edge
  const lid = new THREE.Group(); lid.position.set(0, h, .098); G.add(lid);
  mesh(rowsNow([[-w, 0], [-.09, -H * .60], [0, -H * .65], [.09, -H * .60], [w, 0]]), gold, lid);
  const seal = new THREE.Group(); seal.position.set(0, -H * .54, .03); lid.add(seal);
  const teeth = mesh(gearWheel(16, { m: .02, thick: .035, spokes: 6, hub: .055 }), open, seal);
  mesh(new THREE.CylinderGeometry(.06, .07, .05, 24).rotateX(Math.PI / 2), gold, seal).position.z = .02;
  // calendar sheet
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 352;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const letter = mesh(new THREE.PlaneGeometry(W * .88, H * .88), new THREE.MeshStandardMaterial({ map: t, roughness: .8, side: THREE.DoubleSide }));
  letter.position.z = .034;
  let previous = '';
  return { G, seal, write(meetingDate, clocks) {
    const k = meetingDate + clocks; if (k === previous) return; previous = k;
    const x = c.getContext('2d'), f = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", Arial, sans-serif';
    x.fillStyle = '#fbf5e6';
    x.fillRect(0, 0, 512, 352);
    x.fillStyle = '#167a48';
    x.fillRect(0, 0, 512, 74);
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `600 38px ${f}`;
    x.fillText(meetingDate, 256, 39);
    x.fillStyle = '#16233d';
    x.font = `700 92px ${f}`;
    x.fillText(clocks, 256, 158);
    x.font = `500 34px ${f}`;
    x.fillStyle = '#5a5140';
    x.fillText(lang === 'en' ? 'Tashkent time' : 'Toshkent vaqti', 256, 238);
    t.needsUpdate = true;
  }, update({ open: o, exit, turn }) {   // open: how far the flap is open, exit: how far the sheet is out
    lid.rotation.x = -Math.PI * 1.07 * o;
    lid.position.z = .098 - .09 * o;
    letter.position.y = .02 + H * .66 * exit;
    letter.position.z = .034;
    teeth.rotation.z = turn;
  } };
}
