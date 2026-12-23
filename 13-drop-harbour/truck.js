// Truck: a blue cab, three axles, a container on the chassis. Forward is +x, the ground is y=0.
import * as THREE from 'three';
import { Assembly, crate } from './base.js';
import { paintMat, buildContainer } from './container.js';
import { pattern } from '../shared/utils.js';
import { CONTAINER } from './setting.js';

export const CHASSIS = 2.25, KX = -2.3, GR = .98;            // height of the chassis, center of the container, radius of the wheels
const WHITES = [6.0, -4.4, -6.7], BLUE = 0x1b5fae, BLACK = 0x15181a, ASH = 0x3a4146, CHROME = 0xd5dade;

function cabin() {
  const s = new THREE.Shape([[3.95, 1.5], [8.05, 1.5], [8.22, 2.0], [8.22, 3.9], [8.12, 4.35], [7.55, 6.35], [7.2, 6.72], [4.3, 6.82], [3.95, 6.5]].map((v) => new THREE.Vector2(...v)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 4.0, bevelEnabled: true, bevelThickness: .28, bevelSize: .16, bevelSegments: 4, steps: 1, curveSegments: 4 });
  g.translate(0, 0, -2.0);
  return g;
}
let G;
function geometries() {
  if (G) return G; G = {}; let y = new Assembly(); y.geo(cabin(), BLUE);
  y.crate(.5, .22, 4.2, BLUE, 7.35, 6.98, 0, .1); y.crate(1.7, .5, 3.6, BLUE, 5.5, 7.05, 0, .22);                                        // roof deflector
  for (const z of [-1, 1]) {
    y.crate(1.75, .42, .5, BLUE, 6.0, 2.42, z * 2.16, .14);
    y.crate(.42, 1.1, .5, BLUE, 4.98, 1.95, z * 2.16, .12);
    y.crate(.42, 1.0, .5, BLUE, 7.05, 1.95, z * 2.16, .12);
  }
  G.cable = y.geometry();
  y = new Assembly();   // glass: front, sides
  const old = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  old.premultiply(new THREE.Matrix4().makeRotationZ(.275));
  old.setPosition(8.03, 5.32, 0);
  y.geo(crate(3.95, 1.72, .08, .03), 0x0c1418, old);
  for (const z of [-1, 1]) {
    const f = new THREE.Shape([[4.75, 4.35], [7.72, 4.35], [7.28, 5.98], [4.75, 5.98]].map((v) => new THREE.Vector2(...v)));
    const g = new THREE.ExtrudeGeometry(f, { depth: .05, bevelEnabled: false });
    g.translate(0, 0, z > 0 ? 2.265 : -2.315);
    y.geo(g, 0x0c1418);
  }
  G.pane = y.geometry();
  y = new Assembly();   // black parts, chassis, bumper, mirrors
  y.crate(.5, .85, 4.5, BLACK, 8.22, 1.35, 0, .16);
  y.crate(.12, 1.25, 2.9, BLACK, 8.40, 2.75, 0, .04);
  for (let i = 0; i < 5; i++) y.crate(.1, .09, 2.7, 0x8d969b, 8.48, 2.3 + i * .23, 0, .03);
  y.crate(.08, .3, .8, CHROME, 8.5, 3.62, 0, .03);
  for (const z of [-1, 1]) {
    y.crate(16.2, .55, .34, ASH, -.2, 1.62, z * .95, .06);
    y.crate(.75, 1.05, .16, BLACK, 7.55, 5.1, z * 2.75, .06);
    y.crossbeam([7.4, 5.6, z * 2.2], [7.55, 5.55, z * 2.75], .09, .09, BLACK, 0);
    y.crossbeam([7.5, 4.7, z * 2.2], [7.55, 4.7, z * 2.75], .09, .09, BLACK, 0);
    y.crate(1.3, .16, .5, ASH, 6.0, .85, z * 2.2, .04);
    y.crate(3.0, .95, .75, 0x9aa4aa, 1.4, 1.35, z * 1.85, .2);
    for (let i = 0; i < 2; i++) y.crate(.1, 1.0, .8, BLACK, .6 + i * 1.6, 1.35, z * 1.85, .03);
    y.crossbeam([-3, .95, z * 2.15], [-.6, .95, z * 2.15], .12, .12, ASH, 0);
    y.crossbeam([-3, 1.35, z * 2.15], [-.6, 1.35, z * 2.15], .12, .12, ASH, 0);
    for (const x of [-4.4, -6.7]) {
      const t = new THREE.TorusGeometry(1.2, .06, 5, 16, Math.PI);
      y.geo(t, BLACK, new THREE.Matrix4().makeScale(1, 1, 9).setPosition(x, GR + .05, z * 1.85));
    }
    y.crate(.1, .9, 1, BLACK, -8.15, 1.1, z * 1.75, .03);
    y.cylinder(.09, .09, 2.8, CHROME, 4.05, 5.2, z * 2.0); }
  for (let i = 0; i < 8; i++) y.crate(.3, .34, 4.5, ASH, KX - 5.4 + i * 1.54, 2.04, 0, .05);
  for (const x of [-5.7, 5.7]) for (const z of [-1, 1]) y.crate(.5, .3, .5, 0xc58a1a, KX + x, CHASSIS - .06, z * 2.1, .05);
  y.crate(.25, .4, 4.5, BLACK, -8.35, 1.4, 0, .06);
  for (const x of WHITES) y.cylinder(.16, .16, 4, ASH, x, GR, 0, Math.PI / 2);
  G.chassis = y.geometry();
  // wheel: tire, rim, bolts
  y = new Assembly();
  const pr = [[.56, -.36], [.80, -.38], [.92, -.32], [GR, -.22], [GR, .22], [.92, .32], [.80, .38], [.56, .36]].map((v) => new THREE.Vector2(...v));
  y.place(new THREE.LatheGeometry(pr, 32), 0x141516, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * 6.283;
    y.plain(.05, .10, .62, 0x0c0d0e, Math.cos(a) * GR, Math.sin(a) * GR, 0, 0, 0, a);
  }
  for (const s of [-1, 1]) {
    y.cylinder(.58, .58, .05, 0xaeb6ba, 0, 0, s * .27, Math.PI / 2, 0, 0, 24);
    y.cylinder(.24, .30, .22, 0x777f84, 0, 0, s * .34, s * Math.PI / 2, 0, 0, 16);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283;
      y.cylinder(.045, .045, .1, CHROME, Math.cos(a) * .4, Math.sin(a) * .4, s * .31, Math.PI / 2, 0, 0, 6);
      y.cylinder(.07, .07, .02, 0x1b1d1f, Math.cos(a + .39) * .47, Math.sin(a + .39) * .47, s * .296, Math.PI / 2, 0, 0, 8);
    }
  }
  G.wheels = y.geometry();
  y = new Assembly(); for (const z of [-1, 1]) { y.crate(.12, .52, .82, 0xffffff, 8.42, 2.05, z * 1.72, .06); } G.headlight = y.geometry();
  y = new Assembly(); for (const z of [-1, 1]) { y.crate(.12, .3, .75, 0xffffff, -8.5, 1.5, z * 1.7, .05); } G.stop = y.geometry();
  y = new Assembly();
  for (const z of [-1, 1]) {
    y.crate(.1, .16, .5, 0xffffff, 8.44, 1.6, z * 1.75, .04);
    y.crate(.1, .24, .3, 0xffffff, -8.5, 1.5, z * 1.1, .04);
    for (let i = 0; i < 3; i++) y.crate(.14, .12, .08, 0xffffff, KX - 4 + i * 4, 1.75, z * 1.14, .02);
  }
  G.yellow = y.geometry();
  return G;
}

export function buildTruck(small = 1) {
  const g = geometries(), o = new THREE.Group(), M = (ge, mat, parent = o) => {
    const m = new THREE.Mesh(ge, mat);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const lacquer = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .34, metalness: .15, clearcoat: 1, clearcoatRoughness: .08 }), 'cabin' + small, `
    float a=fb3(vP*1.3); diffuseColor.rgb*=.9+.18*a; float sh=min(min(abs(vP.x-4.45),abs(vP.x-7.35)),abs(vP.y-3.95)*2.+step(vP.x,4.45)+step(7.35,vP.x)); if(abs(vNo.z)>.8&&vP.y>1.7&&vP.y<6.2&&vP.x>4.2&&vP.x<7.6){ float ch=smoothstep(.045,.015,sh); diffuseColor.rgb*=1.-.7*ch; slH=-ch*.04; } slR=1.+.5*smoothstep(3.2,1.5,vP.y)*a;`, { relief: small });
  M(g.cable, lacquer);
  M(g.pane, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .05, metalness: .1, clearcoat: 1, envMapIntensity: 1.8 }));
  M(g.chassis, paintMat(undefined, {}, small));
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .2 }),
    wheels = WHITES.flatMap((x) => [-1, 1].map((z) => { const m = M(g.wheels, gm); m.position.set(x, GR, z * 1.95); return m; }));
  const ray = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }),
    headlight = M(g.headlight, ray(0xfff0cf, 6)), stop = M(g.stop, ray(0xff2a14, 3.2)),
    yellow = M(g.yellow, ray(0xffa02a, 1.8));
  for (const m of [headlight, stop, yellow]) m.castShadow = false;
  const container = buildContainer(small); container.position.set(KX, CHASSIS + CONTAINER.h / 2, 0); o.add(container); o.container = container;
  o.rollTo = (road) => { for (const m of wheels) m.rotation.z = -road / GR; }; return o;
}
