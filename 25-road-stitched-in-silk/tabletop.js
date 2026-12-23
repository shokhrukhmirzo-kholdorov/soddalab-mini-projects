// The table, the things around it (spool of thread, copper lamp) and the felt cover of the pocket book
import * as THREE from 'three';
import { pattern, Rope } from '../shared/utils.js';
import { threadGeo } from './silk.js';
import { CLOTH } from './geo.js';

export function table() {
  const g = new THREE.PlaneGeometry(70, 50); g.rotateX(-Math.PI / 2);
  const m = pattern(new THREE.MeshPhysicalMaterial({ color: 0x4a2312, roughness: .46, clearcoat: .35, clearcoatRoughness: .3 }), 'table25', `
    vec2 p=vP.xz; float t=floor(p.y/3.1), sh=h12(vec2(t,4.))*20.; float yr=fract(p.y/3.1); vec3 q=vec3(p.x*.13+sh,(p.y)*1.15,sh); float e=fb3(q*vec3(1.4,1.2,1.)); float grain=sin((p.y*1.6+e*5.5+sh)*7.)*.5+.5; float tl=n3(vec3(p.x*2.2,p.y*58.,t))*.6+n3(vec3(p.x*5.,p.y*140.,t+3.))*.4;
    float yq=1.-smoothstep(.02,.09,fwidth(p.y)); tl=mix(.5,tl,yq); vec3 c=mix(vec3(.040,.014,.006),vec3(.185,.076,.028),grain*.5+tl*.5); c*=.72+.6*h12(vec2(t,1.)); c*=mix(.25,1.,smoothstep(0.,.012,min(yr,1.-yr))); 
    // lattice shadow that falls from the window
    vec2 g=mat2(.86,-.5,.5,.86)*(p-vec2(5.5,-7.))*.85; float pn=smoothstep(.16,.34,abs(sin(g.x*1.9+.5*sin(g.y*.7)))*abs(sin(g.y*1.4+.8*sin(g.x*.5))))*smoothstep(5.,.5,length((p-vec2(6.,-7.))*vec2(.55,1.))); c*=1.+1.1*pn; diffuseColor.rgb=c; slH=tl*.0035+grain*.002; slR=1.25-.4*tl;`);
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
const copper = (name, code = '') => pattern(new THREE.MeshStandardMaterial({ color: 0xb98235, metalness: 1, roughness: .34, side: THREE.DoubleSide }), 'copper25' + name, `float a=fb3(vP*6.), n=n3(vP*30.); diffuseColor.rgb*=.5+.75*a; slR=.8+.7*n; slH=n*.002; ${code}`);

export function spool() {
  const G = new THREE.Group(), m = copper('g', `float r=sin(vQ.x*6.28*22.); slH+=r*.004*step(.5,abs(vP.y)); diffuseColor.rgb*=.8+.2*r;`), flange = [[.001, 1.02], [.12, 1.0], [.16, .95], [.3, .93], [.46, .86], [.5, .8], [.5, .74], [.46, .7], [.3, .66], [.26, .6]];
  for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.LatheGeometry(flange.map(([a, y]) => new THREE.Vector2(a, y * s)), 40), m); b.castShadow = true; G.add(b); }
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, 1.34, 40, 40, true), pattern(new THREE.MeshPhysicalMaterial({ color: 0x0b6d6b, roughness: .45, sheen: .6, sheenColor: new THREE.Color(0x66e0d0) }), 'spool25', `float s=sin((vP.y*24.+vQ.x)*6.283)*.5+.5, d=n3(vec3(vQ.x*60.,vP.y*24.,1.)); diffuseColor.rgb*=.3+.9*s*(.7+.5*d); slH=s*.014;`)); thread.castShadow = true; G.add(thread); return G;
}
export function lamp() {   // carved copper bowl
  const p = [[.9, 0], [1.0, .04], [.95, .14], [.86, .2], [1.0, .5], [1.35, .95], [1.5, 1.4], [1.44, 1.9], [1.2, 2.3], [1.24, 2.36], [1.1, 2.42]];
  const m = copper('c', `float k=smoothstep(.3,.42,vQ.y)*smoothstep(.95,.85,vQ.y); vec2 q=vec2(vQ.x*22.,vQ.y*9.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; float d=abs(f.x)*1.2+abs(f.y); float t=k*smoothstep(.36,.31,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.005,.002),t); slH+=k*smoothstep(.31,.42,d)*.02; slR=mix(slR,3.,t);`);
  const o = new THREE.Mesh(new THREE.LatheGeometry(new THREE.CatmullRomCurve3(p.map(([a, b]) => new THREE.Vector3(a, b, 0))).getPoints(50).map((v) => new THREE.Vector2(v.x, v.y)), 72), m); o.castShadow = o.receiveShadow = true; return o;
}
const profile = (x) => .52 * (1 - Math.exp(-x / .42)) - .0045 * x * x;

export function cover() {
  const G = new THREE.Group(), w = CLOTH.weaveX + .26, h = CLOTH.weaveZ + .24;
  const sh = new THREE.Shape(), r = .34; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelSize: .06, bevelThickness: .05, bevelSegments: 4, curveSegments: 8 }); g.rotateX(-Math.PI / 2);
  const felt = pattern(new THREE.MeshPhysicalMaterial({ color: 0x0b2350, roughness: .9, sheen: 1, sheenRoughness: .35, sheenColor: new THREE.Color(0x5f8fe0) }), 'felt25', `float n=n3(vP*vec3(52.,52.,52.)), m=fb3(vP*5.); diffuseColor.rgb*=.45+.9*n*(.6+.7*m); slH=n*.012;`);
  const a = new THREE.Mesh(g, felt); a.position.y = .05; a.castShadow = a.receiveShadow = true; G.add(a);
  // stack of pages: the top is curved like the map
  const q = new THREE.Shape(), W = CLOTH.weaveX - .1, B = .16; q.moveTo(.02, B); for (let i = 0; i <= 40; i++) { const x = .02 + (W - .02) * (i / 40) ** 1.6; q.lineTo(x, B + .02 + profile(x)); } q.lineTo(W + .04, B); q.closePath();
  const vg = new THREE.ExtrudeGeometry(q, { depth: CLOTH.weaveZ * 2 - .24, bevelEnabled: false, curveSegments: 2 }); vg.translate(0, 0, -CLOTH.weaveZ + .12);
  const vm = pattern(new THREE.MeshPhysicalMaterial({ color: 0xc9a262, roughness: .6, side: THREE.DoubleSide }), 'page25', `float x=abs(vP.x), t=(vP.y-.16)/max(.03,.52*(1.-exp(-x/.42))), k=sin(t*6.283*15.)*.5+.5, yq=1.-smoothstep(.1,.5,fwidth(t)*15.); k=mix(.6,k,yq); diffuseColor.rgb=mix(vec3(.30,.17,.05),vec3(.78,.55,.26),k)*(.85+.3*n3(vP*vec3(2.,90.,2.))); slH=k*.004;`);
  for (const s of [1, -1]) { const v = new THREE.Mesh(vg, vm); v.scale.x = s; v.castShadow = v.receiveShadow = true; G.add(v); }
  // edge of the cover: gold thread, a clasp
  const ch = [], n = 26; const W2 = w - .06, H2 = h - .06; for (let i = 0; i <= n; i++) ch.push([-W2 + 2 * W2 * i / n, -H2]); for (let i = 1; i <= n; i++) ch.push([W2, -H2 + 2 * H2 * i / n]); for (let i = 1; i <= n; i++) ch.push([W2 - 2 * W2 * i / n, H2]); for (let i = 1; i <= n; i++) ch.push([-W2, H2 - 2 * H2 * i / n]);
  const om = pattern(new THREE.MeshStandardMaterial({ color: 0xe0a03a, metalness: .85, roughness: .36 }), 'edge25', `float s=fract(vQ.x*2.+vQ.y), b=mix(.64,sin(s*3.14159),1.-smoothstep(.25,.8,fwidth(vQ.y))); diffuseColor.rgb*=.28+.95*b; slH=b*.01;`);
  const c = new THREE.Mesh(threadGeo([{ p: ch, r: .05, smooth: false }], { pitch: .12, step: .09 }), om); c.position.y = .2; c.castShadow = true; G.add(c);
  const im = copper('i', `float r=length(vec2(vP.z,vP.x-.2)*3.4); float g=smoothstep(.1,.0,abs(r-.55-.2*cos(atan(vP.z,vP.x-.2)*6.))); slH+=g*.03; diffuseColor.rgb*=.75+.5*g;`);
  const is = new THREE.Shape(); is.moveTo(-.55, -.5); is.lineTo(.35, -.42); is.quadraticCurveTo(.62, 0, .35, .42); is.lineTo(-.55, .5); is.closePath(); const ig = new THREE.ExtrudeGeometry(is, { depth: .07, bevelEnabled: true, bevelSize: .04, bevelThickness: .035, bevelSegments: 3, curveSegments: 14 }); ig.rotateX(-Math.PI / 2); const i = new THREE.Mesh(ig, im); i.position.set(w + .1, .26, 0); i.castShadow = true; G.add(i);
  return G;
}
export const buildGreenThread = () => { const o = new Rope(pattern(new THREE.MeshPhysicalMaterial({ color: 0x0f8a86, roughness: .5, sheen: .6, sheenColor: new THREE.Color(0x77e8dc) }), 'greenThread25', `float s=fract(vQ.x*2.+vQ.y*8.), b=sin(s*3.14159); diffuseColor.rgb*=.25+1.0*b; slH=b*.012;`), .035, 90, 7); return o; };
