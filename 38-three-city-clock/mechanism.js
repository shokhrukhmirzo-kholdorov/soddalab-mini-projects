// Gear mechanism inside the globe and the 24-hour ring around it. All wheels belong to one gear train: they turn by the number of their teeth
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { swap } from '../shared/utils.js';

const D2 = Math.PI * 2, MOD = .04;
export function gearWheel(N, { thick = .07, spokes = 5, hub = .11, m = MOD } = {}) {
  const rp = N * m / 2, ra = rp + m * .95, rd = rp - m * 1.1, s = new THREE.Shape(), q = Math.PI / N;
  for (let i = 0; i < N; i++) {
    const a = i / N * D2;
    [[rd, -.72], [rp, -.48], [ra, -.24], [ra, .24], [rp, .48], [rd, .72]].forEach(([r, k], j) => {
      const x = Math.cos(a + k * q) * r, y = Math.sin(a + k * q) * r;
      if (!i && !j) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  const inside = rd - Math.max(.045, rp * .11);
  if (spokes && inside > hub + .05) for (let i = 0; i < spokes; i++) {
    const y1 = .028 / inside, y2 = .028 / hub, a = i / spokes * D2, b = a + D2 / spokes, h = new THREE.Path();
    h.absarc(0, 0, inside, a + y1, b - y1, false); h.absarc(0, 0, hub, b - y2, a + y2, true); h.closePath(); s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -thick / 2);
  const o = [g, new THREE.CylinderGeometry(hub * .62, hub * .72, thick * 2, 20).rotateX(Math.PI / 2), new THREE.TorusGeometry(inside + .012, .012, 6, 48).translate(0, 0, thick / 2)];
  return mergeGeometries(o.map((x) => (x.index ? x.toNonIndexed() : x)));
}
// angle of wheel b, meshed with wheel a, from the angle of a; al: direction from a to b
const hook = (ta, Na, Nb, al) => al + Math.PI - Math.PI / Nb + (al - ta) * Na / Nb;

export function buildMechanism({ gold, open, weave }) {
  const G = new THREE.Group(), L = [];
  const g = (geo, mat, parent = G) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // front layer: 30 teeth in the center, five wheels around
  const Z = .12, mk = g(gearWheel(30, { thick: .09, spokes: 6, hub: .17 }), open); mk.position.z = Z;
  const around = [[30, 205], [24, 325], [24, 85], [20, 145], [20, 265], [20, 25]], stash = {};
  for (const [N, gr] of around) {
    const al = gr / 180 * Math.PI, d = (30 + N) * MOD / 2, m = g(stash[N] ??= gearWheel(N, { spokes: N > 20 ? 5 : 4 }), N === 24 ? open : gold);
    m.position.set(Math.cos(al) * d, Math.sin(al) * d, Z); L.push({ m, N, al });
  }
  // rosette in the center
  g(new THREE.CylinderGeometry(.19, .21, .06, 40).rotateX(Math.PI / 2), gold).position.z = Z + .09;
  g(new THREE.TorusGeometry(.13, .018, 8, 40), open).position.z = Z + .125;
  g(new THREE.SphereGeometry(.07, 24, 14), weave).position.z = Z + .13;
  // back layers: a large wheel and rings of posts
  const grid = g(gearWheel(60, { thick: .08, spokes: 8, hub: .3 }), gold); grid.position.z = -.32;
  const grid2 = g(gearWheel(40, { thick: .08, spokes: 6, hub: .2 }), weave); grid2.position.z = -.62;
  const X = [];
  for (const [r, w, z] of [[1.66, .07, -.32], [1.5, .05, -.62], [1.4, .05, .3]]) {
    const s = new THREE.Shape();
    s.absarc(0, 0, r, 0, D2);
    const h = new THREE.Path();
    h.absarc(0, 0, r - w, 0, D2, true);
    s.holes.push(h);
    if (z < 0 || r > 1.45) X.push(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 64 }).translate(0, 0, z));
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * D2;
    X.push(new THREE.CylinderGeometry(.018, .018, .34, 8).rotateX(Math.PI / 2).translate(Math.cos(a) * 1.6, Math.sin(a) * 1.6, -.47));
  }
  X.push(new THREE.CylinderGeometry(.05, .05, 1.1, 16).rotateX(Math.PI / 2).translate(0, 0, -.35));
  g(mergeGeometries(X.map((x) => (x.index ? x.toNonIndexed() : x))), gold);
  // tilted rings: like a celestial globe
  const slanted = [[1.86, .45, .2], [1.8, -.5, 1.1]].map(([r, a, b]) => {
    const m = g(new THREE.TorusGeometry(r, .022, 8, 110), gold);
    m.rotation.set(a, b, 0);
    return m;
  });
  // vertical axis
  const white = g(new THREE.CylinderGeometry(.035, .035, 3.9, 16), open); white.position.z = -.12;
  return { G, update({ teeth, f }) {   // teeth: how many teeth have passed through the train
    const a0 = teeth / 30 * D2; mk.rotation.z = a0;
    for (const q of L) q.m.rotation.z = hook(a0, 30, q.N, q.al);
    grid.rotation.z = -teeth / 60 * D2; grid2.rotation.z = teeth / 40 * D2;
    slanted[0].rotation.y = .2 + Math.sin(f * D2) * .5; slanted[1].rotation.y = 1.1 - Math.sin(f * D2 + 1) * .5;
  } };
}

// ---------- 24-hour ring: engraved numbers, the matching hours glow in green enamel ----------
function dial(low) {
  const W = low ? 3072 : 4096, H = W / 32, c = document.createElement('canvas'), k = H / 128;
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#10182c'; x.fillRect(0, 17 * k, W, 94 * k);
  x.fillStyle = '#ffe9b8';
  for (let i = 0; i < 24 * 6; i++) {
    const u = i / 144 * W, b = i % 6 === 0 ? 0 : i % 3 === 0 ? 26 : 12;
    if (b) {
      x.fillRect(u - 1.6 * k, 17 * k, 3.2 * k, b * k);
      x.fillRect(u - 1.6 * k, (111 - b) * k, 3.2 * k, b * k);
    }
  }
  x.font = `700 ${78 * k}px Bahnschrift, "DIN Alternate", "Roboto Condensed", Arial, sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (let h = 0; h < 24; h++) for (const s of h ? [0] : [0, W]) x.fillText(String(h).padStart(2, '0'), h / 24 * W + s, 67 * k);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  return t;
}
export const HR = 2.25, HB = .34;
export function timeRing({ gold, Q }) {
  const G = new THREE.Group(), u = { uA: { value: new THREE.Vector2(0, 0) }, uK: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ map: dial(Q.low), metalness: .85, roughness: .34, color: 0xf0c878 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = swap(s.fragmentShader, '#include <common>', '#include <common>\nuniform vec2 uA; uniform float uK;');
    s.fragmentShader = swap(s.fragmentShader, '#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv); float yz=smoothstep(.35,.75,tx.r), glaze=smoothstep(.13,.14,vMapUv.y)*smoothstep(.87,.86,vMapUv.y)*(1.-yz);
      float inside=smoothstep(uA.x-.0008,uA.x+.0008,vMapUv.x)*smoothstep(uA.y+.0008,uA.y-.0008,vMapUv.x)*uK; diffuseColor.rgb=mix(diffuseColor.rgb*tx.rgb,tx.rgb*.5,glaze); vec3 gE=mix(vec3(.0),vec3(.015,.34,.13),inside*glaze)+vec3(1.,.80,.46)*yz*smoothstep(.15,.17,vMapUv.y)*smoothstep(.85,.83,vMapUv.y)*.55;`);
    // the enamel lane and the numbers are not metal, so the reflection of the sky does not swallow the numbers
    s.fragmentShader = swap(s.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n float path=smoothstep(.13,.14,vMapUv.y)*smoothstep(.87,.86,vMapUv.y); metalnessFactor=mix(metalnessFactor,.05,path); roughnessFactor=mix(roughnessFactor,.52,path);');
    s.fragmentShader = swap(s.fragmentShader, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  m.customProgramCacheKey = () => 'ring38';
  const taken = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, HB, 160, 1, true), m);
  taken.castShadow = taken.receiveShadow = true;
  G.add(taken);
  const pr = [[2.06, -.15], [2.25, -.17], [2.285, -.17], [2.285, -.135], [2.235, -.13], [2.235, .13], [2.285, .135], [2.285, .17], [2.25, .17], [2.06, .15], [2.06, -.15]];
  const frame = new THREE.Mesh(new THREE.LatheGeometry(pr.map(([a, b]) => new THREE.Vector2(a, b)), 160), gold);
  frame.castShadow = frame.receiveShadow = true;
  G.add(frame);
  // fixed pointer at the front
  const s = new THREE.Shape(); s.moveTo(-.10, .13); s.lineTo(.10, .13); s.lineTo(0, -.06); s.closePath();
  const view = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  view.position.set(0, .235, 2.24);
  const B = new THREE.Group(); B.add(G, view);
  return { G: B, u, update(minutes, color, interval, k) {
    G.rotation.y = -minutes / 1440 * D2;
    view.material.color.copy(color);
    u.uA.value.set(interval[0] / 1440, interval[1] / 1440);
    u.uK.value = k;
  } };
}
// ---------- city ring: a golden lattice belt, a spoked plate below ----------
export function beltGeo(Q) {
  const L = [], n = Q.low ? 72 : 110, turned = (l) => L.push(new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), n));
  turned([[.855, -.02], [.855, .028], [.875, .036], [.925, .036], [.935, .024], [.935, -.006], [.92, -.02], [.855, -.02]]);
  turned([[.865, -.20], [.865, -.17], [.92, -.17], [.935, -.18], [.935, -.205], [.92, -.215], [.865, -.20]]);
  turned([[.902, -.1], [.91, -.092], [.918, -.1], [.91, -.108], [.902, -.1]]);
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * D2, g = new THREE.BoxGeometry(.018, .16, .03);
    g.translate(0, -.095, .905);
    g.rotateY(a);
    L.push(g);
  }
  turned([[0, -.06], [.86, -.06], [.86, -.045], [0, -.045]]);
  for (let i = 0; i < 8; i++) {
    const g = new THREE.BoxGeometry(.03, .06, .8);
    g.translate(0, -.09, .46);
    g.rotateY(i / 8 * D2);
    L.push(g);
  }
  turned([[0, -.24], [.13, -.24], [.2, -.16], [.24, -.06], [0, -.06]]);
  return mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g)));
}
