// Shop front: display window, shutters that open, awning, sign, spruce wreath (unit: meter)
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { text3d } from './fields.js';
import { Kit, cushion, T, relief2 } from './kit.js';
import { house, window, lantern, GEO } from './house.js';

export const OY = { w: 1.9, low: -.82, top: 1.25, z: 3.75 }, GROUND = -1.55; // opening of the display window, and the ground
const OAK = '#3d2213', OAK2 = '#5a3018', GOLD = '#d9a24a';
// leafy wreath: twigs along a path, red berries, small lights
export function wreath(Y, P, { density = 70, r = .1, seed = 3, glow = true } = {}) {
  const R = mulberry32(seed), cone = new THREE.ConeGeometry(.5, 1, 5, 1), sh = new THREE.IcosahedronGeometry(.5, 1), c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), L = c.getLength(), n = Math.round(L * density), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { c.getPointAt((i + R()) / n, v); const a = R() * 6.283, q = r * (.4 + .6 * R()), x = v.x + Math.cos(a) * q, y = v.y + Math.sin(a) * q, z = v.z + r * .5 * R();
    Y.add(cone, T.NEEDLE, R() < .5 ? '#1d4a30' : '#2c5f3a', [x, y, z], [R() * 1.4 - .3, R() * 6, a - 1.57 + (R() - .5)], [.07, .15 + .1 * R(), .035]);
    if (i % 5 === 0) Y.add(sh, T.LACQUER, '#b3141a', [x, y, z + r * .45], undefined, .045 + .02 * R());
    if (glow && i % 9 === 4) Y.add(sh, T.GLOW, '#ffb860', [x, y, z + r * .55], undefined, .038);
    if (i % 4 === 1) Y.add(sh, T.SNOW, '#ffffff', [x, y + .05, z], undefined, [.12, .05, .09]); }
}
// small spruce in a pot
export function pot(Y, x, z, m = 1, y = GROUND) {
  const R = mulberry32(Math.round(x * 91 + z * 17)), cone = new THREE.ConeGeometry(.5, 1, 6, 1), sh = new THREE.IcosahedronGeometry(.5, 1); Y.add(new THREE.CylinderGeometry(.24 * m, .18 * m, .4 * m, 16, 1), T.PAINT, '#7a3a26', [x, y + .2 * m, z]); Y.add(new THREE.TorusGeometry(.24 * m, .03 * m, 8, 20), T.PAINT, '#8a4530', [x, y + .4 * m, z], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 230; i++) { const h = Math.pow(R(), 1.3), a = R() * 6.283, r = .4 * m * (1 - h) * (.75 + .3 * R()) + .02, yy = y + (.46 + 1.15 * h) * m; Y.add(cone, T.NEEDLE, R() < .5 ? '#1c4a31' : '#2a5b3c', [x + Math.cos(a) * r, yy, z + Math.sin(a) * r], [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], [.06 * m, .24 * m, .06 * m]);
    if (i % 9 === 0) Y.add(sh, i % 18 ? T.GLOW : T.LACQUER, i % 18 ? '#ffc070' : '#c01c1c', [x + Math.cos(a) * (r + .06), yy, z + Math.sin(a) * (r + .06)], undefined, .05 * m); if (i % 4 === 0) Y.add(sh, T.SNOW, '#fff', [x + Math.cos(a) * r, yy + .04, z + Math.sin(a) * r], undefined, [.16 * m, .05 * m, .13 * m]); }
}
export async function shop(mat, { lang }) {
  const g = new THREE.Group(), Y = new Kit(), { w, low, top, z } = OY, W = 3.7, U = 2.35, q = .3, zc = z - q / 2, h = w / 2;
  // wall pieces around the opening
  Y.box(W - h, U - GROUND, q, T.WOOD, OAK2, [-(W + h) / 2, (U + GROUND) / 2, zc], undefined, .2, .02); Y.box(W - h, U - GROUND, q, T.WOOD, OAK2, [(W + h) / 2, (U + GROUND) / 2, zc], undefined, .7, .02);
  Y.box(w, U - top, q, T.WOODX, OAK2, [0, (U + top) / 2, zc], undefined, .4, .02); Y.box(w, low - GROUND, q, T.STONE, '#6c6a6e', [0, (low + GROUND) / 2, zc], undefined, .4, .02);
  Y.box(W * 2 + .2, .62, .2, T.STONE, '#6c6a6e', [0, GROUND + .31, z + .04], undefined, .3, .1); Y.box(W * 2 + .3, .1, .3, T.STONE, '#86838a', [0, GROUND + .66, z + .05], undefined, .3, .1);
  // pillars and panels
  for (const x of [-W + .1, -h - .24, h + .24, W - .1]) { Y.box(.26, U - GROUND - .7, .16, T.WOOD, OAK, [x, (U + GROUND) / 2 + .33, z + .08], undefined, x * .1 + .5); Y.box(.34, .16, .24, T.WOODX, OAK, [x, U - .1, z + .1], undefined, .3); Y.box(.34, .2, .24, T.WOODX, OAK, [x, GROUND + .8, z + .1], undefined, .3); }
  // deep frame of the display window, a sill and snow
  for (const s of [-1, 1]) Y.box(.12, top - low + .24, .46, T.WOOD, OAK, [s * (h + .06), (top + low) / 2, z - .1], undefined, .4 + s * .2); Y.box(w + .3, .13, .46, T.WOODX, OAK, [0, top + .06, z - .1], undefined, .6); Y.box(w + .6, .1, .62, T.WOODX, OAK, [0, low - .05, z + .06], undefined, .8);
  Y.add(cushion(w + .5, .12, .24, { a: 60, b: 3, c: 6, waves: .5, seed: 4 }), T.SNOW, '#fff', [0, low + .04, z + .24]);
  for (const s of [-1, 1]) Y.box(.1, .26, .3, T.WOOD, OAK, [s * (h - .1), low - .22, z + .14], undefined, .3);
  // left: a small window; right: a door
  window(Y, -2.33, .35, z + .02, 1.25, 1.5, { casing: OAK, us: .8, bars: [3, 4], shutters: null });
  { const x = 2.33; Y.box(1.2, 2.35, .1, T.WOOD, '#6d1f18', [x, GROUND + 1.3, z + .02], undefined, .3); Y.box(.72, 1.1, .06, T.GLASS, '#ffd9a0', [x, GROUND + 1.75, z + .07], undefined, .9, 0); for (const i of [-1, 0, 1]) Y.box(.04, 1.1, .05, T.WOOD, OAK, [x + i * .2, GROUND + 1.75, z + .11], undefined, .5, 0); Y.box(.72, .04, .05, T.WOODX, OAK, [x, GROUND + 1.75, z + .11], undefined, .5, 0);
    Y.box(.8, .5, .05, T.WOOD, '#5a1812', [x, GROUND + .7, z + .08]); for (const s of [-1, 1]) Y.box(.13, 2.6, .22, T.WOOD, OAK, [x + s * .67, GROUND + 1.35, z + .08]); Y.box(1.55, .16, .26, T.WOODX, OAK, [x, GROUND + 2.6, z + .1]); Y.add(GEO.globe, T.COPPER, GOLD, [x - .46, GROUND + 1.12, z + .14], undefined, .09); Y.box(1.6, .14, .6, T.STONE, '#8d8580', [x, GROUND + .07, z + .34], undefined, .4);
    const P = []; for (let i = 0; i <= 12; i++) P.push([x + Math.sin(i / 12 * 6.283) * .24, GROUND + 1.72 + Math.cos(i / 12 * 6.283) * .24, z + .16]); wreath(Y, P, { density: 90, r: .07, seed: 8 }); }
  // awning: striped cloth, a toothed skirt, snow
  const n = 18, aw = 2.9, ay = 1.93, oz = .85, ad = .36, uz = Math.hypot(oz, ad), al = Math.atan2(ad, oz), dx = aw / n, disk = new THREE.CylinderGeometry(.5, .5, 1, 18, 1);
  for (let i = 0; i < n; i++) { const x = (i + .5) * dx - aw / 2, r = i % 2 ? '#4e080b' : '#5c0b0e'; Y.box(dx, .03, uz, T.CLOTH, r, [x, ay - ad / 2, z + .02 + oz / 2], [al, 0, 0], .5, 0); Y.box(dx, .12, .02, T.CLOTH, r, [x, ay - ad - .06, z + .02 + oz], undefined, .5, 0); Y.add(disk, T.CLOTH, r, [x, ay - ad - .12, z + .02 + oz], [Math.PI / 2, 0, 0], [dx, .02, dx * .9]); }
  Y.add(cushion(aw + .08, .25, uz * .9, { a: 60, b: 3, c: 14, waves: .4, seed: 6 }), T.SNOW, '#fff', [0, ay - ad / 2 + .085, z + oz / 2 - .02], [al, 0, 0]); for (const s of [-1, 1]) Y.box(.03, .03, .9, T.COPPER, '#2a1d14', [s * (aw / 2 - .02), ay - ad - .02, z + .45], [0, 0, 0], .5, 0);
  // sign
  const py = 2.42; Y.box(2.3, .56, .12, T.WOODX, '#2b160c', [0, py, z + .22], [-.08, 0, 0], .3, .2); for (const s of [-1, 1]) { Y.box(2.4, .06, .18, T.COPPER, GOLD, [0, py + s * .29, z + .22 - s * .02], undefined, .5, .3); Y.box(.06, .62, .18, T.COPPER, GOLD, [s * 1.17, py, z + .22], undefined, .5, .3); }
  Y.add(cushion(2.48, .19, .32, { a: 60, b: 3, c: 5, waves: .45, seed: 12 }), T.SNOW, '#fff', [0, py + .38, z + .2]);
  // upper floor and roof
  const raw = Y.base.clone(); Y.base.makeTranslation(0, U + .5, z - .02); house(Y, { w: 7.6, d: 4.4, h: 2.6, roof: 3.7, wall: '#c39c74', seed: 23, tiers: 1, door: false, shutters: '#24473c', side: false }); Y.base.copy(raw); Y.box(7.8, .5, 1.4, T.WOODX, OAK, [0, U + .32, z - .62], undefined, .3, .05);
  Y.box(7.5, .1, 3.2, T.WOODX, OAK, [0, U + .1, z - 1.7], undefined, .3, 0);
  // a wreath above and beside the display window
  wreath(Y, [[-h - .16, -.1, z + .22], [-h - .14, .7, z + .2], [-h - .02, 1.3, z + .2], [-.45, 1.2, z + .26], [0, 1.33, z + .24], [.45, 1.2, z + .26], [h + .02, 1.3, z + .2], [h + .14, .7, z + .2], [h + .16, -.1, z + .22]], { density: 95, r: .1, seed: 5 });
  lantern(Y, -1.3 - .03, 1.02, z + .1, 1.25); lantern(Y, 1.36, 1.02, z + .1, 1.25); pot(Y, -1.35, z + .52, .95); pot(Y, 1.3, z + .52, .8);
  for (const s of [-1, 1]) wreath(Y, [[s * (h + .2), low + .1, z + .34], [s * (h - .12), low + .16, z + .36], [s * .5, low + .1, z + .4]], { density: 120, r: .13, seed: 40 + s });
  // gift boxes
  for (const [x, zz, m, r, l] of [[-.62, .5, .34, '#8c1a1f', '#e8c070'], [-.25, .56, .24, '#1f4a45', '#e6ddcf'], [.55, .52, .3, '#d8c7a8', '#a31a1c']]) { Y.box(m, m * .8, m, T.LACQUER, r, [x, GROUND + m * .4, z + zz], [0, x, 0], .4, .06); Y.box(m * .16, m * .82, m * 1.02, T.COPPER, l, [x, GROUND + m * .41, z + zz], [0, x, 0], .5, 0); Y.box(m * 1.02, m * .82, m * .16, T.COPPER, l, [x, GROUND + m * .41, z + zz], [0, x, 0], .5, 0); Y.add(cushion(m, .07, m, { a: 6, b: 2, c: 6, seed: x + 3 }), T.SNOW, '#fff', [x, GROUND + m * .8 + .03, z + zz], [0, x, 0]); }
  const body = new THREE.Mesh(Y.geo(), mat); body.castShadow = body.receiveShadow = true; g.add(body);
  const signText = await text3d(lang === 'en' ? 'Welcome!' : 'Xush kelibsiz!', { size: .3, depth: .03, bevel: .003, width: 1.98, mat: relief2(new THREE.MeshStandardMaterial({ color: '#f0c069', metalness: .75, roughness: .3, envMapIntensity: .7 }), 'counter', 'float g=n3(vP*vec3(8.,90.,8.)); diffuseColor.rgb*=.8+.35*g; slR=.8+.4*g; slE=vec3(1.,.42,.09)*.16;') }); signText.position.set(0, py, z + .27); signText.rotation.x = -.08; g.add(signText);
  // two shutters that open outwards
  const oy = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vU; uniform float uK; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} void main(){ vec2 g=vec2(vU.x*2.,vU.y*3.),f=fract(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float m=n(vU*vec2(30.,60.))*.5+n(vU*vec2(90.,180.))*.5; float a=smoothstep(.10,.0,e+m*.10)*.5*smoothstep(.55,0.,vU.y); float ak=smoothstep(.03,.0,abs(fract(vU.x*.8+vU.y*.5)-.5)-.09)*.05; gl_FragColor=vec4(mix(vec3(.75,.6,.5),vec3(.85,.93,1.),a),a+ak+.02); }' });
  const leafDoor = [-1, 1].map((s) => { const Z = new Kit(), tw = w / 2 - .01, th = top - low - .02, r = .075; for (const a of [0, 1]) Z.box(r, th, .06, T.WOOD, OAK2, [-s * (r / 2 + a * (tw - r)), 0, 0]); for (const a of [-1, 1]) Z.box(tw - r * 2, r, .06, T.WOODX, OAK2, [-s * tw / 2, a * (th - r) / 2, 0]); Z.box(.03, th - r, .04, T.WOOD, OAK2, [-s * tw / 2, 0, 0], undefined, .5, 0); for (const a of [-1, 1]) Z.box(tw - r, .03, .04, T.WOODX, OAK2, [-s * tw / 2, a * th / 6, 0], undefined, .5, 0);
    for (const a of [-1, 1]) Z.box(.05, .16, .09, T.COPPER, '#c08a3a', [-s * .02, a * th * .36, .01], undefined, .5, 0); Z.add(GEO.globe, T.COPPER, GOLD, [-s * (tw - .04), 0, .05], undefined, .05);
    const G = new THREE.Group(), m = new THREE.Mesh(Z.geo(), mat), o = new THREE.Mesh(new THREE.PlaneGeometry(tw - r, th - r), oy); m.castShadow = true; o.position.x = -s * tw / 2; o.renderOrder = 6; G.add(m, o); G.position.set(s * w / 2, (top + low) / 2, z + .02); g.add(G); return G; });
  return { group: g, open(k) { leafDoor[0].rotation.y = -2.0 * k; leafDoor[1].rotation.y = 2.0 * k; } };
}
