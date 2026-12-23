// Shared materials: the room and the objects in the frames share two shaders and differ only in uniforms.
// With few shaders the page opens fast.
import * as THREE from 'three';
import { pattern, swap, NOISE } from '../shared/utils.js';

// Vector form of the noise: exactly the same values, but the eight corners take two operations.
// The shader compiles several times faster and also runs faster.
const N3_HEAD = NOISE.indexOf('float n3(vec3 p)'),
  N3 = NOISE.slice(N3_HEAD, NOISE.indexOf('float fb3(vec3 p)'));
const N3_FAST = `
vec4 h4(vec4 x, vec4 y, float z){ x=fract(x*.1031); y=fract(y*.1031); z=fract(z*.1031);
  vec4 d=x*(z+31.32)+y*(y+31.32)+z*(x+31.32); return fract((x+y+2.*d)*(z+d)); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 x=i.x+vec4(0.,1.,0.,1.), y=i.y+vec4(0.,0.,1.,1.);
  vec4 q=mix(h4(x,y,i.z),h4(x,y,i.z+1.),f.z); vec2 r=mix(q.xy,q.zw,f.y); return mix(r.x,r.y,f.x); }
`;
export const NOISE_FAST = swap(NOISE, N3, N3_FAST);
export function accelerate(m) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    old(sh);
    sh.fragmentShader = swap(sh.fragmentShader, N3, N3_FAST);
  };
  return m;
}

const V3 = (a) => new THREE.Vector3(...a);

// ---------- room ----------
// many: color = x + y*a + z*b; roughness works the same way; bump: relief
const ROOM = {
  smooth: { n: 0, many: [1, 0, 0], rough: [1, 0, 0], bump: 0 },
  po: { n: 1, many: [0.62, 0, 0.5], rough: [0.75, 0.5, 0.5], bump: 0.0012 },
  reel: { n: 2, many: [0.55, 0, 0.6], rough: [0.8, 0.4, 0.45], bump: 0.001 },
  black: { n: 3, many: [0.8, 0.4, 0], rough: [0.9, 0, 0.25], bump: 0.0022 },
  celluloid: { n: 4, many: [0.5, 1.1, 0], rough: [1, 0, 0], bump: 0.002 },
  sheet: { n: 5, many: [0.6, 0.2, 0.55], rough: [1, 0, 0], bump: 0.004 },
  brick: { n: 6, many: [0.6, 0, 0.8], rough: [1, 0, 0], bump: 0 },
};
const ROOM_CODE = `
  vec3 q1=vP*46., q2=vP*5.;
  if(uKind==1){ q1=vec3(length(vP.xz)*90.,vP.y*60.,1.); q2=vP*4.; }
  else if(uKind==2){ q1=vec3(length(vP.xy)*70.,2.,1.); q2=vP*3.5; }
  else if(uKind==4) q1=vec3(length(vP.xz)*160.,1.,3.);
  else if(uKind==5){ q1=vec3(vP.xy*60.,1.); q2=vP*vec3(1.4,.5,1.); }
  else if(uKind==6) q2=vP*6.;
  float a=n3(q1), b=fb3(q2);
  diffuseColor.rgb*=uMany.x+uMany.y*a+uMany.z*b; slR=uRough.x+uRough.y*a+uRough.z*b; slH=a*uBump;
  if(uKind==6){   // brickwork
    vec2 u=vec2(vP.x*2.1,vP.y*5.6); u.x+=.5*mod(floor(u.y),2.); vec2 f=abs(fract(u)-.5);
    float q=smoothstep(.5,.43,f.x)*smoothstep(.5,.38,f.y), t=h12(floor(u));
    diffuseColor.rgb*=mix(.35,.65+.6*t,q); slH=q*.03+b*.03; }`;

export function roomMat(kind, props) {
  const x = ROOM[kind],
    uniforms = { uKind: { value: x.n }, uMany: { value: V3(x.many) }, uRough: { value: V3(x.rough) }, uBump: { value: x.bump } };
  const head = 'uniform int uKind; uniform vec3 uMany,uRough; uniform float uBump;';
  return accelerate(pattern(new THREE.MeshStandardMaterial(props), 'st-room', ROOM_CODE, { uniforms, head }));
}

// ---------- objects in the frames ----------
const FRAME = { smooth: 0, cliff: 1, tower: 2, ice: 3, boat: 4, sail: 5, sand: 6, leaf: 7 };
const FRAME_CODE = `
  if(uKind>0){
    vec3 q1=vP*3.2, q2=vP*30., q3=vP*9.;
    if(uKind==2){ q1=vec3(vP.x*9.,vP.y*2.2,vP.z*9.); q2=vP*38.; }
    else if(uKind==3) q1=vP*2.6;
    else if(uKind==4) q2=vec3(vP.x*3.,vP.y*40.,vP.z*30.);
    else if(uKind==5) q3=vP*7.;
    else if(uKind==6) q1=vP*4.;
    else if(uKind==7) q2=vP*3.;
    float a=fb3(q1); if(uKind==3) q2=vec3(vP.x*3.,vP.y*15.+a*4.,vP.z*3.);
    float b=uKind==1?fb3(vec3(vP.x*5.,vP.y*17.,vP.z*5.)):n3(q2), c=n3(q3);
    vec3 d=diffuseColor.rgb;
    if(uKind==1){ float n=smoothstep(.35,.0,vP.y); d*=(.45+1.1*a)*(.7+.6*b)*(1.-.55*n); slH=a*.12+b*.07; slR=1.-.62*n; }
    else if(uKind==2){   // red and white tower, rows of stone
      float y=vP.y/2.05+.5, t=smoothstep(.325,.33,y)*(1.-smoothstep(.50,.505,y))+smoothstep(.70,.705,y)*(1.-smoothstep(.88,.885,y));
      float s=step(.94,fract(vP.y*13.));
      d=mix(vec3(.83,.79,.72),vec3(.52,.035,.022),clamp(t,0.,1.))*(.66+.55*a)*(.9+.18*b)*(1.-.13*s); slH=b*.006-s*.005; }
    else if(uKind==3){ d=mix(vec3(.16,.52,.62),vec3(.86,.94,.97),smoothstep(-.1,.75,vP.y*.55+a*.75))*(.82+.25*b); slH=a*.07+b*.03; }
    else if(uKind==4){ float s=step(.92,fract(vP.y*13.)); d*=(.65+.7*b)*(1.-.6*s); slH=-s*.01; if(vP.y>.31) d=vec3(.75,.7,.6); }
    else if(uKind==5){ d*=(.86+.2*c)*(1.-.22*step(.965,fract(vP.y*3.4))); slH=b*.003; }
    else if(uKind==6){
      d=mix(d*(.8+.35*a),vec3(.07,.17,.045)*(.6+a),smoothstep(.17,.4,vP.y+(a-.5)*.22)); d*=1.-.4*smoothstep(.1,.02,vP.y); slH=a*.05; }
    else { d=mix(d*(.6+.8*c),vec3(.32,.42,.07),.4*b); }
    diffuseColor.rgb=d; }`;

export const frameMat = (kind, props) =>
  accelerate(pattern(new THREE.MeshStandardMaterial(props), 'frame-object', FRAME_CODE, { uniforms: { uKind: { value: FRAME[kind] } }, head: 'uniform int uKind;' }));
