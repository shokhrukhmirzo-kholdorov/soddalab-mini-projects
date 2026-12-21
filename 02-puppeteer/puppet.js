// Wooden Santa puppet: paint, knitting, joints, strings and the control cross
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mulberry32, lerp, pattern, wood, Cord } from './utils.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const SCALE = 1.25;            // overall scale
const PIVOT = 0.95;                    // bending point (waist)
const SHOULDER = [V3(-.57, 1.76, .02), V3(.57, 1.76, .02)], HIP = [V3(-.27, .92, 0), V3(.27, .92, 0)];
const ARM = [.6, .56], LEG = [.44, .42];

const paint = (name, code = '') => pattern(new THREE.MeshPhysicalMaterial({ color: 0xe6dac2, roughness: .5, clearcoat: .35, clearcoatRoughness: .35 }), name, `
  float e=fb3(vP*2.6), m=n3(vP*30.);
  float y=crack(vP*vec3(4.2,3.,4.2)+fb3(vP*5.)*.9), ch=smoothstep(.006,.032,y)+smoothstep(.36,.5,e)*.95; ch=min(ch,1.);
  float k=fb3(vP*4.6+9.), tip=smoothstep(.735,.752,k);
  vec3 c=diffuseColor.rgb*(.84+.28*e)*mix(vec3(.93,.86,.72),vec3(1.),m*.5+.5); ${code}
  c=mix(vec3(.2,.1,.045),c,.3+.7*ch);
  vec2 w=grain(vP*1.2); vec3 yo=mix(vec3(.16,.07,.03),vec3(.42,.22,.1),w.x*.5+w.y*.5);
  diffuseColor.rgb=mix(c,yo,tip); slH=ch*.006-tip*.012+m*.0012; slR=mix(1.35,.95,ch)+tip*.6;`);

const WEAVE = `float ny=vQ.y*uQ.y; float layer=floor(ny); vec2 g=vec2(vQ.x*uQ.x,ny); vec2 f=fract(g); float side=abs(f.x-.5)*2.;
  float v=fract(g.y-side*.55); float cord=sin(v*3.14159)*(1.-.75*pow(side,6.))*(1.-smoothstep(.12,0.,side)*.6);
  float wave=n3(vec3(g*vec2(9.,14.),1.)); slH=cord*uQ.z+wave*.0016; slR=1.; diffuseColor.rgb*=(.38+.72*cord)*(.8+.36*wave);`;
function knit(tint, nx, ny, height, code = '', extra = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: .95, sheen: .7, sheenRoughness: .6, sheenColor: new THREE.Color(tint).lerp(new THREE.Color(1, 1, 1), .35) });
  return pattern(m, 'knit' + code.length, code + WEAVE, { uniforms: { uQ: { value: V3(nx, ny, height) }, ...extra }, head: 'uniform vec3 uQ;' + (code ? 'uniform sampler2D tG;' : '') });
}
// hat motif: 16-column pattern
const MOTIF = ['1...1...1...1...', '.1.1.1.1.1.1.1.1', '..1...1...1...1.', '................', '.......1........', '....1..1..1.....', '.....1.1.1......', '...1..111..1....', '....1111111.....', '..11111.11111...', '....1111111.....', '...1..111..1....', '.....1.1.1......', '....1..1..1.....', '.......1........', '................', '..1...1...1...1.', '.1.1.1.1.1.1.1.1', '1...1...1...1...'];

export function buildPuppet(scene, { goldMat, cord }, layerOf = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.scale.setScalar(SCALE); scene.add(root); root.add(body);
  const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const woodMat = wood(0x8a5a30, 'y', { density: 3.2, dark: .42, r: .5, lacquer: .3 }), branch = wood(0x6a4022, 'y', { density: 4, dark: .35, r: .62, lacquer: .1 });
  const black = new THREE.MeshPhysicalMaterial({ color: 0x060504, roughness: .12, clearcoat: 1, clearcoatRoughness: .04 });
  const line = new THREE.MeshStandardMaterial({ color: 0x1a0d07, roughness: .5 });

  // ---- body ----
  mesh(new THREE.SphereGeometry(.68, 96, 72), paint('paintBody', `{ float ch0=smoothstep(.012,.0,abs(vP.y+.02)-.004); c*=1.-.55*ch0; }`), body, 0, 1.42 - PIVOT, 0).scale.set(1, .97, .94);
  for (const [y, z] of [[1.72, .58], [1.46, .655], [1.2, .615]]) { const b = mesh(new THREE.SphereGeometry(.055, 24, 18), black, body, 0, y - PIVOT, z); b.scale.z = .55; }

  // ---- head ----
  const head = new THREE.Group(); head.position.y = 2.02 - PIVOT; body.add(head);
  const by = .42;       // head centre (from the neck)
  mesh(new THREE.SphereGeometry(.5, 96, 72), paint('paintHead', `{ vec2 q=vec2(abs(vP.x)-.285,vP.y+.105); float yz=exp(-dot(q,q)*95.)*step(0.,vP.z); c=mix(c,vec3(.82,.2,.13),yz*.72); }`), head, 0, by, 0).scale.set(1.03, .97, 1);
  const face = (a, b, r = .5) => V3(Math.sin(a) * Math.cos(b) * r * 1.03, by + Math.sin(b) * r * .97, Math.cos(a) * Math.cos(b) * r);
  const eyes = [], lids = [], brows = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.copy(face(s * .37, .2, .487)); g.rotation.y = s * .37; head.add(g);
    const k = mesh(new THREE.SphereGeometry(.074, 32, 24), black, g); k.scale.set(.86, 1.16, .5);
    const y1 = mesh(new THREE.SphereGeometry(.0175, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff4e0 }), g, .022, .034, .034); y1.castShadow = false;
    const y2 = mesh(new THREE.SphereGeometry(.008, 10, 8), y1.material, g, -.02, -.03, .034); y2.castShadow = false;
    eyes.push(g);
    const c = mesh(new THREE.TorusGeometry(.078, .014, 8, 24, Math.PI), line, head); c.position.copy(face(s * .37, .16, .5)); c.rotation.set(-.15, s * .37, 0); lids.push(c);
    const q = mesh(new THREE.CapsuleGeometry(.0155, .13, 6, 10), line, head); q.position.copy(face(s * .37, .47, .502)); brows.push(q); q.userData.s = s;
  }
  // carrot nose
  const bg = new THREE.ConeGeometry(.075, .46, 28, 30); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + .07 * Math.sin(y * 70) * Math.sin(y * 23 + 1); p.setX(i, p.getX(i) * k + .02 * Math.sin((y + .2) * 6)); p.setZ(i, p.getZ(i) * k); } bg.computeVertexNormals(); }
  bg.translate(0, .23, 0); bg.rotateX(Math.PI / 2);
  const carrot = pattern(new THREE.MeshStandardMaterial({ color: 0xe8761a, roughness: .55 }), 'carrot', `float l=smoothstep(.6,.75,n3(vec3(atan(vP.y,vP.x)*1.5,vP.z*42.,2.))); diffuseColor.rgb*=(.75+.5*fb3(vP*14.))*(1.-.5*l); slH=-l*.004;`);
  mesh(bg, carrot, head, 0, by + .015, .47).rotation.set(.13, -.2, 0);
  // smile: points recomputed for mouth opening and width
  const mouth = new Cord(line, .0165, 26, 8); mouth.receiveShadow = false; head.add(mouth);
  for (const s of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(.027, 14, 10), line, head); mouth['u' + s] = b; }

  // ---- hat ----
  const hat = new THREE.Group(); hat.position.set(0, by + .19, -.02); hat.rotation.set(-.13, 0, .1); head.add(hat);
  const W = 16, H = MOTIF.length, d = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.fill(MOTIF[y][x] === '1' ? 255 : 0, (y * W + x) * 4, (y * W + x) * 4 + 4);
  const tG = new THREE.DataTexture(d, W, H); tG.wrapS = THREE.RepeatWrapping; tG.needsUpdate = true;
  const pr = []; for (let i = 0; i <= 30; i++) { const s = i / 30; pr.push(new THREE.Vector2(.488 * Math.cos(s * 1.5) ** .62 * (1 - .06 * s), .06 + .55 * Math.sin(s * 1.5708))); } pr.push(new THREE.Vector2(.001, .612));
  mesh(new THREE.LatheGeometry(pr, 96), knit(0x13807c, 80, 30, .0085, `{ vec2 c0=vec2(floor(vQ.x*uQ.x),floor(vQ.y*uQ.y)-2.); float g0=c0.y>=0.&&c0.y<19.?texture2D(tG,(c0+.5)/vec2(16.,19.)).r:0.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.8,.64),g0); }`, { tG: { value: tG } }), hat);
  const mg = new THREE.TorusGeometry(.475, .082, 20, 96); mg.rotateX(Math.PI / 2); mg.scale(1, 1.25, 1); { const u = mg.attributes.uv; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, a, b); } }
  mesh(mg, knit(0xd8c7a2, 60, 9, .011), hat, 0, .045, 0);
  { // pompom
    const g = new THREE.CylinderGeometry(.0035, .0075, 1, 4); g.translate(0, .5, 0);
    const n = 900, R = mulberry32(4), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xe6d6b4, roughness: 1 }), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); const v = V3(Math.cos(a) * r, y, Math.sin(a) * r).add(V3(R() - .5, R() - .5, R() - .5).multiplyScalar(.35)).normalize();
      o.quaternion.setFromUnitVectors(V3(0, 1, 0), v); o.scale.set(1.5, .13 + .045 * R(), 1.5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setScalar(.75 + .3 * R())); }
    m.position.set(0, .7, 0); m.castShadow = m.receiveShadow = true; hat.add(m); hat.pompom = m;
  }

  // ---- scarf ----
  const redKnit = knit(0xa8121a, 46, 7, .012);
  const sg = new THREE.TorusGeometry(.345, .105, 22, 96); sg.rotateX(Math.PI / 2); sg.scale(1.06, 1.1, 1); mesh(sg, redKnit, body, 0, 2.03 - PIVOT, .02).rotation.x = .1;
  const sg2 = new THREE.TorusGeometry(.37, .085, 20, 96); sg2.rotateX(Math.PI / 2); mesh(sg2, redKnit, body, 0, 1.92 - PIVOT, .03).rotation.set(.16, 0, -.07);
  mesh(new THREE.SphereGeometry(.125, 28, 20), knit(0xa8121a, 14, 8, .012), body, -.2, 1.93 - PIVOT, .4).scale.set(1, .95, .7);
  const tailMat = knit(0xa8121a, 9, 26, .012), tails = [];
  for (const [x, L, z] of [[-.27, .66, .47], [-.1, .5, .5]]) {
    const g = new THREE.BoxGeometry(.19, L, .045, 6, 16, 1); g.translate(0, -L / 2, 0); const m = mesh(g, tailMat, body, x, 1.9 - PIVOT, z);
    m.base = g.attributes.position.array.slice(); m.L = L; m.frustumCulled = false; tails.push(m);
    const f = []; for (let i = 0; i < 11; i++) { const h = mesh(new THREE.CylinderGeometry(.008, .011, .1, 5), tailMat, m); f.push(h); } m.f = f;
  }

  // ---- jointed arms and legs ----
  const part = (L, r0, r1, mat) => { const g = new THREE.CylinderGeometry(r1, r0, L, 20, 12); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + .07 * Math.sin(a * 3 + y * 9) + .05 * Math.sin(y * 31 + a); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); } g.translate(0, -L / 2, 0); const m = mesh(g, mat, root); return m; };
  const ball = (r, mat = woodMat) => mesh(new THREE.SphereGeometry(r, 24, 18), mat, root);
  const arms = [0, 1].map((i) => {
    const a = { u: part(ARM[0], .05, .043, branch), f: part(ARM[1], .043, .034, branch), y: ball(.07), t: ball(.056), k: new THREE.Group() }; root.add(a.k);
    const s = i ? 1 : -1, palm = mesh(new THREE.SphereGeometry(.088, 24, 18), woodMat, a.k, 0, -.05, 0); palm.scale.set(.95, 1.1, .6);
    a.bar = [];
    for (let j = 0; j < 4; j++) { const p = new THREE.Group(); p.position.set((j - 1.5) * .042, -.11, 0); a.k.add(p); mesh(new THREE.CapsuleGeometry(.0195, .068, 6, 10), woodMat, p, 0, -.045, 0); a.bar.push(p); }
    const b = new THREE.Group(); b.position.set(-s * .07, -.03, .02); b.rotation.z = -s * .75; a.k.add(b); mesh(new THREE.CapsuleGeometry(.022, .06, 6, 10), woodMat, b, 0, -.045, 0);
    const screw = mesh(new THREE.TorusGeometry(.024, .008, 8, 18), goldMat, a.k, 0, -.03, .068); screw.rotation.y = 1.2; return a;
  });
  const bootMat = pattern(new THREE.MeshPhysicalMaterial({ color: 0x5b2f16, roughness: .42, clearcoat: .4, clearcoatRoughness: .3 }), 'boot', `float a=fb3(vP*8.); diffuseColor.rgb*=.55+.8*a; float s=smoothstep(.006,.0,abs(vP.y-.045)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.34,.16),s*step(.4,fract((vP.x+vP.z)*22.))); slH=a*.01;`);
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1c0e07, roughness: .7 });
  const legs = [0, 1].map(() => {
    const a = { u: part(LEG[0], .105, .095, woodMat), f: part(LEG[1], .095, .085, woodMat), y: ball(.108), t: ball(.09), k: new THREE.Group() }; root.add(a.k);
    const g = new THREE.SphereGeometry(.17, 36, 24); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i); if (y < -.09) y = -.09; p.setXYZ(i, p.getX(i) * .92, y, p.getZ(i) * 1.45); } g.computeVertexNormals(); }
    mesh(g, bootMat, a.k, 0, -.1, .09);
    mesh(new THREE.CylinderGeometry(.125, .135, .2, 32), bootMat, a.k, 0, .02, -.02);
    const h = mesh(new THREE.TorusGeometry(.128, .032, 12, 36), soleMat, a.k, 0, .12, -.02); h.rotation.x = Math.PI / 2;
    const tg = new THREE.CylinderGeometry(.17, .165, .042, 40); tg.scale(.94, 1, 1.46); mesh(tg, soleMat, a.k, 0, -.199, .09);
    const screw = mesh(new THREE.TorusGeometry(.026, .009, 8, 18), goldMat, a.u, 0, -LEG[0] + .02, .1); screw.rotation.y = 1.57; return a;
  });

  // ---- control cross ----
  const cross = new THREE.Group(); scene.add(cross);
  const xm = wood(0x8c5526, 'x', { density: 2, dark: .4, r: .4, lacquer: .6 });
  for (const s of [-1, 1]) {
    const b = mesh(new RoundedBoxGeometry(2.5, .2, .11, 5, .045), xm, cross, 0, 0, s * .055); b.rotation.z = s * .52;
    for (const e of [-1, 1]) { const q = mesh(new RoundedBoxGeometry(.1, .225, .135, 4, .03), goldMat, b, e * 1.17, 0, 0); q.castShadow = true; const v = mesh(new THREE.SphereGeometry(.042, 18, 14), goldMat, b, e * .95, 0, s * .055 + .02); v.scale.z = .5; }
  }
  { const v = mesh(new THREE.CylinderGeometry(.12, .12, .07, 36), goldMat, cross, 0, 0, .13); v.rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(.12, .02, 10, 36), goldMat, cross, 0, 0, .165); mesh(new THREE.SphereGeometry(.05, 20, 14), goldMat, cross, 0, 0, .165); }
  // [place on the cross, where to]
  const cx = 1.0, cy = .575;
  const HOOKS = [V3(0, -.05, 0), V3(-cx, -cy, -.05), V3(cx, -cy, .05), V3(-.42, -.24, -.05), V3(.42, -.24, .05)];
  const strings = HOOKS.map(() => { const m = new Cord(cord, .0125, 26, 6); scene.add(m); return m; });

  // ---- every frame ----
  const _a = V3(), _b = V3(), _c = V3(), _d = V3(), _q = new THREE.Quaternion(), DOWN = V3(0, -1, 0), tips = HOOKS.map(() => V3());
  function aim(m, a, b) { m.position.copy(a); m.quaternion.setFromUnitVectors(DOWN, _c.subVectors(b, a).normalize()); }
  // two-bone joint from a to t, elbow towards the pole
  function twoBone(o, a, t, [l1, l2], pole) {
    _d.subVectors(t, a); let L = _d.length(); const mx = (l1 + l2) * .998; if (L > mx) { _d.multiplyScalar(mx / L); L = mx; } L = Math.max(L, Math.abs(l1 - l2) + .02);
    const t2 = o.tip ||= V3(); t2.copy(a).add(_d); _d.normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    _b.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
    const m = o.elbow ||= V3(); m.copy(a).addScaledVector(_d, x).addScaledVector(_b, h);
    aim(o.u, a, m); aim(o.f, m, t2); o.y.position.copy(a); o.t.position.copy(m); o.k.position.copy(t2);
  }
  const QT = [V3(-.5, -.75, -.55), V3(.5, -.75, -.55)], QO = [V3(-.25, 0, 1), V3(.25, 0, 1)];

  /* p: { x, y, z, ry, rx, rz, crouch, head: [x, y, z], eye (0..1), gaze: [x, y], smile, brow,
     hand: [V3, V3] (root space), palm: [[x, y, z], [..]], fist: [0..1, ..], foot: [V3, V3], toe: [angle, angle],
     tail: [x, z], cross: { x, y, z, rz, rx }, cut, shake } */
  function update(p) {
    root.position.set(p.x, p.y, p.z); root.rotation.y = p.ry;
    body.position.set(0, PIVOT - p.crouch, 0); body.rotation.set(p.rx, 0, p.rz);
    head.rotation.set(...p.head);
    for (let i = 0; i < 2; i++) {
      const o = Math.max(p.eye, .001); eyes[i].visible = p.eye > .22; eyes[i].scale.set(1, o, 1);
      lids[i].visible = p.eye <= .22;
      const k = eyes[i].userData.p ||= eyes[i].position.clone(); eyes[i].position.set(k.x + p.gaze[0] * .03, k.y + p.gaze[1] * .025, k.z);
      const q = brows[i], s = q.userData.s; q.userData.p ||= q.position.clone(); q.position.y = q.userData.p.y + p.brow * .05; q.rotation.set(0, s * .37, Math.PI / 2 - s * (.16 + .2 * p.brow));
    }
    const kg = .5 + .16 * p.smile, eg = .11 + .1 * p.smile;
    const mouthLine = (u, o) => { const a = (u * 2 - 1) * kg; o.copy(face(a, -.3 - eg * (1 - (u * 2 - 1) ** 2) + .03 * p.smile, .502)); };
    mouth.update(mouthLine); mouthLine(0, mouth['u-1'].position); mouthLine(1, mouth.u1.position);
    hat.pompom.rotation.set(p.tail[1] * .5, 0, -p.tail[0] * .6); hat.pompom.position.x = -p.tail[0] * .05;
    tails.forEach((m, j) => {
      const A = m.geometry.attributes.position, sx = p.tail[0] * (1 + j * .2), sz = p.tail[1] * (1 - j * .15);
      const bend = (x, y, z, o) => { const s = -y / m.L, a = s * s * sx * .7, b = -.13 * (1 - s) * s * 0 + s * s * sz * .55 + Math.sin(s * 2.2) * .1; o.set(x + a * m.L + (j ? .02 : -.05) * s, y * (1 - .12 * (sx * sx + sz * sz) * s), z + b * m.L);
        // rests on the body surface without entering the ball
        const X = o.x + m.position.x, Y = o.y + m.position.y - (1.42 - PIVOT), q = .73 * .73 - X * X - Y * Y * 1.06; if (q > 0) o.z = Math.max(o.z, Math.sqrt(q) * .95 - m.position.z + z); return o; };
      for (let i = 0; i < A.count; i++) { bend(m.base[i * 3], m.base[i * 3 + 1], m.base[i * 3 + 2], _a); A.setXYZ(i, _a.x, _a.y, _a.z); } A.needsUpdate = true; m.geometry.computeVertexNormals();
      m.f.forEach((h, i) => { const x = (i / 10 - .5) * .17; bend(x, -m.L, 0, _a); bend(x, -m.L - .1, 0, _b); h.position.lerpVectors(_a, _b, .5); h.quaternion.setFromUnitVectors(DOWN, _c.subVectors(_b, _a).normalize()); });
    });
    body.updateMatrix();
    for (let i = 0; i < 2; i++) {
      _a.copy(SHOULDER[i]); _a.y -= PIVOT; _a.applyMatrix4(body.matrix); const shoulderAt = _shoulder[i].copy(_a);
      twoBone(arms[i], shoulderAt, p.hand[i], ARM, QT[i]);
      const k = arms[i].k; k.quaternion.copy(arms[i].f.quaternion); _q.setFromEuler(_e.set(...p.palm[i])); k.quaternion.multiply(_q);
      for (const [j, b] of arms[i].bar.entries()) b.rotation.x = -p.fist[i] * 1.9 - .12, b.rotation.z = (j - 1.5) * .16 * (1 - p.fist[i]);
      _a.copy(HIP[i]); _a.y -= p.crouch; _a.x += Math.sin(p.rz) * .1; const hipAt = _hip[i].copy(_a);
      twoBone(legs[i], hipAt, p.foot[i], LEG, QO[i]);
      legs[i].k.rotation.set(p.toe[i], (i ? 1 : -1) * .28, 0);
    }
    // cross and strings
    const x = p.cross; cross.position.set(x.x, x.y, x.z); cross.rotation.set(x.rx, 0, x.rz); cross.updateMatrixWorld(); root.updateMatrixWorld(true);
    strings.forEach((m, i) => {
      _a.copy(HOOKS[i]).applyMatrix4(cross.matrixWorld);
      if (i === 0) _b.set(0, by + .66, -.06).applyMatrix4(head.matrixWorld);
      else if (i < 3) _b.set(0, -.03, .07).applyMatrix4(arms[i - 1].k.matrixWorld);
      else _b.set(0, -LEG[0] + .02, .12).applyMatrix4(legs[i - 3].u.matrixWorld);
      const A = tips[i].copy(_a), k = p.cut, L0 = [2.5, 3.4, 3.1, 2.9, 3.7][i];
      const tb = V3().copy(_b), hang = V3(A.x + .22 * Math.sin(p.shake + i * 1.7), A.y - L0, A.z + .1 * Math.cos(p.shake * 2 + i)); tb.lerp(hang, k);
      const slack = k, wobble = Math.sin(Math.min(k, 1) * Math.PI) * .5;
      m.update((s, o) => { o.lerpVectors(A, tb, s); const w = slack * s; o.x += w * (.07 * Math.sin(s * 9 + p.shake + i * 2) + wobble * .5 * Math.sin(s * 14 + i)); o.z += w * .06 * Math.cos(s * 7 + p.shake + i); if (!k) o.y -= Math.sin(s * Math.PI) * .0; });
    });
  }
  const _shoulder = [V3(), V3()], _hip = [V3(), V3()], _e = new THREE.Euler();
  return { update, root, body, head, arms, cross };
}
