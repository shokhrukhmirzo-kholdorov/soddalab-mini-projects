// Robot arm: painted cast joints, black motor covers, hoses, a gripper with parallel jaws
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, Rope } from '../shared/utils.js';
import { assemble, hull, polygon, seam, lathe, toX, cylinder, bolt, lid, bolts } from './shape.js';
import { ARM, HUB, HOLD, GLASS } from './measures.js';

const { x0, ye, l1: L1, l2: L2, lt: LT } = ARM;
// gripper: the toothed axle is at P, the lever is LR long; q = half opening (surface of the pad)
const P = { x: .86, z: .17 }, LR = .5, PAD_Z = -.26;
const jawAngle = (q) => Math.asin(Math.min(.97, (q - P.z - PAD_Z) / LR));
export const Q_BLOCK = .214, Q_KEY = .056, Q_OPENED = .385;
const BASE_X = P.x + LR * Math.cos(jawAngle(Q_BLOCK));             // tip of the lever while a block is held
export const keyX = P.x + LR * Math.cos(jawAngle(Q_KEY)) + (LT - BASE_X);   // center of the pads while the key is held

// slope of the side walls of a block: narrowing in plan and towards the top
const SLANTED = { plan: Math.atan((GLASS.outer - GLASS.inside) / GLASS.long), upright: Math.atan(.245 * GLASS.narrow / GLASS.tall) }, OZ = new THREE.Vector3(0, 0, 1);

export function materials() {
  const paint = pattern(new THREE.MeshPhysicalMaterial({ color: 0xe8650e, roughness: .4, clearcoat: .7, clearcoatRoughness: .22 }), 'clock-paint', `
    float a=n3(vP*110.), b=fb3(vP*2.6); slH=a*.0004; slR=.85+.3*b; diffuseColor.rgb*=.93+.13*b;`);
  const black = pattern(new THREE.MeshPhysicalMaterial({ color: 0x1d1f23, roughness: .46, metalness: .35, clearcoat: .25, clearcoatRoughness: .4 }), 'clock-black', 'slH=n3(vP*120.)*.0006; slR=.85+.35*fb3(vP*5.);');
  const steel = pattern(new THREE.MeshPhysicalMaterial({ color: 0x8d9095, roughness: .34, metalness: .95 }), 'clock-steel', `
    float k=n3(vec3(vP.x*3.,vP.y*60.,vP.z*3.)); slR=.85+.4*k; diffuseColor.rgb*=.82+.22*k;`);
  const jaw = pattern(new THREE.MeshPhysicalMaterial({ color: 0x4b4d52, roughness: .42, metalness: .8, clearcoat: .2, clearcoatRoughness: .4 }), 'clock-jaw', `
    float k=n3(vec3(vP.x*70.,vP.y*8.,vP.z*70.)); slR=.85+.35*k; diffuseColor.rgb*=.85+.25*fb3(vP*6.); slH=k*.0005;`);
  const toothed = pattern(new THREE.MeshPhysicalMaterial({ color: 0xa6a9ad, roughness: .38, metalness: .95 }), 'clock-toothed', `
    float w=abs(fract(atan(vP.y,vP.x-.74)*9.55)-.5)*2.; diffuseColor.rgb*=.35+.75*smoothstep(.1,.6,w); slH=w*.003;`);
  const rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .9 });
  const hose = pattern(new THREE.MeshPhysicalMaterial({ color: 0x141517, roughness: .5, clearcoat: .3, clearcoatRoughness: .5 }), 'clock-hose', `
    float w=.5+.5*sin(vQ.y*95.); slH=w*.012; diffuseColor.rgb*=.55+.7*w;`);
  return { paint, black, steel, jaw, toothed, rubber, hose };
}

function parts() {
  const Q = {}, fresh = (n) => (Q[n] = { paint: [], black: [], steel: [], jaw: [], toothed: [], rubber: [] });
  const circle = (count, R, r, h, y) => Array.from({ length: count }, (_, i) => { const a = (i + .5) / count * Math.PI * 2; return bolt(r, h).translate(Math.cos(a) * R, y, Math.sin(a) * R); });
  let q = fresh('base');                                             // a steel flange on the hub
  q.steel.push(lathe([[0, 0], [1.1, 0], [1.13, .03], [1.13, .11], [1.1, .14], [.98, .15], [.96, .17], [.96, .24], [.93, .27], [0, .27]], 72));
  q.black.push(lathe([[.9, .26], [.9, .37], [.87, .4], [.87, .44], [0, .44]], 64));
  q.steel.push(...circle(12, 1.05, .042, .05, .13));

  q = fresh('tower');                                               // turning cast part, shoulder housing
  q.paint.push(lathe([[0, .455], [.8, .455], [.84, .48], [.85, .52], [.85, .66], [.82, .72], [.72, .79], [0, .81]], 64));
  q.paint.push(seam(polygon([[-.42, .7], [.86, .7], [x0 + .5, ye - HUB.y], [x0 - .5, ye - HUB.y]]), -.24, .24, .06, 4));
  q.paint.push(cylinder(.55, -.25, .25, .05).translate(x0, ye - HUB.y, 0));
  q.paint.push(seam(polygon([[-.72, .7], [-.3, .7], [-.26, 1.18], [-.62, 1.1]]), -.3, .3, .06, 3));
  q.black.push(cylinder(.17, -.36, .36).translate(-.47, .95, 0), cylinder(.42, -.29, .29).translate(x0, ye - HUB.y, 0));
  q.steel.push(...circle(10, .775, .03, .035, .74));

  q = fresh('shoulder');                                                // two-sided cast part + middle wall
  for (const s of [1, -1]) {
    const [a, b] = s > 0 ? [.29, .5] : [-.5, -.29];
    q.paint.push(seam(hull(L1, .56, .46), a, b, .07, 5, 30));
    q.paint.push(s > 0 ? seam(hull(.75, .25, .22, .8), .47, .54, .03, 3) : seam(hull(.75, .25, .22, .8), -.54, -.47, .03, 3));
    q.black.push(lid(.43, s * .49, s), lid(.34, s * .49, s, L1, 0));
    q.steel.push(...bolts(8, .485, .022, .03, s * .492, s), ...bolts(6, .39, .02, .03, s * .492, s, L1, 0));
    for (const [x, y] of [[.8, .13], [.8, -.13], [1.55, .11], [1.55, -.11]]) q.steel.push(...bolts(1, 0, .026, .025, s * .535, s, x, y));
  }
  q.paint.push(seam(polygon([[.68, -.42], [L1 - .8, -.36], [L1 - .8, .36], [.68, .42]]), -.3, .3, .04));
  q.black.push(new RoundedBoxGeometry(.34, .16, .34, 2, .04).translate(1.15, .48, 0));       // hose clamp

  q = fresh('wrist');                                                // elbow housing, thick tube, black joint
  q.paint.push(cylinder(.44, -.25, .25, .05), seam(hull(1.0, .4, .35), -.24, .24, .06, 4));
  q.paint.push(toX(lathe([[0, .95], [.25, .95], [.34, 1.02], [.385, 1.08], [.4, 1.14], [.4, 1.2], [.385, 1.24], [.375, 1.3], [.345, 1.62], [.345, 1.66], [.33, 1.69], [0, 1.69]], 56)));
  q.black.push(cylinder(.33, -.29, .29), new RoundedBoxGeometry(.3, .16, .3, 2, .04).translate(.72, .44, 0));
  q.black.push(toX(lathe([[.27, 1.68], [.3, 1.7], [.3, 1.79], [.27, 1.805], [.27, 1.82], [.3, 1.835], [.3, 1.92], [.27, 1.935], [.27, 1.95], [.29, 1.965], [.29, 2.04], [0, 2.04]], 48)));
  for (const s of [1, -1]) {
    const [a, b] = s > 0 ? [.17, .27] : [-.27, -.17];
    q.black.push(seam(hull(.35, .2, .2, L2 - .35), a, b, .025, 2, 16));
    q.steel.push(...bolts(1, 0, .075, .035, s * .268, s, L2, 0));
  }
  for (const a of [.5, 2.1, 3.7, 5.3]) q.steel.push(bolt(.026, .03).translate(0, .392, 0).rotateX(a).translate(1.17, 0, 0));

  q = fresh('palm');                                                  // orange ring, toothed axle, palm
  q.black.push(cylinder(.17, -.155, .155), toX(lathe([[0, .08], [.15, .08], [.2, .2], [.28, .23], [.28, .3], [0, .3]], 40)));
  q.paint.push(toX(lathe([[.3, .27], [.355, .285], [.365, .31], [.365, .5], [.35, .53], [.3, .54], [0, .54]], 56)));
  q.jaw.push(toX(lathe([[.24, .53], [.25, .55], [.25, .62], [.2, .65], [0, .65]], 40)));
  q.toothed.push(cylinder(.165, -.2, .2, .025).translate(.74, 0, 0));
  for (const s of [1, -1]) q.jaw.push(seam(polygon([[.56, -.13], [.94, -.12], [.98, -.06], [.98, .06], [.94, .12], [.56, .13]]), s > 0 ? .2 : -.27, s > 0 ? .27 : -.2, .02, 2));
  for (const a of [.4, 2.5, 4.6]) q.steel.push(bolt(.026, .03).translate(0, .358, 0).rotateX(a).translate(.4, 0, 0));

  q = fresh('lever');                                               // starts at (0,0), ends at (LR,0); in the xz plane
  q.jaw.push(seam(hull(LR, .095, .085), -.115, .115, .02, 2, 16).rotateX(Math.PI / 2));
  for (const x of [0, LR]) for (const s of [1, -1]) q.steel.push(bolt(.05, .025).rotateX(s > 0 ? 0 : Math.PI).translate(x, s * .112, 0));

  q = fresh('finger');                                               // starts at the tip of the lever; inner surface z = SIL + .035
  const u = LT + .1 - BASE_X, i = PAD_Z + .035;
  q.jaw.push(seam(polygon([[-.1, .06], [-.05, .13], [.1, .13], [u - .06, i + .13], [u, i + .08], [u, i], [u - .36, i], [u - .44, i + .06], [.02, -.09], [-.08, -.06]]), -.13, .13, .02, 2).rotateX(Math.PI / 2));
  return Object.fromEntries(Object.entries(Q).map(([n, m]) => [n, Object.fromEntries(Object.entries(m).filter(([, a]) => a.length).map(([k, a]) => [k, assemble(a)]))]));
}

export class Robot extends THREE.Group {
  constructor(mat) {
    super();
    const GEO = parts(), G = this.g = {};
    const add = (kind, parent, title = kind) => {
      const g = G[title] = new THREE.Group(); parent.add(g);
      for (const k in GEO[kind]) { const e = new THREE.Mesh(GEO[kind][k], mat[k]); e.castShadow = e.receiveShadow = true; g.add(e); }
      return g;
    };
    this.position.y = HUB.y;
    add('base', this); add('tower', this);
    add('shoulder', G.tower).position.set(x0, ye - HUB.y, 0);
    add('wrist', G.shoulder).position.x = L1;
    add('palm', G.wrist).position.x = L2;
    const pad = new RoundedBoxGeometry(.3, .25, .035, 2, .012);
    this.sideOf = [1, -1].map((s) => {
      const o = new THREE.Group(); o.rotation.x = s > 0 ? 0 : Math.PI; G.palm.add(o);
      const r = add('lever', o, 'lever' + s), b = add('finger', o, 'finger' + s);
      // the pad follows the sloped side wall of the block
      const y = new THREE.Mesh(pad, mat.rubber); y.castShadow = true;
      y.position.set(LT - BASE_X, 0, PAD_Z + .018);
      const n = new THREE.Vector3(-Math.sin(SLANTED.plan), Math.sin(SLANTED.upright), s * Math.cos(SLANTED.plan)).normalize(), x = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize();
      y.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(n, x), n));
      y.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(OZ, -HOLD)).premultiply(o.quaternion.clone().invert());
      b.add(y);
      return { r, b, y, s };
    });
    this.holder = new THREE.Object3D(); this.holder.position.x = LT; this.holder.rotation.z = -HOLD; G.palm.add(this.holder);
    this.keyPlace = new THREE.Object3D(); this.keyPlace.position.x = keyX; G.palm.add(this.keyPlace);
    this.lamp = new THREE.Mesh(new THREE.TorusGeometry(.905, .022, 10, 72).rotateX(Math.PI / 2).translate(0, .425, 0), new THREE.MeshStandardMaterial({ color: 0x24302c, emissive: 0x4dffc0, emissiveIntensity: 0, roughness: .4 }));
    this.add(this.lamp);
    this.hose = [-.17, 0, .17].map((z, i) => { const a = new Rope(mat.hose, .062, 22, 8), b = new Rope(mat.hose, .055, 18, 8); G.tower.add(a, b); return { a, b, z, i }; });
  }
  // base: angle in the world (0 = towards the viewer), a1..a3 joints, q: half opening
  setPose({ phi, a1, a2, a3, q }) {
    const G = this.g, th = jawAngle(q);
    G.tower.rotation.y = phi - Math.PI / 2; G.shoulder.rotation.z = a1; G.wrist.rotation.z = a2; G.palm.rotation.z = a3;
    for (const { r, b } of this.sideOf) {
      r.position.set(P.x, 0, P.z); r.rotation.y = -th;
      b.position.set(P.x + LR * Math.cos(th), 0, P.z + LR * Math.sin(th));
    }
    // hoses: they go around the outside of the joints
    const Y = ye - HUB.y, ex = x0 + L1 * Math.cos(a1), ey = Y + L1 * Math.sin(a1), b = a1 + a2;
    const pt = (o, x, y, a, baseX, baseY) => o.set(baseX + x * Math.cos(a) - y * Math.sin(a), baseY + x * Math.sin(a) + y * Math.cos(a), 0);
    for (const { a, b: bb, z, i } of this.hose) {
      const e = i === 1 ? .1 : 0;
      pt(A, -.56, .98, 0, 0, 0); pt(B, -1.0 - e, 1.35 + e, 0, 0, 0); pt(C, .35, 1.0 + e, a1, x0, Y); pt(D, 1.15, .5, a1, x0, Y);
      decorate(a, A, B, C, D, z);
      pt(A, 1.15, .5, a1, x0, Y); pt(B, 1.95, .62 + e, a1, x0, Y); pt(C, -.25, .78 + e, b, ex, ey); pt(D, .72, .45, b, ex, ey);
      decorate(bb, A, B, C, D, z * .75);
    }
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
function decorate(thread, a, b, c, d, z) {
  thread.update((u, o) => { const w = 1 - u; o.set(0, 0, 0).addScaledVector(a, w * w * w).addScaledVector(b, 3 * w * w * u).addScaledVector(c, 3 * w * u * u).addScaledVector(d, u * u * u); o.z = z * (1 + .5 * Math.sin(u * Math.PI)); });
}
