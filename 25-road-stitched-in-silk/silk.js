// The silk map: weave, ikat border, medallions and raised embroidery threads
import * as THREE from 'three';
import { pattern, mulberry32 } from '../shared/utils.js';
import { followCloth, shadowOf } from './fold.js';
import { CLOTH, edgeZ, innerZ, innerX, BORDER, AMUDARYA, PLACE } from './geo.js';

// page of the book: half size of the frame, width of the corner pattern, shape of the edge
const PAGE = { x: '5.66', z: '3.52', a: '3.05', b: '2.2', p: '.78', t: '.085' };
const SILK_GLSL = `
uniform vec4 uRuffle;
float chZ(float x){ return ${CLOTH.z}+.42*pow(max(0.,1.-abs(x)/1.7),1.55); }
float iZ(float x){ return 3.22-.5*pow(max(0.,1.-abs(x)/1.9),1.55)+.16*pow(max(0.,1.-abs(abs(x)-5.3)/1.1),1.55); }
vec3 CREAM=vec3(.475,.425,.370), BLUE=vec3(.008,.035,.12), BLUE2=vec3(.012,.062,.20), OCHRE=vec3(.44,.19,.022);
// ikat: diamonds with jagged edges, shifted along the vertical threads
vec3 ikat(vec2 p,float fw){ float thread=floor(p.x*46.), jon=1.-smoothstep(.5,1.6,fw*46.);
  float j=(h12(vec2(thread,3.7))-.5)*.17+(h12(vec2(floor(thread/3.),9.1))-.5)*.14; float y=p.y+j*mix(.35,1.,jon);
  float c=p.x/1.16, a=abs(fract(c)-.5)*2.; a=floor(a*9.+.5)/9.; float d=a*.62+abs(y)*1.05, k=.018+fw*1.4;
  vec3 r=OCHRE; r=mix(r,CREAM*1.2,smoothstep(.2-k,.2+k,d)); r=mix(r,BLUE2,smoothstep(.3-k,.3+k,d)); r=mix(r,CREAM*1.2,smoothstep(.58-k,.58+k,d)); r=mix(r,OCHRE,smoothstep(.68-k,.68+k,d)); r=mix(r,CREAM*1.2,smoothstep(.86-k,.86+k,d)); r=mix(r,BLUE2,smoothstep(.94-k,.94+k,d));
  return r*(.8+.4*mix(.5,h12(vec2(thread,floor(p.y*5.+j*20.))),jon)); }
float leaf(vec2 p,float ug,float R,float w){ float c=cos(ug),s=sin(ug); p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); float t=clamp(p.y/R,0.,1.); float e=w*sin(3.14159*pow(t,.72)); return max(abs(p.x)-e,max(-p.y,p.y-R)); }
vec4 flower(vec2 p){ float d=9.,q=9.; for(int i=0;i<7;i++){ float u=(float(i)-3.)*.5; float L=.56-.035*abs(float(i)-3.); d=min(d,leaf(p,u,L,.085)); q=min(q,leaf(p-vec2(-sin(u),cos(u))*.06,u,L*.7,.035)); }
  d=min(d,length(p)-.1); float e=fwidth(p.x)+.004; vec3 r=mix(CREAM*1.2,OCHRE*1.15,smoothstep(e,-e,d+.028)); r=mix(r,BLUE2,smoothstep(e,-e,q)); return vec4(r,smoothstep(e,-e,d)); }
// corner of a book page: a blue field with a carved edge, golden twig and leaves on it (q: |x|,|z|)
vec4 pageOrnament(vec2 q){ vec2 w=vec2(${PAGE.x},${PAGE.z})-q; if(min(w.x,w.y)<0.) return vec4(0.);
  float a=w.x/${PAGE.a}, b=w.y/${PAGE.b}, r=pow(pow(a,${PAGE.p})+pow(b,${PAGE.p}),1./${PAGE.p}), th=atan(pow(b,${PAGE.p}*.5),pow(a,${PAGE.p}*.5));
  if(r>1.+${PAGE.t}*cos(th*8.)) return vec4(0.);
  float d=9., qo=9.; for(int i=0;i<9;i++){ float k=float(i), s=mod(k,2.)*2.-1., L=.36-.018*k;
    vec2 g=vec2(.80+k*.215,.36+.035*s), o=w-g; d=min(d,leaf(o,-1.1+s*.85,L,.085)); qo=min(qo,leaf(o,-1.1+s*.85,L*.68,.03)); 
    if(i<6){ g=vec2(.36+.035*s,.80+k*.215); o=(w-g).yx; d=min(d,leaf(o,-1.1+s*.85,L,.085)); qo=min(qo,leaf(o,-1.1+s*.85,L*.68,.03)); } }
  d=min(d,min(max(abs(w.y-.36+.04*sin(w.x*14.6))-.014,max(.5-w.x,w.x-2.75)),max(abs(w.x-.36+.04*sin(w.y*14.6))-.014,max(.5-w.y,w.y-1.95))));
  vec2 m=mat2(.7071,-.7071,.7071,.7071)*(w-.36); d=min(d,min(leaf(m,0.,.5,.13),min(leaf(m,.75,.36,.09),leaf(m,-.75,.36,.09)))); qo=min(qo,leaf(m,0.,.36,.05));
  float e=fwidth(w.x)+.006; vec3 c=mix(vec3(.010,.050,.150),OCHRE*1.25+vec3(.12,.10,.05),smoothstep(e,-e,d)); return vec4(mix(c,CREAM*1.25,smoothstep(e,-e,qo)),1.); }`;

const CODE = `
  vec2 p=vP.xz; float fw=max(fwidth(p.x),fwidth(p.y)); vec3 c; float thread=1.;
  bool front=gl_FrontFacing;
  // weave: warp and weft, coarse silk slubs
  vec2 q=p*58.; float gx=floor(q.x), gy=floor(q.y), checker=mod(gx+gy,2.), fine=1.-smoothstep(.15,.5,fw*58.);
  vec2 u=abs(fract(q)-.5)*2.; float warp=1.-u.x*u.x, weft=1.-u.y*u.y; float w=mix(weft,warp,checker);
  float slub=n3(vec3(p.x*1.2,p.y*34.,2.))*.6+n3(vec3(p.x*30.,p.y*1.1,5.))*.4;
  float speck=mix(.5,h12(vec2(gx,gy)),fine);
  // satin wrinkles: soft waves in one direction, the light slides along them
  vec2 bq=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8); float turn=n3(vec3(bq.x*.55+1.6*n3(vec3(p*.5,1.)),bq.y*1.7,4.)), turn2=n3(vec3(bq.x*1.3,bq.y*4.4+2.4*turn,9.));
  float wrinkle=turn*.7+.3*sin(bq.y*5.2+3.*turn+1.1*sin(bq.x*1.1));
  vec3 base=CREAM*(.93+.12*slub)*(.93+.14*n3(vec3(p*1.3,8.)));
  float border, zz=abs(p.y), xx=abs(p.x);
  if(front){
    float dx=xx-${innerX.toFixed(3)}, dz=zz-iZ(p.x); border=max(dx,dz);
    float outerEdge=max(xx-${(CLOTH.x - .17).toFixed(3)},zz-(chZ(p.x)-.17));
    c=base;
    if(border>0.){ vec2 a=dx>0.&&(dx>dz||zz<iZ(5.3)) ? vec2(p.y+.58,xx-5.82) : vec2(p.x+.58,zz-3.68); vec3 r=ikat(a,fw); 
      if(xx<1.75&&dz>0.){ float o=zz-iZ(p.x); float limit=.5*pow(max(0.,1.-xx/1.55),.8); vec2 g=vec2(p.x,zz-iZ(p.x)-.0); 
        float medal=(xx/1.5+abs(zz-3.68)/1.0); if(medal<1.){ r=BLUE2*(.8+.4*slub); vec4 m=flower(vec2(p.x,(zz-3.24)*1.)); r=mix(r,m.rgb,m.a); vec4 m2=flower(vec2(abs(p.x)-.62,zz-3.42)*2.1); r=mix(r,m2.rgb,m2.a*(1.-m.a)); } }
      if(outerEdge>0.) r=BLUE*(1.1+.5*slub);
      // in the book the border turns stitch by stitch into the page pattern
      float al=smoothstep(-.12,.12,uRuffle.z*1.24-.12-h12(floor(p*vec2(26.,20.)))); vec3 kv=base; float ki=1.;
      vec4 bz=pageOrnament(abs(p)); if(bz.a>.5){ kv=bz.rgb*(.8+.4*slub); ki=0.; }
      c=mix(r,kv,al); thread=al*ki; }
    else if(uRuffle.z>.001){ vec4 bz=pageOrnament(abs(p)); float al=smoothstep(-.12,.12,uRuffle.z*1.24-.12-h12(floor(p*vec2(26.,20.)))); if(bz.a>.5){ c=mix(c,bz.rgb*(.8+.4*slub),al); thread=1.-al; } }
  } else {
    // the back: the top cover when folded
    c=base*1.02; float o=step(1.28,p.x)*step(p.x,2.4); if(o>.5&&p.y>0.){ c=ikat(vec2(p.y+.3,p.x-1.78),fw); thread=0.; }
    if(p.y<1.2||p.y>4.0) { c=mix(c,ikat(vec2(p.x,zz-3.7),fw),step(3.3,zz)); }
  }
  // embroidery stitches: tiny lines in one direction
  float sat=sin((thread<.5? p.x*1.+p.y*.35 : 0.)*300.); 
  float density=mix(.62,w,fine);
  c*=thread>.5? .84+.2*density : mix(1.,.78+.3*(sat*.5+.5),fine);
  c*=.97+.06*speck; diffuseColor.rgb=c;
  slH=(thread>.5? w*.0021+slub*.0012 : sat*.0016+.004*slub)*fine+slub*.0004*(1.-fine)+(wrinkle*.10+turn2*.026)*mix(.45,1.,step(.5,thread));
  slR=thread>.5? 1.08-.22*density : 1.35+.1*sat;`;

export function silkMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .33, ior: 2.2, anisotropy: .85, anisotropyRotation: .5, sheen: .7, sheenRoughness: .3, sheenColor: new THREE.Color(0xfff2e2), side: THREE.DoubleSide, envMapIntensity: .9 });
  return followCloth(pattern(m, 'silk25', CODE, { head: SILK_GLSL }));
}
export function buildSilk(lite) {
  const nx = lite ? 170 : 250, nz = lite ? 116 : 170, g = new THREE.PlaneGeometry(2, 2, nx, nz), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) * CLOTH.x, z = -P.getY(i); const X = x * (1 + .012 * Math.cos(z * 9)); P.setXYZ(i, X, 0, z * edgeZ(x)); N.setXYZ(i, 0, 1, 0); }
  const m = shadowOf(new THREE.Mesh(g, silkMat())); m.castShadow = m.receiveShadow = true; return m;
}

// ---------- threads: a wound tube lying on the cloth ----------
export function threadMat(color, name, { metal = .85, r = .34, shine = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: r });
  if (shine) { m.emissive.set(0xffffff); }
  pattern(m, 'ip25' + name, `
    float s=fract(vQ.x*2.+vQ.y), fv=fwidth(vQ.y), yq=1.-smoothstep(.25,.8,fv); float b=mix(.64,sin(s*3.14159),yq), t=sin((vQ.x*2.+vQ.y)*6.28318*5.)*yq;
    diffuseColor.rgb*=.34+.95*b+.08*t; slH=b*.0075+t*.0008; slR=1.35-.5*b;`, shine ? { uniforms: shine, head: 'uniform vec4 uGlow; uniform float uLen;' } : {});
  if (shine) { const old = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { old.call(m, sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', () => `
    { float z=vQ.y/uLen, d=abs(z-uGlow.y); float p=exp(-d*d*90.)*uGlow.z; float s=sin(fract(vQ.x*2.+vQ.y)*3.14159); totalEmissiveRadiance=mix(vec3(1.,.26,.012),vec3(1.,.50,.075),s)*(uGlow.x*(.55+3.2*s*s)+p*3.6*s); }`); }; }
  return followCloth(m);
}
// lines: [{ p: [[x,z],..], r, closed, y }] -> one geometry. With y<0 it lies on the back of the cloth
export function threadGeo(lines, { step = .055, q = 6, pitch = .085 } = {}) {
  const pos = [], nor = [], uv = [], ix = [];
  for (const { p, r = .024, closed = false, y = 1, smooth = true } of lines) {
    const V = p.map(([x, z]) => new THREE.Vector3(x, 0, z)), C = smooth ? new THREE.CatmullRomCurve3(V, closed, 'centripetal') : null;
    let pt; if (C) pt = C.getSpacedPoints(Math.max(4, Math.ceil(C.getLength() / step))); else { pt = []; for (let i = 0; i < V.length - 1; i++) { const n = Math.max(1, Math.ceil(V[i].distanceTo(V[i + 1]) / step)); for (let k = 0; k < n; k++) pt.push(V[i].clone().lerp(V[i + 1], k / n)); } pt.push(V.at(-1)); }
    const start = pos.length / 3, t = new THREE.Vector3(); let s = 0;
    pt.forEach((n, i) => {
      if (closed) t.subVectors(pt[(i + 1) % (pt.length - 1)], pt[(i - 1 + pt.length - 1) % (pt.length - 1)]).normalize(); else t.subVectors(pt[Math.min(i + 1, pt.length - 1)], pt[Math.max(i - 1, 0)]).normalize();
      if (i) s += n.distanceTo(pt[i - 1]);
      const taper = closed ? 1 : Math.min(1, Math.min(i, pt.length - 1 - i) / 2 + .25);
      for (let j = 0; j <= q; j++) { const a = j / q * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); pos.push(n.x - t.z * c * r * taper, y * r * .86 + d * r * .8 * taper, n.z + t.x * c * r * taper); nor.push(-t.z * c, d, t.x * c); uv.push(j / q, s / pitch); }
    });
    for (let i = 0; i < pt.length - 1; i++) for (let j = 0; j < q; j++) { const a = start + i * (q + 1) + j, b = a + q + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const sampleLine = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const handmade = (p, seed, k = .05) => { const r = mulberry32(seed), o = []; p.forEach((a, i) => { o.push(a); const b = p[i + 1]; if (!b) return; const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(d / .22); for (let j = 1; j < n; j++) { const f = j / n; o.push([a[0] + (b[0] - a[0]) * f + (r() - .5) * k * 2, a[1] + (b[1] - a[1]) * f + (r() - .5) * k * 2]); } }); return o; };
const moveTo = (p, x, z, k = 1) => p.map(([a, b]) => [x + a * k, z - b * k]);

// flat embroidery: city skyline (gold) and mountains (blue)
const CITY = [
  [[-1, .02], [-.86, .02], [-.86, .1], [-.7, .1], [-.7, .02], [-.62, .02], [-.62, .42], [-.66, .42], [-.66, .47], [-.5, .47], [-.5, .42], [-.54, .42], [-.54, .02], [-.4, .02], [-.4, .2], [-.3, .2], [-.3, .02], [-.2, .02], [-.2, .4], [.14, .4], [.14, .02], [.26, .02], [.26, .16], [.5, .16], [.5, .02], [.56, .02], [.56, .3], [.66, .3], [.66, .02], [.78, .02], [.78, .12], [1, .12]],
  [[-.13, .02], [-.13, .2], [-.03, .31], [.07, .2], [.07, .02]], [[-.58, .47], [-.58, .54]], [[-.5, .1], [-.4, .1]], [[.3, .16], [.38, .25], [.46, .16]], [[.61, .3], [.61, .38]], [[-1.15, -.05], [-.5, -.06], [.3, -.03], [1.15, -.06]],
];
const MOUNTAIN = [
  [[-1.2, 0], [-1, .1], [-.86, .06], [-.6, .3], [-.5, .24], [-.28, .5], [-.14, .36], [0, .44], [.2, .22], [.36, .3], [.6, .1], [.8, .16], [1.15, 0]],
  [[-.28, .5], [-.3, .34], [-.2, .28], [-.24, .14]], [[-.6, .3], [-.62, .16], [-.52, .1]], [[0, .44], [.03, .28], [.14, .2]], [[.36, .3], [.36, .18], [.46, .1]], [[-.95, -.02], [-.6, .08], [-.44, .02]], [[-.1, .02], [.1, .12], [.3, .02]],
];
const mountainList = (x, z, k, kz = 1) => MOUNTAIN.map((p) => ({ p: moveTo(p.map(([a, b]) => [a, b * kz]), x, z, k), r: .024, smooth: false }));

export function embroidery(lite) {
  const op = { step: lite ? .08 : .055, q: lite ? 5 : 6 }, G = new THREE.Group(), gold = [], blue = [], pale = [];
  // border lines: doubled
  const n = 150;
  for (const [d, r] of [[-.05, .034], [.045, .034]]) {
    const xi = innerX + d, up = sampleLine(n, (f) => { const x = xi * (1 - 2 * f); return [x, -(innerZ(x) + d)]; }), low = up.map(([x, z]) => [-x, -z]);
    gold.push({ p: [...up, ...low, up[0]], r, smooth: false });
  }
  { const k = (o, r) => { const up = sampleLine(n, (f) => { const x = (CLOTH.x - o) * (1 - 2 * f); return [x, -(edgeZ(x) - o)]; }), side = sampleLine(40, (f) => { const z = -edgeZ(CLOTH.x) * (1 - 2 * f); return [-(CLOTH.x - o) * (1 + .012 * Math.cos(z / 4.1 * 9)), z * .985]; }); const y2 = up.map(([x, z]) => [-x, -z]), yn2 = side.map(([x, z]) => [-x, -z]); gold.push({ p: [...up, ...side.slice(1, -1), ...y2, ...yn2.slice(1, -1), up[0]], r, smooth: false }); }; k(.05, .04); k(.17, .026); }
  for (const s of [-1, 1]) { const a = []; for (let i = 0; i <= 60; i++) { const f = i / 60 * Math.PI * 2, c = Math.cos(f), d = Math.sin(f), q = 1 / (Math.abs(c) / 1.5 + Math.abs(d) / 1.0); const z = 3.68 + d * q; const x = c * q; a.push([x, s * Math.min(Math.max(z, innerZ(x) + .05), edgeZ(x) - .17)]); } gold.push({ p: a, r: .022, smooth: false }); }
  // outline of the country and the river
  gold.push({ p: handmade([...BORDER, BORDER[0]], 7, .03), r: .029 }); blue.push({ p: handmade(AMUDARYA, 9, .05), r: .02 });
  // golden pattern lines along the way
  for (const [p, sd] of [[[[-4.6, 1.5], [-3.9, 1.75], [-3.0, 1.62], [-2.2, 2.05], [-1.3, 2.2], [-.7, 2.05]], 3], [[[-1.4, -1.9], [-.6, -1.55], [.1, -1.75], [.8, -1.3]], 5], [[[2.4, 2.1], [3.2, 1.75], [4, 1.95], [4.8, 1.6]], 6], [[[-4.95, .4], [-4.5, .1], [-4.6, -.5], [-4.1, -.8]], 8]]) gold.push({ p: handmade(p, sd, .06), r: .017 });
  // embroidery of the places (stays under the model when it grows)
  for (const s of CITY) pale.push({ p: moveTo(s, PLACE.khiva.x, PLACE.khiva.z + .3, 1.15), r: .017, smooth: false });
  blue.push(...mountainList(PLACE.charvak.x + .25, PLACE.charvak.z - .35, 1.1), ...mountainList(PLACE.charvak.x - 1.9, PLACE.charvak.z - .95, 1.15, .95), ...mountainList(-.1, -2.05, .7, .8), ...mountainList(2.5, 2.35, .7, .7), ...mountainList(4.1, 2.45, .62, .8));
  const minaret = [[-.08, 0], [-.05, .5], [-.08, .5], [-.05, .6], [.05, .6], [.08, .5], [.05, .5], [.08, 0], [-.08, 0]], arch = [[-.3, 0], [-.3, .36], [.3, .36], [.3, 0]], doorway = [[-.14, 0], [-.14, .16], [0, .28], [.14, .16], [.14, 0]];
  pale.push({ p: moveTo(minaret, PLACE.bukhara.x, PLACE.bukhara.z + .2), r: .015, smooth: false }, ...[arch, doorway].map((p) => ({ p: moveTo(p, PLACE.samarkand.x, PLACE.samarkand.z + .15), r: .015, smooth: false })), ...[-.38, .38].map((d) => ({ p: moveTo([[-.03, 0], [-.025, .44], [.025, .44], [.03, 0]], PLACE.samarkand.x + d, PLACE.samarkand.z + .15), r: .013, smooth: false })));
  blue.push({ p: moveTo(sampleLine(18, (f) => [Math.cos(f * 6.283) * .27, Math.sin(f * 6.283) * .11 + .03 * Math.sin(f * 12.6)]), PLACE.aydarkul.x, PLACE.aydarkul.z), r: .015 }, { p: moveTo([[-.18, .02], [-.05, .05], [.08, .01], [.18, .04]], PLACE.aydarkul.x, PLACE.aydarkul.z), r: .012 });
  pale.push({ p: moveTo([[-.42, 0], [-.34, .2], [-.05, .22], [0, .08], [.1, .08], [.14, .26], [.36, .24], [.42, 0]], PLACE.ustyurt.x, PLACE.ustyurt.z + .1), r: .015, smooth: false }, { p: moveTo([[-.38, .08], [-.02, .09]], PLACE.ustyurt.x, PLACE.ustyurt.z + .1), r: .011, smooth: false }, { p: moveTo([[.13, .12], [.39, .11]], PLACE.ustyurt.x, PLACE.ustyurt.z + .1), r: .011, smooth: false });
  // the back: cover of the top layer (the part folded over the front, z 1.5..4.1)
  const M = (x, z) => [x, 2.94 - z], BACK_Y = -1;
  gold.push({ p: [[-2.05, -.35], [-1.7, -.5], [-1.5, -.82], [-1.05, -.86], [-.75, -1.02], [-.45, -1.27], [-.15, -1.02], [.15, -.86], [.6, -.82], [.8, -.62], [1.2, -.5]].map((a) => M(...a)), r: .036, y: BACK_Y }, { p: [[-2.05, .82], [-1.6, .72], [-1.2, .92], [-.7, .98], [-.35, 1.18], [.1, 1.2], [.6, 1.1], [1.2, 1.16]].map((a) => M(...a)), r: .036, y: BACK_Y }, ...[1.24, 1.32].map((x) => ({ p: [M(x, 1.42), M(x, 0), M(x, -1.12)], r: .032, y: BACK_Y, smooth: false })));
  for (const s of CITY) pale.push({ p: s.map(([a, b]) => M(-.38 + a * 1.25, .62 - b * 1.25)), r: .017, y: BACK_Y, smooth: false });
  for (const s of MOUNTAIN) blue.push({ p: s.map(([a, b]) => M(-.05 + a * .85, .0 - b * .85)), r: .017, y: BACK_Y, smooth: false });
  for (const [y, m] of [[gold, threadMat(0xe8a636, 'gold', { metal: .55, r: .36 })], [pale, threadMat(0xc98a2c, 'pale', { metal: .4, r: .4 })], [blue, threadMat(0x1b52ad, 'blue', { metal: 0, r: .5 })]]) { const x = shadowOf(new THREE.Mesh(threadGeo(y, op), m)); x.castShadow = !lite; x.receiveShadow = true; G.add(x); }
  G.add(cornerThreadsOf(G.children[0].material, op)); return G;
}
// frame and corner outline of the book pages: on the map they lie under the cloth, when folded they come to the surface
function cornerThreadsOf(mat, op) {
  const [X, Z, A, B, P, T] = ['x', 'z', 'a', 'b', 'p', 't'].map((k) => +PAGE[k]), y = [], curve = [];
  for (let i = 0; i <= 54; i++) {
    const th = i / 54 * Math.PI / 2, m = 1 + T * Math.cos(th * 8);
    curve.push([X - A * m * Math.max(0, Math.cos(th)) ** (2 / P), Z - B * m * Math.max(0, Math.sin(th)) ** (2 / P)]);
  }
  for (const s of [1, -1]) {
    for (const d of [0, .11]) y.push({ p: [[s * .42, Z + d], [s * (X + d), Z + d], [s * (X + d), -Z - d], [s * .42, -Z - d]], r: d ? .022 : .032, smooth: false });
    for (const k of [1, -1]) y.push({ p: curve.map(([a, b]) => [s * a, k * b]), r: .034, smooth: false });
  }
  const g = threadGeo(y, op); g.translate(0, -.2, 0);
  const o = shadowOf(new THREE.Mesh(g, mat)); o.receiveShadow = true; o.name = 'corner'; return o;
}
