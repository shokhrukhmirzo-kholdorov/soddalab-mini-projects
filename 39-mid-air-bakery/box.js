// Gift box: cloth-textured paper, gold trim, six deep slots and a hinged lid; floor and backdrop
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, KIND } from './materials.js';
import { paint, sh3 } from './geo.js';
import { BOX, SEATS } from './data.js';

const white = (g) => paint(g, 0xffffff), { w: W, d: D, h: H, lid: Q0, depth: CH, r: R } = BOX, q = .07;
const wall = (w, h, d, x, y, z) => {
  const g = new RoundedBoxGeometry(w, h, d, 3, .022); g.translate(x, y, z); return white(g.index ? g.toNonIndexed() : g);
};
const seam = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); return white(g); };
export const OPENED = 1.84;   // angle of the lid

export function buildBox() {
  const g = new THREE.Group(), paper = mat(KIND.paper, { color: 0xc98289, r: .82, round: .06 }),
    innermost = mat(KIND.paper, { color: 0xcc888f, r: .86, round: .08 }),
    gold = mat(KIND.gold, { color: 0xe2b070, r: .42, metal: .75, round: .3 });
  const x = W / 2, z = D / 2,
    base = mergeGeometries([wall(W + .1, .06, D + .1, 0, .03, 0), wall(W, H, q, 0, H / 2, z - q / 2), wall(W, H, q, 0, H / 2, -z + q / 2), wall(q, H, D - q, x - q / 2, H / 2, 0), wall(q, H, D - q, -x + q / 2, H / 2, 0)]);
  // the tray: holes and deep walls
  const sh = new THREE.Shape(), a = x - q - .012, b = z - q - .012;
  sh.moveTo(-a, -b);
  sh.lineTo(a, -b);
  sh.lineTo(a, b);
  sh.lineTo(-a, b);
  sh.closePath();
  for (const [ox, oz] of SEATS) { const p = new THREE.Path(); p.absarc(ox, -oz, R, 0, Math.PI * 2, true); sh.holes.push(p); }
  const tg = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 40 });
  tg.rotateX(-Math.PI / 2);
  tg.translate(0, H - .075, 0);
  white(tg);
  const deep = [], frame = [];
  for (const [ox, oz] of SEATS) {
    const P = [[R + .004, 0], [R - .002, -.05], [R - .02, -CH + .05], [R - .06, -CH + .006], [0, -CH]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(),
      c = new THREE.LatheGeometry(P, 56);
    c.scale(1, 1, 1);
    c.translate(ox, H - .04, oz);
    deep.push(paint(c, (px, py) => { const k = .62 + .38 * Math.min(1, Math.max(0, (py - (H - .04 - CH)) / CH)); return [k, k * .94, k * .94]; }));
    const t = new THREE.TorusGeometry(R + .006, .014, 8, 64); t.rotateX(Math.PI / 2); t.translate(ox, H - .036, oz); frame.push(white(t));
  }
  const m1 = new THREE.Mesh(base, paper), m2 = new THREE.Mesh(tg, innermost),
    seamMin = mat(KIND.paper, { color: 0xc27a84, r: .9, round: .05, two: true }), m3 = new THREE.Mesh(mergeGeometries(deep), seamMin);
  const o = .02,
    hem = [seam(W + .012, o, o, 0, H - .004, z), seam(W + .012, o, o, 0, H - .004, -z), seam(o, o, D, x, H - .004, 0), seam(o, o, D, -x, H - .004, 0), seam(W + .11, o, o, 0, .058, z + .048), seam(o, o, D + .1, x + .048, .058, 0), seam(o, o, D + .1, -x - .048, .058, 0),
    seam(2 * a + .02, .006, .008, 0, H - .036, b - .035), seam(2 * a + .02, .006, .008, 0, H - .036, -b + .035), seam(.008, .006, 2 * b, a - .035, H - .036, 0), seam(.008, .006, 2 * b, -a + .035, H - .036, 0)];
  const m4 = new THREE.Mesh(mergeGeometries(frame), gold), m5 = new THREE.Mesh(mergeGeometries(hem), gold);
  // lid: hinged at the upper back edge
  const qp = g.cap = new THREE.Group(); qp.position.set(0, H + .006, -z); const k = Q0;
  const qg = mergeGeometries([wall(W + .02, q, D + .02, 0, k - q / 2, D / 2), wall(W, k, q, 0, k / 2, q / 2), wall(W, k, q, 0, k / 2, D - q / 2), wall(q, k, D - q, x - q / 2, k / 2, D / 2), wall(q, k, D - q, -x + q / 2, k / 2, D / 2)]);
  const qh = [seam(W + .03, o, o, 0, k, 0), seam(W + .03, o, o, 0, k, D), seam(o, o, D, x + .01, k, D / 2), seam(o, o, D, -x - .01, k, D / 2), seam(W + .01, o, o, 0, .004, D), seam(o, o, D, x, .004, D / 2), seam(o, o, D, -x, .004, D / 2), seam(W - .2, .006, .008, 0, k - q - .003, .1), seam(W - .2, .006, .008, 0, k - q - .003, D - .1), seam(.008, .006, D - .2, x - .1, k - q - .003, D / 2), seam(.008, .006, D - .2, -x + .1, k - q - .003, D / 2)];
  qp.add(new THREE.Mesh(qg, innermost), new THREE.Mesh(mergeGeometries(qh), gold)); g.add(m1, m2, m3, m4, m5, qp);
  g.traverse((m) => { if (m.isMesh) { m.castShadow = m.material !== gold; m.receiveShadow = true; } });
  g.update = (o1) => { qp.rotation.x = -OPENED * o1; };
  return g;
}

export function buildRoom() {   // floor and surroundings: a dusty rose studio
  const g = new THREE.Group(), pg = new THREE.PlaneGeometry(60, 60, 1, 1); pg.rotateX(-Math.PI / 2); white(pg);
  const floor = new THREE.Mesh(pg, mat(KIND.ground, { color: 0xc08a90, r: .42 })); floor.receiveShadow = true; g.add(floor);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(45, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `
    varying vec3 vD; float dog(vec3 d,vec3 c,float r){ return smoothstep(.0,.16,normalize(d).y)*smoothstep(1.-r,1.,dot(normalize(d),normalize(c))); }
    void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(vec3(.50,.235,.25),vec3(.36,.155,.17),smoothstep(.0,.7,y));
     c=mix(c,vec3(.74,.42,.41),dog(d,vec3(.28,.10,-1.),.10)*.6); c=mix(c,vec3(.30,.12,.15),dog(d,vec3(-1.,.25,-.9),.22)*.55); c=mix(c,vec3(.42,.18,.20),dog(d,vec3(1.1,-.05,-.8),.16)*.4);
     c+=vec3(.10,.05,.045)*dog(d,vec3(-.32,.30,-1.),.03); gl_FragColor=vec4(c,1.); }` })); sky.renderOrder = -5; g.add(sky);
  return g;
}
