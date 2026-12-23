// The lighthouse building under the diode: stairs, arched door, tall windows. In the board state it sinks into the ground.
import * as THREE from 'three';
import { radiantMat, DIODE } from './materials.js';
import { circle, prism, roundedBox, merge } from './shapes.js';

const atAngle = (g, a, r, y = 0) => g.translate(0, y, 0).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * r, 0, Math.sin(a) * r);
function arched(w, h, d) {   // a filled shape with a half-round top
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 });
}
function archFrame(w, h, q, d) {
  const s = new THREE.Shape(), t = new THREE.Path(), W = w + q * 2;
  s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, h - w / 2); s.absarc(0, h - w / 2, W / 2, 0, Math.PI); s.lineTo(-W / 2, 0);
  t.moveTo(-w / 2, 0); t.lineTo(-w / 2, h - w / 2); t.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); t.lineTo(w / 2, 0); t.lineTo(-w / 2, 0);
  s.holes.push(t);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 1, curveSegments: 14 });
}

export function buildLighthouse(Q) {
  const G = new THREE.Group(), n = Q.low ? 40 : 64;
  G.position.copy(DIODE);
  const stone = radiantMat(new THREE.MeshPhysicalMaterial({ color: 0x6b5a48, metalness: .35, roughness: .46, clearcoat: .3, clearcoatRoughness: .4 }), 'stone', `
    float a=fb3(vP*1.6), y=vP.y/.52, u=atan(vP.z,vP.x)*4.6+mod(floor(y),2.)*.5; float stretch=min(abs(fract(y)-.5),abs(fract(u)-.5)*1.4); stretch=1.-smoothstep(.0,.05,.5-max(abs(fract(y)-.5),abs(fract(u)-.5)));
    float h=h12(vec2(floor(u),floor(y))); diffuseColor.rgb*=(.45+.55*a+.25*h); slH=-stretch*.02+a*.02; slR=.8+.5*a;`, `
    slE+=AMBER*(.30*exp(-vP.y*1.1)+.12*exp(-abs(vP.y-2.7)*1.6)); slE+=GREEN*uLight*.30*smoothstep(4.6,7.2,vP.y)*max(vNo.y+.35,0.);`);
  const windows = radiantMat(new THREE.MeshStandardMaterial({ color: 0x20120a, roughness: .25 }), 'pane', 'diffuseColor.rgb*=1.;', `
    float p=h12(floor(vP.xz*.9)+2.); vec2 g=abs(fract(vec2(atan(vP.z,vP.x)*7.6,vP.y*1.9))-.5); slE+=mix(vec3(1.,.44,.10),vec3(1.,.66,.28),smoothstep(0.,5.,vP.y))*(1.5+.7*p)*(.8+.35*n3(vP*5.))*uM;`);
  const t = [], d = [];
  t.push(prism(circle(7.6, n), [[0, -.2], [0, .5], [.12, .62]], { smooth: true }), prism(circle(6.2, n), [[0, .5], [0, 1.25], [.14, 1.4]], { smooth: true }));
  t.push(prism(circle(4.9, n), [[0, 1.3], [0, 2.45], [-.18, 2.5], [-.18, 2.7], [.1, 2.8]], { smooth: true }));
  t.push(prism(circle(3.3, n), [[0, 2.7], [.12, 3], [.5, 6.1], [.34, 6.25], [.2, 6.35], [.2, 6.6], [.02, 6.75], [.02, 6.98]], { smooth: true }));
  // ribs and windows: the front is -x
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + (i + .5) / 12 * Math.PI * 2, q = new THREE.BoxGeometry(.34, 3.5, .36);
    q.translate(0, 1.75, 0).rotateX(-.115);
    t.push(atAngle(q, a, 3.27, 2.72));
  }
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + i / 12 * Math.PI * 2;
    d.push(atAngle(arched(.62, 2.3, .1).rotateX(-.115), a, 3.1, 3.45));
    t.push(atAngle(archFrame(.62, 2.3, .12, .12).rotateX(-.115), a, 3.12, 3.45));
    for (const y of [.75, 1.4]) t.push(atAngle(new THREE.BoxGeometry(.62, .05, .06).translate(0, y, 0).rotateX(-.115), a, 3.21, 3.45));
    t.push(atAngle(new THREE.BoxGeometry(.05, 2, .06).translate(0, 1, 0).rotateX(-.115), a, 3.21, 3.45));
  }
  for (let i = 0; i < 20; i++) {   // windows of the lower floor
    const a = Math.PI + (i + .5) / 20 * Math.PI * 2;
    if (Math.abs(a - Math.PI) < .55 || Math.abs(a - Math.PI * 3) < .55) continue;
    d.push(atAngle(arched(.6, .74, .1), a, 4.86, 1.58));
    t.push(atAngle(archFrame(.6, .74, .09, .12), a, 4.87, 1.58));
  }
  // portal: an arch within an arch, the door glows inside
  const front = (g, x, y) => g.rotateY(-Math.PI / 2).translate(x, y, 0);
  t.push(front(archFrame(1.7, 2.5, .62, 2.6), -3.6, 1.25), front(archFrame(1.3, 2.2, .24, 2.2), -3.9, 1.25));
  d.push(front(arched(1.32, 2.2, .1), -5.3, 1.25));
  for (const [w, h, y, z] of [[.05, 2.1, 0, 0], [.05, 1.7, 0, -.33], [.05, 1.7, 0, .33]]) t.push(new THREE.BoxGeometry(.05, h, w).translate(-5.44, 1.25 + y + h / 2, z));
  t.push(new THREE.BoxGeometry(.05, .05, 1.3).translate(-5.44, 2.8, 0));
  const stairs = 9;
  for (let i = 0; i < stairs; i++) t.push(prism(roundedBox(3.6 - i * .22, 2.7, .02, 1), [[0, -.1], [0, (i + 1) / stairs * 1.3 - .02], [.02, (i + 1) / stairs * 1.3]]).translate(-7.55 + i * .11, 0, 0));
  for (const s of [-1, 1]) {
    t.push(prism(roundedBox(3.8, .42, .08, 1), [[0, -.1], [0, 1.42], [.05, 1.5]]).translate(-7.35, 0, s * 1.6));
    t.push(prism(roundedBox(.62, .62, .06, 1), [[0, -.1], [0, .95], [-.06, 1], [-.06, 1.12], [.1, 1.2]]).translate(-9.25, 0, s * 1.6));
    d.push(new THREE.SphereGeometry(.2, 14, 10).translate(-9.25, 1.42, s * 1.6));
  }
  const A = new THREE.Mesh(merge(t), stone), B = new THREE.Mesh(merge(d), windows);
  A.castShadow = A.receiveShadow = true;
  G.add(A, B);
  return G;
}
