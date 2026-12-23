// Cargo ship: a hull made of sections, a superstructure at the stern, a mast, an anchor and containers on deck
import * as THREE from 'three';
import { Assembly } from './base.js';
import { paintMat, pile } from './container.js';
import { pattern, mulberry32, ease, lerp } from '../shared/utils.js';
import { CONTAINER } from './setting.js';

const WHITE = 0xe9e7df, ASH = 0x8d9698, PANE = 0x16232b, YELLOW = 0xd9a03a;
// half width: u 0 (stern) .. 1 (bow), h is the height above the water as a share
const width = (u, h) => {
  const detail = .93 + .07 * h * h, t = Math.min(1, u / detail), taper = t < .66 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - .66) / .34) ** (1.75 + .9 * h))),
    pour = lerp(.62 + .3 * h, 1, ease(0, .14, u));
  return taper * pour * lerp(.9, 1, Math.min(1, h * 2.2));
};

export function buildShip(p) {
  const L = p.long, B = p.breadth, k = B / 18, D = 12.2 * k, o = new THREE.Group(), r = mulberry32(L * 7 + 3);
  const high = (u) => D * (1 + .30 * ease(.70, .98, u) ** 1.4 + .10 * ease(.16, .0, u)), Zu = (u) => (u - .5) * L + 6;
  const P = [], U = [], I = [], n = 72, m = 18, axisOf = 3.2 * k;
  for (const s of [-1, 1]) {
    const b0 = P.length / 3;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      for (let j = 0; j <= m; j++) {
        const h = j / m, y = lerp(-axisOf, high(u), h), hh = Math.max(0, y / high(u)),
          q = Math.min(1, (y + axisOf) / (axisOf * .8));
        P.push(s * B / 2 * width(u, hh) * Math.sqrt(Math.max(.001, q)), y, Zu(u));
        U.push(u, y / D);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = b0 + i * (m + 1) + j, b = a + m + 1;
      s > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1);
    } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const mat = pattern(new THREE.MeshStandardMaterial({ color: p.casing, roughness: .42, metalness: .3, side: THREE.DoubleSide }), 'ship-casing', `
    float y=vP.y, z=vP.z, a=fb3(vP*.35), b=n3(vec3(z*1.6,y*.12,1.)), t=n3(vP*3.); vec2 pl=vec2(z/5.2,y/2.6); pl.x+=floor(pl.y)*.5; vec2 f=abs(fract(pl)-.5); float ch=smoothstep(.485,.5,max(f.x,f.y));
    diffuseColor.rgb*=.75+.5*a; vec3 qz=vec3(.30,.045,.030)*(.7+.6*a); float w=fwidth(y); float s=smoothstep(uWater+w,uWater-w,y); diffuseColor.rgb=mix(diffuseColor.rgb,qz,s);
    float white=smoothstep(.16+w,.16,abs(y-uWater-.35)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),white*.8);
    float zg=smoothstep(.62,.9,b)*smoothstep(.45,.7,fb3(vec3(z*.9,y*.25,5.))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.07,.035),zg*.55*(1.-s*.5)); diffuseColor.rgb*=1.-.22*ch; slH=-ch*.03+a*.05; slR=.85+.5*t+zg*.5; if(y<.7){ slR*=.45; diffuseColor.rgb*=.7; }`, { uniforms: { uWater: { value: 2.3 * k } }, head: 'uniform float uWater;' });
  const view = new THREE.Mesh(g, mat); view.castShadow = view.receiveShadow = true; o.add(view);
  // deck
  { const p2 = [], i2 = []; for (let i = 0; i <= n; i++) {
    const u = i / n, x = B / 2 * width(u, .88) - .12, y = high(u) * .90;
    p2.push(-x, y, Zu(u), x, y, Zu(u));
    if (i < n) { const a = i * 2; i2.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g2.setIndex(i2); g2.computeVertexNormals(); const d = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ color: 0x5d3428, roughness: .8, side: THREE.DoubleSide })); d.receiveShadow = true; o.add(d); }
  const y = new Assembly(), T = D * .9, zO = -L / 2 + 6 + 8 * k, story = 4, qh = 2.7 * k;
  // bow and the edge of the side
  for (const s of [-1, 1]) {
    const q = [];
    for (let i = 0; i <= 26; i++) {
      const u = i / 26 * .985;
      q.push([s * B / 2 * width(u, 1), high(u), Zu(u)]);
    }
    y.fiber(q, .17 * k, WHITE, 90, 6);
    const az = Zu(.885), ax = s * B / 2 * width(.885, .72);
    y.cylinder(1.0 * k, 1.1 * k, .7, 0x24303a, ax, high(.88) * .70, az, 0, s * .5, Math.PI / 2 * s, 18);
    y.crate(.5 * k, 2.4 * k, .5 * k, 0x1c2124, ax + s * .5 * k, high(.88) * .60, az + .1, .1);
    y.crate(.45 * k, .55 * k, 2.2 * k, 0x1c2124, ax + s * .55 * k, high(.88) * .515, az + .1, .12); }
  y.crate(3 * k, 1.4 * k, 2.4 * k, ASH, 0, T * 1.24 + .5, Zu(.9), .2);
  y.cylinder(.5 * k, .5 * k, 3.4 * k, 0x2e3a40, 0, T * 1.24 + 1.1, Zu(.87), 0, 0, Math.PI / 2);
  y.crossbeam([0, T * 1.2, Zu(.93)], [0, T * 1.2 + 4.4 * k, Zu(.93)], .16, .16, WHITE, 0, true);
  y.crate(.6, .5, .6, 0xffe2a8, 0, T * 1.2 + 4.4 * k, Zu(.93), .1);
  // superstructure: floors, windows, railings
  for (let q = 0; q < story; q++) {
    const e = B * (.86 - q * .05), u = (11 - q * .9) * k, yy = T + qh * (q + .5);
    y.crate(e, qh, u, WHITE, 0, yy, zO, .16);
    y.crate(e + 1.2 * k, .18, u + 1.4 * k, 0xc9c8c0, 0, yy + qh / 2, zO, .05);
    const de = Math.round(e / (1.5 * k));
    for (let i = 0; i < de; i++) y.plain(.62 * k, .8 * k, .08, PANE, ((i + .5) / de - .5) * (e - .8), yy + .1, zO + u / 2 + .02);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) y.plain(.08, .8 * k, .7 * k, PANE, s * (e / 2 + .02), yy + .1, zO + (i - 2) * 1.9 * k);
    y.lattice([-(e / 2 + .5 * k), yy + qh / 2, zO + u / 2 + .6 * k], [e / 2 + .5 * k, yy + qh / 2, zO + u / 2 + .6 * k], 1.0 * k, WHITE, 1.7 * k, .045);
    for (const s of [-1, 1]) y.lattice([s * (e / 2 + .5 * k), yy + qh / 2, zO - u / 2], [s * (e / 2 + .5 * k), yy + qh / 2, zO + u / 2 + .6 * k], 1.0 * k, WHITE, 1.9 * k, .045); }
  const yb = T + qh * story;
  y.crate(B * 1.04, qh * .42, 5.6 * k, WHITE, 0, yb + qh * .2, zO + .8 * k, .14);
  y.crate(B * .74, qh * 1.05, 5.8 * k, WHITE, 0, yb + qh * .52, zO + .8 * k, .16);
  y.crate(B * .75, 1.05 * k, 5.9 * k, PANE, 0, yb + qh * .62, zO + .8 * k, .08);
  for (let i = 0; i <= 9; i++) y.plain(.14, 1.1 * k, .1, WHITE, (i / 9 - .5) * B * .74, yb + qh * .62, zO + 3.76 * k);
  y.crate(B * .80, .3, 6.6 * k, WHITE, 0, yb + qh * 1.1, zO + .8 * k, .06);
  // mast and radar
  const ym = yb + qh * 1.15;
  y.crossbeam([0, ym, zO], [0, ym + 9 * k, zO], .34 * k, .34 * k, WHITE, 0, true);
  for (const s of [-1, 1]) y.crossbeam([s * 1.7 * k, ym, zO - 1.6 * k], [0, ym + 6 * k, zO], .13 * k, .13 * k, WHITE, 0, true);
  y.crate(4.6 * k, .2, .3, WHITE, 0, ym + 5.2 * k, zO, .04);
  y.crate(3.4 * k, .3 * k, .35 * k, 0xf4f4f0, 0, ym + 3.4 * k, zO + .8 * k, .06);
  y.crate(2.4 * k, .2 * k, .25 * k, WHITE, 0, ym + 7.2 * k, zO, .04);
  y.place(new THREE.SphereGeometry(.8 * k, 14, 10), 0xf4f4f0, B * .28, ym + .8 * k, zO);
  y.place(new THREE.SphereGeometry(.55 * k, 14, 10), 0xf4f4f0, -B * .28, ym + .6 * k, zO);
  // funnel
  y.crate(3.4 * k, 6.4 * k, 3.6 * k, p.casing, 0, yb + 1.4 * k, zO - 6 * k, .5);
  y.crate(3.45 * k, 1.2 * k, 3.65 * k, YELLOW, 0, yb + 2.6 * k, zO - 6 * k, .4);
  for (const s of [-.7, .7]) y.cylinder(.42 * k, .42 * k, 1.4 * k, 0x202427, s * k, yb + 5 * k, zO - 6 * k);
  // lifeboats
  for (const s of [-1, 1]) {
    y.place(new THREE.CapsuleGeometry(.95 * k, 3.4 * k, 6, 14), 0xe2571d, s * (B / 2 - .3), T + qh * 1.5, zO - 2 * k, Math.PI / 2);
    y.crossbeam([s * (B / 2 - .4), T + qh, zO - 3.6 * k], [s * (B / 2 + .2), T + qh * 2.2, zO - 3.6 * k], .22, .22, WHITE, 0);
    y.crossbeam([s * (B / 2 - .4), T + qh, zO - .4 * k], [s * (B / 2 + .2), T + qh * 2.2, zO - .4 * k], .22, .22, WHITE, 0);
  }
  // hatch covers
  const z0 = zO + 9 * k, z1 = Zu(.80), quantity = Math.floor((z1 - z0) / 7.2);
  for (let i = 0; i < quantity; i++) y.crate(B * .84, 1.3 * k, 6.6, 0x7a4632, 0, T + .65 * k, z0 + (i + .5) * (z1 - z0) / quantity, .15);
  o.add(y.mesh(paintMat()));
  // cargo on deck: containers placed crosswise
  const J = [], palette = [0x5c6f7d, 0x7a8084, 0x2f5f7c, 0x8a4a35, 0x5a6f5c, 0x9a8f7c, 0x3d4d5a],
    kk = B * .86 / CONTAINER.l * (B > 15 ? 1 : 1), mk = B > 15 ? 2 : 1, kw = B * .84 / (mk * CONTAINER.l);
  for (let i = 0; i < quantity; i++) {
    const h = 1 + Math.floor(r() * (i < 2 ? 2.4 : 2));
    for (let j = 0; j < mk; j++) for (let q = 0; q < h - (j && r() > .6 ? 1 : 0); q++) J.push({ m: new THREE.Matrix4().compose(new THREE.Vector3((j - (mk - 1) / 2) * CONTAINER.l * kw, T + 1.3 * k + (q + .5) * CONTAINER.h * .74, z0 + (i + .5) * (z1 - z0) / quantity), new THREE.Quaternion(), new THREE.Vector3(kw * .99, .74, 1)), color: palette[Math.floor(r() * palette.length)] });
  }
  if (J.length) o.add(pile(J));
  // name of the ship
  for (const s of [-1, 1]) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#e8ecec';
    x.font = '700 72px Bahnschrift, "DIN Alternate", Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(p.ship.toUpperCase(), 256, 50, 500);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const u = .765, hh = .78, yy = high(u) * hh, n1 = new THREE.Vector3(s * B / 2 * width(u - .05, hh), yy, Zu(u - .05)),
      n2 = new THREE.Vector3(s * B / 2 * width(u + .05, hh), yy, Zu(u + .05)),
      g3 = new THREE.PlaneGeometry(11 * k, 2 * k, 14, 1), pp = g3.attributes.position;
    const uz = 11 * k / L;
    for (let i = 0; i < pp.count; i++) {
      const uu = u - s * pp.getX(i) / L, h2 = hh + pp.getY(i) / high(u);
      pp.setXYZ(i, s * (B / 2 * width(uu, h2) + .07), h2 * high(uu), Zu(uu));
    }
    g3.computeVertexNormals();
    const d = new THREE.Mesh(g3, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -3 }));
    o.add(d); }
  o.tie = { old: [B / 2 * -width(.86, .9), high(.86) * .93, Zu(.86)], back: [-B / 2 * width(.05, .9), high(.05) * .92, Zu(.05)] };   // where the ropes come out
  o.position.x = B / 2 + 5; return o;
}
