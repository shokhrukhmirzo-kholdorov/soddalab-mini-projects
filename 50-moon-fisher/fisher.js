// Felt snowman with a hat, scarf, mittens, boots and a lively face; the hands reach for the rod
import * as THREE from 'three';
import { feltMaterial, fuzz, Tube, uneven } from './felt.js';
import { ease, lerp } from './utils.js';

const V3 = THREE.Vector3, C = (h) => new THREE.Color(h), WHITE = 0xe9eefb, RED = 0xa3121e, BROWN = 0x6b3a1c;
const ball = (r, sx = 1, sy = 1, sz = 1, a = 44, b = 32) => new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz);

export function buildFisher({ Q }) {
  const G = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); G.add(body); body.add(head);
  const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const woolly = (g, m, parent, pos, n, o) => { const a = mesh(g, m, parent, ...pos), f = fuzz(g, Q.amount(n), o); a.add(f); return a; };
  const white = feltMaterial(WHITE, { name: 'white', sheenTint: 0xffffff, relief: 1.15, lit: .05 }), red = feltMaterial(RED, { name: 'plain', sheenTint: 0xff8a70 }), brown = feltMaterial(BROWN, { name: 'plain', sheenTint: 0xd59a68 });

  // ---------- body ----------
  woolly(uneven(ball(.56, 1.04, .98, .96), .014, 5), white, body, [0, .5, 0], 15000, { tint: C(WHITE), len: .055, seed: 11 });
  const buttonMat = feltMaterial(0x2b1a1c, { name: 'plain', sheenTint: 0x9a7060 });
  for (const [y, z] of [[.68, .5], [.46, .545]]) { const b = mesh(ball(.055, 1, 1, .55, 20, 14), buttonMat, body, 0, y, z); b.rotation.x = -.3 * (y > .5 ? 1 : 0); for (const k of [1, -1]) { const x = mesh(new THREE.CapsuleGeometry(.008, .045, 3, 6), feltMaterial(0xf4dfb6, { name: 'stitch' }), b, 0, 0, .03); x.rotation.z = k * .78; } }

  // ---------- legs ----------
  const legs = [-1, 1].map((k) => {
    const g = new THREE.Group(); g.position.set(k * .24, .2, .34); body.add(g);
    woolly(new THREE.CapsuleGeometry(.135, .2, 8, 22), white, g, [0, -.12, .1], 2200, { tint: C(WHITE), len: .05, seed: 20 + k }).rotation.x = -.5;
    const e = new THREE.Group(); e.position.set(0, -.3, .2); g.add(e);
    woolly(new THREE.CapsuleGeometry(.14, .12, 8, 24), brown, e, [0, .02, 0], 1700, { tint: C(BROWN), len: .04, seed: 24 + k });
    woolly(ball(.155, .95, .72, 1.4, 28, 20), brown, e, [0, -.1, .09], 2400, { tint: C(BROWN), len: .04, seed: 28 + k });
    const qr = woolly(new THREE.TorusGeometry(.14, .045, 12, 30), feltMaterial(0xb98a58, { name: 'plain', sheenTint: 0xffd9a8 }), e, [0, .12, 0], 1500, { tint: C(0xc4955f), len: .055, seed: 32 + k }); qr.rotation.x = Math.PI / 2;
    return { g, e };
  });

  // ---------- head ----------
  head.position.set(0, 1.27, .02);
  const HR = .455, cheeks = [new V3(-.27, -.075, .355), new V3(.27, -.075, .355)], pink = C(0xff8f94);
  const headMat = feltMaterial(WHITE, { name: 'head', sheenTint: 0xffffff, lit: .05, relief: 1.15, code: `float blush=smoothstep(.135,.03,min(distance(vP,vec3(-.27,-.075,.355)),distance(vP,vec3(.27,-.075,.355)))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.27,.29)*(.75+.4*j),blush*.8);` });
  woolly(uneven(ball(HR, 1.04, .95, .98, 56, 42), .009, 6, 1), headMat, head, [0, 0, 0], 17000, { len: .05, width: .0055, seed: 41, tint: (p, n, o) => {
    const k = Math.min(p.distanceTo(cheeks[0]), p.distanceTo(cheeks[1])); o.set(WHITE).lerp(pink, ease(.14, .04, k) * .85);
    if (p.z > .3) for (const x of [-.155, .155]) if (Math.hypot(p.x - x, p.y - .055) < .085) return false;
    return !(p.z > .3 && Math.abs(p.x) < .12 && p.y < -.08 && p.y > -.25); } });
  // carrot nose
  const noseGeo = new THREE.ConeGeometry(.075, .36, 26, 20), nosePos = noseGeo.attributes.position; for (let i = 0; i < nosePos.count; i++) { const y = nosePos.getY(i) + .18, k = 1 + .05 * Math.sin(y * 62) + .02 * Math.sin(y * 140 + 1); nosePos.setXYZ(i, nosePos.getX(i) * k, nosePos.getY(i), nosePos.getZ(i) * k + y * y * .5); } noseGeo.computeVertexNormals();
  const nose = woolly(noseGeo, feltMaterial(0xf07a18, { name: 'plain', sheenTint: 0xffc070, lit: .06 }), head, [.0, -.02, .6], 1600, { tint: C(0xff8a24), len: .03, seed: 45, width: .005 }); nose.rotation.x = Math.PI / 2;

  const black = new THREE.MeshPhongMaterial({ color: 0x07070b, shininess: 220, specular: 0x9aa4c0 }), shine = new THREE.MeshBasicMaterial({ color: C(0xffffff).multiplyScalar(2.2) }), thread = feltMaterial(0x2a1512, { name: 'stitch', relief: .5 });
  const eyes = [-1, 1].map((k) => {
    const g = new THREE.Group(); g.position.set(k * .155, .055, .408); g.rotation.set(-.08, k * .36, 0); head.add(g);
    const o = mesh(ball(.058, 1, 1.22, .62, 28, 22), black, g, 0, 0, .006), y = mesh(ball(.016, 1, 1, .6, 12, 10), shine, o, -.018, .03, .031), y2 = mesh(ball(.008, 1, 1, .6, 10, 8), shine, o, .018, -.025, .033); y.castShadow = y2.castShadow = false;
    const lid = mesh(new THREE.TorusGeometry(.066, .0135, 10, 26, Math.PI * .86), thread, g, 0, -.022, .016); lid.rotation.z = Math.PI * .07;
    const brow = mesh(new THREE.TorusGeometry(.085, .0095, 8, 18, Math.PI * .5), thread, g, 0, .04, .0); brow.rotation.z = Math.PI * .25;
    return { o, lid, brow };
  });
  // mouth: a smile line and an open laugh
  const smile = mesh(new THREE.TorusGeometry(.1, .012, 10, 28, Math.PI * .8), thread, head, 0, -.075, .435); smile.rotation.set(.2, 0, Math.PI * 1.1);
  const mouthShape = new THREE.Shape(); mouthShape.moveTo(-.105, 0); mouthShape.quadraticCurveTo(0, .018, .105, 0); mouthShape.quadraticCurveTo(.1, -.135, 0, -.14); mouthShape.quadraticCurveTo(-.1, -.135, -.105, 0);
  const mouth = new THREE.Group(); mouth.position.set(0, -.1, .43); mouth.rotation.x = .22; head.add(mouth);
  mesh(new THREE.ExtrudeGeometry(mouthShape, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 5, curveSegments: 18 }), feltMaterial(0x5a0f16, { name: 'plain', sheenTint: 0x7a2a30 }), mouth, 0, 0, -.012);
  const tongue = mesh(ball(.062, 1, .55, .35, 22, 16), feltMaterial(0xf0606a, { name: 'plain', sheenTint: 0xffb0b0 }), mouth, 0, -.1, .012);

  // ---------- hat ----------
  const hat = new THREE.Group(); hat.position.set(0, .15, -.035); hat.rotation.x = -.2; head.add(hat);
  const pts = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(.001, .468 * Math.cos(a) ** .8), .5 * Math.sin(a))); }
  const hatGeo = new THREE.LatheGeometry(pts, 72), hatPos = hatGeo.attributes.position; for (let i = 0; i < hatPos.count; i++) { const y = hatPos.getY(i); hatPos.setX(i, hatPos.getX(i) - y * y * .28); hatPos.setZ(i, hatPos.getZ(i) - y * y * .16); } hatGeo.computeVertexNormals();
  const diamonds = `vec2 g=vec2(vQ.x*66.,vQ.y*26.); float stitchK=knit(g); vec2 cell=(floor(g)+.5)/vec2(66.,26.); float q1=abs(fract(cell.x*11.)-.5)*2., yy=(cell.y-.36)/.17; float gem=step(abs(yy)+q1,.98)*step(.42,abs(yy)+q1)+step(abs(yy)+q1,.2);
    float band=step(abs(cell.y-.13),.02)+step(abs(cell.y-.59),.02); float mask=clamp(gem+band,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.9,.86)*(.8+.3*j),mask); diffuseColor.rgb*=.42+.72*stitchK; slH+=stitchK*.016;`;
  const hatMat = feltMaterial(RED, { name: 'hat', sheenTint: 0xff9080, code: diamonds });
  const hatMesh = mesh(hatGeo, hatMat, hat); hatMesh.add(fuzz(hatGeo, Q.amount(6500), { len: .05, width: .0048, seed: 51, tint: C(0xb52028) }));
  const ribCode = `float s=fract(vQ.x*44.); float h=pow(sin(3.14159*s),.6); float e=.75+.25*sin(vQ.x*44.*6.283*0.+vQ.y*6.283*14.); diffuseColor.rgb*=.4+.75*h*e; slH+=h*.03+e*.006;`;
  const brimGeo = new THREE.TorusGeometry(.445, .082, 20, 110), brimPos = brimGeo.attributes.position; for (let i = 0; i < brimPos.count; i++) brimPos.setZ(i, brimPos.getZ(i) * 1.35); brimGeo.computeVertexNormals();
  const brim = mesh(brimGeo, feltMaterial(RED, { name: 'brim', sheenTint: 0xff9080, code: ribCode }), hat, 0, .035, 0); brim.rotation.x = Math.PI / 2; brim.add(fuzz(brimGeo, Q.amount(5000), { len: .045, width: .0048, seed: 53, tint: C(0xb52028) }));
  const pompom = new THREE.Group(); pompom.position.set(-.085, .6, -.05); hat.add(pompom);
  const pomGeo = ball(.2, 1, 1, 1, 28, 20); mesh(pomGeo, feltMaterial(0xb9242a, { name: 'plain' }), pompom); const pomFuzz = fuzz(pomGeo, Q.amount(17000), { len: .1, width: .0068, seed: 55, lean: .45, draw: .4, tint: (p, n, o) => { o.set(Math.sin(p.x * 42) * Math.sin(p.y * 38) > .5 ? 0xf6ece0 : 0xd42a30); } }); pompom.add(pomFuzz);

  // ---------- scarf ----------
  const scarfCode = `vec2 g=vec2(vQ.x*NX,vQ.y*NY); float stitchK=knit(g); float stripe=step(.72,fract(vQ.Y0*KK)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.9,.84)*(.8+.3*j),stripe*WW); diffuseColor.rgb*=.4+.74*stitchK; slH+=stitchK*.02;`;
  const scarfPattern = (nx, ny, o, kk, ww) => scarfCode.replace('NX', nx).replace('NY', ny).replace('Y0', o).replace('KK', kk).replace('WW', ww);
  const scarfGeo = new THREE.TorusGeometry(.32, .115, 22, 90); const scarfMat = feltMaterial(RED, { name: 'scarf', sheenTint: 0xff9080, code: scarfPattern('84.', '16.', 'x', '1.', '0.') });
  const scarf = mesh(scarfGeo, scarfMat, body, 0, .93, .03); scarf.rotation.x = Math.PI / 2 + .1; scarf.scale.set(1.08, 1, .92); scarf.add(fuzz(scarfGeo, Q.amount(5200), { len: .05, width: .005, seed: 61, tint: C(0xb52028) }));
  const endMat = feltMaterial(RED, { name: 'scarfEnd', sheenTint: 0xff9080, code: scarfPattern('22.', '34.', 'y', '5.', '0.') }), squarish = (p) => Math.sign(p) * Math.pow(Math.abs(p), .45);
  const ends = [0, 1].map((k) => { const l = new Tube(endMat, 30, 22, (u, a) => [squarish(Math.cos(a)) * (.135 + .012 * Math.sin(u * 9)), squarish(Math.sin(a)) * .028]); body.add(l); return l; });
  const tasselMat = feltMaterial(0xe8d9c8, { name: 'stitch' }), tassels = [0, 1].map(() => { const g = new THREE.Group(); for (let i = 0; i < 8; i++) { const p = mesh(new THREE.CapsuleGeometry(.013, .1, 3, 8), i % 2 ? tasselMat : red, g, (i / 7 - .5) * .23, -.055, 0); p.rotation.z = (i / 7 - .5) * .5; } body.add(g); return g; });
  const knot = woolly(uneven(ball(.12, 1, 1.05, .8, 26, 20), .01, 9), scarfMat, body, [-.27, .9, .3], 1100, { tint: C(0xb52028), len: .045, seed: 63 }); knot.rotation.y = -.6;

  // ---------- arms ----------
  const L1 = .375, L2 = .375, arms = [-1, 1].map((k) => {
    const y = new THREE.Group(), b = new THREE.Group(), q = new THREE.Group(); body.add(y, b, q);
    const segment = (L, r1, r2, parent, s) => { const g = new THREE.CapsuleGeometry(1, 1, 10, 24), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i), u = Math.min(Math.max(v + .5, 0), 1), r = lerp(r1, r2, u), e = v > .5 ? v - .5 : v < -.5 ? v + .5 : 0; P.setXYZ(i, P.getX(i) * r, u * L + e * r, P.getZ(i) * r); } g.computeVertexNormals(); woolly(g, white, parent, [0, 0, 0], 2600, { tint: C(WHITE), len: .05, seed: s }); };
    segment(L1, .135, .115, y, 70 + k); segment(L2, .115, .1, b, 74 + k);
    woolly(uneven(ball(.125, .92, 1.15, .88, 28, 22), .008, 11), brown, q, [0, .03, 0], 2300, { tint: C(BROWN), len: .045, seed: 78 + k });
    const thumb = woolly(ball(.05, 1, 1.7, 1, 18, 14), brown, q, [k * -.09, .03, .07], 500, { tint: C(BROWN), len: .035, seed: 82 + k }); thumb.rotation.z = k * .6;
    const m = woolly(new THREE.TorusGeometry(.098, .034, 12, 26), feltMaterial(0xb98a58, { name: 'plain', sheenTint: 0xffd9a8 }), q, [0, -.075, 0], 900, { tint: C(0xc4955f), len: .045, seed: 86 + k }); m.rotation.x = Math.PI / 2;
    return { y, b, q, k, shoulder: new V3(k * .43, .76, .14) };
  });
  const Y = new V3(0, 1, 0), d = new V3(), e = new V3(), h = new V3(), o = new V3(), x = new V3();
  // puts a hand on a point given in world space
  function reach(q, target) {
    h.copy(target); body.worldToLocal(h); d.subVectors(h, q.shoulder); const L = Math.min(d.length(), L1 + L2 - .01); d.normalize(); h.copy(q.shoulder).addScaledVector(d, L);
    const a = L / 2, b = Math.sqrt(Math.max(0, L1 * L1 - a * a)); o.set(q.k * .9, -.9, -.1); o.addScaledVector(d, -o.dot(d)).normalize(); e.copy(q.shoulder).addScaledVector(d, a).addScaledVector(o, b);
    q.y.position.copy(q.shoulder); q.y.quaternion.setFromUnitVectors(Y, x.subVectors(e, q.shoulder).normalize()); q.b.position.copy(e); q.b.quaternion.setFromUnitVectors(Y, x.subVectors(h, e).normalize()); q.q.position.copy(h); q.q.quaternion.copy(q.b.quaternion);
  }

  return {
    group: G, body, head, reach: (a, b) => { body.updateWorldMatrix(true, false); reach(arms[0], a); reach(arms[1], b); },
    // eyes: 0 closed .. 1 open; grin: 0 smile .. 1 open laugh; kick: swinging feet; wind: 0..1
    update(s, { eyes: open, grin, kick, wind }) {
      for (const k of eyes) { k.o.visible = open > .08; k.o.scale.set(1, Math.max(.05, open), 1); k.lid.visible = open <= .3; k.brow.position.y = .035 + .022 * open + .02 * grin; }
      mouth.visible = grin > .06; mouth.scale.set(lerp(.75, 1.08, grin), Math.max(.05, grin), 1); smile.visible = grin <= .25; tongue.position.y = -.1 + .008 * s.wave(9);
      legs.forEach((q, i) => { q.g.rotation.x = -.18 + kick * s.wave(9, i * 2.6) * .28; q.e.rotation.x = .12 + kick * s.wave(9, i * 2.6 + .9) * .3; });
      pompom.rotation.z = .1 * s.wave(6) + .08 * grin * s.wave(18);
      ends.forEach((l, i) => {
        const f = (u, v) => v.set(-.3 - (.74 + i * .1) * u * lerp(.8, 1, wind) - .05 * i, .9 - .05 * i - (.5 - .28 * i) * u * u * lerp(1.3, .75, wind) + .12 * u * s.wave(9, -u * 5 + i * 1.7), .3 - .34 * u + (.2 * s.wave(7, -u * 5.5 + i * 2)) * u);
        l.update(f, (u, v) => v.set(.12, 1, .3 * s.wave(7, -u * 4 + i))); const g = tassels[i], a = l.p[30], b = l.p[28]; g.position.copy(a);
        x.subVectors(b, a).normalize(); o.set(.12, 1, .3 * s.wave(7, -4 + i)); o.addScaledVector(x, -o.dot(x)).normalize(); d.crossVectors(o, x); g.quaternion.setFromRotationMatrix(MX.makeBasis(o, x, d));
      });
    },
  };
}
const MX = new THREE.Matrix4();
