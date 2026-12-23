// The workbench: a wooden surface, a brass lamp, a coil of copper wire, tools, the spring of a clamp, a metal bowl.
// In the city the same surface becomes the dark water around the board.
import * as THREE from 'three';
import { radiantMat, MIRROR } from './materials.js';
import { merge, prism, circle, roundedBox } from './shapes.js';

const V2 = (a) => a.map((p) => new THREE.Vector2(...p));
// all the metal on the desk uses one shader: 0 brass, 1 iron, 2 copper wire, 3 cast iron (the page opens faster)
const METAL = `
  if(uKind<.5){ float a=fb3(vP*.09), b=n3(vec3(vP.y*3.,atan(vP.z,vP.x)*2.,1.)), k=fb3(vP*.4); diffuseColor.rgb*=.42+.75*a+.12*b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.06,.03),smoothstep(.55,.8,k)*.6); slR=.7+1.1*k; slH=k*.08; }
  else if(uKind<1.5){ float a=fb3(vP*.14), b=mix(n3(vec3(vP.x*.5,vP.y*7.,vP.z*.5)),.5,smoothstep(.04,.14,fwidth(vP.y))); diffuseColor.rgb*=.45+.6*a+.15*b; slH=b*.05; slR=.7+.9*a; }
  else if(uKind<2.5){ float s=mix(abs(sin(vP.y*3.14159*1.35+n3(vec3(atan(vP.z,vP.x)*1.2,vP.y*.6,1.))*1.1)),.64,smoothstep(.10,.34,fwidth(vP.y))); diffuseColor.rgb*=.30+.95*s; slH=s*.16; slR=1.2-.4*s; }
  else { float a=fb3(vP*.5); diffuseColor.rgb*=.6+.8*a; slH=a*.3; }`;
const metal = (kind, color, metalness, roughness) => radiantMat(new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide }), 'metal', METAL, '', { head: 'uniform float uKind;', uniforms: { uKind: { value: kind } } });
export const LAMP = new THREE.Vector3(-55, 29, -20);

export function buildSurface() {
  const m = radiantMat(new THREE.MeshPhysicalMaterial({ color: 0x6b4428, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }), 'surface', `
    vec3 p=vec3(vP.z*.022+floor(vP.z/46.)*3.7,vP.x*.020+floor(vP.z/46.)*9.,vP.y*.02+floor(vP.z/46.)); vec2 w=grain(p); float q=w.x*.5+w.y*.5, seam=smoothstep(22.7,22.95,abs(fract(vP.z/46.)-.5)*46.); vec3 y=diffuseColor.rgb*mix(.42,1.2,q)*(.7+.6*fb3(p*1.4))*(1.-.6*seam);
    vec2 g=abs(fract(vP.xz/19.+.5)-.5)*19.; float narrow=1.-smoothstep(.35,.55,min(g.x,g.y));
    vec3 s=mix(vec3(.004,.020,.020),vec3(.30,.13,.05),narrow*.7); diffuseColor.rgb=mix(y,s,uM); slH=(w.y*.06+w.x*.03)*(1.-uM); slR=mix(1.2-.35*q,.62,uM);`, `
    vec2 g2=abs(fract(vP.xz/19.+.5)-.5)*19.; float t2=1.-smoothstep(.3,.62,min(g2.x,g2.y)), im=pow(fract((vP.x+vP.z)*.03-uL*.12),9.); slE+=AMBER*t2*uM*(.16+.7*im*(1.-uRush));
    if(uM>.02){ ${MIRROR('uM')} }`, { mirror: true });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(760, 760).rotateX(-Math.PI / 2), m);
  o.receiveShadow = true;
  return o;
}

export function buildDesk(Q) {
  const G = new THREE.Group(), n = Q.low ? 40 : 72, std = (o) => new THREE.MeshStandardMaterial(o), y0 = -1.6;
  const brass = metal(0, 0xa8763a, 1, .34), iron = metal(1, 0x9a9da0, 1, .36), copper = metal(2, 0xc8662c, 1, .3);
  const put = (g, m, x, z, y = y0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    G.add(o);
    return o;
  };
  // lamp: base, neck, shade
  put(new THREE.LatheGeometry(V2([[0, 0], [21, 0], [22, 1], [22, 3], [20.5, 4.4], [12, 6.4], [6, 9], [3.6, 13], [3, 20], [0, 20]]), n), brass, -84, -70);
  const neck = new THREE.CatmullRomCurve3([[-84, 14, -70], [-90, 40, -72], [-84, 60, -50], [-64, 54, -22]].map((p) => new THREE.Vector3(...p)));
  put(new THREE.TubeGeometry(neck, 40, 1.7, 14), brass, 0, 0, 0);
  const shade = new THREE.Group(), qg = new THREE.LatheGeometry(V2([[2.4, 27], [5, 26.6], [6.4, 24], [7, 20], [11, 18.6], [18, 14], [23.4, 6.6], [25, 0], [25.7, -.4], [25.9, .4], [24.2, 7.4], [18.6, 15], [11.4, 19.8], [7.6, 21]]), n);
  const inner = radiantMat(std({ color: 0xe9c48c, metalness: .4, roughness: .5, side: THREE.BackSide }), 'shade', 'float a=fb3(vP*.2); diffuseColor.rgb*=.7+.4*a;', 'slE+=vec3(1.,.56,.20)*(1.-uM)*(.35+1.9*exp(-length(vP-vec3(0.,8.,0.))*.085));');
  const outer = new THREE.Mesh(qg, brass), lining = new THREE.Mesh(new THREE.LatheGeometry(V2([[24.6, .2], [23, 6.6], [17.8, 13.6], [11, 18], [0, 19]]), n), inner);
  outer.castShadow = true;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(5.4, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .74, .42).multiplyScalar(5) }));
  lamp.position.y = 7;
  shade.add(outer, lining, lamp);
  shade.position.copy(LAMP);
  shade.rotation.set(.16, 0, .34);
  G.add(shade);
  // coil of copper wire
  put(prism(circle(10.4, n), [[0, 1.4], [0, 14.6]], { smooth: true, top: false }), copper, 6, -72);
  for (const y of [0, 14.4]) put(prism(circle(14, n), [[.3, 0], [0, .3], [0, 1.4], [.3, 1.7]], { smooth: true }), iron, 6, -72, y0 + y);
  // tool jar
  put(new THREE.LatheGeometry(V2([[0, 0], [14, 0], [14.4, .6], [14.6, 34], [15.2, 34.6], [14.6, 35.2], [13.8, 34.6], [13.6, 2], [0, 2]]), n), iron, 60, -76);
  for (const [x, z, a, b, r, l] of [[-5, 2, .14, .2, 1.1, 62], [2, -4, -.1, -.16, 1.3, 66], [6, 4, .1, -.24, .9, 58], [-1, 5, .2, .08, 1, 60], [-7, -4, -.12, .24, .8, 64]]) {
    const o = put(new THREE.CylinderGeometry(r * .5, r, l, 14).translate(0, l / 2, 0), iron, 60 + x, -76 + z, y0 + 2);
    o.rotation.set(a, 0, b);
  }
  // base and spring of the clamp
  put(prism(roundedBox(34, 26, 2, 4), [[0, 0], [0, 6], [1, 7.4]]), metal(3, 0x2e2b29, .7, .5), 92, -30);
  put(new THREE.CylinderGeometry(1.8, 2.2, 22, 16).translate(0, 17, 0), iron, 80, -30);
  const coilPoints = [];
  for (let i = 0; i <= 240; i++) {
    const a = i / 240 * Math.PI * 2 * 9;
    coilPoints.push(new THREE.Vector3(i / 240 * 40, 6.6 * Math.cos(a), 6.6 * Math.sin(a)));
  }
  const coilSpring = put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPoints), Q.low ? 240 : 420, .95, 9), iron, 79, -30, 24);
  coilSpring.rotation.z = .5;
  // a bowl with brass shavings
  put(new THREE.LatheGeometry(V2([[0, 0], [12, 0], [15.6, 3], [17.4, 9], [18, 13.4], [18.6, 13.8], [18, 14.4], [16.8, 13.4], [15.6, 8], [12, 3.6], [0, 3]]), n), iron, -66, 43);
  const shavings = [], shavingSizes = [[.8, 1.4], [1.6, .5], [.5, 1.2]];
  let u = 5;
  for (let i = 0; i < 150; i++) {
    u = (u * 73 + 41) % 997;
    const r = Math.sqrt(u / 997) * 13, a = i * 2.4, [w, h] = shavingSizes[i % 3];
    shavings.push(new THREE.BoxGeometry(w * 1.6, .5, h).rotateY(i).rotateZ(Math.sin(i) * .6).translate(Math.cos(a) * r, 5.4 + 2.6 * (1 - r / 13) + Math.sin(i * 7) * .4, Math.sin(a) * r));
  }
  put(merge(shavings), brass, -66, 43);
  return G;
}
