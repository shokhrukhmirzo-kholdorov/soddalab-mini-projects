// Materials: the metal, dial stone and strap that follow the choice; the copper gear
import * as THREE from 'three';
import { pattern, swap, NOISE } from '../shared/utils.js';
import { SH, shU } from './noise.js';
import { PART } from './data.js';

// adds a light of its own (gNur) and metalness (gMet) on top of pattern()
export function decoration(mat, title, code, { relief = 1, uniforms = {}, head = '' } = {}) {
  pattern(mat, title, code, { relief, uniforms, head: `vec3 gRay=vec3(0.); float gMetal=-1.;\n${head}` });
  const original = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    original(sh, r); Object.assign(sh.uniforms, shU);
    sh.fragmentShader = swap(sh.fragmentShader, NOISE, SH);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(gMetal>=0.) metalnessFactor=gMetal;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRay;');
  };
  return mat;
}

const color = (o) => new THREE.Vector4(...new THREE.Color(o.color).toArray(), o.r);

// ---------- case metal: uB travels as a wave over uA (steel), and uC over that ----------
export const metalU = { uA: { value: color(PART.casing.kind[0]) }, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uF: { value: 0 }, uG: { value: 1 }, uMelt: { value: 1 } };
export function putMetal(b, c, f, g, melt) {
  metalU.uB.value.copy(color(PART.casing.kind[b])); metalU.uC.value.copy(color(PART.casing.kind[c]));
  metalU.uF.value = f; metalU.uG.value = g; metalU.uMelt.value = melt;
}
export function casingMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 1, clearcoat: .25, clearcoatRoughness: .12 });
  return decoration(m, 'clock-metal', `
    float a=fract(.25-atan(vP.y,vP.x)*.1591549), sh=(n3(vP*7.)-.5)*.05;
    vec2 w1=waves(uF,a+sh), w2=waves(uG,a+sh);
    vec4 c=mix(uA,mix(uB,uC,w2.x),w1.x);
    float side=1.-smoothstep(.25,.6,abs(vNo.z)), rr=length(vP.xy);
    float draw=n3(vec3(a*30.,vP.z*150.,rr*8.))*.6+n3(vec3(a*70.,vP.z*320.,3.))*.4;
    side*=smoothstep(1.17,1.2,rr)*(1.-smoothstep(1.26,1.29,rr)*step(vP.x,1.27));
    diffuseColor.rgb=c.rgb*(.93+.1*n3(vP*3.))*mix(1.,.82+.32*draw,side);
    slR=c.a*mix(1.,1.55,side)*(.86+.3*n3(vP*vec3(9.,9.,30.)));
    slH=side*draw*.0011;
    float q=clamp(w1.y+w2.y,0.,1.4)*uMelt; vec3 fire=mix(vec3(1.,.22,.03),vec3(1.,.68,.25),clamp(q,0.,1.));
    gRay=fire*q*(.35+.9*n3(vP*11.))*.95; slR=mix(slR,.08,clamp(q,0.,1.));`,
  { uniforms: metalU, head: `uniform vec4 uA,uB,uC; uniform float uF,uG,uMelt;
    vec2 waves(float f,float a){ float g=f*1.14-.04, k=smoothstep(a-.015,a+.015,g); return vec2(k, k*exp(-max(g-a,0.)*13.)*(1.-smoothstep(.86,1.,f))); }` });
}
// The number of shaders decides how fast the page opens: materials of one family share a shader and differ in uniforms.
// To let opaque materials use the same shader, blending is set to "overwrite"
export const ONE = { side: THREE.DoubleSide, shadowSide: THREE.BackSide, forceSinglePass: true };
export const WHOLE = { ...ONE, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor };

// metals of the movement and trim. kind: 0 brushed in circles, 1 plate (circular graining), 2 plain
export function metalMat(color = 0xe0a040, r = .24, kind = 0, props = {}) {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r, ...ONE, ...props });
  return decoration(m, 'metal', `
    float top=smoothstep(.8,.95,abs(vNo.z));
    if(uKind<.5){
      float rr=length(vP.xy), k=n3(vec3(rr*150.,atan(vP.y,vP.x)*3.,1.));
      diffuseColor.rgb*=.86+.22*mix(.6,k,top); slR=1.+top*(k-.3)*.9; slH=top*k*.0012;
    } else if(uKind<1.5){
      vec2 q=vP.xy*11.; q.x+=mod(floor(q.y),2.)*.5; vec2 f=fract(q)-.5; float d=length(f), an=atan(f.y,f.x);
      float k=.5+.5*sin(an*2.+d*9.); top*=clamp(1.6-uNear*length(fwidth(vP.xy)),0.,1.);
      diffuseColor.rgb*=mix(.97,.90+.14*k,top); slR=mix(1.,.92+.26*k,top);
    }`, { uniforms: { uKind: { value: kind }, uNear: { value: 60 } }, head: 'uniform float uKind,uNear;' });
}
export const slabMat = () => metalMat(0xd8ab7c, .34, 1);
export const rubyMat = () => metalMat(0xc01030, .06, 2, { metalness: 0, emissive: 0x5c0212, emissiveIntensity: .9 });

// ---------- dial stones: one function works both on the planet and on its slice ----------
export const STONE = `
  vec4 stone(float i, vec3 p, out float metal, out float height){ metal=0.; height=0.; vec4 stoneColor;
    if(i<.5){ // emerald
      vec3 q=p+vec3(fb3(p*2.1),fb3(p*2.1+9.),fb3(p*2.1+21.))*.9; float a=fb3(q*2.6), b=fb3(q*6.5+3.);
      vec3 c=mix(vec3(.0006,.0075,.0050),vec3(.0022,.040,.023),smoothstep(.30,.60,a)); float t=fb3(q*vec3(9.,22.,9.)+a*6.); c=mix(c,vec3(.012,.120,.072),smoothstep(.44,.66,a*.45+b*.25+t*.32)*.85); height=t*.0020;
      float v=1.-abs(2.*fb3(q*1.7+5.)-1.); v=smoothstep(.980,.997,v)*smoothstep(.42,.62,fb3(p*3.+2.)); metal=v; height+=b*.0030;
      stoneColor=vec4(mix(c,vec3(1.,.55,.16),v),mix(.46,.25,v)); }
    else if(i<1.5){ // lapis
      vec3 q=p+vec3(fb3(p*1.8+4.),fb3(p*1.8+13.),fb3(p*1.8+31.))*.8; float a=fb3(q*3.2), b=fb3(q*9.);
      vec3 c=mix(vec3(.004,.010,.075),vec3(.014,.060,.36),smoothstep(.28,.66,a)); c=mix(c,vec3(.22,.34,.62),smoothstep(.66,.86,b*.6+a*.4)*.55);
      vec3 fp=p.yzx*23.+(vec3(fb3(p*19.),fb3(p*19.+7.),fb3(p*19.+13.))-.45)*7.; float v=smoothstep(.70,.80,n3(fp)*.7+n3(fp*2.3)*.3)*smoothstep(.46,.58,fb3(p*2.4+8.)); metal=v; height=b*.003;
      stoneColor=vec4(mix(c,vec3(1.,.62,.2),v),mix(.42,.24,v)); }
    else if(i<2.5){ // mother-of-pearl
      vec3 q=p+vec3(fb3(p*1.4),fb3(p*1.4+7.),0.)*1.3; float a=fb3(q*vec3(2.,4.5,2.)), t=a*9.+p.x*1.6;
      vec3 c=vec3(.62,.63,.62)+vec3(cos(t),cos(t+2.1),cos(t+4.2))*.085; c*=.72+.45*a; height=a*.002; metal=.18; stoneColor=vec4(c,.22); }
    else { // night sky
    vec3 g=p*46.; float h=h13(floor(g)), d=length(fract(g)-.5); float y=step(.80,h)*smoothstep(.34,.08,d);
    float a=fb3(p*2.2); vec3 c=mix(vec3(.0025,.004,.011),vec3(.012,.022,.062),a*a*1.6); metal=y; stoneColor=vec4(mix(c,mix(vec3(.5,.7,1.),vec3(1.,.75,.4),h13(floor(g)+3.)),y),mix(.26,.2,y)); }
    return stoneColor; }`;

export const stoneU = () => ({ uI: { value: 0 }, uJ: { value: 0 }, uG: { value: 1 }, uZ: { value: 0 }, uErode: { value: 0 }, uSoft: { value: 1 }, uAir: { value: 0 } });
export function stoneMat(u, props = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, clearcoat: .14, clearcoatRoughness: .25, ...WHOLE, ...props });
  return decoration(m, 'stone', `
    vec3 p=vP+vec3(0.,0.,uZ); float m1,b1; float ch=uG*1.2-length(vP.xy)-(n3(vP*8.)-.5)*.12; vec4 c=stone(ch>0.?uJ:uI,p,m1,b1);
    if(uG<1.) gRay+=vec3(1.,.6,.25)*exp(-abs(ch)*60.)*1.6;
    diffuseColor.rgb=c.rgb; slR=c.a; gMetal=m1; slH=b1;
    if(uErode>0.){ float y=n3(p*6.)*.6+n3(p*19.)*.25+length(vP.xy)*.22, e=uErode*1.12; if(y<e) discard; gRay=vec3(1.,.55,.2)*exp(-(y-e)*42.)*2.; }
    if(uAir>0.){ float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.); gRay+=fr*uAir*(c.rgb*1.6+vec3(.03,.08,.07)); float cloud=smoothstep(.5,.78,fb3(p*vec3(1.6,3.4,1.6)+17.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*2.2+.05,cloud*.6); }
    diffuseColor.a*=uSoft;`,
  { uniforms: u, head: `uniform float uI,uJ,uG,uZ,uErode,uSoft,uAir;\n${STONE}` });
}

// ---------- strap: vQ = (width, length) ----------
export const strapU = { uI: { value: 0 }, uJ: { value: 0 }, uG: { value: 1 } };
const STRAP = `
  vec4 strap(float i, vec2 q, out float metal, out float height){ metal=0.; height=0.; vec4 stoneColor;
    if(i<1.5){ vec3 g=vec3(q*30.,1.); g.xy+=vec2(n3(vec3(q*9.,3.)),n3(vec3(q*9.,8.)))*1.1; float y=crack(g), f=fb3(vec3(q*5.,2.)), m=n3(vec3(q*90.,1.));
      float item=smoothstep(.0,.30,y); float ud=max(gDet,.5); item=mix(.8,item,ud); height=item*.0034*ud+f*.007;
      vec3 c=i<.5?mix(vec3(.075,.021,.009),vec3(.46,.150,.062),item*.40+f*.70):mix(vec3(.004,.004,.005),vec3(.030,.030,.034),item*.5+f*.6);
      float edge=smoothstep(.36,.47,abs(q.x)); c*=1.-.45*edge; stoneColor=vec4(c,mix(.80,.56,item)); }
    else if(i<2.5){ vec2 g=q*64.; float a=step(.5,fract((floor(g.x)+floor(g.y))*.5)), b=a>.5?sin(fract(g.x)*3.14159):sin(fract(g.y)*3.14159); b=mix(.62,b,gDet); height=b*.006*gDet;
      vec3 c=mix(vec3(.010,.022,.055),vec3(.055,.110,.235),b*(.7+.5*n3(vec3(q*30.,4.)))); stoneColor=vec4(c,.92); }
    else { vec2 g=vec2(q.x*24.,q.y*34.); g.x+=.25*sin(g.y*6.28318); float r=mod(floor(g.x),2.)*.5; vec2 f=fract(vec2(g.x,g.y+r))-.5; float b=1.-smoothstep(.12,.52,length(f*vec2(1.,.8))); b=mix(.55,b,gDet); height=b*.007*gDet; metal=1.;
    stoneColor=vec4(vec3(.33,.35,.38)*(.20+.95*b),mix(.60,mix(.52,.42,gDet),b)); }
    return stoneColor; }
  vec4 select(vec2 q, out float m1, out float b1){ return strap(uG*4.1-q.y-(n3(vec3(q*9.,1.))-.5)*.2>0.?uJ:uI,q,m1,b1); }`;
export function strapMat(inner = false) {   // outer face and lining: one shader
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, clearcoat: 0, specularIntensity: .7, side: THREE.DoubleSide });
  return decoration(m, 'strap', `
    vec2 fw=fwidth(vQ); gDet=clamp(1.5-max(fw.x,fw.y)*125.,0.,1.);
    float m1,b1; vec4 c=select(vQ,m1,b1); float i=uG>.5?uJ:uI;
    if(uInner>.5 && i<1.5){
      float f=fb3(vec3(vQ*14.,6.)), t=n3(vec3(vQ*130.,2.));
      vec3 lining=i<.5?vec3(.34,.185,.095):vec3(.075,.068,.064); c=vec4(lining*(.62+.5*f+.22*t),.93); m1=0.; b1=t*.003+f*.006;
    }
    diffuseColor.rgb=c.rgb; slR=c.a; gMetal=m1; slH=b1;`,
  { uniforms: { ...strapU, uInner: { value: inner ? 1 : 0 } }, head: `uniform float uI,uJ,uG,uInner; float gDet=1.;\n${STRAP}` });
}
