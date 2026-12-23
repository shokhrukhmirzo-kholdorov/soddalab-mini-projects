// Parcel lockers: 3x4 with a screen in the middle. Free ones are ajar, the chosen one opens fully
import * as THREE from 'three';
import { mat, rayMat, part, unite, mesh, box, crossSectionSoft } from './materials.js';
import { LOCKER } from './data.js';

export const KW = 1.30, KH = 1.04, MY = 0x78bea6, WHITE = 0xfcf5f0, OLD = .02;
export const lockerPlace = (i) => { const { c, r } = LOCKER[i]; return [(c - 1) * KW, .42 + (3 - r + .5) * KH]; };
const EW = KW - .05, EH = KH - .05;

export function buildLocker(marble, labels) {
  const G = new THREE.Group(), W = 3 * KW, H = 4 * KH, face = new THREE.Shape(crossSectionSoft(W + .22, H + .30, .22, 8).map(([x, y]) => new THREE.Vector2(x, y + .42 + H / 2)));
  const layer = [...LOCKER.map((_, i) => lockerPlace(i)), [0, .42 + 2.5 * KH]];
  for (const [x, y] of layer) { const h = new THREE.Path(), a = EW / 2 - .035, b = EH / 2 - .035; h.moveTo(x - a, y - b); h.lineTo(x - a, y + b); h.lineTo(x + a, y + b); h.lineTo(x + a, y - b); h.closePath(); face.holes.push(h); }
  const body = [part(new THREE.ExtrudeGeometry(face, { depth: .10, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -.12), 0x68ad96)], inside = [], ray = [];
  for (const [x, y] of layer) { const a = EW - .05, b = EH - .05, d = 1.12, z = -.02 - d / 2;   // inside of a locker
    for (const [w, h, p, r] of [[a, d, [x, y - b / 2, z], [-Math.PI / 2, 0, 0]], [a, d, [x, y + b / 2, z], [Math.PI / 2, 0, 0]], [d, b, [x - a / 2, y, z], [0, Math.PI / 2, 0]], [d, b, [x + a / 2, y, z], [0, -Math.PI / 2, 0]], [a, b, [x, y, z - d / 2], [0, 0, 0]]]) inside.push(part(new THREE.PlaneGeometry(w, h), 0xe9cfb2, { p, r }));
  }
  // marble casing
  const clay = new THREE.Shape(crossSectionSoft(W + .86, H + 1.0, .5, 10).map(([x, y]) => new THREE.Vector2(x, y + (H + 1.0) / 2 - .06))), pierce = new THREE.Path(crossSectionSoft(W + .20, H + .28, .22, 8).map(([x, y]) => new THREE.Vector2(x, y + .42 + H / 2)).reverse()); clay.holes.push(pierce);
  const gg = new THREE.ExtrudeGeometry(clay, { depth: .46, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }).translate(0, 0, -.32), back = box(W + .8, H + .9, 1.05, .2).translate(0, (H + .9) / 2, -.86 - .4);
  G.add(mesh(unite([part(gg, WHITE), part(back, WHITE)]), marble), mesh(unite(body), mat('plain', { r: .42 })), mesh(unite(inside), mat('plain', { r: .55 })));
  ray.push(part(box(W - .5, .05, .05, .02), 0xffd49a, { k: 2.4, p: [0, .42 + H + .19, .12] }));

  // the screen in the middle
  const ty = .42 + 2.5 * KH, em = [part(box(EW, EH, .06, .05, 3), MY, { p: [0, ty, 0] }), part(box(.56, .74, .05, .05, 3), 0xf4e6d8, { p: [0, ty, .035] })]; ray.push(part(box(.42, .42, .02, .03), 0xffe3bd, { k: 1.25, p: [0, ty + .10, .065] })); em.push(part(box(.34, .05, .03, .02), 0x8b7564, { p: [0, ty - .24, .065] }));
  G.add(mesh(unite(em), mat('plain', { r: .4 }))); const Nm = rayMat(); G.add(mesh(unite(ray), Nm, false));

  // doors: they turn on hinges at the left edge
  const em1 = mat('plain', { r: .36 }), metal = mat('plain', { r: .3, m: 1 }), eg = unite([part(box(EW, EH, .06, .045, 3), MY, { p: [EW / 2, 0, 0] }), part(box(EW - .16, EH - .16, .02, .04, 2), 0x70b59d, { p: [EW / 2, 0, -.035] }), part(box(.05, .20, .05, .02), 0xb8efdf, { p: [EW - .12, 0, .045] })]);
  const og = unite([-1, 1].flatMap((s) => [part(new THREE.CylinderGeometry(.026, .026, .16, 12), 0x8a837c, { p: [.0, s * .3, -.03] }), part(box(.09, .13, .012, .004), 0x9c958d, { p: [.05, s * .3, -.048] })]));
  const led = [new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.2, 1.6) }), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, .30, .12) })], lg = new THREE.CircleGeometry(.032, 16), lampGeo = unite([part(box(.62, .035, .12, .015), 0xffe2b4, { k: 1 })]);
  const E = LOCKER.map((k, i) => {
    const [x, y] = lockerPlace(i), g = new THREE.Group(); g.position.set(x - EW / 2, y, .012); g.add(mesh(eg, em1), mesh(og, metal));
    const r = new THREE.Mesh(labels.geo(k.n), labels.mat); r.scale.set(.24, .26, 1); r.position.set(.17, EH / 2 - .17, .033); g.add(r); const l = new THREE.Mesh(lg, led[k.taken ? 1 : 0]); l.position.set(EW - .12, EH / 2 - .14, .033); g.add(l);
    const cm = new THREE.MeshBasicMaterial({ vertexColors: true }), c = new THREE.Mesh(lampGeo, cm); c.position.set(x, y + EH / 2 - .055, -.42); G.add(c, g); return { g, cm, x, y, w: EW, h: EH };
  });
  return { G, E, update(open) { E.forEach((e, i) => { const q = open[i], base = LOCKER[i].taken ? 0 : .10; e.g.rotation.y = -(base + (1.92 - base) * q); e.cm.color.setScalar(LOCKER[i].taken ? .05 : .5 + 2.2 * q); }); } };
}

// ---------- numbers and the name: one small texture ----------
export function buildLabels(title) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d'), place = {}; x.fillStyle = '#0e4a3d'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 74px "Segoe UI", Roboto, sans-serif';
  LOCKER.forEach((k, i) => { const a = i % 6 * 85, b = Math.floor(i / 6) * 96; x.fillText(k.n, a + 42, b + 50); place[k.n] = [a, b, 85, 96]; });
  x.fillStyle = '#fff6e6'; x.font = '700 62px "Segoe UI", Roboto, sans-serif'; x.letterSpacing = '6px'; const w = x.measureText(title).width; x.save(); x.translate(256, 262); if (w > 490) x.scale(490 / w, 1); x.fillText(title, 0, 0); x.restore(); place.title = [0, 215, 512, 93];
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  return { mat: m, geo(n) { const [a, b, w2, h] = place[n], g = new THREE.PlaneGeometry(1, 1), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (a + u.getX(i) * w2) / 512, 1 - (b + (1 - u.getY(i)) * h) / 320); return g; } };
}
