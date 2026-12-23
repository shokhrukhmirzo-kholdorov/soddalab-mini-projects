// Materials: the board and the city share one geometry, uM (0 board, 1 city) switches between them
import * as THREE from 'three';
import { pattern, swap } from '../shared/utils.js';

export const DIODE = new THREE.Vector3(33, 0, -9);
export const U = {
  uM: { value: 0 }, uL: { value: 0 }, uLight: { value: .5 }, uTo: { value: -99 }, uRush: { value: 0 }, uKo: { value: 1 },
  tMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorR: { value: new THREE.Vector2(1, 1) },
};
const HEAD = `uniform float uM,uL,uLight,uTo,uRush,uKo; vec3 slE=vec3(0.);
const vec3 AMBER=vec3(1.,.52,.16); const vec3 GREEN=vec3(.0,.9,.26);
float waveAt(vec2 p){ float d=distance(p,vec2(${DIODE.x.toFixed(1)},${DIODE.z.toFixed(1)})); float e=(d-uTo)/3.2; return uTo<0.?0.:exp(-e*e)*exp(-d*.02); }
// lit windows: q in mm; far away they turn into an average glow
vec3 windows(vec2 q, vec2 c, float dense){
  vec2 g=q/c, i=floor(g), f=fract(g), w=fwidth(g)+1e-4;
  float b=h12(floor(i/vec2(3.,5.))+3.7), k=h12(i+.37), side=step(1.-dense*(.25+1.5*b*b),k)*step(h12(i+9.1),uM*1.3-.2);
  vec2 a=smoothstep(vec2(.2,.14)-w,vec2(.2,.14)+w,f)*(1.-smoothstep(vec2(.8,.86)-w,vec2(.8,.86)+w,f));
  float d=a.x*a.y, rom=1.-.8*max(1.-smoothstep(.035,.035+w.x*1.5,abs(f.x-.5)),1.-smoothstep(.03,.03+w.y*1.5,abs(f.y-.56)));
  float uz=smoothstep(.35,1.1,max(w.x,w.y)); float n=mix(d*rom,.36,uz)*side;
  return mix(vec3(1.,.33,.05),vec3(1.,.50,.13),h12(i+5.5))*n*(.55+1.1*h12(i+2.2))*(.72+.4*f.y);
}`;

// code: the color step (pattern), light: added to slE after the normal is ready
export function radiantMat(mat, title, code, ray = '', { mirror = false, head = '', uniforms = {} } = {}) {
  pattern(mat, 'city23-' + title, code + '\nslH*=uKo;', {   // relief in mm, adapted to the scale
     uniforms: { ...U, ...uniforms }, head: HEAD + (mirror ? 'uniform sampler2D tMirror; uniform vec2 uMirrorR; varying vec4 vAk;' : '') + head });
  const old = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    old(sh, r);
    if (mirror) {
      sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nuniform mat4 uMirrorM; varying vec4 vAk;');
      sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvAk=uMirrorM*modelMatrix*vec4(position,1.);');
    }
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ ${ray} }\ntotalEmissiveRadiance+=slE;`);
  };
  return mat;
}
const physical = (o) => new THREE.MeshPhysicalMaterial(o);

// reflection: a stretched mirror on a wet surface
export const MIRROR = (power) => `
  vec3 V=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normalize(normal),V),0.,1.),3.);
  vec2 au=vAk.xy/vAk.w; float nz=n3(vec3(vP.xz*2.6,1.))-.5; vec3 ak=vec3(0.); float aw=0.;
  for(int i=0;i<7;i++){ float t=(float(i)-3.)/3.; vec2 o=vec2(nz*.004+t*.0012,t*.016+nz*.01); float w=1.-.24*abs(t)*3.*.33; ak+=min(texture2D(tMirror,au+o).rgb,vec3(6.))*w; aw+=w; }
  slE+=ak/aw*(.07+.85*fr)*(${power});`;

export function materials() {
  const board = radiantMat(physical({ color: 0x0c5a34, roughness: .34, clearcoat: .7, clearcoatRoughness: .16, envMapIntensity: .55 }), 'board', `
    float t=sin(vP.x*9.)*sin(vP.z*9.), a=fb3(vP*.35); vec3 c=diffuseColor.rgb*(.72+.5*a);
    c=mix(c,vec3(.003,.050,.034)*(.6+.9*a),uM*.92); if(abs(vNo.y)<.5) c=vec3(.23,.25,.12)*(.7+.3*n3(vP*vec3(2.,9.,2.)));
    diffuseColor.rgb=c; slH=(t*.004*(1.-smoothstep(.05,.3,length(fwidth(vP))))+a*.01)*(1.-uM); slR=.85+.35*a-.35*uM;`, `
    if(vNo.y>.5){ ${MIRROR('mix(.5,1.,uM)')}
      slE+=GREEN*waveAt(vP.xz)*uLight*uM*.32; }`, { mirror: true });

  const copper = radiantMat(physical({ color: 0xe08a4c, metalness: 1, roughness: .36, envMapIntensity: 1.5 }), 'copper', `
    vec2 fw=fwidth(vQ)*vec2(14.,.5); float b=mix(n3(vec3(vQ.x*14.,vQ.y*.5,2.)),.5,smoothstep(.12,.6,max(fw.x,fw.y))), a=fb3(vP*.8); diffuseColor.rgb*=.72+.3*a+.22*b; slH=b*.012; slR=.75+.7*a;
    float trail=abs(fract(vQ.x*1.5+.25)-.5); diffuseColor.rgb*=mix(1.,.62+.38*smoothstep(.02,.1,trail),uM);`, `
    float route=step(.5,vNo.y), tn=1.-smoothstep(.0,1.,abs(vQ.x)); float sh=h12(vec2(floor(vQ.y/37.3),4.));
    float white=vQ.y*.115-uL*(.22+.1*sh)*(sh>.5?1.:-1.), f=fract(white), pulse=pow(f,40.)*(1.-smoothstep(.98,1.,f))+.22*pow(f,9.);
    float ch=smoothstep(.62,.9,abs(vQ.x));
    slE+=route*uM*(AMBER*(.050+.20*ch)+vec3(1.,.50,.14)*pulse*tn*tn*1.6*(1.-uRush));
    slE+=route*GREEN*waveAt(vP.xz)*uLight*uM*.6;`);

  const sleeve = radiantMat(physical({ color: 0x24262b, metalness: .62, roughness: .36, clearcoat: .5, clearcoatRoughness: .25 }), 'sleeve', `
    float u=mod(vQ.x,200.), a=fb3(vec3(vQ*.35,3.)), streaks=n3(vec3(vQ.x*22.,vQ.y*.4,1.));
    float seam=2.-smoothstep(.0,.05,abs(fract(u/2.62)-.5)*2.62)-smoothstep(0.,.05,abs(fract(vQ.y/3.)-.5)*3.); float trailOf=step(abs(u-4.),1.15);
    vec3 pl=mix(vec3(.018,.02,.026),vec3(.42,.44,.46),trailOf*step(.8,fract(vQ.y/2.4)+.55)); vec3 sh=vec3(.12,.098,.08)*(.6+.8*a+.35*streaks);
    diffuseColor.rgb=mix(pl,sh*(1.-.6*min(seam,1.)),uM); slH=-seam*.03*uM+streaks*.004*uM; slR=mix(.8,.75+.7*a,uM);`, `
    if(vQ.y>1.2){ vec2 q=vec2(vQ.x,vQ.y); slE+=windows(q,vec2(.87,1.5),.40)*uM*1.9; }
    slE+=AMBER*uM*.10*exp(-max(vQ.y,0.)*.42); slE+=GREEN*uLight*uM*waveAt(vP.xz)*.05;`);

  const cap = radiantMat(physical({ color: 0xaeb4bb, metalness: 1, roughness: .38 }), 'cap', `
    float r=length(vQ), x=min(min(abs(vQ.x),abs(vQ.y)),1.), k=(1.-smoothstep(.02,.05,x))*(1.-smoothstep(.78,.82,r));
    float o=n3(vec3(r*60.,atan(vQ.y,vQ.x)*3.,1.)); diffuseColor.rgb*=(.7+.35*o)*(1.-.55*k); slH=-k*.09+o*.004; slR=.8+.5*o;`);

  const black = radiantMat(physical({ color: 0x1b1c1f, roughness: .6, metalness: .12, clearcoat: .16, clearcoatRoughness: .5 }), 'black', `
    float g=mix(n3(vP*16.),.5,smoothstep(.02,.12,length(fwidth(vP)))), a=fb3(vP*.6); diffuseColor.rgb*=.7+.35*g+.4*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.046,.045)*(.6+a),uM); slH=g*.01; slR=.85+.35*g;`, `
    if(vQ.y>.12&&abs(vNo.y)<.6) slE+=windows(vec2(vQ.x,vQ.y*1.25+.1),vec2(.72,1.02),.55)*uM*1.6;
    if(vQ.y>=0.) slE+=AMBER*uM*.13*exp(-vQ.y*1.3);`);

  const silver = radiantMat(new THREE.MeshStandardMaterial({ color: 0xd5d7d8, metalness: 1, roughness: .27 }), 'silver', `
    float a=fb3(vP*1.7), b=n3(vP*11.); diffuseColor.rgb*=.72+.32*a+.1*b; slH=b*.0015+a*.004; slR=.75+.6*a;`, `slE+=AMBER*uM*.05*exp(-vP.y*.9);`);

  const ceramic = radiantMat(physical({ color: 0x8f7658, roughness: .5, clearcoat: .3 }), 'ceramic', `
    float a=fb3(vP*2.2); diffuseColor.rgb*=.7+.6*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.075,.06),uM*.85); slH=a*.02;`, `
    if(vQ.y>.1&&abs(vNo.y)<.6) slE+=windows(vec2(vQ.x,vQ.y),vec2(.5,.62),.5)*uM*1.8;`);

  const gilt = radiantMat(new THREE.MeshStandardMaterial({ color: 0xd8a452, metalness: 1, roughness: .3 }), 'gilt', `
    float a=fb3(vP*1.3), b=n3(vP*8.); diffuseColor.rgb*=.7+.45*a+.08*b; slH=b*.008; slR=.7+.8*a;`);

  const silkscreen = radiantMat(new THREE.MeshStandardMaterial({ color: 0xcfd6cf, roughness: .8 }), 'printed', `
    float a=n3(vP*9.); diffuseColor.rgb*=(.6+.5*a)*(1.-.9*uM); slR=1.;`);
  return { board, copper, sleeve, cap, black, silver, ceramic, gilt, silkscreen };
}
