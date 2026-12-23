// City models woven from thread: Khiva (Itchan Kala, Kalta Minor), Bukhara (Kalon Minaret), Samarkand (Registan)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern, mulberry32, NOISE } from '../shared/utils.js';

// uv.x = kind * 10 + u;  kind: 0 brick, 1 tiles of Kalta Minor, 2 tiled portal, 3 dome, 4 dark/door, 5 tree, 6 minaret rings, 7 ground
export const COLOR = { brick: 0xbd9264, pale: 0xcfa879, dark: 0xa97f52, door: 0x4a2a14, dome: 0x1b8f9a, blueDome: 0x2a5f9e, leaf: 0x24421c, ground: 0xa98556 };
export class Builder {
  constructor() { this.q = []; }
  add(g, kind, color, x = 0, y = 0, z = 0, ay = 0, hasUv = false) {
    g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (ay) g.rotateY(ay); g.translate(x, y, z); const n = g.attributes.position.count, c = new THREE.Color(color), C = new Float32Array(n * 3), U = g.attributes.uv; 
    for (let i = 0; i < n; i++) { c.toArray(C, i * 3); const u = hasUv || kind === 1 || kind === 6 || kind === 3 ? Math.min(Math.max(U.getX(i), 0), 1) : 0; U.setXY(i, kind * 10 + 2 + u * 4, U.getY(i)); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); this.q.push(g); return this;
  }
  box(w, h, d, kind, color, x, y, z, ay = 0) { return this.add(new THREE.BoxGeometry(w, h, d), kind, color, x, y + h / 2, z, ay); }
  column(r1, r0, h, kind, color, x, y, z, n = 18, opened = false) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n, 1, opened), kind, color, x, y + h / 2, z); }
  lathe(p, kind, color, x, y, z, n = 24) { return this.add(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), n), kind, color, x, y, z); }
  dome(r, kind, color, x, y, z, k = 1.1, ridges = 0) {
    const p = []; for (let i = 0; i <= 10; i++) { const f = i / 10; p.push([Math.max(.0005, r * Math.cos(f * Math.PI / 2) ** .82 * (1 + .1 * Math.sin(f * Math.PI))), f * r * k + r * .16 * f ** 5]); }
    const g = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), ridges ? ridges * 4 : 22);
    if (ridges) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Z = P.getZ(i), a = Math.atan2(Z, X), s = .93 + .07 * Math.abs(Math.cos(a * ridges / 2)) * 1.4; P.setX(i, X * s); P.setZ(i, Z * s); } g.computeVertexNormals(); }
    this.add(g, kind, color, x, y, z); return this.column(.0035, .0035, r * .35, 6, 0xd9a441, x, y + r * k * 1.1, z, 5);
  }
  // portal: a carved arch, a tiled border and a door inside
  portal(w, h, d, x, y, z, ay = 0, kind = 2) {
    const s = new THREE.Shape(), a = w * .27, b = h * .52, t = h * .76; s.moveTo(-w / 2, 0); s.lineTo(-a, 0); s.lineTo(-a, b); s.quadraticCurveTo(-a * .95, t * .93, 0, t); s.quadraticCurveTo(a * .95, t * .93, a, b); s.lineTo(a, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }), P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + .5, Math.abs(N.getZ(i)) > .5 ? P.getY(i) / h : -.2);
    const qo = (g2, tr, r, dx, dy, dz, uvb) => { g2.translate(dx, dy, dz); return this.add(g2, tr, r, x, y, z, ay, uvb); };
    qo(g, kind, COLOR.pale, 0, 0, -d / 2, true); qo(new THREE.BoxGeometry(w * .62, t * 1.02, d * .3), 0, COLOR.dark, 0, t * .51, -d * .33);
    qo(new THREE.BoxGeometry(a * .95, b * .62, d * .2), 4, COLOR.door, 0, b * .31, -d * .12); return qo(new THREE.BoxGeometry(w * 1.03, h * .03, d * 1.1), 0, COLOR.pale, 0, h * 1.012, 0);
  }
  poplar(x, y, z, h, r) { const f = []; for (let i = 0; i <= 7; i++) { const t = i / 7; f.push([Math.max(.001, r * Math.sin(Math.PI * Math.min(1, t * .93 + .07)) ** .7 * (1 - t * .45)), t * h]); } this.column(.006, .008, h * .14, 4, 0x5b3a1e, x, y, z, 5); return this.lathe(f, 5, COLOR.leaf, x, y + h * .08, z, 9); }
  // a row of battlements: from a to b
  battlement(a, b, y, d, step, h) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / step)), ay = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i < n; i++) { const f = (i + .5) / n, w = L / n * .62; const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * .55); s.quadraticCurveTo(w * .42, h, 0, h); s.quadraticCurveTo(-w * .42, h, -w / 2, h * .55); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -d / 2); this.add(g, 0, COLOR.pale, a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f, ay); } return this; }
  merge() { const g = mergeGeometries(this.q); this.q.length = 0; return g; }
}

const TILE = `
  uniform float uLvl; uniform float uHeight;
  vec3 TURQ=vec3(.004,.150,.285), KK=vec3(.012,.07,.24), WHITE=vec3(.70,.68,.58), YA=vec3(.01,.15,.17), SA=vec3(.46,.27,.05);
  // Kalta Minor: wide turquoise bands, white diamond lattices in the middle, a band of script at the top; a: around 0..1, v: height 0..1
  const int BAND_KIND[17]=int[17](0,0,0,0,4,4,0,3,3,2,2,3,0,0,1,0,0);   // from the bottom: turquoise, brown belt, diamond lattices, turquoise, script, turquoise rim
  vec3 shortTower(float a,float v,float ay){ float b=clamp(v,0.,.999)*17., f=fract(b), x=a*36., dx=abs(fract(x)-.5)*2., dy=abs(f-.5)*2., e=.10+ay; int i=int(b), t=BAND_KIND[i], ti=BAND_KIND[max(i-1,0)], ts=BAND_KIND[min(i+1,16)]; vec3 pale=TURQ*1.55, c=TURQ*(.86+.28*step(.5,fract(x*2.+.5*floor(f*4.))));
    if(t==1) c=mix(KK*1.5,WHITE,smoothstep(e,-e,abs(dy-.38-.34*sin(x*3.14159))-.13));
    else if(t==2){ c=mix(SA*.95,WHITE,smoothstep(e,-e,abs(dx+dy-.95)-.15)); c=mix(c,TURQ*1.2,smoothstep(e,-e,dx+dy-.38)); }
    else if(t==3){ c=mix(TURQ,WHITE,smoothstep(e,-e,abs(dx+dy-.95)-.16)); c=mix(c,KK*2.,smoothstep(e,-e,dx+dy-.45)); }
    else if(t==4){ c=mix(TURQ*.9,SA*.8,smoothstep(e,-e,abs(dx+dy-.95)-.3)); }
    else if(t==5) c=mix(KK*1.5,pale,step(.5,fract(x*.5)));
    c=mix(c,KK*.8,max(smoothstep(.09,.0,f)*float(t!=ti),smoothstep(.09,.0,1.-f)*float(t!=ts))*.75); return c; }
  vec3 portalTile(vec2 u){ vec2 d=min(u,1.-u); d.y=1.-u.y; float m=min(min(u.x,1.-u.x),1.-u.y); vec3 c=vec3(.42,.27,.13);
    float ch=smoothstep(.17,.155,m); vec2 k=vec2(u.x*26.,u.y*34.); float r=abs(fract(k.x)-.5)+abs(fract(k.y)-.5); vec3 q=mix(KK*1.5,WHITE,smoothstep(.27,.2,r)); q=mix(q,TURQ*1.8,smoothstep(.1,.05,r)); c=mix(c,q,ch);
    float inner=1.-ch; vec2 g=vec2(u.x*17.,u.y*21.); float s=sin(g.x*3.14159+sin(g.y*2.)*1.2)*sin(g.y*3.14159); vec3 z=mix(KK*1.7,WHITE*.9,smoothstep(.25,.5,abs(s))); z=mix(z,SA,smoothstep(.85,.95,abs(s))); c=mix(c,z,inner); c=mix(c,vec3(.5,.31,.1),smoothstep(.012,.004,abs(m-.165))+smoothstep(.012,.004,abs(m-.02))); return c; }`;

const MODEL_CODE = `
  float kind=floor(vQ.x*.1+.0001), a=clamp((vQ.x-kind*10.-2.)*.25,0.,1.), v=vQ.y; float ch=abs(vNo.z)>abs(vNo.x)? vP.x : vP.z; if(abs(vNo.y)>.7) ch=vP.x;
  float ay=fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z); vec3 c=diffuseColor.rgb;
  // woven brick: rows and wound thread
  float qy=(abs(vNo.y)>.7? vP.z : vP.y)*62., ry=floor(qy), qx=ch*34.+mod(ry,2.)*.5; vec2 f=vec2(fract(qx),fract(qy)); float yq=1.-smoothstep(.25,.9,ay*50.);
  float g=(1.-pow(abs(f.y-.5)*2.,3.))*(1.-pow(abs(f.x-.5)*2.,6.)); g=mix(.66,g,yq); float speck=h13(vec3(floor(qx),ry,3.)); float blotch=fb3(vP*7.);
  if(kind<.5||kind>6.5){ c*=(.62+.46*g)*(.82+.3*mix(.5,speck,yq))*(.72+.56*blotch); slH=g*.0042; slR=1.1; }
  else if(kind<1.5){ c=shortTower(a,v,ay*22.)*(.8+.4*mix(.5,h12(vec2(floor(a*144.),floor(v*68.))),yq)); slH=(sin(v*17.*6.28*4.)*.0011+sin(a*36.*6.28*2.)*.0008)*yq; slR=.55; }
  else if(kind<2.5){ if(v>-.1) c=portalTile(vec2(a,v)); else c*=.62+.46*g; c*=.86+.28*blotch; slH=g*.0012; slR=.62; }
  else if(kind<3.5){ float k=sin(a*6.28*26.)*.5+.5, h=sin(v*3.14159*18.)*.5+.5; c*=.62+.5*mix(.6,k*.6+h*.4,yq); c=mix(c,WHITE,.35*step(.86,h)*yq); slH=k*.0015*yq; slR=.5; }
  else if(kind<4.5){ c*=.6+.5*sin(ch*300.)*yq*.4+.2; slR=.9; }
  else if(kind<5.5){ float n=n3(vP*vec3(70.,46.,70.)); c*=.35+1.35*n; c+=vec3(.05,.045,.0)*smoothstep(.55,.9,n); slH=n*.012; slR=1.25; }
  else { float b=fract(vP.y*13.); vec3 z=mix(c*(.62+.46*g),TURQ*1.7,step(.82,b)*step(.02,vP.y)); c=z*(.8+.36*blotch); slH=g*.003; }
  // shadow at the bottom and the growing edge
  c*=mix(.62,1.,smoothstep(0.,.07,vP.y)); diffuseColor.rgb=c;`;

// uLvl: height of the weaving (in the own units of the model); higher points gather on that row
export function modelMat(uLvl) {
  const VERTEX_HEAD = `uniform float uLvl; ${NOISE.slice(NOISE.indexOf('float h12'), NOISE.indexOf('float n3'))}
    vec3 weaveUp(vec3 p){ float l=uLvl+(h12(floor(p.xz*40.))-.5)*.05*smoothstep(0.,.03,uLvl); l=max(l,0.); return p.y>l && p.y>.012? vec3(p.x,mix(l,p.y,smoothstep(1.4,1.6,uLvl)),p.z) : p; }`;
  const m = pattern(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .78, sheen: .25, sheenColor: new THREE.Color(0xffd9a0), sheenRoughness: .5 }), 'model25', MODEL_CODE, { head: TILE, uniforms: { uLvl, uHeight: { value: 1 } } });
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', () => '#include <common>\n' + VERTEX_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=weaveUp(position);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', () => '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.42,.06)*.34*smoothstep(uLvl-.05,uLvl,vP.y)*step(uLvl,1.4)*step(.015,vP.y);'); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = (sh) => { sh.uniforms.uLvl = uLvl; sh.vertexShader = sh.vertexShader.replace('#include <common>', () => '#include <common>\n' + VERTEX_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=weaveUp(position);'); };
  d.customProgramCacheKey = () => 'model25-shadow'; return { m, d };
}
function finish(Y, height) {
  const uLvl = { value: 0 }, { m, d } = modelMat(uLvl), o = new THREE.Mesh(Y.merge(), m); o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  const G = new THREE.Group(); G.add(o); G.userData = { height, grow(h) { G.visible = h > .004; uLvl.value = h > .995 ? 2 : h * (height + .06); } }; return G;
}

export function khiva() {
  const Y = new Builder(), T = mulberry32(71), H = .25;
  // fortress wall: an elongated polygon, the gate is in the south (+z)
  const wallPoints = [[-.2, .86], [-.62, .74], [-.9, .4], [-.94, -.06], [-.8, -.5], [-.42, -.78], [.08, -.86], [.56, -.74], [.88, -.4], [.95, .06], [.84, .48], [.52, .78], [.2, .86]];
  { const s = new THREE.Shape(wallPoints.map(([x, z]) => new THREE.Vector2(x * 1.07, -z * 1.07))); const g = new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .03, bevelThickness: .014, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); Y.add(g, 7, COLOR.ground, 0, -.008, 0); }
  for (let i = 0; i < wallPoints.length - 1; i++) {
    const a = wallPoints[i], b = wallPoints[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ay = -Math.atan2(b[1] - a[1], b[0] - a[0]), g = new THREE.BoxGeometry(L + .02, H, .1, 1, 1, 1), P = g.attributes.position; for (let k = 0; k < P.count; k++) if (P.getY(k) < 0) P.setZ(k, P.getZ(k) * 1.5); g.computeVertexNormals();
    Y.add(g, 0, COLOR.brick, (a[0] + b[0]) / 2, .02 + H / 2, (a[1] + b[1]) / 2, ay); const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = Math.hypot(mx, mz), k = [mx / l * .035, mz / l * .035];
    Y.battlement([a[0] + k[0], a[1] + k[1]], [b[0] + k[0], b[1] + k[1]], H + .018, .03, .062, .05);
  }
  // half-round towers
  wallPoints.forEach(([x, z], i) => { const large = [1, 2, 4, 6, 8, 10, 11].includes(i), r = large ? .095 : .072, h = large ? H + .09 : H + .03; if (i === 0 || i === 12) return; Y.lathe([[r * 1.28, 0], [r, h * .8], [r * 1.02, h * .82], [r * 1.02, h], [r * .82, h], [r * .82, h - .03], [.001, h - .03]], 0, COLOR.brick, x, .02, z, 16); const n = 9; for (let k = 0; k < n; k++) { const a = k / n * 6.283; Y.box(.032, .04, .02, 0, COLOR.pale, x + Math.sin(a) * r * .92, .02 + h, z + Math.cos(a) * r * .92, a); } });
  // Ota Darvoza gate: brick without tiles, an arched gallery between two tall domed towers
  Y.portal(.34, .33, .13, 0, .02, .9, 0, 0); for (let i = 0; i < 5; i++) Y.box(.03, .045, .008, 4, COLOR.door, (i - 2) * .06, .285, .967); Y.battlement([-.17, .955], [.17, .955], .36, .03, .05, .035); for (const s of [-1, 1]) { Y.lathe([[.082, 0], [.07, .33], [.074, .335], [.074, .35], [.066, .355], [.066, .42], [.071, .425], [.071, .44], [.066, .47], [.045, .505], [.001, .525]], 0, COLOR.brick, s * .225, .02, .88, 14); for (let k = -1; k < 2; k++) Y.box(.022, .045, .012, 4, COLOR.door, s * .225 + Math.sin(k * .8) * .062, .385, .88 + Math.cos(k * .8) * .062, k * .8); }
  // Kalta Minor: thick, short, cut off at the top
  { const x = .33, z = .12, h = 1, r0 = .272, r1 = .19, p = []; for (let i = 0; i <= 16; i++) { const f = i / 16; p.push([r0 + (r1 - r0) * (f * 1.18 - .18 * f * f) + .012 * (1 - f) ** 6, f * h]); }
    Y.add(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 56), 1, 0xffffff, x, .05, z); Y.lathe([[.288, 0], [.288, .035], [.272, .045]], 0, COLOR.pale, x, .02, z, 32);
    Y.lathe([[r1, 0], [r1 + .006, .008], [r1 + .006, .026], [r1 - .022, .03], [r1 - .026, .0], [r1 - .03, -.07], [.001, -.072]], 0, 0x2f8f94, x, .05 + h, z, 40); }
  // the Islam Khoja minaret (taller than Kalta Minor, narrows sharply towards the top) and the Juma minaret
  const minaret = (x, z, h, r) => { Y.lathe([[r, 0], [r * .5, h * .84], [r * .64, h * .87], [r * .64, h * .885], [r * .44, h * .89], [r * .42, h * .97], [r * .54, h * .985], [r * .54, h], [r * .3, h * 1.03], [.001, h * 1.09]], 6, COLOR.pale, x, .02, z, 16); };
  minaret(-.5, -.34, .98, .085); minaret(.02, -.52, .5, .055);
  // mosque and madrasas
  const house = (x, z, w, d, h, ay = 0) => { Y.box(w, h, d, 0, T() > .5 ? COLOR.brick : COLOR.pale, x, .02, z, ay); Y.box(w * 1.05, .014, d * 1.05, 0, COLOR.dark, x, .02 + h, z, ay); if (T() > .35) { const e = new THREE.BoxGeometry(w * .2, h * .5, .008); e.translate((T() - .5) * w * .5, h * .27, d / 2 + .002); Y.add(e, 4, COLOR.door, x, .02, z, ay); } };
  house(-.3, .1, .3, .28, .19); Y.column(.115, .12, .06, 0, COLOR.pale, -.3, .21, .1); Y.dome(.12, 3, 0xb58a58, -.3, .27, .1, .85);
  house(-.12, -.28, .3, .26, .2); Y.column(.1, .1, .09, 6, COLOR.pale, -.12, .22, -.28); Y.dome(.108, 3, 0x17706c, -.12, .31, -.28, 1.05);
  house(.62, -.34, .22, .22, .17); Y.dome(.082, 3, COLOR.dome, .62, .19, -.34, 1.05); Y.portal(.2, .27, .07, -.56, .02, .17, .5); Y.portal(.19, .26, .06, -.28, .02, -.5, .1);
  for (const [x, z, w, d, h, a] of [[-.6, -.06, .18, .16, .13, .2], [-.72, .12, .13, .13, .1, 0], [-.4, .45, .2, .15, .12, .1], [-.16, .5, .16, .13, .1, 0], [-.68, .33, .13, .12, .09, .4], [-.32, -.62, .17, .13, .11, .3], [.24, -.42, .2, .17, .15, 0], [.34, -.62, .15, .12, .1, -.2], [.76, -.02, .13, .2, .13, .1], [.72, .26, .13, .14, .1, -.3], [.2, .52, .18, .13, .1, 0], [.46, .56, .15, .13, .1, -.3], [-.09, .2, .12, .16, .12, 0], [-.05, .0, .13, .12, .16, 0], [.6, -.55, .13, .12, .1, .5], [-.62, -.5, .1, .1, .08, .5]]) house(x, z, w, d, h, a);
  for (const [x, z, h] of [[-.78, -.24, .24], [-.5, .3, .22], [-.46, -.14, .2], [.1, -.7, .25], [.78, -.18, .27], [.66, .42, .22], [.04, .38, .18], [.42, -.4, .24], [-.18, -.42, .2], [.74, .13, .2]]) Y.poplar(x, .02, z, h, .035 + h * .03);
  return finish(Y, 1.12);
}

export function bukhara() {   // domes of the Kalon Minaret, the Kalon mosque and the Mir-i-Arab madrasa
  const Y = new Builder(); Y.column(.34, .355, .02, 7, COLOR.ground, 0, 0, 0, 28);
  const h = .74, x = .05, z = .08; Y.lathe([[.082, 0], [.084, .05], [.076, .055], [.05, h * .8], [.066, h * .84], [.068, h * .86], [.052, h * .865], [.05, h * .95], [.07, h * .985], [.07, h], [.03, h * 1.01], [.014, h * 1.015], [.012, h * 1.045], [.001, h * 1.055]], 0, 0xc99a62, x, .02, z, 24);
  Y.lathe([[.0515, h * .775], [.0508, h * .8]], 0, COLOR.dome, x, .02, z, 24);   // the only turquoise belt: under the lantern
  for (const f of [.12, .28, .44, .6]) { const r = .076 - .026 * (f * h - .055) / (h * .8 - .055); Y.lathe([[r + .0005, f * h], [r + .003, f * h + .006], [r, f * h + .014]], 0, 0xdcb583, x, .02, z, 18); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; Y.box(.012, h * .07, .006, 4, 0x3a2412, x + Math.sin(a) * .0505, .02 + h * .872, z + Math.cos(a) * .0505, a); }
  Y.box(.3, .13, .2, 0, COLOR.brick, -.1, .02, -.16); Y.portal(.19, .29, .06, -.12, .02, -.04); Y.column(.058, .058, .06, 6, COLOR.pale, -.13, .15, -.18); Y.dome(.066, 3, COLOR.dome, -.13, .21, -.18, 1.15);
  Y.box(.13, .11, .2, 0, COLOR.pale, .19, .02, -.08); for (const q of [-.135, -.025]) { Y.column(.036, .036, .045, 6, COLOR.pale, .19, .13, q); Y.dome(.043, 3, COLOR.dome, .19, .175, q, 1.15); } Y.box(.12, .08, .1, 0, COLOR.pale, -.2, .02, .12); Y.box(.1, .07, .09, 0, COLOR.brick, .2, .02, .15);
  Y.poplar(-.08, .02, .2, .15, .03); Y.poplar(.27, .02, .04, .17, .03); return finish(Y, .86);
}

export function samarkand() {   // Registan: Ulugh Beg, Tilla-Kari, Sher-Dor
  const Y = new Builder(); Y.box(.84, .02, .76, 7, COLOR.ground, 0, 0, 0);
  const minaret = (x, z, h) => Y.lathe([[.03, 0], [.022, h * .9], [.036, h * .95], [.036, h], [.001, h * 1.01]], 6, COLOR.pale, x, .02, z, 14);
  Y.box(.42, .13, .16, 0, COLOR.brick, 0, .02, -.26); Y.portal(.2, .25, .08, .02, .02, -.17);
  for (const x of [-.18, -.135, -.09, .135, .175]) for (const y of [.03, .09]) Y.box(.028, .042, .008, 4, COLOR.door, x, y, -.178);   // Tilla-Kari: two storeys of cell arches
  Y.column(.062, .062, .07, 6, COLOR.pale, -.13, .15, -.27); Y.dome(.074, 3, COLOR.dome, -.13, .22, -.27, 1.1, 0); minaret(-.22, -.18, .22); minaret(.22, -.18, .22);
  for (const s of [-1, 1]) { Y.box(.16, .15, .4, 0, COLOR.pale, s * .33, .02, .02); Y.portal(.28, .36, .08, s * .25, .02, .04, -s * Math.PI / 2); minaret(s * .25, .25, .4); minaret(s * .25, -.13, .36); }
  for (const z of [-.08, .15]) { Y.column(.042, .042, .06, 6, COLOR.pale, .34, .17, z); Y.dome(.053, 3, COLOR.dome, .34, .23, z, 1.2, 12); }
  Y.column(.036, .036, .04, 6, COLOR.pale, -.34, .17, .16); Y.dome(.042, 0, COLOR.brick, -.34, .21, .16, .9);   // on Ulugh Beg the dome is brick, without tiles
  Y.box(.2, .006, .2, 0, 0xc9a878, 0, .02, .06); return finish(Y, .47);
}
