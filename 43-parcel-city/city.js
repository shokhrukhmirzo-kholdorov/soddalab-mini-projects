// Cardboard city: the board, the roads, the river and all buildings in one mesh
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assembly, place, box, box01, cylinder, prism, ribbon } from './assembly.js';
import { house, portal, dome, tower, stall, cartons, column, shelf } from './buildings.js';
import { tree, shrub } from './plant.js';
import { buildWarehouse } from './warehouse.js';
import { buildDoor } from './door.js';
import { buildBridge, waterGeo } from './bridge.js';
import { RIVER, RIVER_BREADTH, sample, pathY, BRIDGE, distanceToRoad } from './path.js';

const EX = 2.92, EZ = 2.12, THICK = .26;

function plank(Y) {
  const q = [], n = 20; for (let i = 0; i <= n; i++) q.push(EZ - i / n * EZ * 2);
  Y.flat();
  const left = [[-EX, EZ], ...q.map((z) => [RIVER(z) - RIVER_BREADTH, z]), [-EX, -EZ]];
  const right = [[RIVER(EZ) + RIVER_BREADTH, EZ], [EX, EZ], [EX, -EZ], ...q.map((z) => [RIVER(z) + RIVER_BREADTH, z]).reverse()];
  for (const p of [left, right]) prism(Y, p, -THICK, 0, 'layDown', 'corrugation', 0xb48655, 0xffffff, 5);
  // the wall of the bank and the river bed
  Y.add(box(1.5, .02, EZ * 2), 'corrugation', 0xffffff, place(.87, -THICK - .02, 0), { uv: [1, 40] });
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = q[i], b = q[i + 1], xa = RIVER(a) + s * (RIVER_BREADTH - .008), xb = RIVER(b) + s * (RIVER_BREADTH - .008), L = Math.hypot(xb - xa, b - a), ry = Math.atan2(xb - xa, b - a);
    Y.add(box(.03, THICK - .01, L * 1.02), 'stone', 0xb48a58, place((xa + xb) / 2, -THICK, (a + b) / 2, ry));
    if (Math.abs((a + b) / 2 - BRIDGE.z) > BRIDGE.breadth / 2 + .08) { Y.building(0, 0, 0, (a + b) / 2); Y.add(box(.035, .045, L * 1.02), 'stone', 0xd0a56e, place((xa + xb) / 2 + s * .012, 0, (a + b) / 2, ry)); Y.flat(); }
  }
  for (const s of [-1, 1]) Y.add(box(RIVER_BREADTH * 2 + .02, .1, .02), 'corrugation', 0xffffff, place(RIVER(s * EZ), -THICK, s * (EZ - .01)), { uv: [1, 50] });
}

function paths(Y) {
  const [a, b] = sample(40, 130), V = (x, z) => new THREE.Vector3(x, 0, z), Yf = (x) => pathY(x, BRIDGE.z);
  Y.flat();
  const yo = (pt, breadth, y, kind, color, many) => {
    // the part on the bridge folds together with the bridge
    const bo = []; let current = [], oldK = null;
    for (const p of pt) { const k = many && p.x > BRIDGE.x0 - .02 && p.x < BRIDGE.x1 + .02 && Math.abs(p.z - BRIDGE.z) < .16; if (oldK !== null && k !== oldK) { current.push(p); bo.push([oldK, current]); current = []; } current.push(p); oldK = k; }
    bo.push([oldK, current]);
    for (const [k, q] of bo) { if (k) Y.building(0, 0, 0, BRIDGE.z); else Y.flat(); if (q.length > 1) Y.add(ribbon(q, k ? Math.min(breadth, .33) : breadth, y, many ? Yf : null), kind, color); }
  };
  yo(a, .4, .0025, 'layDown', 0xd6ae78); yo(b, .43, .003, 'layDown', 0xd6ae78, true);
  const long = [...b.slice(0, -1), ...[1.93, 2.2, 2.55, 2.91].map((x) => V(x, 1.12))];
  yo([V(1.93, 1.12), V(2.4, 1.12), V(2.91, 1.12)], .43, .0032, 'layDown', 0xd6ae78);
  yo(a, .31, .005, 'asphalt', 0xffffff); yo(long, .32, .0065, 'asphalt', 0xffffff, true);
}

// the large buildings of the model
function landmarks(Y) {
  // madrasa: a central portal and two wings
  Y.building(-.38, -.86, 0, -.86); portal(Y, .86, 1.12, .34, 0);
  for (const s of [-1, 1]) {
    const w = .46, x = s * (.43 + w / 2); Y.add(box(w, .5, .3), 'stone', 0xc99b62, place(x, 0, -.19)); Y.add(box(w + .02, .03, .33), 'stone', 0xd8b27c, place(x, .5, -.19)); Y.add(box(w + .02, .012, .33), 'corrugation', 0xffffff, place(x, .53, -.19), { uv: [1, 83] });
    for (const i of [-1, 1]) { shelf(Y, x + i * .11, 0, -.04, .13, .2, { mosaic: true }); shelf(Y, x + i * .11, .25, -.04, .13, .2, { mosaic: true }); }
  }
  dome(Y, -.02, .53, -.5, .2); dome(Y, -.72, .5, -.28, .1, { drum: .4 });
  Y.add(box(.62, .53, .5), 'stone', 0xc0915a, place(.0, 0, -.52));
  tower(Y, .42, -1.62, .115, 2.35);
  // a mosque with a large dome: on the far bank of the river
  Y.building(2.08, -.62, 0, -.62); const w = 1.12, h = .62, d = .92; Y.sideFoldLine(w, d, -d / 2);
  Y.add(box(w, h, d, 2), 'stone', 0xcaa06a, place(0, 0, -d / 2), { body: true }); Y.add(box(w + .03, .035, d + .03), 'stone', 0xd8b27c, place(0, h, -d / 2)); Y.add(box(w + .034, .012, d + .034), 'corrugation', 0xffffff, place(0, h + .035, -d / 2), { uv: [1, 83] });
  Y.add(box(w * .985, .085, .008), 'mosaic', 0xffffff, place(0, h - .1, .002), { uv: [11.8, 11.8] }); Y.add(box(.008, .085, d * .97, 2), 'mosaic', 0xffffff, place(-w / 2, h - .1, -d / 2), { uv: [11.8, 11.8], body: true });
  for (let i = 0; i < 4; i++) shelf(Y, -w / 2 + (i + .5) * w / 4, 0, 0, .17, .38, { mosaic: true }); for (let i = 0; i < 3; i++) shelf(Y, -w / 2, .02, -d + (i + .5) * d / 3, .17, .38, { ry: -Math.PI / 2, mosaic: true });
  Y.add(cylinder(.43, .45, .07, 8), 'stone', 0xd0a56e, place(0, h + .04, -d / 2)); dome(Y, 0, h + .1, -d / 2, .37, { drum: .62, part: 56 });
  for (const s of [-1, 1]) for (const zz of [-.06, -d + .06]) dome(Y, s * (w / 2 - .07), h + .04, zz, .055, { drum: .8, part: 16 });
  tower(Y, 2.74, -1.8, .09, 1.8);
}

const HOUSES = [   // x, z, width, depth, height, radius of the dome
  [-2.55, -1.78, .5, .4, .62], [-1.95, -1.93, .5, .3, .78], [-1.3, -1.86, .55, .42, .56, .15], [-.68, -1.8, .46, .44, .72], [-.05, -1.88, .5, .36, .5], [1.62, -1.86, .42, .36, .55, .12], [2.2, -1.88, .5, .34, .46],
  [-1.84, .78, .32, .34, .34], [-1.3, 1.16, .46, .3, .4], [-1.82, 1.32, .4, .4, .38], [-1.28, 1.53, .44, .32, .33, .11], [-.72, .78, .42, .3, .3], [-.78, 1.24, .46, .36, .5, .14], [-.22, .92, .42, .32, .38], [-.24, 1.4, .44, .36, .36], [-1.74, 1.73, .36, .22, .25], [-.7, 1.7, .4, .26, .27],
  [-2.76, .6, .26, .5, .5], [-2.78, 1.72, .24, .28, .22], [2.72, -.18, .34, .36, .44, .1],
  [-2.74, -.02, .26, .36, .36],
];

function buildAccepted(Y) {                      // drop-off point: 08:15
  Y.building(-2.66, 1.28, Math.PI / 2, 1.28);
  Y.add(box(.54, .4, .4), 'stone', 0xd0a56e, place(0, 0, -.02)); Y.add(box(.56, .035, .42), 'stone', 0xd8b27c, place(0, .4, -.02)); Y.add(box(.56, .012, .42), 'corrugation', 0xffffff, place(0, .435, -.02), { uv: [1, 83] });
  Y.add(box(.52, .07, .008), 'mosaic', 0xffffff, place(0, .32, .182), { uv: [14, 14] }); shelf(Y, -.13, 0, .18, .16, .27, { door: true, mosaic: true }); shelf(Y, .13, .08, .18, .15, .19, {});
  const g = new THREE.PlaneGeometry(.52, .16, 10, 3).rotateX(-Math.PI / 2 + .35).translate(0, .3, .27); Y.add(g, 'striped', 0xff9a50, null, { k: 8 });
  for (const s of [-1, 1]) Y.add(box(.008, .27, .008), 'wood', 0x6b4020, place(s * .24, 0, .335));
  for (const [x, y, z, s] of [[.1, 0, .25, .085], [.2, 0, .24, .07], [.15, .062, .25, .07], [-.24, 0, .25, .06]]) Y.add(box01(s * 1.2, s * .72, s), 'cardboard', 0xffffff, place(x, y, z, x * 2));
}

// a low octagonal pool with a border of flowers
function pool(Y, x, z) {
  Y.building(x, z, 0, z); const R = .2;
  Y.add(cylinder(R, R * 1.03, .035, 8), 'stone', 0xd8b27c);
  Y.add(cylinder(R * .985, R * 1.0, .02, 8, false), 'mosaic', 0xffffff, place(0, .035, 0), { uv: [16, 1] });
  Y.add(cylinder(R * .84, R * .84, .001, 24), 'water', 0xffffff, place(0, .0545, 0));
  Y.add(cylinder(.022, .034, .05, 8), 'stone', 0xe0bb84, place(0, .05, 0)); Y.add(cylinder(.055, .02, .018, 14), 'stone', 0xe0bb84, place(0, .1, 0));
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; shrub(Y, x + Math.cos(a) * .3, z + Math.sin(a) * .3, .035, i + 40, z, i % 2 ? [0xb8321a, 0x6b8f22, 0x86a62c] : undefined); }
}

export function buildCity(M) {
  const Y = new Assembly(), r = mulberry32(19);
  plank(Y); paths(Y); landmarks(Y); buildWarehouse(Y); buildBridge(Y); buildDoor(Y); buildAccepted(Y);
  HOUSES.forEach(([x, z, w, d, h, g], i) => house(Y, x, z, w, d, h, { seed: i + 3, domeCap: g || 0, ry: (r() - .5) * .08 }));
  // trees
  const D = [[-2.5, -.16, .5], [-1.12, -.6, .5], [-.98, -.3, .42], [.24, -.62, .48], [.2, -1.1, .55], [.3, .68, .4], [.26, 1.12, .42], [1.5, -.42, .5], [1.42, -1.05, .5], [1.52, -1.5, .44], [2.62, .22, .42], [1.98, .02, .42], [-2.06, .42, .4], [-1.98, 1.62, .32], [-.98, 1.36, .32], [-.48, 1.62, .32], [.28, 1.66, .3], [-.45, .72, .3], [-2.74, -1.42, .44], [-.98, -1.55, .5], [2.78, -1.35, .42], [-1.04, 1.82, .18], [-2.4, 1.72, .28], [-.02, -.38, .4], [1.28, .56, .3]];
  D.forEach(([x, z, h], i) => { if (distanceToRoad(x, z) > .17) tree(Y, x, z, h, i + 1, { dense: h > .45 ? 1.25 : 1 }); });
  // market stalls, goods, lamps
  for (const [x, z, a] of [[.2, -.18, 0], [.26, .92, Math.PI / 2], [.28, 1.42, Math.PI / 2], [1.56, -.72, -Math.PI / 2], [1.36, .84, -Math.PI / 2], [-.72, -.42, .1], [-.38, -.42, -.06], [1.75, -.22, -.1], [2.15, -.24, .08]]) stall(Y, x, z, a, z, .25, Math.round(x * 90 + z * 40 + 300));
  for (const [x, z, n, s] of [[-1.28, -.5, 6, 3], [-1.14, -.36, 3, 8], [-2.2, -.56, 5, 5], [-2.3, .02, 3, 12], [-1.02, -.68, 4, 9], [-.98, .42, 4, 2]]) cartons(Y, x, z, n, s);
  for (const [x, z] of [[-1.42, -.28], [-.62, -.14], [.12, .62], [1.44, .5], [-2.02, .22], [2.86, .92]]) column(Y, x, z);
  // the small square in front of the door
  [[1.55, 1.5, .09], [1.72, 1.8, .1], [2.78, 1.72, .12], [2.86, 1.5, .1], [2.84, 1.96, .07], [1.42, 1.9, .07]].forEach(([x, z, s], i) => shrub(Y, x, z, s, i + 4));
  pool(Y, 2.06, 1.66);
  const o = Y.mesh(M); const S = new Assembly().flat(); S.add(waterGeo(), 'water', 0xffffff, place(0, -.14, 0)); const water = S.mesh(M, false);
  const g = new THREE.Group(); g.add(o, water); return { group: g, detail: o.geometry.index.count / 3 };
}
