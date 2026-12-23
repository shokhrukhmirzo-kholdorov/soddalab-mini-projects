// Sky dome, sun, distant mountains and the environment for reflections
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';
import { hills, noise2 } from '../shared/props.js';
import { G } from './materials.js';

// uSunView: 0 a clear day, 1 a deep sky (the moments of a single island)
export const OU = { uSun: { value: new THREE.Vector3(-.5, .3, -1).normalize() }, uDeep: { value: 0 }, uQk: { value: 1 } };
export const SKY = /* glsl */`uniform vec3 uSun; uniform float uDeep,uQk;
vec3 skyR(vec3 d){ float y=d.y; vec3 t=vec3(.010,.20,.24),o=vec3(.040,.40,.42),u=vec3(.36,.78,.74);
  vec3 c=mix(u,o,smoothstep(-.03,.26,y)); c=mix(c,t,smoothstep(.18,.75,y)); c=mix(c,mix(vec3(.055,.27,.295),vec3(.014,.145,.17),smoothstep(-.25,.5,y)),uDeep*.9);
  c=mix(c,mix(vec3(.28,.58,.57),vec3(.045,.25,.28),uDeep),smoothstep(0.,-.35,y)); float s=max(dot(d,uSun),0.); c+=uQk*(vec3(1.,.92,.60)*pow(s,10.)*.20+vec3(1.25,.92,.48)*pow(s,90.)*.42+vec3(1.,.88,.58)*(pow(s,700.)*3.+smoothstep(.9991,.9996,s)*9.)); return c; }`;
export function buildSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...OU, uF: G.uF },
    vertexShader: 'varying vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vD=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${NOISE}${SKY} varying vec3 vD; uniform float uF; void main(){ vec3 d=normalize(vD); vec3 c=skyR(d);
      float an=uF*6.2831853; vec2 q=d.xz/max(d.y+.16,.05); float n=fb3(vec3(q.x*.9+.12*sin(an),q.y*2.4,3.)), n2=fb3(vec3(q.x*3.+5.,q.y*7.,9.)); float b=smoothstep(.52,.86,n*.75+n2*.32)*smoothstep(.02,.2,d.y)*smoothstep(.9,.35,d.y);
      c=mix(c,vec3(.78,.92,.88),b*.42*(1.-uDeep*.8)); gl_FragColor=vec4(c,1.); }` }));
  m.renderOrder = -20; m.frustumCulled = false; return m;
}
// mountain ridges: ridged noise, more blue-green with distance
export function mountains(Q) {
  const g = new THREE.Group();
  [[-42, 130, 7.5, 0, .30, 1.25], [-60, 170, 11, 40, .52, .95], [-84, 230, 16, 90, .72, .7]].forEach(([z, en, peak, shift, haze, ch], qi) => {
    const nx = Q.low ? 170 : 300, ny = Q.low ? 30 : 56, geo = new THREE.PlaneGeometry(en, 30, nx, ny); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getZ(i), u = (x + shift) * .062 * ch, w = y * .075, e = Math.max(0, 1 - Math.pow(Math.abs(y) / 15, 1.6)); let q = 0, a = .55, f = 1, og = 1; for (let j = 0; j < 6; j++) { const r = 1 - Math.abs(noise2(u * f + j * 9.1 + qi * 5, w * f + j * 3.7) * 2 - 1); q += a * r * r * og; og = Math.min(1, r * 1.5); a *= .48; f *= 2.07; } p.setY(i, (.25 + .75 * hills(u * .7 + 4, w + 2, 2)) * q * peak * 1.45 * e); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: { ...OU, ...G, uT: { value: haze }, uB: { value: peak } }, vertexShader: 'varying vec3 vN,vP; void main(){ vN=normal; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `${NOISE} varying vec3 vN,vP; uniform float uT,uB,uDeep; void main(){ vec3 N=normalize(vN); float n=fb3(vP*1.6),l=clamp(dot(N,normalize(vec3(-.65,.5,.45))),0.,1.); vec3 c=mix(vec3(.03,.12,.14),vec3(.15,.29,.27),n)*(.35+1.6*l);
        float h=vP.y/uB; c=mix(c,vec3(.72,.86,.86)*(.35+.85*l),smoothstep(.42,.62,h+(n-.5)*.4+(N.y-.6)*.25)*.75); vec3 hv=mix(vec3(.17,.53,.54),vec3(.045,.23,.255),uDeep); c=mix(c,hv,clamp(uT+smoothstep(.45,.0,h)*.5,0.,.97)); gl_FragColor=vec4(c,smoothstep(.02,.26,h)); }` }));
    m.position.set(0, -8.5 - qi * .5, z); m.renderOrder = -15 + (2 - qi) * -1; g.add(m);
  });
  return g;
}
// environment for reflections: blue sky above, white cloud below, a warm sun on the left
export const environment = { sky: 0x5f9a98, power: .62, soft: .03, cards: [[40, 24, 0xc4dcd2, .9, 0, 17, 0], [40, 40, 0xf2e6d2, .8, 0, -15, 0], [7, 7, 0xffd796, 15, -12, 9, 8], [12, 6, 0xfff2dc, 3, 7, 9, 10], [3, 12, 0xfff4e0, 5, 14, 3, -4], [26, 6, 0xffe6c0, 1.7, 0, 1, -17], [22, 6, 0xffe9c8, 1.7, 0, 0, 17], [3, 14, 0x3b2c1c, 1, 5, 2, 15]] };
