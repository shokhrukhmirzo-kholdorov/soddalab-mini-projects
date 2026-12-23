// The hero: headphones in orange leather. Center 0, about 2 high, cushions below
import * as THREE from 'three';
import { mat, part, unite, mesh, box, crossSectionPath, crossSectionSoft } from './materials.js';

const LEATHER = 0xdb6230, LEATHER2 = 0xcf5626, COPPER = 0xe08450, CHAMPAGNE = 0xe3cdb0;

// one ear cup: its axis runs along x, +x is the outer side
function cup() {
  const lathe = (p, n = 56) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n).rotateZ(-Math.PI / 2);
  const cushion = []; const R = .335, a = .125, b = .17;                                   // cushion: a superellipse ring
  for (let i = 0; i <= 30; i++) { const t = i / 30 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = .72; cushion.push([R + a * Math.sign(c) * Math.abs(c) ** e, -.17 + b * Math.sign(s) * Math.abs(s) ** e]); }
  const y = lathe(cushion.reverse(), 72); { const u = y.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.5, u.getY(i) * .62); }
  const textile = lathe([[0, -.09], [.12, -.095], [.225, -.115]], 40);
  const casing = [[.30, -.02], [.43, -.01], [.447, .012], [.45, .05], [.447, .085], [.43, .12], [.415, .135]], lab = [[.415, .135], [.418, .165], [.405, .182], [.385, .185], [.372, .176], [.366, .165]], disk = [[.366, .165], [.35, .172], [.2, .178], [0, .18]];
  return {
    leather: [part(y, LEATHER2), part(textile, 0xb04a20)],
    copper: [part(lathe(casing), 0xd26a38), part(lathe(disk), COPPER)],
    metal: [part(lathe(lab), 0xf0a674), part(lathe([[.452, .055], [.462, .062], [.462, .075], [.452, .082]]), CHAMPAGNE)],
  };
}

export function buildHeadphones() {
  const G = new THREE.Group(), leather = [], copper = [], metal = [], black = [];
  // headband: thick leather with a soft layer inside
  const arc = (a0, a1, rx, ry, y0) => (u, o) => { const a = a0 + (a1 - a0) * u; return o.set(Math.cos(a) * rx, y0 + Math.sin(a) * ry, 0); };
  const A0 = .09 * Math.PI, A1 = .91 * Math.PI;
  const ribbon = crossSectionPath(arc(A0, A1, .80, .90, .10), 72, crossSectionSoft(.36, .135, .06), (u) => .86 + .14 * Math.sin(u * Math.PI) ** .5);
  { const u = ribbon.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .9, u.getY(i) * .9); }
  leather.push(part(ribbon, LEATHER));
  const innermost = crossSectionPath(arc(.2 * Math.PI, .8 * Math.PI, .725, .815, .10), 60, crossSectionSoft(.29, .10, .05), (u) => Math.min(1, .35 + 3.2 * Math.sin(u * Math.PI)));
  { const u = innermost.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .8, u.getY(i)); } leather.push(part(innermost, LEATHER2));
  // seam: small threads along the edge of the headband
  for (const z of [-.135, .135]) for (let i = 0; i < 64; i++) { const a = A0 + .1 + (A1 - A0 - .2) * i / 63, r = 1.069; copper.push(part(new THREE.BoxGeometry(.024, .006, .008), 0xf7a06c, { r: [0, 0, a + Math.PI / 2], p: [Math.cos(a) * .80 * r, .10 + Math.sin(a) * .90 * r + .002, z] })); }

  for (const t of [-1, 1]) {
    const x = t * .80 * Math.cos(A0), y = .10 + .90 * Math.sin(A0);
    // clamp (metal sleeve) and sliding plate
    metal.push(part(box(.165, .20, .335, .035, 3), CHAMPAGNE, { r: [0, 0, t * .16], p: [x + t * .012, y - .03, 0] }), part(box(.175, .018, .345, .008), 0xb99c7c, { r: [0, 0, t * .16], p: [x + t * .012, y - .115, 0] }));
    const pl = crossSectionPath((u, o) => o.set(x + t * (.015 + .055 * Math.sin(u * 2.3)), y - .05 - u * .52, 0), 18, crossSectionSoft(.13, .034, .015)); metal.push(part(pl, 0xf0dfc6));
    for (let i = 0; i < 3; i++) black.push(part(box(.012, .008, .07, .003), 0x7c5a40, { p: [x + t * .062, y - .17 - i * .035, 0] }));
    // yoke: the half ring that holds the cup
    const M = new THREE.Matrix4().compose(new THREE.Vector3(t * .60, -.50, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, t * .17)), new THREE.Vector3(1, 1, 1));
    const yoke = crossSectionPath((u, o) => { const a = -.12 + (Math.PI + .24) * u; return o.set(t * .155, Math.sin(a) * .53, Math.cos(a) * .492); }, 40, crossSectionSoft(.06, .026, .012), () => 1, new THREE.Vector3(1, 0, 0)); metal.push(part(yoke, CHAMPAGNE, { m: M }));
    for (const z of [-1, 1]) metal.push(part(new THREE.CylinderGeometry(.032, .032, .07, 18).rotateX(Math.PI / 2), 0xfff0dc, { p: [t * .155, -.03, z * .485], m: M }));
    const k = cup(), S = new THREE.Matrix4().makeRotationY(t < 0 ? Math.PI : 0).premultiply(new THREE.Matrix4().makeScale(1, 1.10, 1)).premultiply(M);
    for (const g of k.leather) leather.push(g.applyMatrix4(S)); for (const g of k.copper) copper.push(g.applyMatrix4(S)); for (const g of k.metal) metal.push(g.applyMatrix4(S));
    // microphone holes and a button
    for (let i = -2; i <= 2; i++) black.push(part(new THREE.SphereGeometry(.009, 8, 6), 0x3a1a10, { p: [t * .055, -.492, i * .035], m: M }));
  }
  metal.push(part(new THREE.CylinderGeometry(.052, .046, .09, 20), CHAMPAGNE, { p: [.545, -1.0, 0] }));   // wire socket
  G.add(mesh(unite(leather), mat('leather', { r: .62, zi: 58, env: .8 })), mesh(unite(copper), mat('plain', { r: .34, m: .55 })), mesh(unite(metal), mat('plain', { r: .22, m: 1 })), mesh(unite(black), mat('plain', { r: .7 })));
  const nest = new THREE.Vector3(.545, -1.03, 0);
  return { G, nest, inNest: (o) => { G.updateMatrixWorld(); return o.copy(nest).applyMatrix4(G.matrixWorld); } };
}

// the plug at the end of the wire: its axis is +z
export function buildPlug() {
  const l = (p) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 24).rotateX(Math.PI / 2), G = new THREE.Group();
  G.add(mesh(unite([part(l([[0, -.02], [.06, -.02], [.066, 0], [.066, .16], [.05, .19], [0, .19]]), 0xe5662a)]), mat('plain', { r: .45 })),
    mesh(unite([part(l([[.034, .19], [.034, .30], [.028, .302], [.028, .312], [.034, .314], [.034, .37], [.026, .374], [.03, .40], [.02, .43], [0, .44]]), 0xffd58a)]), mat('plain', { r: .2, m: 1 }))); return G;
}
