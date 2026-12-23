// Materials: handmade paper, aged brass, a marble and glass table
import * as THREE from 'three';
import { pattern, swap } from '../shared/utils.js';
import { useTableNoise } from './noise.js';
import { R, RINGS, HR, HM, BAND, STAR_POWER, STAR, TABLE } from './sizes.js';

const f = (x) => x.toFixed(4);
// on top of the shared pattern material: vertex movement, normals and glow (written to slE inside the code)
export function paint(mat, title, { vert = '', vertN = '', vertHead = '', code = '', head: start = '', uniforms = {}, relief = 1, metal = false, oneSided = false } = {}) {
  pattern(mat, 'q81-' + title, code, { relief, uniforms, head: 'vec3 slE=vec3(0.); float slM=1.;\n' + start });
  const original = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    original(sh); useTableNoise(sh);
    if (vertHead || vert) sh.vertexShader = swap(sh.vertexShader, 'varying vec3 vP;', vertHead + '\nvarying vec3 vP;');
    if (vertN) sh.vertexShader = swap(sh.vertexShader, '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + vertN);
    if (vert) sh.vertexShader = swap(sh.vertexShader, 'vQ=uv;', 'vQ=uv;\n' + vert);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=slE;');
    if (oneSided) sh.fragmentShader = swap(sh.fragmentShader, '#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = .*?;/, 'float faceDirection = 1.;'));   // the normal does not depend on the side of the triangle
    if (metal) sh.fragmentShader = swap(sh.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor*=slM;');
  };
  return mat;
}
// the shadow moves the same way
export function shadowMat(title, { vert, vertHead, uniforms, head: start = '', code = '' }) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\n' + vertHead), '#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
    if (code) sh.fragmentShader = swap(swap(sh.fragmentShader, '#include <common>', '#include <common>\n' + start), '#include <map_fragment>', `{ ${code} }`);
  };
  m.customProgramCacheKey = () => 'q81s-' + title; return m;
}

// ---------- paper. uv.x: 0 sheet, 1 band, 2 floor, 3 lid, 4 socket wall; uv.y: height on a wall ----------
const BEND_V = 'uniform float uBend;';
const BEND = `{ float r_=length(position.xz), th_=atan(position.z,position.x), k_=smoothstep(1.5,2.95,r_);
  transformed.y+=uBend*k_*k_*(.42+.30*sin(th_*3.+.7)+.22*sin(th_*4.-1.1)); transformed.xz*=1.-.045*uBend*k_; }`;
export function paperMat(uniforms) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .93, metalness: 0 });
  paint(m, 'paper', {
    uniforms, vertHead: BEND_V, vert: BEND, relief: 1, oneSided: true,
    head: `uniform float uE,uMark,uScan,uSink,uShadowK; uniform vec3 uRay; uniform sampler2D uMarkMap;
      float yf(vec2 p){ p=abs(p)+1e-4; return pow(pow(p.x,${f(STAR_POWER)})+pow(p.y,${f(STAR_POWER)}),${f(1 / STAR_POWER)}); }
      float bandDistance(vec2 p){ float a=atan(p.y,p.x), st=${f(Math.PI * 2 / RINGS)}, d=9.; float k=floor(a/st);
        for(int i=-2;i<=2;i++){ float b=(k+float(i)+.5)*st; d=min(d,abs(length(p-${f(HM)}*vec2(cos(b),sin(b)))-${f(HR)})-${f(BAND / 2)}); } return d; }`,
    code: `
      vec2 p=vP.xz; vec3 q3=vec3(p*1.,vP.y*2.); float r=length(p);
      float coarse=fb3(q3*2.3+3.), speck=n3(q3*46.), fine=n3(q3*120.);
      vec2 w=p*9.+vec2(n3(q3*5.),n3(q3*5.+9.))*3.; float fiber=smoothstep(.80,.97,n3(vec3(w.x*5.,w.y*.7,2.)))+smoothstep(.82,.97,n3(vec3(w.x*.8,w.y*4.6,7.)));
      vec3 c=mix(vec3(.485,.335,.225),vec3(.68,.505,.37),smoothstep(.2,.75,coarse)); c*=.90+.16*speck+.08*fine; c=mix(c,vec3(.74,.58,.41),fiber*.28);
      slH=speck*.0052+fine*.0022+coarse*.02+fiber*.0022;
      float edge=smoothstep(${f(1.86)},2.2,max(abs(p.x),abs(p.y))+.05*(speck-.5)); c=mix(c,vec3(.76,.60,.42),edge*.45); slH+=edge*speck*.006;
      if(vQ.x>1.5&&vQ.x<2.5&&uE>.01){ float d=bandDistance(p); float ao=mix(1.,.50+.50*smoothstep(-.01,.12,d),uE); ao*=mix(1.,smoothstep(0.,.13,${f(R)}-r)*.45+.55,uE); c*=ao*mix(1.,.88,uE); }
      if(vQ.x>2.5&&vQ.x<3.5) c*=mix(1.,.16,uSink);
      if(vQ.x>3.5) c*=.35;
      if(vQ.x>.5&&abs(vNo.y)<.5) c*=mix(.70,1.04,vQ.y);
      // watermark: the tree's own trace, relief and teal
      if(uMark>.001&&r<${f(R + .05)}){ vec4 s=texture2D(uMarkMap,vec2(p.x,-p.y)/${f(2 * R + .1)}+.5); float o=smoothstep(uMark*1.5,uMark*1.5-.35,r/${f(R)}+.1*coarse);
        c=mix(c,mix(vec3(.05,.235,.19),vec3(.11,.35,.285),speck)*(.8+.35*s.r),clamp(s.g*1.25,0.,.95)*o); c=mix(c,c*1.22+vec3(.10,.09,.075),s.b*o*.9); slH+=(s.r*.036)*o; }
      diffuseColor.rgb=c; slR=1.;
      // light from the socket: fades from the edge along the bands
      float yd=max(0.,yf(p)-${f(STAR)}); float inner=vQ.x>2.5?1.:0.;
      float sat=inner>.5?(vQ.x>3.5?.22+.75*vQ.y*vQ.y:.085+.12*smoothstep(.18,0.,abs(yf(p)-${f(STAR)}))):0.; slE+=uRay*(sat+c*(1.-inner)*(exp(-yd*24.)*1.35+exp(-yd*7.)*.13)*(vQ.x>1.5?1.5:1.));
      // checking wave: runs along the bands of the pattern
      float wave=uScan*1.9; slE+=vec3(.10,.78,.66)*(exp(-(r-wave)*(r-wave)*25.)*.9+smoothstep(wave,wave-.5,r)*.18)*step(.001,uScan)*smoothstep(1.75,1.2,r)*(vQ.x>1.5&&vQ.x<2.5?.9:.45)*uShadowK;`,
  });
  return m;
}
export const paperShadow = (uniforms) => shadowMat('paper', { vert: BEND, vertHead: BEND_V, uniforms });

// ---------- brass: patina, fine engraving. One shader for all; kind: 0 plain, 1 key (map: R engraving, G window border, B window), 2 table ring ----------
const START = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); START.needsUpdate = true;
const OPENINGS = 'vec3 g=texture2D(uMap,vQ.x<-1.5?vQ+3.:vQ).rgb; bool surface=vQ.x>=0.||vQ.x<-1.5; if(uKind>.5&&uKind<1.5&&surface&&openU>.001&&g.b>mix(1.,.15,openU)) discard;';
export function brassMat({ color = 0xb98238, r = .34, variety = 0, map = START, uniforms = {} } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  return paint(m, 'brass', {
    uniforms: { uKind: { value: variety }, uMap: { value: map }, uRay: { value: new THREE.Color(0) }, openU: { value: 0 }, ...uniforms }, metal: true,
    head: 'uniform sampler2D uMap; uniform vec3 uRay; uniform float uKind,openU;',
    code: `${OPENINGS} float a=fb3(vP*(uKind>1.5?4.:5.)), b=n3(vP*70.), d=n3(vP*vec3(9.,160.,9.));
      if(uKind>1.5){ diffuseColor.rgb=mix(vec3(.030,.052,.046),vec3(.80,.50,.20)*mix(.6,1.1,a),smoothstep(.15,.6,g.r)); slM=mix(.55,1.,g.r); slR=mix(1.5,.75,g.r)+a*.4; slH=g.r*.022; }
      else { diffuseColor.rgb*=mix(.50,1.12,smoothstep(.22,.66,a)); slR=mix(1.75,.9,smoothstep(.25,.6,a))+.18*b; slH=b*.0016+d*.0009;
        if(uKind>.5){ if(vQ.x>=0.){ float o=max(g.r,g.g*openU); diffuseColor.rgb*=mix(.30,1.45,o); slR*=mix(1.5,.82,o); slH+=o*.005; } else if(abs(vNo.y)<.6) slE+=uRay*.16*smoothstep(.0,-.09,vP.y); } }`,
  });
}
// light passes through the open windows: holes in the shadow as well
export const brassShadow = (map, openU) => shadowMat('brass', { vert: 'vQ=uv;', vertHead: 'varying vec2 vQ;', uniforms: { uMap: { value: map }, openU, uKind: { value: 1 } }, head: 'varying vec2 vQ; uniform sampler2D uMap; uniform float openU,uKind;', code: OPENINGS });

// ---------- table: teal marble, gold lines; the glass uniform turns marble into glass ----------
export function tableMat(uniforms) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .13, metalness: 0, transparent: true, clearcoat: .6, clearcoatRoughness: .05 });
  paint(m, 'table', {
    uniforms, relief: 1, metal: true, head: 'uniform float uGlass,uTint; uniform vec3 uReflection;',
    code: `
      vec3 q=vec3(vP.xz,.3); float r=length(vP.xz);
      vec3 w=q*.55+vec3(fb3(q*.9),fb3(q*.9+5.),0.)*1.9; float b=fb3(w*1.5), v1=1.-smoothstep(.0,.045,abs(fb3(w*1.15+3.)-.47)), v2=1.-smoothstep(.0,.03,abs(fb3(w*2.7+11.)-.46)), cloud=fb3(q*2.6+w);
      vec3 c=mix(vec3(.006,.030,.036),vec3(.028,.115,.12),smoothstep(.25,.72,b)); c=mix(c,vec3(.10,.20,.19),smoothstep(.55,.85,cloud)*.5); c=mix(c,vec3(.24,.125,.05),v1*.72*cloud*1.5); c=mix(c,vec3(.30,.27,.19),v2*.30);
      // lattice: brass wires
      vec2 g=mat2(.7071,.7071,-.7071,.7071)*vP.xz/1.62; vec2 e=abs(fract(g)-.5); float wire=1.-smoothstep(.0035,.0075,min(e.x,e.y)); wire*=smoothstep(${f(TABLE - .52)},${f(TABLE - .58)},r);
      float h1=abs(r-${f(TABLE - .5)}), h2=abs(r-${f(TABLE - .38)}); wire=max(wire*.75,1.-smoothstep(.012,.02,min(h1,h2*1.6)));
      c=mix(c,vec3(.80,.52,.20),wire); slM=wire; slR=mix(1.+.5*n3(q*30.),1.9,wire); slH=wire*.002;
      float s=uGlass*(1.-wire*.45); vec3 sh=vec3(.004,.040,.040); c=mix(c,mix(sh,c,.10),s);
      diffuseColor.rgb=c; diffuseColor.a=mix(1.,.40,s*smoothstep(${f(TABLE)},${f(TABLE - .9)},r));
      slE+=uReflection*(.5+.8*cloud)*exp(-max(0.,r-1.7)*.95)*.05;`,
  }); return m;
}
