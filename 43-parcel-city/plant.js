// Tree, shrub, vine and flowerpot
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { place, cylinder, rotary } from './assembly.js';

const D = new THREE.Vector3(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), QQ = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3();

// a set of leaves: n bent rhombs, their normals point away from the center of the clump
class Leaves {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  leaf(x, y, z, nx, ny, nz, s, corner, color) {
    D.set(nx, ny, nz).normalize(); QQ.setFromUnitVectors(UP, D); M.compose(O.set(x, y, z), QQ.multiply(new THREE.Quaternion().setFromAxisAngle(UP, corner)), S.set(s, s, s));
    const b = this.p.length / 3;
    for (const [a, h, c, k] of [[-.5, 0, 0, .8], [0, .1, -.34, 1], [.5, 0, 0, 1.15], [0, .1, .34, 1]]) {
      O.set(a, h, c).applyMatrix4(M); this.p.push(O.x, O.y, O.z); this.n.push(D.x, D.y, D.z); this.u.push(x * 9 + a, z * 9 + c + y * 5);
      this.c.push(color.r * k, color.g * k, color.b * k);
    }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (n, d, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); g.setIndex(this.i); return g;
  }
}
const GREEN = [0x6b8f22, 0x86a62c, 0x557d20, 0xa3b035, 0x64881f];

export function set(B, r, x, y, z, R, n, s, colors = GREEN) {
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, h = r() * 1.7 - .7, q = Math.sqrt(Math.max(0, 1 - h * h)), k = R * (.62 + .42 * r()), nx = Math.cos(a) * q, nz = Math.sin(a) * q;
    c.set(colors[Math.floor(r() * colors.length)]).multiplyScalar((.62 + .5 * (h * .5 + .5)) * (.85 + r() * .4));
    B.leaf(x + nx * k, y + h * k * .86, z + nz * k, nx + (r() - .5) * 1.1, h + .35 + (r() - .5) * .7, nz + (r() - .5) * 1.1, s * (.75 + r() * .6), r() * 6.28, c);
  }
}

export function tree(Y, x, z, h, seed, { z0 = z, dense = 1, leaf = 1 } = {}) {
  const r = mulberry32(seed * 613 + 5), B = new Leaves(), tk = h * .036, top = h * .5;
  Y.building(x, z, 0, z0).card(0, h * .13);
  Y.add(cylinder(tk * .7, tk * 1.5, top, 8), 'wood', 0x5a3a20);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + r(), q = i === 0 ? 0 : h * (.15 + r() * .08), px = Math.cos(a) * q, pz = Math.sin(a) * q, py = top + h * (i === 0 ? .3 : .06 + r() * .16), L = Math.hypot(px, py - top * .8, pz);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(0, top * .8, 0), new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(px, py - top * .8, pz).normalize()), new THREE.Vector3(1, 1, 1));
    Y.add(cylinder(tk * .25, tk * .6, L, 5), 'wood', 0x5a3a20, m);
    set(B, r, px, py, pz, h * (.17 + r() * .05), Math.round(120 * dense), h * .062 * leaf);
  }
  Y.add(B.geo(), 'leaf');
}
export function shrub(Y, x, z, s, seed, z0 = z, colors) {
  const r = mulberry32(seed * 91 + 2), B = new Leaves(); Y.building(x, z, 0, z0).card(0, s * .4);
  for (let i = 0; i < 3; i++) set(B, r, (r() - .5) * s, s * .42, (r() - .5) * s, s * .45, 70, s * .2, colors);
  Y.add(B.geo(), 'leaf');
}

const pomegranate = (Y, m, s) => {
  Y.add(new THREE.SphereGeometry(s, 16, 12), 'paint', 0xa8200f, m);
  Y.add(new THREE.CylinderGeometry(s * .34, s * .2, s * .42, 7, 1, true).translate(0, -s * 1.12, 0), 'paint', 0xb8401c, m);
};
// the vine in front of the house: trunk on the right, twigs above the door
export function vine(Y, W, H, z) {
  const r = mulberry32(77), B = new Leaves(), Q = [[W * .44, 0], [W * .425, H * .3], [W * .455, H * .6], [W * .4, H * .87], [W * .25, H * .97], [W * .05, H * .93], [-W * .15, H * .99], [-W * .33, H * .92], [-W * .47, H * .97]];
  const curve = new THREE.CatmullRomCurve3(Q.map(([x, y], i) => new THREE.Vector3(x, y, z + .02 + (i % 2) * .006))), branch = [];
  Y.add(new THREE.TubeGeometry(curve, 60, .0085, 7), 'wood', 0x4d3019, null, { uv: [.05, 1.4] });
  for (const [u, dx, dy] of [[.3, .05, .07], [.52, -.03, -.13], [.72, .04, -.12], [.8, -.04, -.2], [.95, .03, -.24], [.22, .04, -.1], [.62, .05, .06]]) {
    const a = curve.getPoint(u), q = new THREE.QuadraticBezierCurve3(a, a.clone().add(new THREE.Vector3(dx, dy * .3, .02)), a.clone().add(new THREE.Vector3(dx * .7, dy, .018)));
    Y.add(new THREE.TubeGeometry(q, 14, .0035, 5), 'wood', 0x5a3a1c); branch.push(q);
  }
  const c = new THREE.Color(), qo = (p) => {
    c.set(GREEN[Math.floor(r() * 5)]).multiplyScalar(.8 + r() * .6); const a = (r() - .5) * 1.1, b = (r() - .5) * .9;
    // a vine leaf with five lobes: three rhombs
    const s = .038 + r() * .02, x = p.x + (r() - .5) * .07, y = p.y + (r() - .5) * .07, zz = p.z + .004 + r() * .035;
    for (const k of [-.8, 0, .8]) B.leaf(x + Math.sin(k) * s * .22, y - Math.cos(k) * s * .22, zz + k * .001, a, b, 1.1, s * (k ? .8 : 1), 1.57 + k + (r() - .5) * .3, c);
  };
  for (let i = 0; i < 190; i++) qo(curve.getPoint(.16 + .84 * r()));
  for (const q of branch) for (let i = 0; i < 20; i++) qo(q.getPoint(r()));
  Y.add(B.geo(), 'leaf');
  for (const [u, k] of [[.86, .05], [.9, .035], [.4, .05], [.68, .045]]) { const p = curve.getPoint(u); pomegranate(Y, place(p.x, p.y - k - .01, p.z + .035), .015); }
}
export function flowerpot(Y, x, z, s) {
  const r = mulberry32(12), B = new Leaves(), q = [[.02, 0], [.3, 0], [.33, .05], [.5, .38], [.52, .55], [.42, .82], [.44, .9], [.5, .93], [.48, .98], [.38, .96], [.36, .85]].map(([a, b]) => [a * s, b * s]);
  Y.add(rotary(q, 30), 'ceramic', 0xffffff, place(x, 0, z), { uv: [9, 4.4] });
  for (let i = 0; i < 3; i++) set(B, r, x + (i - 1) * s * .2, s * (1.35 + (i % 2) * .3), z, s * .42, 70, s * .3, [0x3f6018, 0x55761e, 0x6d8a24]);
  Y.add(B.geo(), 'leaf');
  for (let i = 0; i < 7; i++) { const a = i * 2.4, k = s * (.24 + .05 * (i % 3)); pomegranate(Y, place(x + Math.cos(a) * k, s * (1.42 + .1 * (i % 4)), z + Math.abs(Math.sin(a)) * k + s * .1, 0, 1, Math.PI), s * .085); }
}
