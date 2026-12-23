// Shapes of the exhibits. The uv falls on one drawing sheet: band (upper half), disc (lower left), face (lower right)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU } from './draw.js';

const V2 = (P) => P.map((p) => new THREE.Vector2(...p));
const clean = (g) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const n of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(n)) o.deleteAttribute(n);
  return o;
};
export const together = (L) => {
  const g = mergeGeometries(L.map(clean));
  g.computeBoundingSphere();
  return g;
};
const mapUv = (g, f) => {
  const p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal, o = [0, 0];
  for (let i = 0; i < p.count; i++) {
    f(p.getX(i), p.getY(i), p.getZ(i), u.getX(i), u.getY(i), o, n ? n.getY(i) : 0);
    u.setXY(i, o[0], o[1]);
  }
  return g;
};
// uv places: the band goes round along u; the disc has radius R; the face is a rectangle; flat: a background without a pattern
const DROP = (u, v, o) => { o[0] = u; o[1] = .515 + .47 * v; };
const DOI = (x, z, R, o) => { o[0] = .25 + x / R * .245; o[1] = .25 - z / R * .245; };
const FACE = (u, v, o) => { o[0] = .505 + .49 * u; o[1] = .005 + .49 * v; };
const FLAT = (o) => { o[0] = .012; o[1] = .488; };
const velvet = (g) => mapUv(g, (x, y, z, u, v, o) => { o[0] = .045; o[1] = .485; });   // stand: dark velvet

// body of revolution: the profile is smoothed. The band kind also takes its v range [y0,y1]
let EXACT = 1;
export const detail = (a) => { EXACT = a; };
const spin = (P, n0 = 64, k0 = 60, n = Math.max(20, Math.round(n0 * EXACT)), k = Math.max(16, Math.round(k0 * EXACT))) => new THREE.LatheGeometry(new THREE.CatmullRomCurve3(P.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getPoints(k).map((p) => new THREE.Vector2(Math.max(p.x, .0005), p.y)), n);
const banded = (g, y0, y1) => mapUv(g, (x, y, z, u, v, o) => (y < y0 || y > y1 ? FLAT(o) : DROP(u, (y - y0) / (y1 - y0), o)));
const tube = (P, r, r1 = r, n0 = 26, q0 = 10) => {
  const n = Math.max(3, Math.round(n0 * EXACT)), q = Math.max(5, Math.round(q0 * EXACT));
  const E = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(E, n, 1, q), a = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    E.getPointAt(i / n, c);
    const w = r + (r1 - r) * i / n;
    for (let j = 0; j <= q; j++) {
      const k = i * (q + 1) + j;
      a.setXYZ(k, c.x + (a.getX(k) - c.x) * w, c.y + (a.getY(k) - c.y) * w, c.z + (a.getZ(k) - c.z) * w);
    }
  }
  return mapUv(g, (x, y, z, u, v, o) => FLAT(o));
};
const ball = (x, y, z, r, sy = 1) => mapUv(new THREE.SphereGeometry(r, 16, 12).scale(1, sy, 1).translate(x, y, z), (a, b, c, u, v, o) => FLAT(o));
// box: the front and the top show the face, the sides show the band
const box = (w, h, d, { front = 'face', onTop = 'face' } = {}) => {
  const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1).toNonIndexed(), n = g.attributes.normal;
  let i = 0;
  return mapUv(g, (x, y, z, u, v, o) => {
    const ny = n.getY(i), nz = n.getZ(i++);
    if (Math.abs(ny) > .5) onTop === 'face' ? FACE(u, v, o) : FLAT(o);
    else if (Math.abs(nz) > .5) front === 'face' ? FACE(u, v, o) : front === 'band' ? DROP(u * .5, v, o) : FLAT(o);
    else front === 'flat' ? FLAT(o) : DROP(u * .25, v, o);
  });
};
// cloth: a wavy rectangle leaning on its stand. f(u, v) -> [x, y, z]
const cloth = (f, nx, ny, place = FACE) => {
  const p = [], uv = [], ix = [], o = [0, 0];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    p.push(...f(i / nx, j / ny));
    place(i / nx, j / ny, o);
    uv.push(...o);
    if (i < nx && j < ny) {
      const a = j * (nx + 1) + i;
      ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
const platter = (R, deep, slanted, tooth = 0) => {
  const g = spin([[0, .012], [.35, .012], [.62, .03], [.80, .10 * deep + .03], [1, .16 * deep + .05], [1.015, .16 * deep + .035], [.98, .14 * deep], [.80, .06], [.5, -.02], [.42, -.05], [.38, -.05], [.36, -.01], [0, -.01]].map(([r, y]) => [r * R, y * R]), 80);
  const p = g.attributes.position;
  if (tooth) for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = 1 + tooth * Math.pow(r / R, 6) * Math.cos(Math.atan2(z, x) * 24);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  mapUv(g, (x, y, z, u, v, o) => (v < .46 ? DOI(x, z, R * 1.03, o) : FLAT(o)));
  const H = R * Math.sin(slanted) + .07, kind = together([tube([[-.30, .0, .32], [-.27, .10, .24], [-.24, H * 1.15, -.20], [-.22, 0, -.38]], .022), tube([[.30, .0, .32], [.27, .10, .24], [.24, H * 1.15, -.20], [.22, 0, -.38]], .022), tube([[-.29, .05, .28], [0, .04, .30], [.29, .05, .28]], .018)]);
  return together([g.rotateX(slanted).translate(0, H, .06), kind]);
};

// patternAt: where the pattern comes off: p point, n direction, o size, k curvature of the surface
export const SHAPE = {
  bowl() {
    const g = spin([[0, .055], [.18, .06], [.40, .13], [.60, .29], [.715, .47], [.74, .515], [.757, .52], [.755, .50], [.70, .36], [.58, .19], [.42, .075], [.335, .05], [.325, .0], [.29, .0], [.28, .03], [0, .03]], 96, 90), a = g.attributes.normal;
    let i = 0;
    mapUv(g, (x, y, z, u, v, o) => {
      const r = Math.hypot(x, z), inside = v < .47;
      if (inside) DOI(x, z, .80, o);
      else if (y > .055) DROP(u, (y - .055) / .47, o);
      else FLAT(o);
      i++;
    });
    return { geo: g, patternAt: { p: [0, .066, 0], n: [0, 1, 0], o: .86, k: .55 } };
  },
  platter: () => ({ geo: platter(.78, 1, 1.12), patternAt: { p: [0, .80, .09], n: [0, .55, .9], o: .66, k: .05 } }),
  smallJug: () => ({
    geo: together([banded(spin([[0, .0], [.20, 0], [.215, .03], [.20, .07], [.30, .18], [.40, .38], [.40, .56], [.30, .74], [.17, .86], [.13, .96], [.135, 1.08], [.19, 1.18], [.20, 1.2], [.17, 1.19], [.11, 1.06], [.10, .95]], 72, 80), .10, .82), tube([[.14, 1.06, 0], [.32, 1.12, 0], [.46, .92, 0], [.42, .68, 0], [.36, .58, 0]], .034, .026)]),
    patternAt: { p: [0, .50, .40], n: [0, .62, .8], o: .66, k: -.35 },
  }),
  ewer: () => ({
    geo: together([
      banded(spin([[0, 0], [.27, 0], [.28, .03], [.20, .07], [.13, .13], [.15, .18], [.32, .30], [.41, .46], [.38, .62], [.24, .76], [.115, .88], [.09, 1.0], [.12, 1.10], [.16, 1.13], [.15, 1.16], [.09, 1.20], [.05, 1.26], [.025, 1.29], [0, 1.29]], 72, 100), .24, .72),
      ball(0, 1.325, 0, .042), tube([[-.36, .42, 0], [-.52, .52, 0], [-.55, .72, 0], [-.56, .92, 0], [-.68, 1.04, 0]], .075, .028), tube([[.10, 1.06, 0], [.30, 1.14, 0], [.50, .96, 0], [.52, .70, 0], [.36, .48, 0]], .03, .026), ball(.31, 1.15, 0, .035), ball(-.12, 1.15, 0, .02),
    ]), patternAt: { p: [0, .50, .41], n: [0, .62, .8], o: .66, k: -.35 },
  }),
  tray: () => ({ geo: platter(.80, .8, 1.12, .018), patternAt: { p: [0, .82, .09], n: [0, .55, .9], o: .66, k: .05 } }),
  bracelet() {
    const c = [], age = velvet(new THREE.CylinderGeometry(.36, .50, .34, 48).translate(0, .17, 0)), T = new THREE.CylinderGeometry(.44, .44, .36, 80, 1, true, .22, TAU - .44), T2 = new THREE.CylinderGeometry(.40, .40, .36, 80, 1, true, .22, TAU - .44);
    mapUv(T, (x, y, z, u, v, o) => DROP(u, v, o));
    mapUv(T2, (x, y, z, u, v, o) => FLAT(o));
    for (let i = 0; i < T2.index.array.length; i += 3) [T2.index.array[i], T2.index.array[i + 1]] = [T2.index.array[i + 1], T2.index.array[i]];
    T2.computeVertexNormals();
    c.push(T, T2);
    for (const y of [-.18, .18]) {
      const h = new THREE.TorusGeometry(.42, .032, 8, 80, TAU - .44).rotateZ(Math.PI / 2 + .22).rotateX(Math.PI / 2);
      h.rotateY(Math.PI / 2).translate(0, y, 0);
      c.push(mapUv(h, (a, b, d, u, v, o) => FLAT(o)));
    }
    const resolve = together(c.map((g) => g.rotateY(Math.PI)));
    return { geo: together([resolve.rotateX(-.26).translate(0, .62, .02), age]), patternAt: { p: [0, .74, .46], n: [0, .6, .8], o: .56, k: -.4 } };
  },
  amulet() {
    const s = new THREE.Shape(V2([[-.46, 0], [.46, 0], [.40, .10], [.05, .50], [-.05, .50], [-.40, .10]])), u = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3 });
    mapUv(u, (x, y, z, a, b, o) => FACE(x / 1.0 + .5, y / .56, o));
    const L = [u.translate(0, .52, 0), mapUv(new THREE.CylinderGeometry(.075, .075, .94, 24).rotateZ(Math.PI / 2).translate(0, .46, .04), (x, y, z, a, b, o) => DROP(x + .5, Math.abs((a * 2) % 1), o)), ball(-.49, .46, .04, .085), ball(.49, .46, .04, .085)];
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * .108, h = .16 + .03 * (i % 2);
      L.push(tube([[x, .40, .05], [x, .40 - h * .5, .06], [x, .40 - h, .06]], .008, .008, 4, 6), ball(x, .39 - h, .06, .026), ball(x, .33 - h, .06, .018, 1.7));
    }
    L.push(tube([[-.05, 1.05, .03], [-.20, 1.22, -.08], [0, 1.36, -.16], [.20, 1.22, -.08], [.05, 1.05, .03]], .016));
    const stack = velvet(new THREE.BoxGeometry(1.12, 1.34, .05).rotateX(-.16).translate(0, .67, -.12));
    return { geo: together([together(L).rotateX(-.10).translate(0, .06, .06), stack]), patternAt: { p: [0, .78, .16], n: [0, .55, .85], o: .56, k: 0 } };
  },
  skullcap() {
    const g = spin([[0, .60], [.12, .59], [.36, .53], [.52, .44], [.60, .36], [.63, .30], [.635, .02], [.60, 0], [.585, .02], [.58, .28]], 96, 70), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {            // four-sided: sharp at the top, rounder at the hem
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), y = p.getY(i), t = Math.min(1, y / .5), k = 1 + .10 * t * Math.pow(Math.abs(Math.cos(2 * a)), 3) - .02, q = y > .32 ? .05 * Math.pow(Math.abs(Math.cos(2 * a)), 8) * Math.min(1, Math.hypot(x, z) * 3) : 0;
      p.setXYZ(i, x * k, y + q, z * k);
    }
    g.computeVertexNormals();
    mapUv(g, (x, y, z, u, v, o) => (y > .315 && v < .75 ? DOI(x, z, .74, o) : DROP(u, y / .32, o)));
    const age = velvet(new THREE.CylinderGeometry(.46, .54, .22, 48).translate(0, .11, 0));
    return { geo: together([g.rotateX(.22).translate(0, .20, 0), age]), patternAt: { p: [0, .80, .13], n: [0, 1, .22], o: .70, k: -.35 } };
  },
  suzani: () => ({ geo: clothPlank(1.62, 1.26, .035, false), patternAt: { p: [0, .72, .10], n: [0, .6, .85], o: .64, k: 0 } }),
  carpet: () => ({ geo: clothPlank(1.42, 1.18, .012, true), patternAt: { p: [0, .74, .12], n: [0, .6, .85], o: .70, k: 0 } }),
  saddlebag() {
    const pouch = (s) => cloth((u, v) => {
      const a = u * 2 - 1, b = v, q = Math.sqrt(Math.max(0, 1 - a ** 4)) * Math.sin(Math.PI * Math.min(1, .12 + (1 - b) * .80)) ** .7;
      return [s * .36 + a * .33, .10 + b * .74, .10 + q * .20 + (1 - b) * .06];
    }, 18, 18), L = [pouch(-1), pouch(1)];
    for (const s of [-1, 1]) {
      L.push(mapUv(cloth((u, v) => [s * .36 + (.5 - u) * .66, .10 + v * .74, .09 - v * .02], 2, 2), (x, y, z, u, v, o) => FLAT(o)));
      for (let i = 0; i < 7; i++) L.push(tube([[s * .36 + (i - 3) * .095, .13, .17], [s * .36 + (i - 3) * .098, .06, .19], [s * .36 + (i - 3) * .10, .0, .19]], .017, .026, 5, 6));
    }
    L.push(cloth((u, v) => [(u - .5) * 1.36, .82 + Math.sin(v * Math.PI) * .16, .16 - v * .34], 10, 10, (u, v, o) => DROP(u * .5, v, o)), tube([[-.86, .88, -.01], [0, .88, -.01], [.86, .88, -.01]], .04, .04, 8, 12));
    for (const s of [-1, 1]) L.push(tube([[s * .80, 0, -.18], [s * .80, .45, -.02], [s * .80, .90, -.01]], .035), tube([[s * .80, 0, .16], [s * .80, .45, 0], [s * .80, .90, -.01]], .035));
    return { geo: together(L), patternAt: { p: [0, .60, .24], n: [0, .6, .85], o: .66, k: 0 } };
  },
  book() {
    const L = [];
    for (const s of [-1, 1]) {
      const page = (d) => (u, v) => [s * (.02 + u * .56), .10 + .085 * Math.sin(Math.PI * Math.pow(u, .6)) * d + .02, (.5 - v) * .84];
      const g = cloth(page(1), 16, 2, (u, v, o) => (s > 0 ? FACE(u, v, o) : FACE(1 - u, v, o)));
      if (s < 0) for (let i = 0, I = g.index.array; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
      g.computeVertexNormals();
      L.push(g, mapUv(new THREE.BoxGeometry(.56, .09, .82).translate(s * .30, .055, 0), (x, y, z, u, v, o) => { o[0] = .50 + .006; o[1] = .25; }), mapUv(new THREE.BoxGeometry(.62, .03, .90).translate(s * .315, .012, 0), (x, y, z, u, v, o) => FLAT(o)));
    }
    const k = together(L).rotateX(.62).translate(0, .52, .02), opening = [velvet(new THREE.BoxGeometry(.95, .86, .045)).rotateX(-.95).translate(0, .30, .10), velvet(new THREE.BoxGeometry(.95, .80, .045)).rotateX(.62 + Math.PI / 2).translate(0, .40, -.02)];
    return { geo: together([k, ...opening]), patternAt: { p: [0, .68, .06], n: [0, .85, .55], o: .68, k: 0 } };
  },
  penCase() {
    const g = new THREE.CapsuleGeometry(.17, 1.0, 10, 36).rotateZ(Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), Math.sign(p.getY(i)) * Math.pow(Math.abs(p.getY(i)) / .17, .72) * .15, Math.sign(p.getZ(i)) * Math.pow(Math.abs(p.getZ(i)) / .17, .72) * .19);
    g.computeVertexNormals();
    mapUv(g, (x, y, z, u, v, o) => DROP(x / 1.36 + .5, Math.min(1, Math.max(0, .5 + (z * .8 - y * .0) / .36)), o));
    const h = tube([[.30, -.151, 0], [.30, 0, .197], [.30, .153, 0], [.30, 0, -.197], [.30, -.151, 0]], .012, .012, 40, 6), t = [box(.12, .34, .42, { front: 'flat', onTop: 'flat' }).translate(-.42, .17, 0), box(.12, .34, .42, { front: 'flat', onTop: 'flat' }).translate(.42, .17, 0)];
    return { geo: together([together([g, h]).rotateX(.5).translate(0, .50, 0), ...t]), patternAt: { p: [0, .64, .09], n: [0, .88, .48], o: .66, k: 0 } };
  },
  smallBox() {
    const q = box(1.16, .40, .74, { front: 'band' }).translate(0, .28, 0), qp = box(1.24, .07, .82, { front: 'flat' }).translate(0, .525, 0), L = [q, qp, box(1.24, .06, .82, { front: 'flat', onTop: 'flat' }).translate(0, .09, 0)];
    const t = new THREE.CylinderGeometry(.37, .37, 1.16, 40, 1, false, -Math.PI / 2, Math.PI);
    mapUv(t, (x, y, z, u, v, o, ny) => (Math.abs(ny) > .5 ? FLAT(o) : FACE(v, u, o)));
    t.rotateZ(Math.PI / 2).scale(1, .62, 1);
    t.computeVertexNormals();
    for (const a of [-.3, .3]) L.push(tube([[a, .5, .40], [a, .66, .34], [a, .77, 0], [a, .66, -.34], [a, .5, -.40]], .022, .022, 24, 8));
    for (const x of [-.52, .52]) for (const z of [-.33, .33]) L.push(ball(x, .04, z, .06));
    L.push(t.rotateY(0).translate(0, .55, 0), ball(0, .50, .43, .045));
    return { geo: together(L), patternAt: { p: [0, .78, .04], n: [0, 1, .15], o: .64, k: -.2 } };
  },
  bookStand() {
    const y = box(.80, 1.42, .06, { onTop: 'flat' }), o = box(.80, 1.42, .06, { onTop: 'flat' });
    return { geo: together([y.rotateX(-.62).translate(0, .60, .0), o.rotateX(.62).translate(0, .60, .0), tube([[-.44, .60, 0], [0, .60, 0], [.44, .60, 0]], .05, .05, 6, 12)]), patternAt: { p: [0, .86, .02], n: [0, 1, .12], o: .60, k: 0 } };
  },
};
function clothPlank(w, h, wave, wrapBand) {
  const q = .30, L = [cloth((u, v) => {
    const y = .13 + v * h * Math.cos(q), z = .20 - v * h * Math.sin(q) + Math.sin(u * 21 + v * 2) * wave * (1.15 - v) + .02;
    return [(u - .5) * w * (1 + .02 * Math.sin(v * 9)), y, z];
  }, 60, 24)];
  L.push(mapUv(new THREE.BoxGeometry(w * .97, h, .04).rotateX(-q).translate(0, .13 + h / 2 * Math.cos(q), .14 - h / 2 * Math.sin(q)), (x, y, z, u, v, o) => FLAT(o)), tube([[-w * .54, .15 + h * Math.cos(q), .20 - h * Math.sin(q)], [0, .15 + h * Math.cos(q), .20 - h * Math.sin(q)], [w * .54, .15 + h * Math.cos(q), .20 - h * Math.sin(q)]], .032, .032, 6, 12));
  if (wrapBand) {
    L.push(mapUv(new THREE.CylinderGeometry(.12, .12, w, 28).rotateZ(Math.PI / 2).translate(0, .12, .26), (x, y, z, u, v, o) => DROP(u, x / w + .5, o)));
    for (let i = 0; i < 34; i++) L.push(tube([[(i / 33 - .5) * w, .06, .36], [(i / 33 - .5) * w, .02, .42], [(i / 33 - .5) * w + .008, .008, .48]], .009, .006, 4, 5));
  } else for (let i = 0; i < 30; i++) L.push(tube([[(i / 29 - .5) * w, .13, .22], [(i / 29 - .5) * w, .07, .24], [(i / 29 - .5) * w, .02, .24]], .010, .013, 4, 5));
  return together(L);
}
