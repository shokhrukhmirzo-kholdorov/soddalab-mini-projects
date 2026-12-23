// Shared materials: gold, city (buildings, water, trees and lights in one shader), things in the room
import * as THREE from 'three';
import { pattern, swap, NOISE } from '../shared/utils.js';

export function goldMat(color = 0xe0a245, r = .27) {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r, envMapIntensity: 1.7 });
  return pattern(m, 'o38', `
    vec3 q=vP*7.; float a=fb3(q), b=n3(vP*vec3(90.,24.,90.)); diffuseColor.rgb*=mix(.90,1.06,smoothstep(.25,.65,a)); slR=mix(1.25,.9,smoothstep(.25,.6,a))+.2*b; slH=b*.0012;`);
}
// ---------- city ----------
const GROWTH = `attribute float aT; attribute vec3 aG; uniform float uGrown; varying vec4 vT; varying vec2 vQ; varying vec3 vP;`;
const GROWTH2 = `float og=1.; if(aG.x>=0.){ float o=clamp((uGrown-aG.x*.62)/.38,0.,1.); og=1.-pow(1.-o,3.); og+=.10*sin(o*3.14159)*(1.-o); transformed.y=aG.y+(transformed.y-aG.y)*og; transformed.y-=.012*(1.-smoothstep(0.,.15,o)); }`;
export function cityMat() {
  const u = { uGrown: { value: 1 }, uNight: { value: 0 }, uVq: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\n' + GROWTH), '#include <begin_vertex>', '#include <begin_vertex>\n' + GROWTH2 + ' vT=vec4(aT,aG.z,abs(normal.y),og); vQ=uv; vP=position;');
    let f = s.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying vec4 vT; varying vec2 vQ; varying vec3 vP; uniform float uNight,uVq; ${NOISE}`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      float gR=.72, gM=0.; vec3 gE=vec3(0.); float kind=floor(vT.x+.5), side=1.-step(.5,vT.z); vec3 original=diffuseColor.rgb;
      if(kind<.5){ diffuseColor.rgb*=.88+.24*n3(vP*60.); gE=original*uNight*.10; }
      else if(kind<2.5){ vec2 k=floor(vQ), q=fract(vQ), fw=fwidth(vQ); float yq=1.-smoothstep(.35,1.1,max(fw.x,fw.y));   // far away the cells turn into their average color
        float frame=kind<1.5?.20:.08; float inside=smoothstep(frame-.05,frame+.05,q.x)*smoothstep(1.-frame+.05,1.-frame-.05,q.x)*smoothstep(frame,frame+.08,q.y)*smoothstep(1.-frame*.6+.05,1.-frame*.6-.05,q.y); inside=mix(.55,inside,yq)*side;
        float h=h12(k+vT.y*3.7), y=step(kind<1.5?.50:.66,h); y=mix(kind<1.5?.42:.28,y,yq); vec3 moon=kind<1.5?vec3(.055,.085,.13):original*.42+vec3(.03,.05,.08);
        diffuseColor.rgb=mix(original*(.9+.15*h12(vec2(k.y,vT.y))),moon,inside); gR=mix(kind<1.5?.62:.30,.14,inside); gM=kind<1.5?.35*inside:.38;
        gE=mix(vec3(1.,.60,.25),vec3(1.,.86,.64),fract(h*17.))*inside*y*(.5+1.1*fract(h*7.))*uNight*1.15+original*uNight*.05; }
      else if(kind<3.5){ gR=.5; gE=original*(.16+1.05*uNight); }
      else if(kind<4.5){ float t=n3(vec3(vP.xz*38.,uVq*2.))+.5*n3(vec3(vP.zx*90.,3.-uVq*2.)); diffuseColor.rgb*=.75+.35*t; gR=.07+.05*t; gM=.25; gE=original*(.05+.20*uNight); }
      else if(kind<5.5){ float t=fb3(vP*vec3(70.,90.,70.)); diffuseColor.rgb*=.55+.95*t; gR=.9; gE=original*(.05+.13*uNight)*t; }
      else { gR=.26; gM=1.; gE=original*uNight*.25; }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=gM;');
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'city38';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = (s) => {
    s.uniforms.uGrown = u.uGrown;
    s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aG; uniform float uGrown;'), '#include <begin_vertex>', '#include <begin_vertex>\n' + GROWTH2);
  };
  d.customProgramCacheKey = () => 'city38d';
  return { m, d, u };
}
// ---------- room: 0 wood, 1 leather, 2 stone/plaster, 3 paper edge, 4 map (from a picture) ----------
export function roomMat(map) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), u = { tX: { value: map } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nattribute float aT; varying float vT; varying vec2 vQ; varying vec3 vP;'), '#include <begin_vertex>', '#include <begin_vertex>\nvT=aT; vQ=uv; vP=position;');
    let f = s.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying float vT; varying vec2 vQ; varying vec3 vP; uniform sampler2D tX; ${NOISE}`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      float gR=.5, k=floor(vT+.5);
      if(k<.5){ vec2 w=grain(vP.yxz*vec3(.55,.5,.55)); float q=w.x*.5+w.y*.5; diffuseColor.rgb*=mix(.45,1.25,q)*(.75+.5*fb3(vP*1.2)); gR=.50-.20*q; }
      else if(k<1.5){ float t=fb3(vP*26.); diffuseColor.rgb*=.6+.8*t; gR=.55+.25*t; }
      else if(k<2.5){ diffuseColor.rgb*=.78+.4*fb3(vP*3.); gR=.85; }
      else if(k<3.5){ diffuseColor.rgb*=.7+.5*n3(vP*vec3(4.,190.,4.)); gR=.9; }
      else { vec4 x=texture2D(tX,vQ); diffuseColor.rgb*=x.rgb*(.8+.3*fb3(vP*5.)); gR=.82; }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'room38';
  return m;
}
