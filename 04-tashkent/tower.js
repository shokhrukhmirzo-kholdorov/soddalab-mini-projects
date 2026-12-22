// Tashkent TV Tower (375 m), proportions taken from photos: three smooth leaning legs with a lattice lift shaft between them,
// large patterned decks (about 95-118 m), a lattice body, a smaller second deck (about 215-225 m) and a pipe antenna.
// 1 unit = 10 meters
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern, mulberry32 } from './utils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a rod between two points; each end can have its own thickness
export function rod(a, b, r1, r2 = r1, sides = 6) {
  const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2, r1, l, sides, 1, true);
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return g;
}
const merge = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));

const lathe = (l, n = 96) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), n);

export function tower() {
  const G = new THREE.Group(), u = { uLit: { value: 1 }, uTime: { value: 0 }, uWarm: { value: 1 } }, r = mulberry32(16), TAU = Math.PI * 2;

  // ---- pale steel shell: smooth, with thin weld seams; warm floodlights from below ----
  const shell = pattern(new THREE.MeshStandardMaterial({ color: 0xd9d0c0, roughness: .6, metalness: .05, side: THREE.DoubleSide }), 'tm-shell', `
    float g=fb3(vP*1.6), k=n3(vP*30.); vec3 np=normalize(vNo); float seam=smoothstep(.018,.0,abs(fract(vP.y*.62)-.5));
    diffuseColor.rgb*=.90+.16*g+.03*k-.10*seam; slH=k*.003-seam*.008; slR=.9+.3*g;
    float snow=smoothstep(.55,.85,np.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.95,1.),snow);
    float low=exp(-max(vP.y,0.)*.17), top=smoothstep(6.2,9.4,vP.y)*.55, face=.12+.88*smoothstep(-.35,1.,dot(np.xz,vec2(-.42,.9)))+.4*max(-np.y,0.);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.26)*(low*.62+top*.55+.05)*clamp(face,.05,1.1)*uWarm;`,
  { relief: .8, uniforms: u, head: 'uniform float uWarm;' });
  const Q = [];
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + .42, n = V(Math.sin(a), 0, Math.cos(a)), low = n.clone().multiplyScalar(3.75).setY(-.3), top = n.clone().multiplyScalar(.80).setY(7.75), dir = top.clone().sub(low).normalize();
    Q.push(rod(low, top, .37, .47, 40));
    // cut end: the lid seen at the shoulder
    const tip = top.clone().addScaledVector(dir, .10); Q.push(rod(top, tip, .47, .40, 40)); const d = new THREE.CircleGeometry(.40, 32); d.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir)); d.translate(tip.x, tip.y, tip.z); Q.push(d);
    const p = new THREE.CylinderGeometry(.75, 1.0, .55, 28); p.translate(n.x * 3.7, .05, n.z * 3.7); Q.push(p);
  }
  // the cone where the legs meet, and the underside of the large deck
  Q.push(lathe([[.60, 6.75], [.66, 6.8], [.74, 7.4], [.86, 8.2], [.98, 8.85], [1.02, 9.0], [1.17, 9.05], [1.20, 9.12], [1.37, 9.42], [1.40, 9.50], [1.38, 9.58], [1.2, 9.6]], 72));
  G.add(new THREE.Mesh(merge(Q), shell));
  // round openings in the cone
  const holes = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, g = new THREE.CircleGeometry(.036, 12); g.rotateY(a); g.translate(Math.sin(a) * 1.01, 8.93, Math.cos(a) * 1.01); holes.push(g); }
  G.add(new THREE.Mesh(merge(holes), new THREE.MeshBasicMaterial({ color: 0x140d08, side: THREE.DoubleSide })));

  // ---- deck bodies: light gray metal with snow on top ----
  const pale = pattern(new THREE.MeshPhysicalMaterial({ color: 0xcfd2d6, roughness: .45, metalness: .25, clearcoat: .25, side: THREE.DoubleSide }), 'tm-pale2', `
    vec3 np=normalize(vNo); float snow=smoothstep(.45,.75,np.y+.18*(fb3(vP*4.)-.5)); diffuseColor.rgb*=.86+.2*fb3(vP*5.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.95,1.),snow); slR=mix(1.,2.1,snow); slH=snow*.04*fb3(vP*9.);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.60,.24)*(.16+.5*smoothstep(-.1,-.8,np.y))*uWarm;`, { uniforms: u, head: 'uniform float uWarm;' });
  const faceted = (l) => { const g = new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), 12).toNonIndexed(); g.computeVertexNormals(); return g; };
  G.add(new THREE.Mesh(merge([
    lathe([[1.30, 9.95], [1.60, 9.97], [1.63, 10.0], [1.63, 10.07], [1.36, 10.08]]), lathe([[1.36, 10.58], [1.50, 10.59], [1.50, 10.63], [1.36, 10.64]]), lathe([[1.36, 11.12], [1.50, 11.13], [1.50, 11.17], [1.36, 11.18]]),
    lathe([[1.36, 11.66], [1.62, 11.67], [1.64, 11.71], [1.62, 11.77], [1.30, 11.80]]),
    faceted([[1.36, 11.78], [1.33, 12.08], [1.39, 12.09], [1.39, 12.13], [1.08, 12.15]]), faceted([[1.10, 12.13], [1.07, 12.44], [1.13, 12.45], [1.13, 12.49], [.84, 12.51]]), lathe([[.84, 12.82], [.92, 12.83], [.92, 12.88], [.70, 12.93], [0, 12.94]], 48),
    // second deck: inverted cone, drum, stepped roof
    lathe([[.70, 20.50], [.76, 20.52], [.90, 20.74], [1.20, 21.12], [1.31, 21.18], [1.32, 21.25], [1.10, 21.27]], 72), lathe([[1.10, 21.78], [1.23, 21.79], [1.23, 21.83], [1.10, 21.84]], 72), lathe([[1.10, 22.32], [1.31, 22.33], [1.33, 22.37], [1.31, 22.42], [1.0, 22.45]], 72),
    faceted([[1.05, 22.43], [1.02, 22.66], [1.07, 22.67], [1.07, 22.71], [.80, 22.73]]), faceted([[.80, 22.71], [.76, 22.96], [.60, 23.08], [.42, 23.26], [.32, 23.5]])]), pale));

  // ---- windows: each one is lit separately ----
  const windows = (name, tint1, tint2, count, power, dark) => pattern(new THREE.MeshPhysicalMaterial({ color: 0x0b1c33, roughness: .12, metalness: .2, clearcoat: 1 }), name, `
    float a=(atan(vP.z,vP.x)/6.2831853+.5)*${count.toFixed(1)}, id=floor(a), x=abs(fract(a)-.5); float bar=smoothstep(.40,.45,x), v=fract(vQ.y);
    float rnd=h12(vec2(id,${count.toFixed(1)})); float inner=.55+.45*n3(vec3(a*1.7,vP.y*9.,2.));
    vec3 c=mix(${tint1},${tint2},rnd*.7)*(.65+.7*rnd)*inner*${power.toFixed(2)};
    c*=mix(1.,.10,step(${(1 - dark).toFixed(2)},h12(vec2(id,7.3))));
    float flow=.75+.35*sin(a*6.2831853*3./${count.toFixed(1)}-uTime); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.70,.80),bar); slR=mix(1.,3.,bar);
    totalEmissiveRadiance+=c*(1.-bar)*flow*uLit;`, { uniforms: u, head: 'uniform float uLit,uTime;' });
  const ring = (R, a, b, m) => { const g = lathe([[R, a], [R, b]], 96); G.add(new THREE.Mesh(g, m)); };
  const amber = ['vec3(1.,.50,.14)', 'vec3(1.,.70,.32)'], o1 = windows('tm-o1', ...amber, 40, .95, .22), o2 = windows('tm-o2', ...amber, 30, 1.5, .08);
  ring(1.29, 9.60, 9.95, o2);
  for (const [a, b] of [[10.08, 10.58], [10.64, 11.12], [11.18, 11.66]]) ring(1.36, a, b, o1);
  ring(.84, 12.51, 12.82, o2); for (const [a, b] of [[21.27, 21.78], [21.84, 22.32]]) ring(1.10, a, b, o1);

  // ---- lattice around the decks: stretched hexagons, blue, white and green from top to bottom ----
  const P = [], lattice = (R, y0, y1, n, rows, q) => {
    const H = (y1 - y0) / (rows * 1.62 + .62), upright = H, slanted = H * .62, point = (k, y) => V(Math.sin(k / n * TAU) * R, y, Math.cos(k / n * TAU) * R); let y = y0;
    for (let j = 0; j <= rows; j++) { const s0 = (j % 2) * .5; for (let k = 0; k < n; k++) { P.push(rod(point(k + s0, y), point(k + s0 + .5, y + slanted), q, q, 5), rod(point(k + s0, y), point(k + s0 - .5, y + slanted), q, q, 5)); if (j < rows) for (const v of [.5]) P.push(rod(point(k + s0 + v, y + slanted), point(k + s0 + v, y + slanted + upright), q, q, 5)); } y += slanted + upright; }
  };
  lattice(1.585, 10.07, 11.67, 30, 3, .026); lattice(1.285, 21.25, 22.33, 26, 2, .024);
  G.add(new THREE.Mesh(merge(P), pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .38, metalness: .1, clearcoat: .5 }), 'tm-mast', `
    float f=vP.y<15.?(vP.y-10.07)/1.6:(vP.y-21.25)/1.08; vec3 c=mix(vec3(.05,.42,.20),vec3(.86,.90,.92),smoothstep(.26,.44,f)); c=mix(c,vec3(.02,.36,.72),smoothstep(.58,.78,f));
    diffuseColor.rgb=c; totalEmissiveRadiance+=c*mix(.62,.95,step(.5,f))*(.85+.15*sin(atan(vP.z,vP.x)*3.-uTime))*mix(.75,1.,uWarm)*uLit;`, { uniforms: u, head: 'uniform float uLit,uTime,uWarm;' })));

  // ---- lattice body: upright ribs, rings and cross braces, with the lift shaft inside ----
  const M = [], N = 10, mast = (y0, y1, R0, R1, stepY, t) => {
    const n = Math.round((y1 - y0) / stepY), R = (y) => R0 + (R1 - R0) * (y - y0) / (y1 - y0), p = (y, k) => V(Math.cos(k / N * TAU) * R(y), y, Math.sin(k / N * TAU) * R(y));
    for (let k = 0; k < N; k++) M.push(rod(p(y0, k), p(y1, k), t, t * .9, 6));
    for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n; for (let k = 0; k < N; k++) M.push(rod(p(b, k), p(b, k + 1), t * .6, t * .6, 4), rod(p(a, k), p(b, k + 1), t * .5, t * .5, 4), rod(p(a, k + 1), p(b, k), t * .5, t * .5, 4)); }
  };
  mast(-.1, 6.95, .66, .62, .64, .036); mast(12.9, 20.55, .72, .66, .64, .038);
  // small balconies and antenna arms
  for (const y of [13.5, 16.1, 18.6]) { M.push(lathe([[.70, y], [.92, y + .01], [.92, y + .06], [.70, y + .07]], 40)); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .5 + y, c = Math.cos(a), z = Math.sin(a); M.push(rod(V(c * .8, y, z * .8), V(c * 1.75, y + .32, z * 1.75), .022, .012, 5), rod(V(c * .8, y + .5, z * .8), V(c * 1.45, y + .24, z * 1.45), .012, .012, 4)); } }
  // antenna: a stepped pipe
  const pipe = [[.30, 23.4], [.30, 26.4], [.23, 26.5], [.22, 29.6], [.16, 29.7], [.15, 32.6], [.095, 32.7], [.085, 35.2], [.04, 35.3], [.02, 37.5], [0, 37.5]]; M.push(lathe(pipe, 20));
  for (const y of [24.6, 26.45, 28.1, 29.65, 31.2, 32.65, 34, 35.25]) { const R = y < 26.6 ? .42 : y < 30 ? .33 : y < 33 ? .25 : .16; M.push(lathe([[.02, y], [R, y + .01], [R, y + .07], [.02, y + .08]], 24)); for (let i = 0; i < 4 && y < 33; i++) { const a = i / 4 * TAU + y, c = Math.cos(a), z = Math.sin(a); M.push(rod(V(c * R * .5, y + .04, z * R * .5), V(c * (R + .34), y + .16, z * (R + .34)), .014, .010, 4)); } }
  G.add(new THREE.Mesh(merge(M), pattern(new THREE.MeshStandardMaterial({ color: 0xdcdcd8, roughness: .5, metalness: .2 }), 'tm-body', `
    vec3 np=normalize(vNo); float snow=smoothstep(.6,.9,np.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.96,1.),snow);
    float a=vP.y<9.?.50+.35*exp(-vP.y*.3):vP.y<21.?.34+.75*exp(-(vP.y-12.9)*.55)+.35*smoothstep(19.,20.5,vP.y):.40+.6*exp(-(vP.y-23.4)*.6);
    totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(1.,.62,.26),vec3(.95,.86,.80),smoothstep(23.,30.,vP.y)*.6)*a*uWarm;`, { uniforms: u, head: 'uniform float uWarm;' })));
  G.add(new THREE.Mesh(merge([new THREE.CylinderGeometry(.36, .36, 7.1, 20, 1, true).translate(0, 3.4, 0), new THREE.CylinderGeometry(.34, .36, 7.7, 20, 1, true).translate(0, 16.75, 0)]), pattern(new THREE.MeshStandardMaterial({ color: 0x59636e, roughness: .55, metalness: .4 }), 'tm-lift', `
    float a=(atan(vP.z,vP.x)/6.2831853+.5)*10., x=abs(fract(a)-.5), y=vP.y*2.6; float d=step(.93,h12(vec2(floor(a*2.),floor(y*2.))))*smoothstep(.35,.1,length(vec2(fract(a*2.)-.5,(fract(y*2.)-.5))));
    diffuseColor.rgb*=.7+.3*step(.12,fract(y*.5)); totalEmissiveRadiance+=vec3(1.,.55,.20)*(.16+.10*smoothstep(.2,.5,x))*uWarm+vec3(1.9,1.8,1.7)*d*uLit;`, { uniforms: u, head: 'uniform float uLit,uWarm;' })));
  // roof railings
  const rails = []; for (const [R, y, n] of [[1.34, 12.13, 36], [1.08, 12.49, 30], [1.03, 22.71, 28]]) { for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a) * R, z = Math.sin(a) * R; rails.push(rod(V(c, y, z), V(c, y + .15, z), .008, .008, 4)); } for (const h of [.08, .15]) { const g = new THREE.TorusGeometry(R, .009, 4, 48); g.rotateX(Math.PI / 2); g.translate(0, y + h, 0); rails.push(g); } }
  G.add(new THREE.Mesh(merge(rails), new THREE.MeshStandardMaterial({ color: 0x8a94a4, metalness: .6, roughness: .4 })));

  // red warning lights
  const B = []; for (const [y, R] of [[13.6, .93], [16.2, .93], [18.7, .93], [22.8, 1.0], [26.55, .42], [29.75, .33], [32.75, .25]]) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + r(); B.push(V(Math.cos(a) * R, y + .06, Math.sin(a) * R)); }
  B.push(V(0, 35.4, .1), V(0, 37.55, 0));
  const beacons = new THREE.InstancedMesh(new THREE.SphereGeometry(.062, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .22, .14) }), B.length); B.forEach((p, i) => beacons.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p))); G.add(beacons);

  return { group: G,
    update(s, { lit = 1, warm = 1 } = {}) { u.uLit.value = lit; u.uWarm.value = warm; u.uTime.value = s.f * Math.PI * 2 * 4; beacons.material.color.setRGB(3.6 + 2.4 * s.wave(6), .2, .13); } };
}
