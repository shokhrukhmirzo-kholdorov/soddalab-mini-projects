// Materials: glazed ceramic, the light inside the hall and the view through the door. Every thickness is multiplied by uK (world scale).
import * as THREE from 'three';
import { pattern, swap } from '../shared/utils.js';
import { crackleTex } from './draw.js';

// uniforms: the world scale; the camera (in hall units); is the camera in the hall; the size and the threshold of the hall
export const U = {
  uK: { value: 1 }, uCam: { value: new THREE.Vector3() }, uInside: { value: 0 }, uS: { value: .125 }, uThreshold: { value: new THREE.Vector3() }, uClock: { value: 0 },
  uTone: { value: new THREE.Color(0xffc080) }, uTable: { value: 0 }, uPar: { value: 0 },
};
export const ARCH_GL = `float rv(vec2 p,float w,float ys,float ri){ float c=(ri*ri-w*w)/(2.*w), x=abs(p.x); return p.y<ys ? w-x : (w+c)-length(vec2(x+c,p.y-ys)); }`;

// glazed ceramic: fine cracks and uneven glaze. density: repeats of the cracks [u, v]
export function glazeMat({ title, dense = [6, 6], code = '', head = '', uniforms = {}, power = .5, vivid = false, ...props }) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: .34, clearcoat: .85, clearcoatRoughness: .12, ...props });
  return pattern(m, 'glaze21-' + title, `
    ${code}
    vec4 dz=texture2D(uCrackle,vQ*vec2(${dense[0].toFixed(3)},${dense[1].toFixed(3)}));
    float yo=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
    diffuseColor.rgb=mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.42,.33,.25), dz.r*${power.toFixed(2)}*smoothstep(.02,.5,yo));
    diffuseColor.rgb*=.95+.1*dz.g; slH-=dz.r*.00006*uK; slR*=1.+dz.r*.8+dz.g*.25;`, { uniforms: { uCrackle: { value: crackleTex() }, uK: U.uK, ...uniforms }, head: 'uniform sampler2D uCrackle; uniform float uK;' + head });
}

// Light of the hall: a bluish ray from the oculus, warm lamps on the shelves and reflections. Sizes are in hall meters:
// wall radius 11.2, its axis z = -11.2, the dome from 6.6 to 15.4
const HALL_GL = `
uniform vec3 uCam,uThreshold; uniform float uS,uInside,uClock,uTable; varying vec3 vH;
${ARCH_GL}
vec3 hallMirror(vec3 P, vec3 R, float ro){
  vec2 o=P.xz-vec2(0.,-11.2), d=R.xz; float a=dot(d,d)+1e-5, b=dot(o,d), c=dot(o,o)-125.4, t=(-b+sqrt(max(b*b-a*c,0.)))/a; float y=P.y+R.y*t;
  vec2 q=o+d*t; float an=atan(q.x,q.y)/6.28318*22., yy=y/2.15, e=.10+ro*.42;
  vec2 f=vec2(abs(fract(an)-.5),abs(fract(yy)-.45));
  float current=smoothstep(.40+e*.3,.40-e,f.x)*smoothstep(.42+e*.3,.42-e,f.y)*smoothstep(6.9,6.2,y)*step(0.,y);
  vec3 dev=mix(vec3(.10,.09,.085),vec3(1.5,.92,.46),current*(.75+.25*sin(floor(an)*3.7+floor(yy)*2.)));
  vec3 dome=vec3(.16,.21,.34)*(1.-.45*smoothstep(7.,14.,y));
  float t2=(15.-P.y)/max(R.y,1e-3); vec2 z=o+d*t2; float tu=(1.-smoothstep(3.1-ro,3.3+ro*7.,length(z)))*step(0.02,R.y);
  vec3 s=mix(dev,dome,smoothstep(6.3,7.2,y)); s=mix(s,vec3(5.,6.2,7.6)/(1.+ro*7.),tu);
  if(R.y<0.){ float t3=-P.y/R.y; vec2 p=o+d*t3; if(dot(p,p)<125.4) s=mix(vec3(.13,.14,.18),vec3(.5,.55,.66),exp(-dot(p,p)*.06)); }
  return s; }
vec3 hallRay(vec3 P, vec3 N){
  vec3 dl=vec3(0.,15.,-11.2)-P; float L=length(dl); vec3 l=dl/L; float nl=dot(N,l), r=length(P.xz-vec2(0.,-11.2));
  vec3 E=vec3(.72,.85,1.)*(.30*pow(clamp(nl*.5+.5,0.,1.),1.5)*mix(1.,.55,smoothstep(3.,11.,r)) + 1.35*max(nl,0.)*exp(-r*r*.075)*smoothstep(15.5,11.,P.y));
  float low=exp(-max(P.y-2.2,0.)*.22); vec2 q=normalize(P.xz-vec2(0.,-11.2)+1e-4);
  E+=vec3(1.,.70,.40)*low*(.15+.20*max(dot(N.xz,q),0.)+.05*N.y);
  return E*3.14159; }
`;
// hall materials skip the lamps of the courtyard: a lighter shader, the result comes from the hall light and the hall reflection
const UNLIT = `vec3 geometryPosition=-vViewPosition, geometryNormal=normal, geometryViewDir=normalize(vViewPosition), geometryClearcoatNormal=vec3(0.);
  #ifdef USE_CLEARCOAT
    geometryClearcoatNormal=clearcoatNormal;
  #endif
  vec3 iblIrradiance=vec3(0.), irradiance=vec3(0.), radiance=vec3(0.), clearcoatRadiance=vec3(0.);`;
// on top of the patterned material: direct lights are off, the hall light replaces them. hot: a GLSL expression for extra light (vec3)
export function backToYard(m, title, { code = '', head = '', uniforms = {}, hot = 'vec3(0.)', shadow = '1.', mirror = 1, cut = true } = {}) {
  pattern(m, 'hall21-' + title, `if(${cut ? 'uInside<.5' : 'false'}){ vec3 kd=vH-uCam; float kt=-uCam.z/kd.z; vec2 kq=uCam.xy+kd.xy*kt; if(kd.z>=0.||kq.y<0.||rv(kq,.918,1.836,1.156)<0.) discard; }
    zHot=vec3(0.); zShadow=1.; ${code} zHot+=${hot}; zShadow*=${shadow};`, { head: HALL_GL + 'uniform float uK; vec3 zHot; float zShadow, zMetal=1.;' + head, uniforms: { ...U, ...uniforms } });
  const original = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    original(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vH; uniform float uK,uS; uniform vec3 uThreshold;');
    sh.vertexShader = swap(sh.vertexShader, '#include <project_vertex>', `#include <project_vertex>
      { vec4 zw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        zw=instanceMatrix*zw;
      #endif
      vH=((modelMatrix*zw).xyz/uK-uThreshold)/uS; }`);
    let f = sh.fragmentShader;
    {
      f = swap(f, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor*=zMetal;');
      f = swap(f, '#include <lights_fragment_begin>', UNLIT);
      f = swap(f, '#include <lights_fragment_maps>', `
        vec3 zN=inverseTransformDirection(normal,viewMatrix), zV=normalize(uCam-vH);
        iblIrradiance=vec3(.050,.052,.066)*3.14159*zShadow; radiance=hallMirror(vH,reflect(-zV,zN),material.roughness)*zShadow*${mirror.toFixed(2)};
        #ifdef USE_CLEARCOAT
          clearcoatRadiance=hallMirror(vH,reflect(-zV,inverseTransformDirection(clearcoatNormal,viewMatrix)),material.clearcoatRoughness)*zShadow;
        #endif`);
      f = swap(f, '#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse=(hallRay(vH,zN)*zShadow+zHot)*BRDF_Lambert(material.diffuseColor); reflectedLight.directSpecular=vec3(0.);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularDirect=vec3(0.);
        #endif`);
    }
    sh.fragmentShader = f;
  };
  return m;
}

// a wall along the outline of an arch: P points, f(x, y, k) -> [x,y,z], k = 0 front, 1 back
export function edgeWall(P, f, n = 1, innermost = false) {
  const p = [], uv = [], ix = [];
  let L = 0;
  P.forEach(([x, y], i) => {
    if (i) L += Math.hypot(x - P[i - 1][0], y - P[i - 1][1]);
    for (let j = 0; j <= n; j++) {
      p.push(...f(x, y, j / n));
      uv.push(L, j / n);
    }
    if (i) for (let j = 0; j < n; j++) {
      const a = (i - 1) * (n + 1) + j, b = a + n + 1;
      innermost ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
