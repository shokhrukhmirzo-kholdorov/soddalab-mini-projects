// Station: wet stone platforms, ornate lanterns, a bench, a hanging clock and heaps of snow.
import * as THREE from 'three';
import { Kit, box, cylinder, lathe, turned, tube, extrude, scroll } from './kit.js';
import { A, coldSnow } from './materials.js';
import { pattern, mulberry32 } from './utils.js';
import { glowSprite, hills } from './nature.js';
import { roundedRect } from './fields.js';

const H = Math.PI / 2, Y0 = .42;
export const LANTERNS = [[-3.1, 2.4], [3.1, 2.4], [-3.1, -3.6], [3.1, -3.6], [-3.1, 5.6], [3.1, 8.6]];
export function station() {
  const G = new THREE.Group(), Y = new Kit(), r = mulberry32(12);
  const stone = coldSnow(pattern(new THREE.MeshPhysicalMaterial({ color: 0x4a5270, roughness: .22, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.5 }), 'sp-platform', `
    vec2 p=vP.xz*vec2(1.25,1.); p.x+=step(1.,mod(floor(p.y),2.))*.5; vec2 f=fract(p), c=floor(p); float h=h13(vec3(c,3.)), ch=smoothstep(.0,.045,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
    float a=fb3(vP*1.3+2.), b=fb3(vP*7.); diffuseColor.rgb*=(.35+.35*h+.4*b)*(.35+.65*ch); float snow=smoothstep(.56,.8,a+b*.2+smoothstep(2.6,4.6,abs(vP.x))*.24)*smoothstep(.6,.9,vNo.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.8,.95),snow); slH=ch*.02+b*.012+snow*.03; slR=mix(.4+1.*smoothstep(.45,.75,b),3.,snow);`));
  for (const b of [-1, 1]) {
    Y.q(stone, new THREE.BoxGeometry(3.6, .74, 19.5, 10, 1, 40), [b * 3.12, Y0 - .37, 1.2]); Y.q(A.stone, box(.3, .16, 19.6), [b * 1.4, Y0 - .02, 1.2]); Y.q(A.stone, box(.16, .6, 19.4), [b * 1.36, Y0 - .4, 1.2]);
    const g = new THREE.PlaneGeometry(.52, 19.4, 8, 160); g.rotateX(-H); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), c = Math.max(0, 1 - (Math.abs(x) / .26) ** 2); p.setY(i, c * (.05 + .16 * hills(z * .8 + b * 5, 3, 3)) - .02); p.setX(i, x * (.8 + .6 * hills(z * 1.1, b * 4 + 8, 3))); } g.computeVertexNormals(); Y.q(A.snow, g, [b * 1.45, Y0 + .06, 1.2]);
    for (let i = 0; i < 7; i++) { const z = -7 + r() * 16; const s = new THREE.SphereGeometry(1, 18, 10, 0, 6.29, 0, H); const q = s.attributes.position; for (let j = 0; j < q.count; j++) { const k = .75 + .5 * hills(q.getX(j) * 1.4 + i * 4, q.getZ(j) * 1.4, 3); q.setXYZ(j, q.getX(j) * k, q.getY(j) * k, q.getZ(j) * k); } s.computeVertexNormals(); Y.q(A.snow, s, [b * (4.2 + r() * .7), Y0 - .04, z], [0, r() * 6, 0], [.5 + r() * .5, .22 + r() * .3, .6 + r() * .9]); }
  }
  // lanterns
  const glows = [];
  for (const [x, z] of LANTERNS) {
    Y.q(A.iron, turned([[.2, 0], [.2, .1], [.13, .16], [.12, .4], [.07, .48], [.05, .6], [.045, 2.5], [.08, 2.55], [.05, 2.62], [.035, 2.9], [0, 2.95]], 14), [x, Y0, z]); Y.q(A.gold, lathe(.075, .02, 16, 6), [x, Y0 + .52, z], [H, 0, 0]); Y.q(A.gold, lathe(.07, .02, 16, 6), [x, Y0 + 2.56, z], [H, 0, 0]);
    for (const b of [-1, 1]) {
      Y.q(A.iron, tube([[0, 2.4, 0], [b * .22, 2.32, 0], [b * .44, 2.5, 0], [b * .44, 2.72, 0], [b * .33, 2.72, 0]], .02, 20, 6), [x, Y0, z]); const q = [x + b * .44, Y0 + 2.0, z];
      Y.q(A.gold, cylinder(.01, .2, 5), [q[0], q[1] + .42, z]); Y.q(A.iron, turned([[.2, 0], [.17, .06], [.07, .16], [.03, .24], [0, .26]], 6), [q[0], q[1] + .12, z]); Y.q(A.snow, turned([[.19, 0], [.15, .07], [.05, .15], [0, .17]], 10), [q[0], q[1] + .16, z]);
      Y.q(A.lamp, turned([[0, -.22], [.09, -.2], [.14, .1], [0, .11]], 6), q); Y.q(A.gold, turned([[0, -.3], [.03, -.27], [.11, -.21], [.1, -.19]], 6), q); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; Y.q(A.iron, tube([[Math.cos(a) * .1, -.2, Math.sin(a) * .1], [Math.cos(a) * .155, .12, Math.sin(a) * .155]], .009, 1, 4), q); }
      glows.push(q);
    }
  }
  // bench (on the right) and suitcases
  for (const [x, z] of [[4.05, .1], [-4.05, -.9]]) {
    const b = Math.sign(x); for (let i = 0; i < 4; i++) Y.q(A.iron, box(.1, .04, 1.7), [x - b * (.2 - i * .13), Y0 + .44, z]); for (let i = 0; i < 4; i++) Y.q(A.iron, box(.035, .09, 1.7), [x + b * (.27 + i * .03), Y0 + .56 + i * .13, z], [0, 0, -b * .2]);
    for (const e of [-.78, .78]) { Y.q(A.iron, scroll(.62, .3, .02), [x, Y0 + .22, z + e]); Y.q(A.iron, tube([[-b * .28, 0, 0], [-b * .22, .42, 0], [b * .24, .44, 0], [b * .4, 1.1, 0]], .025), [x, Y0, z + e]); }
    Y.q(A.snow, extrude(roundedRect(.5, .1, .045), 1.66, { bevelEnabled: true, bevelSize: .02, bevelThickness: .03, bevelSegments: 2 }), [x, Y0 + .5, z]); Y.q(A.snow, extrude(roundedRect(.1, .08, .035), 1.6), [x + b * .4, Y0 + 1.03, z]);
  }
  for (const [x, z, a, b, c, m, q] of [[-3.7, 1.0, .34, .5, .75, A.dark, .2], [-3.75, 1.75, .3, .36, .6, A.red, -.25], [3.75, 1.9, .34, .46, .72, A.red, .3]]) { Y.q(m, extrude(roundedRect(c, b, .07), a, { bevelEnabled: true, bevelSize: .015, bevelThickness: .015 }), [x, Y0 + b / 2 + .02, z], [0, H + q, 0]); Y.q(A.gold, lathe(.07, .012, 14, 5), [x, Y0 + b + .05, z], [0, H + q, 0]); for (const e of [-1, 1]) Y.q(A.gold, extrude(roundedRect(.035, b + .03, .01), a + .05), [x + Math.sin(q) * -e * c * .28, Y0 + b / 2 + .02, z + e * c * .28 * Math.cos(q)], [0, H + q, 0]); }
  const yg = Y.group(); yg.children.forEach((h) => { if ([A.iron, A.gold, A.snow].includes(h.material)) h.castShadow = false; }); G.add(yg);   // the shadow of the scroll would look like a pink line on the snow
  // halo and its reflection on the wet stone
  for (const q of glows) { const y = glowSprite(0xffa850, 1.9, .5); y.position.set(...q); G.add(y); }
  const am = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); vec3 b=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 u; void main(){ float x=(u.x-.5)*2., y=u.y; float a=exp(-x*x*7.)*pow(1.-y,1.6)*smoothstep(0.,.12,y); a*=.7+.3*sin(y*46.+sin(y*17.)*3.); gl_FragColor=vec4(vec3(1.,.5,.16)*a*.95,1.); }' });
  for (const [x, z] of LANTERNS) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 5.4), am); p.rotation.x = -H; p.rotation.z = Math.PI; p.position.set(x, Y0 + .015, z + 2.8); G.add(p); }
  return G;
}
