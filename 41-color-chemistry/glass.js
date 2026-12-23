// Glass flasks: back wall (seen from inside, a refracted hall) and front wall (reflection, edge, sparkle); a golden lid
import * as THREE from 'three';
import { COMMON, U } from './glsl.js';
import { stone, rotary } from './stone.js';

export const FLASK = { r: .40, inside: .381, m: .392, bo: .69, mouth: 1.115 };       // outer and inner radius, height of the center, mouth (from the center / from the table)
export const VESSEL = { r: .66, inside: .632, m: .640, bo: .90, mouth: 1.55 };

// profile of a round flask: r radius, b neck radius, h top of the neck
// inner: the inner wall of the neck as well (not in the back layer, where it would hide the stream)
function profile(r, b, h, lab, q, innermost) {
  const p = [[0, .012], [r * .30, .008], [r * .40, .0]], m = r * .98, a0 = -1.13, a1 = Math.acos(Math.min(1, (b + r * .06) / r));
  for (let i = 0; i <= 26; i++) { const a = a0 + (a1 - a0) * i / 26; p.push([r * Math.cos(a), Math.max(0, m + r * Math.sin(a))]); }
  const y = m + r * Math.sin(a1); p.push([b + r * .02, y + r * .05], [b, y + r * .13], [b, h - lab * 2.3], [b * 1.02, h - lab * 1.7]);
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; p.push([b + lab * .9 + Math.cos(a) * lab, h - lab * .8 + Math.sin(a) * lab * .75]); }
  if (innermost) p.push([b - q, h - lab * .3], [b - q, h - lab * 2], [b - q * 1.2, y + r * .16]);
  return rotary(p, 56);
}

const VS = 'varying vec3 vW,vN; void main(){ mat4 M=modelMatrix; \n#ifdef USE_INSTANCING\n M=M*instanceMatrix;\n#endif\n vec4 w=M*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(M)*normal); gl_Position=projectionMatrix*viewMatrix*w; }';
const back = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, vertexShader: VS, fragmentShader: `${COMMON}
  varying vec3 vW,vN; void main(){ vec3 V=normalize(vW-cameraPosition), N=-normalize(vN); float c=clamp(-dot(V,N),0.,1.), e=pow(1.-c,2.6);
   vec3 d=normalize(V-N*.55*e), k=cube(vW,d,2.3); k*=mix(vec3(.955,.965,.96),vec3(.42,.44,.43),e*.8); k+=cube(vW,reflect(V,N),1.5)*schlick(c)*.7;
   k+=vec3(1.,.95,.88)*1.3*pow(max(dot(reflect(V,N),uQ),0.),160.); gl_FragColor=vec4(k,1.); }`,
});
const front = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, premultipliedAlpha: true, depthWrite: true, vertexShader: VS, fragmentShader: `${COMMON}
  varying vec3 vW,vN; void main(){ vec3 V=normalize(vW-cameraPosition), N=normalize(vN), R=reflect(V,N); float c=clamp(-dot(V,N),0.,1.), f=schlick(c), e=pow(1.-c,3.4);
   vec3 k=cube(vW,R,.8+2.4*e)*f*mix(.45,1.15,smoothstep(.0,.35,e)); vec3 q=cube(vW,normalize(V-N*.9*e),2.)*.62; float a=clamp(e*.82,0.,.9); k+=q*a;
   float s=max(dot(R,uQ),0.); k+=vec3(1.,.96,.90)*(5.*pow(s,900.)+.7*pow(s,60.));                                            // the sun
   vec3 l=normalize(vec3(-.52,.60,.61)); vec2 p=vec2(dot(R-l,vec3(.76,0.,.65)),R.y-l.y); vec2 ap=abs(p); float moon=(1.-smoothstep(.20,.225,ap.x))*(1.-smoothstep(.27,.295,ap.y))*smoothstep(.008,.018,ap.x)*smoothstep(.008,.018,ap.y)*step(.5,dot(R,l))*(.6+.8*smoothstep(-.3,.3,p.y)); k+=vec3(1.,.97,.92)*.34*moon;  // reflection of a window
   vec3 l2=normalize(vec3(.80,.18,.58)); k+=vec3(1.,.93,.84)*.10*smoothstep(.90,.97,dot(R*vec3(1.,.45,1.),l2));
   gl_FragColor=vec4(k,clamp(a+f*.8,0.,1.)); }`,
});

export function buildGlass(scene) {
  const kg = [false, true].map((k) => profile(FLASK.r, .118, FLASK.mouth, .032, .022, k)), ig = [false, true].map((k) => profile(VESSEL.r, .25, VESSEL.mouth, .042, .03, k)), ball = new THREE.SphereGeometry(.46, 40, 28), sg = [ball, ball];
  const pair = (g, n) => [back, front].map((m, i) => { const o = new THREE.InstancedMesh(g[i], m, n); o.frustumCulled = false; o.renderOrder = i ? 5 : 0; scene.add(o); return o; });
  const K = pair(kg, 5), I = pair(ig, 1), S = pair(sg, 1), M = new THREE.Matrix4(), P = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), single = new THREE.Vector3(1, 1, 1);
  S.forEach((o) => o.setMatrixAt(0, M.makeTranslation(-3.55, 1.22, -2.0)));
  // bends around the center (x,y,z)
  const put = (T, i, m, x, y, z, b) => { q.setFromEuler(e.set(0, 0, b)); P.set(0, -m, 0).applyQuaternion(q).add(new THREE.Vector3(x, y, z)); M.compose(P, q, single); T.forEach((o) => { o.setMatrixAt(i, M); o.instanceMatrix.needsUpdate = true; }); };
  return {
    group: [...K, ...I, ...S],
    flask: (i, x, y, z, b) => put(K, i, FLASK.m, x, y, z, b),
    vessel: (x, y, z, b) => put(I, 0, VESSEL.m, x, y, z, b),
  };
}

export function buildLid(scene) {
  const brass = stone(0xffc452, { r: .20, m: 1, dog: .10, dense: 5, bump: .0008, props: { envMapIntensity: 1.5 } });
  const g = rotary([[0, -.20], [.075, -.20], [.088, -.17], [.092, 0], [.165, .002], [.178, .018], [.178, .036], [.165, .052], [.12, .058], [.118, .09], [.105, .10], [.105, .12], [.085, .135], [.055, .15], [.05, .17]].concat(Array.from({ length: 15 }, (_, i) => { const a = -1.2 + (Math.PI / 2 + 1.2) * i / 14; return [Math.max(0, .125 * Math.cos(a)), .285 + .125 * Math.sin(a)]; })), 44);
  const T = Array.from({ length: 5 }, () => { const o = new THREE.Mesh(g, brass); o.castShadow = o.receiveShadow = true; scene.add(o); return o; });
  return T;
}
