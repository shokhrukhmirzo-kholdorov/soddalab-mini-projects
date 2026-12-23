// Potted lemon trees: a clay pot, a bent trunk and a thousand leaves
import * as THREE from 'three';
import { mulberry32, pattern } from '../shared/utils.js';
import { U } from './materials.js';

export function buildTrees(Q, PLACES) {
  const g = new THREE.Group(), r = mulberry32(12), n = Q.amount(1150);
  const bg = new THREE.PlaneGeometry(.085, .19, 2, 3), p = bg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / .19 + .5, w = Math.sin(Math.PI * Math.pow(y, .8)) * .9 + .06, x = p.getX(i) * w;
    p.setXYZ(i, x, y * .19, Math.abs(x) * .45 - y * y * .045);
  }
  bg.computeVertexNormals();
  const leaf = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .48, clearcoat: .35, clearcoatRoughness: .3, side: THREE.DoubleSide }), 'leaf21', `
    diffuseColor.rgb*=.75+.5*vQ.y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.48,.14),smoothstep(.05,.0,abs(vQ.x-.5))*.5);`);
  const tm = pattern(new THREE.MeshStandardMaterial({ color: 0xb79468, roughness: .85 }), 'pot21', `float f=fb3(vP*8.); diffuseColor.rgb*=.65+.6*f; float b=step(.70,vP.y)*step(vP.y,.82); float d=smoothstep(.2,.0,abs(fract(atan(vP.z,vP.x)*3.82)-.5)-.18)*b; diffuseColor.rgb*=1.-.3*d; slH=(f*.01-d*.012)*uK;`, { uniforms: { uK: U.uK }, head: 'uniform float uK;' });
  const pot = new THREE.LatheGeometry([[0, 0], [.34, 0], [.36, .05], [.30, .1], [.38, .3], [.47, .55], [.50, .68], [.49, .72], [.51, .74], [.51, .8], [.48, .83], [.56, .87], [.58, .93], [.55, .96], [.47, .95], [.45, .86], [0, .86]].map((q) => new THREE.Vector2(...q)), 40);
  const body = pattern(new THREE.MeshStandardMaterial({ color: 0x6d5236, roughness: .9 }), 'body21', `diffuseColor.rgb*=.6+.7*fb3(vP*vec3(14.,3.,14.)); slH=fb3(vP*vec3(20.,5.,20.))*.012*uK;`, { uniforms: { uK: U.uK }, head: 'uniform float uK;' });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z), c = new THREE.Color(), Z = V(0, 1, 0);
  PLACES.forEach(([x, z, s], j) => {
    const d = new THREE.Group(), t = new THREE.Mesh(pot, tm), crown = new THREE.Group();
    d.position.set(x, 0, z);
    d.scale.setScalar(s);
    d.add(t, crown);
    crown.position.y = .86;
    const travel = [], twig = (P, w) => crown.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 10, w, 6), body));
    twig([V(0, 0, 0), V(.03, .35, .02), V(-.03, .7, 0), V(.02, 1.0, 0)], .038);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + r(), h = .55 + i * .06, L = .55 + r() * .3, u = V(Math.cos(a) * L, h + .55 + r() * .45 + (i > 6 ? .25 : 0), Math.sin(a) * L);
      twig([V(0, h, 0), V(Math.cos(a) * L * .5, h + .22, Math.sin(a) * L * .5), u], .017);
      travel.push(u);
    }
    travel.push(V(0, 1.75, 0), V(.1, 1.3, .1));
    const N = Math.round(n * (z > -6 ? 1 : .55)), b = new THREE.InstancedMesh(bg, leaf, N);
    for (let i = 0; i < N; i++) {
      const u = travel[i % travel.length], a = r() * 6.283, h = r() * 2 - 1, R = .37 * Math.cbrt(r()), y = V(Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h));
      const o = u.clone().addScaledVector(y, R);
      y.y = y.y * .6 + .25;
      q.setFromUnitVectors(Z, y.normalize());
      q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, r() * 6.28));
      M.compose(o, q, V(1, 1, 1).multiplyScalar(.75 + r() * .6 + (z > -6 ? 0 : .4)));
      b.setMatrixAt(i, M);
      b.setColorAt(i, c.setHSL(.20 + r() * .07, .50 + r() * .15, .13 + r() * .13));
    }
    crown.add(b);
    d.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    d.userData.crown = crown;
    d.userData.f = j * 1.7;
    g.add(d);
  });
  g.update = (wave) => g.children.forEach((d) => d.userData.crown.rotation.set(wave(6, d.userData.f) * .012, 0, wave(5, d.userData.f + 1) * .014));
  return g;
}
