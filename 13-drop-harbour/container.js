// Container: corrugated walls, locking bars, corner castings; it separates into layers. Wooden crates inside.
import * as THREE from 'three';
import { Assembly, crate } from './base.js';
import { pattern, ease, lerp, mulberry32, wood } from '../shared/utils.js';
import { CONTAINER } from './setting.js';

const { l: L, h: H, w: W } = CONTAINER, WHITE = 0xffffff, ASH = 0x9aa0a2;

// corrugated surface: ribs along the u axis, the outer face looks to +z
function corrugated(breadth, tallness, ribs, depth = .16) {
  const P = [], N = [], U = [], I = [], setSamples = [[0, 0], [.22, 0], [.36, -1], [.64, -1], [.78, 0], [1, 0]], q = [];
  for (let i = 0; i < ribs; i++) for (let j = 0; j < 5; j++) q.push([setSamples[j], setSamples[j + 1]].map(([u, z]) => [(-.5 + (i + u) / ribs) * breadth, z * depth]));
  for (const roof of [1, -1]) for (const [[x0, z0], [x1, z1]] of q) {
    const s = P.length / 3, l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * roof, nz = (x1 - x0) / l * roof, d = roof < 0 ? .05 : 0;
    for (const [x, z, y] of [[x0, z0, -.5], [x1, z1, -.5], [x1, z1, .5], [x0, z0, .5]]) {
      P.push(x, y * tallness, z - d);
      N.push(nx, 0, nz);
      U.push(x / breadth + .5, y + .5);
    }
    roof > 0 ? I.push(s, s + 1, s + 2, s, s + 2, s + 3) : I.push(s, s + 2, s + 1, s, s + 3, s + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// when the object is used scaled down (the truck on the desk), its roughness gets finer by the same factor
export function paintMat(itemName = 'container-paint', o = {}, small = 1) {
  return pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .5, metalness: .25, ...o }), itemName + small, `
    if(min(vColor.r,min(vColor.g,vColor.b))<.985) diffuseColor.rgb=vColor.rgb;   // locking bars and castings are not painted
    float a=fb3(vP*.55+3.), b=n3(vP*7.), white=smoothstep(.62,.80,fb3(vec3(vP.x*2.2,vP.y*.35,vP.z*2.2)+9.)), zg=smoothstep(.70,.78,fb3(vP*1.9+21.))*smoothstep(.45,.75,b);
    diffuseColor.rgb*=.80+.34*a+.05*b; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.55,.5),white*.35); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.05,.025),zg*.75);
    slR=.82+.5*a+zg*.8; slH=a*.02+b*.004;`, { relief: .6 * small });
}

function door() {   // one door leaf: hinge at x=0, extends to +x, outer face +z
  const y = new Assembly(), e = W / 2 - .16, b = H - .5;
  y.place(corrugated(e - .2, b - .3, 4, .10), WHITE, e / 2, 0, .05);
  for (const s of [-1, 1]) y.crate(e, .2, .2, WHITE, e / 2, s * (b / 2 - .1), .02, .04);
  y.crate(.2, b, .2, WHITE, .1, 0, .02, .04);
  y.crate(.2, b, .2, WHITE, e - .1, 0, .02, .04);
  for (const x of [e * .34, e * .78]) {
    y.cylinder(.065, .065, b + .1, 0xd5dadd, x, 0, .26, 0, 0, 0, 10);
    for (const v of [-b * .5, -b * .22, b * .22, b * .5]) y.crate(.26, .16, .16, ASH, x, v, .2, .03);
    y.crate(.62, .10, .08, 0xe6eaec, x + (x < e / 2 ? .22 : -.22), -b * .1, .33, .03);
  }
  for (const v of [-.36, 0, .36]) y.crate(.18, .26, .22, ASH, .02, v * b, .06, .03); return y;
}

const stash = {};
function geometries() {
  if (stash.g) return stash.g; const g = stash.g = {}, r = .30;
  let y = new Assembly();
  const castPart = (y, v) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) y.crate(.62, .5, .55, 0xe9e2da, a * (L / 2 - .30), v, b * (W / 2 - .26), .06);
  };
  const roof = corrugated(L - .5, W - .5, 16, .10);
  roof.rotateX(-Math.PI / 2);
  y.place(roof, WHITE, 0, H / 2 - .12, 0);
  for (const s of [-1, 1]) {
    y.crate(L, r, r, WHITE, 0, H / 2 - r / 2, s * (W / 2 - r / 2), .05);
    y.crate(r, r, W, WHITE, s * (L / 2 - r / 2), H / 2 - r / 2, 0, .05);
  }
  castPart(y, H / 2 - .24);
  g.roof = y.geometry();
  y = new Assembly();
  y.crate(L - .4, .16, W - .4, 0x8a6a48, 0, -H / 2 + .42, 0, .04);
  for (let i = 0; i < 9; i++) y.crate(.2, .28, W - .5, WHITE, (i / 8 - .5) * (L - 1.2), -H / 2 + .2, 0, .03);
  for (const s of [-1, 1]) {
    y.crate(L, .42, r, WHITE, 0, -H / 2 + .21, s * (W / 2 - r / 2), .05);
    y.crate(r, .42, W, WHITE, s * (L / 2 - r / 2), -H / 2 + .21, 0, .05);
  }
  castPart(y, -H / 2 + .25);
  g.flooring = y.geometry();
  y = new Assembly(); for (const s of [-1, 1]) y.crate(.32, H - 1, .34, WHITE, 0, 0, s * (W / 2 - .17), .06); g.column = y.geometry();
  g.door = door().geometry();
  // half a wall: hinge at x=0 (the corner post), extends to +x, outer face +z
  y = new Assembly(); y.place(corrugated(L / 2 - .34, H - .72, 9), WHITE, L / 4 - .02 + .15, 0, .02); g.wall = y.geometry();
  // a closed copy, seen from afar
  y = new Assembly();
  y.geo(g.roof, null);
  const m = new THREE.Matrix4();
  for (const s of [0, Math.PI]) {
    m.makeRotationY(s).multiply(new THREE.Matrix4().makeTranslation(0, 0, W / 2 - .06));
    y.geo(corrugated(L - .6, H - .7, 13), WHITE, m);
    m.makeRotationY(s + Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, L / 2 - .06));
    y.geo(corrugated(W - .5, H - .6, 6, .1), WHITE, m);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) y.crate(.32, H - 1, .34, WHITE, a * (L / 2 - .16), 0, b * (W / 2 - .17), .05);
  for (const s of [-1, 1]) {
    y.plain(L, .42, r, WHITE, 0, -H / 2 + .21, s * (W / 2 - r / 2));
    y.plain(r, .42, W, WHITE, s * (L / 2 - r / 2), -H / 2 + .21, 0);
  }
  g.whole = y.geometry();
  return g;
}

function writing(id, w, h, fontSize) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.draw = (id, weave) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = weave ? '#16282c' : '#fff6ea';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `700 ${fontSize}px Bahnschrift, "DIN Alternate", "Roboto Condensed", Arial, sans-serif`;
    x.fillText(id, w / 2, h * .42, w * .94);
    x.font = `600 ${fontSize * .24}px Bahnschrift, "Roboto Condensed", Arial, sans-serif`;
    x.fillText('22G1   UZ', w / 2, h * .82);
    t.needsUpdate = true;
  };
  t.draw(id);
  return t;
}

// the container that separates
export function buildContainer(small = 1) {
  const g = geometries(), o = new THREE.Group(), mat = paintMat(undefined, {}, small),
    tex = writing('SL-042', 512, 256, 128), yMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  const M = (geo, parent = o) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }, roof = M(g.roof), floor = M(g.flooring), edge = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); o.add(c); M(g.column, c); const leaves = [], dev = [];
    // end (doors): outer face ±x
    for (const b of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * .02, 0, b * (W / 2 - .1));
      const m = M(g.door, p);
      m.rotation.y = s * Math.PI / 2;
      m.scale.x = s * b > 0 ? 1 : -1;
      c.add(p);
      leaves.push([p, b]);
    }
    for (const b of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(0, 0, b * (W / 2 - .08));
      const m = M(g.wall, p);
      m.scale.set(-s, 1, b);
      c.add(p);
      dev.push([p, b]);
      if (s * b < 0) {
        const y = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), yMat);
        y.position.set(-s * 3.75, 1.0, b * .035);
        if (b < 0) y.rotation.y = Math.PI;
        y.renderOrder = 2;
        p.add(y);
      }
    }
    edge.push({ c, s, leaves, dev });
  }
  // the number is dark on a light container: white letters would disappear on a white wall
  o.color = (c) => { mat.color.set(c); }; o.writeNumber = (id) => tex.draw(id, mat.color.r + mat.color.g + mat.color.b > 1.4);
  // u: 0 closed, 1 separated into layers; h: a light float
  o.separate = (u, h = 0) => {
    const e1 = ease(0, .55, u), e2 = ease(.18, .85, u), e3 = ease(.3, 1, u);
    roof.position.y = 4.1 * e1 + h * .10 * u;
    roof.rotation.z = .055 * e1;
    floor.position.y = -3.7 * e2 - h * .10 * u;
    floor.rotation.z = -.04 * e2;
    for (const { c, s, leaves, dev } of edge) {
      c.position.set(s * (L / 2 - .16 + 5.6 * e2), h * s * .12 * u, 0);
      for (const [p, b] of leaves) p.rotation.y = s * b * 1.32 * e3;
      for (const [p, b] of dev) p.rotation.y = -s * b * .27 * e3;
    }
  };
  o.separate(0); return o;
}

export function pile(places, shadow = true) {   // [{m: Matrix4, color}]
  const o = new THREE.InstancedMesh(geometries().whole, paintMat(), places.length),
    c = new THREE.Color();
  places.forEach((j, i) => { o.setMatrixAt(i, j.m); o.setColorAt(i, c.set(j.color)); });
  o.castShadow = shadow;
  o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}

// ---------- wooden crates ----------
function crateGeo() {
  const y = new Assembly(), t = .11, a = 1; y.plain(.93, .93, .93, 0xb98a55, 0, 0, 0);
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    y.crate(a, t, t, 0xd8ab72, 0, s * (.5 - t / 2), k * (.5 - t / 2), .015);
    y.crate(t, a, t, 0xcf9f66, s * (.5 - t / 2), 0, k * (.5 - t / 2), .015);
    y.crate(t, t, a, 0xd2a46c, s * (.5 - t / 2), k * (.5 - t / 2), 0, .015);
  }
  for (let f = 0; f < 4; f++) for (const s of [-1, 1]) {
    const m = new THREE.Matrix4().makeRotationY(f * Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, .475)).multiply(new THREE.Matrix4().makeRotationZ(s * Math.PI / 4));
    y.geo(crate(1.13, .095, .05 + (s > 0 ? .012 : 0), .012), 0xdcb27a, m);
  }
  return y.geometry();
}
export const CRATE_MAX = 14;
export function buildCrates() {
  const mat = wood(0xe8c79a, 'y', { density: 1.6, snow: .62, r: .72, lacquer: 0 }); mat.vertexColors = true;
  const o = new THREE.InstancedMesh(crateGeo(), mat, CRATE_MAX), M = new THREE.Matrix4(),
    P = new THREE.Vector3(), Qt = new THREE.Quaternion(), S = new THREE.Vector3(),
    E = new THREE.Euler(), c = new THREE.Color();
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  for (let i = 0; i < CRATE_MAX; i++) o.setColorAt(i, c.set(0xffffff));
  let R = [];
  o.configure = (cargo) => {   // the size of a crate comes from the weight of its row; the closed layout is 2x2 rows, the open one is loose
    R = [];
    const r = mulberry32(cargo.weight), most = Math.max(...cargo.contents.map((t) => t.unit));
    cargo.contents.forEach((t, q) => {
      for (let i = 0; i < t.quantity; i++) R.push({ q, k: lerp(1.25, 2.02, Math.sqrt(t.unit / most)), b: (r() - .5) * .5, a: r() * 6.28 });
    });
    const n = R.length, order = R.map((_, i) => i).sort((a, b) => R[b].k - R[a].k), us = Math.ceil(n / 4);
    order.forEach((i, j) => {
      const u = Math.floor(j / 4), x = us > 1 ? (u / (us - 1) - .5) * Math.min(9, us * 2.35 - 2.35) : 0,
        e = R[i];
      e.p = [x, -H / 2 + .52 + (j % 4 > 1 ? 2.02 : 0) + e.k / 2, (j % 2 ? 1 : -1) * 1.06];
    });
    // open state: the largest one in the center, rings around it
    order.forEach((i, j) => {
      const e = R[i];
      if (j === 0) { e.o = [0, .1, .6]; e.o3 = 1.5; return; } const inside = j <= Math.min(5, n - 1), m = inside ? Math.min(5, n - 1) : n - 6, k = inside ? j - 1 : j - 6, a = (k + (inside ? .15 : .5)) / m * 6.283 + (inside ? .5 : 0);
      e.o = [Math.cos(a) * (inside ? 3.7 : 5.9), Math.sin(a) * (inside ? 2.6 : 3.0), (j % 3 - 1) * .9];
      e.o3 = .96;
    });
    // the crates move to where they touch neither each other nor the opened walls
    for (let q = 0; q < 160; q++) for (let i = 0; i < n; i++) {
      const A = R[i], ra = A.k * A.o3 * .62, cx = 5.5 - ra, cy = 4.4 - ra;
      for (let j = i + 1; j < n; j++) {
        const Z = R[j], needed = ra + Z.k * Z.o3 * .62 + .12, dx = Z.o[0] - A.o[0], dy = Z.o[1] - A.o[1], l = Math.hypot(dx, dy) || .01, f = (needed - l) / 2 / l;
        if (f > 0) { A.o[0] -= dx * f; A.o[1] -= dy * f; Z.o[0] += dx * f; Z.o[1] += dy * f; }
      }
      A.o[0] = Math.min(cx, Math.max(-cx, A.o[0])); A.o[1] = Math.min(cy, Math.max(-cy, A.o[1]));
    }
  };
  o.update = (u, base, clock, choice, wave) => {
    for (let i = 0; i < CRATE_MAX; i++) {
      const e = R[i]; if (!e) { o.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; }
      const k = ease(.22 + .03 * (i % 5), .9 + .02 * (i % 5), u), yo = (choice === e.q ? 1 : 0) * k, tb = wave(3 + i % 3, e.a) * .13 * k;
      P.set(lerp(e.p[0], e.o[0], k), lerp(e.p[1], e.o[1], k) + tb, lerp(e.p[2], e.o[2] + yo * 1.1, k));
      Qt.setFromEuler(E.set((.10 * wave(2, e.a) + .1) * k, (e.b * 1.6 + .16 * wave(1, e.a)) * k, .06 * wave(2, e.a + 2) * k));
      S.setScalar(e.k * lerp(1, e.o3 + yo * .16, k));
      o.setMatrixAt(i, M.compose(P, Qt, S).premultiply(base));
      const x = choice < 0 || choice === undefined ? 1 : choice === e.q ? 1.35 : .92;
      o.setColorAt(i, c.setRGB(x, x, x));
    }
    o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true;
  };
  return o;
}
