// Shared by glass, liquid and marble: the sun, a cube picture of the hall (reflection and refraction come from it), the look of paint
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';

export const SUN = new THREE.Vector3(-.50, .60, -.52).normalize();
export const CUBE_CENTER = new THREE.Vector3(0, .8, .2);
export const U = {
  tCube: { value: null }, uKc: { value: CUBE_CENTER }, uQ: { value: SUN }, uClock: { value: 0 },
};

export const COMMON = /* glsl */`
${NOISE}
uniform samplerCube tCube; uniform vec3 uKc, uQ; uniform float uClock;
// the hall seen from point P in direction d: the position is corrected for the table plane and the walls
vec3 cube(vec3 P, vec3 d, float lod){
  vec3 h=P+d*9.; if(d.y<-.01){ float t=P.y/-d.y; if(t<9.) h=P+d*t; }
  return min(textureCubeLodEXT(tCube, h-uKc, lod).rgb, vec3(6.));
}
float schlick(float c){ return .04+.96*pow(1.-clamp(c,0.,1.),5.); }
// a smooth paint surface: the main tone stays close to the HEX
vec3 paint(vec3 dye, vec3 P, vec3 N, vec3 V){
  float s=dot(N,uQ), w=.82+.26*clamp(s*.5+.5,0.,1.)+.14*max(s,0.), y=.97+.08*N.y;
  vec3 c=dye*w*y+dye*dye*.18*pow(clamp(dot(-V,-uQ)*.5+.5,0.,1.),2.);
  vec3 R=reflect(V,N); c+=cube(P,R,1.5)*schlick(-dot(V,N))*.85; c+=vec3(1.,.95,.85)*2.4*pow(max(dot(R,uQ),0.),220.);
  c+=vec3(1.,.97,.92)*.75*smoothstep(.93,.985,dot(R,normalize(vec3(-.45,.75,.62))));
  return c;
}
`;
