// Portals: seven departments split off the surface of the vase. The chosen one lands on the waist of the vase and its doors open.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { tex, finish, normalMap, canvas } from './draw.js';
import { drawPortal, archPoint, PT } from './patterns.js';
import { glazeMat, U, ARCH_GL, edgeWall } from './materials.js';
import { DEPARTMENTS } from './data.js';
import { PM, PY, RB, SHELF, vaseR } from './vase.js';

const TIME = new THREE.Vector3(0, PY + PM * .4, .505), ZE = .467, ZO = .437;      // plane of the door front and of the door (in vase units)
export const DOOR_Z = .445, THRESHOLD_Y = PY + PM * PT.y0;
const rr = (y) => .517 - .3 * (y - .88) ** 2;
// a point of the portal (in drawing units) -> vase units, relative to the center
const fold = (x, y, h) => {
  const Y = PY + PM * y, a = PM * x / RB, r = rr(Y) + h;
  return [Math.sin(a) * r - TIME.x, Y - TIME.y, Math.cos(a) * r - TIME.z];
};

// map for the relief: the doorway is at border height, its edges are soft
function shift(k) {
  const o = canvas(k.width, k.height), c = o.getContext('2d', { willReadFrequently: true }), S = k.height / .8;
  c.filter = `blur(${(S * .0016).toFixed(2)}px)`;
  c.drawImage(k, 0, 0);
  c.filter = 'none';
  c.translate(k.width / 2, k.height);
  c.beginPath();
  archPoint(PT.w + .010, PT.ys, PT.rise + .014, -.01, 24).forEach(([x, y], i) => (i ? c.lineTo(x * S, -y * S) : c.moveTo(x * S, -y * S)));
  c.fillStyle = '#d2d2d2';
  c.fill();
  c.fillStyle = '#dedede';
  c.fillRect(-.28 * S, -.0325 * S, .56 * S, .04 * S);
  return o;
}
function geometry(highK, nx, ny) {
  const c = highK.getContext('2d'), W = highK.width, H = highK.height, D = c.getImageData(0, 0, W, H).data, p = [], n = [], uv = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny, x = (u - .5) * .56, y = v * .8, h = D[(Math.min(H - 1, Math.floor((1 - v) * H)) * W + Math.min(W - 1, Math.floor(u * W))) * 4] / 255, a = PM * x / RB;
    p.push(...fold(x, y, (h - .25) * .034));
    n.push(Math.sin(a), 0, Math.cos(a));
    uv.push(u, v);
    if (i && j) {
      const o = j * (nx + 1) + i, q = o - nx - 1;
      ix.push(q - 1, q, o - 1, o - 1, q, o);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  return g;
}

function doorLeafGeo(s) {
  const P = archPoint(PT.w - .0015, PT.ys, PT.rise - .002, PT.y0 + .002, 16).filter(([x]) => x >= -1e-6).map(([x, y]) => [Math.max(x, .0006), y]), sh = new THREE.Shape();
  sh.moveTo(.0006, PT.y0 + .002);
  P.forEach(([x, y]) => sh.lineTo(x, y));
  const g = new THREE.ExtrudeGeometry(sh, { depth: .014, bevelEnabled: false, curveSegments: 12 }), a = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) * s, y = a.getY(i);
    uv.setXY(i, x / .56 + .5, y / .8);
    a.setXYZ(i, (x - s * PT.w) * PM, (y - .4) * PM, a.getZ(i) - .014);          // finial: a hook, front at z = 0
  }
  const nz = g.attributes.normal;
  for (let i = 0; i < a.count; i++) if (Math.abs(nz.getZ(i)) < .5) uv.setXY(i, .012, .988);
  if (s < 0) for (let i = 0; i < a.count; i += 3) for (const t of [a, uv]) {     // mirrored order
    for (let q = 0; q < t.itemSize; q++) {
      const e = t.array[(i + 1) * t.itemSize + q];
      t.array[(i + 1) * t.itemSize + q] = t.array[(i + 2) * t.itemSize + q];
      t.array[(i + 2) * t.itemSize + q] = e;
    }
  }
  g.computeVertexNormals();
  return g;
}

export function buildPortals(Q) {
  const g = new THREE.Group(), small = Q.low ? 420 : 640, large = Q.low ? 1400 : 2048;
  g.position.y = SHELF;
  const bk = finish(drawPortal(DEPARTMENTS[3], Q.low ? 700 : 1100, true)), nm = normalMap(bk, 7), sk = shift(bk), geo = geometry(sk, Q.low ? 50 : 84, Q.low ? 72 : 120), geoY = geometry(sk, Q.low ? 130 : 230, Q.low ? 186 : 330), leafGeos = [doorLeafGeo(-1), doorLeafGeo(1)];
  const outer = edgeWall(archPoint(PT.W, PT.YS, PT.RISE, 0, 26), (x, y, k) => fold(x, y, .0255 - k * .13), 3, true), lowerPart = edgeWall([[.28, 0], [.14, 0], [0, 0], [-.14, 0], [-.28, 0]], (x, y, k) => fold(x, y, .024 - k * .13), 3, true);
  const cut = edgeWall(archPoint(PT.w, PT.ys, PT.rise, PT.y0, 18), (x, y, k) => {
    const o = fold(x * 1.055, y + (y > PT.ys ? (y - PT.ys) * .05 : 0), .008), z = ZO - TIME.z, X = x * PM;
    return [lerp(o[0], X, k), o[1], lerp(o[2], z, k)];
  }, 2, false);
  const under = new THREE.BoxGeometry(PT.w * 2 * PM, .012, .05);
  const edge = glazeMat({ title: 'edge', color: 0xeadcc0, dense: [9, 2], side: THREE.DoubleSide }), brass = new THREE.MeshStandardMaterial({ color: 0xd9a040, metalness: 1, roughness: .28 });
  const ring = new THREE.TorusGeometry(.0125, .0022, 10, 28), button = new THREE.SphereGeometry(.0055, 14, 10);
  const mat = (map, i, isDoor) => glazeMat({
    title: isDoor ? 'doorLeaf' : 'portal', map, normalMap: nm, dense: [6, 8], power: .3, roughness: .32, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0,
    ...(isDoor ? {} : { head: ARCH_GL, code: `vec2 pp=vec2((vQ.x-.5)*.56,vQ.y*.8); if(rv(pp,.281,.5,.301)<0.||(pp.y>.031&&rv(pp,.1345,.3,.1695)>0.)) discard;` }),
  });
  const largeMaps = {};
  // a large drawing only when needed; on the live page in advance and in parts
  const largeMap = (i) => (largeMaps[i] ||= tex(finish(drawPortal(DEPARTMENTS[i], large, false)), { exact: 16 }));
  g.prepare = function* (i, renderer) {
    if (largeMaps[i]) return;
    const k = yield* drawPortal(DEPARTMENTS[i], large, false);
    yield;
    renderer.initTexture(largeMaps[i] ||= tex(k, { exact: 16 }));
  };
  const P = DEPARTMENTS.map((b, i) => {
    const o = new THREE.Group(), map = tex(finish(drawPortal(b, small, false))), m = mat(map, i, false), mt = mat(map, i, true), front = new THREE.Mesh(geo, m);
    const T = [-1, 1].map((s, q) => {
      const h = new THREE.Group(), t = new THREE.Mesh(leafGeos[q], mt);
      h.position.set(s * PT.w * PM, 0, ZE - TIME.z);
      const hl = new THREE.Mesh(ring, brass), tg = new THREE.Mesh(button, brass);
      hl.position.set(-s * (PT.w - .02) * PM, -.112, .006);
      hl.rotation.x = -.12;
      tg.position.set(-s * (PT.w - .02) * PM, -.099, .003);
      h.add(t, hl, tg);
      o.add(h);
      return h;
    });
    const os = new THREE.Mesh(under, edge);
    os.position.set(0, THRESHOLD_Y - .006 - TIME.y, 0.452 - TIME.z);
    o.add(front, new THREE.Mesh(outer, edge), new THREE.Mesh(lowerPart, edge), new THREE.Mesh(cut, edge), os);
    o.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; });
    Object.assign(o, { T, m, mt, map, front });
    front.userData.department = i;
    g.add(o);
    return o;
  });
  // place in the menu: an arc on wide screens, a ring around the vase on upright ones
  const place = (i, upright, O) => {
    const d = i - 3, a = Math.abs(d);
    if (upright) {
      const t = d * .60;
      O.p.set(Math.sin(t) * .78, 1.04 + Math.cos(t) * 1.02, -.02 + .05 * a);
      O.s = .50 - .025 * a;
      O.b = -d * .10;
    } else {
      O.p.set(d * .64 - Math.sign(d) * .035 * a * a, 1.98 - .085 * a * a, -.06 + .04 * a);
      O.s = .86 - .105 * a;
      O.b = -d * .24;
    }
  };
  const A = { p: new THREE.Vector3() }, a = new THREE.Vector3();
  // v: time; then the chosen department; hover values 0..1; upright screen; the open door
  g.update = ({ v, choice, above, upright, wave, largeAllowed, live }) => {
    P.forEach((o, i) => {
      const d = i - 3, k = Math.abs(d) * .16, chosen = i === choice, ch = ease(4.3 + k, 6.1 + k, v), returning = chosen ? ease(33.45, 34.7, v) : ease(9.2 + k * .5, 10.5 + k * .5, v), e = ch * (1 - returning);
      o.visible = e > .001;
      if (!o.visible) return;
      place(i, upright, A);
      const n = above[i], th = d * .46, y0 = .98 - .06 * Math.abs(d), r0 = vaseR(y0) - .006, qo = chosen ? ease(9.35, 11.15, v) : 0;
      A.p.y += wave(5, i * 1.3) * .012 + n * .03;
      A.p.z += n * .16;
      A.s *= 1 + n * .10;
      // from its place on the vase to the menu, along an arc that bends outwards
      const e1 = chosen && qo > 0 ? 1 : e, arc = Math.sin(Math.PI * e1) * .45;
      a.set(Math.sin(th) * (r0 + arc), y0, Math.cos(th) * (r0 + arc));
      o.position.lerpVectors(a, A.p, ease(0, 1, e1));
      o.position.z += Math.sin(Math.PI * e1) * .25 * (1 - Math.abs(d) / 5);
      let s = lerp(.10, A.s, e1), turn = lerp(th, A.b, e1), thick = lerp(.12, 1, ease(0, .5, e1));
      if (qo > 0) {
        const q = Math.sin(Math.PI * qo), z = o.position.z, xy = ease(0, .8, qo);          // first it comes to face its place, then it settles in
        o.position.lerp(TIME, xy);
        o.position.z = lerp(z, TIME.z, qo) + q * .55;
        s = lerp(A.s, 1, qo);
        turn = lerp(A.b, 0, qo);
        // on the way back it sinks into the surface of the vase
        const y = returning;
        s = lerp(s, .03, y);
        thick = lerp(1, .12, ease(.4, 1, y));
        o.position.z += .016 * ease(0, .35, y) - .034 * ease(.86, 1, y);       // it stays slightly above the surface until it is small, and sinks at the end
      }
      o.position.z += .001;
      o.rotation.set(0, turn, 0);
      o.scale.set(s, s, s * thick);
      const oc = chosen ? ease(11.5, 13.3, v) * (1 - ease(31.7, 33.0, v)) : 0;
      o.T[0].rotation.y = -oc * 1.24;
      o.T[1].rotation.y = oc * 1.24;
      const mp = chosen && largeAllowed && (largeMaps[i] || !live || v > 10.6) ? largeMap(i) : o.map;
      o.front.geometry = chosen && largeAllowed ? geoY : geo;
      if (o.m.map !== mp) o.m.map = o.mt.map = o.m.emissiveMap = o.mt.emissiveMap = mp;
      o.m.emissiveIntensity = o.mt.emissiveIntensity = n * .22 * (1 - qo);
    });
  };
  Object.assign(g, { P, largeMap });
  return g;
}
