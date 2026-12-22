// The square: architecture, sky, wet stone path, snow, New Year tree and the alley behind the gate
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, lerp, ease, swap, pattern } from './utils.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI2 = Math.PI * 2;
export const PORTAL = { a: 4, s: 7, c: 1.78, w: 6.5, h: 17 }, INNER = { a: 3.1, s: 5.9, c: 1.5, z: -3.4 };   // outer arch of the portal and the inner gate

// tilework: eight-pointed star and cross, spiral vine, braided band, rope
export const TILE_GLSL = `
  const vec3 LAP=vec3(.012,.045,.30), TUR=vec3(.02,.34,.36), IV=vec3(.74,.62,.43), GO=vec3(.92,.52,.12), BR=vec3(.44,.27,.145);
  uniform float uLight;
  float ch(float d,float w){ float a=fwidth(d)*.75+1e-4; return 1.-smoothstep(w-a,w+a,abs(d)); }
  float ic(float d){ float a=fwidth(d)*.75+1e-4; return 1.-smoothstep(-a,a,d); }
  float st8(vec2 p){ p=abs(p); return min(max(p.x,p.y),(p.x+p.y)*.7071); }
  float arch(vec2 p,float a,float s,float c){ p.x=abs(p.x); return p.y<s?p.x-a:length(p-vec2(-c,s))-(a+c); }
  vec4 star(vec2 p){ vec2 i=floor(p+.5),f=p-i; float r=st8(f),l=length(f),a=atan(f.y,f.x); vec2 g=abs(f)-.5; float lc=length(g), ac=atan(g.y,g.x);
    vec3 c=mix(TUR,LAP,ic(r-.345)); c=mix(c,IV,ic(lc-.10-.035*cos(4.*ac))); c=mix(c,LAP,ic(lc-.045));
    c=mix(c,IV,ic(l-.185-.055*cos(8.*a))); c=mix(c,TUR,ic(l-.115)); c=mix(c,GO,ic(l-.055));
    float o=max(ch(r-.345,.017),ch(l-.275,.007)); return vec4(mix(c,GO,o),o); }
  vec4 vine(vec2 p){ vec2 i=floor(p),f=fract(p)-.5; f.x*=mod(i.x+i.y,2.)*2.-1.; float l=length(f),a=atan(f.y,f.x);
    float q=a/6.28318+l*2.7, sp=abs(fract(q)-.5)/2.7, e=smoothstep(.54,.44,l), aa=fwidth(l)+1e-4;
    float tr=(1.-smoothstep(.012,.012+aa*1.5,abs(sp-.0)))*e; float br=(1.-smoothstep(.0,aa*1.5,sp-.034*max(0.,sin(a*7.+l*30.))))*e*step(.1,l);
    vec3 c=LAP; c=mix(c,TUR,br*.85); c=mix(c,GO,tr); float g=ic(l-.105-.03*cos(6.*a)); c=mix(c,IV,g); c=mix(c,GO,ic(l-.045));
    vec2 k=abs(f)-.5; float lk=length(k); c=mix(c,TUR*1.2,ic(lk-.12-.04*cos(5.*atan(k.y,k.x)+1.))); c=mix(c,IV,ic(lk-.05)); return vec4(c,tr); }
  vec4 braid(vec2 p){ float s1=.27*sin(p.x*3.14159), d1=abs(p.y-s1),d2=abs(p.y+s1); float k=step(.5,fract(p.x*.5+.25));
    vec3 c=LAP; float a=ic(d1-.085),b=ic(d2-.085); c=mix(c,k>.5?IV:TUR*1.5,k>.5?a:b); c=mix(c,k>.5?TUR*1.5:IV,k>.5?b*(1.-a*.0):a);
    float n=ic(length(vec2(abs(fract(p.x)-.5)-.0,p.y))-.09); c=mix(c,GO,n); return vec4(c,n); }
  vec3 rope(float t,float d){ float k=fract(t*1.6+d*1.4); vec3 c=mix(TUR*1.1,LAP,ic(abs(k-.5)-.17)); return mix(c,GO,ch(abs(k-.5)-.17,.035)); }
  float speckle(vec2 p){ return .74+.5*h12(floor(p)); }
  vec3 warmth(vec3 al,float y,float x){ float tr=.3+.7*pow(.5+.5*cos(x*1.571),3.); return al*vec3(1.,.50,.155)*uLight*(3.6*exp(-y*.36)*tr+.95*exp(-y*.085)); }
  float snowOn(vec3 p,float ny){ return smoothstep(.45,.75,ny+.35*(n3(p*2.3)-.5)); }
`;

export function archPoints(o, n = 40, y0 = 0) {      // arch outline, left to right
  const R = o.a + o.c, e = Math.acos(o.c / R), r = [];
  for (let i = 0; i <= n; i++) { const f = e * i / n; r.push(new THREE.Vector2(-o.c + R * Math.cos(f), o.s + R * Math.sin(f))); }
  const right = [new THREE.Vector2(o.a, y0), ...r]; return [...right.map((p) => new THREE.Vector2(-p.x, p.y)), ...right.slice(0, -1).reverse()];
}

export function buildSquare(scene, Q) {
  const lightU = { value: 1 }, U = { uLight: lightU }, low = Q.low;
  const rnd = mulberry32(2027);
  const M = (name, code, o = {}, extra = {}) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, ...o }); pattern(m, name, code, { uniforms: { ...U, ...(extra.u || {}) }, head: TILE_GLSL + (extra.b || ''), relief: extra.q ?? 1 }); return m; };
  const mesh = (g, m, p = scene, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };

  // ---- portal ----
  const portalM = M('portal', `
    vec2 p=vP.xy; float X=abs(p.x), top=17.-p.y, side=6.5-X, ed=min(top,side), al=top<side?p.x:p.y, da=arch(p,4.,7.,1.78); vec4 k; float R=.42;
    if(abs(vNo.z)<.5){ k=vec4(BR*(.8+.4*speckle(vec2(vP.z*3.,p.y*7.))),0.); R=.9; if(da<.05&&X<4.2&&vNo.y<.2){ k=vec4(rope(p.y*1.2+vP.z,vP.z),0.);} }
    else if(ed<.16) k=vec4(IV*.8,0.);
    else if(ed<1.36){ k=star(vec2((al+(top<side?.6:.5))/1.2,(ed-.76)/1.2)); }
    else if(ed<1.52) k=vec4(mix(IV,TUR,ic(abs(fract(al*2.5)-.5)-.2)),0.);
    else if(ed<2.08) k=braid(vec2(al*1.7,(ed-1.8)*1.8));
    else if(ed<2.2) k=vec4(GO*.9,1.);
    else if(da<.34) k=vec4(rope(p.y<7.?p.y:atan(p.y-7.,X+1.78)*5.78,da),0.);
    else if(da<.46) k=vec4(mix(IV,GO,.5),.6);
    else if(p.y>6.6){ k=vine(p/1.32+vec2(.5,.13)); vec2 m=vec2(X-2.75,p.y-12.75); float l=length(m),a=atan(m.y,m.x); float s=l-.72-.09*cos(12.*a);
      k.rgb=mix(k.rgb,mix(GO*.9,TUR,ic(abs(fract(a*1.9099)-.5)-.2)*ic(.3-l)),ic(s)); k.rgb=mix(k.rgb,LAP,ic(l-.36)); k.rgb=mix(k.rgb,IV,ic(l-.2-.06*cos(8.*a))); k.a=max(k.a,ch(s,.03)); k.rgb=mix(k.rgb,GO,ch(s,.03)); }
    else k=star(vec2(p.x-sign(p.x)*4.32,p.y)/.52+vec2(0.,.5));
    if(abs(vNo.z)>.5){ float b=max(max(ch(ed-.16,.028),ch(ed-1.36,.028)),max(ch(ed-1.52,.022),max(ch(ed-2.08,.022),ch(ed-2.2,.022)))); if(da>0.) b=max(b,max(ch(da-.02,.03),ch(da-.46,.02))); k.rgb=mix(k.rgb,GO,b); k.a=max(k.a,b);
      if(p.y<1.15){ float joint=max(ch(fract(p.x/1.3+.5)-.5,.008),ch(p.y-1.1,.03)); k=vec4(mix(vec3(.5,.44,.36)*(.85+.3*fb3(vP*2.)),vec3(.2),joint),0.); R=.6; }
      k.rgb*=speckle(p*8.)*(.9+.2*fb3(vP*1.3)); }
    diffuseColor.rgb=k.rgb; slR=mix(R,.3,k.a); slH=k.a*.02+.006*speckle(p*8.);
    totalEmissiveRadiance+=warmth(k.rgb,p.y,p.x+.0)*(abs(vNo.z)>.5?1.:.55);
    float q=snowOn(vP,vNo.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.98),q); totalEmissiveRadiance*=1.-q;`, { envMapIntensity: 1.2 });
  const innerM = M('inner', `
    float v=-vP.z/3.4, up=smoothstep(6.2,7.2,vP.y); vec3 c; float t=vP.y<7.?vP.y:7.+atan(vP.y-6.6,abs(vP.x)+1.6)*5.6; float S=sign(vP.x);
    vec4 k=star(vec2(v*4.+.5,t*1.05)); float base=step(vP.y,1.1); k.rgb=mix(k.rgb*speckle(vec2(v*16.,t*5.)),vec3(.5,.42,.33),base);
    float row=floor(v*7.), ff=fract(v*7.); vec2 q=vec2(fract(t*1.35+.5*mod(row,2.))-.5,ff); float da=arch(vec2(q.x,q.y),.44,.35,.3);
    vec3 mu=mix(GO*.9,IV,.35)*(.18+1.15*smoothstep(0.,1.,q.y)*(1.-.75*smoothstep(-.42,.0,da))); mu=mix(mu,LAP,ic(da+.30)*.85); mu=mix(mu,TUR,ic(length(q-vec2(0.,.38))-.09)); mu=mix(mu,GO,ch(da,.03));
    c=mix(k.rgb,mu,up); diffuseColor.rgb=c; slR=.5; slH=k.a*.02*(1.-up)-up*.05*smoothstep(.0,-.35,da);
    totalEmissiveRadiance+=c*vec3(1.,.5,.15)*uLight*(1.1+3.2*exp(-vP.y*.3)+1.25*up*(1.-.45*v));`, { side: THREE.DoubleSide });
  const portalG = (() => {
    const s = new THREE.Shape([[-6.5, 0], [6.5, 0], [6.5, 17], [-6.5, 17]].map((p) => new THREE.Vector2(...p))); s.holes.push(new THREE.Path(archPoints(PORTAL)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -1); return g;
  })();
  const bodyG = (() => { const g = mergeGeometries([[-5.4, 2.2], [5.4, 2.2]].map(([x, w]) => { const b = new THREE.BoxGeometry(w, 16.6, 4.6); b.translate(x, 8.3, -3.3); return b; })); const t = new THREE.BoxGeometry(13, 3.6, 4.6); t.translate(0, 14.8, -3.3); return mergeGeometries([g, t]); })();
  const innerG = (() => {
    const A = archPoints(PORTAL), B = archPoints(INNER), n = A.length, K = 16, P = [], I = [];
    for (let j = 0; j <= K; j++) { const v = j / K, e = Math.pow(v, .85); for (let i = 0; i < n; i++) P.push(lerp(A[i].x, B[i].x, e), lerp(A[i].y, B[i].y, e), INNER.z * v); }
    for (let j = 0; j < K; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  })();
  const brickM = M('brick', `float r=floor(vP.y*7.); vec2 b=vec2((vP.x+vP.z)*2.6+.5*mod(r,2.),vP.y*7.); vec2 f=abs(fract(b)-.5); vec3 c=BR*(.7+.6*h12(floor(b)))*(1.-.35*step(.45,max(f.x,f.y*.95)));
    diffuseColor.rgb=c; slR=.95; totalEmissiveRadiance+=warmth(c,vP.y,vP.x)*.5; float q=snowOn(vP,vNo.y); diffuseColor.rgb=mix(c,vec3(.8,.86,.98),q); totalEmissiveRadiance*=1.-q;`);
  const snowM = new THREE.MeshStandardMaterial({ color: 0xdfe8fb, roughness: .85 });
  pattern(snowM, 'snow', `float n=fb3(vP*3.1); diffuseColor.rgb*=.82+.3*n; slH=.05*n+.01*n3(vP*22.); totalEmissiveRadiance+=vec3(.75,.85,1.)*step(.988,h12(floor(vP.xz*70.)+floor(vP.y*70.)))*.25;`, {});
  const snowCap = (w, d, h, sd) => {      // snow along a roof edge
    const g = new THREE.BoxGeometry(w, h, d, Math.max(4, Math.round(w * 5)), 3, 5), p = g.attributes.position, s = sd * 7.3;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .5 + .28 * Math.sin(x * 1.7 + s) + .22 * Math.sin(x * 4.1 + s * 2 + z); const ch = 1 - Math.pow(Math.abs(z / d * 2), 4) * .55, cx = 1 - Math.pow(Math.abs(x / w * 2), 14) * .8;
      p.setY(i, y > 0 ? h * (.35 + n * .75) * ch * cx : y < -h * .4 ? -.02 - (Math.abs(z) > d * .4 ? h * .55 * n * n : 0) : y * n); p.setZ(i, z * (1 + .1 * n)); }
    g.computeVertexNormals(); return g;
  };
  const glowU = { value: 0 };
  const doorM = M('door', `
    vec2 p=vec2(abs(vP.x),vP.y); float da=arch(vP.xy,3.1,5.9,1.5); vec3 w=vec3(.20,.085,.032)*(.7+.6*fb3(vP*vec3(9.,1.2,9.)));
    float r=mod(p.y,2.05), i=floor(p.y/2.05); vec2 q=vec2(p.x-1.5,r-1.02); float pa=max(abs(q.x)-1.12,abs(q.y)-.83); vec4 k=star(vec2(q.x,q.y)/.62+vec2(0.,mod(i,2.)*.5));
    float inner=ic(pa); w=mix(w,mix(w*1.35,GO*.75,k.a),inner); w=mix(w,GO,max(ch(pa,.035),max(ch(da+.12,.05),ch(p.x-.05,.035)))); vec2 h=vec2(p.x-.28,p.y-2.05); float hl=length(h); w=mix(w,GO*1.1,ic(abs(hl-.15)-.03));
    slH=.03*inner*k.a-.05*ch(pa,.05); slR=.55; diffuseColor.rgb=w; totalEmissiveRadiance+=w*vec3(1.,.55,.2)*uLight*(1.5+4.2*exp(-vP.y*.3));`);

  const PORTALS = [];
  const portal = (x, z, ry, k = 1, gate = false) => {
    const o = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(k); scene.add(o); PORTALS.push(o);
    mesh(portalG, portalM, o); mesh(bodyG, brickM, o); mesh(innerG, innerM, o); mesh(snowCap(13.3, 1.5, .42, x + 3), snowM, o, 0, 17, -.45); mesh(snowCap(12.6, 3.6, .3, x + 5), snowM, o, 0, 16.6, -3.4);
    const B = archPoints(INNER).map((p) => new THREE.Vector2(p.x, p.y)), leaf = (sg) => { const s = new THREE.Shape(B.filter((p) => p.x * sg >= -1e-6).concat([new THREE.Vector2(0, 0)])); const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false }); g.translate(0, 0, -.11); return g; };
    const L = [];
    for (const sg of [-1, 1]) { const h = new THREE.Group(); h.position.set(sg * 3.1, 0, INNER.z - .12); const m = mesh(leaf(sg), doorM, h, -sg * 3.1); m.material = doorM; o.add(h); if (gate) L.push([h, sg]); }
    return { o, L };
  };
  const mainPortal = portal(0, -30, 0, 1, true);
  const K1 = { x: 14.6, z: -17.5, a: 1.02 }; portal(-K1.x, K1.z, K1.a, 1.04); portal(K1.x, K1.z, -K1.a, 1.04);

  // ---- arcaded wings ----
  const BW = 2.7, SH = 4.5, KR = { a: .92, s: 2.35, c: .4 };
  const wingM = M('wing', `
    vec2 p=vP.xy; float sh=floor(min(p.y,8.99)/4.5); vec2 f=vec2(mod(p.x,2.7)-1.35,p.y-sh*4.5); float da=arch(vec2(f.x,f.y-.35),.92,2.35,.4); vec4 k=vec4(BR*(.75+.45*speckle(vec2(p.x*3.+.5*mod(floor(p.y*8.),2.),p.y*8.))),0.); float R=.8;
    if(abs(vNo.z)>.5){ if(p.y>9.) k=braid(vec2(p.x*1.6,(p.y-9.42)*1.5)); else { float ra=max(abs(f.x)-1.14,abs(f.y-2.25)-1.98); if(ra<0.){ k=f.y>2.6?vine(f/.72+.5):star(f/.36); R=.4; if(da<.16) k=vec4(rope(f.y*1.5+f.x,da),0.); } float b=max(ch(ra,.03),ch(da-.16,.02)); k.rgb=mix(k.rgb,GO,b); k.a=max(k.a,b); }
      k.rgb*=speckle(p*9.); }
    diffuseColor.rgb=k.rgb; slR=R; slH=k.a*.02; totalEmissiveRadiance+=warmth(k.rgb,f.y+sh*1.3,p.x*1.48+.55)*.9; float q=snowOn(vP,vNo.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.98),q); totalEmissiveRadiance*=1.-q;`);
  const roomM = M('room', `
    float sh=floor(min(vP.y,8.99)/4.5); vec2 f=vec2(mod(vP.x,2.7)-1.35,vP.y-sh*4.5-.35); float n=h12(vec2(floor(vP.x/2.7),sh)); float da=arch(f,.5,1.55,.3); vec3 c=IV*.8*(.8+.4*fb3(vP*3.));
    float g=ch(fract(f.x*5.)-.5,.09)+ch(fract(f.y*5.)-.5,.09); vec3 w=mix(vec3(.16,.07,.03),GO*.5,min(g,1.)*.6); c=mix(c,w,ic(da)); c=mix(c,GO,ch(da,.04)); c=mix(c,star(f*2.6).rgb,ic(1.9-f.y)*.8); diffuseColor.rgb=c; slR=.8;
    totalEmissiveRadiance+=c*vec3(1.,.5,.15)*uLight*(.8+.5*n)*(1.1+4.6*exp(-f.y*.9)); totalEmissiveRadiance+=ic(da+.05)*vec3(1.,.55,.18)*uLight*step(.55,n)*(.5+.3*min(g,1.));`);
  const wing = (n, p, x, z, ry, sg = 1) => {
    const W0 = n * BW, s = new THREE.Shape([[0, 0], [W0, 0], [W0, 9.85], [0, 9.85]].map((q) => new THREE.Vector2(...q)));
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) s.holes.push(new THREE.Path(archPoints(KR, 14).map((q) => new THREE.Vector2(q.x + BW * (i + .5), q.y + j * SH + .35))));
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false }); g.translate(0, 0, -1.1); const o = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = ry; p.add(o);
    mesh(g, wingM, o); const b = new THREE.PlaneGeometry(W0, 9.6); b.translate(W0 / 2, 4.8, -1.05); mesh(b, roomM, o); mesh(snowCap(W0, 1.6, .34, x), snowM, o, W0 / 2, 9.85, -.5); return o;
  };
  wing(5, scene, 6.4, -31.2, 0); wing(5, scene, -6.4 - 5 * BW, -31.2, 0);
  for (const o of [PORTALS[1], PORTALS[2]]) { wing(4, o, 6.4, -1, 0); wing(4, o, -6.4 - 4 * BW, -1, 0); }

  // ---- minarets ----
  const MH = 21, towerM = M('tower', `
    float a=atan(vP.x,-vP.z), y=vP.y; float N=y>18.6?16.:12.; vec2 p=vec2(a/6.28318*N*2.,y*1.9); vec4 k; float R=.42, b=mod(y,4.6);
    if(y<1.2) k=vec4(vec3(.5,.43,.34)*(.8+.4*fb3(vP*2.)),0.);
    else if(y>18.6){ float row=floor(y*2.6); vec2 q=vec2(fract(a/6.28318*22.+.5*mod(row,2.))-.5,fract(y*2.6)); float da=arch(q,.42,.3,.3); k=vec4(mix(LAP,mix(TUR,IV,q.y),ic(da)),0.); k.rgb=mix(k.rgb,GO,ch(da,.05)); }
    else if(b<.95){ k=braid(vec2(a/6.28318*22.,(b-.47)*1.25)); float e=max(ch(b-.03,.03),ch(b-.92,.03)); k.rgb=mix(k.rgb,GO,e); k.a=max(k.a,e); }
    else { vec2 g=vec2(p.x+p.y,p.x-p.y)*.5; vec2 i=floor(g),f=fract(g)-.5; float d=max(abs(f.x),abs(f.y)), ck=mod(i.x+i.y,2.); vec3 c=mix(LAP,TUR*.8,ck); c=mix(c,IV,ic(abs(d-.30)-.045)); vec2 fr=vec2(f.x+f.y,f.x-f.y); c=mix(c,GO,ic(st8(fr)-.15)); c=mix(c,LAP,ic(length(f)-.05)); float o=ch(d-.485,.03); k=vec4(mix(c,BR*1.5,o),o*.4); }
    k.rgb*=speckle(vec2(a*14.,y*9.)); diffuseColor.rgb=k.rgb; slR=R; slH=.02*k.a;
    totalEmissiveRadiance+=k.rgb*vec3(1.,.5,.155)*uLight*(4.2*exp(-y*.3)+1.0*exp(-y*.07))*(.35+.65*(.5+.5*cos(a*3.+.4)))+k.rgb*vec3(1.,.55,.2)*uLight*1.4*smoothstep(17.,18.6,y)*(1.-smoothstep(18.8,20.5,y));
    float q=snowOn(vP,vNo.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.98),q); totalEmissiveRadiance*=1.-q;`);
  const towerG = new THREE.LatheGeometry([[1.5, 0], [1.5, .9], [1.36, 1.0], [1.3, 1.2], [1.12, 10], [1.0, 18.3], [1.08, 18.5], [1.04, 18.7], [1.12, 19.1], [1.32, 19.7], [1.62, 20.3], [1.74, 20.5], [1.74, 21], [1.5, 21.02], [0, 21.05]].map((p) => new THREE.Vector2(...p)), low ? 32 : 64);
  { const n = towerG.toNonIndexed(); towerG.copy(n); towerG.computeVertexNormals(); const p = towerG.attributes.position, N = towerG.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)); if (y > 1.21 && y < 21 && r > .5) { const nx = p.getX(i) / r, nz = p.getZ(i) / r, ny = N.getY(i), h = Math.sqrt(Math.max(0, 1 - ny * ny)); N.setXYZ(i, nx * h, ny, nz * h); } } }
  const capG = new THREE.SphereGeometry(1.7, 40, 14, 0, PI2, 0, Math.PI / 2); { const p = capG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); p.setY(i, y * .34 * (1 + .18 * Math.sin(x * 3.3) * Math.cos(z * 2.7)) - (y < .05 ? .12 + .1 * Math.sin(Math.atan2(x, z) * 5) : 0)); p.setX(i, x * 1.05); p.setZ(i, z * 1.05); } capG.computeVertexNormals(); }
  for (const [x, z, k] of [[-8.6, -15.5, .98], [8.6, -15.5, .98], [-9.4, -29, .86], [9.4, -29, .86], [-22, -6, 1], [22, -6, 1]]) { const o = new THREE.Group(); o.position.set(x, 0, z); o.scale.setScalar(k); o.rotation.y = Math.PI; scene.add(o); mesh(towerG, towerM, o); mesh(capG, snowM, o, 0, MH, 0); }

  // ---- dome ----
  const domeM = M('dome', `
    float a=atan(vP.x,-vP.z), y=vP.y; vec3 c; float R=.3;
    if(y<4.4){ vec4 k=y<.9||y>3.6?braid(vec2(a*7.,(y<.9?y-.45:y-4.)*1.5)):star(vec2(a*5.73,(y-2.2)*1.0)*1.); c=k.rgb*speckle(vec2(a*30.,y*8.)); slH=k.a*.02; }
    else { float r=.5+.5*cos(a*36.); c=mix(vec3(.008,.12,.15),vec3(.03,.42,.43),r)*(.75+.5*h12(vec2(floor(a*5.73+.5),floor(y*7.)))); c=mix(c,LAP,.5*ic(abs(fract(y*1.1+a*0.)-.5)-.06)); slH=r*.1; }
    diffuseColor.rgb=c; slR=R; totalEmissiveRadiance+=c*vec3(1.,.55,.2)*uLight*(1.5*exp(-y*.35)+.12); float q=smoothstep(.62,.9,vNo.y+.3*(fb3(vP*1.1)-.5)); diffuseColor.rgb=mix(c,vec3(.8,.86,.98),q); totalEmissiveRadiance*=1.-q; slR=mix(R,1.,q);`);
  const dome = (x, y, z, k) => {
    const pr = [[3.55, 0], [3.55, 4.2], [3.9, 4.35], [3.9, 4.6]]; for (let i = 1; i <= 30; i++) { const u = i / 30, f = u * Math.PI / 2; pr.push([(3.9 + .42 * Math.sin(Math.min(1, u * 2.4) * Math.PI)) * Math.pow(Math.cos(f), .82), 4.6 + 5.4 * Math.pow(Math.sin(f), .92)]); }
    const seg = low ? 144 : 288, g = new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(...p)), seg), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); if (Y > 4.5) { const f = 1 + .028 * Math.cos(Math.atan2(X, -Z) * 36) * ease(4.5, 5, Y); p.setX(i, X * f); p.setZ(i, Z * f); } } g.computeVertexNormals();
    const o = new THREE.Group(); o.position.set(x, y, z); o.scale.setScalar(k); scene.add(o); mesh(g, domeM, o);
    const u = new THREE.LatheGeometry([[0, 0], [.1, .05], [.06, .4], [.2, .6], [.06, .8], [.13, .98], [.04, 1.15], [0, 1.7]].map((q) => new THREE.Vector2(...q)), 16); mesh(u, new THREE.MeshStandardMaterial({ color: 0xffb648, metalness: 1, roughness: .25 }), o, 0, 9.95, 0);
  };
  dome(-10.6, 7.6, -36.5, 1.02); dome(24, 6, -34, .8);

  // ---- sky ----
  const skyU = { uNight: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uFlash: { value: new THREE.Color(0) }, uFlashDir: { value: V3(0, .4, -1) } };
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `
    varying vec3 vD; uniform float uNight; uniform vec2 uDrift; uniform vec3 uFlash,uFlashDir;
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=mat2(1.62,1.18,-1.18,1.62)*p+7.1; a*=.5; } return s; }
    void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
      vec3 a=mix(vec3(.40,.24,.42),vec3(.10,.145,.42),smoothstep(0.,.22,y)); a=mix(a,vec3(.018,.036,.16),smoothstep(.15,.85,y)); a+=vec3(.42,.17,.12)*exp(-y*13.);
      vec3 b=mix(vec3(.10,.085,.24),vec3(.014,.026,.12),smoothstep(0.,.3,y)); b=mix(b,vec3(.003,.007,.04),smoothstep(.2,.9,y)); vec3 c=mix(a,b,uNight);
      vec2 p=d.xz/(y+.22)*1.15; float w=fb(p*.9+uDrift*.5+3.); float f=fb(p*1.25+vec2(w*1.6,w*.7)+uDrift), f2=fb(p*1.25+vec2(w*1.6,w*.7)+uDrift+vec2(.10,-.16)); float q=smoothstep(.40,.78,f)*mix(1.,.6,uNight)*smoothstep(0.,.07,y);
      float lit=clamp((f-f2)*4.+.5,0.,1.); vec3 bl=mix(vec3(.05,.065,.20),vec3(.36,.29,.52),lit)*mix(1.,.24,uNight)+vec3(.34,.13,.10)*exp(-y*6.)*lit*(1.-uNight*.7); c=mix(c,bl,q*.88);
      vec2 g=d.xz/(1.+d.y)*170.; vec2 i=floor(g); float r=h(i); float s=smoothstep(.985,1.,r)*smoothstep(.42,.05,length(fract(g)-.5)); c+=vec3(.8,.88,1.)*s*(.25+1.9*uNight)*(1.-q)*smoothstep(.05,.3,y);
      float k=max(dot(d,normalize(uFlashDir)),0.); c+=uFlash*(.018+.20*pow(k,10.)*(.35+q*1.3));
      gl_FragColor=vec4(c,1.); }` });
  const sky = mesh(new THREE.SphereGeometry(170, 48, 32), skyM); sky.renderOrder = -1;

  // ---- wet stone path ----
  const mirrorRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 2 });
  const mirrorU = { tMirror: { value: mirrorRT.texture }, uMirror: { value: new THREE.Matrix4() }, uGlow: glowU };
  const groundM = M('ground', `
    vec2 p=vP.xz; vec2 b=p/vec2(1.5,1.1); b.x+=.5*mod(floor(b.y),2.); vec2 i=floor(b), f=min(fract(b),1.-fract(b))*vec2(1.5,1.1); float j=min(f.x,f.y), t=smoothstep(.006,.03,j), h=h12(i);
    float tr=fb3(vec3(p*.55,1.)), mz=fb3(vec3(p*3.,4.)); vec3 c=mix(vec3(.022,.042,.120),vec3(.050,.085,.210),h*.6+mz*.4)*(.35+.65*t);
    float bank=abs(p.x)-(p.y>-6.?5.4+.12*(p.y+6.):5.4+.10*(-p.y-6.))+2.6*(tr-.5)+1.0*(mz-.5); float q=smoothstep(-.1,.85,bank); q=max(q,smoothstep(.60,.74,tr+.22*(mz-.5))*.75*smoothstep(2.4,5.,abs(p.x))); q=max(q,smoothstep(-29.,-30.4,p.y));
    float puddle=smoothstep(.34,.62,fb3(vec3(p*.9,9.))); diffuseColor.rgb=mix(c,vec3(.70,.77,.93)*(.8+.35*mz),q); slR=mix(mix(.32,.6,h),1.,q); slH=(t-1.)*.012*(1.-q)+q*.07*(mz+.4)+(h-.5)*.004; vGloss=(1.-q)*(.30+.70*puddle)*(.45+.55*t); vWave=.6+1.1*(1.-puddle);`,
  { roughness: 1 }, { u: mirrorU, b: 'uniform sampler2D tMirror; uniform float uGlow; uniform mat4 uMirror; varying vec3 vWp; float vGloss=1.; float vWave=1.;' });
  const original = groundM.onBeforeCompile;
  groundM.onBeforeCompile = (sh) => {
    original(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;').replace('varying vec3 vP;', 'varying vec3 vWp; varying vec3 vP;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular*=mix(1.,.03,min(vGloss*3.,1.)); reflectedLight.directSpecular*=mix(1.,.025,min(vGloss*3.,1.));');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <opaque_fragment>', `
      { vec4 u=uMirror*vec4(vWp,1.); vec2 b=u.xy/u.w; vec3 V=normalize(cameraPosition-vWp); float nv=max(V.y,0.); vec2 cell=floor(vWp.xz/vec2(1.5,1.1));
        vec2 n=(vec2(n3(vWp*vec3(5.,1.,2.6)),n3(vWp*vec3(3.4,1.,2.4)+9.))-.5)*vec2(.012,.03)*vWave+(h12(cell)-.5)*vec2(.003,.012); vec3 c=vec3(0.);
        for(int k=0;k<7;k++){ float f=float(k)-3.; c+=textureLod(tMirror,b+n+vec2(f*.0008,f*.0085)*vWave,1.6).rgb; }
        outgoingLight+=min(c/7.,vec3(9.))*(.10+.90*pow(1.-nv,4.))*vGloss*vec3(.62,.66,.80);
        float haze=smoothstep(-35.,-60.,vWp.z)*uGlow; outgoingLight=mix(outgoingLight,vec3(.95,.70,.54)*exp(-abs(vWp.x)*.07),haze*.92); }
      #include <opaque_fragment>`);
  };
  const groundG = new THREE.PlaneGeometry(130, 130); groundG.rotateX(-Math.PI / 2); const ground = mesh(groundG, groundM, scene, 0, 0, 0); ground.receiveShadow = true; ground.layers.set(1);

  // ---- snowdrifts ----
  const drift = (x, z, r, h, sd, cz = 1) => { const g = new THREE.CircleGeometry(1, 64, 0, PI2); const R = new THREE.RingGeometry(.001, 1, 64, 22), p = R.attributes.position; g.dispose();
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), l = Math.hypot(X, Y), a = Math.atan2(Y, X), k = 1 + .16 * Math.sin(a * 3 + sd) + .08 * Math.sin(a * 7 + sd * 3); const y = h * Math.pow(Math.max(0, 1 - l * l), .8) * (1 + .22 * Math.sin(X * 5 + sd) * Math.cos(Y * 4.3 + sd * 2)); p.setXYZ(i, X * r * k, y - .02, -Y * r * k * cz); }
    R.computeVertexNormals(); const m = mesh(R, snowM, scene, x, 0, z); m.receiveShadow = true; m.material.side = THREE.DoubleSide; return m; };
  drift(3.7, -6.6, 2.7, .62, 1); drift(5.8, -4, 2.2, .5, 4); drift(-4.6, .2, 2.3, .7, 7); drift(-3.7, 5.2, 1.5, .45, 9); drift(4.4, 4.6, 1.7, .5, 3); drift(-6.4, -9, 2.6, .5, 11); drift(-7, -20, 3, .5, 12); drift(7, -21, 3, .5, 13);

  // ---- New Year tree ----
  const keepBasics = (g) => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g; };
  const branch = (() => {      // one fir branch: a twig with hundreds of needles
    const P = [], N = [], r = mulberry32(5), needle = (o, d, l) => { const s = V3().crossVectors(d, V3(0, 1, 0)).normalize().multiplyScalar(.0075), u = o.clone().addScaledVector(d, l), n = V3().crossVectors(s, d).normalize(); if (n.y < 0) n.negate(); n.y += .5; n.normalize(); for (const q of [o.clone().sub(s), o.clone().add(s), u]) { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); } };
    const twig = (o, d, l, m) => { for (let i = 0; i < m; i++) { const u = i / m, f = i * 2.4, q = o.clone().addScaledVector(d, l * u); const side = V3(0, 1, 0).applyAxisAngle(d, f); const e = d.clone().multiplyScalar(.75).addScaledVector(side, .8).normalize(); needle(q, e, (.13 + .05 * r()) * (1 - .45 * u)); } needle(o.clone(), d, l); };
    twig(V3(), V3(0, -.12, 1).normalize(), 1, low ? 60 : 120);
    for (let i = 0; i < 9; i++) { const u = .16 + i * .085, sg = i % 2 ? 1 : -1; twig(V3(0, -.12 * u, u), V3(sg * .85, -.1, .75).normalize(), .48 * (1.05 - u) + .1, low ? 18 : 38); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return g;
  })();
  const snowBranch = (() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .16 * Math.sin(x * 5 + z * 3) + .12 * Math.sin(z * 9 + x * 2); p.setXYZ(i, x * .23 * n * (1 - .35 * z), y > 0 ? y * .115 * n : y * .03, .52 + z * .46 * n); } g.deleteAttribute('normal'); g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i) * 5, p.getY(i) * 11, (p.getZ(i) - .52) * 1.6).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; })();
  const needleM = new THREE.MeshStandardMaterial({ color: 0x1d4a30, roughness: .7, side: THREE.DoubleSide }), branchSnowM = new THREE.MeshStandardMaterial({ color: 0xe6eefc, roughness: .8 });
  pattern(needleM, 'needle', 'diffuseColor.rgb*=.65+.7*h12(floor(vP.xz*31.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.82,.95),.30*step(.62,h12(floor(vP.zx*19.)+3.)));', { relief: 0 });
  const treeX = 3.55, treeZ = -6.6, TREE_H = 6.3, bulbU = { uT: { value: 0 }, uK: { value: 1 } };
  {
    const O = new THREE.Object3D(), T = [], C = [], ROWS = low ? 15 : 24;
    for (let j = 0; j < ROWS; j++) { const u = j / (ROWS - 1), y = lerp(.55, TREE_H - .35, Math.pow(u, .92)), R = 2.05 * Math.pow(1 - u, .82) + .16, m = Math.max(5, Math.round((low ? 14 : 24) * (1 - u * .78))); for (let i = 0; i < m; i++) { const a = i / m * PI2 + j * 1.37 + rnd() * .25, k = R * (.82 + .3 * rnd()); T.push([y + (rnd() - .5) * .14, a, k, -.16 - .2 * (1 - u) + rnd() * .16 + (u > .85 ? .5 * (u - .85) * 6 : 0)]); } }
    const im = new THREE.InstancedMesh(branch, needleM, T.length), qm = new THREE.InstancedMesh(snowBranch, branchSnowM, T.length); im.castShadow = qm.castShadow = true; im.receiveShadow = qm.receiveShadow = true;
    T.forEach(([y, a, k, e], i) => { O.position.set(treeX, y, treeZ); O.rotation.set(-e, a, 0, 'YXZ'); O.scale.set(k * .9, k * .95, k); O.updateMatrix(); im.setMatrixAt(i, O.matrix); const s = k * (.72 + .3 * rnd()); O.translateY(.05 * k + .02); O.scale.set(s * (.75 + .5 * rnd()), s * (.7 + .7 * rnd()), k * .95); if (rnd() < .22) O.scale.multiplyScalar(.01); O.updateMatrix(); qm.setMatrixAt(i, O.matrix);
      const n = low ? 1 : 2; for (let q = 0; q < n; q++) { const f = .55 + .5 * rnd(), b = a + (rnd() - .5) * .5; C.push(V3(treeX + Math.sin(b) * k * f, y + Math.sin(e) * k * f + .03 + .1 * rnd(), treeZ + Math.cos(b) * k * f)); } });
    im.frustumCulled = qm.frustumCulled = false; scene.add(im, qm);
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 1 }); const trunk = mesh(new THREE.CylinderGeometry(.05, .17, TREE_H, 10), trunkM, scene, treeX, TREE_H / 2, treeZ); trunk.castShadow = true;
    const bulbM = new THREE.MeshBasicMaterial({ color: 0xffffff }); bulbM.onBeforeCompile = (s) => { Object.assign(s.uniforms, bulbU); s.vertexShader = 'uniform float uT; varying float vA; varying float vI;\n' + swap(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n float id=float(gl_InstanceID); vI=fract(id*.6180339); vA=.45+.55*pow(.5+.5*sin(uT*floor(5.+fract(id*.37)*12.)+id*2.4),2.);`); s.fragmentShader = 'uniform float uK; varying float vA; varying float vI;\n' + swap(s.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=mix(vec3(1.,.55,.16),vec3(1.,.34,.08),step(.8,vI))*vA*9.*uK;'); };
    const cm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.026, 1), bulbM, C.length); C.forEach((p, i) => { O.position.copy(p); O.rotation.set(0, 0, 0); O.scale.setScalar(.7 + .8 * rnd()); O.updateMatrix(); cm.setMatrixAt(i, O.matrix); }); cm.frustumCulled = false; scene.add(cm);
    // baubles in tile colors
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 24, 16), new THREE.MeshPhysicalMaterial({ roughness: .12, metalness: .55, clearcoat: 1, envMapIntensity: 3 }), 46), BALL_COLORS = [0x1238c8, 0x0fa6a6, 0xe0a030, 0xf2ead8].map((c) => new THREE.Color(c));
    for (let i = 0; i < 46; i++) { const p = C[Math.floor(rnd() * C.length)]; O.position.set(lerp(treeX, p.x, 1.02), p.y - .12, lerp(treeZ, p.z, 1.02)); O.scale.setScalar(.7 + .5 * rnd()); O.updateMatrix(); balls.setMatrixAt(i, O.matrix); balls.setColorAt(i, BALL_COLORS[i % 4]); } balls.castShadow = true; balls.frustumCulled = false; scene.add(balls);
  }
  const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? .62 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .2, bevelSize: .32, bevelOffset: -.32, bevelSegments: 1 }); g.translate(0, 0, -.025); g.scale(.36, .36, .36); return g; })();
  const starM = new THREE.MeshStandardMaterial({ color: 0xffb040, metalness: .9, roughness: .25, emissive: 0xff9a28, emissiveIntensity: 2.6 }), topStar = mesh(starG, starM, scene, treeX, TREE_H + .22, treeZ);
  const treeLight = new THREE.PointLight(0xffa04a, 26, 9, 1.8); treeLight.position.set(treeX - .8, 2.4, treeZ + 2.6); scene.add(treeLight);

  // ---- snowy trees ----
  const barkM = new THREE.MeshStandardMaterial({ color: 0x2a1c16, roughness: 1 });
  pattern(barkM, 'bark', 'float q=smoothstep(-.05,.35,vNo.y+.4*(n3(vP*6.)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.6*n3(vP*14.)),vec3(.76,.83,.97),q);', { relief: 0 });
  const growTree = (sd, H, levels, spread = .62, k0 = .045) => {
    const r = mulberry32(sd), G = [], tips = [], up = V3(0, 1, 0), q = new THREE.Quaternion();
    const grow = (o, d, l, w, n) => { const e = o.clone().addScaledVector(d, l), g = new THREE.CylinderGeometry(w * .72, w, l * 1.03, n > 2 ? 7 : 4, 1, true); g.translate(0, l / 2, 0); g.applyQuaternion(q.setFromUnitVectors(up, d)); g.translate(o.x, o.y, o.z); G.push(keepBasics(g.toNonIndexed()));
      if (n <= 2) tips.push([e.clone(), w, l]); if (!n) return; const m = n > levels - 2 ? 3 : 2 + (r() < .45 ? 1 : 0); for (let i = 0; i < m; i++) { const v = V3(r() - .5, r() - .35, r() - .5).normalize(), nd = d.clone().lerp(v, spread * (.6 + .5 * r())).normalize(); nd.y += .12; nd.normalize(); grow(e.clone().addScaledVector(d, -l * r() * .35), nd, l * (.62 + .2 * r()), w * .66, n - 1); } };
    grow(V3(0, -.1, 0), V3((r() - .5) * .1, 1, (r() - .5) * .1).normalize(), H * .27, H * k0, levels); return { g: mergeGeometries(G), tips };
  };
  const snowPuff = (dt) => { const g = new THREE.IcosahedronGeometry(1, dt), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .2 * Math.sin(x * 4 + z * 5) * Math.cos(y * 3); p.setXYZ(i, x * n, (y > 0 ? y : y * .45) * .72 * n, z * n); } g.computeVertexNormals(); return g; }, puffNear = snowPuff(2), puffFar = snowPuff(1);   // lighter snow for the far trees
  const plant = (d, spots, k = .055, mg = puffNear) => { const O = new THREE.Object3D(), t = new THREE.InstancedMesh(d.g, barkM, spots.length), m = new THREE.InstancedMesh(mg, branchSnowM, spots.length * d.tips.length), r = mulberry32(8), A = new THREE.Matrix4(), I = V3(); let c = 0;
    spots.forEach(([x, y, z, s, ry], i) => { O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.setScalar(s); O.updateMatrix(); t.setMatrixAt(i, O.matrix); A.copy(O.matrix); for (const [p] of d.tips) { I.copy(p).applyMatrix4(A); O.position.copy(I); O.rotation.set(0, r() * 6, 0); O.scale.setScalar(k * s * (.6 + r())); O.updateMatrix(); m.setMatrixAt(c++, O.matrix); } }); t.frustumCulled = m.frustumCulled = false; scene.add(t, m); return [t, m]; };
  const dA = growTree(11, 7, low ? 5 : 6), J = []; for (let i = 0; i < 8; i++) for (const sg of [-1, 1]) J.push([sg * (3.6 + .25 * (i % 2)), 0, -37.5 - i * 4.2, .92 + .12 * ((i * 7) % 3), i * 1.7 + sg]);
  const alley = plant(dA, J, .085, puffFar);
  const dB = growTree(23, 2.3, 5, .95, .022); plant(dB, [[-6.6, .1, -20.5, 1, 0], [6.9, .1, -21.5, 1.05, 2], [-5.9, .2, -8.6, .95, 1], [6.3, .1, -14, .9, 4], [-10, 0, -12, 1.2, 3], [10.5, 0, -11, 1.2, 5]], .062, puffFar);
  const dC = growTree(31, 1.55, low ? 5 : 6, 1.0, .017); plant(dC, [[-3.75, .4, 4.9, 1, .4], [-4.5, .45, 3.3, 1.25, 2.2], [3.95, .3, 3.9, .8, 1.4]], .043);
  const dD = growTree(47, 3.2, low ? 5 : 6, .8, .016), foreBranch = new THREE.Group(); { const [t, m] = plant(dD, [[0, 0, 0, 1, 0]], .036); foreBranch.add(t, m); foreBranch.visible = false; foreBranch.position.set(-4.3, 8.3, 6.5); foreBranch.rotation.set(.15, .3, -1.95); scene.add(foreBranch); }

  // ---- bright alley behind the gate ----
  const gateU = { uK: glowU, uT: { value: 0 } };
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: gateU, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float uK; void main(){ vec2 p=(u-vec2(.5,.16))*vec2(60.,26.); float r=length(p*vec2(.55,1.)); vec3 c=vec3(1.,.72,.42)*exp(-r*.20)*1.35+vec3(.45,.55,1.)*exp(-r*.13)*.38; float a=clamp(exp(-r*.13)*1.1,0.,.95)*smoothstep(0.,.12,1.-abs(u.x-.5)*2.)*smoothstep(1.,.7,u.y); gl_FragColor=vec4(c*uK,a*uK); }' })); mist.position.set(0, 9, -74); scene.add(mist);
  const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.5) }), lampG = new THREE.SphereGeometry(.13, 12, 8), lamps = new THREE.InstancedMesh(lampG, lampM, 14); { const O = new THREE.Object3D(); for (let i = 0; i < 14; i++) { O.position.set((i % 2 ? 1 : -1) * 2.3, .5, -36.5 - Math.floor(i / 2) * 4.4); O.updateMatrix(); lamps.setMatrixAt(i, O.matrix); } lamps.frustumCulled = false; scene.add(lamps); }
  const alleyLight = new THREE.PointLight(0xffc48a, 0, 60, 1.1); alleyLight.position.set(0, 5, -44); scene.add(alleyLight);
  const gateLight = new THREE.PointLight(0xffb060, 0, 30, 1.4); gateLight.position.set(0, 4.5, -26); scene.add(gateLight);
  // golden light line along the arches
  const archGlowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: gateU, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float uK,uT; void main(){ float o=abs(u.x-.5)*2.; float k=smoothstep(1.-uK*1.15,1.12-uK*1.15,1.-o); float z=.75+.35*sin(u.x*140.+uT*12.)*sin(u.x*61.-uT*7.); gl_FragColor=vec4(vec3(1.,.56,.15)*9.*z*k*min(1.,uK*3.),1.); }' });
  for (const [o, z, r] of [[PORTAL, .1, .06], [INNER, INNER.z + .1, .045]]) { const c = new THREE.CatmullRomCurve3(archPoints(o, 24, .05).map((p) => V3(p.x, p.y, 0))); mesh(new THREE.TubeGeometry(c, 220, r, 8), archGlowM, scene, 0, 0, -30 + z); }

  // ---- snow and sparks ----
  const points = (n, box, o) => { const r = mulberry32(o.sd), P = new Float32Array(n * 3), A = new Float32Array(n * 4); for (let i = 0; i < n; i++) { P.set([r(), r(), r()], i * 3); A.set([r(), r(), r(), r()], i * 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.BufferAttribute(A, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uF: { value: 0 }, uPx: { value: 1000 }, uK: { value: 1 }, uA: { value: box[0] }, uB: { value: box[1] } },
      vertexShader: `attribute vec4 aR; uniform float uF,uPx; uniform vec3 uA,uB; varying float vA; varying float vS; void main(){ vec3 p=position; float n=${o.glow ? '1.' : '2.+floor(aR.x*3.)'}; p.y=fract(p.y-n*uF); float f=6.28318*uF; vec3 w=mix(uA,uB,p);
        w.x+=.55*sin(f*floor(2.+aR.y*4.)+aR.z*6.28); w.z+=.4*sin(f*floor(2.+aR.z*4.)+aR.w*6.28); vec4 mv=modelViewMatrix*vec4(w,1.); float d=-mv.z; float s=${o.glow ? '.05+.09*aR.w' : '.028+.05*aR.w*aR.w'}; float px=s*uPx/max(d,.4); vS=px; vA=smoothstep(.6,2.,d)*min(1.,px*px*.35)*smoothstep(0.,.05,p.y)*smoothstep(1.,.95,p.y)*${o.glow ? '(.3+.7*pow(.5+.5*sin(f*floor(6.+aR.x*14.)+aR.y*6.28),2.))' : '(.45+.55*aR.y)*(1.-.62*smoothstep(10.,3.,d))'}; gl_PointSize=clamp(px,1.6,90.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vA; uniform float uK; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; ${o.glow ? 'float k=exp(-l*l*7.); gl_FragColor=vec4(vec3(1.,.66,.26)*7.*k*vA*uK,1.);' : 'float k=smoothstep(1.,.35,l); gl_FragColor=vec4(vec3(.72,.80,1.)*.95,k*vA*.85);'} }` });
    const q = new THREE.Points(g, m); q.frustumCulled = false; scene.add(q); return m; };
  const snowP = points(Q.snow, [V3(-17, -.1, -33), V3(17, 21, 15.5)], { sd: 3 }), sparkP = points(low ? 260 : 700, [V3(-3, 0, -52), V3(3, 10.5, -30.5)], { sd: 9, glow: true });

  // ---- lights ----
  const skyLight = new THREE.HemisphereLight(0x7388e6, 0x3a2c38, 1.5), moon = new THREE.DirectionalLight(0x9fb4ff, .9); moon.position.set(-14, 22, 18); scene.add(skyLight, moon);
  const formLight = new THREE.SpotLight(0xffe2bd, 620, 40, .42, .8, 1.7); formLight.position.set(-5.5, 9.5, 12); formLight.target.position.set(.6, 2.6, -2); formLight.castShadow = true; formLight.shadow.mapSize.set(Q.shadow, Q.shadow); formLight.shadow.bias = -.0006; formLight.shadow.normalBias = .02; formLight.shadow.camera.near = 4; formLight.shadow.camera.far = 34; scene.add(formLight, formLight.target);

  const mirrorCam = new THREE.PerspectiveCamera(), _d = V3();
  function drawMirror(renderer, camera) {
    camera.updateMatrixWorld(); mirrorCam.position.copy(camera.position); mirrorCam.position.y *= -1; camera.getWorldDirection(_d); _d.y *= -1; mirrorCam.up.set(0, 1, 0);
    mirrorCam.lookAt(_d.add(mirrorCam.position)); mirrorCam.updateMatrixWorld(); mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirrorU.uMirror.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
  }
  // open: gate 0..1, night: dusk to night 0..1, f: loop phase 0..1
  function update({ open, glow, night, f, px, flash, flashDir }) {
    for (const [h, sg] of mainPortal.L) h.rotation.y = -sg * 1.92 * open; glowU.value = glow; gateU.uT.value = f * PI2 * 3; gateLight.intensity = 26 * glow; alleyLight.intensity = 70 * Math.max(glow, open);
    const show = glow > .002 || open > .002; mist.visible = lamps.visible = show; for (const o of alley) o.visible = show; sparkP.uniforms.uK.value = Math.max(open, glow * .5);
    skyU.uNight.value = night; skyU.uDrift.value.set(.22 * Math.cos(f * PI2), .16 * Math.sin(f * PI2)); skyU.uFlash.value.copy(flash); if (flashDir) skyU.uFlashDir.value.copy(flashDir);
    skyLight.intensity = lerp(1.5, .8, night); moon.intensity = lerp(.9, .45, night); formLight.intensity = lerp(620, 430, night); lightU.value = 1 + .015 * Math.sin(f * PI2 * 31) + .1 * night;
    for (const m of [snowP, sparkP]) { m.uniforms.uF.value = f; m.uniforms.uPx.value = px; } bulbU.uT.value = f * PI2; topStar.rotation.y = f * PI2; foreBranch.rotation.x = .15 + .012 * Math.sin(f * PI2 * 3);
  }
  return { mirrorRT, drawMirror, update };
}
