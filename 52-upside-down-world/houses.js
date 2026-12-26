// Wooden houses, towers, a bridge and lampposts. Everything goes into a Batch
import * as THREE from 'three';
import { mulberry32, pattern, lerp } from './utils.js';
import { snowMaterial, iceMaterial } from './nature.js';
import { place } from './batch.js';
const V2 = (x, y) => new THREE.Vector2(x, y), PI = Math.PI;

export function houseMaterials(lit) {
  const base = (r, o = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: r, ...o });
  return {
    wall: pattern(base(.8), 'ud-wall', `float g=vP.y*17., e=fract(g), id=floor(g); float n=fb3(vP*vec3(5.,26.,5.)+id), f=smoothstep(0.,.12,e)*smoothstep(1.,.9,e); diffuseColor.rgb*=(.45+.9*n)*(.8+.4*h13(vec3(id,1.,2.)))*mix(.28,1.,f); slH=f*.016+n*.006;`),
    plaster: pattern(base(.92), 'ud-plaster', `float n=fb3(vP*9.), k=fb3(vP*34.); diffuseColor.rgb*=.62+.5*n+.16*k; slH=k*.006;`),
    beam: pattern(base(.72), 'ud-beam', `float n=fb3(vP*vec3(30.,8.,30.)); diffuseColor.rgb*=.5+n; slH=n*.008;`),
    stone: pattern(base(.9), 'ud-stone', `float y=crack(vP*vec3(11.,15.,11.)), n=fb3(vP*18.); diffuseColor.rgb*=(.45+.9*n)*mix(.3,1.,smoothstep(.02,.16,y)); slH=smoothstep(0.,.2,y)*.02+n*.006; float q=smoothstep(.55,.8,vNo.y+(n-.5)*.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,1.),q);`),
    tile: pattern(base(.7), 'ud-tile', `float r=floor(vP.y*20.), a=atan(vP.z,vP.x)*7.+mod(r,2.)*.5, e=fract(vP.y*20.); float n=fb3(vP*12.); diffuseColor.rgb*=(.5+n)*mix(1.25,.35,smoothstep(.6,1.,e)); slH=(1.-e)*.012; float q=smoothstep(.52,.62,fb3(vP*3.4)+vNo.y*.22); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.85,1.),q);`),
    shingles: pattern(base(.75), 'ud-shingles', `float r=floor(vP.y*24.), e=fract(vP.y*24.), k=fract(vP.z*13.+vP.x*13.+mod(r,2.)*.5); float n=fb3(vP*11.), m=smoothstep(.30,.50,fb3(vP*vec3(5.,9.,5.)+7.)+(n-.5)*.25+.05*smoothstep(.7,.1,e)); vec3 y=diffuseColor.rgb*(.35+1.1*n)*(.75+.5*h13(vec3(r,floor(vP.z*13.),3.)))*mix(1.,.35,smoothstep(.72,1.,e))*mix(.5,1.,smoothstep(0.,.10,k)); diffuseColor.rgb=mix(y,vec3(.80,.86,1.)*(.82+.25*n),m); slH=(1.-e)*.008*(1.-m)+m*.018;`),
    snow: snowMaterial({ tint: 0xe4ecff, fine: 2 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffb63c, metalness: 1, roughness: .24, emissive: 0x7a3a00, emissiveIntensity: .5 }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.75, .62) }),
    pane: pattern(base(.25), 'ud-pane', `vec2 u=vQ; float r=smoothstep(.055,.035,min(min(u.x,1.-u.x),min(u.y,1.-u.y))), p=max(smoothstep(.045,.02,abs(u.x-.5)),max(smoothstep(.035,.015,abs(u.y-.36)),smoothstep(.035,.015,abs(u.y-.68)))); float m=max(r,p), id=vColor.r; float inside=.55+.6*smoothstep(1.1,.1,distance(u,vec2(.5,.35)))+.25*n3(vec3(u*5.,id*40.)); float curtain=smoothstep(.30,.42,abs(u.x-.5)+.10*u.y);
      vec3 q=mix(vec3(1.,.68,.26),vec3(1.,.47,.13),curtain*.75)*inside; q=mix(q,vec3(1.,.45,.16),step(.75,fract(id*7.3))*.5); diffuseColor.rgb=mix(vec3(.05,.03,.03),vec3(.10,.055,.03),m); totalEmissiveRadiance+=q*(1.-m)*uG*(.75+.9*fract(id*3.7)); slR=.5; slH=m*.01;`, { uniforms: { uG: lit }, head: 'uniform float uG;' }),
  };
}
const WOODS = [0x6b4a30, 0x7a5638, 0x553a28, 0x866446, 0x63483a], PLASTERS = [0xc9a77c, 0xb98c5e, 0xd4b890], DARK = 0x2e1a12;

// A gable roof under thick rounded snow
function snowRoof(w, h, l, q) {
  const s = new THREE.Shape(), e = .05; s.moveTo(-w - e, -.03); s.quadraticCurveTo(-w * .5, h * .42 + q * .7, 0, h + q); s.quadraticCurveTo(w * .5, h * .42 + q * .7, w + e, -.03); s.quadraticCurveTo(w + e + .02, -.07, w, -.06);
  s.lineTo(0, h - .02); s.lineTo(-w, -.06); s.quadraticCurveTo(-w - e - .02, -.07, -w - e, -.03);
  const b = Math.min(.035, q * .35), g = new THREE.ExtrudeGeometry(s, { depth: l - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b * .7, bevelSegments: 3, curveSegments: 7 }); g.translate(0, 0, -l / 2 + b); return g;
}
function gable(w, h) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, 0, h, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); return g; }
const quad = new THREE.PlaneGeometry(1, 1);

export class Builder {
  constructor(T, seed) { this.T = T; this.r = mulberry32(seed); this.lights = []; this.ice = []; this.chimneys = []; this.flipped = false; }
  light(x, y, z, k = 1) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.T.M); this.lights.push([v.x, v.y, v.z, k]); }
  pane(x, y, z, w, h, ry = 0, trim = true) {
    const T = this.T, r = this.r, c = new THREE.Color(r(), r(), r()), s = Math.sin(ry), k = Math.cos(ry); T.add('pane', quad, place(x + s * .006, y, z + k * .006, 0, ry, 0, [w, h, 1]), c);
    if (trim) { const q = (name, a, b, d, dx, dy, dz, col) => T.box(name, a, b, d, x + k * dx + s * dz, y + dy, z - s * dx + k * dz, col, 0, ry); q('beam', w + .05, .024, .045, 0, -h / 2 - .008, .014, DARK); q('beam', w + .05, .024, .04, 0, h / 2 + .008, .012, DARK); q('snow', w + .05, .040, .055, 0, -h / 2 + .020, .024, 0xffffff); if (r() < .6) for (const e of [-1, 1]) q('beam', w * .34, h, .014, e * (w * .5 + w * .19), 0, .012, [0x7a2a1c, 0x3b4c66, 0x4a2c1a][r() * 3 | 0]); }
  }
  // A house. w: front width, d: depth, n: floors, q: floor height. The front looks to +z
  house({ w = .8, d = .8, n = 2, q = .34, roof = .55, plaster = false, back = true, chimney = true, overhang = .05, balcony = true, pointed = false, shingled = false }) {
    const T = this.T, r = this.r, M0 = T.M.clone(), tint = WOODS[r() * WOODS.length | 0], plasterTint = PLASTERS[r() * PLASTERS.length | 0]; let W = w, D = d, y = 0; T.box('stone', w + .05, .3, d + .05, 0, -.08, 0, 0x6d6673);
    y = .07;
    for (let k = 0; k < n; k++) {
      const plastered = plaster && k > 0; T.box(plastered ? 'plaster' : 'wall', W, q, D, 0, y + q / 2, 0, plastered ? plasterTint : tint);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.box('beam', .055, q, .055, sx * W / 2, y + q / 2, sz * D / 2, DARK);
      T.box('beam', W + .09, .05, D + .09, 0, y + q, 0, DARK);
      const m = Math.max(2, Math.round(W / .27));
      for (let i = 0; i < m; i++) { const x = ((i + .5) / m - .5) * W; if (k === 0 && i === (m >> 1)) { T.box('beam', .17, .25, .03, x, y + .125, D / 2, 0x4a2414); T.box('gold', .014, .014, .03, x + .05, y + .12, D / 2 + .015, 0xffffff); this.pane(x, y + .19, D / 2 + .016, .09, .07, 0, false); T.box('snow', .28, .055, .17, x, y + .285, D / 2 + .07, 0xffffff, 0, 0, .2); this.light(x + .13, y + .22, D / 2 + .08, .7); T.box('lamp', .025, .04, .025, x + .13, y + .22, D / 2 + .05, 0xffffff); } else if (k === 0) this.pane(x, y + q * .53, D / 2, W / m * .52, q * .52); }
      if (k) this.windowRow(W, y, q, D / 2);
      if (plastered || r() < .4) for (let i = 0; i < m; i++) { const x = ((i + 1) / m - .5) * W; if (i < m - 1) T.box('beam', .03, q, .03, x, y + q / 2, D / 2 + .003, DARK); }
      const ms = Math.max(1, Math.round(D / .40));
      for (const e of [-1, 1]) for (let i = 0; i < ms; i++) if (r() < .78) this.pane(e * W / 2, y + q * .53, ((i + .5) / ms - .5) * D, D / ms * (.26 + r() * .26), q * (.36 + r() * .24), e * PI / 2, r() < .8);
      if (balcony && k === 1) { const b = W * .72, z = D / 2 + .09; T.box('beam', b, .03, .18, 0, y + .01, z, 0x4a2c1a); T.box('beam', b, .022, .022, 0, y + .14, z + .08, DARK); T.box('snow', b + .02, .042, .055, 0, y + .17, z + .08, 0xffffff); const p = Math.round(b / .055); for (let i = 0; i <= p; i++) T.box('beam', .012, .13, .012, (i / p - .5) * b * .98, y + .07, z + .08, 0x54321e); for (const e of [-1, 1]) T.box('beam', .025, .2, .025, e * b * .42, y - .08, z - .02, DARK, 0, 0, .7); }
      y += q; W += overhang; D += overhang;
    }
    W -= overhang; D -= overhang; const th = W * roof * (pointed ? 1.5 : 1); y += .01;
    for (const e of [1, -1]) { if (e < 0 && !back) continue; T.add(plaster ? 'plaster' : 'wall', gable(W / 2, th), place(0, y, e * D / 2, 0, e < 0 ? PI : 0), plaster ? plasterTint : tint); }
    this.pane(0, y + th * .33, D / 2 + .004, W * .2, th * .34); T.box('beam', W * .7, .03, .03, 0, y + th * .08, D / 2 + .01, DARK);
    const o = .10, qa = Math.atan2(th, W / 2), L = Math.hypot(W / 2 + o, (W / 2 + o) * th / (W / 2));
    for (const e of [-1, 1]) { const cx = e * (W / 2 + o) / 2, cy = y + th - (W / 2 + o) / 2 * th / (W / 2); T.box('beam', L, .03, D + .24, cx, cy + .012, 0, 0x3a2116, -e * qa); for (const z of [D / 2 + .115]) T.box('beam', L, .055, .03, cx, cy + .005, z, 0x4a2a18, -e * qa); }
    const Wq = W / 2 + o, hq = th * Wq / (W / 2), thick = .14 + r() * .07; T.M.multiply(place(0, y + th - hq + .055, 0));
    T.add(shingled ? 'shingles' : 'snow', snowRoof(Wq, hq, D + .30, shingled ? .05 : thick), null, shingled ? [0x5a3626, 0x4a3040, 0x6b4028][r() * 3 | 0] : 0xffffff);
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) if (r() < .75) this.icicle(e * (Wq + .03), -.05, ((i + r()) / 7 - .5) * (D + .2), .05 + r() * .13); for (let i = 0; i < 9; i++) if (r() < .7) { const u = (i + r() * .8) / 9 * 2 - 1; this.icicle(u * Wq, (1 - Math.abs(u)) * hq - .06, D / 2 + .13, .03 + r() * .08); }
    T.M.copy(M0);
    if (chimney) { const x = W * .24 * (r() < .5 ? -1 : 1), z = -D * .15, b = y + th * .5; T.box('stone', .12, .42, .12, x, b + .16, z, 0x7a5a52); T.box('stone', .155, .045, .155, x, b + .37, z, 0x6a5058); T.box('snow', .15, .05, .15, x, b + .41, z, 0xffffff); const v = new THREE.Vector3(x, b + .46, z).applyMatrix4(T.M); this.chimneys.push([v.x, v.y, v.z]); }
    if (this.flipped) { this.hangingLamp(0, y + th + .02, D / 2 + .13, .10 + r() * .16); if (r() < .7) this.hangingLamp((r() < .5 ? -1 : 1) * (W / 2 + .08), y + .02, D / 2 + .06, .08 + r() * .12); }
    if (pointed) { T.add('gold', new THREE.ConeGeometry(.012, .22, 6), place(0, y + th + .2, D / 2 + .05)); T.add('gold', new THREE.SphereGeometry(.028, 10, 8), place(0, y + th + .14, D / 2 + .05)); }
    return y + th;
  }
  // Front windows of one floor: every house has its own layout
  windowRow(W, y, q, z) {
    const r = this.r, t = r() * 5 | 0, o = (x, w, h, dy = .53) => this.pane(x * W, y + q * dy, z, w * W, h * q);
    if (t === 0) { o(0, .50, .60); } else if (t === 1) { o(-.24, .28, .56); o(.24, .28, .56); } else if (t === 2) { const e = r() < .5 ? -1 : 1; o(e * .18, .42, .58); o(-e * .30, .15, .34, .6); } else if (t === 3) { for (const e of [-1, 0, 1]) o(e * .29, .16, .62); } else { o(-.30, .16, .42); o(.02, .30, .60); o(.33, .14, .42); }
  }
  // Lamp of the upside-down town: it hangs from the roof towards the ground of the lower world (its own +y)
  hangingLamp(x, y, z, l = .2) { const T = this.T; T.box('beam', .010, l + .06, .010, x, y + l / 2 - .03, z, DARK); T.box('gold', .09, .016, .09, x, y + l, z, 0xffffff); T.box('lamp', .062, .10, .062, x, y + l + .058, z, 0xffffff); for (const a of [-1, 1]) for (const b of [-1, 1]) T.box('beam', .010, .11, .010, x + a * .036, y + l + .058, z + b * .036, DARK); T.box('gold', .08, .014, .08, x, y + l + .115, z, 0xffffff); T.add('gold', new THREE.SphereGeometry(.014, 8, 6), place(x, y + l + .135, z)); this.light(x, y + l + .06, z, 1.8); }
  icicle(x, y, z, l) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.T.M); this.ice.push([v.x, v.y, v.z, l]); }
  // Eight-sided steeple: tiles, snow and a golden spike
  steeple(x, y, z, R, h, snow = .55) {
    const T = this.T, f = (a) => new THREE.LatheGeometry(a.map(([p, q]) => V2(p, q)), 8), M = place(x, y, z, 0, PI / 8);
    T.add('tile', f([[R * .9, -.03], [R * 1.12, 0], [R * .78, h * .16], [R * .5, h * .42], [R * .24, h * .72], [.012, h]]), M, 0x4a4468); T.add('beam', f([[R * .7, -.02], [R * 1.14, -.015], [R * 1.14, .01]]), M, DARK);
    // pads of snow along the edges
    const a = []; for (let i = 0; i <= 14; i++) { const u = i / 14, p = lerp(R * 1.16, .012, Math.pow(u, .72)), e = u < snow ? 1 : 0; a.push([p + (i ? .022 : .0) * (1 - u) + .008 * e, h * u * 1.005 + (i ? .012 : -.02)]); }
    for (let i = 0; i < 8; i++) if (i % 2 || this.r() < .55) { const g = new THREE.LatheGeometry(a.map(([p, q]) => V2(p, q)), 4, i / 8 * 2 * PI, PI / 4 * (.8 + this.r() * .3)); T.add('snow', g, M); }
    T.add('gold', new THREE.SphereGeometry(.045 * (R / .3 + .4), 14, 10), place(x, y + h + .02, z)); T.add('gold', new THREE.ConeGeometry(.014, .3, 7), place(x, y + h + .18, z));
    T.add('gold', new THREE.SphereGeometry(.02, 10, 8), place(x, y + h + .12, z));
    for (let i = 0; i < 16; i++) { const u = i / 16 * 2 * PI; this.icicle(x + Math.cos(u) * R * 1.08, y - .01, z + Math.sin(u) * R * 1.08, .04 + this.r() * .12); }
    const v = new THREE.Vector3(x, y + h + .34, z).applyMatrix4(T.M); return v;
  }
  // Bell tower
  tower({ w = .56, h = 1.7, spire = 1.5 }) {
    const T = this.T; T.box('stone', w + .14, .5, w + .14, 0, .1, 0, 0x6d6673); T.box('stone', w, h * .55, w, 0, h * .28, 0, 0x7a6f78); T.box('wall', w + .03, h * .45, w + .03, 0, h * .77, 0, WOODS[1]);
    for (const y of [.35, h * .55, h * .78, h]) T.box('beam', w + .10, .05, w + .10, 0, y, 0, DARK); for (const a of [-1, 1]) for (const b of [-1, 1]) T.box('beam', .06, h, .06, a * w / 2, h / 2, b * w / 2, DARK);
    for (const y of [h * .4, h * .67, h * .885]) for (let k = 0; k < 4; k++) { const a = k * PI / 2, R = w / 2 + (y > h * .56 ? .016 : .001); if (y > h * .8 || k !== 2) this.pane(Math.sin(a) * R, y, Math.cos(a) * R, w * .26, h * .11, a); }
    // open floor with the bell
    const b = .34;
    for (const a of [-1, 1]) for (const c of [-1, 1]) T.box('beam', .06, b, .06, a * w * .42, h + b / 2, c * w * .42, 0x4a2c1a); T.box('beam', w + .12, .05, w + .12, 0, h + b, 0, DARK); T.box('snow', w + .10, .035, w + .10, 0, h + .035, 0, 0xffffff);
    T.add('gold', new THREE.LatheGeometry([[0, .16], [.05, .155], [.065, .09], [.085, .03], [.115, 0], [.10, .0]].map(([p, q]) => V2(p, q)), 20), place(0, h + .11, 0)); T.box('lamp', .05, .05, .05, 0, h + .07, 0, 0xffffff);
    this.light(0, h + .15, .1, 2.2);
    return this.steeple(0, h + b + .03, 0, w * .70, spire);
  }
  lamppost(x, y, z, h = .46) { const T = this.T; T.add('beam', new THREE.CylinderGeometry(.012, .018, h, 7), place(x, y + h / 2, z), 0x241a1c); T.box('lamp', .042, .06, .042, x, y + h + .02, z, 0xffffff); T.box('beam', .066, .014, .066, x, y + h + .056, z, 0x241a1c); T.box('beam', .06, .012, .06, x, y + h - .014, z, 0x241a1c); T.add('snow', new THREE.SphereGeometry(.036, 10, 6, 0, 7, 0, 1.6), place(x, y + h + .06, z)); this.light(x, y + h + .02, z, 1.3); }
  fence(points) { const T = this.T; for (let i = 0; i < points.length; i++) { const [x, y, z] = points[i]; T.box('beam', .035, .2, .035, x, y + .09, z, 0x54321e); T.box('snow', .045, .025, .045, x, y + .2, z, 0xffffff); if (i) { const [a, b, c] = points[i - 1], L = Math.hypot(x - a, z - c), ry = -Math.atan2(z - c, x - a), rz = Math.asin(Math.max(-1, Math.min(1, (y - b) / L))); for (const h of [.07, .14]) T.add('beam', new THREE.BoxGeometry(L, .02, .014), place((x + a) / 2, (y + b) / 2 + h, (z + c) / 2, 0, ry, rz), 0x5e3a22); T.add('snow', new THREE.BoxGeometry(L, .014, .022), place((x + a) / 2, (y + b) / 2 + .156, (z + c) / 2, 0, ry, rz)); } } }
  // Arched stone bridge, L: length along x
  bridge(L, w = .36) {
    const T = this.T, s = new THREE.Shape(), H = .2; s.moveTo(-L / 2, -.35); s.lineTo(-L / 2, 0); s.quadraticCurveTo(0, H * 2, L / 2, 0); s.lineTo(L / 2, -.35); s.lineTo(L * .36, -.35); s.absarc(0, -.35, L * .36, 0, PI, false);
    T.add('stone', new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, -w / 2), null, 0x7d7480);
    for (const e of [-1, 1]) { const p = new THREE.Shape(); p.moveTo(-L / 2, 0); p.quadraticCurveTo(0, H * 2, L / 2, 0); p.lineTo(L / 2, .11); p.quadraticCurveTo(0, H * 2 + .11, -L / 2, .11); T.add('stone', new THREE.ExtrudeGeometry(p, { depth: .05, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, e * (w / 2) - .025), null, 0x8d8390); const q = new THREE.Shape(); q.moveTo(-L / 2, .11); q.quadraticCurveTo(0, H * 2 + .11, L / 2, .11); q.lineTo(L / 2, .135); q.quadraticCurveTo(0, H * 2 + .165, -L / 2, .135); T.add('snow', new THREE.ExtrudeGeometry(q, { depth: .05, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 2, curveSegments: 18 }).translate(0, 0, e * (w / 2) - .025)); }
    for (let i = 0; i < 12; i++) this.icicle((i / 11 - .5) * L * .7, -.35 + Math.sqrt(Math.max(0, .13 * L * L - ((i / 11 - .5) * L * .7) ** 2)) - .01, w / 2, .05 + this.r() * .1);
  }
  stairs(a, b, n, w) { for (let i = 0; i < n; i++) { const u = (i + .5) / n, h = .09; const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), z = lerp(a[2], b[2], u); this.T.box('stone', w, h, Math.abs(b[2] - a[2]) / n + .03, x, y - h / 2, z, 0x857b88); } }
  // All icicles in one InstancedMesh
  icicles() { const o = new THREE.InstancedMesh(new THREE.ConeGeometry(.011, 1, 5).translate(0, -.5, 0), iceMaterial({ tint: 0xc6e0ff, clear: .25, fine: 3 }), this.ice.length), M = new THREE.Matrix4(); this.ice.forEach(([x, y, z, l], i) => { M.makeScale(1.3, l * (this.flipped ? 1.7 : 1), 1.3); if (this.flipped) M.premultiply(new THREE.Matrix4().makeRotationX(PI)); M.setPosition(x, y, z); o.setMatrixAt(i, M); }); o.computeBoundingSphere(); return o; }
}

// Soft glow around the lamps, all in one Points
export function lampGlows(list, tint = [1, .52, .16]) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((a) => a.slice(0, 3)), 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(list.map((a) => a[3]), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0 }, uP: { value: 900 }, uK: { value: 1 }, uR: { value: new THREE.Vector3(...tint) } }, vertexShader: `attribute float aK; varying float vK; uniform float uF,uP; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); p.z+=.06; vK=.8+.2*sin(6.2832*(floor(3.+mod(position.x*31.,5.))*uF+position.z*3.)); vK*=aK; gl_Position=projectionMatrix*p; gl_PointSize=uP*projectionMatrix[1][1]*.5*.42*sqrt(aK)/-p.z; }`, fragmentShader: `varying float vK; uniform vec3 uR; uniform float uK; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*7.)*.5+exp(-d*d*60.)*.9; a*=smoothstep(1.,.7,d); gl_FragColor=vec4(uR*a*vK*uK,1.); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.update = (s) => { m.uniforms.uF.value = s.f; m.uniforms.uP.value = s.px ?? 900; }; return o;
}
