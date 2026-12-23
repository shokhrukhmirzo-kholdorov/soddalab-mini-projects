// Cinema armchair: stitched velvet back and seat, gold trim, lacquered armrests. The front is -z.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const STEP = .66, PIVOT = { y: .43, z: .17 };          // distance to the next armchair; the axis the backrest turns on
const LANDSCAPE = .16;                                           // natural tilt of the backrest
export const merged = (gs) => { const a = gs.map((g) => { let x = g.index ? g : mergeVertices(g); for (const n of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(n)) x.deleteAttribute(n); return x; }); const m = mergeGeometries(a); gs.forEach((g) => g.dispose()); return m; };

// Cushion: the u,v grid lies in a rounded shape, thickness along +-n, seams along x
function cushion({ w, h, rt, rb, old, rear, seam, nu, nv, degree = 6, depth = .015 }) {
  const P = [], T = [], I = [], W = (y) => { const f = (r, d) => d < r ? w - r + Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : w; return Math.min(f(rt, h - y), f(rb, y + h)); };
  for (const roof of [-1, 1]) {
    const head = P.length / 3, T0 = roof < 0 ? old : rear;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u0 = i / nu * 2 - 1, v0 = j / nv * 2 - 1, u = Math.sin(u0 * Math.PI / 2) * .45 + u0 * .55, v = Math.sin(v0 * Math.PI / 2) * .5 + v0 * .5, y = v * h, x = u * Math.max(.02, W(y));
      const e = Math.sqrt(Math.max(0, (1 - Math.abs(u) ** degree) * (1 - Math.abs(v) ** degree))), k = (x / w * .5 + .5) * seam, g = Math.abs(Math.sin(Math.PI * k)) ** .55;
      P.push(x, y, roof * (.012 + T0 * e - depth * (1 - g) * Math.min(1, e * 1.6))); T.push(k + .5, .25 + .75 * Math.min(1, e * 1.25));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = head + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; roof < 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.setIndex(I); G.computeVertexNormals(); return G;
}
function outline(w, h, rt, rb, n = 7) {                       // closed line along the edge of the cushion
  const p = []; for (const [cx, cy, r, a0] of [[w - rt, h - rt, rt, 0], [-w + rt, h - rt, rt, 90], [-w + rb, -h + rb, rb, 180], [w - rb, -h + rb, rb, 270]]) for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * Math.PI / 180; p.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0)); }
  return p;
}
const tube = (p, close, r, n, q) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, close, 'catmullrom', .2), n, r, q, close);

// k: level of detail (small for the side sectors that are never seen up close)
export function armchairGeo(Q, k = Q.low ? .62 : 1) {
  const simple = k < 1, N = (x) => Math.max(3, Math.round(x * k)), qi = simple ? 4 : 6;
  // backrest: its axis is at (0,0,0), upwards; its place as a whole is the axis constant
  const S = { w: .262, h: .325, rt: .115, rb: .04 }, recline = cushion({ ...S, old: .072, rear: .03, seam: 7, nu: N(42), nv: N(16) }); recline.translate(0, .345, 0);
  const reclineO = tube(outline(S.w + .004, S.h + .004, S.rt, S.rb).map((p) => p.add(new THREE.Vector3(0, .345, .002))), true, .0115, N(64), qi);
  const slat = new THREE.BoxGeometry(.44, .05, .02).translate(0, .06, .046), reclineL = merged([reclineO, slat]);
  for (const g of [recline, reclineL]) g.rotateX(LANDSCAPE);
  // seat
  const or = cushion({ w: .245, h: .25, rt: .06, rb: .03, old: .088, rear: .06, seam: 7, nu: N(36), nv: N(14), degree: 5 }); or.rotateX(-Math.PI / 2).rotateY(0); or.scale(1, -1, 1); or.index.array.reverse(); or.computeVertexNormals(); or.translate(0, .385, -.075);
  // armrest: a rounded profile seen from the side
  const pr = new THREE.Shape(); pr.moveTo(.2, .1); pr.lineTo(.2, .60); pr.quadraticCurveTo(.2, .635, .165, .638); pr.lineTo(-.23, .645); pr.quadraticCurveTo(-.335, .645, -.335, .55); pr.quadraticCurveTo(-.325, .36, -.30, .1); pr.closePath();
  const draw = [[.2, .12], [.2, .59], [.165, .638], [0, .641], [-.23, .645], [-.31, .618], [-.335, .54], [-.325, .38], [-.30, .12]];
  const lacquer = [], goldParts = [], bax = [or];
  for (const t of [-1, 1]) {
    const e = new THREE.ExtrudeGeometry(pr, { depth: .036, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: simple ? 1 : 2, curveSegments: N(7) }); e.translate(0, 0, -.018); e.rotateY(-Math.PI / 2); e.translate(t * .294, 0, 0); lacquer.push(e);
    for (const d of [-1, 1]) goldParts.push(tube(draw.map(([z, y]) => new THREE.Vector3(t * .294 + d * .022, y + .003, z)), false, .0058, N(30), qi));
    const inside = new THREE.ExtrudeGeometry(pr, { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 1, curveSegments: N(6) }); inside.translate(0, 0, -.004); inside.rotateY(-Math.PI / 2); inside.scale(1, .80, .82); inside.translate(t * .268, .075, -.012); const uv = inside.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5, .9); bax.push(inside);
    lacquer.push(new THREE.BoxGeometry(.05, .12, .34).translate(t * .27, .06, -.05)); goldParts.push(new THREE.BoxGeometry(.075, .022, .40).translate(t * .27, .011, -.05));
  }
  lacquer.push(new THREE.BoxGeometry(.50, .06, .44).translate(0, .30, -.05)); goldParts.push(new THREE.BoxGeometry(.47, .03, .02).translate(0, .315, -.325), new THREE.BoxGeometry(.50, .035, .02).translate(0, .33, .185));
  return { recline, reclineO: reclineL, or: merged(bax), lacquer: merged(lacquer), goldParts: merged(goldParts) };
}
// mark of a taken seat: an X of ribbon that crosses the backrest from both sides
export function bandGeo() {
  const gs = []; for (const s of [-1, 1]) for (const [z, u] of [[-.098, .70], [.056, .70]]) { const b = new THREE.BoxGeometry(.05, u, .006); b.rotateZ(s * .66); b.translate(0, .345, z); gs.push(b); } const g = merged(gs); g.rotateX(LANDSCAPE); return g;
}
