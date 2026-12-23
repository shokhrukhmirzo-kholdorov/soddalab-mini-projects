// The roll: the layer of the old room rolls up to the left as p grows. The shape of its edge is computed here,
// and the mask (materials.js), the mesh of the roll and the pointer target all read this same table.
// coordinate q: the center of the visible area is 0, its half height is 1, its half width is A
import * as THREE from 'three';
import { keys, lerp } from '../shared/utils.js';
import { NOISE, UN } from './noise.js';

const N = 1024, Y0 = -2, Y1 = 2, TAU = Math.PI * 2;
export const EU = {
  uEg: { value: null }, uQ: { value: new THREE.Vector4(1, 1, 0, 0) },   // gl_FragCoord -> q
  uPorthole: { value: new THREE.Vector4(0, 0, 0, 1) },                        // porthole: x, y, radius, unit
  uTip: { value: new THREE.Vector2(0, .5) },                             // end of the roll: its height and slope
  uM: { value: 1 }, uEvening: { value: 0 }, uWind: { value: 0 },
};
export const CURVE_GLSL = `uniform highp sampler2D uEg; uniform vec4 uQ,uPorthole; uniform float uM;
  vec4 curve(float y){ float t=clamp((y+2.)*.25,0.,1.)*${N - 1}.; int i=int(t); return mix(texelFetch(uEg,ivec2(i,0),0),texelFetch(uEg,ivec2(min(i+1,${N - 1}),0),0),fract(t)); }
  float liftOff(vec4 e){ return min(.9,.62*e.z); }   // up to this angle the concrete is still the room itself, after it the sheet begins
  float edgeX(vec4 e){ return e.x+e.y*sin(liftOff(e))*sqrt(1.+e.w*e.w); }`;

const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildRoll() {
  const d = new Float32Array(N * 4), tex = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; EU.uEg.value = tex;
  let kp = -1, km = 0, kL = 0, kS = 0, up = -1, um = 0, us = 0, ue = 1;   // values that depend on p are computed once
  const B = {
    A: 1.5, m: 1,
    // x of the roll line at height y. It strictly falls as p grows
    x(p, y, breath = 0) {
      const { A, m } = B, u = (y + 1) / 2;
      if (kp !== p || km !== m) { kp = p; km = m; kL = m * keys(p, [[0, 1.5], [.3, 1.85], [.62, .5], [.88, .1], [1, .06]]); kS = m * keys(p, [[0, 0], [.22, 0], [.58, .13], [.9, .035], [1, .02]]); }
      const L = kL, S = kS;
      const v = Math.min(1, Math.max(0, u)), slanted = u < 0 ? u * 1.6 : u > 1 ? 1 + (u - 1) * .5 : lerp(v, 1 - (1 - v) ** 1.6, 1 - ramp(.3, .62, p));
      return lerp(A + .04 * m + .75 * m, -A - .62 * m, p) + L * (slanted - .5) + S * Math.sin(u * TAU) * (1 + breath) + breath * .05 * m * ramp(0, .1, p) * Math.sin(u * 4 + 1);
    },
    // end of the roll: below this height the sheet has only just lifted, above it the layers roll up
    detail(p) {
      const j = keys(p, [[0, -.95], [.115, -.78], [.34, -.02], [.55, .10], [.87, .16], [1, .16]]); if (p > .6) return j;
      let a = -1.2, b = 1; for (let i = 0; i < 14; i++) { const o = (a + b) / 2; if (B.x(p, o) < B.A - .26 * B.m) a = o; else b = o; }   // the end stays in the picture on a narrow screen too
      return lerp(Math.min(j, a), j, ramp(.42, .6, p));
    },
    rolled(p, y) { if (up !== p || um !== B.A) { up = p; um = B.A; us = B.detail(p); ue = Math.min(1, B.m * 1.1) * keys(p, [[0, .10], [.34, .15], [.55, .40], [.87, .55], [1, .55]]); } return ramp(us - ue, us + ue, y); },
    // the handle sits on the lifted sheet: this far to the right of the roll line
    handlePlace: (p, y) => B.radius(p, y) * .7 * ramp(0, .2, p) * (1 - ramp(.9, 1, p)),
    radius(p, y) { const k = B.rolled(p, y); return B.m * lerp(lerp(.13, .30, ramp(.08, .5, p)), lerp(.10, .20, ramp(.1, .5, p)), k); },
    // share of the new room, 0..1, measured along the visible edge of the old sheet
    share(p) { let s = 0; for (let i = 0; i < 21; i++) { const y = -1 + i / 10; s += Math.min(1, Math.max(0, (B.A - B.x(p, y) - B.radius(p, y) * ramp(.1, .3, p)) / (2 * B.A))); } return s / 21; },
    rollForShare(k) { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (B.share(m) < k) a = m; else b = m; } return k >= .999 ? 1 : k <= .001 ? 0 : (a + b) / 2; },
    rollAt(x, y) { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (B.x(m, y) > x) a = m; else b = m; } return (a + b) / 2; },
    update(p, breath) {
      const { A, m } = B, low = -1.02 - 4 * ramp(.24, .46, p), Tq = lerp(6.2, 7.9, ramp(.1, .3, p)), dy = (Y1 - Y0) / (N - 1), edge = .03 + .7 * ramp(.1, .3, p);   // the wall outside the picture rolls up as well
      for (let i = 0; i < N; i++) {
        const y = Y0 + i * dy, f = B.x(p, y, breath), f1 = (B.x(p, y + .01, breath) - B.x(p, y - .01, breath)) / .02, k = 1 / Math.hypot(1, f1);
        const L = Math.max(0, Math.min((A + edge - f) / k, f1 > .01 ? (y - low) / (f1 * k) : 9));
        const R = Math.min(B.radius(p, y), L / 1.9) + 1e-5;
        const T = Math.min(L / R, lerp(1.32, Tq, B.rolled(p, y)));
        const torn = .026 * Math.sin(y * 23 + 1.3 * Math.sin(y * 41)) + .018 * Math.sin(y * 67 + 2) + .010 * Math.sin(y * 131);   // edge of the broken plaster
        d[i * 4] = f; d[i * 4 + 1] = R; d[i * 4 + 2] = Math.max(0, T + torn * Math.min(1, T)); d[i * 4 + 3] = f1;
      }
      EU.uTip.value.set(us, .85); tex.needsUpdate = true;
    },
  };
  return B;
}

// ---------- the roll and the ring of the porthole: one shader, two shapes ----------
const VERT = `attribute vec4 aB; varying vec3 vN; varying vec2 vQm; varying vec4 vX; varying vec2 vEk; uniform vec4 uPixel; uniform float uK; uniform vec2 uTip; ${CURVE_GLSL}
  // aB: s (along), t (around), face (+1 back, -1 front), kind (0 roll, 1 porthole)
  vec3 coil(float s, float t, float h){ float y=s; vec4 e=curve(y); float th=t*e.z, r=e.y*(1.-.066*max(th-1.4,0.)); vec2 n=vec2(1.,-e.w)/sqrt(1.+e.w*e.w);
    r+=h; float z=e.y-r*cos(th); return vec3(vec2(e.x,y)+n*(r*sin(th))+vec2(e.w,1.)*n.x*(z*uTip.y), z); }   // the axis leans towards the viewer, so the spiral at the end of the roll is visible
  vec3 loop(float a, float b, float h){ float f=a*18.85, l=max(f/6.2832-1.,0.), r=uPorthole.z; float ph=f+2.2-(1.-uK)*3.; float ke=1.-smoothstep(.70,1.,a);
    float en=r*(.02+ke*(.105+.075*cos(ph-2.3))), ri=r*(.985+.115*l); vec2 c=uPorthole.xy+vec2(-.05,.035)*r*l; float w=b*2.1;
    float rr=ri+en*(1.-cos(min(w,1.5708)))+en*.55*max(w-1.5708,0.)-h*.4; return vec3(c+vec2(cos(ph),sin(ph))*rr, r*(.02+.13*l)+en*.9*sin(w)+h); }
  vec3 placeOf(float s,float t,float h){ return aB.w>.5?loop(s,t,h):coil(s,t,h); }
  void main(){ if(aB.w>.5&&uPorthole.z<.004){ gl_Position=vec4(0.,0.,2.,1.); return; }   // a closed porthole is not visible
    float thick=(aB.w>.5?.018*smoothstep(0.,.2,uPorthole.z):.021)*uM*aB.z, j=aB.x, S=aB.w>.5?j:clamp(uTip.x+2.6*(.22*j+.78*j*j*j),-2.,2.); vec3 p=placeOf(S,aB.y,thick), a=placeOf(S+.002,aB.y,thick)-placeOf(S-.002,aB.y,thick), b=placeOf(S,min(aB.y+.004,1.),thick)-placeOf(S,max(aB.y-.004,0.),thick);
    vec3 n=cross(b,a); n=length(n)>1e-12?normalize(n):vec3(0.,0.,1.); if(aB.w<.5) n=-n; vN=n*aB.z; vX=vec4(S,aB.y,aB.z,aB.w); vEk=curve(S).yz; vQm=aB.w>.5?vec2(aB.x*9.,aB.y*.5):vec2(S,aB.y*vEk.y*vEk.x);
    float w=1.-p.z*.32; vec2 px=(p.xy-uQ.zw)/uQ.xy; gl_Position=vec4((px*uPixel.xy*2.-1.)*w,(-.95-p.z*.02)*w,w); }`;
const FRAG = `varying vec3 vN; varying vec2 vQm; varying vec4 vX; varying vec2 vEk; uniform float uM,uEvening; ${NOISE}
  vec3 bump(vec3 N, float h){ vec3 vp=vec3(gl_FragCoord.xy*.0016,0.); vec2 g=vec2(dFdx(h),dFdy(h)); return normalize(N+vec3(-g,0.)); }
  void main(){ bool ring=vX.w>.5; vec3 N=normalize(vN); vec3 q=vec3(vQm*3./uM,ring?4.:1.);
    float th=vX.y*vEk.y, al0=1.; if(!ring){ float ko=min(.9,.62*vEk.y); al0=smoothstep(.1*ko,ko,th); if(al0<.004||(vX.z>0.&&al0<1.)) discard; }   // the concrete joins the floor smoothly
    float a=fb3(q*2.2), b=fb3(q*8.+3.), c=fb3(q*31.); vec3 al; float h;
    if(ring){ al=mix(vec3(.86,.75,.6),vec3(.93,.83,.69),a); h=b*1.2+c*.25; }
    else if(vX.z>0.){ // back face: the underside of the peeled plaster
      float d=smoothstep(.50,.53,a+.22*(b-.5)+.1*(c-.5)); al=mix(vec3(.62,.555,.47),vec3(.43,.385,.325),d)*(.62+.42*b+.34*c); h=b*1.6+c*1.5+d*.35; }
    else { al=vec3(.40,.39,.37)*(.62+.7*a)*(.8+.3*b); h=b*3.+c*.8; }
    N=bump(N,h*.36);
    float side=N.x*.5+.5, up=N.y*.5+.5;
    vec3 cool=vec3(.56,.555,.54), il=mix(vec3(.98,.80,.58),vec3(.85,.54,.30),uEvening);
    vec3 E=mix(cool*mix(1.,.55,uEvening),il,smoothstep(.12,.95,side))*(.26+.34*max(N.z,0.)+.24*up);
    E+=vec3(1.,.93,.8)*(1.-.6*uEvening)*pow(max(dot(N,normalize(vec3(-.12,.42,.88))),0.),3.6)*.95;
    E+=vec3(1.,.72,.42)*pow(max(dot(N,normalize(vec3(.86,.1,.3))),0.),3.)*.75;
    float ao=1.;
    if(ring){ ao=mix(1.,.34,smoothstep(.35,1.,vX.y)*(1.-smoothstep(.55,.72,vX.x)))*mix(.72,1.,smoothstep(0.,.18,vX.y)); E=mix(E,E*vec3(1.12,.96,.78),.8)*.98; }
    else { ao=vX.z<0.?mix(.95,.34,smoothstep(1.4,4.6,th)):mix(.34,1.,smoothstep(.5,1.9,th))*mix(1.,.5,smoothstep(4.8,6.4,th)); }
    float rim=ring?1.-smoothstep(.0,.035,vX.y):smoothstep(-.030,-.012,(vX.y-1.)*vEk.x*vEk.y/uM); al=mix(al,ring?vec3(.98,.9,.76):vec3(.95,.89,.79),rim*.8);
    gl_FragColor=vec4(al*E*ao*(ring?.70:.74),al0); }`;

function grids() {
  const v = [], ix = [], row = (S, T, s0, s1, kind, face) => {
    const b = v.length / 4; for (let j = 0; j <= S; j++) for (let i = 0; i <= T; i++) v.push(s0 + (s1 - s0) * j / S, i / T, face, kind);
    for (let j = 0; j < S; j++) for (let i = 0; i < T; i++) { const a = b + j * (T + 1) + i, c = a + T + 1; ix.push(a, a + 1, c, c, a + 1, c + 1); } return b; };
  const edge = (a, b, S, T, i) => { for (let j = 0; j < S; j++) { const p = a + j * (T + 1) + i, q = b + j * (T + 1) + i, k = T + 1; ix.push(p, q, p + k, p + k, q, q + k); } };
  const S = 340, T = 88; let a = row(S, T, -1, 1, 0, 1), b = row(S, T, -1, 1, 0, -1); edge(a, b, S, T, T);
  const S2 = 300, T2 = 14; a = row(S2, T2, 0, 1, 1, 1); b = row(S2, T2, 0, 1, 1, -1); edge(a, b, S2, T2, 0); edge(a, b, S2, T2, T2);
  const g = new THREE.BufferGeometry(); g.setAttribute('aB', new THREE.Float32BufferAttribute(v, 4)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(v.length / 4 * 3), 3)); g.setIndex(ix); return g;
}

export function buildCoil() {
  const uPixel = { value: new THREE.Vector4(1, 1, 0, 0) }, uK = { value: 0 };
  const m = new THREE.Mesh(grids(), new THREE.ShaderMaterial({ uniforms: { ...EU, uN: UN, uPixel, uK }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true }));
  m.frustumCulled = false; m.renderOrder = 5; m.uPixel = uPixel.value; m.uK = uK; return m;
}
