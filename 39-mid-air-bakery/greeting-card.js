// Greeting card: the text is fitted to the card, a long word is hyphenated
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { BOX, FAST, marks } from './data.js';
import { OPENED } from './box.js';

const W = 1024, H = 660, CH = 56;
export function wrap(x, text, breadth) {   // word by word; a word that does not fit is split by letters
  const L = []; let q = '';
  for (let so of text.split(/\s+/).filter(Boolean)) {
    const y = q ? q + ' ' + so : so; if (x.measureText(y).width <= breadth) { q = y; continue; }
    if (q) { L.push(q); q = ''; }
    while (marks(so).length > 1 && x.measureText(so).width > breadth) {
      const B = marks(so); let k = B.length - 1, n = B.slice(0, k).join('').length;   // never split inside an emoji
      while (k > 1 && x.measureText(so.slice(0, n) + '-').width > breadth) n -= B[--k].length; if (/\p{L}$/u.test(so.slice(0, n))) L.push(so.slice(0, n) + '-'); else L.push(so.slice(0, n)); so = so.slice(n);
    }
    q = so;
  }
  if (q) L.push(q); return L;
}
export function buildGreetingCard(anisotropy) {
  const k = document.createElement('canvas');
  k.width = W;
  k.height = H;
  const x = k.getContext('2d'), t = new THREE.CanvasTexture(k);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  const font = (n) => `italic 700 ${n}px "Palatino Linotype","Book Antiqua",Palatino,Georgia,serif`; let before = null;
  const draw = (m) => {
    if (m === before) return; before = m; x.fillStyle = '#fbeadb'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#b98240';
    x.lineWidth = 5;
    const a = 34, c = 34;
    x.beginPath();
    x.moveTo(a + c, a);
    x.lineTo(W - a - c, a);
    x.arc(W - a, a, c, Math.PI, Math.PI / 2, true);
    x.lineTo(W - a, H - a - c);
    x.arc(W - a, H - a, c, -Math.PI / 2, Math.PI, true);
    x.lineTo(a + c, H - a);
    x.arc(a, H - a, c, 0, -Math.PI / 2, true);
    x.lineTo(a, a + c);
    x.arc(a, a, c, Math.PI / 2, 0, true);
    x.closePath();
    x.stroke();
    g.dimension = 0; g.row = []; g.fits = true;
    if (m.trim()) {
      let n = 142, L;
      for (; n >= 58; n -= 4) {
        x.font = font(n); L = wrap(x, m, W - 2 * CH); if (L.length * n * 1.16 <= H - 2 * 62 && (n < 80 || !L.some((l) => l.endsWith('-')))) break;
      }
      x.font = font(n);
      x.fillStyle = '#2c0611';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const y0 = H / 2 - (L.length - 1) * n * .58;
      L.forEach((l, i) => x.fillText(l, W / 2, y0 + i * n * 1.16));
      g.dimension = n;
      g.row = L;
      g.fits = L.every((l) => x.measureText(l).width <= W - 2 * CH + 1) && L.length * n * 1.16 <= H - 100;
    }
    t.needsUpdate = true;
  };
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 }),
    g = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.36 * H / W, .018), m);
  g.castShadow = true;
  g.geometry.attributes.uv.array.fill(.02, 0, 32);   // the side edges have the color of the paper
  draw('');
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), e = new THREE.Euler(), A = new THREE.Vector3(),
    B = new THREE.Vector3(), innerQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  // c 0..1: flies in; l 0..1: sticks to the inside of the lid; o: how far the lid is open; J: the place in the air
  g.update = ({ c, l, o, text, clock, J }) => {
    draw(text); g.visible = c > .004; if (!g.visible) return; const c1 = ease(0, 1, c), l1 = ease(0, 1, l);
    A.set(J.x, J.y + .035 * Math.sin(clock * FAST(7)), J.z).add(B.set(J.dx * (1 - c1), J.dy * (1 - c1), 0));
    qA.setFromEuler(e.set(J.rx, J.ry + .04 * Math.sin(clock * FAST(5)), J.rz + (1 - c1) * .8));
    const b = -OPENED * o, y = BOX.lid - .07 - .02, z = J.lz;
    B.set(0, y * Math.cos(b) - z * Math.sin(b) + BOX.h, y * Math.sin(b) + z * Math.cos(b) - BOX.d / 2);
    qB.setFromEuler(e.set(b, 0, 0)).multiply(innerQ);
    g.position.lerpVectors(A, B, l1);
    g.position.z += Math.sin(l1 * Math.PI) * .35;
    g.position.y += Math.sin(l1 * Math.PI) * .95;
    g.quaternion.slerpQuaternions(qA, qB, l1);
    g.scale.setScalar(lerp(J.s, J.sl, l1));
  };
  return g;
}
