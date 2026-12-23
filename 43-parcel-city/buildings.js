// Buildings of the city: all like a model cut from cardboard, with corrugation showing at the edges
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { place, box, box01, cylinder, rotary, thick, arch, flatShape, archedWall, archTrim } from './assembly.js';

export const STONE = [0xc79a62, 0xbd8f5a, 0xd0a56e, 0xb98a55, 0xcaa06a];
const BLACK = 0x1c0f07, TURQUOISE = 0x0f7f84;

// an arched niche in a wall: dark inside, a lattice, a raised border. z: the surface of the wall
export function shelf(Y, x, y, z, w, h, { ry = 0, color = 0xd8b27c, inside = BLACK, mosaic = false, door = false } = {}) {
  const m = place(x, y, z, ry), t = h * .58, q = w * .13;
  const interior = (dz) => m.clone().multiply(place(0, 0, dz));
  Y.add(flatShape(arch(w, h, t, 5)), door ? 'wood' : 'stone', door ? 0x7a4316 : inside, interior(.003), { k: door ? 26 : 0 });
  Y.add(archTrim(w, h, t, q, .012), mosaic ? 'mosaic' : 'stone', mosaic ? 0xffffff : color, interior(0), { uv: mosaic ? [11, 11] : null });
  if (!door) {
    for (const s of [-.17, .17]) Y.add(box(w * .06, h * .8, .004), 'wood', 0x4a2a12, interior(.004).multiply(place(s * w, 0, 0)));
    Y.add(box(w * .96, h * .05, .004), 'wood', 0x4a2a12, interior(.0045).multiply(place(0, h * .42, 0)));
  }
}

export function dome(Y, x, y, z, r, { drum = .5, color = TURQUOISE, top = true, part = 40 } = {}) {
  const hb = r * drum, q = [], previous = Y.foldLine; Y.card(z, r * .25);
  Y.add(cylinder(r * .98, r * 1.02, hb, part), 'mosaic', 0xffffff, place(x, y, z), { uv: [Math.max(4, Math.round(Math.PI * 2 * r / .075)) / (Math.PI * 2 * r), 1 / .075] });
  Y.add(cylinder(r * 1.07, r * 1.04, r * .09, part), 'stone', 0xd8b27c, place(x, y + hb, z));
  for (let i = 0; i <= 18; i++) { const a = i / 18, s = Math.sin(a * Math.PI / 2), b = 1.04 + .05 * Math.sin(a * 5); q.push([Math.max(.0005, r * Math.cos(a * Math.PI / 2) ** .92 * b), hb + r * .09 + s * r * 1.12]); }
  Y.add(rotary(q, part), 'dome', color, place(x, y, z));
  if (top) {
    Y.add(cylinder(r * .02, r * .035, r * .3, 8), 'metal', 0xd9a03c, place(x, y + hb + r * 1.18, z));
    Y.add(new THREE.SphereGeometry(r * .06, 10, 8), 'metal', 0xd9a03c, place(x, y + hb + r * 1.36, z));
  }
  Y.foldLine = previous;
}

export function tower(Y, x, z, r, h, z0 = z) {
  Y.building(x, z, 0, z0).card(0, r * .45);
  const q = [[r * 1.35, 0], [r * 1.35, h * .05], [r * 1.12, h * .06], [r * .78, h * .8]];
  Y.add(rotary(q, 26), 'stone', 0xc99b62, null, { uv: [r * 6, h] });
  for (const [a, b, k] of [[.2, .045, 1], [.38, .06, .92], [.58, .045, .84], [.72, .05, .8]]) {
    const rr = r * (1.12 - .34 * (a - .06) / .74) + .003, n = Math.max(5, Math.round(rr * 2 * Math.PI / .07));
    Y.add(cylinder(rr * .985, rr * 1.005, h * b, 26, false), 'mosaic', 0xffffff, place(0, h * a, 0), { uv: [n, h * b / .07] });
  }
  Y.add(cylinder(r * 1.12, r * .8, h * .035, 26), 'stone', 0xd8b27c, place(0, h * .8, 0));
  Y.add(cylinder(r * 1.12, r * 1.12, h * .012, 26), 'corrugation', 0xffffff, place(0, h * .835, 0), { uv: [1, 80] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; Y.add(box(r * .2, h * .085, r * .2), 'stone', 0xd0a56e, place(Math.cos(a) * r * .72, h * .845, Math.sin(a) * r * .72, -a)); }
  Y.add(cylinder(r * .42, r * .42, h * .085, 12), 'stone', 0x3a2413, place(0, h * .845, 0));
  Y.add(cylinder(r * .98, r * .98, h * .016, 26), 'stone', 0xd8b27c, place(0, h * .93, 0));
  dome(Y, 0, h * .945, 0, r * .74, { drum: .12, part: 22 });
}

// portal: a deep arch with a tiled border
export function portal(Y, w, h, d, z, { aw = w * .56, ah = h * .72, depth = d * .7, door = true } = {}) {
  const upright = ah * .55, o = place(0, 0, z - depth);
  Y.add(archedWall(w, h, depth, aw, ah, upright), 'stone', 0xcfa268, o);
  Y.add(box(w, h, d - depth), 'stone', 0xb98a55, place(0, 0, z - depth - (d - depth) / 2));
  const q = .035, W = w - q * 2.2, H = h - q * 1.6, a = arch(aw + .035, ah + .03, upright), t = .055;
  Y.add(thick([[-W / 2, 0], ...a, [W / 2, 0], [W / 2, H], [-W / 2, H]], .008), 'mosaic', 0xffffff, place(0, 0, z), { uv: [1 / .085, 1 / .085] });
  for (const s of [-1, 1]) Y.add(box(.012, H, .014), 'stone', 0xe0bb84, place(s * (W / 2 - t), 0, z + .007));
  Y.add(box(W, .012, .014), 'stone', 0xe0bb84, place(0, H - t, z + .007));
  Y.add(archTrim(aw, ah, upright, .016, .016), 'stone', 0xe0bb84, place(0, 0, z));
  Y.add(box(w + .03, .03, d + .03), 'stone', 0xd8b27c, place(0, h, z - d / 2));
  Y.add(box(w + .034, .012, d + .034), 'corrugation', 0xffffff, place(0, h + .03, z - d / 2), { uv: [1, 85] });
  if (door) {
    shelf(Y, 0, 0, z - depth + .002, aw * .42, ah * .5, { door: true, mosaic: true });
    for (const s of [-1, 1]) shelf(Y, s * aw * .36, .0, z - depth + .001, aw * .17, ah * .36, {});
    shelf(Y, 0, ah * .58, z - depth + .002, aw * .3, ah * .26, {});
  }
}

// a plain courtyard house: flat roof, parapet, arched windows
export function house(Y, x, z, w, d, h, { ry = 0, seed = 1, domeCap = 0, mosaic = .4, z0 = z } = {}) {
  const r = mulberry32(seed * 7919), color = STONE[Math.floor(r() * STONE.length)], p = .035, tq = .022;
  Y.building(x, z, ry, z0).sideFoldLine(w, d);
  Y.add(box(w, h, d, 2), 'stone', color, null, { body: true });
  Y.add(box(w + .016, .02, d + .016), 'stone', 0xd8b27c, place(0, h - .045, 0));
  for (const s of [-1, 1]) {
    for (const [a, b, g] of [[w, 0, s * (d - tq) / 2], [d - tq * 2, s * (w - tq) / 2, 0]]) {
      const corner = g === 0 && b !== 0 ? Math.PI / 2 : 0;
      Y.add(box(a, p, tq), 'stone', color, place(b, h, g, corner));
      Y.add(box(a, .006, tq), 'corrugation', 0xffffff, place(b, h + p, g, corner), { uv: [1, 45] });
    }
  }
  if (r() < mosaic) Y.add(box(w * .94, .045, .006), 'mosaic', 0xffffff, place(0, h - .1, d / 2 + .002), { uv: [22, 22] });
  const front = Math.max(1, Math.round(w / .19)), side = Math.max(1, Math.round(d / .21)), th = Math.min(.2, h * .5), atDoor = Math.floor(r() * front);
  for (let i = 0; i < front; i++) {
    const X = (i + .5) / front * w - w / 2, e = i === atDoor;
    shelf(Y, X, e ? 0 : h * .24, d / 2, .085, e ? th * 1.05 : th * .8, { door: e, mosaic: r() < .3 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < side; i++) shelf(Y, s * w / 2, h * .24, (i + .5) / side * d - d / 2, .08, th * .8, { ry: s * Math.PI / 2, mosaic: r() < .2 });
  if (h > .42) for (let i = 0; i < front; i++) shelf(Y, (i + .5) / front * w - w / 2, h * .62, d / 2, .055, h * .17, {});
  if (domeCap) { Y.add(box(domeCap * 2.3, .05, domeCap * 2.3), 'stone', 0xd0a56e, place(0, h, 0)); dome(Y, 0, h + .05, 0, domeCap, { drum: .3, part: 26 }); }
  else if (r() < .5) Y.add(box(.1, .07, .1), 'stone', color, place((r() - .5) * w * .4, h, (r() - .5) * d * .3));
}

const FRUIT = [0xb8321a, 0xd9791c, 0x6d8a24, 0xc9a227, 0x7a1f2b];
export function stall(Y, x, z, ry, z0 = z, w = .26, seed = 1) {
  const r = mulberry32(seed * 131);
  Y.building(x, z, ry, z0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) Y.add(box(.009, b > 0 ? .15 : .19, .009), 'wood', 0x6b4020, place(a * w * .46, 0, b * .07));
  const g = new THREE.PlaneGeometry(w * 1.12, .2, 12, 5), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const yy = P.getY(i) / .2 + .5; P.setXYZ(i, P.getX(i), .15 + yy * .05 - Math.sin(yy * Math.PI) * .012, .105 - yy * .2); }
  g.computeVertexNormals(); Y.add(g, 'striped', 0xffffff, null, { k: 7 });
  Y.add(new THREE.PlaneGeometry(w * 1.12, .028).translate(0, .137, .105), 'striped', 0xffffff, null, { k: 7 });
  Y.add(box(w * .9, .055, .1), 'wood', 0x7a4b24, place(0, 0, .01), { k: 14 });
  for (let i = 0; i < 4; i++) {
    const X = (i + .5) / 4 * w * .86 - w * .43, c = FRUIT[Math.floor(r() * FRUIT.length)];
    Y.add(box(w * .19, .02, .085), 'wood', 0x9a6a38, place(X, .055, .01));
    for (let j = 0; j < 9; j++) Y.add(new THREE.SphereGeometry(.0085, 6, 5), 'paint', c, place(X + (j % 3 - 1) * .015, .079 + (r() * .004), .01 + (Math.floor(j / 3) - 1) * .024));
  }
}

export function cartons(Y, x, z, quantity, seed, z0 = z, k = 1) {   // stacked boxes of goods
  const r = mulberry32(seed * 977); Y.building(x, z, 0, z0); let yy = 0, before = 0;
  for (let i = 0; i < quantity; i++) {
    const s = (.07 + r() * .035) * k, h = s * (.62 + r() * .3), over = i % 3 === 2;
    if (!over) { before = h; yy = 0; } else yy = before;
    const lake = Math.floor(i / 3);
    Y.add(box01(s * 1.15, h, s), 'cardboard', 0xffffff, place((over ? .02 : (i % 3 - .5) * .115 * k) + lake * .02, yy, lake * .105 * k * (r() > .5 ? 1 : .96), (r() - .5) * .3));
  }
}

export function column(Y, x, z, z0 = z) {   // street lamp
  Y.building(x, z, 0, z0);
  Y.add(cylinder(.005, .008, .2, 8), 'metal', 0x3a322a);
  Y.add(cylinder(.016, .01, .03, 6), 'ray', 0xffc070, place(0, .2, 0), { k: 1.6 });
  Y.add(cylinder(.003, .02, .012, 6), 'metal', 0x3a322a, place(0, .23, 0));
}
export { BLACK };
