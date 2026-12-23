// Liquid silver: a single wave that rises around the car, with streams and drops torn from its tips.
// Everything gathers towards the body and sinks into it. One kind of material, two draw calls.
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { sideZ, hoveredY, carBodyF } from './shape.js';

// ---------- stream: a tube with a round end that moves along a Bezier path ----------
const STREAM = `
  attribute vec4 a0,a1,a2,a3,a4; attribute float aD; uniform float uS;
  // a sum of sines instead of noise, so the shader is ready sooner (around 0..1)
  vec3 ripple3(float s,float h,float t){ return .5+.27*sin(vec3(s*5.3,s*4.7,s*6.1)+h*vec3(1.7,2.9,4.3)+t*vec3(2.1,1.7,2.4))+.15*sin(vec3(s*11.7,s*13.1,s*12.3)+h*vec3(5.1,3.7,7.9)-t*2.9); }
  vec3 decorate(float t){ float k=1.-t; return a0.xyz*k*k*k+a1.xyz*3.*k*k*t+a2.xyz*3.*k*t*t+a3.xyz*t*t*t; }
  vec3 center(float s){ float q=smoothstep(0.,.3,s)*smoothstep(1.,.75,s), t=uS*.5; vec3 p=decorate(s);
    return p+(ripple3(s,a4.x,t)-.5)*.46*q*a4.w; }
  vec3 shape(vec2 q,float head,float tail){
    float u=q.x, f=q.y, s=mix(tail,head,u), e=.012; vec3 c=center(s), T=normalize(center(min(s+e,1.))-center(max(s-e,0.))+1e-5);
    vec3 A=normalize(cross(T,vec3(.31,.21,.93))), B=cross(A,T); float w=a4.z*s+a4.x; vec3 X=A*cos(w)+B*sin(w), Y=B*cos(w)-A*sin(w);
    float qk=mix(1.1,9.,smoothstep(0.,.40,head-tail)), bu=clamp((1.-u)*qk,0.,1.), du=clamp(u*qk,0.,1.), snap=smoothstep(.0,.10,tail);      // the end is round; the side connected to the floor stays open
    float soft=sqrt(bu*(2.-bu))*mix(1.,sqrt(du*(2.-du)),snap);
    float bulge=exp(-pow((u-.90)/.075,2.))*a4.y, neck=.30+.62*smoothstep(.2,.8,ripple3(s*1.6,a4.x*3.,uS*.3).x)+.95*pow(smoothstep(.40,.0,s),1.5);
    float r=a0.w*soft*(neck*smoothstep(0.,.12,head-tail)+.75*bulge), flatten=1.+(a1.w-1.)*(1.-bulge)*sin(3.1416*clamp(u,0.,1.));
    return c+X*cos(f)*r*flatten+Y*sin(f)*r/sqrt(flatten); }
  void point(out vec3 P,out vec3 N){ float hv=(uS-a2.w)/aD, q=clamp(hv,0.,1.), head=q*q*(3.-2.*q)*.4+q*.6, tail=min(clamp(hv-a3.w,0.,1.),head); vec2 p=position.xy;
    P=shape(p,head,tail); vec3 a=shape(p+vec2(.02,0.),head,tail)-shape(p-vec2(.02,0.),head,tail), b=shape(p+vec2(0.,.15),head,tail)-shape(p-vec2(0.,.15),head,tail), n=cross(b,a);
    N=length(n)>1e-10?normalize(n):normalize(P-center(mix(tail,head,p.x))+1e-5); if(hv<=0.||hv>=1.+a3.w) P=vec3(0.,-5.,0.); }`;

// ---------- crown: one wave that rises from a pool on the floor. Several tongues are pulled out of the same sheet ----------
// tongue: [angle, width, height, which way the tip curls along the circle, outward lean, delay]
const LANG = [
  [4.02, .24, 1.95, 1.0, .22, 0], [3.42, .20, 1.05, -.9, .45, .18], [4.42, .17, 1.22, 1.0, .25, .30], [4.84, .20, 1.62, -.9, .20, .12],
  [5.30, .20, 1.95, 1.0, .20, .36], [5.72, .17, 1.45, -.8, .30, .22], [6.16, .22, 1.70, -.9, .50, .06], [.55, .20, .72, -.7, .55, .28],
];
const vecText = (L) => L.map((q) => q.toFixed(3)).join(',');
const CROWN = `
  uniform float uS,uB,uR,uT[${LANG.length}];
  const vec4 A1[${LANG.length}]=vec4[](${LANG.map((q) => `vec4(${vecText(q.slice(0, 4))})`).join(',')});
  const float A2[${LANG.length}]=float[](${LANG.map((q) => q[4].toFixed(3)).join(',')});
  vec2 trail(float f){ float c=cos(f), s=sin(f); return vec2(sign(c)*pow(abs(c),.72)*2.52,sign(s)*pow(abs(s),.80)*1.22); }
  vec4 gA; float gO;   // the tongue closest to this point
  // soft noise made of sines (0..1): the shader is ready sooner
  float sn(vec3 p){ return .5+.27*sin(p.x*1.9+1.3*sin(p.y*1.7+p.z))+.23*sin(p.y*2.3+p.z*1.6+1.1*sin(p.x*1.3-p.z*.7)); }
  void nearestTongue(float f){ float yq=-1.; for(int i=0;i<${LANG.length};i++){ float m=A1[i].x+.05*sin(uS*.715+float(i)*2.1), e=f-m; e-=6.28318*floor(e/6.28318+.5); float g=exp(-e*e/(A1[i].y*A1[i].y));
    if(g>yq){ yq=g; gA=vec4(m,A1[i].y,A1[i].z*uT[i],A1[i].w); gO=A2[i]; } } }
  vec3 shape(vec2 q){ float f=q.x, k=q.y, t=uS*.55, s=k<1.?k:2.-k, roof=k<1.?1.:-1.;
    float d=f-gA.x; d-=6.28318*floor(d/6.28318+.5); float side=exp(-d*d/(gA.y*gA.y)), H=gA.z, bs=gA.w, og=gO;
    side*=1.-.17*(1.-side*side)*(1.+sin(f*41.+t*2.)*.6+sin(f*67.-t*1.4)*.4);   // an uneven edge with small tongues
    // low wave: a swell that travels around the car
    float swell=.5+.32*sin(f*5.+t*1.5+1.2*sin(f*2.-t))+.18*sin(f*11.-t*2.1), low=uB*(.12+.27*swell*swell+.06*sn(vec3(cos(f)*4.,sin(f)*4.,t*1.4)));
    // every column follows the common stem (arc) of its tongue up to its own edge: the edges are low, the middle reaches the tip
    float score=smoothstep(.0,.9,H), sc=clamp((s*side-.16)/.84,0.,1.), k1=smoothstep(.0,.16,sc)*score, breadth=d*(.45+.95*H)*(1.-.60*smoothstep(.0,.65,sc)); f-=d*k1;
    vec2 o=trail(f), n=normalize(vec2(o.x*.42,o.y*1.3)), u=normalize(vec2(-sin(f)*1.6,cos(f)));
    if(gA.x>3.8&&gA.x<4.2) u=normalize(mix(u,vec2(.94,.34),k1));   // the largest curl is seen from its side on every screen
    float fi=-1.10+(1.9+1.28*H)*pow(sc,1.08), kr=mix(1.,.38,sc*sc), r=.5*H*kr*(1.+.42*(sn(vec3(H*9.,sc*3.2-t*.5,t*.6))-.5)*smoothstep(.1,.5,sc)), sl=mix(s,.45+.4*sc,k1);
    float y0=low*s*s*(1.35-.35*s), y1=.5*H*(.95+.05*sc)+1.05*r*sin(fi)-breadth*bs*sin(fi), yo=-.34+.36*sl+.30*low*sl*sl+og*H*sc*(1.-.45*sc);
    vec2 yq=u*k1*(bs*r*(.4-cos(fi))*.8+breadth*cos(fi));
    // lines and thickness along the flow, with a round lip at the edge
    float ripples=sin(f*46.+s*5.+3.*sin(f*7.+t))*.5+sin(f*21.-s*3.+t*2.)*.5, lab=exp(-pow((s-.93)/.06,2.));
    float thick=(.022+.060*(1.-s)*(1.-s)*(1.-k1)+.014*lab+k1*(.030*(1.-sc)+.045*exp(-pow((sc-.97)/.07,2.)))+.008*ripples*s*(1.-k1))*sqrt(max(0.,1.-pow(s,18.)))*(uB*.9+.1);
    vec3 white=vec3(o*2.6,sl*1.3-t*1.1); float ripple=((sn(white)-.5)*.30+abs(sn(white*vec3(2.3,2.3,1.2)+5.)-.5)*.17)*smoothstep(0.,.35,s)*uB+k1*(.034*sin(breadth*22.+sc*8.-t*2.)+.022*sin(sc*17.-breadth*11.+t));
    vec2 p=o*uR+n*(yo*mix(.35,1.,uB)+ripple+thick*roof)+yq; return vec3(p.x,-.035+.045*uB*smoothstep(0.,.25,s)+mix(y0,y1,k1)+thick*roof*.35+.012*ripples*s*(1.-s)*(1.-k1)*uB,p.y); }
  void point(out vec3 P,out vec3 N){ vec2 p=position.xy; nearestTongue(p.x); P=shape(p); float dk=p.y<1.?.02:-.02; vec3 a=shape(p+vec2(.012,0.))-P, b=(shape(p+vec2(0.,dk))-P)*sign(dk), n=cross(b,a); N=length(n)>1e-10?normalize(n):vec3(0.,1.,0.); if(uB<.004) P=vec3(0.,-5.,0.); }`;
// tip of a tongue: streams tear off here
function tipOf([f, , H, b, og]) {
  const fi = .8 + 1.28 * H, r = .19 * H, k = .02 + og * H * .55, uf = b * r * (.4 - Math.cos(fi)) * .8;
  const c = Math.cos(f), s = Math.sin(f), x = Math.sign(c) * Math.abs(c) ** .72 * 2.52, z = Math.sign(s) * Math.abs(s) ** .80 * 1.22, l = Math.hypot(x * .42, z * 1.3), large = f > 3.8 && f < 4.2, ul = Math.hypot(s * 1.6, c), ux = large ? .94 : -s * 1.6 / ul, uz = large ? .34 : c / ul;
  return [x + x * .42 / l * k + ux * uf, .5 * H + 1.05 * r * Math.sin(fi), z + z * 1.3 / l * k + uz * uf];
}

function material(U, head, title) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a9ea5, metalness: 1, roughness: .05, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\n' + head)
      .replace('#include <beginnormal_vertex>', 'vec3 nqP, objectNormal; point(nqP,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=nqP; vP=nqP;');
    // very bright reflections are softened; amber light bends in near the floor
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <opaque_fragment>', `
      { float ch=1.-abs(dot(normalize(normal),normalize(vViewPosition))); vec3 nw=inverseTransformDirection(normal,viewMatrix);
        outgoingLight+=vec3(1.,.42,.07)*smoothstep(.75,.0,vP.y)*(.10+.9*pow(max(0.,sin(nw.x*5.+nw.z*4.+vP.y*3.)),3.))*(.25+.75*ch)*.55; outgoingLight+=vec3(.75,.80,.88)*pow(ch,3.)*.28;
        outgoingLight/=1.+outgoingLight*.38; }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'gl-liquid-' + title; return mat;
}
function grille(n, m, f) {   // a grid of n x m, position.xy = parameters
  const P = [], I = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) P.push(...f(i / n, j / m), 0);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  return [new THREE.Float32BufferAttribute(P, 3), new THREE.Float32BufferAttribute(new Float32Array(P.length), 3), I];
}

export function buildLiquid(low) {
  const R = mulberry32(178), r = (a, b) => a + (b - a) * R(), A = [[], [], [], [], []], D = [];
  const reachTime = (y) => 4.4 + 3.1 * Math.min(1, Math.max(.05, (y + .42) / 2.05));   // the moment the coating reaches this height
  const add = (P, { r: rr, flatten = 1, lasting = 2, long = .6, turn = 1, pulse = 1, thick = 1, arrive }) => {
    const w = [rr, flatten, (arrive ?? reachTime(P[3][1])) - lasting, long];
    for (let i = 0; i < 4; i++) A[i].push(...P[i], w[i]);
    A[4].push(r(0, 40), pulse, turn, thick); D.push(lasting);
  };
  const side = (x, y, s) => [x, y, s * (carBodyF(x, y, .1) < 0 ? sideZ(x, y) : .3)], hovered = (x, z) => [x, hoveredY(x, Math.abs(z)), z];
  // 1) thick streams that tear off the tip of every tongue and sink into the body
  for (const q of LANG) {
    const a = tipOf(q), t = Math.sin(q[0]) > .4 ? side(1.9, .7, 1) : hovered(Math.max(-1.8, Math.min(1.8, a[0] * .66)), a[2] < -.3 ? r(-.55, -.2) : .3), k = a[1] + r(.25, .55);
    add([a, [a[0] * 1.02 + r(-.25, .25), k, a[2] * 1.04], [t[0] * .55 + a[0] * .45, Math.max(k, t[1] + .45), t[2] * .55 + a[2] * .45], t], { r: r(.050, .075), flatten: r(1.05, 1.4), lasting: r(1.7, 2.1), long: r(.60, .80), turn: r(-2, 2), pulse: .85, arrive: 7.35 + q[5] * 1.6 + r(0, .3) });
  }
  // 2) thin threads between them
  for (let i = 0; i < (low ? 4 : 7); i++) {
    const q = LANG[(i * 3 + 1) % LANG.length], a = tipOf(q), t = hovered(Math.max(-1.8, Math.min(1.8, a[0] * .5 + r(-.4, .4))), r(-.5, .1));
    add([a, [a[0] + r(-.6, .6), a[1] + r(.2, .7), a[2] * 1.1], [t[0] * .5 + a[0] * .5, t[1] + r(.5, .9), t[2] * .5 + a[2] * .5], t], { r: r(.020, .036), lasting: r(1.6, 2.2), long: r(.34, .5), turn: r(-2, 2), arrive: r(7.3, 8.4) });
  }
  // 3) drops: long and round ones
  for (let i = 0; i < (low ? 40 : 84); i++) {
    const f = r(0, 6.28), old = Math.sin(f) > .25, k = r(2.0, 3.1), x = Math.cos(f) * k * 1.15, z = Math.sin(f) * k * .72, t = hovered(r(-1.9, 1.9), r(-.6, .5));
    add([[x, -.06, z], [x * 1.05, r(.7, old ? 1.2 : 2.7), z * 1.05], [t[0] * .8 + x * .3, t[1] + r(.3, 1.1), t[2] + z * .3], t], { r: r(.012, .040), lasting: r(1.7, 2.8), long: r(.004, .016), turn: 0, pulse: 1.1, thick: .5, arrive: r(5.8, 8.7) });
  }
  const U = { uS: { value: 0 }, uB: { value: 0 }, uR: { value: 1 }, uT: { value: new Float32Array(LANG.length) } }, g = new THREE.InstancedBufferGeometry(), o = new THREE.Group();
  let q = grille(low ? 30 : 52, low ? 10 : 16, (u, f) => [u, f * Math.PI * 2]);
  g.setAttribute('position', q[0]); g.setAttribute('normal', q[1]); g.setIndex(q[2]);
  A.forEach((a, k) => g.setAttribute('a' + k, new THREE.InstancedBufferAttribute(new Float32Array(a), 4)));
  g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(D), 1)); g.instanceCount = D.length;
  q = grille(low ? 260 : 440, low ? 32 : 48, (u, k) => { const a = 1 - k * 2; return [u * Math.PI * 2, 1 - Math.sign(a) * Math.abs(a) ** 1.6]; });
  const t = new THREE.BufferGeometry(); t.setAttribute('position', q[0]); t.setAttribute('normal', q[1]); t.setIndex(q[2]);
  for (const m of [new THREE.Mesh(g, material(U, STREAM, 'stream')), new THREE.Mesh(t, material(U, CROWN, 'crown'))]) { m.frustumCulled = false; o.add(m); }
  const st = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  return {
    o,
    update(v) {
      U.uS.value = v; U.uB.value = st(3.9, 5.0, v) * (1 - st(7.0, 8.7, v)); U.uR.value = 1.04 - .26 * st(6.8, 8.7, v);
      LANG.forEach((q, i) => { U.uT.value[i] = st(4.1 + q[5], 5.7 + q[5], v) * (1 - st(6.5 + q[5], 8.1 + q[5], v)); });
      o.visible = v > 1.6 && v < 11.2;
    },
  };
}
