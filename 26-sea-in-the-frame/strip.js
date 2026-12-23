// Film strip and frame card: holes, amber edges, bending, the seam of the splice
import * as THREE from 'three';
import { pattern, swap } from '../shared/utils.js';
import { roomMat, accelerate, NOISE_FAST as NOISE } from './materials.js';
import { TW, TH, CH, PW, PH, SLOT } from './settings.js';

// uEg: x bulge during the splice, y bend in the projector, z height where the bend starts; uSil: place along the strip
const BEND = /* glsl */ `uniform vec3 uEg; uniform vec2 uSlide; uniform vec3 uHalf;   // uYar: half (-1|0|1), gap, turn
  vec3 bend(vec3 p){ if(uHalf.x!=0.){ float a=uHalf.x*uHalf.y*.55; p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; p.x+=uHalf.x*uHalf.y; }
    float X=p.x+uSlide.x, Y=p.y+uSlide.y; p.z-=uEg.x*(.26*X*X-.05*X); p.y+=uEg.x*(.03*sin(X*3.1+.6)-.10*X*X*smoothstep(-.2,1.3,X)-.02*X*X);
    float b=max(0.,uEg.z-.62-Y), t=max(0.,Y-uEg.z-.60); p.x+=uEg.y*(.62*b*b-.16*t*t); p.z+=uEg.y*(.18*b-.55*t*t); return p; }`;
const SEAM = 'float seam(float y){ return -.03+.045*sin(y*8.+.5)+.02*sin(y*21.+1.)+.008*sin(y*47.); }';
export const egItsForm = () => ({
  uEg: { value: new THREE.Vector3(0, 0, -9) },
  uSlide: { value: new THREE.Vector2() },
  uHalf: { value: new THREE.Vector3() },
});

// kind: 0 hanging strip, 1 border of a card, 2 film end arriving for the splice. One shader for all three.
const n = (x) => (Number.isInteger(x) ? x + '.' : String(x));
const SHEET_CODE = `
    vec2 p=vP.xy; bool hanging=uKind==0, tipOf=uKind==2; float ar=tipOf?p.y:p.x, bo=tipOf?p.x:p.y;
    float d0=tipOf?abs(p.y)-${n(CH / 2)}:qt(p,vec2(${n(TW / 2)},hanging?${n(TH / 2)}:${n(CH / 2)}),hanging?.075:.05);
    float aa=fwidth(d0)+1e-5, qr=1.-smoothstep(-aa,0.,d0); if(qr<=0.) discard;
    float dh=qt(vec2(abs(ar)-(tipOf?.355:.473),mod(bo,.14)-.07),tipOf?vec2(.036,.024):vec2(.026,.036),.011); if(hanging&&abs(bo)>1.38) dh=9.;
    qr*=smoothstep(0.,aa,dh); if(qr<=0.) discard;
    if(uHalf.x!=0.){ float q=(p.x-seam(p.y))*uHalf.x; qr*=smoothstep(0.,aa,q); if(qr<=0.) discard; totalEmissiveRadiance+=vec3(1.,.5,.14)*exp(-q*70.)*3.*uHalf.z; }
    float dw;   // picture window
    if(hanging){ dw=qt(vec2(p.x,mod(p.y+${n(SLOT / 2)},${n(SLOT)})-${n(SLOT / 2)}),vec2(.405,.385),.04); if(abs(p.y)>${n(SLOT * 1.5)}) dw=9.; }
    else if(tipOf) dw=qt(vec2(mod(p.x-.28,1.1)-.55,p.y),vec2(.5,.30),.03);
    else { dw=qt(p,vec2(${n(PW / 2)},${n(PH / 2)}),.022); qr*=smoothstep(0.,aa,dw); if(qr<=0.) discard; }
    bool card=uKind==1;
    float ch=fb3(vec3(p*3.,2.)), mt=n3(vec3(p*vec2(60.,7.),1.)), yo=.45+.85*fb3(vec3(p*1.7+uF,5.));
    vec3 am=vec3(.17,.050,.012)*(.55+.8*ch)*(.88+.2*mt); diffuseColor.rgb=am; diffuseColor.a=card?1.:mix(.93,.80,smoothstep(0.,-.12,d0));
    vec3 rg=mix(vec3(1.,.40,.085),vec3(1.,.10,.05),uRefused); float k=(card?1.:.62)+uGlow*1.5;
    // a line never gets thinner than a pixel: no jagged edges far away, and the brightness is kept
    vec3 en=min(vec3(190.,230.,230.),vec3(.95/aa)), es=en/vec3(190.,230.,230.);
    float ln=exp(d0*en.x)*1.7*es.x+exp(-dh*en.y)*.8*es.y+exp(-abs(dw)*en.z)*.95*es.z;
    float hl=exp(d0*24.)*.07+exp(-abs(dw)*30.)*.045+exp(-dh*40.)*.035;
    totalEmissiveRadiance+=rg*(ln*yo+hl)*k+am*.16*(1.+uGlow);
    if(!card&&dw<0.){ diffuseColor.rgb=vec3(.020,.011,.007)*(1.+.6*ch); diffuseColor.a=.60; totalEmissiveRadiance+=rg*uGlow*(.035+.08*exp(dw*14.)); }
    diffuseColor.a*=qr; slH=ch*.004+mt*.0008; slR=.8+.7*ch;`;
const SHEET_HEAD = `uniform float uGlow,uRefused,uF; uniform int uKind; uniform vec3 uHalf; ${SEAM}
  float qt(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }`;
function sheetMat(kind, E) {
  const U = { ...E, uKind: { value: kind }, uGlow: { value: 0 }, uRefused: { value: 0 }, uF: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    side: THREE.DoubleSide,
    forceSinglePass: true, // a thin plane: front and back need no separate passes
    transparent: true,
  });
  accelerate(pattern(m, 'sheet', SHEET_CODE, { uniforms: U, head: SHEET_HEAD }));
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    old(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', `#include <common>\n${BEND}`);
    sh.vertexShader = swap(sh.vertexShader, 'vP=position; vNo=normal; vQ=uv;', 'vP=position; vNo=normal; vQ=uv; transformed=bend(transformed);');
  };
  m.U = U;
  return m;
}

const PICTURE_V = `varying vec2 vU; varying vec3 vP; varying vec3 vV; ${BEND} void main(){ vU=uv; vP=position; vec4 q=modelViewMatrix*vec4(bend(position),1.); vV=q.xyz; gl_Position=projectionMatrix*q; }`;
function pictureMat(E) {
  const U = { ...E, uT: { value: null }, uK: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.DoubleSide,
    vertexShader: PICTURE_V,
    fragmentShader: `
    uniform sampler2D uT; uniform float uK; uniform vec3 uHalf; varying vec2 vU; varying vec3 vP; varying vec3 vV; ${SEAM} ${NOISE}
    void main(){ float q=1.; if(uHalf.x!=0.){ q=(vP.x-seam(vP.y))*uHalf.x; if(q<0.) discard; }
      vec3 c=texture2D(uT,vU).rgb; vec2 e=abs(vU-.5)*2.; float v=1.-.42*pow(max(e.x,e.y),7.)-.12*dot(e,e)*.5; c*=v*uK; vec3 n=normalize(cross(dFdx(vV),dFdy(vV))); float f=pow(1.-abs(dot(n,normalize(vV))),3.);
      c+=vec3(1.,.62,.32)*(.012+.10*f)*smoothstep(.48,.52,fract(vU.x*.5-vU.y*.32+.35))*smoothstep(.75,.6,fract(vU.x*.5-vU.y*.32+.35)); float g=n3(vec3(vU*vec2(420.,310.),1.))-.5; c*=1.+g*.05;
      if(uHalf.x!=0.) c+=vec3(1.,.5,.15)*exp(-q*60.)*2.4*uHalf.z; gl_FragColor=vec4(c,1.); }`,
  });
  m.U = U;
  return m;
}

const PG = new THREE.PlaneGeometry(TW, TH, 12, 60),
  KG = new THREE.PlaneGeometry(TW, CH, 40, 24),
  RG = new THREE.PlaneGeometry(PW + 0.01, PH + 0.01, 32, 20),
  CG = new THREE.PlaneGeometry(0.62, 1.5, 24, 40);
export function makeStrip() {
  // empty hanging strip with a clip and a wire at the top
  const E = egItsForm(),
    G = new THREE.Group(),
    m = new THREE.Mesh(PG, sheetMat(0, E));
  m.renderOrder = 1;
  G.add(m);
  const po = roomMat('smooth', { color: 0x8a7a66, metalness: 1, roughness: 0.32 }),
    q = new THREE.Group();
  const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.3, 6, 14), po);
  jaw.rotation.z = Math.PI / 2;
  jaw.position.set(0, 1.5, 0.02);
  const jaw2 = jaw.clone();
  jaw2.position.z = -0.02;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 28), po);
  halo.position.set(0, 1.575, 0);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 4, 6), po);
  wire.position.set(0, 3.62, 0);
  q.add(jaw, jaw2, halo, wire);
  q.traverse((o) => {
    o.castShadow = true;
  });
  G.add(q);
  G.E = E;
  G.U = m.material.U;
  G.hook = q;
  return G;
}

export function makeCard() {
  const G = new THREE.Group(),
    half = [0, 1].map((i) => {
      const E = egItsForm(),
        h = new THREE.Mesh(KG, sheetMat(1, E)),
        r = new THREE.Mesh(RG, pictureMat(E));
      r.position.z = -0.004;
      h.renderOrder = 2;
      G.add(h, r);
      if (i) h.visible = r.visible = false;
      return { E, h, r };
    });
  // sound track: a gold line lying over the waves
  const E = half[0].E,
    izU = { ...E, uOv: { value: 0 }, uF: { value: 0 }, uZero: { value: new THREE.Vector3() } };
  izU.uHalf = izU.uZero;
  const trail = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.36, 40, 1),
    new THREE.ShaderMaterial({
      uniforms: izU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: PICTURE_V,
      fragmentShader: `
    varying vec2 vU; varying vec3 vP; varying vec3 vV; uniform float uOv,uF;
    float a(float x){ return .010+.062*exp(-pow((x+.17)/.055,2.))+.045*exp(-pow((x+.03)/.05,2.))+.115*exp(-pow((x-.16)/.052,2.))+.05*exp(-pow((x-.29)/.05,2.))+.02*exp(-pow((x+.36)/.05,2.)); }
    float y(float x){ float t=6.2831853*uF; return a(x)*(sin(x*52.-t*26.)*.72+sin(x*27.+t*17.)*.4)+.012*sin(x*9.-t*9.); }
    void main(){ float x=vP.x, e=.002, f=y(x), s=(y(x+e)-f)/e, d=abs(vP.y-f)/sqrt(1.+s*s), f2=a(x)*sin(x*38.+6.2831853*uF*21.)*.7, s2=(a(x+e)*sin((x+e)*38.+6.2831853*uF*21.)*.7-f2)/e, d2=abs(vP.y-f2)/sqrt(1.+s2*s2);
      float w=fwidth(vP.y), k=smoothstep(.0045+w,.0008,d)*2.6+.0032/(d+.004)*.55+(smoothstep(.003+w,.0004,d2)*.55+.0010/(d2+.005))*.6; float u=x+.5, head=uOv*1.08; k*=smoothstep(head,head-.03,u)*smoothstep(0.,.05,u)*smoothstep(1.,.95,u)*smoothstep(.18,.12,abs(vP.y));
      k+=exp(-length(vec2(u-head,vP.y-f))*46.)*3.*step(.004,uOv)*(1.-smoothstep(.93,1.,uOv)); gl_FragColor=vec4(vec3(1.,.56,.13)*k,1.); }`,
    }),
  );
  trail.position.set(0, -0.115, 0.13);
  trail.renderOrder = 8;
  G.add(trail);
  // pin of the editor
  const pr = [
      [0, 0.03],
      [0.052, 0.03],
      [0.066, 0.024],
      [0.072, 0.012],
      [0.072, -0.012],
      [0.06, -0.022],
      [0, -0.022],
    ].map((p) => new THREE.Vector2(...p)),
    pm = new THREE.MeshPhysicalMaterial({ color: 0xc8140f, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const pin = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), pm);
  pin.rotation.x = Math.PI / 2;
  const pg = new THREE.Group();
  pg.add(pin);
  const hx = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.0035, 8, 48), pm);
  hx.position.z = 0.029;
  pg.add(hx);
  pin.castShadow = true;
  G.add(pg);
  // adhesive tape over the joint (mark of the splice)
  const ulU = { uK: { value: 0 } },
    ul = new THREE.Mesh(
      new THREE.PlaneGeometry(0.06, CH),
      new THREE.ShaderMaterial({
        uniforms: ulU,
        transparent: true,
        depthWrite: false,
        vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform float uK; varying vec3 vP; ${SEAM} void main(){ float d=abs(vP.x-seam(vP.y)), c=step(${(PH / 2).toFixed(3)},abs(vP.y)); gl_FragColor=vec4(vec3(.75,.34,.09)*(.5*c+.5),uK*smoothstep(.0035,.0008,d)*(c*.55+.12)); }`,
      }),
    );
  ul.position.z = 0.004;
  ul.renderOrder = 3;
  G.add(ul);
  Object.assign(G, { half, trail, izU, pin: pg, pinMat: pm, ulU, ul });
  return G;
}

// the splice: film ends coming from both sides, welding light and sparks
export function makeEdit({ Q }) {
  const G = new THREE.Group(),
    n = 2.1,
    g = new THREE.PlaneGeometry(n, CH, 60, 16),
    tips = [-1, 1].map((s) => {
      const E = egItsForm(),
        m = new THREE.Mesh(g, sheetMat(2, E));
      m.renderOrder = 2;
      G.add(m);
      return { s, E, m };
    });
  const cu = { uC: { value: 0 }, uN: { value: 0 }, uF: { value: 0 }, uBendX: { value: 0 } },
    seam = new THREE.Mesh(
      CG,
      new THREE.ShaderMaterial({
        uniforms: cu,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform float uC,uN,uF; varying vec3 vP; ${SEAM} ${NOISE}
    void main(){ float y=vP.y, head=mix(-.52,.54,uC), qo=smoothstep(.40,.56,abs(y)); float x=seam(y)+qo*(.05*sin(y*31.)+.02*sin(y*77.+uF*800.)); float e=.004, s=(seam(y+e)-seam(y))/e, d=abs(vP.x-x)/sqrt(1.+s*s);
      float q=smoothstep(head+.015,head-.03,y)*smoothstep(-.56,-.44,y)*(1.-qo*.75), t=.75+.5*n3(vec3(y*16.,uF*900.,1.));
      float k=(smoothstep(.0075,.002,d)*5.+.010/(d+.006)*1.1+exp(-d*16.)*.26)*q*t; k+=exp(-length(vec2(vP.x-seam(head),y-head))*21.)*2.6*step(.01,uC)*(1.-smoothstep(.93,1.,uC));
      k*=smoothstep(.31,.2,abs(vP.x))*smoothstep(.75,.6,abs(y)); gl_FragColor=vec4(vec3(1.,.52,.15)*k*uN,1.); }`,
      }),
    );
  seam.position.z = 0.03;
  seam.renderOrder = 12;
  G.add(seam);
  // sparks: each one leaves the seam at its own time
  const N = Q.amount(420),
    a = new Float32Array(N * 4),
    b = new Float32Array(N * 3);
  let r = 1;
  const ts = () => {
    r = (r * 16807) % 2147483647;
    return r / 2147483647;
  };
  for (let i = 0; i < N; i++) {
    a.set([ts(), ts() * 6.283, 0.2 + ts() ** 2 * 0.95, 0.6 + ts() * 1.6], i * 4);
    b.set([0, 0, 0], i * 3);
  }
  const ug = new THREE.BufferGeometry();
  ug.setAttribute('position', new THREE.BufferAttribute(b, 3));
  ug.setAttribute('aA', new THREE.BufferAttribute(a, 4));
  const uu = { uV: { value: 0 }, uPx: { value: 800 }, uN: { value: 0 } };
  const uq = new THREE.Points(
    ug,
    new THREE.ShaderMaterial({
      uniforms: uu,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aA; uniform float uV,uPx; varying float vK; ${SEAM}
    void main(){ float y=mix(-.5,.52,aA.x), t0=mix(2.72,4.36,aA.x), t=(uV-t0-aA.w*.06)/(.5+aA.w*.5), T=t*(.5+aA.w*.5); vec3 p=vec3(seam(y),y,.03); p+=vec3(cos(aA.y),sin(aA.y)+.35,.25*sin(aA.y*3.))*aA.z*T*exp(-T*.9)*.85; p.y-=.55*T*T; vK=(t>0.&&t<1.)?(1.-t)*(.4+.6*sin(aA.y*40.+uV*40.)*sin(aA.y*40.+uV*40.)):0.;
      vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=vK>0.?max(1.5,uPx*.0105*(.5+aA.z)/-q.z):0.; }`,
      fragmentShader:
        'varying float vK; uniform float uN; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.55,.18)*smoothstep(.5,.05,d)*vK*5.*uN,1.); }',
    }),
  );
  uq.frustumCulled = false;
  uq.renderOrder = 13;
  G.add(uq);
  G.lay = (k, M, v, f, px) => {
    // k: state of the card, M: stages of the splice
    G.visible = M.active;
    if (!M.active) return;
    G.position.set(k.x, k.y, k.z);
    G.rotation.set(0, k.w, k.og);
    G.scale.setScalar(k.s);
    for (const { s, E, m } of tips) {
      const x = s * (TW / 2 + n / 2 - 0.004 + M.interval + (1 - M.tips) * 1.75);
      m.position.set(x, 0, -0.001);
      E.uSlide.value.set(x, 0);
      E.uEg.value.x = M.closeUp;
      m.material.U.uF.value = s;
      m.visible = M.tips > 0.002;
      m.material.U.uGlow.value = 0.25 + M.ray * 0.5;
    }
    cu.uC.value = M.seam;
    cu.uN.value = M.ray;
    cu.uF.value = f;
    uu.uV.value = v;
    uu.uPx.value = px;
    uu.uN.value = Math.min(1, M.closeUp * 1.2);
  };
  return G;
}
