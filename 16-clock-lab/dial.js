// Time dial: the central platform, 16 hour blocks, slots, brass rails, hour marks and glass pieces
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern } from '../shared/utils.js';
import { assemble, lathe, bolt } from './shape.js';
import { COUNT, STEP, angle, HUB, BLOCK, SLOT, GLASS } from './measures.js';
import { clockText } from './data.js';

// a polygon with rounded corners
function roundedShape(P, r, T = new THREE.Shape()) {
  const n = P.length, v = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(r, d * .45) / d; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  P.forEach((p, i) => {
    const a = v(p, P[(i + n - 1) % n]), b = v(p, P[(i + 1) % n]);
    if (i) T.lineTo(...a); else T.moveTo(...a);
    T.quadraticCurveTo(...p, ...b);
  });
  T.closePath();
  return T;
}
const trap = (long, inside, outer, x0 = 0) => [[x0 - long / 2, -inside], [x0 + long / 2, -outer], [x0 + long / 2, outer], [x0 - long / 2, inside]];

function blockGeo() {
  const { r1, r2, thick, center } = BLOCK, y = .014, f = .045, s = new THREE.Shape(), n = 12;
  const pt = (r, u) => { const a = STEP / 2 - Math.asin(y / r); return [r * Math.cos(a * u), r * Math.sin(a * u)]; };
  const P = [];
  for (let i = 0; i <= n; i++) P.push(pt(r2, -1 + 2 * i / n));
  for (let i = 0; i <= n; i++) P.push(pt(r1, 1 - 2 * i / n));
  roundedShape(P, .05, s);
  s.holes.push(roundedShape(trap(SLOT.long, SLOT.inside, SLOT.outer, center), .07, new THREE.Path()));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - 2 * f, bevelEnabled: true, bevelSize: f, bevelThickness: f, bevelOffset: -f, bevelSegments: 4, curveSegments: 5 });
  g.rotateX(-Math.PI / 2).translate(0, -thick + f, 0);
  const t = new THREE.BoxGeometry(SLOT.long + .12, .1, SLOT.outer * 2 + .12).translate(center, -SLOT.depth - .05, 0);
  return assemble([g, t]);
}
// a glass piece that narrows towards the top with soft edges; its bottom is y = 0
export function glassGeo(tall = GLASS.tall, small = 0) {
  const f = .028, g0 = new THREE.ExtrudeGeometry(roundedShape(trap(GLASS.long - small, GLASS.inside - small / 2, GLASS.outer - small / 2), .03), { depth: tall - 2 * f, bevelEnabled: true, bevelSize: f, bevelThickness: f, bevelOffset: -f, bevelSegments: 3, curveSegments: 4 });
  g0.rotateX(-Math.PI / 2).translate(0, f, 0);
  const p = g0.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getY(i) / GLASS.tall; p.setX(i, p.getX(i) * (1 - .06 * u)); p.setZ(i, p.getZ(i) * (1 - GLASS.narrow * u)); }
  return toCreasedNormals(g0, .7);
}
function textAtlas(anisotropy) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.font = '600 84px Bahnschrift, "DIN Alternate", "Segoe UI", Roboto, sans-serif';
  for (let k = 0; k < COUNT; k++) x.fillText(clockText(k), (k % 4 + .5) * 256, (Math.floor(k / 4) + .5) * 128 + 4);
  const t = new THREE.CanvasTexture(c); t.anisotropy = anisotropy; t.generateMipmaps = true;
  return t;
}
function raySpot() {                                                   // a soft glow around the slot
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.filter = 'blur(17px)'; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(62, 98); x.lineTo(194, 76); x.lineTo(194, 180); x.lineTo(62, 158); x.closePath(); x.fill(); x.lineWidth = 34; x.strokeStyle = '#fff'; x.stroke();
  return new THREE.CanvasTexture(c);
}

export function buildDial({ renderer }) {
  const group = new THREE.Group(), ring = new THREE.Group(); group.add(ring);
  const porcelain = pattern(new THREE.MeshPhysicalMaterial({ color: 0xe6e2d9, roughness: .3, clearcoat: .75, clearcoatRoughness: .14, sheen: .25, sheenColor: 0xfff2e0, sheenRoughness: .5 }), 'clock-porcelain', `
    float a=fb3(vP*1.7+3.), b=n3(vP*46.); diffuseColor.rgb*=.955+.07*a; diffuseColor.rgb*=1.-.05*step(.93,b); slR=.8+.5*a; slH=fb3(vP*3.)*.006;`);
  const brass = pattern(new THREE.MeshPhysicalMaterial({ color: 0xd9b777, roughness: .27, metalness: 1 }), 'clock-brass', 'float a=n3(vec3(vP.x*4.,vP.y*70.,vP.z*70.)); slR=.8+.5*a; diffuseColor.rgb*=.8+.3*fb3(vP*4.);');
  const parent = (g, m, place = group) => { const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = true; place.add(e); return e; };

  // the central platform and the lower support
  parent(lathe([[0, HUB.y], [2.02, HUB.y], [2.05, HUB.y - .005], [2.07, HUB.y - .03], [2.09, HUB.y - .045], [2.5, HUB.y - .05], [HUB.r - .03, HUB.y - .075], [HUB.r, HUB.y - .13], [HUB.r, -.62], [HUB.r - .05, -.68], [0, -.68]].reverse(), 128), porcelain);
  parent(new THREE.TorusGeometry(2.065, .016, 8, 128).rotateX(Math.PI / 2).translate(0, HUB.y - .008, 0), brass);
  parent(lathe([[0, -1.1], [3.9, -1.1], [3.96, -1.06], [3.96, -.95], [3.9, -.9], [0, -.9]], 96), porcelain);
  parent(assemble(Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * Math.PI * 2; return bolt(.085, .055).translate(Math.sin(a) * 1.72, HUB.y, Math.cos(a) * 1.72); })), brass);
  // brass rails: the blocks spread along them
  const rails = [];
  for (let i = 0; i < COUNT; i++) for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(2.6, .09, .075).translate(3.5, -.44, s * .33); g.rotateY(angle(i) - Math.PI / 2); rails.push(g);
    if (s > 0) { const k = new THREE.BoxGeometry(.07, .12, .72).translate(2.72, -.44, 0); k.rotateY(angle(i) - Math.PI / 2); rails.push(k); }
  }
  parent(assemble(rails), brass, ring);

  const block = new THREE.InstancedMesh(blockGeo(), porcelain, COUNT); block.castShadow = block.receiveShadow = true; block.frustumCulled = false; ring.add(block);
  const writeMat = new THREE.MeshStandardMaterial({ color: 0x5d6663, alphaMap: textAtlas(renderer.capabilities.getMaxAnisotropy()), transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 });
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0));
  const spotTex = raySpot(), geoSh = glassGeo(), geoFlat = new THREE.PlaneGeometry(2.6, 2.0).rotateX(-Math.PI / 2);

  // glass: bright edges, a deeper inside
  const glass = (color, inside, power, distance) => pattern(new THREE.MeshPhysicalMaterial({ color, roughness: .1, transmission: .94, thickness: .7, ior: 1.45, attenuationColor: inside, attenuationDistance: distance, clearcoat: .8, clearcoatRoughness: .06, emissive: inside, emissiveIntensity: power }), 'clock-glass', `
    vec3 n=abs(normalize(vNo)); float q=1.-smoothstep(.84,.95,max(n.x,max(n.y,n.z))); float t=clamp(vP.y/.55,0.,1.);
    diffuseColor.rgb*=mix(.62,1.,smoothstep(.0,.9,t)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),q*.55); totalEmissiveRadiance*=.55+1.9*q+.5*(1.-t);`);
  const matBusy = glass(0xcdeee3, 0x45b596, .07, .75), matMine = glass(0xa6f5da, 0x12c890, .1, .42), matRed = glass(0xd8231d, 0x9c0510, .16, .3);

  const clocks = Array.from({ length: COUNT }, (_, k) => {
    const g = new THREE.Group(); ring.add(g);
    const yg = new THREE.PlaneGeometry(.86, .43), uv = yg.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, (k % 4 + uv.getX(i)) / 4, 1 - (Math.floor(k / 4) + 1 - uv.getY(i)) / 4);
    yg.applyMatrix4(M);
    const write = new THREE.Mesh(yg, writeMat); write.position.set(5.12, .003, 0); write.receiveShadow = true; g.add(write);
    const sh = new THREE.Mesh(geoSh, matBusy); sh.position.set(BLOCK.center, -SLOT.depth, 0); sh.castShadow = sh.receiveShadow = true; g.add(sh);
    const spot = new THREE.Mesh(geoFlat, new THREE.MeshBasicMaterial({ alphaMap: spotTex, color: 0x2ff58a, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1 }));
    spot.position.set(BLOCK.center, .004, 0); g.add(spot);
    return { g, sh, spot };
  });
  const mine = parent(glassGeo(), matMine), red = parent(glassGeo(.29), matRed, ring);
  const e = new THREE.Object3D();

  return {
    group, mine, matMine, clocks, red, matRed,
    // spread 0..1, turn of the dial, height of the neighboring blocks, then lift, glow and color per hour
    update({ arc, turn, busy, lift, ray, takenGlow }) {
      ring.rotation.y = turn;
      for (let k = 0; k < COUNT; k++) {
        const a = angle(k), d = arc * BLOCK.spread, s = clocks[k];
        e.position.set(Math.sin(a) * d, lift[k], Math.cos(a) * d); e.rotation.y = a - Math.PI / 2; e.updateMatrix();
        block.setMatrixAt(k, e.matrix);
        s.g.position.copy(e.position); s.g.rotation.y = e.rotation.y;
        s.sh.visible = busy[k] > .004; s.sh.scale.set(1, Math.max(.004, busy[k]), 1);
        const q = takenGlow[k] > ray[k]; s.spot.visible = Math.max(ray[k], takenGlow[k]) > .004;
        s.spot.material.opacity = Math.max(ray[k], takenGlow[k]); s.spot.material.color.set(q ? 0xe0140f : 0x0fd465);
      }
      block.instanceMatrix.needsUpdate = true;
    },
    // seat a body in slot k (or at an angle in between)
    intoSlot(o, a, arc, y, turn = 0) {
      const r = BLOCK.center + arc * BLOCK.spread; o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.set(0, a - Math.PI / 2, 0);
    },
  };
}
