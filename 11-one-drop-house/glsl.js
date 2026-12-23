// Shared uniforms and pieces of shader: paper, the ink front, stone
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';

// The noise lattice is a 3D texture: the hash is computed here once, not in the shader. The shader compiles much faster and runs lighter.
// One texel holds the values at (x,y), (x+1,y), (x,y+1), (x+1,y+1): smooth noise with 8 corners takes two reads.
function latticeTexture(n = 64) {
  const q = new Uint16Array(n * n * n), d = new Uint16Array(n * n * n * 4), m = n - 1; let u = 5757;
  for (let i = 0; i < q.length; i++) { u = (Math.imul(u, 1664525) + 1013904223) >>> 0; let t = Math.imul(u ^ (u >>> 15), u | 1); t ^= t >>> 7; q[i] = THREE.DataUtils.toHalfFloat(((t ^ (t >>> 14)) >>> 0) / 4294967296); }
  const take = (x, y, z) => q[(x & m) + (y & m) * n + z * n * n];
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { d[i++] = take(x, y, z); d[i++] = take(x + 1, y, z); d[i++] = take(x, y + 1, z); d[i++] = take(x + 1, y + 1, z); }
  const t = new THREE.Data3DTexture(d, n, n, n); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.needsUpdate = true; return t;
}
const N3 = /float n3\(vec3 p\)\{[\s\S]*?f\.z\); \}/;
if (!N3.test(NOISE)) throw new Error('Noise function not found');
export const NOISE_CODE = 'uniform highp sampler3D uSh;\n' + NOISE.replace(N3, `float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); ivec3 k=ivec3(i); vec4 a=mix(texelFetch(uSh,k&63,0),texelFetch(uSh,ivec3(k.xy,k.z+1)&63,0),f.z); vec2 b=mix(a.xy,a.zw,f.y); return mix(b.x,b.y,f.x); }`);

const v = (x) => ({ value: x }), color = (h) => new THREE.Color(h);
export const STONES = [   // light, dark, [kind, roughness]
  { title: ['Travertin', 'Travertine'], a: 0xdccdb6, b: 0xb7a185, kind: 0, r: .62, css: '#d2b48c' },
  { title: ['Marmar', 'Marble'], a: 0xf1efec, b: 0x8d929c, kind: 1, r: .24, css: '#eceae6' },
  { title: ['Bazalt', 'Basalt'], a: 0x5d6067, b: 0x2c2f36, kind: 2, r: .55, css: '#454950' }];
export const WINDOWS = [   // tint and the share it absorbs
  { title: ['Tiniq', 'Clear'], a: 0xcfe2e6, k: .07, css: '#cfe4ea' },
  { title: ['Bronza', 'Bronze'], a: 0x8a5526, k: .40, css: '#a06a34' },
  { title: ['Moviy', 'Blue'], a: 0x2a6fb4, k: .36, css: '#3f86c9' }];

export const U = {
  uDrop: v(new THREE.Vector2()), uFront: v(-5), uBlot: v(0), uRay: v(Array.from({ length: 10 }, () => new THREE.Vector4())),
  uShadowT: v(new THREE.Vector4(0, 0, 0, 1)), uH: v(0), uBuild: v(0), uMat: v(0), uStoneWave: v(1), uGlassWave: v(1), uDoor: v(0), uLeaf: v(0), uClock: v(0),
  uA0: v(color(STONES[0].a)), uB0: v(color(STONES[0].b)), uP0: v(new THREE.Vector2(0, .62)),
  uA1: v(color(STONES[0].a)), uB1: v(color(STONES[0].b)), uP1: v(new THREE.Vector2(0, .62)),
  uO0: v(new THREE.Vector4()), uO1: v(new THREE.Vector4()), uPx: v(600), uThick: v(1), uSkyMix: v(0), uInside: v(0), uSun: v(new THREE.Vector3(0, 1, 0)), uGrid: v(1),
};
for (const n of ['uO0', 'uO1']) { const c = color(WINDOWS[0].a); U[n].value.set(c.r, c.g, c.b, WINDOWS[0].k); }

export const DECL = Object.entries(U).map(([n, u]) => {
  const x = u.value, t = Array.isArray(x) ? 'vec4' : x.isColor || x.isVector3 ? 'vec3' : x.isVector2 ? 'vec2' : x.isVector4 ? 'vec4' : 'float';
  return `uniform ${t} ${n}${Array.isArray(x) ? `[${x.length}]` : ''};`;
}).join('\n');

// has the ink front reached this point. Paper, lines and sheets all compute it the same way.
export const FRONT = `
float arrived(vec2 p){ vec2 q=p-uDrop; float r=length(q); vec2 d=q/max(r,.001);
  return uFront-r-(n3(vec3(d*7.,r*.2))*1.6+n3(vec3(p*1.7,3.))*1.1); }
float matFront(vec3 p, float u){ return u*34.-6.-(p.x*.62+p.y*.75-p.z*.35+10.)+(n3(p*.8)-.5)*3.; }`;

const O = [-10.4, -4.1, 2.8, 11], Z = [-5.8, 2.6, 7];
export const PAPER = `
const vec3 INK=vec3(.012,.026,.36);
float chz(float d,float w){ float a=max(fwidth(d),1e-4); return (1.-smoothstep(w,w+a*1.3,abs(d)))*min(1.,w*1.6/a+.3); }
float uz(float s){ s=fract(s*.42); return step(s,.62)+step(.74,s)*step(s,.86); }
vec3 paper(vec2 p, out float h){
  float a=fb3(vec3(p*.33,1.)), b=n3(vec3(p.x*1.6+a*4.,p.y*6.5,2.)), c=n3(vec3(p*9.,5.)), d=n3(vec3(p*25.,8.));
  vec3 k=vec3(.62,.475,.305)*(.78+.30*a+.09*b+.09*c+.07*d); h=b*.012+c*.016+d*.010;
  k*=1.-.16*smoothstep(.79,.86,n3(vec3(p.x*3.+a*6.,p.y*19.,4.)));
  float y=smoothstep(0.,1.2,arrived(p)); if(y<=0.) return k;
  float l=0., xm=uz(p.y), zm=uz(p.x), bound=step(abs(p.x),23.)*step(abs(p.y-.5),17.5);
  ${O.map((x) => `l=max(l,chz(p.x-(${x.toFixed(2)}),.022)*xm);`).join('')}
  ${Z.map((z) => `l=max(l,chz(p.y-(${z.toFixed(2)}),.022)*zm);`).join('')}
  l*=bound; float r1=length(p-vec2(0.,.5)), r2=length(p-vec2(1.5,9.)), an=atan(p.y-.5,p.x);
  l=max(l,chz(r1-15.2,.028)*step(.22,fract(an*7.6))); l=max(l,chz(r2-7.2,.02)*step(9.4,p.y));
  ${O.map((x) => `l=max(l,chz(length(p-vec2(${x.toFixed(2)},${(.5 + Math.sqrt(Math.max(0, 15.2 ** 2 - x * x))).toFixed(3)}))-.0,.15));`).join('')}
  vec2 g=abs(fract(p/4.2+.5)-.5)*4.2; float t=max(chz(g.x,.014),chz(g.y,.014))*smoothstep(15.6,16.4,r1); l=max(l,t*.62);
  l=max(l,chz(length(p-vec2(-25.,2.))-6.5,.02)*.7); l=max(l,chz(length(p-vec2(25.,-3.))-5.,.02)*.7);
  float s=.7+.45*n3(vec3(p*5.,1.)); return mix(k,INK*(1.2+.8*c),clamp(l*s*y*1.15,0.,.96));
}
// the sign of a tree on the plan: a wavy circle, branches and a center
float petals(vec2 q, float R){ float r=length(q), a=atan(q.y,q.x), t=n3(vec3(a*3.,R,1.)), e=R*(.93+.025*cos(a*17.)+.06*t); float l=chz(r-e,.022); l=max(l,chz(r-e*.8,.016)*step(.3,fract(a*3.5+t)));
  float s=(abs(fract(a*1.7507+.035*sin(r*9.+a*3.))-.5)-.0)*r*.571; l=max(l,chz(s,.016)*step(r,e*.86)*step(.18,r)); return max(l,chz(r-.18,.03)); }
// the ink blot, its rays and the way it soaks into the fibers
vec3 stain(vec3 k, vec2 p, inout float damp){
  vec2 q=p-uDrop; float r=length(q);
  float f=arrived(p), halo=exp(-abs(f-.3)*.75)*step(-6.,f)*smoothstep(26.,4.,uFront)*smoothstep(0.,1.5,uFront);
  if(halo>.01){ float t=pow(n3(vec3(p*vec2(5.,1.6),2.))*n3(vec3(p.yx*vec2(6.,2.),7.)),1.2); k=mix(k,k*vec3(.30,.42,.95),clamp(halo*t*1.9,0.,.75)); }
  if(uBlot>.001&&r<12.){ vec2 d=q/max(r,.001);
    float R=2.5*uBlot*(.42+1.05*pow(fb3(vec3(d*2.6,4.)),1.4)+.8*pow(n3(vec3(d*8.,9.)),4.));
    float m=smoothstep(R,R*.72,r), tl=pow(n3(vec3(d*30.,r*.5)),2.6)*smoothstep(R*2.5,R*.8,r);
    float water=smoothstep(R*1.75,R*.5,r)*(.35+.65*fb3(vec3(p*1.9,6.)));
    k=mix(k,k*vec3(.22,.36,1.),water*.85); m=max(m,tl*.85);
    for(int i=0;i<10;i++){ vec4 n=uRay[i]; float L=n.z*uBlot, s=dot(q,n.xy), e=abs(q.x*n.y-q.y*n.x), goTo=step(0.,s)*step(.2,L);
      float w=(.03+.10*exp(-s*1.1)+.03*n3(vec3(s*2.,float(i),1.)))*step(.18,n3(vec3(s*1.6,float(i)*3.,2.))+.5*step(s,L*.45));
      vec2 u=vec2((s-L)*.55,e); m=max(m,goTo*max((1.-smoothstep(w,w+.05,e))*step(s,L),1.-smoothstep(n.w*.8,n.w,length(u)))); }
    float inside=smoothstep(R*.9,0.,r); vec3 s=mix(vec3(.012,.05,.62),vec3(.004,.008,.10),inside*.8+.35*fb3(vec3(p*2.4,8.))-.1);
    k=mix(k,s,m); damp=max(damp,m*smoothstep(.2,1.,uBlot));
  }
  float gl=max(max(petals(p-vec2(-12.7,-8.2),1.75),petals(p-vec2(-12.6,7.6),1.6)),petals(p-vec2(14.4,-6.4),1.7)); k=mix(k,vec3(.013,.03,.40),gl*.85*smoothstep(0.,1.2,f));
  // shadow of the hanging drop and the blue light it gathers
  vec2 e=p-uShadowT.xy; float g=dot(e,e)/(uShadowT.w*uShadowT.w); k=mix(k,k*vec3(.16,.22,.95)+vec3(.0,.012,.16)*exp(-g*3.),uShadowT.z*exp(-g*.75));
  return k;
}`;

// light from the window: shadow of the bars, soft edges
export const LATTICE = `
vec3 lattice(vec3 w){ if(uGrid<.004) return vec3(1.); vec3 D=uSun; vec2 q=w.xz-D.xz/max(.2,D.y)*w.y; vec2 u=vec2(dot(q,vec2(.80,.60)),dot(q,vec2(-.60,.80)))+vec2(1.2,-1.5);
  float b=smoothstep(1.9,.5,abs(abs(fract(u.x/15.+.5)-.5)*15.)), c=smoothstep(1.5,.4,abs(fract(u.y/10.5+.5)-.5)*10.5); float s=max(b,c*.85);
  float ch=smoothstep(15.,24.,abs(u.y+2.))*.75+smoothstep(20.,34.,abs(u.x))*.6; s=clamp(max(s,ch),0.,1.); return mix(vec3(1.),vec3(.30,.27,.30),s*uGrid); }`;
export const STONE = `
float tilePiece(vec2 q,vec2 o){ q.x+=step(1.,mod(floor(q.y/o.y),2.))*o.x*.5; vec2 g=abs(fract(q/o)-.5)*o; vec2 d=o*.5-g; return min(d.x,d.y); }
// All materials in one place: the noise arguments depend on the kind, the noise itself is computed once (the shader compiles fast).
// t: the kind from plan.js; pr.x: 0 travertine, 1 marble, 2 basalt
vec3 substance(int t, vec3 p, vec3 n, vec3 A, vec3 B, vec2 pr, out float h, out float r, out float mt){
  vec2 q=abs(n.y)>.5?p.xz:abs(n.x)>.5?p.zy:p.xy; float id=dot(abs(n),vec3(3.,7.,11.)); vec3 k=vec3(1.); h=0.; r=pr.y; mt=0.;
  bool ts=t==0, tr=ts&&pr.x<.5, mr=ts&&pr.x>.5&&pr.x<1.5;
  vec3 e1=tr?vec3(q.x*.5,q.y*.8,id):ts?vec3(q*(mr?.77:.7),id):t==3?p*7.:t==4?p*vec3(1.2,1.,1.2):p*vec3(6.,1.6,6.); float w=fb3(e1);
  float s=fb3(tr?vec3(q.x*.9+w*1.5,q.y*3.+w*3.,id):vec3(q*.55,id)+w*1.9);
  float u=n3(tr?vec3(q.x*6.,q.y*17.,id+2.):vec3(q*1.27,id)+w*2.6+4.), z=n3(tr?vec3(q*vec2(19.,34.),id):vec3(q*2.6,id)+w*5.);
  float a=n3(ts?vec3(q*(tr?vec2(11.,17.):vec2(15.)),id):t==1?p*vec3(30.,3.,30.):t==2?p*38.:t==4?p*vec3(9.,1.,42.):p*vec3(3.,30.,30.));
  float b=n3(ts?vec3(q*(tr?37.:42.),id):t==4?p*vec3(42.,1.,9.):p*vec3(26.,5.,26.));
  if(ts){
    if(tr){ k=mix(B,A,smoothstep(.05,.80,s*.78+(a*.6+b*.4)*.22))*(.88+.24*w); float ch=smoothstep(.66,.86,u*.62+z*.38)*smoothstep(.42,.6,s); k*=1.-.36*ch; h=-ch*.02+a*.003; r*=1.+.3*ch; }
    else if(mr){ float v=smoothstep(.055,.0,abs(s-.47))*.85+smoothstep(.05,.0,abs(u*.65+z*.35-.5))*.4; k=mix(A*(.92+.12*w),B,clamp(v*(.4+w),0.,1.)); }
    else { k=mix(B,A,.25+.5*w+.35*(a*b))*(.8+.35*b); h=(a+b)*.008; r*=.8+.4*a; }
    float d=tilePiece(q,abs(n.y)>.5?vec2(1.9,1.9):vec2(2.1,1.05)), j=1.-smoothstep(.006,.022,d); k*=1.-.36*j; h-=j*.012; k*=.94+.12*h13(vec3(floor(q.y/1.05),floor(q.x/2.1),id));
  }
  else if(t==1){ k=vec3(.80,.53,.22)*(.8+.3*a); r=.26+.16*a; mt=1.; }
  else if(t==2){ float c=sin((p.x+p.z)*120.)*sin(p.y*120.); k=vec3(.71,.60,.47)*(.82+.2*a+.05*c); r=.95; h=a*.006; }
  else if(t==3){ k=vec3(.10,.065,.04)*(.5+w); r=1.; h=w*.06; }
  else if(t==4){ k=mix(vec3(.50,.36,.24),vec3(.74,.60,.45),a*.5+b*.5)*(.7+.5*w); r=1.; h=(a+b)*.02; }
  else if(t==5){ k=mix(vec3(.13,.085,.055),vec3(.42,.30,.20),w*.8+b*.25); r=.95; h=(w+b*.6)*.045; }
  else if(t==6) k=vec3(1.,.86,.62);
  else { k=vec3(.26,.14,.07)*(.6+.7*a); r=.4; }
  return k;
}`;
U.uSh = v(latticeTexture());   // after the declarations: the noise code declares this one itself
export const HEAD = NOISE_CODE + '\n' + DECL + FRONT + LATTICE + PAPER + STONE;
