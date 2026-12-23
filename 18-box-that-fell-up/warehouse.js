// Warehouse: four faces (A floor, B right, C left, D ceiling) and distant structures; everything folds into a cube piece by piece
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { isClosed, isGray } from './model.js';
import { cellGeo, closedGeo, boxGeo, stairsGeo, plaqueGeo, cellMat, closedMat, cardboardMat, stairsMat, shadowMat, tagMat, FOLD, DEPTH, WALL, NEST, SHRINK } from './geo.js';

const V = THREE.Vector3, M4 = THREE.Matrix4, WHITE = new THREE.Color(.70, .68, .645), BLUE = new THREE.Color(.026, .080, .335), ASH = new THREE.Color(.40, .39, .385), R0 = 3;
const base = (n, u, p = [0, 0, 0]) => { const N = new V(...n), U = new V(...u), X = new V().crossVectors(U, N); return new M4().makeBasis(X, U, N).setPosition(...p); };
// place in the room (n: into the room) and place on the cube (n: outwards)
const ROOM = [base([0, 1, 0], [0, 0, -1], [0, -R0, 0]), base([-1, 0, 0], [0, 1, 0], [R0, 0, 0]), base([1, 0, 0], [0, 1, 0], [-R0, 0, 0]), base([0, -1, 0], [0, 0, 1], [0, R0, 0]), base([0, .17, 1], [0, 1, 0], [-8.5, 3.5, -13]), base([0, 0, 1], [0, 1, 0], [9, -3.4, -14])];
const CUBE = [base([0, -1, 0], [0, 0, 1], [0, -2, 0]), base([1, 0, 0], [0, 1, 0], [2, 0, 0]), base([0, 0, 1], [0, 1, 0], [0, 0, 2]), base([-1, 0, 0], [0, 1, 0], [-2, 0, 0]), base([0, 1, 0], [0, 0, -1], [0, 2, 0]), base([0, 0, -1], [0, 1, 0], [0, 0, -2])];
export const CUBE_CENTER = new V(0, .1, 0);
const LATE = [.10, .16, .22, .13, .05, .0];
const fragment = (m) => { const p = new V(), q = new THREE.Quaternion(), s = new V(); m.decompose(p, q, s); return { p, q }; };

const _t = new M4(), _a = new M4(), _b = new M4(), _r = new M4(), _p = new V(), _o = new V(), _q = new THREE.Quaternion(), ONE = new V(1, 1, 1);
export const cubeM = (cube, out) => out.makeRotationFromEuler(new THREE.Euler(cube.bend, cube.turn, 0, 'XYZ')).setPosition(CUBE_CENTER);
export const assembling = (f) => ease(.42, .70, f);   // the narrowing ends before the faces close up
// place of a piece of a face in the world
export function faceM(S, th, f, cube, out) {
  _r.makeRotationZ(th); _a.multiplyMatrices(_r, ROOM[S]); if (f <= 0) return out.copy(_a);
  cubeM(cube, _b).multiply(CUBE[S]).multiply(_t.makeTranslation(0, 0, 1.7 * (1 - ease(.68, 1, f)))); if (f >= 1) return out.copy(_b);
  const e = ease(LATE[S], LATE[S] + .52, f), A = fragment(_a), B = fragment(_b); _p.lerpVectors(A.p, B.p, e);
  if (S < 4) _o.set(0, 0, -1).applyQuaternion(A.q); else _o.set(0, 0, 1);
  _p.addScaledVector(_o, Math.sin(Math.PI * Math.min(1, e * 1.02)) * (S < 4 ? 2.5 : 1.5)); _q.slerpQuaternions(A.q, B.q, e); return out.compose(_p, _q, ONE);
}
export const cellPlace = (i) => { const n = i & 15; return [n % 4 - 1.5, 1.5 - (n >> 2)]; };
// a point inside a cell: takes into account that cells narrow on the cube. Returns the scale
export function cellPoint(i, x, y, z, assemble, out) { const [u, v] = cellPlace(i), t = 1 + assemble * z * .5; out.set((u + x) * t, (v + y) * t, z); return t; }
// the box in a cell: upright on the shelf or lying at the bottom. sk: scale (flatter in depth on the cube)
export function boxInCell(i, lying, th, f, cube, p, q, sk) {
  faceM(i >> 4, th, f, cube, _KM); const y = assembling(f), zz = lerp(lying ? -DEPTH + .06 + NEST.h / 2 : -.40, -.225, y), yy = lying ? 0 : -.5 + WALL + NEST.h / 2 + .004;
  const t = cellPoint(i, 0, yy, zz, y, p); p.applyMatrix4(_KM); q.setFromRotationMatrix(_KM); if (lying) q.multiply(LYING); if (sk) { sk.setScalar(t); sk[lying ? 'y' : 'z'] *= lerp(1, FLAT, y); } return p;
}
const FLAT = .68, _KM = new M4(), LYING = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
export function cellFront(i, distance, th, f, cube, p, n, du = 0, dv = 0) { faceM(i >> 4, th, f, cube, _KM); const [u, v] = cellPlace(i); p.set(u + du, v + dv, distance).applyMatrix4(_KM); if (n) n.set(0, 0, 1).transformDirection(_KM); return p; }

export function buildWarehouse(scene, Q) {
  const r = mulberry32(64), T = { cell: [], closed: [], load: [], stairs: [], plaque: [], tag: [] }, piece = [];
  const add = (kind, b, m, color, o = {}) => T[kind].push({ b, m, color, lip: 0, pan: [0, 0, 0], sd: [r(), r(), r()], ...o });
  const bz = (original, u, v, extra) => new M4().multiplyMatrices(original, new M4().makeTranslation(u, v, 0)).multiply(extra ?? new M4());
  const loadM = () => { const k = .80 + r() * .26, s = new V(k * (.94 + r() * .16), k * (.82 + r() * .34), k); return new M4().compose(new V((r() - .5) * .08, -.5 + WALL + NEST.h * s.y / 2 + .002, -.42 - r() * .06), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (r() - .5) * .16, 0)), s); };
  const randomGray = () => ASH.clone().multiplyScalar(.82 + r() * .42);
  const toneOf = () => (r() < .60 ? [BLUE, r() < .42 ? 1 : 0] : [WHITE, r() < .85 ? 1 : 0]);
  // a cell or a closed bay, with a load if needed
  const nest = (b, m, kind, panelAt, id = -1) => {
    if (kind === 'x') add('closed', b, m, r() < (panelAt[2] ? .97 : .74) ? WHITE : BLUE, { pan: panelAt, id });
    else { const [c, l] = panelAt[2] ? [BLUE, r() < .30 ? 1 : 0] : toneOf(); add('cell', b, m, c, { lip: l, pan: panelAt, id }); if (kind === 'Y') { const y = loadM(); add('load', b, m.clone().multiply(y), randomGray(), { lip: 1, pan: panelAt, inside: y, nest: m, id }); } }
  };
  // 1) six faces: four with addresses, two spare
  for (let S = 0; S < 6; S++) { piece.push({ S }); for (let i = 0; i < 16; i++) { const id = S * 16 + i, [u, v] = cellPlace(i), kind = S < 4 ? (isClosed(id) ? 'x' : isGray(id) ? 'Y' : 'b') : 'xYYxYxYYYYxYxYYx'[i]; nest(S, bz(new M4(), u, v), kind, [u, v, 1], id); if (S < 4) add('tag', S, bz(new M4(), u, v, new M4().makeTranslation(0, -.5 + WALL / 2 + .004, .008)), WHITE, { sd: [id % 8, id >> 3, 0], pan: [u, v, 1], id }); } }
  // 2) decorative pieces: each is a group with a center of its own
  const group = (c) => { piece.push({ c: new V(...c) }); return piece.length - 1; }, relative = (b, m) => { const c = piece[b].c; return new M4().makeTranslation(-c.x, -c.y, -c.z).multiply(m); };
  const voxel = (b, p, n, kind) => { const up = Math.abs(n[1]) > .5 ? [0, 0, n[1] > 0 ? -1 : 1] : [0, 1, 0], N = new V(...n).multiplyScalar(.5); nest(b, relative(b, base(n, up, [p[0] + N.x, p[1] + N.y, p[2] + N.z])), kind ?? (r() < .30 ? 'x' : r() < .94 ? 'Y' : 'b'), [0, 0, 0]); };
  const hole = (S, u, z) => (S === 0 ? (z < -3 && z > -6 && Math.abs(u) < 2) : S === 3 ? (z < -2.4 && z > -4.9 && u > -2 && u < 1) || (z < -5.2 && u > 0) : S === 1 ? z < -3 && z > -6 && u < 1.2 && u > -2 : z < -2.6 && z > -5.2 && u > -1.2 && u < 2) || (z > 2 && (z > 3 || Math.abs(u) > 1.6) && S !== 1);
  for (let S = 0; S < 4; S++) for (const [z0, z1] of [[2.5, 3.5], [-4.5, -2.5], [-6.5, -5.5], [-1.5, 1.5]]) {
    const n = [[0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, -1, 0]][S], g = group([-n[0] * 3.5, -n[1] * 3.5, (z0 + z1) / 2]);
    for (let z = z0; z <= z1; z++) for (let u = -2.5; u <= 2.5; u++) { if (z0 === -1.5 && Math.abs(u) < 2 || hole(S, u, z)) continue; if (S === 1 && z === -2.5 && Math.abs(u) < 2.2) { voxel(g, [3.5, u, z], n, 'x'); const c = new M4().makeRotationY(-Math.PI / 2).setPosition(3.02, u - .5, z); add('plaque', g, relative(g, c), r() < .5 ? BLUE : WHITE); continue; } voxel(g, S % 3 ? [-n[0] * 3.5, u, z] : [u, -n[1] * 3.5, z], n); }
  }
  // corner columns and the gate at the end of the room
  for (const [x, y] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) { const g = group([x, y, -2]); for (let z = -6.5; z <= 2.5; z++) voxel(g, [x, y, z], [0, 0, 1], z === 2.5 ? 'Y' : 'x'); }
  const gd = group([0, 0, -8]); for (let a = -3.5; a <= 3.5; a++) for (let b = -3.5; b <= 3.5; b++) if (Math.max(Math.abs(a), Math.abs(b)) > (a * b > 0 ? 2 : 3)) voxel(gd, [a, b, -7.5], [0, 0, 1]);
  // 3) distant structures: frames, columns, bridges
  const box3 = (b, a, c, dense = 1) => { for (let x = a[0]; x <= c[0]; x++) for (let y = a[1]; y <= c[1]; y++) for (let z = a[2]; z <= c[2]; z++) { if (r() > dense) continue; const side = [[0, 0, 1]]; if (x === a[0] && x > 0) side.push([-1, 0, 0]); if (x === c[0] && x < 0) side.push([1, 0, 0]); if (y === a[1] && y > 0) side.push([0, -1, 0]); if (y === c[1] && y < 0) side.push([0, 1, 0]); if (z < c[2] && side.length < 2 && y !== a[1] && y !== c[1]) continue; voxel(b, [x, y, z], side[Math.floor(r() * side.length)]); } };
  const rhombus = (c, w, h, z) => { const b = group([c[0], c[1], z]), x0 = c[0] - w / 2, x1 = c[0] + w / 2, y0 = c[1] - h / 2, y1 = c[1] + h / 2; box3(b, [x0, y0, z], [x0 + 1, y1, z + 1]); box3(b, [x1 - 1, y0, z], [x1, y1, z + 1]); box3(b, [x0 + 2, y0, z], [x1 - 2, y0, z + 1]); box3(b, [x0 + 2, y1, z], [x1 - 2, y1, z + 1]); };
  rhombus([-1.5, .5], 13, 11, -14); rhombus([4.5, -2.5], 9, 9, -21); rhombus([-9.5, 1.5], 9, 13, -25); if (!Q.low) rhombus([11.5, 4.5], 9, 11, -31);
  for (const [a, c] of [[[-13.5, -4.5, -10.5], [-6.5, -3.5, -9.5]], [[7.5, 2.5, -9.5], [13.5, 3.5, -8.5]], [[-9.5, 6.5, -6.5], [-8.5, 12.5, -5.5]], [[7.5, -11.5, -6.5], [8.5, -5.5, -5.5]], [[-6.5, -8.5, -12.5], [6.5, -7.5, -11.5]]]) box3(group(a.map((x, i) => (x + c[i]) / 2)), a, c, .96);
  // stairs: along the walls, made for different directions of gravity
  const stairs = (k, p, b, s) => { const R = new M4().makeRotationZ(k * Math.PI / 2), g = group(new V(...p).applyMatrix4(R).toArray()); add('stairs', g, R.multiply(new M4().makeRotationY(b)).scale(new V(s, s, s)), WHITE); };
  for (const [k, p, b, s] of [[0, [-2.42, -1.75, -4.3], Math.PI / 2, 1.3], [0, [1.1, -2.0, -6.4], 0, 1.1], [1, [-2.42, -1.5, -3.9], Math.PI / 2, 1.35], [1, [2.42, -.3, -5.2], Math.PI / 2, 1.2]]) stairs(k, p, b, s);

  // ---------- instances ----------
  const kM = cellMat(), GEO = { cell: [cellGeo(), kM], closed: [closedGeo(), closedMat()], load: [boxGeo(1, 5), cardboardMat()], stairs: [stairsGeo(), stairsMat()], plaque: [plaqueGeo(), stairsMat()], tag: [new THREE.PlaneGeometry(.21, .068), tagMat()] }, sM = shadowMat(), mesh = {};
  for (const n in T) {
    const L = T[n], [g, m] = GEO[n], o = mesh[n] = new THREE.InstancedMesh(g, m, L.length); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((e) => [...e.sd, e.lip])), 4)); g.setAttribute('aPanelAt', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((e) => e.pan)), 3));
    if (n !== 'tag') L.forEach((e, i) => o.setColorAt(i, e.color)); o.frustumCulled = false; o.castShadow = n !== 'tag'; o.receiveShadow = true; if (n === 'cell' || n === 'closed') o.customDepthMaterial = sM; scene.add(o);
  }
  let keys = ''; const BM = piece.map(() => new M4()), S0 = new V(), mk = new V(), t1 = new M4();
  return {
    mesh,
    update(th, f, cube) {
      const k = [th, f, cube.turn, cube.bend].map((x) => x.toFixed(5)).join(); if (k === keys) return; keys = k; const y = assembling(f); FOLD.uNarrow.value = y;
      piece.forEach((b, i) => {
        if (b.S !== undefined) return faceM(b.S, th, f, cube, BM[i]);
        _r.makeRotationZ(th); mk.copy(b.c).applyMatrix4(_r); const uz = Math.min(1, b.c.length() / 26), e = ease(.02 + uz * .10, .50 + uz * .10, f), s = Math.max(1e-4, (1 - e) ** 1.4);
        mk.lerp(CUBE_CENTER, e * .72);   // they dissolve before the center, so no knot stays in the middle
        _q.setFromRotationMatrix(_r); BM[i].compose(mk, _q, S0.set(s, s, s));
      });
      for (const n in T) {
        const L = T[n], a = mesh[n].instanceMatrix.array;
        for (let i = 0; i < L.length; i++) { const e = L[i]; let m = e.m;
          if (y > 0 && e.pan[2]) { if (n === 'load') { const z = e.inside.elements[14] * lerp(1, SHRINK, y), t = 1 + y * z * .5; m = t1.makeScale(t, t, t * lerp(1, FLAT, y)).setPosition(e.pan[0] * t, e.pan[1] * t, 0).multiply(e.inside); m.elements[14] = z; } }
          _a.multiplyMatrices(BM[e.b], m).toArray(a, i * 16); }
        mesh[n].instanceMatrix.needsUpdate = true;
      }
    },
  };
}
