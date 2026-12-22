// Locomotive: boiler, smokebox, chimney, cab, front beam, snow plow, lamps, moving rods.
import * as THREE from 'three';
import { Kit, box, cylinder, lathe, turned, tube, extrude, scroll, archShape, archFrame } from './kit.js';
import { A, windowGeometry } from './materials.js';
import { roundedRect, frame } from './fields.js';
import { glowSprite } from './nature.js';

const H = Math.PI / 2;
export function wheelKit(r, spokes = 12, en = 1.08, wideRim = .09) {
  const Y = new Kit();
  for (const b of [-1, 1]) {
    const x = b * en / 2;
    Y.q(A.steel, turned([[r * .9, -wideRim / 2], [r, -wideRim / 2], [r, wideRim * .3], [r * 1.09, wideRim * .34], [r * 1.09, wideRim * .55], [r * .9, wideRim * .55], [r * .9, -wideRim / 2]], 44), [x, 0, 0], [0, 0, b * H]);
    Y.q(A.red, lathe(r * .86, r * .07, 44, 8), [x, 0, 0], [0, H, 0]); Y.q(A.gold, lathe(r * .78, r * .022, 44, 6), [x + b * .035, 0, 0], [0, H, 0]);
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; Y.q(A.red, cylinder(r * .055, r * .72, 7, r * .035), [x, Math.cos(a) * r * .5, Math.sin(a) * r * .5], [a, 0, 0]); }
    Y.q(A.gold, turned([[0, .1], [r * .12, .09], [r * .2, .03], [r * .23, -.05]], 20), [x, 0, 0], [0, 0, -b * H]);
  }
  Y.q(A.steel, cylinder(r * .1, en, 12), [0, 0, 0], [0, 0, H]); return Y;
}

export const GY = 1.92, OLD = 2.35;   // height of the boiler axis, z of the front plate
export function locomotive({ window, Q }) {
  const G = new THREE.Group(), Y = new Kit(), n = Q.detail === 1 ? 56 : 36;
  // frame and boiler
  Y.q(A.iron, box(.86, .2, 4.3), [0, .72, -.05]); Y.q(A.iron, box(.7, .5, 3), [0, 1.05, -.4]);
  Y.q(A.red, cylinder(.6, 2.75, n), [0, GY, .3], [H, 0, 0]); Y.q(A.dark, cylinder(.64, .95, n), [0, GY, 1.72], [H, 0, 0]);
  for (const z of [-.9, -.3, .35, .98]) Y.q(A.gold, cylinder(.618, .06, n), [0, GY, z], [H, 0, 0]);
  for (const z of [1.25, 2.17]) Y.q(A.gold, cylinder(.662, .05, n), [0, GY, z], [H, 0, 0]);
  // door of the smokebox
  Y.q(A.gold, turned([[.66, 0], [.66, .06], [.62, .1], [.55, .1], [.53, .05]], n), [0, GY, 2.17], [H, 0, 0]);
  Y.q(A.dark, turned([[0, .18], [.2, .172], [.38, .13], [.5, .07], [.54, .03]], n), [0, GY, 2.17], [H, 0, 0]);
  Y.q(A.gold, lathe(.41, .016, n, 8), [0, GY, 2.29]);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; Y.q(A.gold, new THREE.SphereGeometry(.02, 8, 6), [Math.cos(a) * .585, GY + Math.sin(a) * .585, 2.27]); }
  for (const b of [-1, 1]) for (const s of [-1, 1]) { const a = s * .62 + (b > 0 ? 0 : Math.PI); Y.q(A.gold, box(.3, .05, .03), [Math.cos(a) * .38, GY + Math.sin(a) * .38, 2.27], [0, 0, a]); }
  Y.q(A.gold, lathe(.505, .014, n, 8), [0, GY, 2.262]); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.283; Y.q(A.gold, new THREE.SphereGeometry(.024, 10, 8), [Math.cos(a) * .46, GY + Math.sin(a) * .46, 2.275]); }
  // headlight
  Y.q(A.gold, turned([[.12, -.12], [.27, -.02], [.29, .12], [.32, .16], [.32, .2], [.26, .2], [.24, .1], [.1, .02]], n), [0, GY, 2.36], [H, 0, 0]);
  const lens = new THREE.MeshBasicMaterial({ color: 0xffffff }); lens.userData.noShadow = true; Y.q(lens, turned([[0, .05], [.14, .04], [.255, 0]], 32), [0, GY, 2.52], [H, 0, 0]);
  Y.q(A.gold, turned([[0, .09], [.05, .06], [.09, 0]], 16), [0, GY + .36, 2.44]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; Y.q(A.gold, new THREE.ConeGeometry(.035, .13, 6), [Math.cos(a) * .365, GY + Math.sin(a) * .365, 2.42], [0, 0, a - H]); }
  // chimney, domes, whistle, bell
  Y.q(A.dark, turned([[.3, 0], [.22, .1], [.19, .3], [.2, .55], [.34, .82], [.42, .95]], 36), [0, GY + .56, 1.7]);
  Y.q(A.gold, turned([[.42, .93], [.46, .96], [.46, 1.03], [.4, 1.07], [.34, 1.03], [.34, .9]], 36), [0, GY + .56, 1.7]); Y.q(A.gold, lathe(.225, .025, 32), [0, GY + .7, 1.7], [H, 0, 0]);
  for (const [z, k] of [[.68, 1], [-.35, 1.12]]) Y.q(A.gold, turned([[.3, 0], [.25, .05], [.235, .2], [.22, .3], [.15, .38], [.05, .42], [.045, .47], [0, .5]], 32), [0, GY + .54, z], [0, 0, 0], k);
  Y.q(A.gold, turned([[.12, 0], [.1, .04], [.07, .1], [.05, .17], [0, .2]], 20), [0, GY + .66, 1.2]);
  for (const b of [-1, 1]) Y.q(A.gold, cylinder(.012, .22, 6), [b * .13, GY + .68, 1.2]); Y.q(A.gold, cylinder(.012, .3, 6), [0, GY + .87, 1.2], [0, 0, H]);
  // running boards, handrails and pipes
  for (const b of [-1, 1]) {
    Y.q(A.red, box(.42, .06, 3.3), [b * .74, 1.32, .55]); Y.q(A.gold, box(.03, .1, 3.3), [b * .955, 1.32, .55]); Y.q(A.snow, extrude(roundedRect(.34, .07, .03), 3), [b * .77, 1.375, .5]);
    Y.q(A.gold, cylinder(.018, 2.9, 8), [b * .62, GY + .24, .45], [H, 0, 0]); for (let i = 0; i < 5; i++) Y.q(A.gold, new THREE.SphereGeometry(.03, 8, 6), [b * .61, GY + .24, -.8 + i * .62]);
    Y.q(A.gold, tube([[b * .55, GY + .3, -.3], [b * .68, GY, .1], [b * .7, 1.45, 1.1], [b * .68, 1.05, 1.5]], .025), [0, 0, 0]);
    Y.q(A.red, cylinder(.23, .72, 28), [b * .74, .62, 1.55], [H, 0, 0]); for (const z of [1.17, 1.93]) Y.q(A.gold, turned([[0, .05], [.16, .04], [.25, .01], [.25, -.04]], 28), [b * .74, .62, z], [z > 1.5 ? H : -H, 0, 0]);
    Y.q(A.steel, box(.05, .05, .9), [b * .76, .62, .75]);
    Y.q(A.gold, scroll(.9, .3, .014), [b * .966, 1.16, .9], [0, H, 0]); Y.q(A.gold, scroll(.9, .3, .014), [b * .966, 1.16, -.1], [0, H, 0]);
  }
  // cab
  Y.q(A.red, box(1.5, 1.85, .06), [0, 1.93, -1.02]); Y.q(A.red, box(1.5, .1, 1.3), [0, 1.02, -1.65]);
  for (const b of [-1, 1]) {
    const f = archShape(.5, .72), g = archFrame(.5, .72, .05);
    Y.q(A.red, box(.06, 1.85, 1.3), [b * .74, 1.93, -1.65]); Y.q(window, windowGeometry(f, .5, .72, b > 0 ? 0 : 2), [b * .776, 2.25, -1.62], [0, b * H, 0]); Y.q(A.gold, extrude(g, .05), [b * .78, 2.25, -1.62], [0, b * H, 0]);
    Y.q(A.gold, frame(1.05, .5, .1, .03, .03), [b * .775, 1.45, -1.64], [0, b * H, 0]); Y.q(A.gold, scroll(.8, .26, .012), [b * .78, 1.45, -1.64], [0, b * H, 0]);
    Y.q(window, windowGeometry(archShape(.24, .5), .24, .5, 1), [b * .62, 2.5, -.985]); Y.q(A.gold, extrude(archFrame(.24, .5, .035), .04), [b * .62, 2.5, -.98]);
  }
  const dome = new THREE.Shape(); dome.absarc(0, -1.02, 1.32, H - .75, H + .75, false); dome.absarc(0, -1.02, 1.25, H + .75, H - .75, true);
  const qt = new THREE.Shape(); qt.absarc(0, -1.02, 1.42, H - .7, H + .7, false); qt.absarc(0, -1.02, 1.31, H + .72, H - .72, true);
  Y.q(A.dark, extrude(dome, 1.75), [0, 2.95, -1.65]); Y.q(A.snow, extrude(qt, 1.6, { bevelEnabled: true, bevelSize: .04, bevelThickness: .06, bevelSegments: 3 }), [0, 2.95, -1.65]);
  // front beam, buffers, board
  Y.q(A.red, box(2.1, .34, .2), [0, .84, 2.12]); Y.q(A.gold, box(2.14, .04, .24), [0, 1.02, 2.12]);
  Y.q(A.dark, extrude(roundedRect(2.32, .98, .34), .1, { bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), [0, 1.08, OLD - .06]); Y.q(A.gold, frame(2.32, .98, .34, .035, .05), [0, 1.08, OLD]);
  // snow plow (a dark plate behind the bars)
  { const g = new THREE.PlaneGeometry(1, 1, 2, 1), p = g.attributes.position; for (let i = 0; i < 6; i++) { const u = i % 3 - 1, low = i > 2; p.setXYZ(i, u * 1.13, low ? .06 : .6, low ? 2.35 + (1 - Math.abs(u)) * .6 : 2.31); } g.computeVertexNormals(); Y.q(A.dark, g); }
  const L = 15; for (let i = 0; i < L; i++) {
    const u = (i / (L - 1)) * 2 - 1, x = u * 1.12, c = 1 - Math.abs(u), z1 = 2.4 + c * .62, y0 = .06, y1 = .6, z0 = 2.34, d = Math.hypot(y1 - y0, z1 - z0), a = Math.atan2(z1 - z0, y1 - y0);
    Y.q(A.plow, box(.1, d, .05), [x, (y0 + y1) / 2, (z0 + z1) / 2], [-a, 0, 0]); Y.q(A.gold, new THREE.SphereGeometry(.028, 8, 6), [x, .56, z0 + .07 + c * .04]);
  }
  for (const b of [-1, 1]) { Y.q(A.gold, tube([[0, .07, 3.05], [b * .56, .07, 2.74], [b * 1.16, .07, 2.42]], .045, 12, 8)); Y.q(A.snow, tube([[0, .14, 3.0], [b * .56, .13, 2.71], [b * 1.12, .12, 2.42]], .05, 12, 8), [0, 0, 0], [0, 0, 0], [1, .75, 1]); }
  Y.q(A.gold, box(2.3, .06, .1), [0, .6, 2.36]);
  // side lamps
  const flame = new THREE.MeshBasicMaterial({ color: 0xffffff }); flame.userData.noShadow = true;
  for (const b of [-1, 1]) {
    const x = b * 1.5, z = 2.3; Y.q(A.gold, tube([[b * .95, .86, 2.2], [b * 1.3, .66, z], [x, .72, z]], .03)); Y.q(A.gold, turned([[0, 0], [.2, 0], [.22, .04], [.15, .08], [.15, .1]], 8), [x, .72, z]);
    Y.q(flame, turned([[0, 0], [.105, 0], [.13, .2], [.105, .4], [0, .4]], 16), [x, .83, z]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; Y.q(A.gold, cylinder(.013, .44, 6), [x + Math.cos(a) * .155, 1.03, z + Math.sin(a) * .155]); }
    Y.q(A.gold, turned([[.23, 0], [.21, .04], [.12, .13], [.06, .17], [.07, .22], [0, .25]], 8), [x, 1.23, z]); Y.q(A.gold, lathe(.07, .014, 20, 6), [x, 1.53, z]); Y.q(A.snow, turned([[.2, 0], [.17, .05], [.09, .12], [0, .15]], 10), [x, 1.275, z]);
    Y.q(A.gold, lathe(.16, .012, 20, 6), [x, 1.03, z], [H, 0, 0]);
  }
  G.add(Y.group());
  // driving wheels and rods
  const R = .5, gY = wheelKit(R, 16, 1.12, .11), axles = [-1.35, -.25, .85].map((z) => { const g = gY.group(); g.position.set(0, R, z); G.add(g); return g; });
  const shY = new Kit(); for (const b of [-1, 1]) { const x = b * .72; shY.q(A.steel, box(.05, .11, 2.2), [x, 0, 0]); for (const z of [-1.1, 0, 1.1]) shY.q(A.gold, cylinder(.09, .09, 18), [x, 0, z], [0, 0, H]); }
  const sh = shY.group(); G.add(sh); const pY = new Kit(); for (const b of [-1, 1]) { pY.q(A.steel, box(.05, .09, 1.45), [b * .79, 0, .72]); pY.q(A.gold, cylinder(.075, .07, 16), [b * .79, 0, 0], [0, 0, H]); } const shine = pY.group(); G.add(shine);
  const glow = glowSprite(0xffc070, 1.25, .5); glow.position.set(0, GY, 2.75); G.add(glow); const side = [-1, 1].map((b) => { const y = glowSprite(0xffa24a, .85, .5); y.position.set(b * 1.5, 1.03, 2.45); G.add(y); return y; });
  return {
    g: G, chimney: new THREE.Vector3(0, GY + 1.6, 1.7), small: [[1.42, .27], [2.0, .27]],
    update(travel, k) {   // travel: distance covered, k: power of the lamps
      const a = travel / R; axles.forEach((g) => { g.rotation.x = a; }); const y = Math.cos(a) * .24, z = Math.sin(a) * .24;
      sh.position.set(0, R + y, -.25 + z); shine.position.set(0, R + y, -.25 + z); shine.rotation.x = Math.asin((y - .12) / 1.75) * .95;
      lens.color.setRGB(1, .86, .6).multiplyScalar(1.3 + 1.5 * k); flame.color.setRGB(1, .66, .27).multiplyScalar(1.6 + 1.2 * k); glow.material.opacity = .1 + .22 * k; for (const u of side) u.material.opacity = .24 + .22 * k;
    },
  };
}
