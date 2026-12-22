// Golden astronomical clock: rim, lapis dial, Roman numerals, gears, celestial globe, moon phases, ornate hands
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { text3d } from './fields.js';
import { pattern, gold, mulberry32 } from './utils.js';
import { TAU } from './timeline.js';

const V = (x, y) => new THREE.Vector2(x, y);
const joy = (g, x = 0, y = 0, z = 0, a = 0, s = 1) => { if (s !== 1) g.scale(s, s, s); if (a) g.rotateZ(a); g.translate(x, y, z); return g; };
const merge = (l) => mergeGeometries(l.map((g) => { const k = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(n)) k.deleteAttribute(n); return k; }));
// turned profile [[r, z]...] around the z axis
const lathe = (p, n = 160) => new THREE.LatheGeometry([...p].reverse().map(([r, z]) => V(r, z)), n).rotateX(Math.PI / 2);
const extrude = (sh, d, f = .008, seg = 10) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: f > 0, bevelSize: f, bevelThickness: f, bevelSegments: 2, curveSegments: seg });
function ringShape(r1, r2) { const s = new THREE.Shape(); s.absarc(0, 0, r2, 0, TAU, false); const h = new THREE.Path(); h.absarc(0, 0, r1, 0, TAU, true); s.holes.push(h); return s; }

// ---------- gear ----------
const MOD = .038;
function gear(z, spokes, d = .075, M = MOD) {
  const r = z * M / 2, h = M * .95, s = new THREE.Shape(), q = TAU / z;
  for (let i = 0; i < z; i++) {
    const a = i * q, P = [[-.27, r - h * 1.1], [-.2, r + h * .15], [-.1, r + h], [.1, r + h], [.2, r + h * .15], [.27, r - h * 1.1]];
    P.forEach(([u, R], k) => { const b = a + u * q, x = Math.cos(b) * R, y = Math.sin(b) * R; i || k ? s.lineTo(x, y) : s.moveTo(x, y); });
  }
  const inner = r * .79, hub = Math.max(.05, r * .22), w = r * .05 + .006;
  for (let i = 0; i < spokes; i++) {       // holes between the spokes
    const a0 = i / spokes * TAU, a1 = (i + 1) / spokes * TAU, p = new THREE.Path(), e1 = w / inner, e0 = w / hub;
    p.absarc(0, 0, inner, a0 + e1, a1 - e1, false); p.absarc(0, 0, hub, a1 - e0, a0 + e0, true); p.closePath(); s.holes.push(p);
  }
  const g = [extrude(s, d, .005, 8)];
  g.push(joy(lathe([[r * .80, d], [r * .825, d + .026], [r * .87, d + .026], [r * .895, d]], 72)));
  g.push(joy(lathe([[hub * .8, d], [hub * .86, d + .03], [hub * 1.02, d + .03], [hub * 1.1, d]], 48)));
  for (let i = 0; i < spokes; i++) { const c = i / spokes * TAU; g.push(joy(new THREE.SphereGeometry(w * 1.5, 12, 8), Math.cos(c) * r * .52, Math.sin(c) * r * .52, d)); }
  g.push(joy(new THREE.CylinderGeometry(hub * .5, hub * .62, d + .06, 24).rotateX(Math.PI / 2), 0, 0, d / 2 + .02));
  return { g: merge(g), r, z, hub };
}

// ---------- hand: ornate, with an eye ----------
function hand(L, k) {
  const w = .034 * k, kz = L * .52, kr = .098 * k, tr = (P, b) => { P.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); b.closePath(); };
  // a spear pointed at both ends: lower leaf, the eye, upper leaf
  const leaf = (y0, y1, e) => { const P = [], n = 22; for (let i = 0; i <= n; i++) { const u = i / n; P.push([Math.sin(u * Math.PI) ** .8 * e * (1.25 - .5 * u), y0 + (y1 - y0) * u]); } return [...P, ...[...P].reverse().slice(1, -1).map(([x, y]) => [-x, y])]; };
  const g = [], qo = (y0, y1, e, hole) => { const a = new THREE.Shape(); tr(leaf(y0, y1, e), a); if (hole) { const h = new THREE.Path(), m = (y1 - y0) * .16; tr(leaf(y0 + m, y1 - m * 1.6, e * .52).reverse(), h); a.holes.push(h); } g.push(extrude(a, .022, .009, 8)); };
  qo(-.36, .06, w * 1.25, true); qo(.0, kz - kr * .8, w * 1.5, true); qo(kz + kr * .8, L, w * 1.7, true);
  g.push(joy(new THREE.TorusGeometry(kr, .0155 * k, 12, 48), 0, kz, .012), joy(new THREE.TorusGeometry(kr * .52, .0085 * k, 8, 32), 0, kz, .012));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.push(joy(new THREE.SphereGeometry(.0105 * k, 10, 8), Math.cos(a) * kr * .76, kz + Math.sin(a) * kr * .76, .012)); }
  for (const x of [-1, 1]) for (const [y, r] of [[kz - kr * 1.75, .042], [kz + kr * 1.75, .036]]) g.push(joy(new THREE.TorusGeometry(r * k, .0082 * k, 8, 26, 4.5).rotateZ(x > 0 ? 1.2 : 3.6), x * (w * .7 + r * k), y, .012));
  for (const y of [kz - kr * 1.18, kz + kr * 1.18]) g.push(joy(new THREE.SphereGeometry(.021 * k, 14, 10), 0, y, .012));
  g.push(joy(new THREE.CylinderGeometry(.085, .10, .045, 36).rotateX(Math.PI / 2), 0, 0, .012));
  return merge(g);
}

export async function clock({ Q }) {
  const G = new THREE.Group(), r = mulberry32(12);
  const older = (tint, q, name, ex = '') => pattern(gold(tint, q), name, `
    float a=fb3(vP*6.), b=n3(vP*38.), edge=pow(abs(vNo.z),3.); float k=clamp(smoothstep(.3,.68,a)*.75+edge*.35,0.,1.);
    diffuseColor.rgb*=mix(vec3(.30,.22,.15),vec3(1.12,1.08,1.),k); slR=1.75-.95*k; slH=b*.0012;${ex}`);
  const gilt = older(0xc2934e, .24, 'mv-older'), giltAged = gold(0xf0cb84, .2), numeralMat = gold(0xffe2a6, .24);
  const brass = older(0xe2b263, .2, 'mv-brass'), copper = older(0xa8693c, .27, 'mv-copper'), ruby = new THREE.MeshPhysicalMaterial({ color: 0xa00d24, roughness: .12, clearcoat: 1, emissive: 0x500510 });
  numeralMat.emissive = new THREE.Color(0xffc676); numeralMat.emissiveIntensity = .34;
  const add = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; G.add(o); return o; };

  // lapis: stone with specks of gold and engraved stars
  const lapis = pattern(new THREE.MeshPhysicalMaterial({ color: 0x0b1f66, roughness: .32, clearcoat: .9, clearcoatRoughness: .14 }), 'mv-lapis', `
    float a=fb3(vP*3.1), b=fb3(vP*8.+4.); diffuseColor.rgb=mix(vec3(.0015,.007,.034),vec3(.004,.034,.15),smoothstep(.25,.7,a));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.12,.36),smoothstep(.62,.8,b)*.4);
    float z=smoothstep(.79,.86,n3(vP*62.))*smoothstep(.42,.62,n3(vP*7.+3.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.22),z); slR=1.-.3*z; slH=z*.003;`);

  // outer rim: a stepped profile
  add(lathe([[1.74, .02], [1.74, .15], [1.765, .18], [1.80, .18], [1.815, .14], [1.86, .14], [1.875, .20], [1.92, .245], [1.98, .25], [2.035, .21], [2.05, .15], [2.09, .13], [2.12, .08], [2.12, -.10], [2.06, -.2], [1.80, -.22], [1.74, -.12], [1.74, .02]], 200), older(0xc99a52, .22, 'mv-dust', `
    float R=length(vP.xy), A=atan(vP.y,vP.x); float bz=smoothstep(1.885,1.91,R)*smoothstep(2.045,2.02,R);
    float w=R-1.965-.038*sin(A*30.); float v=smoothstep(.014,.004,abs(w)); v=max(v,smoothstep(.017,.006,length(vec2((fract(A*30./6.28318+.25)-.5)*.41, abs(R-1.965)-.0))-.012));
    diffuseColor.rgb*=mix(1.,.34+.95*v,bz); slH+=v*bz*.012;`));
  const inst = (g, m, n, f, shadow = false) => { const o = new THREE.InstancedMesh(g, m, n), d = new THREE.Object3D(); for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(1); f(d, i); d.updateMatrix(); o.setMatrixAt(i, d.matrix); } o.castShadow = shadow; o.receiveShadow = true; G.add(o); return o; };
  const circle = (n, R, z, qo) => (d, i) => { const a = i / n * TAU; d.position.set(Math.sin(a) * R, Math.cos(a) * R, z); d.rotation.z = -a; qo?.(d, i, a); };
  inst(new THREE.SphereGeometry(.022, 10, 8), giltAged, 132, circle(132, 1.838, .152));
  // outer leaves
  const b = new THREE.Shape(); b.moveTo(-.12, 0); b.bezierCurveTo(-.17, .09, -.06, .12, -.045, .20); b.bezierCurveTo(-.03, .13, -.01, .22, 0, .30); b.bezierCurveTo(.01, .22, .03, .13, .045, .20); b.bezierCurveTo(.06, .12, .17, .09, .12, 0);
  void b; inst(new THREE.SphereGeometry(.058, 14, 10), gilt, 90, circle(90, 2.115, .0, (d) => d.scale.set(1.12, .9, 1.5)), true);
  // scrolls on the rim
  const scroll = merge([joy(new THREE.TorusGeometry(.036, .0085, 7, 22, 4.6), -.045, 0, 0, 1.2), joy(new THREE.TorusGeometry(.036, .0085, 7, 22, 4.6), .045, 0, 0, -3.1), joy(new THREE.SphereGeometry(.017, 10, 8), 0, .01, 0)]);
  inst(scroll, giltAged, 60, circle(60, 1.965, .252, (d, i) => { if (i % 2) d.rotation.z += Math.PI; }));
  // crowns with rubies on four sides
  const crown = merge([joy(new THREE.TorusGeometry(.085, .02, 10, 32), 0, .02, .04), joy(new THREE.TorusGeometry(.06, .016, 8, 26, 4.4), -.13, .0, .03, .9), joy(new THREE.TorusGeometry(.06, .016, 8, 26, 4.4), .13, .0, .03, -2.2), joy(new THREE.ConeGeometry(.045, .2, 10), 0, .19, .02)]);
  inst(crown, giltAged, 4, circle(4, 2.09, .2, (d) => d.scale.setScalar(1.15)), true); inst(new THREE.SphereGeometry(.07, 20, 14), ruby, 4, circle(4, 2.11, .25, (d) => d.scale.z = .6));

  // minute track
  add(lathe([[1.655, .02], [1.655, .075], [1.745, .075]], 160), lapis);
  add(lathe([[1.64, .03], [1.64, .10], [1.655, .118], [1.67, .10], [1.67, .03]], 160), gilt);
  inst(new THREE.BoxGeometry(.012, .055, .03), giltAged, 60, circle(60, 1.705, .088));
  const diamond = new THREE.Shape([V(0, .065), V(.032, 0), V(0, -.065), V(-.032, 0)]);
  inst(extrude(diamond, .02, .008), giltAged, 12, circle(12, 1.705, .09, (d) => d.scale.setScalar(.72)));

  // ring of numerals
  add(lathe([[1.24, .0], [1.24, .055], [1.655, .055]], 160), lapis);
  add(lathe([[1.19, -.85], [1.19, .11], [1.205, .15], [1.235, .15], [1.255, .11], [1.255, .03]], 160), gilt);
  const name = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 12; i++) {
    const m = await text3d(name[i], { size: i ? .315 : .40, depth: .04, bevel: .009, width: i ? .47 : .66, mat: numeralMat, smooth: 4 }), a = i / 12 * TAU;
    m.position.set(Math.sin(a) * 1.447, Math.cos(a) * 1.447, .056); m.rotation.z = -a; m.castShadow = false; G.add(m);
  }
  // ornament between the numerals
  const flower = merge([extrude(new THREE.Shape([V(0, .11), V(.018, .02), V(.05, 0), V(.018, -.02), V(0, -.11), V(-.018, -.02), V(-.05, 0), V(-.018, .02)]), .012, .005), joy(new THREE.TorusGeometry(.026, .006, 6, 20), 0, .15, .01), joy(new THREE.TorusGeometry(.026, .006, 6, 20), 0, -.15, .01)]);
  inst(flower, giltAged, 12, (d, i) => { const a = (i + .5) / 12 * TAU; d.position.set(Math.sin(a) * 1.447, Math.cos(a) * 1.447, .058); d.rotation.z = -a; });

  // back plate: an engraved star map
  const back = pattern(new THREE.MeshPhysicalMaterial({ color: 0x04113c, roughness: .55, metalness: 0, clearcoat: .5 }), 'mv-back', `
    float R=length(vP.xy), A=atan(vP.y,vP.x); float c=0.; for(int i=1;i<6;i++){ c=max(c,smoothstep(.006,.002,abs(R-float(i)*.19))); }
    c=max(c,smoothstep(.008,.003,abs(fract(A*3.8197+.5)-.5)/3.8197*R)*step(.19,R)); c=max(c,smoothstep(.006,.002,abs(length(vP.xy-vec2(.18,.1))-.62)));
    vec2 q=vP.xy*17.; vec2 f=fract(q)-.5; vec2 o=vec2(h12(floor(q)),h12(floor(q)+7.))*.6-.3; float s=smoothstep(.09,.03,length(f-o))*step(.55,h12(floor(q)+3.));
    diffuseColor.rgb=mix(diffuseColor.rgb*(.5+fb3(vP*4.)),vec3(.20,.21,.22),clamp(c*.5+s,0.,1.)); slR=1.-.3*c;`);
  add(new THREE.CircleGeometry(1.2, 96), back, 0, 0, -.84, false);
  const glow = new THREE.PointLight(0xffd29a, 1, 5, 1.6); glow.position.set(0, .05, .42); G.add(glow);
  const backGlow = new THREE.PointLight(0xffcf94, 1, 3, 1.5); backGlow.position.set(.35, .45, -.45); G.add(backGlow);

  // ---------- movement ----------
  const T = [], teeth = (z, k, m, x, y, zz, th, d, seat) => { const g = gear(z, k, d); const o = add(g.g, m, x, y, zz); const c = new THREE.Mesh(new THREE.SphereGeometry(g.hub * .3, 16, 12), ruby); c.position.z = .13; o.add(c); if (seat) seat.add(o); T.push({ o, z, ...th }); return T[T.length - 1]; };
  // four depths: huge at the back, small and bright in front
  const O = teeth(54, 8, copper, .10, .02, -.72, { f0: .1, y: 1 }, .09);
  const A = teeth(34, 6, brass, -.47, .24, -.42, { f0: 0, y: 1 }, .1);
  // the next gear: the teeth mesh exactly
  const meshWith = (P, z, k, m, scroll, zz) => { const R = (P.z + z) * MOD / 2 + .002, a = scroll * Math.PI / 180; const t = teeth(z, k, m, P.o.position.x + Math.cos(a) * R, P.o.position.y + Math.sin(a) * R, zz ?? P.o.position.z, { parent: P, a }); return t; };
  const B = meshWith(A, 27, 5, giltAged, -6); meshWith(B, 20, 5, brass, -96); meshWith(A, 21, 5, gilt, -106);
  const A2 = teeth(19, 5, giltAged, -.47, .24, -.18, { f0: .06, y: 1 }); const B2 = meshWith(A2, 15, 4, brass, 40); meshWith(B2, 21, 5, giltAged, -48); meshWith(A2, 14, 4, copper, -128);
  // large gears that turn around the form (they come out from behind the rim when it opens)
  const side = new THREE.Group(); G.add(side);
  const Y1 = teeth(40, 7, brass, -1.86, -.34, .62, { f0: 0, y: -1 }, .1, side), Y2 = teeth(44, 8, gilt, 1.92, -.98, .5, { f0: .02, y: 1 }, .1, side), Y3 = teeth(30, 6, giltAged, 1.78, .52, .72, { f0: .3, y: -1 }, .09, side), Y4 = teeth(24, 5, copper, -1.74, 1.02, .45, { f0: .1, y: 1 }, .09, side), Y5 = teeth(26, 6, giltAged, -1.42, -1.62, .8, { f0: .1, y: 1 }, .09, side);
  const YT = [Y1, Y2, Y3, Y4, Y5]; for (const y of YT) y.seat = y.o.position.clone(); void O;
  const run = (n) => { for (const g of T) { g.th = g.parent ? g.a + Math.PI - Math.PI / g.z + (g.a - g.parent.th) * g.parent.z / g.z : g.f0 + n * TAU * g.y; g.o.rotation.z = g.th; } };

  // arc of moon phases (below XII)
  const arc = new THREE.Shape(); arc.absarc(0, 0, 1.17, 2.42, .72, true); arc.absarc(0, 0, .85, .72, 2.42, false); add(extrude(arc, .03, .01, 40), lapis, 0, 0, .15);
  const yq = new THREE.Shape(); yq.absarc(0, 0, 1.19, 2.44, .70, true); yq.absarc(0, 0, .83, .70, 2.44, false); const yh = new THREE.Path(); yh.absarc(0, 0, 1.155, 2.41, .73, true); yh.absarc(0, 0, .865, .73, 2.41, false); yq.holes.push(yh); add(extrude(yq, .045, .006, 40), gilt, 0, 0, .15);
  const pale = pattern(new THREE.MeshStandardMaterial({ color: 0xf3e2bd, roughness: .5, emissive: 0xffdf9e, emissiveIntensity: .55 }), 'mv-moon', 'float a=fb3(vP*26.); diffuseColor.rgb*=.6+.7*a; slH=a*.01;');
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x141b33, roughness: .4, clearcoat: .6 });
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 - (i - 2) * .31, x = Math.cos(a) * 1.01, y = Math.sin(a) * 1.01, R = i === 2 ? .125 : .1; add(new THREE.CylinderGeometry(R, R, .03, 40).rotateX(Math.PI / 2), i === 2 ? pale : dark, x, y, .2, false);
    if (i !== 2) { const s = new THREE.Shape(), y1 = i < 2 ? 1 : -1, e = [0, .25, 0, .25, 0][i] ? -.02 : .045; s.absarc(0, 0, R * .97, -Math.PI / 2, Math.PI / 2, false); s.absellipse(0, 0, Math.abs(e), R * .97, Math.PI / 2, -Math.PI / 2, e > 0, 0); const g = extrude(s, .008, 0, 24); if (y1 > 0) g.rotateZ(Math.PI); add(g, pale, x, y, .216, false); }
    const h = add(new THREE.TorusGeometry(R + .006, .008, 8, 40), giltAged, x, y, .214, false); h.receiveShadow = false;
  }

  // celestial globe
  const gl = new THREE.Group(); gl.scale.setScalar(1.75); gl.position.set(.02, -.70, .42); G.add(gl); const halo = [];
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.30 - i * .022, i === 1 ? .015 : .0095, 10, 72), i % 2 ? giltAged : gilt); t.castShadow = true; const p = new THREE.Group(); p.rotation.set([0, 1.25, 1.2, .5, 1.57][i], [0, .35, -.6, 1.1, .1][i], 0); p.add(t); gl.add(p); halo.push(t); }
  const ground = new THREE.Mesh(new THREE.SphereGeometry(.115, 40, 28), pattern(new THREE.MeshPhysicalMaterial({ color: 0x1b4fc0, roughness: .25, clearcoat: 1, emissive: 0x0a2a80, emissiveIntensity: .5 }), 'mv-ground', 'float a=fb3(vP*15.+3.); diffuseColor.rgb=mix(diffuseColor.rgb*.5,vec3(.95,.62,.2),smoothstep(.5,.54,a)); slH=smoothstep(.5,.54,a)*.006;')); gl.add(ground);
  const crescent = new THREE.Mesh(new THREE.CylinderGeometry(.268, .268, .055, 64, 1, true), gilt); crescent.material.side = THREE.DoubleSide; crescent.rotation.set(.35, 0, .42); crescent.castShadow = true; gl.add(crescent);
  const pale2 = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .7, 10), gilt); pale2.rotation.z = .4; gl.add(pale2);

  // ---------- hands ----------
  const handMat = gold(0xffe0a0, .17); handMat.emissive = new THREE.Color(0xffb860); handMat.emissiveIntensity = .08;
  const mk = (L, k) => { const p = new THREE.Group(), m = new THREE.Mesh(hand(L, k), handMat); m.castShadow = true; p.add(m); p.L = L; return p; };
  const minute = mk(1.62, 1.1), hour = mk(1.12, 1.3), sec = new THREE.Group();
  { const m = new THREE.Mesh(merge([joy(new THREE.CylinderGeometry(.003, .011, 1.72, 8), 0, .86, 0), joy(new THREE.CylinderGeometry(.013, .009, .42, 8), 0, -.2, 0), joy(new THREE.TorusGeometry(.06, .013, 8, 30), 0, -.46, 0), joy(new THREE.CylinderGeometry(.045, .045, .03, 24).rotateX(Math.PI / 2), 0, 0, 0)]), gold(0xff5a3a, .16)); m.material.emissive = new THREE.Color(0xff3010); m.material.emissiveIntensity = .55; m.castShadow = true; sec.add(m); sec.position.z = .455; G.add(sec); }
  const hub = add(merge([new THREE.CylinderGeometry(.075, .095, .07, 40).rotateX(Math.PI / 2), joy(new THREE.SphereGeometry(.055, 24, 16), 0, 0, .04)]), giltAged, 0, 0, .43);

  function update({ t, s, d, heat, u = 0, tick = 0 }) {
    run(d * 1.4 + tick * .006 + .0009 * s.wave(9)); halo.forEach((h, i) => { h.rotation.z = d * TAU * (i % 2 ? 2 : -1); }); ground.rotation.y = d * TAU * 3; gl.rotation.y = d * TAU;
    glow.intensity = .9 + heat * 1.1; backGlow.intensity = 1.3 + heat * 1.6; handMat.emissiveIntensity = .10 + heat * .22; void t;
    side.visible = u > .002; YT.forEach((y, i) => { const k = Math.min(1, Math.max(0, u * 1.5 - i * .1)), e = k * k * (3 - 2 * k); y.o.position.set(y.seat.x * (.62 + .38 * e), y.seat.y * (.7 + .3 * e), -.45 + (y.seat.z + .45) * e); y.o.scale.setScalar(.5 + .5 * e); });
  }
  return { G, minute, hour, sec, hub, update, glow, handMat, gilt, giltAged, r };
}
