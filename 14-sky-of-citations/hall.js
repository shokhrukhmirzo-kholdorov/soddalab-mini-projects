// A domed library hall: two floors of shelves, columns and arches, a balcony, lamps, plants hanging from the shelves
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, mulberry32 } from '../shared/utils.js';
import { armillary, lathe } from './desk.js';

const R = 20, CZ = -4, FLOOR = -2.9, BALCONY = 4.0, ROOF = 10.4, BAYS = 15, SWEEP = 250 * Math.PI / 180;
const D = new THREE.Object3D();

export function environment(stage, card) {   // lights for the reflections in metal, lacquer and leather
  stage.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0f1c17, side: THREE.BackSide })));
  card(11, 8, 0xcfe6d6, 4.2, 0, 14, -5); card(4, 4, 0xffb265, 13, -10, 4.5, -3); card(4, 4, 0xffb265, 13, 10, 4.5, -3);
  card(22, 3, 0xffa552, 1.0, 0, 3, -14);
  card(12, 7, 0xffe2b8, 2.6, 3, 7, 11); card(26, 26, 0x5e3c1c, .8, 0, -13, 0); card(2, 9, 0xfff0d8, 3, -13, 5, 7);
  for (let i = 0; i < 7; i++) card(.8, 1.4, 0xffa040, 9, -12 + i * 4, 1.4 + (i % 2) * 5, -12);
}

export function buildHall(Q, brass) {
  const G = new THREE.Group(), r = mulberry32(12), angle = (b) => (b / (BAYS - 1) - .5) * SWEEP;
  const green = pattern(new THREE.MeshStandardMaterial({ color: 0x1f4a3a, roughness: .5, envMapIntensity: .8 }), 'hallGreen', 'float a=fb3(vP*1.7), b=fb3(vP*vec3(9.,1.2,9.)); diffuseColor.rgb*=.55+.7*a*.8+.35*b; slR=.8+.5*b;');
  const darkWood = pattern(new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: .6 }), 'hallDark', 'diffuseColor.rgb*=.5+.9*fb3(vP*vec3(2.,9.,2.));');
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; G.add(o); let k = 0; o.place = (rad, a, y, dx = 0, s = [1, 1, 1], ry = 0) => { D.position.set(Math.sin(a) * rad + Math.cos(a) * dx, y, CZ - Math.cos(a) * rad + Math.sin(a) * dx); D.rotation.set(0, -a + ry, 0); D.scale.set(...s); D.updateMatrix(); o.setMatrixAt(k++, D.matrix); return k - 1; }; o.shut = () => { o.count = k; o.instanceMatrix.needsUpdate = true; }; return o; };
  const NU = BAYS + 1, step = SWEEP / (BAYS - 1), ua = (i) => angle(i) - step / 2;

  // columns: base, shaft, capital
  const columns = (h) => lathe([[.72, 0], [.72, .3], [.62, .36], [.66, .46], [.54, .6], [.47, .75], [.43, h * .6], [.41, h - 1.0], [.50, h - .95], [.44, h - .85], [.55, h - .5], [.72, h - .28], [.78, h - .2], [.78, h]], Q.low ? 14 : 22);
  const u1 = inst(columns(BALCONY - FLOOR), green, NU), u2 = inst(columns(ROOF - BALCONY - .5), green, NU), rings = inst(new THREE.TorusGeometry(.50, .05, 6, 24).rotateX(Math.PI / 2), brass, NU * 4);
  for (let i = 0; i < NU; i++) { u1.place(R - 1.0, ua(i), FLOOR); u2.place(R - 1.0, ua(i), BALCONY + .5); for (const y of [FLOOR + .55, BALCONY - .95, BALCONY + 1.05, ROOF - .95]) rings.place(R - 1.0, ua(i), y); }
  // arches
  const breadth = 2 * R * Math.tan(step / 2) - .9, sh = new THREE.Shape(); sh.moveTo(-breadth / 2 - .3, 0); sh.lineTo(-breadth / 2 - .3, 2.9);
  sh.lineTo(breadth / 2 + .3, 2.9); sh.lineTo(breadth / 2 + .3, 0); sh.lineTo(breadth / 2 - .12, 0); sh.absarc(0, 0, breadth / 2 - .12, 0, Math.PI, false);
  sh.lineTo(-breadth / 2 - .3, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 2, curveSegments: 20 }), arches = inst(rg, green, BAYS * 2), brassRings = inst(new THREE.TorusGeometry(breadth / 2 - .16, .055, 6, 32, Math.PI), brass, BAYS * 2);
  // shelves, boards, books
  const back = inst(new THREE.BoxGeometry(breadth + .8, 1, .3), darkWood, BAYS * 2), shelves = inst(new RoundedBoxGeometry(breadth, .12, .75, 1, .02), darkWood, BAYS * 14), kb = inst(new THREE.BoxGeometry(1, 1, .5), pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55 }), 'shelfBook', 'float z=step(.5,vNo.z)*smoothstep(.06,.03,abs(abs(vP.y)-.32)); diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.5*n3(vP*7.)),vec3(.7,.45,.16),z*.8);'), Q.low ? 2600 : 4600), c = new THREE.Color(), COLOR = [0x5a2015, 0x6e3418, 0x3c2214, 0x274a38, 0x7a5a30, 0x4a1b1b, 0x23384a, 0x8a6b3e];
  let nk = 0; const limit = kb.instanceMatrix.count;
  for (let b = 0; b < BAYS; b++) for (const [y0, y1] of [[FLOOR, BALCONY], [BALCONY + .5, ROOF]]) {
    const a = angle(b), my = y1 - 2.75; arches.place(R - .55, a, my, 0, [1, 1, 1]); brassRings.place(R - 1.06, a, my);
    back.place(R + .75, a, (y0 + y1) / 2, 0, [1, y1 - y0, 1]);
    for (let s = 0; s < 6; s++) {
      const y = y0 + .3 + s * 1.04; shelves.place(R + .3, a, y); if (s === 5) break;
      let x = -breadth / 2 + .1;
      while (x < breadth / 2 - .15 && nk < limit) { const w = .11 + r() * .13, h = .62 + r() * .27; if (r() < .07) { x += w * 1.6; continue; } const i = kb.place(R + .25 - r() * .08, a, y + .06 + h / 2, x + w / 2, [w * .94, h, 1]); kb.setColorAt(i, c.setHex(COLOR[Math.floor(r() * 8)]).multiplyScalar(.45 + r() * .5)); nk++; x += w * (Q.low ? 1.35 : 1); }
    }
  }
  // balcony and cornice: rings
  const ring = (p, m) => { const o = new THREE.Mesh(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 96), m); o.position.z = CZ; o.material.side = THREE.DoubleSide; G.add(o); };
  ring([[R + .4, BALCONY + .5], [R - 2.3, BALCONY + .5], [R - 2.4, BALCONY + .42], [R - 2.3, BALCONY + .28], [R - 2.12, BALCONY + .22], [R - 2.0, BALCONY + .02], [R - 1.8, BALCONY - .1], [R - 1.2, BALCONY - .3], [R, BALCONY - .3]], green);
  ring([[R - 2.34, BALCONY + .48], [R - 2.44, BALCONY + .45], [R - 2.44, BALCONY + .40], [R - 2.34, BALCONY + .37]], brass);
  ring([[R - 2.2, BALCONY + 1.42], [R - 2.3, BALCONY + 1.48], [R - 2.2, BALCONY + 1.54], [R - 2.1, BALCONY + 1.48], [R - 2.2, BALCONY + 1.42]], brass);
  ring([[R + .4, ROOF + 1.1], [R - 1.7, ROOF + 1.1], [R - 1.8, ROOF + .9], [R - 1.5, ROOF + .7], [R - 1.45, ROOF + .35], [R - 1.1, ROOF + .2], [R - .9, ROOF - .1], [R, ROOF - .1]], green);
  ring([[R - 1.72, ROOF + 1.12], [R - 1.86, ROOF + 1.05], [R - 1.72, ROOF + .98]], brass);
  const pan = inst(lathe([[.05, 0], [.075, .1], [.035, .25], [.075, .45], [.035, .7], [.05, .92]], 8), brass, 150);
  for (let i = 0; i < 150; i++) pan.place(R - 2.2, (i / 149 - .5) * SWEEP * 1.02, BALCONY + .5);
  // lamps
  const lampGlows = inst(new THREE.SphereGeometry(.2, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .62, .26).multiplyScalar(5.5) }), NU * 2), lampCups = inst(lathe([[0, -.42], [.06, -.36], [.05, -.26], [.2, -.2], [.23, -.14], [.05, -.13]], 14), brass, NU * 2), lampCaps = inst(lathe([[.23, .2], [.14, .32], [.04, .4], [0, .5]], 14), brass, NU * 2);
  for (let i = 0; i < NU; i++) for (const y of [.75, BALCONY + 3.1]) for (const o of [lampGlows, lampCups, lampCaps]) o.place(R - 1.72, ua(i), y, 0, [1, o === lampGlows ? 1.25 : 1, 1]);
  const wallLights = [];
  for (const [x, y, z, k] of [[-13, 3, -14, 60], [13, 3, -14, 60], [0, 8, -20, 70], [-15, 8, -6, 45], [15, 8, -6, 45]]) { const l = new THREE.PointLight(0xffa255, k * .34, 17, 1.35); l.position.set(x, y, z); G.add(l); wallLights.push([l, k * .34]); }
  // dome
  const dome = [], NG = 26;
  for (let i = 0; i <= NG; i++) { const a = i / NG * Math.PI / 2; dome.push([Math.max(.01, Math.cos(a) * (R - 1.2)), ROOF + 1.0 + Math.sin(a) * 10.5]); }
  const gm = new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 } }, side: THREE.DoubleSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uK; varying vec3 p; void main(){ float a=atan(p.z,p.x), h=(p.y-${(ROOF + 1).toFixed(2)})/10.5, el=asin(clamp(h,0.,1.));
      float scaleOf=abs(fract(a*3.8197)-.5)*2., fineRibs=abs(fract(a*15.2789)-.5)*2., en=abs(fract(el*7.2)-.5)*2., cw=cos(el)+.03;
      float rib=max(smoothstep(1.-.10/cw*.32,1.-.06/cw*.32,scaleOf),max(smoothstep(1.-.16/cw*.3,1.-.08/cw*.3,fineRibs)*.75,smoothstep(.90,.95,en)*.9));
      float sh=smoothstep(.07,.10,h); vec3 skySheets=mix(vec3(.10,.17,.14),vec3(.40,.54,.46),smoothstep(.0,.9,h))*uK;
      vec3 c=mix(skySheets*1.15,vec3(.010,.020,.016),rib); c=mix(vec3(.010,.026,.019)*(1.+.8*step(.9,fract(a*7.64))),c,sh); gl_FragColor=vec4(c,1.); }` });
  ring(dome, gm);
  // floor and the large sphere in the middle
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 3, 64), pattern(new THREE.MeshPhysicalMaterial({ color: 0x1b2a22, roughness: .25, clearcoat: .6 }), 'hallFloor', 'vec2 q=floor(vP.xy*.7); float s=mod(q.x+q.y,2.), a=fb3(vP*1.4); diffuseColor.rgb*=mix(.55,1.5,s)*(.6+.8*a);'));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, CZ); G.add(floor);
  const post = new THREE.Mesh(lathe([[0, 0], [2.6, 0], [2.6, .3], [2.2, .4], [2.2, .7], [1.7, .8], [1.55, 1.1], [1.5, 2.6], [1.7, 2.8], [1.9, 3.0], [1.9, 3.2], [1.0, 3.35], [.45, 3.6], [.28, 4.2], [.35, 4.4], [.2, 4.5]], 40), green);
  post.position.set(0, FLOOR, -14.5); G.add(post);
  const brassK = brass.clone(); brassK.onBeforeCompile = brass.onBeforeCompile; brassK.customProgramCacheKey = brass.customProgramCacheKey;
  brassK.emissive = new THREE.Color(0x4a2608); brassK.emissiveIntensity = .55;
  const large = armillary(2.5, brassK, 80); large.position.set(0, FLOOR + 6.9, -14.5); G.add(large);
  // reading desks and their lamps
  const st = inst(new RoundedBoxGeometry(4.2, .22, 1.7, 2, .06), darkWood, 6), legs = inst(new RoundedBoxGeometry(.24, 1.9, 1.4, 1, .05), darkWood, 12), lp = inst(lathe([[.0, 0], [.3, 0], [.28, .06], [.06, .12], [.05, 1.0], [0, 1.0]], 16), brass, 6), ls = inst(lathe([[.55, .82], [.45, 1.05], [.22, 1.22], [0, 1.25]], 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .74, .42).multiplyScalar(1.1), side: THREE.DoubleSide }), 6);
  [[-6.2, -10], [6.2, -10], [-10, -13.5], [10, -13.5], [-5.4, -17.5], [5.4, -17.5]].forEach(([x, z]) => { const a = Math.atan2(x, -(z - CZ)), q = Math.hypot(x, z - CZ); st.place(q, a, -.95, 0, [1, 1, 1], a); for (const s of [-1.6, 1.6]) { D.position.set(x + s, -1.95, z); D.rotation.set(0, 0, 0); D.scale.set(1, 1, 1); D.updateMatrix(); legs.setMatrixAt(legs._k = (legs._k ?? -1) + 1, D.matrix); } lp.place(q, a, -.84); ls.place(q, a, -.84); });
  // plants hanging from the balcony
  const bg = new THREE.PlaneGeometry(.30, .36, 2, 2);
  { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * .5); bg.computeVertexNormals(); }
  const leaves = inst(bg, pattern(new THREE.MeshStandardMaterial({ color: 0x4c6c30, roughness: .55, side: THREE.DoubleSide }), 'leaves', 'vec2 q=(vQ-.5)*2.; if(length(vec2(q.x,q.y*.8+.12*abs(q.x)))>.86) discard; diffuseColor.rgb*=.45+.9*n3(vP*9.+vQ.xyx*3.); totalEmissiveRadiance=diffuseColor.rgb*.10;'), Q.low ? 1100 : 2300);
  const NB = leaves.instanceMatrix.count, vines = [[-.62, 1], [-.52, .7], [-.36, .55], [.40, .6], [.53, .75], [.64, 1], [-.95, .9], [.95, .9], [-.18, .3], [.2, .35]];
  for (let i = 0; i < NB; i++) { const [a, l] = vines[i % vines.length], h = r() ** .8 * l * 5.2, sh = (r() - .5) * (.13 - .014 * h), y = (i % 3 ? ROOF + .9 : BALCONY + .6) - h * (i % 3 ? 1 : .55); const k = leaves.place(R - (i % 3 ? 1.95 : 2.55) - r() * .35, a + sh, y); D.rotation.set((r() - .5) * 1.4, -a + (r() - .5) * 2, r() * 6.28); D.scale.setScalar(.7 + r() * .8); D.updateMatrix(); leaves.setMatrixAt(k, D.matrix); }
  for (const o of G.children) if (o.isInstancedMesh && o.shut && o !== legs) o.shut(); legs.count = 12;

  // rays falling from the dome
  const rayM = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 v; varying float s; void main(){ v=uv; s=position.z; vec4 p=vec4(position.xy,0.,1.); gl_Position=projectionMatrix*modelViewMatrix*p; }',
    fragmentShader: 'varying vec2 v; uniform float uT,uK; void main(){ float x=abs(v.x-.5)*2., a=(1.-smoothstep(.0,1.,x))*smoothstep(0.,.35,v.y)*(1.-smoothstep(.75,1.,v.y)); a*=.72+.28*sin(v.x*17.+uT)*sin(v.x*41.-uT*2.); gl_FragColor=vec4(vec3(.62,.80,.66)*a*.085*uK,1.); }' });
  for (const [x, z, e, a] of [[-3.8, -12, 4.2, .34], [.2, -13, 5, .10], [3.6, -11, 3.4, -.16], [6.8, -13, 4, -.36], [-7.6, -13, 3, .46]]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(e, 19), rayM); n.position.set(x, 8.2, z); n.rotation.z = a; n.renderOrder = 2; G.add(n); }
  return { G, large, rayM, wallLights, gm };
}
