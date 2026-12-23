// Three workplaces: a room for one, a domed studio, a two-storey office
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { om, std, mergeParts, paint } from './materials.js';

const CONCRETE = `float a=fb3(vP*2.4),b=n3(vP*38.),c=n3(vP*110.); float ch=smoothstep(.006,.0,abs(fract(vP.y*3.1+.2)-.5)*.32); vec3 r=mix(vec3(.60,.575,.53),vec3(.80,.775,.725),a)*(.93+.1*b); r*=1.-ch*.10; r*=mix(.72,1.,smoothstep(-.02,.25,vP.y));
  diffuseColor.rgb=mix(r,vec3(.9,.95,1.),F.w*smoothstep(.55,.85,WN.y+(b-.5)*.2)); slH=b*.0022+c*.0012-ch*.003; slR=.92+.2*b;`;
const houseMats = (U) => ({
  concrete: om(std({ roughness: .78 }), 'concrete', { f: CONCRETE }, U),
  black: om(std({ color: 0x1b1916, roughness: .42, metalness: .7 }), 'black', { f: '' }, U),
  inside: om(std({ vertexColors: true, roughness: .75, side: THREE.DoubleSide }), 'inside', { f: 'float d=.55+.45*smoothstep(-.1,.9,vP.y); slE+=diffuseColor.rgb*vec3(1.25,.56,.13)*(uCh*1.15)*d; diffuseColor.rgb*=mix(1.,.35,min(uCh,1.));' }, U),
  bulb: om(std({ color: 0xffe2b0, roughness: .4 }), 'bulb', { f: 'slE+=vec3(1.,.66,.30)*(.35+uCh*4.6);' }, U),
  pane: om(new THREE.MeshPhysicalMaterial({ color: 0x9fc6c4, roughness: .06, metalness: 0, transparent: true, opacity: .12, envMapIntensity: 1.6, depthWrite: false }), 'pane', { f: 'slE+=vec3(1.,.42,.08)*uCh*.5;' }, U),
});
const colorBox = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return c === undefined ? g : paint(g, c); };
const softBox = (w, h, d, x, y, z, r = .02) => { const g = new RoundedBoxGeometry(w, h, d, 3, r); g.translate(x, y, z); return g; };
const addMesh = (geos, mat, g, shadow = true) => { const m = new THREE.Mesh(mergeParts(geos), mat); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m; };

// superellipse arch: the larger n is, the closer to a rectangle
const archPoints = (W, H, n, q = 48) => Array.from({ length: q + 1 }, (_, i) => { const a = i / q * Math.PI, c = Math.cos(a), s = Math.sin(a); return new THREE.Vector2(W / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), H * Math.pow(Math.abs(s), 2 / n)); });
function tunnel(W, H, n, thick, D) {
  const S = new THREE.Shape(), t = archPoints(W, H, n), i = archPoints(W - thick * 2, H - thick, n); S.moveTo(t[0].x, t[0].y); t.forEach((p) => S.lineTo(p.x, p.y)); i.reverse().forEach((p) => S.lineTo(p.x, p.y)); S.closePath();
  const g = new THREE.ExtrudeGeometry(S, { depth: D, bevelEnabled: true, bevelSize: .016, bevelThickness: .02, bevelSegments: 3, curveSegments: 1 }); g.translate(0, 0, -D / 2); return toCreasedNormals(g, .55);
}
const facade = (W, H, n, z, hole) => { const S = new THREE.Shape(archPoints(W, H, n)); if (hole) { const [x, y, w, h] = hole, P = new THREE.Path(); P.moveTo(x - w / 2, y); P.lineTo(x - w / 2, y + h); P.lineTo(x + w / 2, y + h); P.lineTo(x + w / 2, y); P.closePath(); S.holes.push(P); const g = new THREE.ExtrudeGeometry(S, { depth: .06, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); g.translate(0, 0, z); return g; } const g = new THREE.ShapeGeometry(S); g.translate(0, 0, z); return g; };
const archHeight = (x, W, H, n) => H * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * x / W), n)), 1 / n), archWidth = (y, W, H, n) => W * Math.pow(Math.max(0, 1 - Math.pow(y / H, n)), 1 / n);

const WOOD = 0xa9743f, CREAM = 0xe9ddc8, DARK = 0x3a3029, TEAL = 0x2f6d6e;
// workplace: table, monitor, chair, desk lamp
function workplace(L, N, x, z, ry, k = 1, y0 = .05) {
  const Q = [colorBox(.3, .014, .15, 0, .15, 0, WOOD), colorBox(.012, .15, .012, -.13, .075, .05, DARK), colorBox(.012, .15, .012, .13, .075, .05, DARK), colorBox(.012, .15, .012, -.13, .075, -.05, DARK), colorBox(.012, .15, .012, .13, .075, -.05, DARK), colorBox(.13, .08, .008, -.03, .215, -.03, 0x9fd8d2), colorBox(.02, .05, .01, -.03, .175, -.035, DARK), colorBox(.07, .004, .035, -.03, .16, .035, CREAM), colorBox(.09, .012, .09, 0, .1, .14, TEAL), colorBox(.09, .09, .012, 0, .155, .185, TEAL), colorBox(.012, .1, .012, 0, .05, .14, DARK)];
  for (const g of Q) { g.scale(k, k, k); g.rotateY(ry); g.translate(x, y0, z); L.push(g); }
  const s = new THREE.SphereGeometry(.016 * k, 10, 8); s.translate(.1 * k, .2 * k, -.03 * k); s.rotateY(ry); s.translate(x, y0, z); N.push(s);
}
const hangingLamp = (L, N, x, y, z, uz) => { L.push(colorBox(.004, uz, .004, x, y + uz / 2, z, DARK)); const s = new THREE.SphereGeometry(.03, 14, 10); s.scale(1, .8, 1); s.translate(x, y, z); N.push(s); };
const flowerpot = (L, x, z, k = 1, y0 = .05) => { const p = new THREE.CylinderGeometry(.035 * k, .026 * k, .07 * k, 12); p.translate(x, y0 + .035 * k, z); L.push(paint(p, 0xd9cbb4)); for (let i = 0; i < 9; i++) { const b = new THREE.ConeGeometry(.012 * k, .15 * k, 4); b.translate(0, .075 * k, 0); b.rotateZ(.25 + (i % 3) * .22); b.rotateY(i * 2.4); b.translate(x, y0 + .06 * k, z); L.push(paint(b, i % 2 ? 0x4f7a2a : 0x6f9a35)); } };
const stairs = (x, z, w, n = 3) => Array.from({ length: n }, (_, i) => softBox(w + i * .16, .052, .5, x, .045 - i * .03 + .012, z + .02 + i * .115 - .1, .012));

function studio(g, M) {
  const W = 1.62, H = 1.04, D = 1.32, n = 2.7, q = .085, L = [], N = [], K = [], w = W - q * 2, h = H - q, zf = D / 2 - .13;
  addMesh([tunnel(W, H, n, q, D), softBox(W + .22, .06, D + .5, 0, .012, .1, .02), ...stairs(0, D / 2 + .34, .82)], M.concrete, g);
  // inside: wooden floor, back wall, shelf, workplaces
  L.push(colorBox(w, .012, D - .06, 0, .048, 0, 0x9a6a3c), paint(facade(w - .004, h - .004, n, -D / 2 + .04), CREAM), colorBox(.5, .012, .06, -.34, .5, -D / 2 + .08, WOOD), colorBox(.5, .012, .06, -.34, .64, -D / 2 + .08, WOOD));
  for (let i = 0; i < 11; i++) L.push(colorBox(.024, .07 + (i % 4) * .012, .04, -.55 + i * .042, .545 + (i > 5 ? .14 : 0), -D / 2 + .08, [0xb5452c, 0x2f6d6e, 0xe2c078, 0x7a8f4a][i % 4]));
  L.push(colorBox(.34, .22, .01, .33, .56, -D / 2 + .05, 0x2c3b3c), colorBox(.3, .18, .012, .33, .56, -D / 2 + .053, 0xd7e8df));
  workplace(L, N, -.4, -.12, .1); workplace(L, N, .06, -.3, -.05); workplace(L, N, .46, -.1, -.15); workplace(L, N, -.05, .16, Math.PI + .1, .95); flowerpot(L, -.6, .32, 1.35); flowerpot(L, .6, .3, 1.1);
  for (const [x, z, u] of [[-.35, .1, .2], [.02, .22, .14], [.38, .06, .2], [-.05, -.35, .2]]) hangingLamp(L, N, x, archHeight(x, w, h, n) - u, z, u);
  // frame of the arched window
  for (const x of [-.44, -.22, 0, .22, .44]) { const b = archHeight(x, w, h, n); K.push(colorBox(.017, b, .03, x, b / 2, zf)); }
  for (const y of [.36, .66]) K.push(colorBox(archWidth(y, w, h, n), .015, .03, 0, y, zf)); K.push(colorBox(.012, .12, .02, .035, .3, zf + .025));
  const a = archPoints(w - .01, h - .005, n, 60).map((p) => new THREE.Vector3(p.x, p.y, zf)); K.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), 90, .016, 6)); K.push(colorBox(w, .03, .04, 0, .055, zf));
  const side = -W / 2 - .012; K.push(colorBox(.03, .46, .5, side + .012, .42, -.08), colorBox(.045, .014, .5, side, .42, -.08), colorBox(.045, .46, .014, side, .42, -.08)); L.push(colorBox(.034, .42, .46, side + .006, .42, -.08, 0xffd9a0));
  const o = facade(w - .01, h - .005, n, zf + .008); return { L, N, K, O: [o] };
}
function room(g, M) {
  const W = 1.12, H = .98, D = 1.05, n = 5, q = .1, L = [], N = [], K = [], w = W - q * 2, h = H - q, zf = D / 2 - .14, e = [.08, .06, .62, .62];
  addMesh([tunnel(W, H, n, q, D), facade(w + .01, h + .005, n, zf - .05, e), softBox(W + .16, .06, D + .4, 0, .012, .08, .02), ...stairs(.08, D / 2 + .3, .6, 2)], M.concrete, g);
  L.push(colorBox(w, .012, D - .1, 0, .048, 0, 0x9a6a3c), paint(facade(w, h, n, -D / 2 + .05), CREAM), colorBox(.4, .012, .07, .12, .55, -D / 2 + .1, WOOD)); for (let i = 0; i < 7; i++) L.push(colorBox(.026, .08 + (i % 3) * .014, .045, -.02 + i * .043, .6, -D / 2 + .1, [0xb5452c, 0x2f6d6e, 0xe2c078][i % 3]));
  workplace(L, N, .1, -.08, .15, 1.45); flowerpot(L, -.16, .14, 1.3); hangingLamp(L, N, .1, .62, .02, .2);
  const [x, y, a, b] = e, z = zf + .0; for (const i of [-1, -.33, .33, 1]) K.push(colorBox(.018, b, .03, x + i * (a / 2 - .009), y + b / 2, z)); for (const i of [0, .52, 1]) K.push(colorBox(a, .018, .03, x, y + i * b, z));
  const side = -W / 2 - .01; K.push(colorBox(.03, .34, .34, side + .01, .46, 0), colorBox(.045, .012, .34, side, .46, 0)); L.push(colorBox(.034, .3, .3, side + .005, .46, 0, 0xffd9a0));
  const o = new THREE.PlaneGeometry(a, b); o.translate(x, y + b / 2, z + .008); return { L, N, K, O: [o] };
}
// floor slab with rounded edges
const slab = (w, d, r) => { const S = new THREE.Shape(), a = w / 2, b = d / 2; S.moveTo(-a + r, -b); S.lineTo(a - r, -b); S.absarc(a - r, -b + r, r, -Math.PI / 2, 0); S.lineTo(a, b - r); S.absarc(a - r, b - r, r, 0, Math.PI / 2); S.lineTo(-a + r, b); S.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); S.lineTo(-a, -b + r); S.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return S; };
const slabShape = (w, d, r, y, h, x = 0, z = 0) => { const g = new THREE.ExtrudeGeometry(slab(w, d, r), { depth: h - .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 4, curveSegments: 22 }); g.rotateX(-Math.PI / 2); g.translate(x, y + .02, z); return toCreasedNormals(g, .6); };
function office(g, M) {
  const L = [], N = [], K = [], O = [], B = [slabShape(2.36, 1.5, .68, 0, .09), slabShape(2.3, 1.34, .62, .5, .19, -.02, .0), slabShape(1.86, 1.18, .56, 1.07, .15, .1, -.02), ...stairs(.15, .98, .7)];
  for (const [w, d, r, y, h, x, z, n] of [[2.02, 1.12, .52, .09, .41, 0, 0, 26], [1.56, .94, .44, .69, .38, .1, -.02, 22]]) {   // glazed floors
    const s = slab(w, d, r), P = s.getSpacedPoints(120), v = [], iu = [], ix = [], no = []; P.forEach((p, i) => { const t = P[(i + 1) % P.length].clone().sub(P[(i + P.length - 1) % P.length]).normalize(); for (const k of [0, 1]) { v.push(p.x + x, y + k * h, -p.y + z); no.push(t.y, 0, t.x); iu.push(i / 120, k); } if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(iu, 2)); o.setIndex(ix); O.push(o);
    const D = s.getSpacedPoints(n); D.slice(0, -1).forEach((p) => K.push(colorBox(.018, h, .018, p.x + x, y + h / 2, -p.y + z))); for (const e of [.03, h - .012]) K.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.slice(0, -1).map((p) => new THREE.Vector3(p.x + x, y + e, -p.y + z)), true), 120, .009, 5));
    L.push(colorBox(w - .3, .01, d - .16, x, y + .012, z, 0x9a6a3c), colorBox(w - .5, h - .02, .05, x, y + h / 2, z - .16, CREAM), colorBox(.3, h - .02, .28, x + w * .2, y + h / 2, z - .02, 0xc9a877), colorBox(w - .4, .01, d - .3, x, y + h - .012, z, 0xfff0d2));
    for (const i of (y < .5 ? [-.72, -.36, 0, .72] : [-.5, -.12, .52])) workplace(L, N, x + i, z + .2, .1 * i, .92, y + .01); flowerpot(L, x + w * .37, z + .25, 1, y); for (const i of [-.55, -.2, .15, .5]) hangingLamp(L, N, x + i, y + h - .09, z + .3, .08);
  }
  // terrace railing
  const Pq = slab(2.2, 1.24, .58).getSpacedPoints(44).slice(0, -1); Pq.forEach((p) => { K.push(colorBox(.008, .13, .008, p.x - .02, .755, -p.y)); }); K.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Pq.map((p) => new THREE.Vector3(p.x - .02, .82, -p.y)), true), 120, .008, 5));
  addMesh(B, M.concrete, g); return { L, N, K, O };
}
export function buildHouse(kind, U) {
  const g = new THREE.Group(), M = houseMats(U), { L, N, K, O } = [room, studio, office][kind](g, M);
  addMesh(L, M.inside, g, false); addMesh(N, M.bulb, g, false); addMesh(K, M.black, g); const o = addMesh(O, M.pane, g, false); o.renderOrder = 3; o.receiveShadow = false;
  g.position.set([.08, .02, 0][kind], .02, [-.12, -.1, -.04][kind]); g.rotation.y = [.3, .3, .1][kind];
  // garden lamps
  const C = [], P = []; for (const [x, z] of [[-.66, .98], [-.5, 1.62], [.92, 1.68]]) { const s = new THREE.CylinderGeometry(.012, .016, .17, 8); s.translate(x, .085, z); C.push(s); const b = new THREE.SphereGeometry(.036, 14, 10); b.translate(x, .19, z); P.push(b); }
  const t = new THREE.Group(); addMesh(C, M.black, t); addMesh(P, M.bulb, t, false); t.add(g); return t;
}
