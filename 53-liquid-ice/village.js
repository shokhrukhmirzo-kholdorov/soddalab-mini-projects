// The shore: snowy ground, trees, log cabins whose windows light up
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { snowGround, glowSprite, snowMaterial, hills } from './nature.js';
import { keys, mulberry32, pattern, ease } from './utils.js';
import { LAKE_Y } from './lake.js';

const M = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g.index ? g.toNonIndexed() : g; };
const box = (a, b, c, ...q) => M(new THREE.BoxGeometry(a, b, c), ...q);

// a layer of snow with rounded edges (on a roof)
function snowSlab(a, b, c) { const g = new THREE.BoxGeometry(a, b, c, 14, 3, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) / a * 2, y = p.getY(i) / b, z = p.getZ(i) / c * 2; const e = Math.max(Math.abs(x) ** 6, Math.abs(z) ** 6); if (y > 0) y *= 1 - .75 * e; y += (hills(x * 2.1 + 5, z * 2.3 + 9, 2) - .4) * .5 * (y > 0 ? 1 : 0); p.setXYZ(i, x * a / 2 * (y > 0 ? .985 : 1), y * b, z * c / 2); }
  g.computeVertexNormals(); return g; }

function cabin(mat, w = 2.4, h = 1.1, d = 1.9) {
  const G = new THREE.Group(), T = [], O = [], R = [], Q = [], n = 8, r = h / n / 2, base = .16, rise = .95, pitch = Math.atan2(rise, d / 2 + .02);
  // stone base, log walls (front and back along x, sides along z)
  R.push(box(w + .1, .34, d + .1, 0, 0, 0));
  for (let i = 0; i < n; i++) { const y = base + r + i * r * 2; for (const s of [-1, 1]) { T.push(M(new THREE.CylinderGeometry(r * 1.05, r * 1.05, w + .26, 9), 0, y, s * d / 2, 0, 0, Math.PI / 2)); T.push(M(new THREE.CylinderGeometry(r * 1.05, r * 1.05, d + .26, 9), s * w / 2, y + r * .5, 0, Math.PI / 2)); } }
  T.push(box(w - .02, h, d - .02, 0, base + h / 2, 0));
  // gable
  const sh = new THREE.Shape([new THREE.Vector2(-d / 2 - .04, 0), new THREE.Vector2(d / 2 + .04, 0), new THREE.Vector2(0, rise)]);
  T.push(M(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }), -w / 2, base + h, 0, 0, Math.PI / 2));
  // roof boards and snow
  const L = Math.hypot(rise, d / 2) + .32;
  for (const s of [-1, 1]) { const cy = base + h + rise / 2 - .06, cz = s * (d / 4 + .09); T.push(M(new THREE.BoxGeometry(w + .56, .07, L), 0, cy + .03, cz, s * pitch)); Q.push(M(snowSlab(w + .62, .22, L + .06), 0, cy + .15, cz + s * .05, s * pitch)); }
  Q.push(M(snowSlab(w + .6, .2, .42), 0, base + h + rise + .11, 0));
  // chimney
  R.push(box(.28, .8, .28, w * .26, base + h + rise * .85, -.25)); Q.push(M(snowSlab(.36, .16, .36), w * .26, base + h + rise * .85 + .46, -.25));
  // windows: lit pane, frames, snow on the sill
  const windowAt = (x, y, z, a, b, ry) => { const u = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), P = (k) => [x + u.x * k, y, z + u.z * k]; O.push(box(a, b, .02, ...P(.08), 0, ry)); const q = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry));
    for (const e of [-1, 0, 1]) { const c = P(.10); T.push(box(e ? .055 : .028, b + .1, .06, c[0] + q.x * e * a / 2, y, c[2] + q.z * e * a / 2, 0, ry)); T.push(box(a + .12, e ? .055 : .028, .06, c[0], y + e * b / 2, c[2], 0, ry)); }
    const c = P(.14); Q.push(M(snowSlab(a + .2, .08, .14), c[0], y - b / 2 + .06, c[2], 0, ry)); };
  windowAt(-w * .27, .78, d / 2, .52, .48, 0); windowAt(w * .30, .78, d / 2, .52, .48, 0);
  for (const s of [-1, 1]) { windowAt(s * w / 2, .78, -.35, .5, .48, s * Math.PI / 2); windowAt(s * w / 2, .78, .45, .5, .48, s * Math.PI / 2); windowAt(s * w / 2, base + h + .32, 0, .42, .4, s * Math.PI / 2); }
  // door, porch, steps, lantern
  T.push(box(.44, .82, .06, .02, .57, d / 2 + .09)); O.push(box(.2, .2, .02, .02, .78, d / 2 + .125)); T.push(box(w + .1, .07, .62, 0, .16, d / 2 + .36));
  for (const x of [-w / 2, -.42, .46, w / 2]) T.push(box(.075, 1.05, .075, x, .66, d / 2 + .62));
  for (const x of [-(w / 2 + .42) / 2, (w / 2 + .46) / 2]) for (const y of [.34, .52]) T.push(box(w / 2 - .44, .04, .05, x, y, d / 2 + .62));
  T.push(M(new THREE.BoxGeometry(w + .3, .05, .78), 0, 1.2, d / 2 + .38, .16)); Q.push(M(snowSlab(w + .34, .15, .82), 0, 1.29, d / 2 + .39, .16)); O.push(box(.09, .12, .09, .32, .98, d / 2 + .5));
  const add = (a, m, s = true) => { const o = new THREE.Mesh(mergeGeometries(a.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })), m); o.castShadow = o.receiveShadow = s; G.add(o); };
  add(T, mat.planks); add(R, mat.stone); add(Q, mat.snow); add(O, mat.pane, false); return G;
}

const shoreWidth = (z) => keys(z, [[-62, .2], [-50, 3.4], [-34, 6.6], [-24, 5.2], [-15, 4.4], [-6, 5.4], [3, 8.5], [9, 10]]);
export function buildVillage({ Q, forest }) {
  const G = new THREE.Group(), uN = { value: 1 }, r = mulberry32(21);
  const mat = {
    planks: pattern(new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: .85 }), 'li-planks', 'float a=fb3(vP*vec3(3.,14.,14.)), b=n3(vP*vec3(9.,60.,60.)); diffuseColor.rgb*=.45+.75*a+.3*b; slH=b*.004; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.88,1.),smoothstep(.62,.8,n3(vP*9.)*.6+vNo.y*.4)*.5);'),
    stone: pattern(new THREE.MeshStandardMaterial({ color: 0x8b8f98, roughness: .95 }), 'li-stone', 'float y=crack(vP*vec3(6.,8.,6.)); diffuseColor.rgb*=.4+.7*smoothstep(0.,.14,y)*(.6+.6*n3(vP*6.)); slH=smoothstep(0.,.15,y)*.02;'),
    snow: snowMaterial({ tint: 0xf1f6ff }),
    pane: pattern(new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1 }), 'li-pane', 'float a=n3(vP*vec3(5.,3.,5.)), b=n3(vP*vec3(17.,11.,17.)); paneGlow=mix(vec3(1.,.50,.13),vec3(1.,.78,.36),a*.7+b*.4)*(.55+.9*a)*uN;', { relief: 0, uniforms: { uN }, head: 'uniform float uN; vec3 paneGlow;' }),
  };
  const oldCompile = mat.pane.onBeforeCompile; mat.pane.onBeforeCompile = (sh) => { oldCompile(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=paneGlow;'); };
  const groundMat = pattern(new THREE.MeshPhysicalMaterial({ color: 0xeaf2ff, roughness: .8, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color(0xa9c8ff) }), 'li-ground', 'float a=fb3(vP*1.1), b=n3(vP*14.), u=h13(floor(vP*42.)); diffuseColor.rgb*=.84+.24*a+.05*b; float m=smoothstep(.45,.0,vP.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.70,.88)*(.7+.5*a),m*.55); slH=a*.12+b*.012; slR=u>.985?.2:1.;');
  const ground = snowGround({ width: 64, len: 72, segments: Q.lite ? 130 : 230, power: .55, period: .55, mat: groundMat, shape: (x, z0) => { const z = z0 - 26, e = Math.abs(x) - shoreWidth(z) - (hills(x * .4 + 3, z * .45 + 8, 3) - .45) * 2.6; return e < 0 ? Math.max(e * .8, -1.6) - .06 : .10 * ease(0, .5, e) + .24 * Math.min(e, 5) + .35 * Math.max(0, e - 6) ** 1.1 * .6; } });
  ground.position.set(0, LAKE_Y, -26); G.add(ground); const Y = (x, z) => LAKE_Y + ground.height(x, z + 26);
  // cabins
  const glows = [], model = cabin(mat), spots = [[5.5, -17.5, -.62, 1.12], [-5.7, -20.5, .55, 1.05], [7.9, -23.5, -.5, 1.05], [-8.2, -26, .45, 1], [5.9, -30, -.3, 1], [-6.6, -33, .35, 1], [10.6, -18.5, -.8, 1.1], [-10.8, -19.5, .75, 1.1]];
  for (const [x, z, a, k] of spots) { const o = model.clone(); o.position.set(x, Y(x, z) - .12, z); o.rotation.y = a; o.scale.setScalar(k); G.add(o); const n = glowSprite(0xffb866, 4.4 * k, 1); n.position.set(x + Math.sin(a) * 1.5, Y(x, z) + .8, z + Math.cos(a) * 1.5); G.add(n); glows.push(n); }
  const lamps = [[4.6, -15.4], [-4.9, -18.4]].map(([x, z]) => { const l = new THREE.PointLight(0xffbe78, 0, 11, 1.6); l.position.set(x, LAKE_Y + 1.5, z); G.add(l); return l; });
  // trees: pictures of the samples at random places
  const trees = [], taken = spots.map(([x, z]) => [x, z]); let u = 0; const N = Q.lite ? 30 : 48;
  while (trees.length < N && u++ < 900) { const z = -9 - r() * 40, x = (r() < .5 ? -1 : 1) * (shoreWidth(z) + .9 + r() * r() * 9); if (taken.some(([a, b]) => Math.hypot(a - x, (b - z) * .7) < 2.1) || spots.some(([a, b]) => z > b && z < b + 5 && Math.abs(x - a) < 1.9)) continue; taken.push([x, z]);
    r(); const k = .55 + r() * .55; trees.push([x, Y(x, z) - .15, z, k, k * (.95 + r() * .2), trees.length % 6]); }
  G.add(forest.mesh(trees));
  // e: warmth of the evening, 0..1
  function update(s, e) { forest.U.uEvening.value = e; uN.value = .10 + e * 4.65; glows.forEach((o, i) => { const m = .92 + .08 * Math.sin(s.wave(9 + i, i * 2.1)); o.material.opacity = e * .55 * m; o.visible = e > .01; }); lamps.forEach((l) => { l.intensity = e * 34; }); }
  return { G, update, Y, glows };
}
