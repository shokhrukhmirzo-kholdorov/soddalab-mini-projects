// From the hangar to the sky: the whirl of feathers flies through night clouds. A full-screen layer.
// It is drawn after the hangar and the map, but before the feathers and the plane (renderOrder 1).
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';

export function buildCloud() {
  const u = { uK: { value: 0 }, uV: { value: 0 }, uRatio: { value: 1 }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uGold: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    fog: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vE; void main(){ vE = position.xy * .5 + .5; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: `
      varying vec2 vE; uniform float uK, uV, uRatio, uGold; uniform vec2 uCenter; ${NOISE}
      // density of a layer: with a larger k the cloud is closer and passes faster
      float layer(vec2 p, float k, float z){
        vec2 q = p * k + vec2(uV * (.10 + .16 * z), -uV * .05 * z);
        float a = fb3(vec3(q * vec2(1., 1.55), z * 7. + uV * .03));
        return a * .72 + fb3(vec3(q * 2.7 + a * 1.4, z * 3. + 5.)) * .36;
      }
      void main(){
        vec2 p = (vE - .5) * vec2(uRatio, 1.) * 2., g = (vE - uCenter) * vec2(uRatio, 1.) * 2.;
        float glow = exp(-dot(g, g) * 1.5), moon = smoothstep(-1.1, 1.2, p.y + p.x * .25);
        vec3 c = mix(vec3(.004, .009, .034), vec3(.012, .032, .115), moon);
        for (int i = 0; i < 3; i++) {
          float z = float(i) * .5, k = mix(1.9, .85, z);
          float d = layer(p, k, z), y = layer(p + vec2(.05, .09), k, z);
          float dense = smoothstep(.44, .74, d + (.10 - .16 * p.y) * (1. - z * .4)), facet = clamp((d - y) * 5. + .42, 0., 1.);
          vec3 b = mix(vec3(.007, .014, .046), vec3(.085, .135, .30), facet * (.35 + .65 * moon));
          b = mix(b, b * vec3(1.2, .85, .5), glow * uGold); b += vec3(1., .47, .10) * glow * uGold * (.10 + .55 * facet);
          c = mix(c, b, dense * (.80 - .22 * z));
        }
        c += vec3(1., .50, .16) * glow * uGold * .05;
        gl_FragColor = vec4(c, uK);
      }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  o.frustumCulled = false;
  o.renderOrder = 1;
  o.userData.u = u;
  return o;
}
