// Round table: marble and glass top, brass border and a ring with carved curls
import * as THREE from 'three';
import { tableMat, brassMat } from './materials.js';
import { TABLE } from './sizes.js';

function curl() {   // repeating carving of twigs and curls. R: brass relief
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256); x.lineCap = 'round';
  const draw = (w, color) => {
    x.strokeStyle = x.fillStyle = color; x.lineWidth = w;
    for (const s of [-512, 0, 512]) for (const [o, e] of [[0, 1], [256, -1]]) {
      x.save(); x.translate(s + o + 128, 128); x.scale(1, e);
      x.beginPath(); x.moveTo(-128, 0); x.bezierCurveTo(-90, -110, 40, -110, 62, -20); x.bezierCurveTo(70, 40, -10, 60, -26, 8); x.bezierCurveTo(-32, -28, 22, -34, 20, -2); x.stroke();
      x.beginPath(); x.moveTo(20, -78); x.bezierCurveTo(70, -118, 118, -78, 128, 0); x.stroke(); x.beginPath(); x.moveTo(-96, -52); x.bezierCurveTo(-120, -110, -70, -122, -58, -92); x.stroke(); x.beginPath(); x.moveTo(-100, -34); x.bezierCurveTo(-60, 10, -76, 70, -100, 84); x.bezierCurveTo(-122, 92, -124, 62, -106, 60); x.stroke();
      for (const [a, b, q] of [[70, 40, .6], [44, 78, 1.2], [6, 92, 1.7], [-52, 82, 2.2]]) { x.save(); x.translate(a, b); x.rotate(q); x.beginPath(); x.ellipse(10, 0, 17 + w * .3, 5 + w * .35, 0, 0, 7); x.fill(); x.restore(); }
      x.restore();
    }
  };
  draw(17, '#777'); draw(9, '#fff'); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function buildTable(brass) {
  const G = new THREE.Group(), u = { uGlass: { value: 0 }, uTint: { value: 0 }, uReflection: { value: new THREE.Color(0) } };
  const tableTop = new THREE.RingGeometry(1.05, TABLE, 128, 6); tableTop.rotateX(-Math.PI / 2); const m = tableMat(u), t = new THREE.Mesh(tableTop, m); t.receiveShadow = true; t.renderOrder = 2; G.add(t);
  const middle = new THREE.Mesh(new THREE.CircleGeometry(1.055, 64).rotateX(-Math.PI / 2), m); middle.receiveShadow = true; middle.renderOrder = 2; G.add(middle);   // hidden while the socket is open: the sheet covers it
  const lat = (pr, mat, seg = 160) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(...p)), seg), mat); o.receiveShadow = true; G.add(o); return o; };
  // ring with curls
  const g = new THREE.RingGeometry(TABLE + .10, TABLE + .82, 200, 1), p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.floor(i / 201) ? 1 : 0; q.setXY(i, (i % 201) / 200 * 26, a); } g.rotateX(-Math.PI / 2);
  const hm = brassMat({ color: 0xffffff, r: .4, variety: 2, map: curl() });
  const h = new THREE.Mesh(g, hm); h.position.y = .012; h.receiveShadow = true; G.add(h);
  const S = TABLE; lat([[S - .02, .0], [S, .035], [S + .05, .05], [S + .10, .035], [S + .115, .0]], brass); lat([[S + .80, .0], [S + .815, .05], [S + .88, .075], [S + .95, .05], [S + .99, -.03], [S + .96, -.12], [S + .88, -.18], [S + .92, -.26], [S + .8, -.36], [S + .4, -.5]], brass);
  G.userData = { u, middle }; return G;
}
export { brassMat };
