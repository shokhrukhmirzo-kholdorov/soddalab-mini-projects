// Observatory: arched window, oak table, old map, armillary sphere, telescope, books. The whole group moves behind the camera
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roomMat } from './material.js';

const D2 = Math.PI * 2, SY = -2.72;   // level of the table top
function mapTex(canvas) {   // map of the world copied to parchment
  const W = 1024, H = 640, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.fillStyle = '#c9a873'; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 640);
  g.addColorStop(0, '#0000');
  g.addColorStop(1, '#4a2c10cc');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  // only the coastline is taken
  const t = document.createElement('canvas');
  t.width = 960;
  t.height = 480;
  const q = t.getContext('2d', { willReadFrequently: true });
  q.drawImage(canvas, 0, 0, 960, 480);
  const d = q.getImageData(0, 0, 960, 480), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const k = Math.min(255, a[i + 1] * 1.3 + a[i + 2] * .35), l = a[i] * .16;
    a[i] = 58;
    a[i + 1] = 32;
    a[i + 2] = 14;
    a[i + 3] = Math.min(255, k + l);
  }
  q.putImageData(d, 0, 0); x.drawImage(t, 32, 80);
  x.strokeStyle = '#4a2a1066';
  x.lineWidth = 1.4;
  for (let i = 0; i <= 12; i++) {
    x.beginPath();
    x.moveTo(32 + i * 80, 80);
    x.lineTo(32 + i * 80, 560);
    x.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    x.beginPath();
    x.moveTo(32, 80 + i * 80);
    x.lineTo(992, 80 + i * 80);
    x.stroke();
  }
  x.strokeStyle = '#4a2a10'; x.lineWidth = 5; x.strokeRect(22, 70, 980, 500); x.lineWidth = 1.5; x.strokeRect(12, 60, 1000, 520);
  const s = new THREE.CanvasTexture(c); s.colorSpace = THREE.SRGBColorSpace; s.anisotropy = 8; return s;
}
export function buildRoom({ gold, canvas }) {
  const G = new THREE.Group(), L = [], O = [], C = new THREE.Color();
  const q = (g, color, kind, x = 0, y = 0, z = 0) => {
    const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count; if (x || y || z) o.translate(x, y, z); C.set(color);
    o.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [C.r, C.g, C.b][i % 3]), 3));
    o.setAttribute('aT', new THREE.Float32BufferAttribute(new Float32Array(n).fill(kind), 1));
    L.push(o);
  };
  const box = (w, h, d, color, kind, x, y, z, by = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (by) g.rotateY(by);
    q(g, color, kind, x, y, z);
  };
  const goldParts = (g, x = 0, y = 0, z = 0) => { const o = g.index ? g.toNonIndexed() : g; o.translate(x, y, z); O.push(o); };
  const tube = (r, rr, x, y, z, a = 0, b = 0) => {
    const g = new THREE.TorusGeometry(r, rr, 8, 72);
    g.rotateX(a);
    g.rotateY(b);
    goldParts(g, x, y, z);
  };
  // table: boards and edge
  for (let i = 0; i < 7; i++) box(15, .2, 1.3, [0x6b4226, 0x754a2b, 0x613a20][i % 3], 0, 0, SY - .1, 3.9 - i * 1.31);
  box(15.4, .34, .16, 0x4c2c17, 0, 0, SY - .2, -4.66);
  const map = new THREE.PlaneGeometry(6.6, 4.1);
  map.rotateX(-Math.PI / 2);
  map.rotateY(-.1);
  q(map, 0xffffff, 4, 0, SY + .008, .5);
  // wall and arches: the middle arch is open, latticed windows at the sides
  const Z = -7.2, dev = new THREE.Shape();
  dev.moveTo(-15, -6);
  dev.lineTo(15, -6);
  dev.lineTo(15, 10);
  dev.lineTo(-15, 10);
  dev.closePath();
  const smoothArch = (x, w, y0, y1) => {
    const h = new THREE.Path();
    h.moveTo(x - w, y0);
    h.lineTo(x - w, y1);
    h.absarc(x, y1, w, Math.PI, 0, true);
    h.lineTo(x + w, y0);
    h.closePath();
    dev.holes.push(h);
  };
  smoothArch(0, 4.3, -3.4, 1.6); smoothArch(-8, 2.6, -2.6, 1.6); smoothArch(8, 2.6, -2.6, 1.6);
  q(new THREE.ExtrudeGeometry(dev, { depth: .8, bevelEnabled: false, curveSegments: 40 }), 0x3a3340, 2, 0, 0, Z - .4);
  const arc = (x, w, y0, y1, r, color) => {
    const K = new THREE.CurvePath(), p = [];
    for (let i = 0; i <= 40; i++) {
      const a = Math.PI - i / 40 * Math.PI;
      p.push(new THREE.Vector3(x + Math.cos(a) * w, y1 + Math.sin(a) * w, 0));
    }
    p.unshift(new THREE.Vector3(x - w, y0, 0), new THREE.Vector3(x - w, (y0 + y1) / 2, 0));
    p.push(new THREE.Vector3(x + w, (y0 + y1) / 2, 0), new THREE.Vector3(x + w, y0, 0));
    K.closed = false;
    q(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), 90, r, 8), color, 0, 0, 0, Z + .45);
  };
  arc(0, 4.35, -3.4, 1.6, .2, 0x3e2616); arc(0, 4.72, -3.4, 1.6, .1, 0x5a3a22);
  for (const s of [-1, 1]) {
    arc(8 * s, 2.62, -2.6, 1.6, .16, 0x3e2616);
    for (let i = -1; i <= 1; i++) box(.12, 7, .14, 0x33201a, 0, 8 * s + i * 1.28, .6, Z);
    for (let i = 0; i < 4; i++) box(5.2, .12, .14, 0x33201a, 0, 8 * s, -1.4 + i * 1.45, Z);
    for (const d of [5.05, 5.35]) q(new THREE.CylinderGeometry(.17, .2, 9, 18), 0x6a5a4c, 2, d * s, -1.2, Z + .62);
    box(1, .4, .8, 0x74624f, 2, 5.2 * s, 3.4, Z + .6);
  }
  box(9.4, .35, 1.2, 0x6a5a4c, 2, 0, -3.5, Z + .3);
  // armillary sphere (left)
  const ax = -3.55, ay = -.15, az = -1.7;
  goldParts(new THREE.LatheGeometry([[0, 0], [.95, 0], [.98, .06], [.9, .14], [.62, .2], [.56, .32], [.22, .42], [.12, .6], [.17, .74], [.09, .86], [.08, 1.32], [.15, 1.4], [0, 1.44]].map(([a, b]) => new THREE.Vector2(a, b)), 48), ax, SY, az);
  tube(1.16, .045, ax, ay, az, Math.PI / 2 + .3, 0);
  tube(1.08, .035, ax, ay, az, 0, .5);
  tube(1.02, .03, ax, ay, az, 0, 2.1);
  tube(.94, .026, ax, ay, az, 1.1, .4);
  tube(1.42, .055, ax, ay, az, Math.PI / 2 - .32, .2);
  // telescope (right): tripod and a stepped tube
  const tx = 3.7, tz = -1.9, ty = .15, yo = new THREE.Vector3(-.80, .40, .1).normalize(), qt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), yo);
  const reed = (r0, r1, a, b) => {
    const g = new THREE.CylinderGeometry(r1, r0, b - a, 32);
    g.translate(0, (a + b) / 2, 0);
    g.applyQuaternion(qt);
    goldParts(g, tx, ty, tz);
  };
  reed(.27, .27, .2, 1.25);
  reed(.32, .32, 1.2, 1.46);
  reed(.3, .3, .1, .22);
  reed(.2, .2, -.7, .14);
  reed(.23, .23, -.78, -.66);
  reed(.13, .13, -1.2, -.7);
  reed(.17, .17, -1.32, -1.18);
  goldParts(new THREE.SphereGeometry(.17, 20, 14), tx, ty - .3, tz);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * D2 + .4, p = new THREE.Vector3(tx, ty - .35, tz), e = new THREE.Vector3(tx + Math.cos(a) * .95, SY, tz + Math.sin(a) * .8), d = e.clone().sub(p), g = new THREE.CylinderGeometry(.055, .045, d.length(), 10);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    goldParts(g, (p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2);
  }
  // books
  const book = (x, y, z, w, d, h, b, color) => {
    const c = Math.cos(b), s = Math.sin(b), j = (X, Zz) => [x + X * c + Zz * s, z - X * s + Zz * c];
    box(w, .035, d, color, 1, x, y + .018, z, b);
    box(w, .035, d, color, 1, x, y + h - .018, z, b);
    box(w - .08, h - .06, d - .1, 0xd9c49a, 3, x, y + h / 2, z, b);
    const [kx, kz] = j(-w / 2 + .02, 0);
    box(.05, h, d, color, 1, kx, y + h / 2, kz, b);
    for (const u of [-.32, .32]) {
      const [lx, lz] = j(-w / 2 - .006, u * d), g = new THREE.BoxGeometry(.02, h * .96, .05);
      g.rotateY(b);
      goldParts(g, lx, y + h / 2, lz);
    }
  };
  book(3.15, SY, .75, 1.35, 1.0, .24, -.35, 0x4a1f1a);
  book(3.95, SY, -.4, 1.5, 1.05, .28, .2, 0x2a2018);
  book(3.9, SY + .28, -.42, 1.35, .95, .22, .34, 0x1f3040);
  // compass and magnifier
  tube(.34, .03, -2.5, SY + .04, 1.7, Math.PI / 2, 0);
  {
    const g = new THREE.CylinderGeometry(.035, .045, .8, 12);
    g.rotateZ(Math.PI / 2);
    g.rotateY(.5);
    goldParts(g, -3.12, SY + .05, 2.04);
  }
  tube(2.2, .03, .1, SY + .035, .2, Math.PI / 2, 0);
  const x = new THREE.Mesh(mergeGeometries(L.map((g) => {
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aT'].includes(n)) g.deleteAttribute(n);
    return g;
  })), roomMat(mapTex(canvas)));
  const o = new THREE.Mesh(mergeGeometries(O), gold), sh = new THREE.Mesh(new THREE.SphereGeometry(.42, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  sh.position.set(ax, ay, az);
  for (const m of [x, o]) m.castShadow = m.receiveShadow = true;
  G.add(x, o, sh);
  return { G, bulb: new THREE.Vector3(ax, ay, az), globe: sh, SY };
}
