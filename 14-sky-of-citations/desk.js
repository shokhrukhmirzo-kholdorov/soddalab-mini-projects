// The library desk and the things on it: lamps, a small armillary sphere, a globe, books, a compass
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, wood, mulberry32 } from '../shared/utils.js';

export const brassMat = (color = 0xc08a3a, r = .26) => pattern(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r, envMapIntensity: 1.1 }), 'brass14', `
  float a=fb3(vP*6.), b=n3(vP*60.); diffuseColor.rgb*=mix(.62,1.12,smoothstep(.25,.6,a)); slR=mix(1.9,.85,smoothstep(.22,.6,a)); slH=b*.0012+a*.004;`);
export const lathe = (p, n = 40) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

export function leatherRaised() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x14382b, roughness: .42, clearcoat: .55, clearcoatRoughness: .3 });
  return pattern(m, 'deskLeather', `
    float d=crack(vec3(vP.x,0.,vP.z)*13.), c=smoothstep(0.,.3,d), g=fb3(vec3(vP.x,0.,vP.z)*1.1), g2=fb3(vec3(vP.x*3.,2.,vP.z*3.));
    diffuseColor.rgb*=(.55+.75*g)*(.86+.2*c)*(.8+.35*g2); slR=.75+.75*g2; slH=c*.0045/(1.+70.*fwidth(vP.z))+g2*.008;
    vec2 e=vec2(6.45,4.55)-abs(vec2(vP.x,vP.z)); float q=min(e.x,e.y), n=smoothstep(.016,.006,abs(q-.30))+smoothstep(.010,.004,abs(q-.38))+smoothstep(.010,.004,abs(q-.60));
    float s=max(e.x,e.y)*0.; float w=(abs(q-.49)<.075)?smoothstep(.02,.008,abs(length(vec2(fract((e.x<e.y?vP.z:vP.x)*4.)-.5,(q-.49)*4.))-.24)*.25):0.;
    n=clamp(n+w,0.,1.)*(.55+.6*g2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.45,.15),n); slR=mix(slR,.6,n);`);
}

function lamp(brass) {
  const G = new THREE.Group(), place = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = true; G.add(o); return o; };
  place(lathe([[0, 0], [.56, 0], [.58, .03], [.56, .07], [.48, .09], [.46, .13], [.36, .16], [.20, .20], [.13, .28], [.12, .34], [.17, .37], [.17, .41], [.105, .45], [.10, 1.0], [.105, 1.5], [.16, 1.55], [.16, 1.6], [.10, 1.66], [.09, 2.0], [.15, 2.06], [.12, 2.12], [.04, 2.2]], 48), brass);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xb89c74, roughness: .5, side: THREE.DoubleSide, clearcoat: .5 });
  pattern(glass, 'lampshade', `
    float a=atan(vP.z,vP.x), q=abs(sin(a*12.)), h=clamp((vP.y)/.78,0.,1.); slH=q*.02; diffuseColor.rgb*=.8+.2*q;
    float yo=exp(-pow((h-.34)*2.3,2.)); totalEmissiveRadiance=vec3(1.,.58,.25)*(.12+.52*yo)*(.74+.26*q)*mix(1.,.45,h);`);
  const ab = place(lathe([[1.22, 0], [1.235, .03], [1.20, .10], [1.13, .25], [.98, .43], [.76, .59], [.48, .71], [.20, .775], [.10, .785]], 96), glass, 1.92);
  ab.castShadow = false;
  place(lathe([[1.215, -.012], [1.25, 0], [1.25, .035], [1.215, .045]], 72), brass, 1.92);
  place(lathe([[.16, 0], [.13, .05], [.05, .08], [.045, .12], [.085, .16], [.075, .22], [.03, .27], [0, .28]], 24), brass, 2.69);
  const l = place(new THREE.SphereGeometry(.14, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .7, .38).multiplyScalar(5) }), 2.14);
  l.castShadow = false;
  const ray = new THREE.PointLight(0xffb469, 26, 11, 1.7); ray.position.y = 1.98; G.add(ray); G.userData.ray = ray; return G;
}
export function armillary(R, brass, n = 72) {
  const G = new THREE.Group(), q = new THREE.Group(), T = (r, e, h, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, h, n, 1, true), i = new THREE.CylinderGeometry(r - e, r - e, h, n, 1, true); const m = new THREE.Mesh(new THREE.TorusGeometry(r, e, 8, n), brass); m.scale.z = h; m.rotation.set(x, y, z); m.castShadow = true; q.add(m); g.dispose(); i.dispose(); return m; };
  T(R, R * .028, 1.8, 0, 0, 0); T(R * .97, R * .022, 2.4, Math.PI / 2, 0, 0); T(R * .94, R * .024, 2, 0, Math.PI / 2, 0);
  T(R * .91, R * .022, 3.4, 1.16, .2, 0); T(R * .72, R * .018, 1.6, .6, .9, 0); T(R * .55, R * .016, 1.6, 1.9, .3, .4);
  T(R * .97, R * .016, 1.4, 0, Math.PI / 4, 0);
  const kernel = new THREE.Mesh(new THREE.SphereGeometry(R * .15, 28, 20), brass), white = new THREE.Mesh(new THREE.CylinderGeometry(R * .014, R * .014, R * 2.3, 10), brass);
  white.rotation.z = .41; kernel.castShadow = white.castShadow = true; q.add(kernel, white);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(R * .045, 14, 10), brass); o.position.set(-s * Math.sin(.41) * R * 1.15, s * Math.cos(.41) * R * 1.15, 0); q.add(o); }
  G.add(q); G.userData.inside = q; return G;
}
function globeMap(brass) {
  const G = new THREE.Group(), ground = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .4, clearcoat: .7, clearcoatRoughness: .2 });
  pattern(ground, 'globeMap', `vec3 p=normalize(vP); float a=fb3(p*2.3+3.7)+.35*fb3(p*6.), q=smoothstep(.62,.66,a), ch=1.-smoothstep(.0,.02,abs(a-.64)); float la=abs(fract(asin(p.y)*5.73)-.5), lo=abs(fract(atan(p.z,p.x)*3.8197)-.5);
    float t=max(smoothstep(.475,.49,la),smoothstep(.475,.49,lo)); diffuseColor.rgb=mix(vec3(.55,.50,.36),mix(vec3(.62,.42,.20),vec3(.50,.47,.24),fb3(p*4.)),q)*(.75+.4*n3(p*14.)); diffuseColor.rgb*=1.-.45*ch; diffuseColor.rgb*=1.-.28*t;`);
  const s = new THREE.Mesh(new THREE.SphereGeometry(.62, 48, 32), ground); s.position.y = 1.16; s.rotation.z = -.41; s.castShadow = true; G.add(s);
  G.userData.ball = s;
  const h = new THREE.Mesh(new THREE.TorusGeometry(.70, .028, 10, 64), brass); h.position.y = 1.16; h.castShadow = true; G.add(h);
  const o = new THREE.Mesh(lathe([[0, 0], [.42, 0], [.43, .04], [.36, .08], [.15, .12], [.08, .2], [.11, .28], [.06, .34], [.055, .46], [0, .47]], 40), brass);
  o.castShadow = true; G.add(o); return G;
}
export function landscapeBook(breadth, tallness, thick, color, brass) {
  const G = new THREE.Group(), m = pattern(new THREE.MeshPhysicalMaterial({ color, roughness: .5, clearcoat: .25, clearcoatRoughness: .4 }), 'oldLeather', 'float c=smoothstep(0.,.3,crack(vP*20.)), g=fb3(vP*4.); diffuseColor.rgb*=(.6+.5*c)*(.6+.8*g); slH=c*.006;');
  const s = pattern(new THREE.MeshStandardMaterial({ color: 0xcdb58a, roughness: .8 }), 'oldPage', 'diffuseColor.rgb*=.55+.6*n3(vec3(vP.y*170.,vP.x*2.,vP.z*2.));'), q = (g, mt, x, y, z) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); };
  const M = new RoundedBoxGeometry(breadth, .045, tallness, 2, .018); q(M, m, 0, .0225, 0); q(M, m, 0, thick - .0225, 0);
  q(new THREE.BoxGeometry(breadth - .1, thick - .09, tallness - .1), s, .0, thick / 2, 0);
  const u = new THREE.CylinderGeometry(thick / 2, thick / 2, tallness, 20, 1, false, 0, Math.PI); u.rotateX(Math.PI / 2); u.rotateZ(Math.PI / 2);
  u.scale(.45, 1, 1); q(u, m, breadth / 2 - .01, thick / 2, 0);
  for (const z of [-.33, 0, .33]) { const h = new THREE.Mesh(new THREE.BoxGeometry(.014, thick * .7, .02), brass); h.position.set(breadth / 2 + thick * .215, thick / 2, z * tallness); G.add(h); } return G;
}

export function buildDesk() {
  const G = new THREE.Group(), brass = brassMat(), top = new THREE.Mesh(new THREE.BoxGeometry(12.9, .2, 9.1, 1, 1, 1), leatherRaised());
  top.position.y = -.1; top.receiveShadow = true; G.add(top);
  const oil = wood(0x4a2a17, 'x', { density: .9, snow: .4, r: .4, lacquer: .7 }), woodZ = wood(0x4a2a17, 'z', { density: .9, snow: .4, r: .4, lacquer: .7 });
  const q = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  for (const s of [-1, 1]) {
    q(new RoundedBoxGeometry(13.6, .24, .32, 3, .07), oil, 0, -.1, s * 4.7); q(new RoundedBoxGeometry(.32, .24, 9.7, 3, .07), woodZ, s * 6.6, -.1, 0);
    q(new RoundedBoxGeometry(13.0, .03, .045, 2, .012), brass, 0, .012, s * 4.545);
    q(new RoundedBoxGeometry(.045, .03, 9.1, 2, .012), brass, s * 6.455, .012, 0);
    q(new RoundedBoxGeometry(13.62, .06, .04, 2, .015), brass, 0, -.1, s * 4.868);
  }
  q(new THREE.BoxGeometry(12.8, 2.6, 8.8), oil, 0, -1.55, 0);
  const lamps = [-1, 1].map((s) => { const l = lamp(brass); l.position.set(s * 4.35, 0, -1.7); G.add(l); return l; });
  const armillaryModel = armillary(.72, brass, 64); armillaryModel.position.set(-4.75, 1.32, .55); G.add(armillaryModel);
  const stand = new THREE.Mesh(lathe([[0, 0], [.40, 0], [.41, .04], [.30, .09], [.12, .14], [.07, .22], [.12, .30], [.06, .36], [.05, .60], [0, .60]], 36), brass);
  stand.position.set(-4.75, .24, .55); stand.castShadow = true; G.add(stand);
  const r = mulberry32(5), binding = (x, y, z, e, b, h, c, a) => { const k = landscapeBook(e, b, h, c, brass); k.position.set(x, y, z); k.rotation.y = a; G.add(k); };
  binding(-4.75, 0, .55, 1.25, 1.05, .24, 0x4a1c14, .1); binding(-4.72, 0, 2.55, 1.35, 1.75, .27, 0x4b1a12, .12);
  binding(-4.80, .27, 2.5, 1.2, 1.6, .22, 0x2f1a12, -.06); binding(-3.65, 0, -2.9, 1.2, 1.0, .2, 0x3a1f14, .5);
  binding(4.9, 0, -3.4, 1.4, 1.1, .26, 0x1d3328, -.3);
  const globeModel = globeMap(brass); globeModel.position.set(4.75, 0, .7); G.add(globeModel);
  const compass = new THREE.Group(); compass.position.set(4.35, 0, 2.55); G.add(compass);
  const kq = new THREE.Mesh(lathe([[0, 0], [.42, 0], [.44, .03], [.44, .12], [.41, .15], [.385, .14], [.38, .09], [0, .085]], 48), brass);
  kq.castShadow = true; compass.add(kq);
  const ky = new THREE.Mesh(new THREE.CircleGeometry(.375, 48), pattern(new THREE.MeshPhysicalMaterial({ color: 0xe9dcc0, roughness: .4, clearcoat: 1, clearcoatRoughness: .05 }), 'compass', 'float r=length(vP.xy)/.375,a=atan(vP.y,vP.x); float g=abs(cos(a*2.)); float y=step(r,.30+.45*pow(g,14.)); float c=step(.82,r)*step(.8,abs(sin(a*18.)))+smoothstep(.015,.005,abs(r-.8)); diffuseColor.rgb*=1.-.75*max(y*.8,min(c,1.));'));
  ky.rotation.x = -Math.PI / 2; ky.position.y = .092; compass.add(ky);
  const needle = new THREE.Mesh(new THREE.ConeGeometry(.02, .3, 4), new THREE.MeshStandardMaterial({ color: 0x8c1d12, roughness: .3, metalness: .4 }));
  needle.rotation.set(Math.PI / 2, 0, .6); needle.position.set(.04, .115, -.1); compass.add(needle); void r;
  return { G, brass, lamps, armillaryModel, globeModel, needle };
}
